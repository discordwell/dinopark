/**
 * R437: a road of the night turns as the paper has it. A player who reads plans for a living (far-11): "Bore left at the junction, as I thought south; the map puts me north of the gate. Second time that road
 * does this to me. The paper lies about the island. Trust in it down." Its bends had been by chance, and on a road in eight its arms lay the other way about.
 *
 * Here a road is laid from the printed ways between the same gates: out of the gate the way the print has it, where that turns a right angle a turn to the same hand of forty-five to eighty degrees,
 * in the same order and at about the same share of the way, and at the fork each arm to its own hand. The ground is a room of 528 metres by 480 and every gate stands at its edge, so of all the ways to lay
 * the turns and the lengths between them that one is taken which comes in at an edge squarely, is as long as a road is, and keeps off itself and the other arms. The same two places have the same road every
 * night, as they have on the paper; only the small bends between are by the seed (roadLies.ts). Pure.
 */
import type { Goal } from '../../contract/journey.ts'
import { AS_PRINTED as A, ROAD_LIES } from '../data/journey.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { add, distance, scale, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { together } from '../paper/onIsle.ts'
import { metresOf } from './roadLine.ts'

/** The ground a road is laid on. */
export const ROAD_GROUND: Bounds = { min: { x: ROAD_LIES.cells.from * M, z: ROAD_LIES.cells.top * M }, max: { x: ROAD_LIES.cells.to * M, z: ROAD_LIES.cells.bottom * M } }

/** A corner of a way: how far along the paper's it is, metres, and how far one turns there, radians, to the right. */
export interface Corner { readonly m: number; readonly turn: number }
/** A corner on the ground, with the metres of the paper's way it stands for. */
export interface Laid { readonly at: Vec2; readonly m: number }
export interface Shape {
  /** The gate he comes out of, and the way in from it. */
  readonly start: Laid & { readonly inward: Vec2 }
  /** The corners up to the fork, the fork the last; none on a road that does not part. */
  readonly trunk: readonly Laid[]
  /** Each arm from there on, its gate the last, and the way into the ground from that. */
  readonly arms: readonly { readonly corners: readonly Laid[]; readonly inward: Vec2 }[]
}

const DEG = Math.PI / 180, NOWHERE: Vec2 = { x: 0, z: 0 }
const wrapped = (a: number): number => exact.atan2(exact.sin(a), exact.cos(a))
const heading = (a: Vec2, b: Vec2): number => exact.atan2(b.z - a.z, b.x - a.x)
const along = (a: number): Vec2 => ({ x: exact.cos(a), z: exact.sin(a) })

/** Every turn of a way, as it is drawn. */
function turnsOf(way: readonly Vec2[]): Corner[] {
  let m = 0
  return way.slice(1, -1).map((p, i) => ({ m: (m += distance(way[i]!, p)), turn: wrapped(heading(p, way[i + 2]!) - heading(way[i]!, p)) }))
}
/** How far one turns at a place along a way, to the right. */
const turnAt = (way: readonly Vec2[], m: number): number => turnsOf(way).find((c) => Math.abs(c.m - m) < 1)?.turn ?? 0

/**
 * The corners of a printed way between two places along it. Turns that stand close together are one: a slant is a corner cut off, and a jog that ends as it began is none. `first`: what turns just where it
 * sets out and is no corner of its own.
 */
export function cornersOf(way: readonly Vec2[], from: number, to: number): { readonly corners: readonly Corner[]; readonly first: number } {
  const groups: Corner[][] = [], corners: Corner[] = []
  for (const c of turnsOf(way)) {
    if (c.m < from + 1 || c.m > to - 1 || c.m < A.mouth || c.m > metresOf(way) - A.mouth) continue
    const last = groups.at(-1)?.at(-1)
    if (last !== undefined && c.m - last.m < A.oneCorner && Math.min(Math.abs(c.turn), Math.abs(last.turn)) < A.square * DEG) groups.at(-1)!.push(c)
    else groups.push([c])
  }
  let left = 0, first = 0
  groups.forEach((g, i) => {
    const turn = g.reduce((s, c) => s + c.turn, 0)
    if (Math.abs(turn) >= A.least * DEG) { corners.push({ m: g.reduce((s, c) => s + c.m, 0) / g.length, turn: turn + left }); left = 0 }
    else if (i === 0 && g[0]!.m - from < A.oneCorner) first = turn
    else left += turn
  })
  return { corners, first }
}

