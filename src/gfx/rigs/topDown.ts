import type { PerspectiveCamera } from 'three'
import { add, forward, right, scale, type Bounds, type Vec2 } from '../../core/geom/vec2.ts'

/** The builder's view: the ground point it looks at, how far back the camera is, and its quarter turns (0 to 3). */
export interface TopDownView {
  readonly target: Vec2
  readonly distance: number
  readonly turns: number
}

/** The target stays in `bounds`; the distance stays between the two limits. */
export interface TopDownLimits {
  readonly bounds: Bounds
  readonly minDistance: number
  readonly maxDistance: number
}

/** The camera looks down at this angle below the horizon. */
const PITCH = (55 * Math.PI) / 180

/** Places the camera for `view`. With 0 turns it looks toward -z. */
export function applyTopDown(camera: PerspectiveCamera, view: TopDownView): void {
  const yaw = (view.turns * Math.PI) / 2
  const back = scale(forward(yaw), -view.distance * Math.cos(PITCH))
  camera.position.set(view.target.x + back.x, view.distance * Math.sin(PITCH), view.target.z + back.z)
  camera.rotation.set(-PITCH, yaw, 0, 'YXZ')
  camera.updateMatrixWorld()
}

/** Moves the target by `across` metres to the view's right and `ahead` metres away from the camera. */
export function panView(view: TopDownView, limits: TopDownLimits, across: number, ahead: number): TopDownView {
  const yaw = (view.turns * Math.PI) / 2
  return moveTarget(view, limits, add(scale(right(yaw), across), scale(forward(yaw), ahead)))
}

export const moveTarget = (view: TopDownView, limits: TopDownLimits, by: Vec2): TopDownView =>
  clampView({ ...view, target: add(view.target, by) }, limits)

/** Multiplies the distance by `factor`: above 1 zooms out. */
export const zoomView = (view: TopDownView, limits: TopDownLimits, factor: number): TopDownView =>
  clampView({ ...view, distance: view.distance * factor }, limits)

/** Turns the view a quarter turn about its target: +1 counter-clockwise seen from above. */
export const rotateView = (view: TopDownView, by: 1 | -1): TopDownView => ({ ...view, turns: (view.turns + by + 4) % 4 })

export function clampView(view: TopDownView, { bounds, minDistance, maxDistance }: TopDownLimits): TopDownView {
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
  return {
    target: { x: clamp(view.target.x, bounds.min.x, bounds.max.x), z: clamp(view.target.z, bounds.min.z, bounds.max.z) },
    distance: clamp(view.distance, minDistance, maxDistance),
    turns: view.turns,
  }
}

/** A view of a whole site `width` by `depth` metres from its corner at the origin, and the limits that keep it in sight. */
export function siteRig(width: number, depth: number): { readonly limits: TopDownLimits; readonly view: TopDownView } {
  const across = Math.max(width, depth)
  return {
    limits: { bounds: { min: { x: 0, z: 0 }, max: { x: width, z: depth } }, minDistance: across * 0.06, maxDistance: across * 2 },
    view: { target: { x: width / 2, z: depth / 2 }, distance: across * 0.72, turns: 0 },
  }
}
