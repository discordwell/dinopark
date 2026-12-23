/**
 * Whether a night can be finished, asked of its ground as it is laid (2026-12-23: on some zoos it sent him to huts, a hatch, the town's gate itself, that nobody could walk to, and some
 * courts were got into and not out of). `shutOff` says which places those are, and `through` what stands between by the cheapest way: what the laying opens (opened.ts).
 */
import type { PenId } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { PLAYER } from '../data/breach.ts'
import { HEIGHTS } from '../data/ground.ts'
import { ROOM } from '../data/room.ts'
import { collidersIn } from '../geom/colliders.ts'
import { openingPoint } from '../geom/planPoint.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import type { Spot, Vec2 } from '../geom/vec2.ts'
import { groundAt, inTheWay, isBore, isEdge } from '../ground/world.ts'
import { isReached, leadsBack, netOf, nodeCentre, PERSON, reached, type Gait, type Net } from '../ground/ways.ts'
import { rackPoint } from './power.ts'

/** A person who does not mind a drop. */
export const DROPS: Gait = { ...PERSON, drops: true }
const S = HEIGHTS.net

export interface Goal { readonly name: string; readonly at: Vec2; readonly within: number }

/** Everywhere the night sends him: each hatch, keepers' gate and hut's rack, the radio, the town's gate. */
export function sentTo(level: BreachLevel): readonly Goal[] {
  const hatches = (level.rooms ?? []).flatMap((r) => r.hatches)
  return [
    ...hatches.map((h) => ({ name: `hatch of pen ${h.pen}`, at: h.at, within: ROOM.reachMetres })),
    ...hatches.filter((h) => h.fence === 'whole').map((h) => ({ name: `gate of pen ${h.pen}`, at: h.gate.outside, within: 1.5 })),
    ...level.stations.map((s) => ({ name: `station ${s.cell}`, at: rackPoint(level, s.cell), within: PLAYER.relayReachMetres })),
    ...(level.way === undefined ? [] : [{ name: 'the radio', at: level.way.airfield.radio, within: 3 }, { name: 'the town’s gate', at: level.way.town.at, within: 3 }]),
  ]
}
/** The stairs of what he built to ride, which nothing sends him to. */
const ridesOf = (level: BreachLevel): readonly Goal[] => (level.own?.lines ?? []).flatMap((c) => c.stations.map((s, i) => ({ name: `gondola ${c.line.id} stair ${i}`, at: s.stair.foot, within: 1.2 })))

export const onGround = (level: BreachLevel, p: Vec2): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) })

/** Where he gets to from where he wakes, and from where he gets back there: on his feet alone (`back`), and by the keepers' gates too (`home`). */
export interface Walks { readonly start: Spot; readonly seen: Uint8Array; readonly back: Uint8Array; readonly home: Uint8Array }
export function walksOf(level: BreachLevel): Walks {
  const start = onGround(level, openingPoint(level, { u: 0, v: -4 }))
  const gates = (level.rooms ?? []).flatMap((r) => r.hatches.filter((h) => h.fence === 'whole').map((h) => [onGround(level, h.gate.outside), onGround(level, h.gate.inside)] as const))
  return { start, seen: reached(level, DROPS, start, gates), back: leadsBack(level, DROPS, [start]), home: leadsBack(level, DROPS, [start], gates) }
}

/** Ground one gets on to and not off, nodes that lie together as one. */
export interface Held { readonly at: Spot; readonly square: number; readonly pen?: PenId; through(): string }
export interface Lost extends Goal { through(): string }
export interface ShutOff { readonly lost: readonly Lost[]; readonly rides: readonly Lost[]; readonly held: readonly Held[] }

export function shutOff(level: BreachLevel): ShutOff {
  const w = walksOf(level)
  const net = netOf(level)
  const got = (g: Goal): boolean => isReached(level, w.seen, onGround(level, g.at), g.within)
  const lost = (g: Goal): Lost => ({ ...g, through: () => told(wayThrough(level, w.seen, onGround(level, g.at))) })
  const groups = heldIn(level, net, w)
  return {
    lost: sentTo(level).filter((g) => !got(g)).map(lost), rides: ridesOf(level).filter((g) => !got(g)).map(lost),
    held: groups.map(({ nodes, pen }) => {
      const at = nodeCentre(net, nodes[nodes.length >> 1]!)
      return { at, square: nodes.length * S * S, ...(pen === undefined ? {} : { pen }), through: () => told(wayThrough(level, pen === undefined ? w.back : w.home, at, true)) }
    }),
  }
}

/** The nodes of `heldIn`, and the shut pen they lie in: there the keepers' gate is the way out. */
export interface HeldNodes { readonly nodes: readonly number[]; readonly pen?: PenId }
export function heldIn(level: BreachLevel, net: Net, w: Walks): readonly HeldNodes[] {
  const shut = new Set((level.rooms ?? []).flatMap((r) => r.hatches.filter((h) => h.fence === 'whole').map((h) => h.pen as number)))
  const penAt = (n: number): number | undefined => { const p = net.pen[net.cell[n]!]! - 1; return shut.has(p) ? p : undefined }
  const held = new Map<number, number[]>()
  const all: number[] = []
  for (let n = 0; n < w.seen.length; n++) if (w.seen[n] === 1 && w.back[n] === 0 && (penAt(n) === undefined || w.home[n] === 0)) {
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
    out.push({ nodes, ...(pen === undefined ? {} : { pen: pen as PenId }) })
  }
  return out.sort((a, b) => b.nodes.length - a.nodes.length)
}