/** The arms from the left to the right, by the hands they take where they part; two that run on together past the first parting by the hands they take at their own. */
export function handsOf(ways: readonly (readonly Vec2[])[]): readonly number[] {
  const right = (i: number, k: number): number => { const s = together([ways[i]!, ways[k]!]); return turnAt(ways[i]!, s) - turnAt(ways[k]!, s) }
  return ways.map((_, i) => i).sort((i, k) => right(i, k) || i - k)
}

/** One way to lay an arm: its corners, its line from where it sets out, how it does so (radians from east to south), and places along it a few metres apart. */
interface Way { readonly points: readonly Laid[]; readonly line: readonly Vec2[]; readonly spots: readonly Vec2[]; readonly inward: Vec2; readonly out: number; readonly cost: number }
type Room = (typeof A.rooms)[number] | typeof A.lastRoom
/** A whole road laid, and what it costs. */
interface Found { readonly cost: number; readonly start: Shape['start']; readonly trunk: readonly Laid[]; readonly arms: readonly Way[] }

const { min, max } = ROAD_GROUND, G = ROAD_LIES.gateIn
/** The four edges a gate can stand at: the way in from each. */
const EDGES: readonly Vec2[] = [{ x: 1, z: 0 }, { x: 0, z: 1 }, { x: -1, z: 0 }, { x: 0, z: -1 }]
/** How far a point is inside the line on which the gates of an edge stand, and inside all four. */
const inFrom = (e: Vec2, p: Vec2): number => (e.x > 0 ? p.x - min.x : e.x < 0 ? max.x - p.x : e.z > 0 ? p.z - min.z : max.z - p.z) - G
const within = (p: Vec2): number => Math.min(...EDGES.map((e) => inFrom(e, p)))
/** How far a gate at an edge is from the nearer corner of the ground. */
const offCorner = (e: Vec2, p: Vec2): number => (e.x !== 0 ? Math.min(p.z - min.z, max.z - p.z) : Math.min(p.x - min.x, max.x - p.x))
function gateOn(inward: Vec2, share: number): Vec2 {
  const mid = { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }, half = { x: (max.x - min.x) / 2, z: (max.z - min.z) / 2 }
  return inward.x !== 0 ? { x: mid.x - inward.x * (half.x - G), z: mid.z + share * (half.z - A.offCorner) } : { x: mid.x + share * (half.x - A.offCorner), z: mid.z - inward.z * (half.z - G) }
}
/** Places along a line, one every so many metres. */
function spotsOn(line: readonly Vec2[]): Vec2[] {
  const out: Vec2[] = []
  let left = 0
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!], d = distance(a, b)
    for (; left < d; left += A.spots) out.push(add(a, scale(sub(b, a), left / d)))
    left -= d
  }
  return out
}
/** What it costs that something is so much nearer than it should be. */
const nearer = (by: number): number => (by > 0 ? exact.square(by / 20) : 0)
/** What it costs that one line comes back near itself. */
function backOnItself(spots: readonly Vec2[]): number {
  let cost = 0
  for (let i = 0; i < spots.length; i++) for (let k = i + 4; k < spots.length; k++) {
    const want = Math.min(A.apart, (k - i) * A.spots * 0.6), d2 = exact.square(spots[i]!.x - spots[k]!.x) + exact.square(spots[i]!.z - spots[k]!.z)
    if (d2 < want * want) cost += nearer(want - Math.sqrt(d2))
  }
  return cost
}
/** What it costs that it turns so sharply to the right and to the left, degrees; 0: not at all. */
const turning = (r: number, l: number): number => [r, l].reduce((s, t) => s + (t === 0 ? 0 : exact.square((t - A.turnsBest) / 30)), 0)
const hasTo = (corners: readonly Corner[], hand: 1 | -1): readonly number[] => (corners.some((c) => c.turn * hand > 0) ? A.turns : [0])

/**
 * Every way to lay one arm from where it sets out that costs less than `under`: by how sharply it turns to each hand and how its length is shared out among its parts; so much longer than it must be that it
 * ends at an edge, and there no farther from square than one takes for a bend. The cheapest first.
 */
