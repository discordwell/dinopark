/**
 * R354: an area's own keepers' hall in the frame (src/core/data/halls.ts; the art is src/assets/looks/brochure/halls): what of it stands still, and what moves in it: the thing done by
 * hand, the young one of the hatchery, what looks down the shaft of the high land. roomPieces.ts lays its doors, its tunnels and its pens' board as every room's.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { ZoneNight, ZoneRoom } from '../../contract/room.ts'
import type { EntityView, OpeningMoment, SoundCue, Vec3 } from '../../contract/view.ts'
import { overOf, youngBy, youngOnItsWay } from '../breach/hallAt.ts'
import { depthUnder, hallFacing, hallPoint, inHallFrame, inTheRoom, planOf } from '../breach/roomPlace.ts'
import { criesNow } from '../breach/youngOne.ts'
import { lookOf } from '../data/genes.ts'
import { ROOM } from '../data/room.ts'
import { HALL_SOUND } from '../data/hallSound.ts'
import { WARNING } from '../data/look.ts'
import { SILENCE } from '../data/silences.ts'
import { TERMINAL } from '../data/terminal.ts'
import { HALL_IDS, HALL_WORK, TUBS, YOUNG_ONE, type Grown, type HallId } from '../data/halls.ts'
import { LATER_IDS } from '../data/laterHalls.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { entity, v3 } from './parkPlan.ts'
import { behindShare } from '../breach/behindHim.ts'
import { isWet } from '../breach/terminal.ts'
import { behindEntities, behindMoments } from './behindView.ts'
import { bottleMoments, bottleThings, headAtHim } from './bottleView.ts'
import { overSound } from './belowView.ts'

/** The hall's number in the art: its kind's, and after those a later zone's room's (halls/index.ts `drawn`); null: it is the room every park has. */
export const hallIndex = (room: Pick<ZoneRoom, 'hall' | 'plan'>): number | null => (planOf(room) === undefined ? null : room.plan === undefined ? HALL_IDS.indexOf(room.hall as HallId) : HALL_IDS.length + LATER_IDS.indexOf(room.plan))
/** Whose walls it has, by the same numbers: always its own kind's, whichever room lies under it; null: the keepers' (a resort has none of its own). */
export const wallIndex = (room: Pick<ZoneRoom, 'hall' | 'plan'>): number | null => { const i = HALL_IDS.indexOf(room.hall as HallId); return i < 0 ? null : i }

const at3 = (p: Vec2, y: number): Vec3 => v3(p.x, y, p.z)
const clamp = (t: number): number => Math.max(0, Math.min(1, t))

/** How far something stands over the shaft of the high land's hall, 0 to 1: it comes while he is at the wires (R418), and goes once he has seen it, or by itself. */
export const shadeOver = (room: Pick<ZoneRoom, 'hall' | 'plan' | 'silence'>, night: ZoneNight, tick: number): number => (planOf(room)?.over === 'looks' ? behindShare(room, night, tick) : 0)

/** Where the young one is, and how it lies: by the cold tub till its lamp burns, then in its straw; and after a bottle where it goes (R433). */
function youngOne(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'tick' | 'young' | 'bottles'>, room: ZoneRoom, night: ZoneNight, key: string, floor: number): EntityView[] {
  const { tick, young } = b, kind = youngBy(level, room) as Grown, from = young === undefined ? TUBS.young.hides : inHallFrame(room, young.at)
  const born = level.yard?.genes === undefined ? {} : { traits: lookOf(level.yard.species, level.yard.genes) }
  const { share, at: p } = youngOnItsWay(tick, night.own?.done, from), way = { x: TUBS.young.lies.x - from.x, z: TUBS.young.lies.z - from.z }
  const seconds = tick / TICK_HZ, up = share > YOUNG_ONE.up ? YOUNG.straw * clamp((share - YOUNG_ONE.up) / 0.12) : 0
  const toward = share > 0 ? exact.atan2(way.x, way.z) : exact.atan2(-1, -0.35)
  // 407: with somebody by it, before its lamp burns (breach/youngOne.ts).
  if (young !== undefined && (share === 0 || young.out === true)) {
    const slept = young.lies === undefined ? null : (tick - young.lies) / TICK_HZ, over = headAtHim(level, b, room, floor - depthUnder(level, room))
    return [entity(`${key}:young`, `animal.${kind}`, at3(young.at, floor), { facing: young.facing, scale: YOUNG.scale[kind] ?? 0.2, ...born, ...(over === undefined ? {} : { over }), ...(slept !== null ? { clip: 'stunned' as const, clipTime: Math.min(60, slept * 1.4) } : young.walks ? { clip: 'walk' as const, clipTime: seconds * 2.2 } : { clip: 'idle' as const, clipTime: seconds * 1.6 }) })]
  }
  const look = share > 0 ? { clip: share < 1 ? ('walk' as const) : ('idle' as const) } : { clip: 'idle' as const }
  return [entity(`${key}:young`, `animal.${kind}`, at3(hallPoint(room, p), floor + up), { facing: hallFacing(room) + toward, scale: YOUNG.scale[kind] ?? 0.2, ...born, ...look, clipTime: share > 0 && share < 1 ? seconds * 2.2 : share === 1 ? 0.2 * exact.sin(seconds * 0.9) + 0.4 : seconds * 1.6, ...(share === 1 ? { tilt: 0 } : {}) })]
}
/** Its size beside a grown one's, and how high the straw of its tub stands. */
const YOUNG = { scale: { triceratops: 0.24, stegosaurus: 0.23, diplodocus: 0.11, gallimimus: 0.33 } as Readonly<Partial<Record<SpeciesId, number>>>, straw: 0.62 } as const

