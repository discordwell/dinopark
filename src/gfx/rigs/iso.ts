/**
 * The builder's and the console's camera (R38): one fixed 2:1 dimetric angle through an
 * orthographic lens, zoomed in steps, its target clamped to the site. Pure placement and picking;
 * src/game/builder/isoPointer.ts turns the mouse, the keys and fingers into moves of this view.
 */
import { OrthographicCamera, Plane, Raycaster, Vector2, Vector3 } from 'three'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import type { Bounds, Vec2 } from '../../core/geom/vec2.ts'

/** What the camera looks at and how far in it is zoomed (an index into PLAN_LOOK.zoomSteps). */
export interface IsoView {
  readonly target: Vec2
  readonly step: number
}

const YAW = (PLAN_LOOK.iso.yawDegrees * Math.PI) / 180
const PITCH = (PLAN_LOOK.iso.pitchDegrees * Math.PI) / 180
/** From the target toward the camera. */
const BACK = new Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH))
/** Far enough back that nothing on the site is behind the camera. */
const DISTANCE = 2000

/** The ground direction that runs to the right of the screen, and the one that runs up it (away from the camera). */
export const SCREEN_RIGHT: Vec2 = { x: Math.cos(YAW), z: -Math.sin(YAW) }
export const SCREEN_UP: Vec2 = { x: -Math.sin(YAW), z: -Math.cos(YAW) }

export const halfHeight = (step: number): number => PLAN_LOOK.zoomSteps[Math.max(0, Math.min(PLAN_LOOK.zoomSteps.length - 1, step))]!

export function createIsoCamera(): OrthographicCamera {
  return new OrthographicCamera(-1, 1, 1, -1, 1, DISTANCE * 3)
}