function waysOn(room: Room, trunk: readonly Laid[], sets: number, corners: readonly Corner[], long: number, offs: readonly number[], under: number): Way[] {
  const from = trunk.at(-1)!, came = trunk.map((p) => p.at), walked = metresOf(came), before = trunk.length === 1 ? [] : spotsOn(came), out: Way[] = []
  const legs = [...corners.map((c, i) => c.m - (i === 0 ? from.m : corners[i - 1]!.m)), long - (corners.at(-1)?.m ?? from.m)], last = legs.length - 1
  const least = legs.map((_, i) => (i === 0 && walked === 0 ? room.first : i === last ? room.last : room.least))
  const shares = room.shares.map((share) => legs.map((leg, i) => (share === 'first' || share === 'last' ? (i === (share === 'first' ? 0 : last) ? 1 : A.little) : exact.powDyadic(Math.max(0, leg) / 100, share))))
  for (const off of offs) for (const r of hasTo(corners, 1)) for (const l of hasTo(corners, -1)) {
    const bends = turning(r, l) + exact.square(off / 30)
    if (bends >= under) continue
    let way = sets + off * DEG
    const steps = legs.map((_, i) => { const step = along(way); if (i < last) way += (corners[i]!.turn > 0 ? r : -l) * DEG; return step })
    for (const by of shares) {
      // Where its end is with nothing added, which way each metre more takes it, and the first edge it comes to so.
      let end = from.at, on = NOWHERE, k = Infinity, inward = EDGES[0]!
      steps.forEach((step, i) => { end = add(end, scale(step, least[i]!)); on = add(on, scale(step, by[i]!)) })
      if (within(end) <= 0) continue
      for (const e of EDGES) { const speed = -(on.x * e.x + on.z * e.z); if (speed > 1e-6 && inFrom(e, end) / speed < k) { k = inFrom(e, end) / speed; inward = e } }
      // Into the gate it bends by what it is off square: on round the way of its last corner, or, by a little, back.
      const bend = wrapped(heading(inward, NOWHERE) - way) / DEG, askew = Math.abs(bend), undoes = corners.length > 0 && bend * corners.at(-1)!.turn < 0
      if (askew > (undoes ? room.undoes : room.askew)) continue
      let at = from.at, m = walked, strays = 0, stands = 0
      const parts = legs.map((_, i) => least[i]! + by[i]! * k), metres = walked + parts.reduce((n, p) => n + p, 0)
      if (metres > room.most || metres < room.long) continue
      const line = [from.at, ...parts.map((p, i) => (at = add(at, scale(steps[i]!, p))))]
      if (offCorner(inward, at) < A.offCorner || line.slice(1, -1).some((p) => within(p) < A.inside)) continue
      // How far each corner is from its share of the way; and a few steps of the paper's that are a long walk on the ground: his ring would stand still while he goes.
      parts.forEach((p, i) => { m += p; strays += Math.abs(m / metres - (corners[i]?.m ?? long) / long); stands += exact.square(Math.max(0, p - Math.max(A.slow.least, legs[i]! * A.slow.times)) / A.slow.metres) })
      const known = bends + exact.square((metres - A.long.want) / 45) + exact.square(askew / (undoes ? 10 : 25)) + exact.square(strays / legs.length / 0.12) + stands
      if (known >= under || crossesItself([...came, ...line.slice(1)])) continue
      const spots = spotsOn(line), cost = known + backOnItself([...before, ...spots])
      if (cost < under) out.push({ points: line.slice(1).map((p, i) => ({ at: p, m: corners[i]?.m ?? long })), line, spots, inward, out: sets + off * DEG, cost })
    }
  }
  return out.sort((a, b) => a.cost - b.cost)
}

/** Whether one step goes over another. */
function over(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const hand = (p: Vec2, q: Vec2, r: Vec2): number => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x)
  return hand(a, b, c) * hand(a, b, d) < 0 && hand(c, d, a) * hand(c, d, b) < 0
}
const crossesItself = (line: readonly Vec2[]): boolean => line.some((_, i) => i > 0 && line.some((_, k) => k > i + 1 && over(line[i - 1]!, line[i]!, line[k - 1]!, line[k]!)))
/** Whether two gates stand on one side of the ground nearer than AS_PRINTED.gatesLeast, one in the other's wall (703: island 701, 8 m; one went through beside the middle of both). */
const inOneAnother = (a: Gate, b: Gate): boolean => a.inward.x === b.inward.x && a.inward.z === b.inward.z && distance(a.at, b.at) < A.gatesLeast
interface Gate { readonly at: Vec2; readonly inward: Vec2 }
const gateOf = (w: Way): Gate => ({ at: w.line.at(-1)!, inward: w.inward })
/** What it costs that two arms run near one another past the fork, or end at one gate; that they cross, or that the one's gate stands in the other's, is out of the question. */
function besides(a: Way, b: Way, apart: boolean): number {
  if (apart && inOneAnother(gateOf(a), gateOf(b))) return Infinity
  for (let i = 1; i < a.line.length; i++) for (let k = 1; k < b.line.length; k++) if (over(a.line[i - 1]!, a.line[i]!, b.line[k - 1]!, b.line[k]!)) return Infinity
  const off = (p: Vec2, spots: readonly Vec2[]): number => { let d2 = Infinity; for (let k = 2; k < spots.length; k++) d2 = Math.min(d2, exact.square(p.x - spots[k]!.x) + exact.square(p.z - spots[k]!.z)); return Math.sqrt(d2) }
  const near = ([x, y]: readonly [Way, Way]): number => x.spots.reduce((s, p, i) => (i < 3 ? s : s + nearer(Math.min(A.apart, i * A.spots * 0.75) - off(p, y.spots))), 0)
  return near([a, b]) + near([b, a]) + nearer((A.gates - distance(a.line.at(-1)!, b.line.at(-1)!)) * 1.4)
}