/** What of an area's own hall moves or changes: its shell with its lamps, the thing done by hand, and who is in it. `floor`: its floor, world y. */
export function hallLife(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'tick' | 'withYou' | 'young' | 'bottles'>, room: ZoneRoom, z: number, key: string, floor: number): EntityView[] {
  const which = hallIndex(room)
  if (which === null) return []
  const night = b.rooms!.zones[z]!, own = night.own, facing = hallFacing(room), at = at3(room.room.at, floor), seconds = b.tick / TICK_HZ
  const shade = shadeOver(room, night, b.tick)
  // 598: a bell that has rung is pulled anew.
  const thing = own?.done !== undefined && !(own.rung !== undefined && own.share > 0) ? { clip: 'on' as const, clipTime: (b.tick - own.done) / TICK_HZ } : { clip: 'hold' as const, clipTime: own?.share ?? 0 }
  return [
    // R402: with the cable's shaft going on up from it, the sky is at the top of that.
    entity(`${key}:floor`, 'keeper.own.hall', at, { facing, variant: which + (level.own?.lines?.some((c) => c.lift !== undefined) === true ? 100 : 0), ...(shade > 0 ? { clip: 'on' as const, clipTime: shade } : { clip: 'idle' as const, clipTime: seconds }) }),
    ...(planOf(room)?.work === undefined ? [] : [entity(`${key}:thing`, 'keeper.own.thing', at, { facing, variant: which, ...thing })]),
    ...(planOf(room)?.work?.what === 'lamp' ? [...youngOne(level, b, room, night, key, floor), ...bottleThings(b, key, floor)] : []),
    ...behindEntities(level, b, room, z, key, floor),
  ]
}

