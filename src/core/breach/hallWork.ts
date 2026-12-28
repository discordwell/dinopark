/**
 * R354: one tick of the thing done by hand in an area's keepers' hall, and what it changes over his head. Held it goes on, let go it falls back, done it is done for the
 * night. None of it is needed to get out but the damper, for the rain runs down behind the terminal; each of the others does something for whoever has to come up again:
 *
 * - `lamp`: the young one is warm. What stands over the hatches of the hatchery goes, and its large ones come to no bark of the horns (rooms.ts `calledUp`).
 * - `feed`: what is kept in the stables' pens goes to where it is fed, head down, and leaves the hatches.
 * - `hoist`: the hunters that walk the range come to what was sent up, over the hall, and are nowhere else.
 * - `beam`: the wings go up all at once, and what lay at the hatches with them.
 * - `smoke`: it goes up by the hatches; what is kept in the woods' pens goes from it to where it is fed, as at the stables.
 * - `bell`: the hunters that walk about the town's road come to where it rings, over the hall, and are nowhere else. It rings as often as it is pulled, and fewer of them come each time (598).
 * - `drum`: a machine in a later zone's room runs, and what he does by the hatches is hardly heard for its din (hallAt.ts `underDin`). It stops by itself, and is set going as often as he likes.
 */
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { RoomsNight, ZoneNight, ZoneRoom } from '../../contract/room.ts'
import { HALL_WORK } from '../data/halls.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { add, distance, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { groundAt } from '../ground/world.ts'
import { tickOf } from '../ids.ts'
import { standGuard } from './animals/prowl.ts'
import { IGNORING } from './animals/step.ts'
import { AGAIN, hallWorkOf, workOver, workPlace } from './hallAt.ts'
import { keptPenOf, layAt } from './roomPlace.ts'
import { waits } from './rooms.ts'
import { usableOf } from './usable.ts'

/** Let go short of its end it falls back so much faster than it was drawn. */
const FALLS = 1.6

const withOwn = (s: BreachState, z: number, own: ZoneNight['own']): BreachState => {
  const rooms: RoomsNight = s.rooms!
  return { ...s, rooms: { ...rooms, zones: rooms.zones.map((x, i) => (i === z ? { ...x, own: own! } : x)) } }
}

/** One tick of it, `use` held or not. */
export function stepHallWork(level: BreachLevel, b: BreachState, use: boolean, events: GameEvent[]): BreachState {
  if (level.rooms === undefined || b.rooms === undefined || b.player.underground === null) return b
  const works = use ? usableOf(level, b) : null
  let s = b
  level.rooms.forEach((room, z) => {
    const work = hallWorkOf(level, z), was = b.rooms!.zones[z]!.own
    if (work === undefined) return
    if (was?.held === true && !use) { const { held: _h, ...rest } = was; s = withOwn(s, z, rest); return }
    if (workOver(level, b, z)) return
    // 598: what has been rung is `done` all the while it is pulled anew.
    const share = was?.share ?? 0, rang = was?.done === undefined ? {} : { done: was.done, rung: was.rung ?? 1 }
    if (works?.kind !== 'own' || works.zone !== z) {
      if (share > 0) s = withOwn(s, z, { ...rang, share: Math.max(0, share - (TICK_SECONDS / work.seconds) * FALLS) })
      return
    }
    const { at } = workPlace(room, work), now = share + TICK_SECONDS / work.seconds
    if (now < 1 - 1e-6) {
      events.push({ kind: 'hallHold', what: work.what, share: now, at })
      s = withOwn(s, z, { ...rang, share: now })
      return
    }
    events.push({ kind: 'hallDone', what: work.what, zone: z, at, ...(work.sounds === undefined ? {} : { sound: work.sounds.done }) })
    const times = (rang.rung ?? 0) + 1
    s = changed(level, withOwn(s, z, AGAIN[work.what] !== undefined ? { share: 0, done: b.tick, rung: times, held: true } : { share: 1, done: b.tick }), room, z, work.what, times)
  })
  return s
}

