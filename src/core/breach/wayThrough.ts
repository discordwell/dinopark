/**
 * Whether a night can be finished, asked of its ground as it is laid (2026-12-23: on some zoos it sent him to huts, a hatch, the town's gate itself, that nobody could walk to, and some
 * courts were got into and not out of). `shutOff` says which places those are, and `through` what stands between by the cheapest way: what the laying opens (opened.ts).
 */
import type { PenId } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { PLAYER } from '../data/breach.ts'
import { HEIGHTS } from '../data/ground.ts'
import { JEEP, LEG_GATE } from '../data/journey.ts'
import { ROOM } from '../data/room.ts'
import { collidersIn } from '../geom/colliders.ts'
import { openingPoint } from '../geom/planPoint.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import { add, distance, forward, scale, type Spot, type Vec2 } from '../geom/vec2.ts'
import { groundAt, inTheWay, isEdge } from '../ground/world.ts'
import { isReached, leadsBack, netOf, nodeCentre, PERSON, reached, stepsTo, type Gait, type Net } from '../ground/ways.ts'
import { rackPoint } from './power.ts'
import { onFoot, penGround, waysIn } from './roomPlace.ts'
import { floorBelow } from '../land/place/below.ts'
import { tunnelMetres } from '../ground/tunnelNet.ts'

/** A person who does not mind a drop. */
export const DROPS: Gait = { ...PERSON, drops: true }
const S = HEIGHTS.net

export interface Goal { readonly name: string; readonly at: Vec2; readonly within: number; readonly pen?: PenId }

/** Everywhere the night sends him on foot above ground: each pen's gate, the step inside its round door, each hall's door that is above, a hut's rack, the radio, the town's gate. */
export function sentTo(level: BreachLevel): readonly Goal[] {
  const pens = (level.rooms ?? []).flatMap((r) => r.pens), above = waysIn(level).filter(({ w }) => floorBelow(level.land?.below, w.door.before.x, w.door.before.z) === undefined)
  return [
    ...above.map(({ w }) => ({ name: 'the door of a hall', at: w.door.before, within: ROOM.reachMetres })),
    ...pens.filter((h) => h.comesUp === true).map((h) => ({ name: `the round door of pen ${h.pen}`, at: h.gate.inside, within: ROOM.reachMetres, pen: h.pen })),
    ...pens.filter((h) => h.fence === 'whole').map((h) => ({ name: `gate of pen ${h.pen}`, at: onFoot(h).outside, within: 1.5, pen: h.pen })),
    ...level.stations.map((s) => ({ name: `station ${s.cell}`, at: rackPoint(level, s.cell), within: PLAYER.relayReachMetres })),
    ...(level.way === undefined || level.road !== undefined ? [] : [...(level.byRoad === true ? [] : [{ name: 'the radio', at: level.way.airfield.radio, within: 3 }]), { name: 'the town’s gate', at: level.way.town.at, within: 3 }]),
    // On a road between two areas: each end of it, the jeep near its beginning and what that wants.
    ...(level.road === undefined ? [] : [
      ...level.road.ends.slice(1).map((e) => ({ name: `the end to ${e.to}`, at: e.at, within: 3 })),
      ...level.road.jeeps.flatMap((j) => [{ name: 'the jeep', at: j.at, within: JEEP.reach }, ...(j.wants === undefined ? [] : [{ name: `the ${j.wants.what} it wants`, at: j.wants.at, within: JEEP.reach }])]),
    ]),
    // Nobody is told of a drain; it is the hidden way across its zone (LandZone.ways), and one who has crept through it from the pen stands at its mouth.
    ...(level.land?.crossings ?? []).filter((c) => c.id.startsWith('drain:')).map((c) => ({ name: c.id, at: c.a, within: 1.2 })),
  ]
}
/** The stairs of what he built to ride, which nothing sends him to. */
const ridesOf = (level: BreachLevel): readonly Goal[] => [
  ...(level.own?.lines ?? []).flatMap((c) => c.stations.map((s, i) => ({ name: `gondola ${c.line.id} stair ${i}`, at: s.stair.foot, within: 1.2 }))),
  ...(level.own?.coasters ?? []).map((c, i) => ({ name: `coaster ${i} stair`, at: c.station.stair.foot, within: 1.2 })),
]

