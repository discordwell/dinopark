/**
 * R354: what happens in the keepers' tunnels on the island's night (data/tunnelHappens.ts). As he sets foot in one, from the ladder or through its door, what will happen in it is given its place;
 * a thing that is seen therefore stands there from the first. Each kind is met once in a night (carried from area to area, Journey.below), and none of it is an animal, or can hurt.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { TunnelThing, ZoneHatch, ZoneRoom } from '../../contract/room.ts'
import { ANYWHERE, AREAS_OWN, HAPPENS, type Happens } from '../data/tunnelHappens.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { createRng } from '../rng.ts'
import { hatchOfPen, inTheRoom, nearestOnSegment, planOf, tunnelLegs } from './roomPlace.ts'

export const tunnelMetres = (h: ZoneHatch): number => tunnelLegs(h).reduce((s, [a, b]) => s + distance(a, b), 0)

/** The place `metres` along a tunnel from its door, and the way toward its ladder there. */
export function alongTunnel(h: ZoneHatch, metres: number): { readonly at: Vec2; readonly dir: Vec2 } {
  let left = Math.max(0, metres)
  const legs = tunnelLegs(h)
  for (const [k, [a, b]] of legs.entries()) {
    const long = Math.max(1e-6, distance(a, b)), dir = { x: (b.x - a.x) / long, z: (b.z - a.z) / long }
    if (left <= long || k === legs.length - 1) { const m = Math.min(left, long); return { at: { x: a.x + dir.x * m, z: a.z + dir.z * m }, dir } }
    left -= long
  }
  return { at: h.at, dir: { x: 0, z: 1 } }
}

/** Which tunnel of the hall he is in and how far along it from its door; null in the hall itself. */
export function inTunnel(room: ZoneRoom, p: Vec2): { readonly hatch: number; readonly metres: number } | null {
  if (inTheRoom(room, p)) return null
  let best: { hatch: number; metres: number; off: number } | null = null
  room.hatches.forEach((h, hatch) => {
    let before = 0
    for (const [a, b] of tunnelLegs(h)) {
      const on = nearestOnSegment(p, a, b), off = distance(on, p)
      if (best === null || off < best.off - 1e-6) best = { hatch, metres: before + distance(a, on), off }
      before += distance(a, b)
    }
  })
  return best
}

/** What is still to come on this night, the area's own first. */
function deck(level: BreachLevel, room: ZoneRoom, met: readonly Happens[], laid: readonly TunnelThing[]): Happens[] {
  const own: Happens = AREAS_OWN[room.hall!] ?? 'over', rng = createRng(level.seed).fork('tunnels'), rest = [...ANYWHERE], order: Happens[] = []
  while (rest.length > 0) order.push(rest.splice(rng.int(rest.length), 1)[0]!)
  const used = new Set<Happens>([...met, ...laid.map((t) => t.what)])
  // What walks over an area is another in each: it is new wherever it is met first in an area whose hall has one.
  return [...(laid.some((t) => t.what === own) || (own === 'over' && planOf(room) === undefined) || (own !== 'over' && used.has(own)) ? [] : [own]), ...order.filter((w) => !used.has(w))]
}

/** One tick of it, after he has moved. */
export function stepTunnels(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState {
  const rooms = b.rooms, z = b.player.underground === null ? undefined : hatchOfPen(level, b.player.underground)?.zone
  const room = z === undefined ? undefined : level.rooms![z]!
  if (rooms === undefined || room === undefined || room.hall === undefined) return b
  const here = inTunnel(room, b.player.at), was = rooms.below ?? { met: [], things: [] }
  // Its door opens before he is in it: from then on he sees down it.
  const opening = here !== null ? -1 : (rooms.doors ?? []).findIndex((up) => up > 0)
  const hatch = here?.hatch ?? (opening < 0 ? null : opening)
  if (hatch === null) return was.at === undefined ? b : { ...b, rooms: { ...rooms, below: { met: was.met, things: was.things } } }
  let below = was
  if (was.at !== hatch) {
    const h = room.hatches[hatch]!, long = tunnelMetres(h), out = here === null || here.metres < long / 2, cards = deck(level, room, was.met, was.things), things = [...was.things]
    for (let m = HAPPENS.first as number; m <= long - HAPPENS.end && cards.length > 0; m += HAPPENS.every) {
      const metres = out ? m : long - m
      if (things.some((t) => t.hatch === hatch && Math.abs(t.metres - metres) < 14)) continue
      things.push({ hatch, what: cards.shift()!, metres, out })
    }
    below = { met: was.met, things, at: hatch }
  }
  if (here !== null && b.rooms!.move === undefined) {
    let met = below.met
    const things = below.things.map((t): TunnelThing => {
      if (t.hatch !== here.hatch || t.since !== undefined || Math.abs(t.metres - here.metres) > HAPPENS.near[t.what]) return t
      events.push({ kind: 'tunnel', what: t.what, at: alongTunnel(room.hatches[t.hatch]!, t.metres).at })
      if (!met.includes(t.what)) met = [...met, t.what]
      return { ...t, since: b.tick }
    }).map((t): TunnelThing => {
      // The telephone rings until he stands before it, or has gone by.
      if (t.what !== 'phone' || t.since === undefined || t.over !== undefined || t.hatch !== here.hatch) return t
      return Math.abs(t.metres - here.metres) <= HAPPENS.answers || (b.tick - t.since) / TICK_HZ > HAPPENS.over.phone ? { ...t, over: b.tick } : t
    })
    if (met !== below.met || things.some((t, i) => t !== below.things[i])) below = { ...below, met, things }
  }
  return below === was ? b : { ...b, rooms: { ...rooms, below } }
}

/** What is going on in the tunnel he is in, or stands in it: with the seconds since he came to it, null while he has not. */
export const thingsIn = (b: Pick<BreachState, 'rooms' | 'tick'>, hatch: number): readonly (TunnelThing & { readonly for: number | null })[] =>
  (b.rooms?.below?.things ?? []).filter((t) => t.hatch === hatch).map((t) => ({ ...t, for: t.since === undefined ? null : (b.tick - t.since) / TICK_HZ }))
