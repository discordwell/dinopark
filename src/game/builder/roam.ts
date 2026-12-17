/** Unit `park-screens`. How an animal ambles round its pen on the plan: drawn only, never part of the game. */
import type { PenPlan } from '../../contract/view.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'

export interface RoamPose {
  readonly x: number
  readonly z: number
  readonly facing: number
  readonly clip: 'walk' | 'idle'
}

/** Seconds of walking between rests. */
const WALK_SECONDS = 7

/** The figure of eight (sin v, 0.75 sin 2v) on a unit radius: the ground covered for each radian of v, on average. */
const EIGHT_PER_RADIAN = (() => {
  const steps = 720
  let length = 0
  for (let i = 0; i < steps; i++) {
    const v = (i / steps) * 2 * Math.PI
    length += Math.hypot(Math.cos(v), 1.5 * Math.cos(2 * v))
  }
  return length / steps
})()

/**
 * Where the animal of `pen` stands `seconds` into the screen: it walks a figure of eight inside the
 * pen's fence, rests, and walks on. A pure function of the pen and the time, so a frame can be redrawn.
 */
export function roam(pen: PenPlan, seconds: number): RoamPose {
  const cx = pen.x + pen.span / 2
  const cz = pen.z + pen.span / 2
  const r = pen.span * 0.3
  const period = WALK_SECONDS + PLAN_LOOK.roamRest
  // Each pen starts at another point of its loop and of its rest.
  const t = seconds + pen.pen * 2.7
  const walked = Math.floor(t / period) * WALK_SECONDS + Math.min(t % period, WALK_SECONDS)
  const resting = t % period > WALK_SECONDS
  const u = (walked * PLAN_LOOK.roamSpeed) / (r * EIGHT_PER_RADIAN) + pen.pen
  const at = (v: number) => ({ x: cx + r * Math.sin(v), z: cz + r * 0.75 * Math.sin(2 * v) })
  const here = at(u)
  const ahead = at(u + 0.01)
  return { x: here.x, z: here.z, facing: Math.atan2(ahead.x - here.x, ahead.z - here.z), clip: resting ? 'idle' : 'walk' }
}