export const onGround = (level: BreachLevel, p: Vec2): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) })

/** Where he is as the night on this ground begins: before the door of the room he wakes in, or inside the gate of an area he comes to by road, or before the one he comes out of on to a road (journey/legs.ts `stepInto`). */
function beginsAt(level: BreachLevel): Spot {
  const gate = level.road?.ends[0] ?? (level.byRoad === true ? level.way?.town.gate : undefined)
  return onGround(level, gate !== undefined ? add(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres)) : openingPoint(level, { u: 0, v: -4 }))
}
/**
 * What his keepers' tunnels join above the ground (R465): each round door to an arch of the same net, whose bars he winds up from below. An arch is no way in, but whoever is at one of those doors came by another, and that he
 * does get along there on his own feet is asked by itself (tools/play/noWayOut.ts `tunnels`).
 */
function byHisTunnels(level: BreachLevel): (readonly [Spot, Spot])[] {
  const dug = level.land?.below
  if (dug === undefined) return []
  return dug.doors.flatMap((d) => {
    const from = add(d.at, scale(d.out, -1.3)), m = dug.mouths.find((x) => tunnelMetres(level, from, add(x.at, scale(x.out, -1))) < Infinity)
    return m === undefined ? [] : [[onGround(level, add(d.at, scale(d.out, 1.3))), onGround(level, add(m.at, scale(m.out, m.long + 1)))] as const]
  })
}
/** Where he gets to from where he wakes, and from where he gets back there: on his feet alone (`back`), and by the keepers' gates too (`home`). */
export interface Walks { readonly start: Spot; readonly seen: Uint8Array; readonly back: Uint8Array; readonly home: Uint8Array }
const walked = new WeakMap<BreachLevel, Walks>()
/** Each is asked once of a level, and only when it is wanted: they are the dear part of laying a night. */
export function walksOf(level: BreachLevel): Walks {
  const known = walked.get(level)
  if (known !== undefined) return known
  const start = beginsAt(level)
  const gates = (level.rooms ?? []).flatMap((r) => r.pens.filter((h) => h.fence === 'whole').map((h) => [onGround(level, onFoot(h).outside), onGround(level, onFoot(h).inside)] as const)).concat(byHisTunnels(level))
  const asked: { seen?: Uint8Array; back?: Uint8Array; home?: Uint8Array } = {}
  const walks: Walks = {
    start,
    get seen() { return (asked.seen ??= reached(level, DROPS, start, gates)) },
    get back() { return (asked.back ??= leadsBack(level, DROPS, [start])) },
    get home() { return (asked.home ??= leadsBack(level, DROPS, [start], gates)) },
  }
  walked.set(level, walks)
  return walks
}

/** Ground one gets on to and not off, nodes that lie together as one. */
export interface Held { readonly at: Spot; readonly square: number; readonly pen?: PenId; through(): string }
export interface Lost extends Goal { through(): string }
export interface ShutOff { readonly lost: readonly Lost[]; readonly rides: readonly Lost[]; readonly held: readonly Held[] }

export function shutOff(level: BreachLevel): ShutOff {
  const w = walksOf(level)
  const net = netOf(level)
  const got = (g: Goal): boolean => isReached(level, w.seen, onGround(level, g.at), g.within)
  const lost = (g: Goal): Lost => ({ ...g, through: () => told(wayThrough(level, w.seen, endsOf(level, g), false)) })
  const groups = heldIn(level, net, w)
  return {
    lost: sentTo(level).filter((g) => !got(g)).map(lost), rides: ridesOf(level).filter((g) => !got(g)).map(lost),
    held: groups.map(({ nodes, pen }) => {
      const at = nodeCentre(net, nodes[nodes.length >> 1]!)
      return { at, square: nodes.length * S * S, ...(pen === undefined ? {} : { pen }), through: () => told(wayThrough(level, pen === undefined ? w.back : w.home, nodes.map((n) => net.cell[n]!), true)) }
    }),
  }
}