/** Places `camera` for `view` on a canvas `aspect` wide for its height. */
export function applyIso(camera: OrthographicCamera, view: IsoView, aspect: number): void {
  const h = halfHeight(view.step)
  camera.left = -h * aspect
  camera.right = h * aspect
  camera.top = h
  camera.bottom = -h
  camera.position.set(view.target.x + BACK.x * DISTANCE, BACK.y * DISTANCE, view.target.z + BACK.z * DISTANCE)
  camera.up.set(0, 1, 0)
  camera.lookAt(view.target.x, 0, view.target.z)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

export const clampIso = (view: IsoView, bounds: Bounds): IsoView => ({
  target: { x: Math.min(bounds.max.x, Math.max(bounds.min.x, view.target.x)), z: Math.min(bounds.max.z, Math.max(bounds.min.z, view.target.z)) },
  step: Math.max(0, Math.min(PLAN_LOOK.zoomSteps.length - 1, Math.round(view.step))),
})

/** The share of the view's height kept clear at its top and bottom (the bar, the advisor) when it frames ground. */
export interface FitRoom {
  readonly top: number
  readonly bottom: number
}

/**
 * The closest zoom step that shows all of `ground` on a canvas `aspect` wide for its height, its
 * middle at the middle of the room left between `room`'s top and bottom shares.
 */
export function fitIso(ground: Bounds, aspect: number, room: FitRoom): IsoView {
  const sin = Math.sin(PITCH)
  const { halfWide, halfTall } = onScreen(ground)
  const clear = Math.max(0.2, 1 - room.top - room.bottom)
  const need = Math.max(halfTall / clear, halfWide / aspect)
  const steps = PLAN_LOOK.zoomSteps
  const found = steps.findIndex((h) => h >= need)
  const step = found < 0 ? steps.length - 1 : found
  // The ground's middle sits in the middle of the room: the view's own middle is that far below it on screen.
  const h = halfHeight(step)
  const shift = (room.bottom - room.top) * h
  const middle = { x: (ground.min.x + ground.max.x) / 2, z: (ground.min.z + ground.max.z) / 2 }
  // Screen up by `shift` metres of view height is `shift / sin` metres along the ground's SCREEN_UP.
  const target = { x: middle.x - (SCREEN_UP.x * shift) / sin, z: middle.z - (SCREEN_UP.z * shift) / sin }
  return { target, step }
}

/** Half the width and half the height, in view metres, that `ground` covers on screen, seen from `yaw` (radians). */
function onScreen(ground: Bounds, yaw = YAW): { halfWide: number; halfTall: number } {
  const sin = Math.sin(PITCH)
  const right = { x: Math.cos(yaw), z: -Math.sin(yaw) }
  const up = { x: -Math.sin(yaw), z: -Math.cos(yaw) }
  const corners = [ground.min, { x: ground.max.x, z: ground.min.z }, ground.max, { x: ground.min.x, z: ground.max.z }]
  const across = corners.map((c) => c.x * right.x + c.z * right.z)
  const tall = corners.map((c) => (c.x * up.x + c.z * up.z) * sin)
  return { halfWide: (Math.max(...across) - Math.min(...across)) / 2, halfTall: (Math.max(...tall) - Math.min(...tall)) / 2 }
}

/**
 * A camera at the plan's angle that fits `ground` exactly to a picture `aspect` wide for its height, at
 * no zoom step: the ground's middle at the picture's middle, `margin` of the half-height spare for what
 * stands up off the ground. `northUp` turns it to look due north at the same pitch, so the site's edges
 * run across and straight up the picture (the breach's held map; the builder never turns).
 */
export function isoPictureCamera(ground: Bounds, aspect: number, margin = 0.04, northUp = false): OrthographicCamera {
  const yaw = northUp ? 0 : YAW
  const { halfWide, halfTall } = onScreen(ground, yaw)
  const h = Math.max(halfTall, halfWide / aspect) * (1 + margin)
  const camera = createIsoCamera()
  const middle = { x: (ground.min.x + ground.max.x) / 2, z: (ground.min.z + ground.max.z) / 2 }
  applyIso(camera, { target: middle, step: 0 }, aspect)
  if (northUp) {
    // From due south, as high: the same pitch, the turn alone changed.
    camera.position.set(middle.x, BACK.y * DISTANCE, middle.z + Math.cos(PITCH) * DISTANCE)
    camera.lookAt(middle.x, 0, middle.z)
    camera.updateMatrixWorld()
  }
  camera.left = -h * aspect
  camera.right = h * aspect
  camera.top = h
  camera.bottom = -h
  camera.updateProjectionMatrix()
  return camera
}

const GROUND = new Plane(new Vector3(0, 1, 0), 0)
const raycaster = new Raycaster()

/** The ground point at a pixel of a canvas, in CSS pixels relative to its top-left corner. */
export function isoGroundAt(camera: OrthographicCamera, width: number, height: number, px: number, py: number): Vec2 | null {
  raycaster.setFromCamera(new Vector2((px / width) * 2 - 1, 1 - (py / height) * 2), camera)
  const hit = raycaster.ray.intersectPlane(GROUND, new Vector3())
  return hit && { x: hit.x, z: hit.z }
}

/** Where a ground point lands on the canvas, in CSS pixels relative to its top-left corner. */
export function isoScreenAt(camera: OrthographicCamera, width: number, height: number, x: number, z: number, y = 0): { x: number; y: number } {
  const p = new Vector3(x, y, z).project(camera)
  return { x: ((p.x + 1) / 2) * width, y: ((1 - p.y) / 2) * height }
}

/** The view zoomed by `by` steps (negative zooms in) about a ground point, which stays under the same pixel. */
export function zoomAbout(view: IsoView, by: number, about: Vec2, bounds: Bounds): IsoView {
  const step = Math.max(0, Math.min(PLAN_LOOK.zoomSteps.length - 1, view.step + by))
  const k = halfHeight(step) / halfHeight(view.step)
  // In an orthographic view, a point keeps its pixel when its offset from the target scales with the zoom.
  const target = { x: about.x + (view.target.x - about.x) * k, z: about.z + (view.target.z - about.z) * k }
  return clampIso({ target, step }, bounds)
}
