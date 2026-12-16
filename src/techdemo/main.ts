import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  GridHelper,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Vector3,
} from 'three'
import { createColliderSet } from '../core/geom/colliders.ts'
import { cellCenter, type SquareGrid } from '../core/geom/grid.ts'
import { buildNavGrid, findPath } from '../core/geom/nav.ts'
import { raycast, type RayHit } from '../core/geom/ray.ts'
import type { Collider } from '../core/geom/shapes.ts'
import { forward, lerp, type Vec2 } from '../core/geom/vec2.ts'
import { createBuilderPointer, type Hover } from '../game/tech/builderPointer.ts'
import { bindInput, createInput } from '../game/tech/input.ts'
import { createLoop, STEP_SECONDS } from '../game/tech/loop.ts'
import { createStage, type Stage } from '../gfx/stage.ts'
import { createFirstPersonRig } from '../gfx/rigs/firstPerson.ts'
import { BUILD_CELL, BUILD_FOV, BUILD_VIEW, EYE_HEIGHT, NAV_CELL, PITCH_LIMIT, SEEKER_RADIUS, SEEKER_START, START, YARD, YARD_BOUNDS, stepSeeker, stepWalker } from './yard.ts'

const SHOT_RANGE = 60

/** The tech demo's own headless handle, `window.__tech`; the game's is `window.__dino` (src/contract/hooks.ts). */
export interface TechHooks {
  ready: boolean
  state(): unknown
  act(input: unknown): void
  step(seconds: number): void
}

declare global {
  interface Window {
    __tech?: TechHooks
  }
}

const query = new URLSearchParams(location.search)
const mode = query.get('mode') ?? 'walk'
if (mode !== 'walk' && mode !== 'build') throw new Error(`mode must be walk or build, got ${mode}`)
const headless = query.get('headless') === '1'

const stage = createStage()
stage.lightArea(26)
const set = createColliderSet(YARD)
const nav = buildNavGrid(set, YARD_BOUNDS, NAV_CELL, SEEKER_RADIUS)
stage.scene.add(drawYard(YARD))

const hooks = mode === 'walk' ? walk(stage) : build(stage)
window.__tech = hooks
hooks.ready = true

function walk(stage: Stage): TechHooks {
  const { scene, camera, renderer } = stage
  hint('Click to look with the mouse (or drag). WASD or arrows to walk, Shift to sprint, F or click to fire, E to shake.')
  camera.fov = 70
  camera.updateProjectionMatrix()
  const input = createInput()
  bindInput(renderer.domElement, input)
  const rig = createFirstPersonRig(camera)
  const seekerMesh = new Mesh(new CylinderGeometry(SEEKER_RADIUS, SEEKER_RADIUS, 1.8, 16), material(0x3a7d44))
  const shotMark = new Mesh(new BoxGeometry(0.25, 0.25, 0.25), material(0xe5383b))
  shotMark.visible = false
  scene.add(seekerMesh, shotMark)

  let time = 0
  let [before, now] = [START, START]
  let [seekerBefore, seeker] = [SEEKER_START, SEEKER_START]
  let shot: RayHit | null = null
  const loop = createLoop(
    {
      step(dt) {
        const step = input.take()
        before = now
        now = stepWalker(set, now, step, dt)
        seekerBefore = seeker
        seeker = stepSeeker(set, nav, seeker, now.position, dt)
        if (step.fire) shot = raycast(set, now.position, forward(now.yaw), SHOT_RANGE)
        if (step.interact) rig.hit(time)
        time += dt
      },
      render(alpha) {
        const look = input.pendingLook()
        const at = lerp(before.position, now.position, alpha)
        const pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, now.pitch + look.pitch))
        const walked = before.walked + (now.walked - before.walked) * alpha
        rig.frame({ x: at.x, z: at.z, yaw: now.yaw + look.yaw, pitch, eyeHeight: EYE_HEIGHT }, walked, time + alpha * STEP_SECONDS)
        const s = lerp(seekerBefore.position, seeker.position, alpha)
        seekerMesh.position.set(s.x, 0.9, s.z)
        seekerMesh.material.color.set(seeker.sees ? 0xd62828 : 0x3a7d44)
        shotMark.visible = shot !== null
        if (shot) shotMark.position.set(shot.point.x, 1.2, shot.point.z)
        stage.render()
      },
    },
    { headless },
  )
  return {
    ready: false,
    state: () => ({
      mode,
      time,
      player: { x: now.position.x, z: now.position.z, yaw: now.yaw, pitch: now.pitch },
      walked: now.walked,
      touched: now.touched,
      seeker: { x: seeker.position.x, z: seeker.position.z, sees: seeker.sees },
      shot,
    }),
    act: (raw) => input.act(raw),
    step: (seconds) => loop.advance(seconds),
  }
}