const laid = new Map<string, Shape | null>()

/**
 * How the road from one place to others lies on its ground, from the printed ways to each: with every turn of theirs, or, where that is more than there is room for, with those next to the fork (AS_PRINTED.corners),
 * so that whoever goes left there goes left on the paper all the same. Null: there is no room for it even so. `apart` false: a road begun before 2026-12-29, two of whose gates may stand in one another.
 */
export function shapeOf(from: Goal, to: readonly Goal[], ways: readonly (readonly Vec2[])[], apart = true): Shape | null {
  // By the printed ways themselves: the same two zones have other roads between them on another island, and on this one once he has bought more.
  const key = `${apart ? '' : 'near:'}${from}>${to.join()}|${ways.map((w) => w.map((p) => `${p.x},${p.z}`).join(' ')).join('|')}`, known = laid.get(key)
  if (laid.size > 400) laid.clear()
  if (known !== undefined) return known
  let best: Found | null = null
  const laidIn = (room: Room, corners: number, than: Found | null): Found | null => (ways.length === 1 ? alone(ways[0]!, room, corners, than, apart) : parting(ways, room, corners, than, apart)) ?? than
  // With fewer only where that makes it another road.
  const most = Math.max(...partsOf(ways).map((p) => p.corners.length))
  for (const [i, corners] of A.corners.entries()) {
    if (best !== null && best.cost < A.poor) break
    if (i > 0 && corners >= most) continue
    for (const room of A.rooms) { best = laidIn(room, corners, best); if (best !== null && best.cost < A.good) break }
  }
  if (apart) for (const corners of A.corners) best ??= laidIn(A.lastRoom, corners, null)
  const shape: Shape | null = best === null ? null : { start: best.start, trunk: best.trunk, arms: best.arms.map((w) => ({ corners: w.points, inward: w.inward })) }
  laid.set(key, shape)
  return shape
}

/** The turns of each part of a road, as the paper has them: up to where the ways part, and of each from there; of one that does not part, all of it. */
function partsOf(ways: readonly (readonly Vec2[])[]): readonly ReturnType<typeof cornersOf>[] {
  if (ways.length === 1) return [cornersOf(ways[0]!, 0, metresOf(ways[0]!))]
  const shared = together(ways)
  return [cornersOf(ways[0]!, 0, shared), ...ways.map((way) => cornersOf(way, shared, metresOf(way)))]
}

/** The gates it can begin at: on the edge out of which the paper's first step goes, once it is on the road, where the ways do not part before that. */
function startsOf(way: readonly Vec2[], shared: number): readonly (Laid & { readonly inward: Vec2 })[] {
  const at = shared <= A.mouth ? 1 : way.findIndex((_, i) => i > 0 && metresOf(way.slice(0, i + 1)) > A.mouth), first = sub(way[at]!, way[at - 1]!), inward = EDGES.reduce((a, e) => (first.x * e.x + first.z * e.z > first.x * a.x + first.z * a.z ? e : a))
  return A.offsets.map((share) => ({ at: gateOn(inward, share), m: 0, inward }))
}

/** A road with one arm and at most so many corners, if one is cheaper than `than`. */
function alone(way: readonly Vec2[], room: Room, most: number, than: Found | null, apart: boolean): Found | null {
  const long = metresOf(way), corners = partsOf([way])[0]!.corners.slice(0, most)
  let best = than
  for (const start of startsOf(way, long)) { const arm = waysOn(room, [start], heading(NOWHERE, start.inward), corners, long, [0], best?.cost ?? Infinity).find((w) => !apart || !inOneAnother(start, gateOf(w))); if (arm !== undefined) best = { cost: arm.cost, start, trunk: [], arms: [arm] } }
  return best
}

