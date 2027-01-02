/**
 * R354: what happens in the keepers' tunnels on the island's night (data/tunnelHappens.ts). As he sets foot in one, from the ladder or through its door, what will happen in it is given its place;
 * a thing that is seen therefore stands there from the first. Each kind, and each of the keepers' own things that stand along the way, is met once in a night (carried from area to area,
 * Journey.below) and dealt out over the areas there are; none of it is an animal, or can hurt.
 */
import type { BreachState, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { HallWay, MetBelow, RoomsNight, TunnelThing, ZoneRoom } from '../../contract/room.ts'
import { PLAYER } from '../data/breach.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import { ANYWHERE, AREAS_OWN, HAPPENS, type Happens } from '../data/tunnelHappens.ts'
import { TICK_HZ } from '../data/scale.ts'
import { KNOCKER } from '../data/unasked.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { createRng } from '../rng.ts'
import { inATunnel } from './aloft.ts'
import { hasDinner, leftAt } from './dinnerAt.ts'
import { floorBelow } from '../land/place/below.ts'
import { LAND } from '../data/land.ts'
import { hisWays, wallBeside } from './hisWays.ts'
import { fromDoor } from './roomDoors.ts'
import { hallKind, wayOf, inTheRoom, nearestOnSegment, planOf, tunnelLegs } from './roomPlace.ts'

export const tunnelMetres = (h: HallWay): number => tunnelLegs(h).reduce((s, [a, b]) => s + distance(a, b), 0)

/** The place `metres` along a tunnel from its door, and the way toward its ladder there. */
export function alongTunnel(h: HallWay, metres: number): { readonly at: Vec2; readonly dir: Vec2 } {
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
export function inTunnel(room: ZoneRoom, p: Vec2): { readonly way: number; readonly metres: number } | null {
  if (inTheRoom(room, p)) return null
  let best: { way: number; metres: number; off: number } | null = null
  room.ways.forEach((h, way) => {
    let before = 0
    for (const [a, b] of tunnelLegs(h)) {
      const on = nearestOnSegment(p, a, b), off = distance(on, p)
      if (best === null || off < best.off - 1e-6) best = { way, metres: before + distance(a, on), off }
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

/** Which of his own tunnels' straight stretches he is in, and how far along; null: none that is long enough. */
function inHis(level: BreachLevel, b: Pick<BreachState, 'player'>): { readonly way: number; readonly metres: number } | null {
  if (!inATunnel(level, b.player)) return null
  let best: { way: number; metres: number; off: number } | null = null
  hisWays(level).forEach((h, way) => { const [[a, c]] = tunnelLegs(h) as [readonly [Vec2, Vec2]], on = nearestOnSegment(b.player.at, a, c), off = distance(on, b.player.at); if (off < LAND.tunnel.half && (best === null || off < best.off - 1e-6)) best = { way, metres: distance(a, on), off } })
  return best
}
/** What he comes to there: as in a hall's passage, but for what takes room in it (the barrow, what the keepers left along the way); and over these walks what is truly up there, so nothing else does. */
function stepHis(level: BreachLevel, b: BreachState, areas: number, events: GameEvent[]): BreachState {
  const rooms = b.rooms, room = level.rooms?.[0], here = inHis(level, b)
  if (rooms === undefined || room?.hall === undefined || here === null) return b
  const met0 = rooms.below ?? { met: [], stood: [], things: [] }, was = rooms.his ?? { things: [], been: [] }, h = hisWays(level)[here.way]!, H = HAPPENS.his
  let { things } = was, { met } = met0
  if (!was.been.includes(here.way)) {
    const long = tunnelMetres(h), on = here.metres < long / 2, dealt = decks(level, room, met0, [...met0.things, ...things]), happens = dealt.happens.filter((w) => w !== 'cart'), more: TunnelThing[] = []
    const last = room.silence === 'nobody' && rooms.zones[0]?.thrownAt !== undefined, far = (on ? long - here.metres : here.metres), at = (m: number): number => here.metres + (on ? m : -m)
    if (last) { if (!met.includes('goes') && !things.some((t) => t.what === 'goes') && far >= HAPPENS.goes.least) more.push({ way: here.way, what: 'goes', metres: at(Math.max(HAPPENS.goes.from, far * HAPPENS.goes.share)), out: on }) }
    else {
      const mine: Happens[] = [...(dealt.own === null || dealt.own === 'over' ? [] : [dealt.own]), ...happens.slice(0, Math.max(0, Math.ceil((happens.length + things.length) / Math.max(1, areas)) - things.length))]
      for (let m: number = H.first; m <= far - HAPPENS.end && mine.length > 0; m += HAPPENS.every) {
        const what = mine[0]!, out = on
        // What hangs on a wall, or stands by one, has a whole one there: to the side it is drawn on.
        const place = !H.walls.includes(what) ? m : [0, 2, -2, 4, -4, 6, -6].map((d) => m + d).find((x) => x >= H.first - 4 && x <= far - HAPPENS.end && ((): boolean => { const q = alongTunnel(h, at(what === 'knock' ? x - KNOCKER.behind : x)), side = scale({ x: -q.dir.z, z: q.dir.x }, out ? 1 : -1); return wallBeside(level.land!.below!, q.at, what === 'knock' ? { x: -q.dir.z, z: q.dir.x } : scale(side, -1)) })())
        if (place === undefined) continue
        mine.shift()
        more.push({ way: here.way, what, metres: at(place), out })
      }
    }
    things = [...things, ...more]
  }
  things = things.map((t): TunnelThing => {
    if (t.way !== here.way) return t
    if (t.since === undefined) {
      if (Math.abs(t.metres - here.metres) > HAPPENS.near[t.what]) return t
      if (t.what !== 'stands') { events.push({ kind: 'tunnel', what: t.what, at: alongTunnel(h, t.metres).at }); if (!met.includes(t.what)) met = [...met, t.what] }
      return { ...t, since: b.tick }
    }
    return t.what === 'phone' && t.over === undefined && Math.abs(t.metres - here.metres) > HAPPENS.answers && (b.tick - t.since) / TICK_HZ > HAPPENS.over.phone ? { ...t, over: b.tick } : t
  })
  const same = was.been.includes(here.way) && things.every((t, i) => t === was.things[i])
  return same ? b : { ...b, rooms: { ...rooms, below: { ...met0, met }, his: { things, been: was.been.includes(here.way) ? was.been : [...was.been, here.way] } } }
}

/** A tunnel he is in, a hall's passage or a stretch of his own, what happens in it, and the height of its floor: undefined in a passage, which has its hall's. */
export interface TunnelHere { readonly h: HallWay; readonly things: readonly (TunnelThing & { readonly for: number | null })[]; readonly metres: number; readonly floor: number | undefined }
export function hisTunnelHere(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'tick'>): TunnelHere | null {
  if (b.player.underground !== null || b.rooms?.his === undefined) return null
  const here = inHis(level, b)
  if (here === null) return null
  return { h: hisWays(level)[here.way]!, things: withSeconds(b, b.rooms.his.things, here.way), metres: here.metres, floor: floorBelow(level.land?.below, b.player.at.x, b.player.at.z) }
}

/** One tick of it, after he has moved. `areas`: how many of the night's areas are still to come, this one among them: what is new is dealt out over all of them. */
export function stepTunnels(level: BreachLevel, b: BreachState, areas: number, events: GameEvent[]): BreachState {
  if (b.player.underground === null) return stepHis(level, b, areas, events)
  const rooms = b.rooms, z = b.player.underground === null ? undefined : wayOf(level, b.player.underground)?.zone
  const room = z === undefined ? undefined : level.rooms![z]!
  if (rooms === undefined || room === undefined || room.hall === undefined) return b
  const here = inTunnel(room, b.player.at), was: NonNullable<RoomsNight['below']> = rooms.below ?? { met: [], stood: [], things: [] }
  // Its door opens before he is in it: from then on he sees down it. It stays up as he goes on through the hall (roomDoors.ts doorsLeft), and so what stands in there stands till he is at another.
  const gaps = here !== null ? [] : room.ways.map((h, k) => ((rooms.doors?.[k] ?? 0) > 0 ? fromDoor(h, b.player.at) : Infinity)), least = Math.min(...gaps)
  const opening = least < ROOM_ART.door.shuts ? gaps.indexOf(least) : rooms.below?.looks === true && (gaps[rooms.below.at ?? -1] ?? Infinity) < Infinity ? rooms.below.at! : -1
  const way = here?.way ?? (opening < 0 ? null : opening)
  if (way === null && was.at === undefined) return b
  const { at: _at, looks: _looks, ...rest } = was, kept = { ...(was.rode === undefined ? {} : { rode: was.rode }), ...(was.pushes === undefined ? {} : { pushes: was.pushes }) }
  let below = was
  // He went by its door and no farther: what was laid there is still to come, there or elsewhere.
  if (was.looks === true && way !== was.at) below = { ...rest, things: was.things.filter((t) => t.way !== was.at || t.since !== undefined) }
  if (way === null) return { ...b, rooms: { ...rooms, below: { ...kept, met: below.met, stood: below.stood, things: below.things } } }
  // R402: an area's own way has what lives in it (wayIn.ts), and none of the keepers' tunnels' things.
  if (room.ways[way]!.own !== undefined) return { ...b, rooms: { ...rooms, below: { ...kept, met: below.met, stood: below.stood, things: below.things } } }
  if (was.at !== way) {
    const h = room.ways[way]!, long = tunnelMetres(h), out = here === null || here.metres < long / 2, things = [...below.things], dealt = decks(level, room, below, things)
    // R435: nothing else on wheels where her dinner stands, and nothing in its way.
    const dinner = hasDinner(level, room, h) ? leftAt(h) : null, cards = dinner === null ? dealt : { ...dealt, happens: dealt.happens.filter((w) => w !== 'cart') }
    // R377: with the last sensor out it is quiet down there, but for one thing.
    const last = room.silence === 'nobody' && rooms.zones[z!]!.thrownAt !== undefined
    if (last && out && !below.met.includes('goes') && long >= HAPPENS.goes.least && !things.some((t) => t.what === 'goes')) things.push({ way, what: 'goes', metres: Math.max(HAPPENS.goes.from, long * HAPPENS.goes.share), out })
    const laidHere = things.filter((t) => t.what !== 'stands' && t.what !== cards.own && t.what !== 'over').length
    let may = Math.ceil((cards.happens.length + laidHere) / Math.max(1, areas)) - laidHere, lately: 'happens' | 'stands' = 'stands', own = last ? null : cards.own
    for (let m = HAPPENS.first as number; m <= long - HAPPENS.end; m += HAPPENS.every) {
      const metres = out ? m : long - m
      if (things.some((t) => t.way === way && Math.abs(t.metres - metres) < 14) || (dinner !== null && Math.abs(dinner - metres) < 8)) continue
      const happens: Happens | undefined = own ?? (!last && cards.happens.length > 0 && (cards.stands.length === 0 || (may > 0 && lately === 'stands')) ? cards.happens.shift() : undefined)
      if (happens !== undefined) { if (own === null) may--; own = null; lately = 'happens'; things.push({ way, what: happens, metres, out }) }
      else if (cards.stands.length > 0) { lately = 'stands'; things.push({ way, what: 'stands', piece: cards.stands.shift()!, metres, out }) }
      else break
    }
    below = { ...kept, met: below.met, stood: below.stood, things, at: way, ...(here === null ? { looks: true as const } : {}) }
  } else if (here !== null && was.looks === true) below = { ...rest, at: way }
  if (here !== null && rooms.move === undefined) {
    let { met, stood } = below
    const things = below.things.map((t): TunnelThing => {
      if (t.way !== here.way) return t
      if (t.since === undefined) {
        // R384: carried by at nine metres a second he would have met them all and seen none: they are for one who walks. What goes over him goes over him either way.
        if (Math.abs(t.metres - here.metres) > HAPPENS.near[t.what] || (rooms.ride !== undefined && t.what !== 'goes' && t.what !== 'over')) return t
        if (t.what === 'stands') stood = [...stood, t.piece!]
        else { events.push({ kind: 'tunnel', what: t.what, at: alongTunnel(room.ways[t.way]!, t.metres).at }); if (!met.includes(t.what)) met = [...met, t.what] }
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
export const thingsIn = (b: Pick<BreachState, 'rooms' | 'tick'>, way: number): readonly (TunnelThing & { readonly for: number | null })[] => withSeconds(b, b.rooms?.below?.things ?? [], way)
const withSeconds = (b: Pick<BreachState, 'tick'>, things: readonly TunnelThing[], way: number): readonly (TunnelThing & { readonly for: number | null })[] =>
  things.filter((t) => t.way === way).map((t) => ({ ...t, for: t.since === undefined ? null : (b.tick - t.since) / TICK_HZ }))

/** R377: seconds since they began to go over the tunnel he is in, or null. */
export function goesOver(b: Pick<BreachState, 'rooms' | 'tick'>): number | null {
  const at = b.rooms?.below?.at, his = b.rooms?.his?.things.find((x) => x.what === 'goes' && x.since !== undefined), t = his !== undefined ? { for: (b.tick - his.since!) / TICK_HZ } : at === undefined ? undefined : thingsIn(b, at).find((x) => x.what === 'goes')
  return t === undefined || t.for === null || t.for > HAPPENS.over.goes ? null : t.for
}

/** Where the barrow stands `t.for` seconds after it began to roll out of the dark, close by one wall, and the way its handle and its lantern look, toward him. It comes slower as it comes. */
export function cartAt(h: HallWay, t: TunnelThing & { readonly for: number | null }): { readonly at: Vec2; readonly way: Vec2 } {
  const share = t.for === null ? 0 : Math.min(1, t.for / HAPPENS.over.cart), gone = HAPPENS.rolls * (1 - (1 - share) * (1 - share)), on = alongTunnel(h, t.metres + (t.out ? 1 : -1) * (HAPPENS.rolls - gone)), by = HAPPENS.barrow.off
  return { at: { x: on.at.x - on.dir.z * by, z: on.at.z + on.dir.x * by }, way: t.out ? scale(on.dir, -1) : on.dir }
}

/** He goes round the barrow, by the side it leaves open (far-6, 852 to 854: he walked through it "as if it were air"). `was`: where he stood. */
export function roundCart(level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'rooms' | 'tick'>, was: Vec2, player: PlayerState): PlayerState {
  const which = b.rooms?.below?.at
  if (which === undefined || player.underground === null) return player
  const h = level.rooms?.find((r) => r.ways.some((x) => x.id === player.underground))?.ways[which], t = thingsIn(b, which).find((x) => x.what === 'cart' && x.for !== null)
  if (h === undefined || t === undefined) return player
  const { at, way } = cartAt(h, t), side = { x: -way.z, z: way.x }, B = HAPPENS.barrow, r = PLAYER.radius, off = (p: Vec2): readonly [number, number] => { const d = sub(p, at); return [Math.abs(d.x * way.x + d.z * way.z), Math.abs(d.x * side.x + d.z * side.z)] }
  const into = (p: Vec2): boolean => { const [a, s] = off(p); return a < B.long + r && s < B.wide + r }
  if (!into(player.at) || into(was)) return player
  // To the tunnel's middle first, and then by it.
  const step = distance(was, player.at), open = sub(alongTunnel(h, inTunnel(level.rooms!.find((x) => x.ways.includes(h))!, was)?.metres ?? t.metres).at, was), long = distance({ x: 0, z: 0 }, open), aside = long < 0.05 ? was : add(was, scale(open, Math.min(step, long) / long))
  return { ...player, at: into(aside) ? was : aside }
}