// ---------------------------------------------------------------- the cheapest way through

/** What stands in a way: solids, and climbs higher than one gets up. */
export interface Through { readonly at: readonly Spot[]; readonly solids: readonly Collider[]; readonly climbs: readonly { readonly from: Spot; readonly to: Spot }[] }

/** What it costs to go through a thing, in half metres walked: `null`, not at all. Told by what may be left out of a night before anybody has seen it. */
const PRICE: readonly (readonly [RegExp, number | null])[] = [
  [/^land:(rock|thicket|reeds|crates|stack|slab|log|skip|seat|bed|tree|gap|walk)/, 8], [/^land:/, 10], [/^own:/, 14], [/^(bollard|rails):/, 8], [/^torn:/, 20], [/^(seen|body|hide|groundFence):/, 40], [/^(under|mouth|deck):/, 60], [/./, 400],
]
const priceOf = (c: Collider): number | null => PRICE.find(([id]) => id.test(c.id))![1]
/** A wall dug that one does not climb. */
const CLIMB = 60

/**
 * The way over the ground to `to` from the nearest of `from` (with `out`: from `to` to the nearest of them) that has the least in it to open; null with none. Ground is asked and no floor over
 * or under it: whoever is on one has come to it from the ground.
 */
export function wayThrough(level: BreachLevel, from: Uint8Array, to: Spot, out = false): Through | null {
  const net = netOf(level)
  const cells = net.cols * net.rows
  const { min } = level.geometry.bounds
  const goal = Math.floor((to.z - min.z) / S) * net.cols + Math.floor((to.x - min.x) / S)
  if (goal < 0 || goal >= cells) return null
  const { set } = net.world
  const r = PLAYER.radius
  const at = (k: number): Spot => nodeCentre(net, k)
  const inWay = (k: number): readonly Collider[] => {
    const p = at(k)
    return collidersIn(set, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, (c) => !isEdge(c) && !isBore(c) && c.lets !== 'person' && inTheWay(c, p.y, HEIGHTS.you.crouch)).filter((c) => signedDistance(c.shape, p).distance < r - 1e-3)
  }
  const prices = new Map<number, number>()
  const enter = (k: number): number => {
    if ((net.open[k]! & 1) !== 0) return 0
    let p = prices.get(k)
    if (p === undefined) prices.set(k, (p = inWay(k).reduce((s, c) => Math.max(s, priceOf(c) ?? Infinity), 0)))
    return p
  }
  // Dijkstra from the goal: `cost[k]` is the way from the set to it (or from it to the set).
  const cost = new Float32Array(cells).fill(Infinity)
  const next = new Int32Array(cells).fill(-1)
  const heap: number[] = [goal]
  cost[goal] = 0
  const swap = (a: number, b: number): void => { const t = heap[a]!; heap[a] = heap[b]!; heap[b] = t }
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
  const push = (k: number): void => { heap.push(k); for (let i = heap.length - 1; i > 0;) { const up = (i - 1) >> 1; if (cost[heap[up]!]! <= cost[heap[i]!]!) break; swap(i, up); i = up } }
  const done = new Uint8Array(cells)
  let found = -1
  while (heap.length > 0) {
    const k = pop()
    if (done[k] === 1) continue
    done[k] = 1
    if (from[k] === 1) { found = k; break }
    const i = k % net.cols
    for (const m of [i > 0 ? k - 1 : -1, i < net.cols - 1 ? k + 1 : -1, k - net.cols, k + net.cols]) {
      if (m < 0 || m >= cells || done[m] === 1) continue
      // Walked from m to k, or out from k to m.
      const rise = out ? net.y[m]! - net.y[k]! : net.y[k]! - net.y[m]!
      const c = cost[k]! + 1 + enter(m) + (rise > HEIGHTS.clamber.metres ? CLIMB : 0)
      if (c < cost[m]!) { cost[m] = c; next[m] = k; push(m) }
    }
  }
  if (found === -1) return null
  const line: number[] = []
  for (let k = found; k !== -1; k = next[k]!) line.push(k)
  const solids = new Map<string, Collider>()
  const climbs: { from: Spot; to: Spot }[] = []
  line.forEach((k, i) => {
    for (const c of (net.open[k]! & 1) !== 0 ? [] : inWay(k)) solids.set(c.id, c)
    if (i === 0) return
    const [a, b] = out ? [k, line[i - 1]!] : [line[i - 1]!, k]
    if (net.y[b]! - net.y[a]! > HEIGHTS.clamber.metres) climbs.push({ from: at(a), to: at(b) })
  })
  return { at: line.map(at), solids: [...solids.values()], climbs }
}

const told = (w: Through | null): string => (w === null ? 'no way at all' : `${(w.at.length / 2).toFixed(0)} m from ${w.at[0]!.x.toFixed(1)},${w.at[0]!.z.toFixed(1)}: ${[...w.solids.map((c) => c.id), ...w.climbs.map((c) => `climb ${(c.to.y - c.from.y).toFixed(1)} m at ${c.from.x.toFixed(1)},${c.from.z.toFixed(1)}`)].join(', ') || 'nothing in the way'}`)
