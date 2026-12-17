/**
 * Unit `fp-view`. The first-person view (src/gfx/rigs/firstPerson.ts) for the breach and the pen
 * walks: scenery once, entities each frame, lamps, the lighting preset, and the HUD in the overlay.
 *
 * Entities whose asset pivot is `eye` (the hands, the rifle) hang on the camera; everything else is
 * in the world. The screen renders the stage at the end of each draw.
 */
import * as T from 'three'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView, LampView, LightingPreset } from '../../contract/view.ts'
import { breachNight, builderDay, type SceneLighting } from '../../gfx/lighting.ts'
import { createFirstPersonRig } from '../../gfx/rigs/firstPerson.ts'
import { createEntityLayer } from '../render/entities.ts'
import type { MountFirstPerson } from '../screens.ts'
import { createHud } from './hud.ts'

/** Point lights given to the lamps nearest the eye; a fixed count so shaders never recompile. */
const LAMP_LIGHTS = 4
const LAMP_INTENSITY = 90
const LAMP_RANGE = 45
const FLARE_INTENSITY = 160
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

  const still = createEntityLayer(sceneryGroup, { shareStill: true })
  still.sync(scenery.entities)
  const reach = cullSpheres(sceneryGroup)
  const moving = createEntityLayer(movingGroup)
  const held = createEntityLayer(eyeGroup)

  // The stage's own daylight would wash out the night; the preset brings its own lights.
  const stageLights = scene.children.filter((c): c is T.Light => (c as T.Light).isLight === true && c.visible)
  for (const light of stageLights) light.visible = false
  const before = { fov: camera.fov, background: scene.background }

  const lights = Array.from({ length: LAMP_LIGHTS }, () => {
    const light = new T.PointLight(0xffffff, 0, LAMP_RANGE, 1.6)
    root.add(light)
    return light
  })
  const bulbs = createBulbs(root)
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
      rig.frame({ x: eye.at.x, z: eye.at.z, yaw: eye.yaw, pitch: eye.pitch, eyeHeight: eye.at.y }, eye.walked, time)

      const inEye: EntityView[] = []
      const inWorld: EntityView[] = []
      for (const e of view.entities) (assetSpec(e.asset).pivot === 'eye' ? inEye : inWorld).push(e)
      moving.sync(inWorld)
      held.sync(inEye)

      const far = DRAW_METRES[view.lighting]
      for (const { object, centre, radius } of reach) object.visible = centre.distanceTo(camera.position) - radius < far

      placeLamps(view.lamps, camera.position, lights)
      bulbs.sync(view.lamps)
      hud.draw(view, frameSeconds)
      stage.render()
    },
    dispose() {
      hud.dispose()
      bulbs.dispose()
      lighting?.scene.dispose()
      still.dispose()
      moving.dispose()
      held.dispose()
      eyeGroup.removeFromParent()
      if (cameraWasLoose) camera.removeFromParent()
      root.removeFromParent()
      for (const light of lights) light.dispose()
      for (const light of stageLights) light.visible = true
      camera.fov = before.fov
      camera.updateProjectionMatrix()
      scene.background = before.background
    },
  }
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

/** Gives the fixed pool of point lights to the lit lamps nearest the eye. */
function placeLamps(lamps: readonly LampView[], eye: T.Vector3, lights: readonly T.PointLight[]): void {
  const lit = lamps
    .filter((l) => l.on)
    .map((l) => ({ l, d: (l.at.x - eye.x) ** 2 + (l.at.z - eye.z) ** 2 }))
    .sort((a, b) => a.d - b.d)
  lights.forEach((light, i) => {
    const lamp = lit[i]?.l
    light.intensity = lamp ? (lamp.key.startsWith('flare:') ? FLARE_INTENSITY : LAMP_INTENSITY) : 0
    if (lamp) {
      light.position.set(lamp.at.x, lamp.at.y, lamp.at.z)
      light.color.setHex(lamp.colour)
    }
  })
}

/** A small glowing bulb at every lamp: bright when on, dark when off. */
function createBulbs(parent: T.Object3D) {
  const geometry = new T.SphereGeometry(0.3, 10, 8)
  const dark = new T.MeshBasicMaterial({ color: 0x2a2a2a })
  const glow = new Map<number, T.MeshBasicMaterial>()
  const live = new Map<string, T.Mesh>()
  return {
    sync(lamps: readonly LampView[]) {
      const seen = new Set<string>()
      for (const lamp of lamps) {
        seen.add(lamp.key)
        let bulb = live.get(lamp.key)
        if (!bulb) {
          bulb = new T.Mesh(geometry, dark)
          live.set(lamp.key, bulb)
          parent.add(bulb)
        }
        bulb.position.set(lamp.at.x, lamp.at.y, lamp.at.z)
        let lit = glow.get(lamp.colour)
        if (!lit) {
          lit = new T.MeshBasicMaterial({ color: lamp.colour })
          glow.set(lamp.colour, lit)
        }
        bulb.material = lamp.on ? lit : dark
      }
      for (const [key, bulb] of live) {
        if (seen.has(key)) continue
        bulb.removeFromParent()
        live.delete(key)
      }
    },
    dispose() {
      for (const bulb of live.values()) bulb.removeFromParent()
      geometry.dispose()
      dark.dispose()
      for (const m of glow.values()) m.dispose()
    },
  }
}
