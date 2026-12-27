/**
 * R402: a scripted player who goes to the high land's hall by its cable: up the stair, into the cabin, the brake let go, and where it hangs the crank wound at once and on his feet, as one does who knows nothing of what is under him.
 * One who has understood it puts the lamp out and sits still first (mindsTheWay.ts). It reads the whole state, as every scripted player does.
 */
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ChairPart } from '../../contract/ownPark.ts'
import { intoCabin, outOfCabin } from '../breach/cabin.ts'
import { cabinNow } from '../breach/cableways.ts'
import { handAt, isLift } from '../breach/chair.ts'
import { wrapAngle } from '../breach/player.ts'
import { inTheLift } from '../breach/underChair.ts'
import { usableOf } from '../breach/usable.ts'
import { UNDER } from '../data/chair.ts'
import { CABIN } from '../data/ownNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Spot, type Vec2 } from '../geom/vec2.ts'
import { onwardTo } from '../ground/ways.ts'
import { feetOf } from '../ground/world.ts'
import { cellOfWorld } from '../ids.ts'

export interface LiftStep {
  /** Null: the breach bot walks to `goal`, or fights. */
  readonly input: FirstPersonInput | null
  readonly goal?: { readonly at: Vec2; readonly cell: SiteCell }
}

const turned = (b: BreachState, to: Vec2): number => (distance(b.player.at, to) < 0.15 ? 0 : wrapAngle(exact.atan2(-(to.x - b.player.at.x), -(to.z - b.player.at.z)) - b.player.yaw))
/** His hand at a part of the cabin: he turns to it, and has E down once it is that his hand is at. */
function hand(level: BreachLevel, b: BreachState, part: ChairPart, more: Partial<FirstPersonInput> = {}): FirstPersonInput {
  const up = b.player.up as { readonly at: Spot; readonly facing: number }, u = usableOf(level, b), at = handAt({ ...up.at, facing: up.facing }, part as 'brake' | 'lamp' | 'crank')
  // The lamp is looked at, and hangs as high as his eyes.
  const pitch = part === 'lamp' ? -b.player.pitch : 0
  return { ...IDLE_INPUT, yawDelta: turned(b, at), pitchDelta: pitch, use: u?.kind === 'chair' && u.part === part && !(part === 'lamp' && b.useHeld), ...more }
}

/** One tick on the way there and in it; null where no cable goes to a hall, or he is through. */
export function liftStep(level: BreachLevel, b: BreachState, threatened: boolean): LiftStep | null {
  const here = inTheLift(level, b)
  if (here !== null) return { input: here.x.does === 'stands' ? hand(level, b, 'brake') : here.x.does === 'hangs' ? hand(level, b, 'crank') : IDLE_INPUT }
  const line = level.own?.lines?.findIndex(isLift) ?? -1, n = b.cables?.[line]
  if (n?.chair === undefined || n.chair.does !== 'stands' || b.player.underground !== null) return null
  const c = level.own!.lines![line]!, s = c.stations[isLift(c) ? c.lift.station : 0]!, { foot } = s.stair, { player } = b, feet = feetOf(level, player)
  // The cabin stands at the deck's end, farther off its middle than a gondola's stop (rideBot.ts `onDeck`).
  const up = Math.abs(feet - s.deck) < 0.7 && distance(player.at, s.at) < 9, climbs = up || (distance(player.at, foot) < distance(foot, s.stair.head) + 1.5 && feet > s.y + 0.5)
  if (!climbs && (threatened || distance(player.at, foot) > 1.6)) return { input: null, goal: { at: foot, cell: cellOfWorld(foot, level.cellWorldMetres)! } }
  const p = cabinNow(c, n, n.cabin), door: Spot = { x: p.x + exact.cos(p.facing) * 1.7, z: p.z - exact.sin(p.facing) * 1.7, y: s.deck }, to = up && (distance(player.at, door) < 0.5 || distance(player.at, p) < 1.75) ? p : door
  // Its open side may look away from the stair: round it then, by the end he is nearer to.
  const me = intoCabin(p, player.at), end = (me.z >= 0 ? 1 : -1) * (CABIN.half.z + 0.95), round = !up || me.x > CABIN.half.x ? null : outOfCabin(p, Math.abs(me.z) < CABIN.half.z + 0.6 ? { x: Math.min(me.x, -CABIN.half.x - 0.6), z: end } : { x: 1.7, z: end })
  const aim = round ?? (to === p || distance(player.at, to) < 1.5 ? to : (onwardTo(level, { ...player.at, y: feet }, door)?.aim ?? to))
  return { input: { ...IDLE_INPUT, moveZ: 1, yawDelta: turned(b, aim) } }
}

/** The same half minute for one who has understood it: the lamp out, down behind the side and still until what is under him has gone, or nothing has come; then the crank, low. Null: not his now. */
export function sitsStill(level: BreachLevel, b: BreachState): FirstPersonInput | null {
  const here = inTheLift(level, b)
  if (here === null || here.x.does !== 'hangs') return null
  const { x } = here, low = { crouch: true } as const
  if (x.under !== undefined && x.under.does !== 'gone') return x.lit ? hand(level, b, 'lamp') : { ...IDLE_INPUT, ...low }
  if (x.under === undefined && (b.tick - x.since) / TICK_HZ < UNDER.still + 3) return x.lit ? hand(level, b, 'lamp') : { ...IDLE_INPUT, ...low }
  return hand(level, b, 'crank', low)
}
