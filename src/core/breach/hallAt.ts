/**
 * R354: the one thing in an area's keepers' hall that is done by hand (src/core/data/halls.ts `work`), where it is and whether he can reach it. What doing it
 * changes is hallWork.ts; it stands apart so that the hand (usable.ts) reads it without the rules.
 */
import type { BreachState, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import type { Vec3 } from '../../contract/view.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { HALL_WORK, hallOf, OVER_OF, TUBS, YOUNG_OF, YOUNG_ONE, type HallId, type HallOver, type HallPlan, type HallWork } from '../data/halls.ts'
import { OWN_OF, type HallOwn } from '../data/silences.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, forward, right, scale, sub, add, type Vec2 } from '../geom/vec2.ts'
import { clearBelow, hallFacing, hallKind, hallPoint, hatchOfPen, inHallFrame, inTheRoom, planOf } from './roomPlace.ts'

/** The thing of the `z`th zone's hall; undefined: it has none. */
export const hallWorkOf = (level: Pick<BreachLevel, 'rooms'>, z: number): HallPlan['work'] => (level.rooms?.[z] === undefined ? undefined : planOf(level.rooms[z]!)?.work)

/** R418: what a hall has of its own while he is at the wires (data/silences.ts); undefined: it is the landing's, or a night of one park. */
export const hallOwnOf = (room: Pick<ZoneRoom, 'hall' | 'plan'>): HallOwn | undefined => { const kind = hallKind(room); return hallOf(kind) === undefined ? undefined : OWN_OF[kind as HallId] }

/** What is heard over a hall: its kind's; over a later zone's room, those of its pens that there are most of. Undefined: nobody (a keepers' room as every park has it). */
export function overOf(level: Pick<BreachLevel, 'animals'>, room: Pick<ZoneRoom, 'hall' | 'plan' | 'hatches'>): HallOver | undefined {
  const plan = planOf(room)
  if (plan === undefined || plan.over !== undefined) return plan?.over
  const count = new Map<HallOver, number>()
  for (const h of room.hatches) { const s = level.animals.find((a) => a.pen === h.pen)?.species; if (s !== undefined) count.set(OVER_OF[s], (count.get(OVER_OF[s]) ?? 0) + 1) }
  return [...count].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0]
}

/** Whether what is done by hand in the `z`th zone's hall is `what`, and done. */
export const doneIn = (level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'rooms'>, z: number, what: HallWork): boolean => b.rooms?.zones[z]?.own?.done !== undefined && hallWorkOf(level, z)?.what === what

/** What is left of what he does near a hatch of a hall whose machine runs (`drum`), to whatever has ears there: a share of how far it is heard. It comes up by every one of them. */
export function underDin(level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'rooms' | 'tick'>, at: Vec2): number {
  const runs = (level.rooms ?? []).some((r, z) => doneIn(level, b, z, 'drum') && b.tick - b.rooms!.zones[z]!.own!.done! < HALL_WORK.runs.drum * TICK_HZ && r.hatches.some((h) => distance(h.at, at) <= HALL_WORK.din.metres))
  return runs ? HALL_WORK.din.leaves : 1
}

/** Where a hall's thing stands, and the way its front looks (an entity's facing). */
export function workPlace(room: ZoneRoom, work: NonNullable<HallPlan['work']>): { readonly at: Vec2; readonly facing: number } {
  return { at: hallPoint(room, work.at), facing: hallFacing(room) + work.turn }
}

/** Where the hand goes on it, over the hall's floor: out from its front, or, over a tub one walks round, on the side he is. */
export function workHand(room: ZoneRoom, work: NonNullable<HallPlan['work']>, you: Vec2): Vec3 {
  const { at, facing } = workPlace(room, work), d = distance(you, at)
  const out = work.what === 'lamp' ? scale(sub(you, at), 1 / Math.max(d, 1e-6)) : { x: exact.sin(facing), z: exact.cos(facing) }
  const p = add(at, scale(out, work.hand.out))
  return { x: p.x, y: work.hand.high, z: p.z }
}

/** Farther than this from the hand's place on it he does not reach it. */
const REACH = 2.1