/** The nodes of `heldIn`, and the shut pen they lie in: there the keepers' gate is the way out. */
export interface HeldNodes { readonly nodes: readonly number[]; readonly pen?: PenId }
export function heldIn(level: BreachLevel, net: Net, w: Walks): readonly HeldNodes[] {
  // A pen that stands level and a stall of a heart are shut as a sunk one is.
  const shut = (level.rooms ?? []).flatMap((r) => r.pens.filter((h) => h.fence === 'whole').map((h) => ({ pen: h.pen, box: penGround(level, h) })))
  const penAt = (n: number): PenId | undefined => {
    const p = nodeCentre(net, n)
    return shut.find(({ box: b }) => p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z)?.pen
  }
  const held = new Map<number, number[]>()
  const all: number[] = []
  const { seen, back } = w
  for (let n = 0; n < seen.length; n++) if (seen[n] === 1 && back[n] === 0 && (penAt(n) === undefined || w.home[n] === 0)) {
    all.push(n)
    const k = net.cell[n]!
    held.set(k, [...(held.get(k) ?? []), n])
  }
  const done = new Set<number>()
  const out: HeldNodes[] = []
  for (const first of all) {
    if (done.has(first)) continue
    const nodes = [first]
    done.add(first)
    for (let h = 0; h < nodes.length; h++) {
      const k = net.cell[nodes[h]!]!
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) for (const n of held.get(k + dj * net.cols + di) ?? []) if (!done.has(n)) { done.add(n); nodes.push(n) }
    }
    const pen = penAt(first)
    if (!squeezesOut(level, net, nodes, pen === undefined ? w.back : w.home)) out.push({ nodes, ...(pen === undefined ? {} : { pen }) })
  }
  return out.sort((a, b) => b.nodes.length - a.nodes.length)
}

/** The fine step a narrow way is looked for by, and how much ground is worth looking at so. */
const FINE = { step: 0.1, nodes: 400, places: 60_000 } as const
/** Whether one gets from ground the net holds shut to ground that leads back after all, between two things where the net's half metres find no way. */
function squeezesOut(level: BreachLevel, net: Net, nodes: readonly number[], back: Uint8Array): boolean {
  const cells = net.cols * net.rows
  if (nodes.length > FINE.nodes || nodes.some((n) => n >= cells)) return false
  const r = PLAYER.radius
  const { x: x0, z: z0 } = nodeCentre(net, nodes[0]!)
  const place = (i: number, j: number): Vec2 => ({ x: x0 + i * FINE.step, z: z0 + j * FINE.step })
  const clear = (p: Vec2, y: number): boolean => collidersIn(net.world.set, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, (c) => c.blocksMove && c.lets !== 'person' && inTheWay(c, y, HEIGHTS.you.crouch)).every((c) => signedDistance(c.shape, p).distance > r - 1e-3)
  const known = new Set<number>()
  const key = (i: number, j: number): number => (i + 4000) * 8000 + j + 4000
  const queue: (readonly [number, number, number])[] = nodes.map((n) => { const p = nodeCentre(net, n); return [Math.round((p.x - x0) / FINE.step), Math.round((p.z - z0) / FINE.step), net.y[n]!] as const })
  for (const [i, j] of queue) known.add(key(i, j))
  for (let h = 0; h < queue.length && queue.length < FINE.places; h++) {
    const [i, j, y] = queue[h]!
    const p = place(i, j)
    const k = Math.floor((p.z - net.origin.z) / S) * net.cols + Math.floor((p.x - net.origin.x) / S)
    if (back[k] === 1 && Math.abs(net.y[k]! - y) <= HEIGHTS.step && distance(p, nodeCentre(net, k)) < FINE.step) return true
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (known.has(key(i + di, j + dj))) continue
      const q = place(i + di, j + dj)
      const to = groundAt(level, q)
      if (Math.abs(to - y) > HEIGHTS.step || !clear(q, to)) continue
      known.add(key(i + di, j + dj))
      queue.push([i + di, j + dj, to])
    }
  }
  return false
}

