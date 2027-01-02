/**
 * Unit `breach-core`. How a night begins (R446): in the control room under the blast shutters (shutters.ts), down its tunnel, by the door's wheel, and out (outThere.ts). It runs on the command center's fixed plan
 * (src/core/data/opening.ts), placed in the world by `level.opening`; the park's animals and the big one wait until it ends.
 */
import type { BreachEvent, BreachState, FirstPersonInput, OpeningState, PlayerState, SceneAnimal } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { DOGS, OPENING, OPENING_PLAN } from '../data/opening.ts'
import { PLAYER } from '../data/breach.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { distance, lerp } from '../geom/vec2.ts'
import { openingPoint } from '../geom/planPoint.ts'
import { wrapAngle } from './player.ts'
import { planPoint, yawTo } from './openingPlan.ts'
import { advanceShutters } from './shutters.ts'
import { advanceOut } from './outThere.ts'
export { openingPoint, type PlanPoint } from '../geom/planPoint.ts'
export { planPoint } from './openingPlan.ts'
export { runsFor } from './openingHunter.ts'

const EPSILON = 1e-9

/** Where you stand at the cut: in the dome, facing the console, with full sprint. */
export function openingPlayer(level: BreachLevel): PlayerState {
  return {
    at: openingPoint(level, OPENING_PLAN.spawn),
    yaw: wrapAngle(level.opening.outward + Math.PI),
    pitch: 0,
    stance: 'walk',
    sprintLeft: PLAYER.sprintSeconds,
    underground: null,
    inside: null,
    walkedMetres: 0,
    cooldown: 0,
  }
}

/** The scene at the cut, before the night is laid (oneNight.ts has the shutters come down). */
export const startOpening = (): OpeningState => ({ beat: 'dome', beatSeconds: 0, sinceCut: 0, raptor: null, doorShut: 0, deaths: 0 })

/** One tick of the opening. Returns the breach with its opening moved on, or, when it is over, `done`: the caller starts the breach proper from it. */
export function advanceOpening(level: BreachLevel, b: BreachState, input: FirstPersonInput): { readonly state: BreachState; readonly done: boolean; readonly events: readonly BreachEvent[] } {
  const o = b.opening as OpeningState, dt = TICK_SECONDS, sinceCut = o.sinceCut + dt
  // A night that is laid without its control room, as a test lays one, has no scene: he stands at the door, or where the guard post lets him go.
  if (o.shutters === undefined && o.out === undefined) {
    const post = level.way?.checkpoint.back ?? null, player = o.beat === 'map' ? b.player : outAtTheDoor(level, b.player)
    return { state: { ...b, player: post === null ? player : { ...player, at: post.at, yaw: post.yaw, pitch: 0 } }, done: true, events: [] }
  }
  if (o.beat !== 'outside' && o.beat !== 'map') return advanceShutters(level, b, o, input, sinceCut)
  // 531: first its wheel, his face to it.
  if (o.beat === 'outside' && o.dogs !== undefined && o.dogs < 1) {
    const dogs = Math.min(1, o.dogs + dt / (input.use ? DOGS.seconds : DOGS.ownArmSeconds))
    return { state: { ...b, opening: { ...o, sinceCut, dogs: dogs > 1 - EPSILON ? 1 : dogs, raptor: o.raptor === null ? null : atTheLeaf(level, o.raptor, dt) } }, done: false, events: [] }
  }
  return advanceOut(level, b, o, input, sinceCut)
}
/** Him, outside the tunnel's door with his back to it. */
export const outAtTheDoor = (level: BreachLevel, was: PlayerState): PlayerState => ({ ...was, at: openingPoint(level, OPENING_PLAN.outside), yaw: level.opening.outward, pitch: 0, stance: 'walk' })

/** The raptor behind the shut door: it runs the rest of the tunnel and throws itself at the leaf (`attack`, from that moment on). */
function atTheLeaf(level: BreachLevel, a: SceneAnimal, dt: number): SceneAnimal {
  if (a.clip === 'attack' && dt > 0) return { ...a, clipSeconds: a.clipSeconds + dt }
  const leaf = openingPoint(level, { u: 0, v: OPENING.raptorReachMetres }), left = distance(a.at, leaf), step = OPENING.raptorSpeed * dt
  if (left <= Math.max(step, 0.3) || planPoint(level, a.at).v <= OPENING.raptorReachMetres) return { ...a, at: leaf, facing: yawTo(leaf, level.opening.door), clip: 'attack', clipSeconds: 0 }
  return { ...a, at: lerp(a.at, leaf, step / left), facing: yawTo(a.at, leaf), clip: 'run', clipSeconds: a.clip === 'run' ? a.clipSeconds + dt : 0 }
}