/** What is done as often as he likes, and how many seconds after the last time: a bell (598) once its rope hangs still, a machine once it has stopped. */
export const AGAIN: Readonly<Partial<Record<HallWork, number>>> = { bell: HALL_WORK.again.seconds, drum: HALL_WORK.runs.drum }
/** Whether the thing of the `z`th zone's hall is done for the night, or as good as: till it can be done anew, and while the hand that did it has not let go. */
export function workOver(level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'rooms' | 'tick'>, z: number): boolean {
  const own = b.rooms?.zones[z]?.own, work = hallWorkOf(level, z), again = work === undefined ? undefined : AGAIN[work.what]
  return own?.done !== undefined && (again === undefined || own.held === true || b.tick - own.done < again * TICK_HZ)
}
/** What he can do by hand from where he stands in an area's own hall; null: nothing, or it is done. */
export function hallWorkAt(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'tick'>): { readonly zone: number; readonly hand: Vec3 } | null {
  const zone = hatchOfPen(level, b.player.underground)?.zone
  if (zone === undefined || b.rooms === undefined || workOver(level, b, zone)) return null
  const room = level.rooms![zone]!, work = hallWorkOf(level, zone)
  if (work === undefined || !inTheRoom(room, b.player.at)) return null
  const hand = workHand(room, work, b.player.at)
  return distance(hand, b.player.at) <= REACH ? { zone, hand } : null
}

/** What the young one of the hatchery's hall is: the player's own (R433), else the kind there is most of over it. */
export function youngBy(level: Pick<BreachLevel, 'animals' | 'yard'>, room: Pick<ZoneRoom, 'hatches'>): SpeciesId {
  if (level.yard !== undefined) return level.yard.species
  const count = new Map<SpeciesId, number>()
  for (const h of room.hatches) { const s = level.animals.find((a) => a.pen === h.pen)?.species, y = s === undefined ? undefined : YOUNG_OF[s]; if (y !== undefined) count.set(y, (count.get(y) ?? 0) + 1) }
  return [...count].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] ?? 'triceratops'
}

/** Where the hatchery's young one is on the floor, in the hall's frame, `share` of its way from where it stood (`from`) to the straw. */
export function youngOnItsWay(tick: number, done: number | undefined, from: Vec2 = TUBS.young.hides): { readonly share: number; readonly at: { readonly x: number; readonly z: number } } {
  const since = done === undefined ? 0 : (tick - done) / TICK_HZ - HALL_WORK.runs.lamp, share = Math.max(0, Math.min(1, since / YOUNG_ONE.walks))
  const hides = from, { lies } = TUBS.young, way = { x: lies.x - hides.x, z: lies.z - hides.z }, long = exact.hypot2(way.x, way.z)
  // Into the straw by the side it comes from.
  const in_ = (long - TUBS.radius * 0.35) / long
  return { share, at: { x: hides.x + way.x * in_ * share, z: hides.z + way.z * in_ * share } }
}
/** His foot stops at the young one of the hatchery, and he goes round it (playtest far-5, 4183 to 4186: he walked through it). `was`: where he stood. */
export function roundYoung(level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'rooms' | 'tick' | 'young'>, was: Vec2, player: PlayerState): PlayerState {
  if (player.underground === null || b.rooms === undefined) return player
  for (const [z, room] of (level.rooms ?? []).entries()) {
    if (hallWorkOf(level, z)?.what !== 'lamp') continue
    const { share, at } = youngOnItsWay(b.tick, b.rooms.zones[z]!.own?.done, b.young === undefined ? undefined : inHallFrame(room, b.young.at)), out = b.young?.out === true
    if (share > YOUNG_ONE.up && !out) return player
    const young = out ? b.young!.at : hallPoint(room, at), off = sub(player.at, young), d = distance(player.at, young)
    // Whoever it came up to may go away from it.
    if (d >= YOUNG_ONE.keeps || d >= distance(was, young) - 1e-6) return player
    const by = d < 1e-6 ? was : add(young, scale(off, YOUNG_ONE.keeps / d))
    return { ...player, at: distance(was, young) >= YOUNG_ONE.keeps - 0.02 && clearBelow(room, by) ? by : was }
  }
  return player
}
/** The way from a hall's middle to its terminal, and that wall's right as he faces it. */
export const hallAxes = (room: Pick<ZoneRoom, 'lever'>): { readonly ahead: Vec2; readonly right: Vec2 } => ({ ahead: forward(room.lever.facing), right: right(room.lever.facing) })
