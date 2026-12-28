/**
 * From the view of the plan down to a man's eyes, and up again (R444): one fall and no cut. The plan has no perspective; a lens so long that it stands kilometres off sees
 * the same, so the way down is that lens coming nearer and opening, while it turns from looking down to looking ahead.
 */
import { PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import type { IslandView } from './areasScene.ts'

/** Metres off at which the lens sees what the plan shows, for each metre of half its height: 1.6 degrees to either side. */
const OFF = 36
/** Metres before his eyes that the last of the way turns about. */
const BEFORE = 1.2
const rad = (d: number): number => (d * Math.PI) / 180
const { yawDegrees: YAW, pitchDegrees: PITCH } = PLAN_LOOK.iso
const PLAN = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), rad(YAW)).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -rad(PITCH)))
/** The way he looks when he is down: the way the plan looked. */
export const PLAN_AHEAD = Math.atan2(-Math.sin(rad(YAW)), -Math.cos(rad(YAW)))

const look = new Vector3(), target = new Vector3()
/**
 * Sets `lens` at the share `down` of the way (0: the plan's view, 1: his eyes) and gives back half the height it shows where it looks. `view`: the plan's, `origin`: the corner
 * of the area in view on the island; `eye` and `turn`: his eyes, in the area's metres.
 */
export function fly(lens: PerspectiveCamera, down: number, view: IslandView, origin: { readonly x: number; readonly z: number }, eye: Vector3, turn: Quaternion, fov: number): number {
  const open = Math.tan(rad(fov) / 2), far = view.half * OFF
  // Sizes go by ratio, as every zoom here does; the ground slides in step with them.
  const off = far * (BEFORE / far) ** down, wide = (1 / OFF) * (open * OFF) ** down, half = off * wide, last = BEFORE * open, s = (half - view.half) / (last - view.half)
  lens.quaternion.copy(PLAN).slerp(turn, down * down * (3 - 2 * down))
  look.set(0, 0, -1).applyQuaternion(lens.quaternion)
  target.set(view.x - origin.x + (eye.x - view.x + origin.x) * s, eye.y * s, view.z - origin.z + (eye.z - view.z + origin.z) * s)
  lens.position.copy(target).addScaledVector(look, -(off - BEFORE * down))
  lens.fov = (Math.atan(wide) * 360) / Math.PI
  lens.near = Math.max(0.2, off * 0.02)
  return half
}