// ---------------------------------------------------------------- the cheapest way through

/** What stands in a way: solids, and climbs higher than one gets up, each from the lower cell to the higher. */
export interface Through { readonly at: readonly Spot[]; readonly solids: readonly Collider[]; readonly climbs: readonly Climb[] }
export interface Climb { readonly from: Spot; readonly to: Spot }

/** What it costs to open a thing or a climb, in half metres walked; null: it is not opened. */
export interface Prices { readonly solid: (c: Collider) => number | null; readonly climb: (c: Climb) => number | null }

const LIP = 12

/** For whoever only asks what stands there: everything has a price, what is never opened the highest. */
const ANYTHING: Prices = { solid: (c) => (/^(land|own|torn):/.test(c.id) ? 10 : /^(seen|hide|body|groundFence):/.test(c.id) ? 40 : 400), climb: () => 60 }

/**
 * The way over the ground from the nearest of `among` (marked by node) to one of `ends` that has the least in it to open; with `out`, from one of `ends` to the nearest of them. Null: there
 * is none. The ground is asked, and no floor over or under it: whoever is on one has come to it from the ground.
 */
export function wayThrough(level: BreachLevel, among: Uint8Array, ends: readonly number[], out: boolean, prices: Prices = ANYTHING): Through | null {
  const net = netOf(level)
  const { cols } = net
  const cells = cols * net.rows
  const { set } = net.world
  const r = PLAYER.radius
  const at = (k: number): Spot => nodeCentre(net, k)
  const solid = (c: Collider): boolean => !isEdge(c) && c.lets !== 'person' && c.blocksMove
  const near = (p: Vec2, y: number, by: number): readonly Collider[] =>
    collidersIn(set, { min: { x: p.x - by, z: p.z - by }, max: { x: p.x + by, z: p.z + by } }, (c) => solid(c) && inTheWay(c, y, HEIGHTS.you.crouch)).filter((c) => signedDistance(c.shape, p).distance < by - 1e-3)
  /** What shuts a cell; where that is a cut's wall alone, what stands so near it that nobody passes between the two. */
  const inWay = (k: number): readonly Collider[] => {
    if ((net.open[k]! & 1) !== 0) return []
    const by = near(at(k), net.y[k]!, r)
    return by.length > 0 ? by : near(at(k), net.y[k]!, r + 0.3)
  }
  /** What stands on the lip between two cells that are open both. */
  const onLip = (a: number, b: number): readonly Collider[] => {
    if ((net.open[a]! & net.open[b]! & 1) === 0 || stepsTo(net, DROPS, a, b)) return []
    const [p, q] = [at(a), at(b)]
    return [0.25, 0.5, 0.75, 1].flatMap((t) => near({ x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t }, Math.max(p.y, q.y), 0.3))
  }
  const dearest = (cs: readonly Collider[]): number => cs.reduce((s, c) => Math.max(s, prices.solid(c) ?? Infinity), 0)
  const prices1 = new Map<number, number>()
  const enter = (k: number): number => {
    let p = prices1.get(k)
    if (p === undefined) {
      // Shut by a cut's edge and nothing else: gone by where the edge is climbed, dearer than to take away what stands beside it.
      prices1.set(k, (p = (net.open[k]! & 1) !== 0 ? 0 : Math.max(LIP, dearest(inWay(k)))))
    }
    return p
  }
  /** From the lower cell to the higher. */
  const steep = (a: number, b: number): Climb | null => (net.y[b]! - net.y[a]! > HEIGHTS.clamber.metres - 0.05 ? { from: at(a), to: at(b) } : null)
  // From the ends outward: `cost[k]` is what lies between a cell and the nearest of them.
  const cost = new Float32Array(cells).fill(Infinity)
  const next = new Int32Array(cells).fill(-1)
  const heap: number[] = []
  const swap = (a: number, b: number): void => { const t = heap[a]!; heap[a] = heap[b]!; heap[b] = t }
  const push = (k: number): void => { heap.push(k); for (let i = heap.length - 1; i > 0;) { const up = (i - 1) >> 1; if (cost[heap[up]!]! <= cost[heap[i]!]!) break; swap(i, up); i = up } }
  const pop = (): number => {
    const top = heap[0]!
    const last = heap.pop()!
    if (heap.length > 0) {
      heap[0] = last
      for (let i = 0; ;) {
        let m = i
        for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && cost[heap[c]!]! < cost[heap[m]!]!) m = c
        if (m === i) break
        swap(i, m)
        i = m
      }
    }
    return top
  }
  for (const k of ends) { const c = enter(k); if (c < cost[k]!) { cost[k] = c; push(k) } }
  const done = new Uint8Array(cells)
  let found = -1
  while (heap.length > 0) {
    const k = pop()
    if (done[k] === 1) continue
    done[k] = 1
    if (among[k] === 1) { found = k; break }
    const i = k % cols
    for (const m of [i > 0 ? k - 1 : -1, i < cols - 1 ? k + 1 : -1, k - cols, k + cols]) {
      if (m < 0 || m >= cells || done[m] === 1) continue
      const [a, b] = out ? [k, m] : [m, k]
      const up = steep(a, b)
      const c = cost[k]! + 1 + enter(m) + (up === null ? 0 : (prices.climb(up) ?? Infinity)) + dearest(onLip(a, b))
      if (c < cost[m]!) { cost[m] = c; next[m] = k; push(m) }
    }
  }
  if (found === -1) return null
  const line: number[] = []
  for (let k = found; k !== -1; k = next[k]!) line.push(k)
  const solids = new Map<string, Collider>()
  const climbs: Climb[] = []
  line.forEach((k, i) => {
    for (const c of inWay(k)) solids.set(c.id, c)
    if (i === 0) return
    const [a, b] = out ? [k, line[i - 1]!] : [line[i - 1]!, k]
    for (const c of onLip(a, b)) solids.set(c.id, c)
    const up = steep(a, b)
    if (up !== null) climbs.push(up)
  })
  return { at: line.map(at), solids: [...solids.values()], climbs }
}

/** The ground's cells from which a goal is in reach. */
export function endsOf(level: BreachLevel, g: Goal): number[] {
  const net = netOf(level)
  const { y } = onGround(level, g.at)
  const span = Math.ceil(g.within / S)
  const [gi, gj] = [Math.floor((g.at.x - net.origin.x) / S), Math.floor((g.at.z - net.origin.z) / S)]
  const out: number[] = []
  for (let j = Math.max(0, gj - span); j <= Math.min(net.rows - 1, gj + span); j++) for (let i = Math.max(0, gi - span); i <= Math.min(net.cols - 1, gi + span); i++) if (Math.abs(net.y[j * net.cols + i]! - y) <= HEIGHTS.step) out.push(j * net.cols + i)
  return out
}

const told = (w: Through | null): string => (w === null ? 'no way at all' : `${(w.at.length / 2).toFixed(0)} m from ${w.at[0]!.x.toFixed(1)},${w.at[0]!.z.toFixed(1)}: ${[...w.solids.map((c) => c.id), ...w.climbs.map((c) => `climb ${(c.to.y - c.from.y).toFixed(1)} m at ${c.from.x.toFixed(1)},${c.from.z.toFixed(1)}`)].join(', ') || 'nothing in the way'}`)