function build(stage: Stage): TechHooks {
  const { scene, camera, renderer } = stage
  hint('Drag to pan, wheel to zoom, WASD or arrows to pan, Q and E to turn. Click a cell for a path to it from the start.')
  camera.fov = BUILD_FOV
  camera.updateProjectionMatrix()
  const grid: SquareGrid = { origin: YARD_BOUNDS.min, cellSize: BUILD_CELL }
  const size = YARD_BOUNDS.max.x - YARD_BOUNDS.min.x
  const lines = new GridHelper(size, size / BUILD_CELL, 0xffffff, 0xffffff)
  lines.material.transparent = true
  lines.material.opacity = 0.25
  lines.position.y = 0.01
  scene.add(lines)
  const route = new Line(new BufferGeometry(), new LineBasicMaterial({ color: 0xff006e }))
  scene.add(route)

  let time = 0
  let picked: Hover | null = null
  let path: Vec2[] | null = null
  const pointer = createBuilderPointer({
    canvas: renderer.domElement,
    camera,
    scene,
    grid,
    limits: { bounds: YARD_BOUNDS, minDistance: 8, maxDistance: 80 },
    view: BUILD_VIEW,
    onPick(hover) {
      picked = hover
      path = findPath(nav, START.position, cellCenter(grid, hover.cell))
      route.geometry.setFromPoints((path ?? []).map((p) => new Vector3(p.x, 0.15, p.z)))
    },
  })
  const loop = createLoop(
    {
      step(dt) {
        time += dt
      },
      render(_alpha, frameSeconds) {
        pointer.frame(frameSeconds)
        stage.render()
      },
    },
    { headless },
  )
  return {
    ready: false,
    state: () => ({ mode, time, view: pointer.view(), hover: pointer.hover(), picked, path }),
    act: () => {
      throw new TypeError('build mode takes pointer and key events, not act')
    },
    step: (seconds) => loop.advance(seconds),
  }
}

function material(color: number): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: 0.85 })
}

/** Boxes for walls, fences and crates, cylinders for posts, on a ground plane. Fences stand below eye height. */
function drawYard(colliders: readonly Collider[]): Group {
  const group = new Group()
  const size = YARD_BOUNDS.max.x - YARD_BOUNDS.min.x
  const ground = new Mesh(new PlaneGeometry(size, size).rotateX(-Math.PI / 2), material(0x7d9a5b))
  ground.receiveShadow = true
  group.add(ground)
  for (const { shape, blocksSight } of colliders) {
    let mesh: Mesh
    if (shape.kind === 'wall') {
      const height = blocksSight ? 2.6 : 1.2
      const length = Math.hypot(shape.b.x - shape.a.x, shape.b.z - shape.a.z)
      mesh = new Mesh(new BoxGeometry(length + shape.thickness, height, shape.thickness), material(blocksSight ? 0x9aa0a6 : 0xc9a227))
      mesh.position.set((shape.a.x + shape.b.x) / 2, height / 2, (shape.a.z + shape.b.z) / 2)
      mesh.rotation.y = -Math.atan2(shape.b.z - shape.a.z, shape.b.x - shape.a.x)
    } else if (shape.kind === 'box') {
      const { min, max } = shape
      mesh = new Mesh(new BoxGeometry(max.x - min.x, 1.4, max.z - min.z), material(0x8b5a2b))
      mesh.position.set((min.x + max.x) / 2, 0.7, (min.z + max.z) / 2)
    } else {
      mesh = new Mesh(new CylinderGeometry(shape.radius, shape.radius, 3, 24), material(0x5c4b3b))
      mesh.position.set(shape.center.x, 1.5, shape.center.z)
    }
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)
  }
  return group
}

function hint(text: string): void {
  const el = document.getElementById('hint')
  if (el) el.textContent = text
}
