/**
 * R354: what happens in the keepers' tunnels on the island's night (data/tunnelHappens.ts). As he sets foot in one, from the ladder or through its door, what will happen in it is given its place;
 * a thing that is seen therefore stands there from the first. Each kind, and each of the keepers' own things that stand along the way, is met once in a night (carried from area to area,
 * Journey.below) and dealt out over the areas there are; none of it is an animal, or can hurt.
 */
import type { BreachState, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { MetBelow, RoomHatch, RoomsNight, TunnelThing, ZoneHatch, ZoneRoom } from '../../contract/room.ts'
import { PLAYER } from '../data/breach.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import { ANYWHERE, AREAS_OWN, HAPPENS, type Happens } from '../data/tunnelHappens.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { createRng } from '../rng.ts'
import { hasDinner, leftAt } from './dinnerAt.ts'
import { fromDoor } from './roomDoors.ts'
import { hallKind, hatchOfPen, inTheRoom, nearestOnSegment, planOf, tunnelLegs } from './roomPlace.ts'

export const tunnelMetres = (h: RoomHatch): number => tunnelLegs(h).reduce((s, [a, b]) => s + distance(a, b), 0)

/** The place `metres` along a tunnel from its door, and the way toward its ladder there. */
export function alongTunnel(h: RoomHatch, metres: number): { readonly at: Vec2; readonly dir: Vec2 } {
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

/** What is still to come: of what happens, this area's own first; and of the keepers' things. Those that lie in a tunnel of this area are spoken for. */
function decks(level: BreachLevel, room: ZoneRoom, { met, stood }: MetBelow, laid: readonly TunnelThing[]): { readonly own: Happens | null; readonly happens: Happens[]; readonly stands: number[] } {
  const rng = createRng(level.seed).fork('tunnels'), kind = hallKind(room), own: Happens = (kind === undefined ? undefined : AREAS_OWN[kind]) ?? 'over', here = laid.some((t) => t.what === own)
  const shuffled = <T>(of: readonly T[]): T[] => { const rest = [...of], out: T[] = []; while (rest.length > 0) out.push(rest.splice(rng.int(rest.length), 1)[0]!); return out }
  const happens = shuffled(ANYWHERE).filter((w) => !met.includes(w) && !laid.some((t) => t.what === w)), { animals, keepers } = ROOM_ART.along
  const stands = shuffled(Array.from({ length: keepers }, (_, i) => animals + i)).filter((p) => !stood.includes(p) && !laid.some((t) => t.piece === p))
  // What walks over an area is another in each; the rooms as every park has them have none.
  return { own: here || (own === 'over' ? planOf(room) === undefined : met.includes(own)) ? null : own, happens, stands }
}

/** One tick of it, after he has moved. `areas`: how many of the night's areas are still to come, this one among them: what is new is dealt out over all of them. */
export function stepTunnels(level: BreachLevel, b: BreachState, areas: number, events: GameEvent[]): BreachState {
  const rooms = b.rooms, z = b.player.underground === null ? undefined : hatchOfPen(level, b.player.underground)?.zone
  const room = z === undefined ? undefined : level.rooms![z]!
  if (rooms === undefined || room === undefined || room.hall === undefined) return b
  const here = inTunnel(room, b.player.at), was: NonNullable<RoomsNight['below']> = rooms.below ?? { met: [], stood: [], things: [] }
  // Its door opens before he is in it: from then on he sees down it. It stays up as he goes on through the hall (roomDoors.ts doorsLeft), and so what stands in there stands till he is at another.
  const gaps = here !== null ? [] : room.hatches.map((h, k) => ((rooms.doors?.[k] ?? 0) > 0 ? fromDoor(h, b.player.at) : Infinity)), least = Math.min(...gaps)
  const opening = least < ROOM_ART.door.shuts ? gaps.indexOf(least) : rooms.below?.looks === true && (gaps[rooms.below.at ?? -1] ?? Infinity) < Infinity ? rooms.below.at! : -1
  const hatch = here?.hatch ?? (opening < 0 ? null : opening)
  if (hatch === null && was.at === undefined) return b
  const { at: _at, looks: _looks, ...rest } = was, kept = { ...(was.rode === undefined ? {} : { rode: was.rode }), ...(was.pushes === undefined ? {} : { pushes: was.pushes }) }
  let below = was
  // He went by its door and no farther: what was laid there is still to come, there or elsewhere.
  if (was.looks === true && hatch !== was.at) below = { ...rest, things: was.things.filter((t) => t.hatch !== was.at || t.since !== undefined) }
  if (hatch === null) return { ...b, rooms: { ...rooms, below: { ...kept, met: below.met, stood: below.stood, things: below.things } } }
  // R402: an area's own way has what lives in it (wayIn.ts), and none of the keepers' tunnels' things.
  if (room.hatches[hatch]!.own !== undefined) return { ...b, rooms: { ...rooms, below: { ...kept, met: below.met, stood: below.stood, things: below.things } } }
  if (was.at !== hatch) {
    const h = room.hatches[hatch]!, long = tunnelMetres(h), out = here === null || here.metres < long / 2, things = [...below.things], dealt = decks(level, room, below, things)
    // R435: nothing else on wheels where her dinner stands, and nothing in its way.
    const dinner = hasDinner(level, room, h) ? leftAt(h) : null, cards = dinner === null ? dealt : { ...dealt, happens: dealt.happens.filter((w) => w !== 'cart') }
    // R377: with the last sensor out it is quiet down there, but for one thing.
    const last = room.silence === 'nobody' && rooms.zones[z!]!.thrownAt !== undefined
    if (last && out && !below.met.includes('goes') && long >= HAPPENS.goes.least && !things.some((t) => t.what === 'goes')) things.push({ hatch, what: 'goes', metres: Math.max(HAPPENS.goes.from, long * HAPPENS.goes.share), out })
    const laidHere = things.filter((t) => t.what !== 'stands' && t.what !== cards.own && t.what !== 'over').length
    let may = Math.ceil((cards.happens.length + laidHere) / Math.max(1, areas)) - laidHere, lately: 'happens' | 'stands' = 'stands', own = last ? null : cards.own
    for (let m = HAPPENS.first as number; m <= long - HAPPENS.end; m += HAPPENS.every) {
      const metres = out ? m : long - m
      if (things.some((t) => t.hatch === hatch && Math.abs(t.metres - metres) < 14) || (dinner !== null && Math.abs(dinner - metres) < 8)) continue
      const happens: Happens | undefined = own ?? (!last && cards.happens.length > 0 && (cards.stands.length === 0 || (may > 0 && lately === 'stands')) ? cards.happens.shift() : undefined)
      if (happens !== undefined) { if (own === null) may--; own = null; lately = 'happens'; things.push({ hatch, what: happens, metres, out }) }
      else if (cards.stands.length > 0) { lately = 'stands'; things.push({ hatch, what: 'stands', piece: cards.stands.shift()!, metres, out }) }
      else break
    }
    below = { ...kept, met: below.met, stood: below.stood, things, at: hatch, ...(here === null ? { looks: true as const } : {}) }
  } else if (here !== null && was.looks === true) below = { ...rest, at: hatch }
  if (here !== null && rooms.move === undefined) {
    let { met, stood } = below
    const things = below.things.map((t): TunnelThing => {
      if (t.hatch !== here.hatch) return t
      if (t.since === undefined) {
        // R384: carried by at nine metres a second he would have met them all and seen none: they are for one who walks. What goes over him goes over him either way.
        if (Math.abs(t.metres - here.metres) > HAPPENS.near[t.what] || (rooms.ride !== undefined && t.what !== 'goes' && t.what !== 'over')) return t
        if (t.what === 'stands') stood = [...stood, t.piece!]
        else { events.push({ kind: 'tunnel', what: t.what, at: alongTunnel(room.hatches[t.hatch]!, t.metres).at }); if (!met.includes(t.what)) met = [...met, t.what] }
        return { ...t, since: b.tick }
      }
      // The telephone rings until he answers it (phone.ts), or has been gone from it so long.
      return t.what === 'phone' && t.over === undefined && Math.abs(t.metres - here.metres) > HAPPENS.answers && (b.tick - t.since) / TICK_HZ > HAPPENS.over.phone ? { ...t, over: b.tick } : t
    })
    if (things.some((t, i) => t !== below.things[i])) below = { ...below, met, stood, things }
  }
  return below === was ? b : { ...b, rooms: { ...rooms, below } }
}

/** What is going on in the tunnel he is in, or stands in it: with the seconds since he came to it, null while he has not. */
export const thingsIn = (b: Pick<BreachState, 'rooms' | 'tick'>, hatch: number): readonly (TunnelThing & { readonly for: number | null })[] =>
  (b.rooms?.below?.things ?? []).filter((t) => t.hatch === hatch).map((t) => ({ ...t, for: t.since === undefined ? null : (b.tick - t.since) / TICK_HZ }))

/** R377: seconds since they began to go over the tunnel he is in, or null. */
export function goesOver(b: Pick<BreachState, 'rooms' | 'tick'>): number | null {
  const at = b.rooms?.below?.at, t = at === undefined ? undefined : thingsIn(b, at).find((x) => x.what === 'goes')
  return t === undefined || t.for === null || t.for > HAPPENS.over.goes ? null : t.for
}

/** Where the barrow stands `t.for` seconds after it began to roll out of the dark, close by one wall, and the way its handle and its lantern look, toward him. It comes slower as it comes. */
export function cartAt(h: ZoneHatch, t: TunnelThing & { readonly for: number | null }): { readonly at: Vec2; readonly way: Vec2 } {
  const share = t.for === null ? 0 : Math.min(1, t.for / HAPPENS.over.cart), gone = HAPPENS.rolls * (1 - (1 - share) * (1 - share)), on = alongTunnel(h, t.metres + (t.out ? 1 : -1) * (HAPPENS.rolls - gone)), by = HAPPENS.barrow.off
  return { at: { x: on.at.x - on.dir.z * by, z: on.at.z + on.dir.x * by }, way: t.out ? scale(on.dir, -1) : on.dir }
}

/** He goes round the barrow, by the side it leaves open (far-6, 852 to 854: he walked through it "as if it were air"). `was`: where he stood. */
export function roundCart(level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'rooms' | 'tick'>, was: Vec2, player: PlayerState): PlayerState {
  const hatch = b.rooms?.below?.at
  if (hatch === undefined || player.underground === null) return player
  const h = level.rooms?.find((r) => r.hatches.some((x) => x.pen === player.underground))?.hatches[hatch], t = thingsIn(b, hatch).find((x) => x.what === 'cart' && x.for !== null)
  if (h === undefined || t === undefined) return player
  const { at, way } = cartAt(h, t), side = { x: -way.z, z: way.x }, B = HAPPENS.barrow, r = PLAYER.radius, off = (p: Vec2): readonly [number, number] => { const d = sub(p, at); return [Math.abs(d.x * way.x + d.z * way.z), Math.abs(d.x * side.x + d.z * side.z)] }
  const into = (p: Vec2): boolean => { const [a, s] = off(p); return a < B.long + r && s < B.wide + r }
  if (!into(player.at) || into(was)) return player
  // To the tunnel's middle first, and then by it.
  const step = distance(was, player.at), open = sub(alongTunnel(h, inTunnel(level.rooms!.find((x) => x.hatches.includes(h))!, was)?.metres ?? t.metres).at, was), long = distance({ x: 0, z: 0 }, open), aside = long < 0.05 ? was : add(was, scale(open, Math.min(step, long) / long))
  return { ...player, at: into(aside) ? was : aside }
}
