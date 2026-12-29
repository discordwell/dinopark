/**
 * R402: the line that is the high land's own way to its keepers' hall (data/chair.ts). The hall has a shaft to the sky in its middle; the line's last wheel stands over that, and its first station near the gate.
 * Where the player hung a gondola on the high land by day it is his, whole, his towers and his cabins, with one or two towers more from its last station to the shaft; otherwise the high land's old lift, over
 * the pens. Chosen once the zones are laid, on the plan, before the land is dug, so that the ground is kept for it as for every line of his. Pure: the same night gives the same line.
 */
import type { PenId } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LiftLook } from '../../contract/journey.ts'
import type { LiftOf, OwnLine, OwnPark, OwnPost, OwnTurn } from '../../contract/ownPark.ts'
import type { ParkState } from '../../contract/park.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import type { WayLevel } from '../../contract/way.ts'
import { LIFT as L } from '../data/chair.ts'
import { LINE } from '../data/gondola.ts'
import { BASIN } from '../data/halls.ts'
import { TOWN_GATE } from '../data/mapNight.ts'
import { CABLE as C } from '../data/ownNight.ts'
import { CELL_WORLD_METRES, SITE } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { add, distance, lerp, scale, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import { levelColliders, levelNav } from '../../level/geometry.ts'
import { regionAt } from './bodies.ts'
import { OUT } from './cableways.ts'
import { railsNear } from './coasters.ts'
import { gateFrame } from './gateWay.ts'
import { topsOf } from './ownScenery.ts'
import { hallFacing, hallPoint, penSquare } from './roomPlace.ts'

type Zoned = BreachLevel & { readonly way: WayLevel; readonly rooms: readonly ZoneRoom[] }
interface Pen { readonly pen: PenId; readonly box: Bounds; /** A large animal is kept in it tonight, asleep or up. */ readonly large: boolean }
interface Ground {
  readonly pens: readonly Pen[]
  /** Whether a post of the night's own can stand there, with so much free round it; and whether that is on a walk. */
  free(p: Vec2, round: number): boolean
  walk(p: Vec2): boolean
  /** Whether a house of the park stands there or right beside it, or something tall of his own. */
  built(p: Vec2): boolean
}
/** A line with what it is worth, more is better; null: there is no such line. */
type Tried = { readonly line: OwnLine; readonly worth: number } | null

const inBox = (b: Bounds, p: Vec2, by = 0): boolean => p.x > b.min.x - by && p.x < b.max.x + by && p.z > b.min.z - by && p.z < b.max.z + by
const offBox = (b: Bounds, p: Vec2): number => distance(p, { x: Math.max(b.min.x, Math.min(b.max.x, p.x)), z: Math.max(b.min.z, Math.min(b.max.z, p.z)) })
const step = (a: Vec2, b: Vec2): Vec2 => scale(sub(b, a), 1 / Math.max(1e-6, distance(a, b)))

function groundOf(level: Zoned, park: ParkState): Ground {
  const m = level.cellWorldMetres, set = levelColliders(level), nav = levelNav(level), door = regionAt(nav, cellCentreWorld(level.door, m)), room = level.rooms[0]!
  const pens = level.animals.map((a): Pen => {
    const { role } = SPECIES[a.species].breach, hold = room.hatches.find((h) => h.pen === a.pen)?.hold
    return { pen: a.pen, box: penSquare(a.cells, m), large: (role.kind === 'large' || role.kind === 'gentle') && a.state !== 'headline' && level.bigOne?.pen !== a.pen && (hold === undefined ? a.state === 'held' : hold !== 'out' && hold !== 'feeding') }
  })
  const walk = (p: Vec2): boolean => { const c = cellOfWorld(p, m); return c !== null && level.grid[c] === 'path' }
  const BUILT = new Set(['blocked', 'station', 'strongpoint', 'bunker']), tall = topsOf(level).map((t) => t.box)
  return {
    pens, walk,
    built: (p) => tall.some((b) => inBox(b, p, 4)) || [-6, 0, 6].some((x) => [-6, 0, 6].some((z) => { const c = cellOfWorld({ x: p.x + x, z: p.z + z }, m); return c !== null && BUILT.has(level.grid[c]!) })),
    free(p, round) {
      const c = cellOfWorld(p, m), kind = c === null ? undefined : level.grid[c]
      if (kind !== 'open' && kind !== 'path' && kind !== 'forest') return false
      if (p.x < 14 || p.z < 14 || p.x > SITE.width * m - 14 || p.z > SITE.height * m - 14 || pens.some((q) => inBox(q.box, p, round + 1.5))) return false
      // On the area's side of its gate: there is ground behind it too, and nobody goes there.
      if (gateFrame(level.way, p).out < TOWN_GATE.way.out + 6) return false
      if (level.rooms.some((r) => distance(r.mast.at, p) < round + 1.5) || regionAt(nav, p) !== door) return false
      // R438: nor in the way of a train of his: a tower of it stood in the track of SORRY, DIMPLE (day-6's high land, 972 m along).
      if (railsNear(level, park, p, round + 2, 19)) return false
      const at = { min: { x: p.x - round, z: p.z - round }, max: { x: p.x + round, z: p.z + round } }
      return collidersIn(set, at, (x) => x.blocksMove && !x.id.startsWith('line:')).every((x) => signedDistance(x.shape, p).distance >= round)
    },
  }
}

/** Whether a station stands free at `at` with its stair to `turn`: its deck, its stair and a step before that. */
function stands(g: Ground, at: Vec2, turn: OwnTurn): boolean {
  const o = OUT[turn], u = { x: Math.abs(o.z), z: Math.abs(o.x) }, H = C.deck.half
  for (let a = -H; a <= H; a += 3) for (let b = -H; b <= H; b += 3) if (!g.free({ x: at.x + a, z: at.z + b }, L.station.clear)) return false
  for (let a = H; a <= H + C.stair.run + 2.5; a += 2) if (!g.free(add(at, add(scale(o, a), scale(u, 0))), C.stair.half + 0.4)) return false
  return true
}

/** The last wheel's middle, for a cabin that comes to it from `from` to hang over the shaft: the cable goes round it so far out. */
const wheelAt = (from: Vec2, shaft: Vec2): Vec2 => sub(shaft, scale(step(from, shaft), C.gaugeM))

/** What a dip between two towers is worth: over a large animal's own ground most, beside it less; over a house nothing comes under it (two islands of ten, 2026-12-27: something of his own stood there and held it up). */
function dipWorth(g: Ground, a: Vec2, b: Vec2): number {
  const mid = lerp(a, b, 0.5)
  if (g.built(mid)) return -L.worth.house
  const off = Math.min(Infinity, ...g.pens.filter((p) => p.large).map((p) => offBox(p.box, mid)))
  return off === 0 ? L.worth.over : off <= L.worth.besideMetres ? L.worth.beside : 0
}
/** The pens a way of posts goes over, each worth something. */
function pensUnder(g: Ground, posts: readonly Vec2[]): number {
  const met = new Set<PenId>()
  for (let i = 1; i < posts.length; i++) { const [a, b] = [posts[i - 1]!, posts[i]!], n = Math.ceil(distance(a, b) / 6); for (let k = 0; k <= n; k++) { const p = lerp(a, b, k / n); for (const q of g.pens) if (inBox(q.box, p)) met.add(q.pen) } }
  return met.size * L.worth.pen
}
const long = (posts: readonly Vec2[]): number => posts.slice(1).reduce((s, p, i) => s + distance(posts[i]!, p), 0)
const ridden = (metres: number): number => -Math.max(0, L.rides.best[0] - metres) * L.worth.short - Math.max(0, metres - L.rides.best[1]) * L.worth.long

/** The places on the straight way from `a` to the shaft where a tower can stand, by the metres along it. */
function along(g: Ground, a: Vec2, shaft: Vec2): { readonly m: number; readonly at: Vec2; readonly walk: boolean }[] {
  const all = distance(a, shaft), u = step(a, shaft), out: { m: number; at: Vec2; walk: boolean }[] = []
  for (let m = L.spans.least; m <= all - L.spans.least; m += L.spans.step) { const at = add(a, scale(u, m)); if (g.free(at, L.spans.free)) out.push({ m, at, walk: g.walk(at) }) }
  return out
}

const tower = (at: Vec2): OwnPost => ({ what: 'high', x: at.x, z: at.z })
const lineOf = (look: Pick<OwnLine, 'name' | 'cabin' | 'cabins' | 'ink'>, id: number, posts: readonly OwnPost[], lift: LiftOf): OwnLine => ({ id, name: look.name, posts, ring: false, cabin: look.cabin, cabins: look.cabins, ink: look.ink, lift })

/** The old lift: a station near the gate, two towers with the dip between them, the shaft. `by`: how far off the gate it may stand, how short the ride and the long span may be; and whether it does with one tower, the dip between that and the station. */
function oldLift(level: Zoned, g: Ground, shaft: Vec2, lift: Pick<LiftOf, 'shaft' | 'facing' | 'head'>, look: LiftLook | undefined, by: { readonly to: number; readonly least: number; readonly dips: readonly [number, number]; readonly one?: true }): Tried {
  const gate = level.way.town.gate.at, S = { ...L.station, to: by.to }, [least, most] = by.dips
  let best: Tried = null
  for (let x = Math.ceil((gate.x - S.to) / S.step) * S.step; x <= gate.x + S.to; x += S.step) for (let z = Math.ceil((gate.z - S.to) / S.step) * S.step; z <= gate.z + S.to; z += S.step) {
    const at = { x, z }, off = distance(at, gate), all = distance(at, shaft)
    if (off < S.from || off > S.to || all < by.least || !g.free(at, 3)) continue
    const walks = -Math.abs(off - S.wants) * L.worth.walk
    // Nothing better can come of it.
    if (best !== null && walks + ridden(all) + L.worth.over + g.pens.length * L.worth.pen <= best.worth) continue
    const places = along(g, at, shaft)
    let two: { readonly a: Vec2; readonly b: Vec2; readonly worth: number } | null = null
    for (const p of by.one === true ? [{ m: 0, at, walk: false }] : places) if (p.m <= L.spans.most) for (const q of places) {
      if (q.m - p.m < least || q.m - p.m > most || all - q.m > L.spans.most) continue
      const worth = dipWorth(g, p.at, q.at) - (p.walk ? L.worth.onWalk : 0) - (q.walk ? L.worth.onWalk : 0) - Math.abs((p.m + q.m) / 2 - all / 2) * 0.1
      if (two === null || worth > two.worth) two = { a: p.at, b: q.at, worth }
    }
    if (two === null) continue
    const end = wheelAt(two.b, shaft), worth = walks + two.worth + pensUnder(g, [at, end]) + ridden(all)
    if (best !== null && worth <= best.worth) continue
    const turn = (Object.keys(OUT) as OwnTurn[]).filter((t) => stands(g, at, t)).sort((a, b) => distance(add(at, scale(OUT[a], 14)), gate) - distance(add(at, scale(OUT[b], 14)), gate))[0]
    if (turn === undefined) continue
    const posts: OwnPost[] = [{ what: 'station', x, z, turn }, ...(by.one === true ? [] : [tower(two.a)]), tower(two.b), { what: 'shaft', x: end.x, z: end.z }]
    best = { worth, line: lineOf({ name: '', cabin: look?.cabin ?? L.old.cabin, cabins: L.old.cabins, ink: look?.ink ?? L.old.ink }, L.id, posts, { ...lift, from: 0, dips: posts.length - 3 }) }
  }
  return best
}

/** Towers from the last of his posts on to the shaft, none, one or two of them: as few as reach. Null: there is no ground for them. */
function onTo(g: Ground, from: Vec2, shaft: Vec2): readonly Vec2[] | null {
  const all = distance(from, shaft), reach = LINE.reach * CELL_WORLD_METRES
  if (all < L.spans.least) return null
  if (all <= reach) return []
  const places = along(g, from, shaft)
  const one = places.filter((p) => p.m <= reach && all - p.m <= reach).sort((a, b) => Math.abs(a.m - all / 2) - Math.abs(b.m - all / 2))[0]
  if (one !== undefined) return [one.at]
  for (const p of places) for (const q of places) if (q.m - p.m >= L.spans.least && p.m <= reach && q.m - p.m <= reach && all - q.m <= reach) return [p.at, q.at]
  return null
}

/** One of his own: its posts either way round, a ring opened at one of its stations, and on to the shaft. */
function hisLine(level: Zoned, g: Ground, shaft: Vec2, lift: Pick<LiftOf, 'shaft' | 'facing' | 'head'>, his: OwnLine): Tried {
  const gate = level.way.town.gate.at, n = his.posts.length, ways: (readonly OwnPost[])[] = []
  if (his.ring) his.posts.forEach((p, k) => { if (p.what === 'station') { const on = [...his.posts.slice(k), ...his.posts.slice(0, k)]; ways.push(on, [on[0]!, ...on.slice(1).reverse()]) } })
  else ways.push(his.posts, [...his.posts].reverse())
  let best: Tried = null
  for (const posts of ways) {
    const more = onTo(g, posts[n - 1]!, shaft)
    if (more === null) continue
    const last = more.at(-1) ?? posts[n - 1]!, end = wheelAt(last, shaft), all: OwnPost[] = [...posts, ...more.map(tower), { what: 'shaft', x: end.x, z: end.z }]
    posts.forEach((p, from) => {
      if (p.what !== 'station') return
      const way = all.slice(from), metres = long(way)
      if (metres < L.rides.least || metres > L.rides.most) return
      // The dip is between two posts he goes over, the first of them no station if that can be: it is seen before it is come to.
      const dips = way.slice(0, -2).flatMap((a, i) => { const b = way[i + 1]!, d = distance(a, b); return d < L.spans.ownDips || (i === 0 && way.length > 3) ? [] : [{ i: from + i, worth: dipWorth(g, a, b) + Math.min(20, d * 0.15) - (a.what === 'station' ? L.worth.byStation : 0) - (b.what === 'station' ? L.worth.byStation : 0) - Math.abs(long(way.slice(0, i + 1)) + d / 2 - metres / 2) * 0.1 }] }).sort((a, b) => b.worth - a.worth || a.i - b.i)[0]
      if (dips === undefined) return
      const worth = dips.worth + pensUnder(g, way) + ridden(metres) - distance(p, gate) * L.worth.walk
      if (best === null || worth > best.worth) best = { worth, line: lineOf(his, his.id, all, { ...lift, from, dips: dips.i }) }
    })
  }
  return best
}

/** The player's park with the high land's way to its hall hung in it: his own line gone on to the shaft, or the old lift beside whatever he built. The park as it was where no line can be hung. `look`: what the old one wears. */
export function withLift<P extends ParkState>(level: BreachLevel, park: P, look?: LiftLook): P {
  if (level.way === undefined || level.rooms?.length !== 1) return park
  const zoned = level as Zoned, room = zoned.rooms[0]!, g = groundOf(zoned, park), shaft = hallPoint(room, BASIN), facing = hallFacing(room), lift = { shaft, facing, ...(look?.head === undefined ? {} : { head: look.head }) }
  const own: OwnPark = park.own ?? { pieces: [], cells: [] }, lines = own.lines ?? []
  const his = lines.map((l) => hisLine(zoned, g, shaft, lift, l)).reduce<Tried>((a, b) => (b !== null && (a === null || b.worth > a.worth) ? b : a), null)
  // A gate with no room by it for a station has it farther off, then a shorter ride, and then one tower (island 1015 had no line, 2026-12-27; and three of 24 bought on squares, 2026-12-28, whose pens lie all the way to the hall).
  const near = { to: L.station.to, least: L.rides.least, dips: L.spans.dips }, far = { ...near, to: L.station.farthest }, short = { ...far, least: L.rides.shortest, dips: L.spans.shortDips }
  const hung = his ?? oldLift(zoned, g, shaft, lift, look, near) ?? oldLift(zoned, g, shaft, lift, look, far) ?? oldLift(zoned, g, shaft, lift, look, short) ?? oldLift(zoned, g, shaft, lift, look, { ...L.lone, one: true })
  if (hung === null) return park
  return { ...park, own: { ...own, lines: his === null ? [...lines, hung.line] : lines.map((l) => (l.id === hung.line.id ? hung.line : l)) } }
}
