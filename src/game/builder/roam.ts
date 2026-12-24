/** Unit `park-screens`. How an animal ambles round its pen on the plan: drawn only, never part of the game. */
import type { ClipName } from '../../contract/asset-names.ts'
import type { PenPlan } from '../../contract/view.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'

export interface RoamPose {
  readonly x: number
  readonly z: number
  readonly facing: number
  readonly clip: 'walk' | 'idle'
}

/** Where an animal stands and what it does, when somebody else has its day (src/game/running/life.ts). */
export interface AnimalPose {
  readonly x: number
  readonly z: number
  readonly facing: number
  readonly clip: ClipName
  /** It stands turned to something: drawn facing just that way, not in profile. */
  readonly held: boolean
  /** Seconds into its clip, where the screen's own time will not do: a swing of a tail, a charge. */
  readonly time?: number
  /** Metres over the ground: on the roof of a glass tunnel, or in the air over it (R351). */
  readonly y?: number
}

/** Seconds of walking between rests. */
const WALK_SECONDS = 7

const { x: [x0, x1], z: [z0, z1] } = PLAN_LOOK.roamGround
/** The figure of eight's depth for its width. */
const DEPTH = (z1 - z0) / (x1 - x0)

/** The figure of eight (sin v, DEPTH sin 2v) on a unit radius: the ground covered for each radian of v, on average. */
const EIGHT_PER_RADIAN = (() => {
  const steps = 720
  let length = 0
  for (let i = 0; i < steps; i++) {
    const v = (i / steps) * 2 * Math.PI
    length += Math.hypot(Math.cos(v), 2 * DEPTH * Math.cos(2 * v))
  }
  return length / steps
})()

/**
 * Where the animal of `pen` stands `seconds` into the screen: it walks a figure of eight on the dry
 * ground of its pen (PLAN_LOOK.roamGround), rests, and walks on. A pure function of the pen and the
 * time, so a frame can be redrawn.
 */
export function roam(pen: PenPlan, seconds: number): RoamPose {
  const cx = pen.x + (pen.span * (x0 + x1)) / 2
  const cz = pen.z + (pen.span * (z0 + z1)) / 2
  const r = (pen.span * (x1 - x0)) / 2
  const period = WALK_SECONDS + PLAN_LOOK.roamRest
  // Each pen starts at another point of its loop and of its rest.
  const t = seconds + pen.pen * 2.7
  const walked = Math.floor(t / period) * WALK_SECONDS + Math.min(t % period, WALK_SECONDS)
  const resting = t % period > WALK_SECONDS
  const u = (walked * PLAN_LOOK.roamSpeed) / (r * EIGHT_PER_RADIAN) + pen.pen
  const at = (v: number) => ({ x: cx + r * Math.sin(v), z: cz + r * DEPTH * Math.sin(2 * v) })
  const here = at(u)
  const ahead = at(u + 0.01)
  return { x: here.x, z: here.z, facing: Math.atan2(ahead.x - here.x, ahead.z - here.z), clip: resting ? 'idle' : 'walk' }
}

/**
 * R50: where an animal guests feed by hand stands, `length` metres long as drawn: at the fence
 * nearest its feeding deck, facing the deck, its head PLAN_LOOK.handFed.reachMetres over the fence,
 * eating. Null when its pen has no feeding deck.
 */
export function feedingPose(pen: PenPlan, length: number): { readonly x: number; readonly z: number; readonly facing: number; readonly clip: 'eat' } | null {
  const deck = pen.feeding
  if (!deck) return null
  // The fence point nearest the deck, and the way out of the pen toward it.
  const fx = Math.min(pen.x + pen.span, Math.max(pen.x, deck.x))
  const fz = Math.min(pen.z + pen.span, Math.max(pen.z, deck.z))
  const dx = deck.x - fx
  const dz = deck.z - fz
  const d = Math.hypot(dx, dz) || 1
  const ux = dx / d
  const uz = dz / d
  // The body's middle half its length back from the head, which reaches over the fence.
  const back = length / 2 - PLAN_LOOK.handFed.reachMetres
  return { x: fx - ux * back, z: fz - uz * back, facing: Math.atan2(ux, uz), clip: 'eat' }
}
