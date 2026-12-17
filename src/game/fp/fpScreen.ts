/**
 * Unit `fp-view`. The first-person view (src/gfx/rigs/firstPerson.ts) for the breach and the pen
 * walks: scenery once, entities each frame, lamps, the lighting preset, and the HUD in the overlay.
 *
 * Entities whose asset pivot is `eye` (the hands, the rifle) hang on the camera; everything else is
 * in the world. The app renders the stage after each draw.
 */
import * as T from 'three'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView, LightingPreset } from '../../contract/view.ts'
import { NIGHT_EXPOSURE, NIGHT_LIGHTS } from '../../core/data/look.ts'
import { breachNight, builderDay, type SceneLighting } from '../../gfx/lighting.ts'
import { createFirstPersonRig } from '../../gfx/rigs/firstPerson.ts'
import { createEntityLayer } from '../render/entities.ts'
import type { MountFirstPerson } from '../screens.ts'
import { createLightPool, createNightGrade, type BriefLight } from '../scene/night.ts'
import { createHud } from './hud.ts'

/** Scenery farther than this is hidden; the fog has swallowed it anyway. */
const DRAW_METRES: Readonly<Record<LightingPreset, number>> = { breachNight: 130, consoleDusk: 220, builderDay: 400 }

export const mountFirstPerson: MountFirstPerson = (host, scenery) => {
  const { stage, overlay } = host
  const { scene, camera } = stage

  const root = new T.Group()
  root.name = `firstPerson:${scenery.key}`
  const sceneryGroup = new T.Group()
  const movingGroup = new T.Group()
  root.add(sceneryGroup, movingGroup)
  scene.add(root)
  const cameraWasLoose = camera.parent === null
  if (cameraWasLoose) scene.add(camera)
  const eyeGroup = new T.Group()
  camera.add(eyeGroup)

  // The night grade belongs to the breach; a pen walk by day draws the assets as they are.
  const night = scenery.key.startsWith('breach:') ? createNightGrade() : null
  const prepare = night ? (root: T.Object3D, asset: string) => night.apply(root, asset) : undefined
  const still = createEntityLayer(sceneryGroup, { shareStill: true, prepare })
  still.sync(scenery.entities)
  const reach = cullSpheres(sceneryGroup)
  const moving = createEntityLayer(movingGroup, { prepare })
  const held = createEntityLayer(eyeGroup)

  // The stage's own daylight would wash out the night; the preset brings its own lights.
  const stageLights = scene.children.filter((c): c is T.Light => (c as T.Light).isLight === true && c.visible)
  for (const light of stageLights) light.visible = false
  const { renderer } = stage
  const before = { fov: camera.fov, background: scene.background, toneMapping: renderer.toneMapping, exposure: renderer.toneMappingExposure }

  const pool = createLightPool(root)
  publishCost(renderer)
  const rig = createFirstPersonRig(camera)
  const hud = createHud(overlay, host)

  let lighting: { preset: LightingPreset; scene: SceneLighting } | null = null
  let time = 0
  let lastHitAgo: number | null = null

  return {
    draw(view, frameSeconds) {
      time += frameSeconds
      if (lighting?.preset !== view.lighting) {
        lighting?.scene.dispose()
        lighting = { preset: view.lighting, scene: view.lighting === 'breachNight' ? breachNight(scene) : builderDay(scene) }
        // The night plate's camera response (docs/art/style-packet.md); the day keeps the stage's.
        renderer.toneMapping = view.lighting === 'breachNight' ? T.ACESFilmicToneMapping : before.toneMapping
        renderer.toneMappingExposure = view.lighting === 'breachNight' ? NIGHT_EXPOSURE : before.exposure
      }
      const { camera: eye } = view
      lighting.scene.update(time)
      lighting.scene.follow(eye.at.x, eye.at.z)
      if (lighting.scene.rain) lighting.scene.rain.visible = view.rain

      if (camera.fov !== eye.fovDegrees) {
        camera.fov = eye.fovDegrees
        camera.updateProjectionMatrix()
      }
      const ago = eye.hitSecondsAgo
      if (ago !== null && (lastHitAgo === null || ago < lastHitAgo)) rig.hit(time - ago)
      lastHitAgo = ago
      // A look tool (tools/look/frames.ts) may stand the eye elsewhere to judge the dressing; play never sets it.
      const probe = (window as unknown as { __fpEye?: { x: number; z: number; y: number; yaw: number; pitch: number } }).__fpEye
      rig.frame(probe ? { ...probe, eyeHeight: probe.y } : { x: eye.at.x, z: eye.at.z, yaw: eye.yaw, pitch: eye.pitch, eyeHeight: eye.at.y }, eye.walked, time)

      const inEye: EntityView[] = []
      const inWorld: EntityView[] = []
      for (const e of view.entities) (assetSpec(e.asset).pivot === 'eye' ? inEye : inWorld).push(e)
      moving.sync(inWorld)
      held.sync(inEye)

      const far = DRAW_METRES[view.lighting]
      for (const { object, centre, radius } of reach) object.visible = centre.distanceTo(camera.position) - radius < far

      const lamps = view.lamps.filter((l) => !l.key.startsWith('flare:'))
      const brief: BriefLight[] = view.lamps
        .filter((l) => l.key.startsWith('flare:'))
        .map((l) => ({ at: new T.Vector3(l.at.x, l.at.y, l.at.z), colour: NIGHT_LIGHTS.flare.colour, intensity: NIGHT_LIGHTS.flare.intensity, reach: NIGHT_LIGHTS.flare.reach }))
      const lit = pool.frame(lamps, brief, camera.position)
      night?.reflect(lit.map((l) => ({ at: new T.Vector3(l.at.x, l.at.y, l.at.z), colour: new T.Color(l.colour) })))
      hud.draw(view, frameSeconds)
    },
    dispose() {
      hud.dispose()
      lighting?.scene.dispose()
      still.dispose()
      moving.dispose()
      held.dispose()
      eyeGroup.removeFromParent()
      if (cameraWasLoose) camera.removeFromParent()
      root.removeFromParent()
      pool.dispose()
      night?.dispose()
      for (const light of stageLights) light.visible = true
      renderer.toneMapping = before.toneMapping
      renderer.toneMappingExposure = before.exposure
      camera.fov = before.fov
      camera.updateProjectionMatrix()
      scene.background = before.background
    },
  }
}

/** The last frame's cost as renderer.info counted it (the shell renders after the screen draws), read by tools/look/frames.ts. */
function publishCost(renderer: T.WebGLRenderer): void {
  ;(window as unknown as { __fpCost?: unknown }).__fpCost = () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles })
}

export function cullSpheres(group: T.Group): { object: T.Object3D; centre: T.Vector3; radius: number }[] {
  group.updateMatrixWorld(true)
  const box = new T.Box3()
  const sphere = new T.Sphere()
  // Scenery that carries a light (a lit interior, a lamp) is never culled: hiding a light changes the
  // scene's light count, which recompiles every material, a stall of seconds (a minute in software GL).
  const lit = (object: T.Object3D): boolean => {
    let found = false
    object.traverse((o) => {
      found ||= (o as T.Light).isLight === true
    })
    return found
  }
  return group.children.filter((object) => !lit(object)).map((object) => {
    box.setFromObject(object).getBoundingSphere(sphere)
    return { object, centre: sphere.center.clone(), radius: sphere.radius }
  })
}