/** What a hall sounds like by itself, what is small in it, and what gathers over it: each sound once (OpeningMoment). `floor`: its floor, world y. */
export function hallMoments(level: BreachLevel, b: BreachState, room: ZoneRoom, seconds: number, floor: number): OpeningMoment[] {
  const plan = planOf(room), z = level.rooms!.indexOf(room), night = b.rooms!.zones[z]!, out: OpeningMoment[] = []
  if (plan === undefined) return []
  const within = inTheRoom(room, b.player.at), H = HALL_HEARS[wallIndex(room) === null ? 'townroad' : (room.hall as HallId)], over = overOf(level, room)
  const every = (key: string, period: number, cue: () => SoundCue, when = true): void => { const n = Math.floor(seconds / period); if (when && seconds - n * period < WARNING.momentWindow) out.push({ key: `hall:${key}:${n}`, cue: cue() }) }
  const at = (x: number, z_: number, high: number): Vec3 => at3(hallPoint(room, { x, z: z_ }), floor + high), done = night.own?.done, metres = distance(b.player.at, room.room.at)
  if (within) every('bed', H.every, () => ({ sound: H.bed, at: at(0, 0, 3), volume: 1 }), !(plan.work?.what === 'damper' && done !== undefined))
  if (within && H.small !== undefined) every('small', H.small.every, () => ({ sound: H.small!.sound, at: at(some(b.tick) * plan.half.wide * 0.7, some(b.tick + 7) * plan.half.long * 0.6, 1.2), volume: 0.8 }), !(plan.work?.what === 'hoist' && done !== undefined))
  // The young one, till its lamp burns; the terminal that spits in the wet, heard all down the tunnels before the hall is seen.
  if (plan.work?.what === 'lamp' && done === undefined && metres < HALL_WORK.cry.metres) {
    const its = b.young === undefined ? at(TUBS.young.hides.x, TUBS.young.hides.z, 0.3) : at3(b.young.at, floor + 0.3)
    every('cry', HALL_WORK.cry.every, () => ({ sound: 'hall.peep', at: its, volume: 1 }), criesNow(b))
    // Somebody is down by it, or it is fed: it talks to itself, low; and then it breathes as one that sleeps.
    every('talks', 6.2, () => ({ sound: 'hall.peep', at: its, volume: 0.25 }), b.young !== undefined && b.young.lies === undefined && b.young.sits > 3 && b.young.fed === undefined)
    every('sleeps', 5.2, () => ({ sound: 'animal.sleep', at: its, volume: 0.4 }), b.young?.lies !== undefined && b.tick - b.young.lies > 3 * TICK_HZ)
  }
  if (plan.work?.what === 'lamp') {
    const y = b.young
    every('full', 7.7, () => ({ sound: 'hall.peep', at: at3(y!.at, floor + 0.3), volume: 0.2 }), y?.fed !== undefined && y.lies === undefined && b.bottles?.held === undefined)
    out.push(...bottleMoments(b, room, seconds, floor))
  }
  out.push(...behindMoments(b, room, z, seconds, floor))
  if (isWet(level, b, z) && metres < HALL_WORK.wet.metres) every('wet', HALL_WORK.wet.every, () => ({ sound: 'wire.spits', at: at(0, plan.half.long - 1, 1.2), volume: 1 }))
  // What gathers, once its horns bark over the ground: at the first of them, and on for a while after they are still.
  // R371: over the last nobody does; over the one that is answered, only once it has been. R418: over the high land's shaft it is one, that comes once (behindHim.ts).
  const held = night.thrownAt === undefined ? (sounded(night) ? 0 : null) : (b.tick - night.thrownAt) / TICK_HZ, since = over === undefined || over === 'looks' || room.silence === 'nobody' || (room.silence === 'answered' && (held ?? 0) < SILENCE.answered.last + 2) ? null : held
  // Warm, the young one's mother is not heard; the herd goes to its feed, and is heard no more over him; what the hoist sent up keeps the pack there, louder for it.
  const what = plan.work?.what, quiet = done !== undefined && (what === 'lamp' || ((what === 'feed' || what === 'smoke') && (b.tick - done) / TICK_HZ > 3) || (what === 'beam' && night.thrownAt === undefined))
  // A later zone's machine, while it runs, down the tunnels as well.
  const goes = plan.work?.sounds?.goes
  if (goes !== undefined && done !== undefined && (b.tick - done) / TICK_HZ < HALL_WORK.runs[what!] && metres < HALL_WORK.wet.metres) every('goes', goes[1], () => ({ sound: goes[0], at: at(plan.work!.at.x, plan.work!.at.z, 1), volume: 1 }))
  if (since !== null && since < OVER_STAYS && !quiet && metres < 60) every('over', night.thrownAt === undefined ? 3.4 : 5.2, () => { const p = hallPoint(room, { x: some(b.tick + 3) * plan.half.wide, z: some(b.tick + 11) * plan.half.long * 0.7 }); return { sound: overSound(over!), at: v3(p.x, 0, p.z), volume: 1, over: ROOM.floorDepthMetres } })
  return out
}
/** Each hall's own bed and how often its grain begins again, and what small thing is heard in it now and then. */
const HALL_HEARS: Readonly<Record<HallId, { readonly bed: SoundCue['sound']; readonly every: number; readonly small?: { readonly sound: SoundCue['sound']; readonly every: number } }>> = {
  hatchery: { bed: 'hall.warm', every: HALL_SOUND.beds.warm.every, small: { sound: 'hall.tap', every: 6.3 } },
  stables: { bed: 'hall.grain', every: HALL_SOUND.beds.grain.every },
  high: { bed: 'hall.wind', every: HALL_SOUND.beds.wind.every },
  safari: { bed: 'hall.cold', every: HALL_SOUND.beds.cold.every, small: { sound: 'hall.hooks', every: 7.1 } },
  aviary: { bed: 'hall.sea', every: HALL_SOUND.beds.sea.every, small: { sound: 'hall.wing', every: 8.3 } },
  // The tree moves in the storm and its pipe has the wind in it; something taps in the wood. Under the town road the lamps hum and the clock ticks; keys and hooks stir as something goes over.
  // Who taps in the wood is there to be found (R389, view/unaskedView.ts).
  woods: { bed: 'hall.wind', every: HALL_SOUND.beds.wind.every },
  townroad: { bed: 'hall.warm', every: HALL_SOUND.beds.warm.every, small: { sound: 'hall.hooks', every: 9.7 } },
}
/** So long after the horns are still they are over him. */
const OVER_STAYS = 30
/** A number from -1 to 1 that changes with the tick a sound begins at. */
const some = (n: number): number => exact.sin(n * 12.9898) * exact.sin(n * 0.731)

/** Whether the horns over a hall have barked, or are still for good (what gathers over it comes then). */
export const sounded = (night: ZoneNight): boolean => night.thrownAt !== undefined || night.lever >= TERMINAL.pulls[0]!
