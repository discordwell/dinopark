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