const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)

/** What it does overhead, done for the `times`th time. */
function changed(level: BreachLevel, s: BreachState, room: ZoneRoom, z: number, what: NonNullable<ReturnType<typeof hallWorkOf>>['what'], times: number): BreachState {
  const until = tickOf(s.tick + ticks(HALL_WORK.keepsAway))
  const calm = (a: Actor): boolean => a.mode !== 'dead' && a.mode !== 'stunned' && a.mode !== 'rest' && a.busy === undefined && s.prowl?.find((m) => m.pack === a.pack)?.knows !== 'coming'
  if (what === 'damper' || what === 'drum') return s
  const feeds = what === 'feed' || what === 'smoke'
  if (!feeds) s = letGo(s, z)
  if (feeds) {
    room.hatches.forEach((h, hatch) => {
      const own = h.keeps === undefined ? [] : s.actors.filter((a) => calm(a) && keptPenOf(level, a)?.at === h)
      if (own.length > 0) s = sentTo(level, s, { zone: z, hatch, until }, own, (i) => layAt(h, i))
    })
  }
  if (what === 'hoist' || what === 'bell') {
    const walks = new Set((s.prowl ?? []).filter((m) => m.knows !== 'coming').map((m) => m.pack))
    const all = s.actors.filter((a) => calm(a) && a.pack !== null && walks.has(a.pack) && keptPenOf(level, a) === null && distance(a.at, room.mast.at) <= HALL_WORK.callsMetres)
    // 598: fewer each time: those that would come have learnt that there is nothing there.
    const packs = [...new Set(all.map((a) => a.pack as number))].sort((p, q) => p - q), come = new Set(packs.slice(0, Math.floor(packs.length * exact.powInt(HALL_WORK.again.comes, times - 1)))), free = all.filter((a) => come.has(a.pack as number))
    if (free.length > 0) s = sentTo(level, s, { zone: z, hatch: 0, until }, free, (i) => add(room.mast.at, { x: 2.6 * exact.cos(i * 1.9), z: 2.6 * exact.sin(i * 1.9) }))
  }
  return s
}

/** What lies at a hatch of the zone lies there no longer than now, and goes as it would have gone. */
function letGo(s: BreachState, z: number): BreachState {
  const now = s.tick as Tick
  return {
    ...s,
    actors: s.actors.map((a) => (a.watches?.zone === z && a.watches.until > now ? { ...a, watches: { ...a.watches, until: now } } : a)),
    ...(s.prowl === undefined ? {} : { prowl: s.prowl.map((m) => (m.guards?.zone === z && m.guards.until > now ? { ...m, guards: { ...m.guards, until: now } } : m)) }),
  }
}

/** Each of `who` to a place of its own, to eat there until it is over; a pair by its own mind (R232). */
function sentTo(level: BreachLevel, given: BreachState, to: { readonly zone: number; readonly hatch: number; readonly until: Tick }, who: readonly Actor[], place: (i: number) => Vec2): BreachState {
  let { prowl } = given, k = 0
  const minded = new Set<number>()
  for (const pack of new Set(who.flatMap((a) => (a.pack !== null && prowl?.some((m) => m.pack === a.pack) === true ? [a.pack] : [])))) {
    const at = [place(k++), place(k++)].map((p) => ({ ...p, y: groundAt(level, p) }))
    prowl = standGuard(prowl!, pack, { ...to, at, eats: true }, given.tick)
    for (const a of who) if (a.pack === pack) minded.add(a.id)
  }
  const at = new Map(who.filter((a) => !minded.has(a.id)).map((a) => [a.id as number, place(k++)]))
  return {
    ...given, ...(prowl === undefined ? {} : { prowl }),
    actors: given.actors.map((a) => { const p = at.get(a.id); return p === undefined ? a : waits(a, { ...to, at: p, eats: true }) }),
    attention: given.attention.map((x, id) => (at.has(given.actors[id]!.id) ? IGNORING : x)),
  }
}