/** What an arm may give or take as it goes off: one that turns off on the paper turns off to that hand here too, though another goes there as well. */
const offsOf = (turn: number, room: Room): readonly number[] => (Math.abs(turn) < A.least * DEG ? room.offs : room.offs.filter((off) => ((turn * A.fork.eases) / DEG + off) * Math.sign(turn) >= A.fork.least))
/** One whose arms part, each part of it with at most so many corners. */
function parting(ways: readonly (readonly Vec2[])[], room: Room, most: number, than: Found | null, apart: boolean): Found | null {
  const shared = together(ways)
  // They part at the gate itself, whose halt lies on the road: the paper has no way up to a fork.
  if (shared < 1) return than
  const [up, ...past] = partsOf(ways), trunk = { corners: up!.corners.slice(-most), first: up!.first }, order = handsOf(ways)
  // A slant just before the fork, or just past it, is of the turn he takes there.
  const slant = trunk.corners.length === 0 ? trunk.first : 0
  const arms = ways.map((way, i) => { const { corners, first } = past[i]!; return { long: metresOf(way), corners: corners.slice(0, most), turn: wrapped(turnAt(way, shared) + first + slant) } })
  const legs = [...trunk.corners.map((c, i) => c.m - (trunk.corners[i - 1]?.m ?? 0)), shared - (trunk.corners.at(-1)?.m ?? 0)], all = legs.reduce((a, b) => a + b, 0)
  const wants = A.trunkOf[0] + (A.trunkOf[1] - A.trunkOf[0]) * Math.min(1, shared / 800)
  // The likeliest ways to the fork first, so that most of the others need not be looked at.
  const trunks = startsOf(ways[0]!, shared).flatMap((start) => hasTo(trunk.corners, 1).flatMap((r) => hasTo(trunk.corners, -1).flatMap((l) => A.trunk.map((long) => ({ start, r, l, long, own: exact.square((long - wants) / 40) + turning(r, l) })))))
  let best = than
  for (const { start, r, l, long, own } of trunks.sort((a, b) => a.own - b.own)) {
    const least = legs.map((_, i) => (i === 0 ? room.first : room.least)), spare = long - least.reduce((a, b) => a + b, 0)
    if (own >= (best?.cost ?? Infinity)) break
    if (spare < 0) continue
    let at = start.at, way = heading(NOWHERE, start.inward)
    const points = legs.map((leg, i): Laid => { at = add(at, scale(along(way), least[i]! + (spare * leg) / all)); const c = trunk.corners[i]; if (c !== undefined) way += (c.turn > 0 ? r : -l) * DEG; return { at, m: c?.m ?? shared } })
    if (points.some((p) => within(p.at) < A.inside)) continue
    // The best of each way to set out, of those that with the cheapest of the others are not too dear already.
    const each: Way[][] = []
    let left = (best?.cost ?? Infinity) - own
    for (const arm of arms) {
      const n = new Map<number, number>(), can = waysOn(room, [start, ...points], way + arm.turn * A.fork.eases, arm.corners, arm.long, offsOf(arm.turn, room), left).filter((w) => { const k = n.get(w.out) ?? 0; n.set(w.out, k + 1); return k < A.keeps })
      if (can.length === 0) break
      each.push(can)
      left -= can[0]!.cost
    }
    if (each.length < arms.length) continue
    const near = new Map<Way, Map<Way, number>>()
    const nextTo = (a: Way, b: Way): number => { let row = near.get(a); if (row === undefined) near.set(a, (row = new Map())); let c = row.get(b); if (c === undefined) row.set(b, (c = besides(a, b, apart))); return c }
    const pick = (taken: readonly Way[], cost: number): void => {
      if (taken.length === order.length) { best = { cost, start, trunk: points, arms: ways.map((_, i) => taken[order.indexOf(i)]!) }; return }
      const last = taken.at(-1)
      for (const w of each[order[taken.length]!]!) {
        // From the left to the right, each so far from the one before it that one sees which is which; the dearer ones of an arm come later.
        if (cost + w.cost >= (best?.cost ?? Infinity)) return
        if ((last !== undefined && w.out - last.out < room.fork * DEG) || (apart && inOneAnother(start, gateOf(w)))) continue
        const sum = cost + w.cost + taken.reduce((s, t) => s + nextTo(t, w), 0)
        if (sum < (best?.cost ?? Infinity)) pick([...taken, w], sum)
      }
    }
    pick([], own)
  }
  return best
}
