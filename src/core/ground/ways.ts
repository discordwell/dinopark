/**
 * Unit `ground`. The walking net of the one night (`BreachLevel.heights`; notes/design/round-13/night-rules.md): a node every
 * half metre for the ground and one more for every floor, stair, bridge and culvert over or under it, open where a body of
 * each build fits (HEIGHTS.fits). The hunters walk it, their rounds are laid over it, the scripted players find their way by
 * it and the tools ask it what can be reached. A person takes a step up and no more; a hunter takes a cut's edge in a bound,
 * and comes up any but a pen's own wall, which holds what is in it.
 */
import type { Actor } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LandCrossing, LandLevel } from '../../contract/land.ts'
import { HEIGHTS } from '../data/ground.ts'
import { JEEP } from '../data/journey.ts'
import * as exact from '../geom/exactMath.ts'
import { SITE } from '../data/scale.ts'
import { collidersIn } from '../geom/colliders.ts'
import { gapTo, shapeBounds, signedDistance, type Collider } from '../geom/shapes.ts'
import { distance, type Bounds, type Spot, type Vec2 } from '../geom/vec2.ts'
import { crossingAt, isThick, onCrossing, surfaceAt, surfaceOver, type Ground } from '../land/ground.ts'
import { tunnelAt } from '../land/place/below.ts'
import { heightOn } from '../../level/built.ts'
import { floorAt, goesPast, inTheWay, isEdge, landed, roofAt, stopsAt, worldOf, type World } from './world.ts'
import { moveCircle } from '../geom/move.ts'

export type Fit = keyof typeof HEIGHTS.fits
const FITS: readonly Fit[] = ['person', 'small', 'big']
const BIT: Readonly<Record<Fit, number>> = { person: 1, small: 2, big: 4 }

/** How a kind goes about: a dilophosaurus is too big for a door. */
export const fitOf = (kind: Actor['kind']): Fit => (kind === 'dilophosaurus' ? 'big' : 'small')

/** What the ground is, for the pace on it, a step's sound and which way one walks. */
export type Footing = 'paving' | 'gravel' | 'earth' | 'planks' | 'grass' | 'mud' | 'water' | 'thicket'
const FOOTING: readonly Footing[] = ['paving', 'gravel', 'earth', 'planks', 'grass', 'mud', 'water', 'thicket']
/** From here on it is rough going: off the ways. */
const ROUGH = 4

export interface Net {
  readonly origin: Vec2
  readonly cols: number
  readonly rows: number
  /** Per node: its height, its cell, the next node of its cell (-1: none), and a bit for each build it is open to. The first cols x rows are the ground's own. */
  readonly y: Float32Array
  readonly cell: Int32Array
  readonly next: Int32Array
  readonly open: Uint8Array
  /** Per cell: what its ground is (FOOTING), and the sunk pen whose wall is round it (its id + 1; 0: none). */
  readonly footing: Uint8Array
  readonly pen: Uint16Array
  /** Which of those pens (by the same number) are shut for the night, 1 each: no hunter goes in or out of one, by a gate, a ramp or over its wall. */
  readonly shut: Uint8Array
  /** Per cell: 1 in the ramp of an arch of his tunnels. It has a wall down each side and over its arch: one comes in and out of it by its head, and no hunter in a bound over those (2026-12-31: one that had given him up in there was led up through the side of it, or went round and round at its foot). */
  readonly ramp: Uint8Array
  /** The nodes of a walk that runs askew high over the ground: over a pen's wall, not in at it. */
  readonly aloft: ReadonlySet<number>
  /** The nodes over a cell's own ground there are, 0 where a cell has none, so most cells are asked once. */
  readonly nodes: number
  readonly world: World
  /** Which bounds between a node and one beside it have been looked at, and whether nothing stands over the edge (`leapClear`). */
  readonly leaps: Map<number, boolean>
  /** The steps asked of it so far, by gait (`stepsOf`). */
  readonly steps: (Steps | undefined)[]
}

const memo = new WeakMap<World, Net>()

export function netOf(level: BreachLevel): Net {
  const w = worldOf(level)
  let net = memo.get(w)
  if (net === undefined) memo.set(w, (net = build(level, w)))
  return net
}

/** The net and the ways found on it as they go from the worker that made them to the page (made.ts). */
export type NetPart = Omit<Net, 'world' | 'leaps' | 'steps'> & { readonly fields: readonly Field[] }
export function netPart(level: BreachLevel): NetPart {
  const net = netOf(level), { world: _world, leaps: _leaps, steps: _steps, ...part } = net
  return { ...part, fields: fields.get(net) ?? [] }
}
export function netMade(level: BreachLevel, { fields: found, ...part }: NetPart): void {
  const world = worldOf(level), net: Net = { ...part, world, leaps: new Map(), steps: [] }
  memo.set(world, net)
  fields.set(net, [...found])
}

const S = HEIGHTS.net

function build(level: BreachLevel, w: World): Net {
  const { min, max } = level.geometry.bounds
  const cols = Math.ceil((max.x - min.x) / S)
  const rows = Math.ceil((max.z - min.z) / S)
  const cells = cols * rows
  const at = (k: number): Vec2 => ({ x: min.x + ((k % cols) + 0.5) * S, z: min.z + (Math.floor(k / cols) + 0.5) * S })
  const each = (b: Bounds, by: number, visit: (k: number) => void): void => {
    const i0 = Math.max(0, Math.floor((b.min.x - by - min.x) / S))
    const i1 = Math.min(cols - 1, Math.floor((b.max.x + by - min.x) / S))
    const j0 = Math.max(0, Math.floor((b.min.z - by - min.z) / S))
    const j1 = Math.min(rows - 1, Math.floor((b.max.z + by - min.z) / S))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) visit(j * cols + i)
  }
  // ---- heights: the ground's own, then what lies over or under it
  const { height: ground, cut } = w.land === null ? { height: new Float32Array(cells), cut: new Uint8Array(cells) } : overLand(w.land, min, cols, rows)
  const extra: { y: number; k: number }[] = []
  const aloft = new Set<number>()
  for (const s of w.surfaces) each(s.box, 0, (k) => {
    const p = at(k)
    if (p.x < s.box.min.x || p.x > s.box.max.x || p.z < s.box.min.z || p.z > s.box.max.z) return
    const y = heightOn(s, p)
    if (y === -Infinity) return
    if (s.strip !== undefined) aloft.add(cells + extra.length)
    extra.push({ y, k })
  })
  /** Cells whose middle some crossing goes over or under. */
  const crossing = new Uint8Array(cells)
  const crossed = (c: LandCrossing): Bounds => ({ min: { x: Math.min(c.a.x, c.b.x), z: Math.min(c.a.z, c.b.z) }, max: { x: Math.max(c.a.x, c.b.x), z: Math.max(c.a.z, c.b.z) } })
  for (const c of w.land?.land.crossings ?? []) each(crossed(c), c.half, (k) => {
    const p = at(k)
    if (onCrossing(c, p.x, p.z) === null) return
    crossing[k] = 1
    extra.push({ y: c.upper, k })
  })
  const nodes = cells + extra.length
  const y = new Float32Array(nodes)
  y.set(ground)
  const cell = new Int32Array(nodes)
  const next = new Int32Array(nodes).fill(-1)
  for (let k = 0; k < cells; k++) cell[k] = k
  extra.forEach((e, i) => {
    const n = cells + i
    y[n] = e.y
    cell[n] = e.k
    next[n] = next[e.k]!
    next[e.k] = n
  })

  // ---- who fits: nothing solid in the way, and room overhead
  const open = new Uint8Array(nodes).fill(7)
  const tallest = Math.max(...FITS.map((f) => HEIGHTS.fits[f].radius))
  // Which nodes are on a crossing, the bank under a bridge's end among them: there its own sides alone stand in the way, and no edge of the cut it crosses.
  const onOne = new Map<number, string>()
  const own = (n: number, k: number): string | null => {
    if (w.land === null || crossing[k] === 0) return null
    let id = onOne.get(n)
    if (id === undefined) {
      const c = crossingAt(w.land, at(k), y[n]!)
      onOne.set(n, (id = c === null ? '' : `deck:${c.id}:`))
    }
    return id === '' ? null : id
  }
  for (const c of w.set.colliders) {
    if (!c.blocksMove) continue
    const edge = isEdge(c), { shape } = c
    // Whom it stops at all: an edge people, a bent rail not a hunter.
    let whom = 0
    for (const f of FITS) if (edge ? f === 'person' : !goesPast(c, f !== 'person')) whom |= BIT[f]
    if (whom === 0) continue
    const reach = REACH[whom]!, b = shapeBounds(shape)
    const i0 = Math.max(0, Math.floor((b.min.x - tallest - min.x) / S)), i1 = Math.min(cols - 1, Math.floor((b.max.x + tallest - min.x) / S))
    const j0 = Math.max(0, Math.floor((b.min.z - tallest - min.z) / S)), j1 = Math.min(rows - 1, Math.floor((b.max.z + tallest - min.z) / S))
    // A line or a point and how thick it is: a cell well out of reach is passed over by the plain square of its distance.
    const [a, e, thick] = shape.kind === 'wall' ? [shape.a, shape.b, shape.thickness / 2] : shape.kind === 'circle' ? [shape.center, shape.center, shape.radius] : [null, null, 0]
    const ax = a?.x ?? 0, az = a?.z ?? 0, ux = (e?.x ?? 0) - ax, uz = (e?.z ?? 0) - az, ll = ux * ux + uz * uz, far = a === null ? Infinity : (reach + thick) * (reach + thick) + 1e-6
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * cols + i
      if ((open[k]! & whom) === 0 && next[k] === -1) continue
      const x = min.x + (i + 0.5) * S, z = min.z + (j + 0.5) * S
      if (far !== Infinity) {
        const px = x - ax, pz = z - az
        let t = ll === 0 ? 0 : (px * ux + pz * uz) / ll
        t = t < 0 ? 0 : t > 1 ? 1 : t
        const dx = px - ux * t, dz = pz - uz * t
        if (dx * dx + dz * dz > far) continue
      }
      const gap = gapTo(shape, x, z)
      if (gap >= reach) continue
      for (let n = k; n !== -1; n = next[n]!) {
        if ((open[n]! & whom) === 0) continue
        const mine = own(n, k)
        if (mine !== null && edge) continue
        for (const f of FITS) if ((open[n]! & whom & BIT[f]) !== 0 && gap < HEIGHTS.fits[f].radius && inTheWay(c, y[n]!, HEIGHTS.fits[f].tall)) open[n]! &= ~BIT[f]
      }
    }
  }
  // R340: a jeep that waits on a road is no body of the ground's, for it may be driven off; but every way goes round it (one led straight through
  // it, and a scripted player walked at its tail for an hour).
  for (const j of level.road?.jeeps ?? []) {
    const [ax, az] = [-exact.sin(j.yaw), -exact.cos(j.yaw)], [long, wide] = [JEEP.half.long + JEEP.body, JEEP.half.wide + JEEP.body]
    each({ min: j.at, max: j.at }, long + wide, (k) => {
      const p = at(k), [x, z] = [p.x - j.at.x, p.z - j.at.z]
      if (Math.abs(x * ax + z * az) < long && Math.abs(z * ax - x * az) < wide) open[k] = 0
    })
  }
  // A step under another node of its cell is the same place to stand: the higher one is it; and what is low overhead stops the tall.
  for (let k = 0; k < cells; k++) {
    if (next[k] === -1) continue
    const here: number[] = []
    for (let n = k; n !== -1; n = next[n]!) here.push(n)
    for (const n of here) {
      if (here.some((m) => m !== n && y[m]! > y[n]! + 1e-6 && y[m]! <= y[n]! + HEIGHTS.step + 1e-6)) open[n] = 0
      if (w.land === null) continue
      // Under the hump of a round door it is his tunnel's stair, which is no ground of the net's (ground/tunnelNet.ts).
      if (tunnelAt(w.land.land.below, at(k).x, at(k).z, y[n]!) !== null) { open[n] = 0; continue }
      const roof = roofAt(w.land, at(k), y[n]!)
      for (const f of FITS) if (roof < y[n]! + HEIGHTS.fits[f].tall) open[n]! &= ~BIT[f]
    }
  }
  return { origin: min, cols, rows, y, cell, next, open, ...footings(level, w, cols, rows, cut, at, each), aloft, nodes, world: w, leaps: new Map(), steps: [] }
}

/** How near a solid comes to matter to any of some builds (their bits together): as near as the widest of them is wide. */
const REACH = Array.from({ length: 8 }, (_, bits) => Math.max(0, ...FITS.map((f) => ((bits & BIT[f]) === 0 ? 0 : HEIGHTS.fits[f].radius))))

/** The ground under the net, once for all that is stood on it: a night is asked again and again with a thing more or less on the same ground. */
const under = new WeakMap<Float32Array, { readonly cols: number; readonly rows: number; readonly from: Vec2; readonly of: ReturnType<typeof surfaceOver> }>()
function overLand(land: Ground, from: Vec2, cols: number, rows: number): ReturnType<typeof surfaceOver> {
  const had = under.get(land.top)
  if (had !== undefined && had.cols === cols && had.rows === rows && had.from.x === from.x && had.from.z === from.z) return had.of
  const of = surfaceOver(land, from, cols, rows, S)
  under.set(land.top, { cols, rows, from, of })
  return of
}

/** What each cell's ground is, and which sunk pen it lies in. `cut`: 1 where its middle is in a cut. */
function footings(level: BreachLevel, w: World, cols: number, rows: number, cut: Uint8Array, at: (k: number) => Vec2, each: (b: Bounds, by: number, visit: (k: number) => void) => void): Pick<Net, 'footing' | 'pen' | 'shut' | 'ramp'> {
  const footing = new Uint8Array(cols * rows)
  const ramp = new Uint8Array(cols * rows)
  const pen = new Uint16Array(cols * rows)
  const shut = new Uint8Array(1 + Math.max(0, ...level.animals.map((a) => (a.pen as number) + 1)))
  for (const r of level.rooms ?? []) for (const h of r.pens) if (h.stall === undefined && h.fence === 'whole' && h.hold !== 'out') shut[(h.pen as number) + 1] = 1
  const kind = (f: Footing): number => FOOTING.indexOf(f)
  const m = level.cellWorldMetres
  const paved: ReadonlySet<string> = new Set(['path', 'gate', 'station', 'strongpoint', 'bunker', 'glass'])
  const land: LandLevel | undefined = level.land
  const [paving, gravel, earth, grass, mud, water, thicket] = [kind('paving'), kind('gravel'), kind('earth'), kind('grass'), kind('mud'), kind('water'), kind('thicket')]
  const floors = level.grid.map((kind) => (paved.has(kind) ? paving : grass)), { x: x0, z: z0 } = level.geometry.bounds.min
  for (let j = 0, k = 0; j < rows; j++) {
    const row = Math.floor((z0 + (j + 0.5) * S) / m) * SITE.width
    for (let i = 0; i < cols; i++, k++) footing[k] = floors[row + Math.floor((x0 + (i + 0.5) * S) / m)] ?? grass
  }
  if (land === undefined || w.land === null) return { footing, pen, shut, ramp }
  const g = w.land
  const homes = level.houses?.area ?? []
  const inHomes = (p: Vec2): boolean => homes.some((b) => p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z)
  each(land.bounds, 0, (k) => {
    if (homes.length === 0 || !inHomes(at(k))) footing[k] = cut[k] === 1 ? gravel : grass
  })
  for (const pit of land.pits) if (pit.arch === true) each(pit.box, 0, (k) => { if (cut[k] !== 0) ramp[k] = 1 })
  for (const pit of land.pits) if (pit.pen !== undefined) each(pit.box, 0, (k) => {
    if (cut[k] === 0) return
    footing[k] = mud
    if (pit.y < 0) pen[k] = (pit.pen as number) + 1
  })
  // The ways, the guests' last so a walk's paving is over a track that joins it.
  const order = ['track', 'road', 'steps', 'drive', 'walk', 'stream'] as const
  for (const of of order) for (const way of land.ways) {
    if (way.kind !== of) continue
    for (let i = 0; i + 1 < way.at.length; i++) {
      const [ax, az, ay] = way.at[i]!
      const [bx, bz, by] = way.at[i + 1]!
      const [ux, uz] = [bx - ax, bz - az]
      const l2 = Math.max(1e-9, ux * ux + uz * uz)
      const reach = way.half + (of === 'stream' ? 0.6 : 0)
      each({ min: { x: Math.min(ax, bx), z: Math.min(az, bz) }, max: { x: Math.max(ax, bx), z: Math.max(az, bz) } }, reach, (k) => {
        const p = at(k)
        const t = Math.max(0, Math.min(1, ((p.x - ax) * ux + (p.z - az) * uz) / l2))
        const [ex, ez] = [p.x - ax - ux * t, p.z - az - uz * t]
        if (ex * ex + ez * ez > reach * reach) return
        const low = cut[k] === 1
        if (of === 'stream' ? Math.abs(surfaceAt(g, p.x, p.z) - (ay + (by - ay) * t)) >= 1 : of === 'walk' || of === 'drive' ? low : of !== 'track' && !low) return
        footing[k] = of === 'walk' ? paving : of === 'track' ? earth : of === 'stream' ? water : gravel
      })
    }
  }
  for (const s of land.stands) if (isThick(s)) each({ min: { x: s.at.x - s.radius, z: s.at.z - s.radius }, max: { x: s.at.x + s.radius, z: s.at.z + s.radius } }, 0, (k) => {
    if (distance(at(k), s.at) < s.radius) footing[k] = thicket
  })
  return { footing, pen, shut, ramp }
}

// ---------------------------------------------------------------- reading it

export const nodeCentre = (net: Net, n: number): Spot => {
  const k = net.cell[n]!
  return { x: net.origin.x + ((k % net.cols) + 0.5) * S, z: net.origin.z + (Math.floor(k / net.cols) + 0.5) * S, y: net.y[n]! }
}

/** What the ground is under feet at height `feet` over `p`: planks on a floor or a bridge over it, mud in a culvert. */
export function footingOf(level: BreachLevel, p: Vec2, feet: number): Footing {
  const net = netOf(level)
  const k = cellAt(net, p)
  if (k < 0) return 'grass'
  if (net.next[k] !== -1 && Math.abs(net.y[k]! - feet) > HEIGHTS.step) return feet > net.y[k]! ? 'planks' : 'mud'
  return FOOTING[net.footing[k]!]!
}

/** The pen shut for the night that `p` lies in, by a number of its own; 0: none. No hunter goes into it or out. */
export function shutIn(level: BreachLevel, p: Vec2): number {
  const net = netOf(level), k = cellAt(net, p), pen = k < 0 ? 0 : net.pen[k]!
  return net.shut[pen] === 1 ? pen : 0
}

/** Whether a step there rings (paving, gravel, planks), for its sound and how far it is heard. */
export const rings = (f: Footing): boolean => f === 'paving' || f === 'gravel' || f === 'planks'

function cellAt(net: Net, p: Vec2): number {
  const i = Math.floor((p.x - net.origin.x) / S)
  const j = Math.floor((p.z - net.origin.z) / S)
  return i < 0 || j < 0 || i >= net.cols || j >= net.rows ? -1 : j * net.cols + i
}

/** The node of a cell open to `bit` (0: any, open or not) whose height is nearest `y`, within `step`; -1 for none. */
function nodeIn(net: Net, k: number, y: number, bit: number, step: number = HEIGHTS.step): number {
  let best = -1
  for (let n = k; n !== -1; n = net.next[n]!) {
    const off = Math.abs(net.y[n]! - y)
    if ((bit !== 0 && (net.open[n]! & bit) === 0) || off > step + 1e-6) continue
    if (best === -1 || off < Math.abs(net.y[best]! - y)) best = n
  }
  return best
}

/** The open node nearest a place, on its own floor or within `off` metres of it up or down; -1 for none within `reach` metres. */
export function nodeNear(net: Net, fit: Fit, at: Spot, reach = 2, off = NEAR_FLOOR, ok: (n: number) => boolean = () => true): number {
  const bit = BIT[fit]
  const gi = Math.floor((at.x - net.origin.x) / S)
  const gj = Math.floor((at.z - net.origin.z) / S)
  const span = Math.ceil(reach / S)
  let best = -1
  let bestD = Infinity
  for (let ring = 0; ring <= span && best === -1; ring++) {
    for (let j = gj - ring; j <= gj + ring; j++) for (let i = gi - ring; i <= gi + ring; i++) {
      if (Math.max(Math.abs(i - gi), Math.abs(j - gj)) !== ring || i < 0 || j < 0 || i >= net.cols || j >= net.rows) continue
      const n = nodeIn(net, j * net.cols + i, at.y, bit, off)
      if (n === -1) continue
      const d = distance(nodeCentre(net, n), at)
      if (d < bestD && ok(n)) [best, bestD] = [n, d]
    }
  }
  return best
}

/** Whether nothing solid stands at height `y` along a short line, by `radius`: a rail, a fence; an edge is no such thing. */
function openAlong(net: Net, g: Gait, a: Vec2, b: Vec2, y: number, radius: number): boolean {
  const steps = Math.max(1, Math.ceil(distance(a, b) / (S / 2)))
  const { tall } = HEIGHTS.fits[g.fit]
  const stands = (c: Collider): boolean => !isEdge(c) && !goesPast(c, g.bounds) && inTheWay(c, y, tall)
  for (let i = 1; i <= steps; i++) {
    const p = { x: a.x + ((b.x - a.x) * i) / steps, z: a.z + ((b.z - a.z) * i) / steps }
    if (collidersIn(net.world.set, { min: { x: p.x - radius, z: p.z - radius }, max: { x: p.x + radius, z: p.z + radius } }, stands).some((c) => signedDistance(c.shape, p).distance < radius)) return false
  }
  return true
}
/** Whether a bound, or a drop, from a node to the one beside it goes through no floor between the two, and over nothing that stands on the edge: a bridge's planks, its rail, a fence. */
function leapClear(net: Net, g: Gait, n: number, m: number): boolean {
  const by = net.cell[m]! - net.cell[n]!
  const row = Math.round(by / net.cols)
  const key = (n * 9 + (row + 1) * 3 + by - row * net.cols + 1) * 5 + BIT[g.fit]
  const known = net.leaps.get(key)
  if (known !== undefined) return known
  const [low, high] = [Math.min(net.y[n]!, net.y[m]!), Math.max(net.y[n]!, net.y[m]!)]
  let clear = true
  for (let q = net.cell[net.y[n]! > net.y[m]! ? m : n]!; q !== -1; q = net.next[q]!) if (net.y[q]! > low + HEIGHTS.step && net.y[q]! <= high + HEIGHTS.step && q !== n && q !== m) clear = false
  clear &&= openAlong(net, g, nodeCentre(net, n), nodeCentre(net, m), high, Math.min(HEIGHTS.fits[g.fit].radius, 0.3))
  net.leaps.set(key, clear)
  return clear
}
/**
 * The open node of a body's own cell: the floor it is on; or, of what takes an edge in a bound, the floor it comes to: it is in
 * the air at an edge, or on the half of a cell that is not as high as its middle. -1 where it stands nearer something than it fits.
 */
function ownNode(net: Net, g: Gait, from: Spot): number {
  const k = cellAt(net, from)
  if (k === -1) return -1
  const on = nodeIn(net, k, from.y, BIT[g.fit])
  if (on !== -1 || !g.bounds || nodeIn(net, k, from.y, 0) !== -1) return on
  const comes = nodeIn(net, k, from.y, BIT[g.fit], HEIGHTS.bound.most)
  return comes !== -1 && openAlong(net, g, from, nodeCentre(net, comes), Math.max(from.y, net.y[comes]!), 0.05) ? comes : -1
}
/** The node a body that walks from `from` begins at: its own, or the nearest with nothing between. */
function beginsAt(net: Net, g: Gait, from: Spot): number {
  const own = ownNode(net, g, from)
  if (own !== -1) return own
  const clear = (n: number): boolean => openAlong(net, g, from, nodeCentre(net, n), Math.max(from.y, net.y[n]!), 0.05)
  for (const [off, ok] of [[NEAR_FLOOR, clear], ...(g.bounds ? [[HEIGHTS.bound.most, clear] as const] : []), [NEAR_FLOOR, undefined]] as const) {
    const n = nodeNear(net, g.fit, from, 3, off, ok)
    if (n !== -1) return n
  }
  return -1
}

/** The eight cells round one: the four beside it first, then its corners; and for each corner the two it is crossed between. */
const DI = [1, -1, 0, 0, 1, 1, -1, -1] as const, DJ = [0, 0, 1, -1, 1, -1, 1, -1] as const
const BESIDE = DI.map((di, d) => (d < 4 ? 0 : (di === 1 ? 1 : 2) | (DJ[d] === 1 ? 4 : 8)))

/** How a body goes: its build, whether it takes an edge in a bound, whether a person may drop off one and get up on what is no higher than his waist (HEIGHTS.clamber), whether it keeps to the ways. */
export interface Gait {
  readonly fit: Fit
  readonly bounds: boolean
  readonly drops?: boolean
  readonly ways?: boolean
  /** Its way to a place counts steps too that are walked the other way only, and may break off there (`spread`). */
  readonly breaks?: boolean
}
/** A place asked for by a height a little off its floor's is still that floor. */
const NEAR_FLOOR = 2 * HEIGHTS.step + 0.3

export const HUNTER = (kind: Actor['kind'], ways = false): Gait => ({ fit: fitOf(kind), bounds: true, ...(ways ? { ways } : {}) })
export const PERSON: Gait = { fit: 'person', bounds: false }
export const BY_THE_WAYS: Gait = { ...PERSON, ways: true }
/** A person's till 2026-12-31: by it a zone is laid again that a night was left in then (`Laying.laidBy`). */
export const BY_BROKEN_WAYS: Gait = { ...BY_THE_WAYS, breaks: true }

/** So high a side of a ramp is walked over by its head, metres. */
const RAMP_SIDE = 0.25
/** The node one step on from `n` in cell `m`, or -1: within a step of it; else, a hunter's bound or a person's drop between one ground and the other. */
function stepTo(net: Net, g: Gait, n: number, m: number): number {
  const bit = BIT[g.fit]
  const [a, b] = [net.pen[net.cell[n]!]!, net.pen[m]!]
  const found = nodeIn(net, m, net.y[n]!, bit)
  // A zoo's wall holds what is in it, and what is kept in it keeps others out; a walk goes over it.
  if (a !== b && g.fit !== 'person' && (net.shut[a] === 1 || net.shut[b] === 1) && !(net.aloft.has(n) && net.aloft.has(found))) return -1
  const near = found !== -1 && g.fit === 'person' && g.ways === true && Math.abs(net.y[found]! - net.y[n]!) > HEIGHTS.netStep ? -1 : found
  // Nor over its side by its head, where that is a knee high: the way went out there, and the body did not (2026-12-31: up the ramp, and down again, and up).
  if (near !== -1 && g.bounds && net.ramp[net.cell[n]!] !== net.ramp[m] && Math.abs(net.y[near]! - net.y[n]!) > RAMP_SIDE) return -1
  if (near !== -1 || (!g.bounds && g.drops !== true)) return near
  const cells = net.cols * net.rows
  if ((net.open[m]! & bit) === 0) return -1
  const rise = net.y[m]! - net.y[n]!
  if (!g.bounds) return rise <= HEIGHTS.clamber.metres - 0.05 && leapClear(net, g, n, m) ? m : -1
  if (n >= cells || Math.abs(rise) > HEIGHTS.bound.most) return -1
  // Up out of a pen, or into it from the wall's foot outside: its wall holds.
  if (rise > 0 && a !== 0 && b !== a) return -1
  if (net.ramp[n] !== net.ramp[m]) return -1
  return leapClear(net, g, n, m) ? m : -1
}

/**
 * Where one comes down who walks off an edge: the ground a cell or two past the edge, whose foot stands nearer its wall than a body fits; -1 where the next cell is walked on to, or something
 * stands on the edge.
 */
function fallsTo(net: Net, s: Steps, g: Gait, n: number, d: number): number {
  const k = net.cell[n]!, i = k % net.cols, j = (k - i) / net.cols, di = DI[d]!, dj = DJ[d]!
  for (let t = 1; t <= 3; t++) {
    const x = i + di * t, z = j + dj * t
    if (x < 0 || z < 0 || x >= net.cols || z >= net.rows) return -1
    const m = z * net.cols + x
    for (let q = net.next[m]!; q !== -1; q = net.next[q]!) if (net.y[q]! <= net.y[n]! + HEIGHTS.step && net.y[q]! > net.y[m]! + HEIGHTS.step) return -1
    if (net.y[m]! > net.y[n]! + HEIGHTS.step) return -1
    if ((net.open[m]! & BIT[g.fit]) === 0) continue
    if (t === 1 || net.y[m]! >= net.y[n]! - HEIGHTS.step) return -1
    let clear = s.falls.get(n * 8 + d)
    if (clear === undefined) s.falls.set(n * 8 + d, (clear = openAlong(net, g, nodeCentre(net, n), nodeCentre(net, m), net.y[n]!, Math.min(HEIGHTS.fits[g.fit].radius, 0.3))))
    return clear ? m : -1
  }
  return -1
}

/** Whether a body steps from one node to the cell beside it. */
export const stepsTo = (net: Net, g: Gait, n: number, m: number): boolean => stepTo(net, g, n, m) !== -1

/**
 * `stepTo` from every node to the eight cells round it, each asked once and only when wanted: every flood, search and way over a net asks it of the same nodes again and again. A bit for each
 * of AROUND, in its order.
 */
interface Steps {
  /** Per node, in one word that is read at once: the steps that lead anywhere (a bit for each); KNOWN and CORNERS, whether its straight steps and its corners are asked; ODD, that one of them leads to a floor and not to the next cell's own ground. */
  readonly bits: Uint16Array
  /** Where the odd ones lead, by node * 8 + step. */
  readonly floors: Map<number, number>
  /** Whether nothing stands over the edge one falls off, by node * 8 + step (`fallsTo`). */
  readonly falls: Map<number, boolean>
  /** The net in pieces for that gait, once something is flooded (`piecesOf`). */
  pieces: Pieces | null
}
const KNOWN = 256, CORNERS = 512, ODD = 1024
/** What of a gait `stepTo` reads: the ways are kept to by their price, but for a person's lower lip. */
const gaitKey = (g: Gait): number => BIT[g.fit] | (g.bounds ? 8 : 0) | (g.drops === true ? 16 : 0) | (g.fit === 'person' && g.ways === true ? 32 : 0)
function stepsOf(net: Net, g: Gait): Steps {
  return (net.steps[gaitKey(g)] ??= { bits: new Uint16Array(net.nodes), floors: new Map(), falls: new Map(), pieces: null })
}
/** How much higher or lower the next cell's ground may lie for a step on the level. */
const levelFor = (g: Gait): number => (g.fit === 'person' && g.ways === true ? HEIGHTS.netStep : HEIGHTS.step + 1e-6)

/** The word of `Steps.bits` for `n`, its corners asked where `corners`. */
function goesFrom(net: Net, s: Steps, g: Gait, n: number, corners: boolean): number {
  const want = corners ? KNOWN | CORNERS : KNOWN
  let bits = s.bits[n]!
  if ((bits & want) === want) return bits
  const { cols, rows, open, next, y, pen, ramp } = net
  const k = net.cell[n]!, i = k % cols, j = (k - i) / cols, bit = BIT[g.fit], person = g.fit === 'person', here = y[n]!, level = levelFor(g)
  for (let d = (bits & KNOWN) === 0 ? 0 : 4; d < (corners ? 8 : 4); d++) {
    const di = DI[d]!, dj = DJ[d]!
    if (i + di < 0 || j + dj < 0 || i + di >= cols || j + dj >= rows) continue
    const c = k + di + dj * cols
    // Most cells are their own ground and nothing over it: shut, or level with this one.
    if (next[c] === -1) {
      if ((open[c]! & bit) === 0) continue
      if (Math.abs(y[c]! - here) <= level && (person || pen[c] === pen[k]) && (!g.bounds || ramp[c] === ramp[k])) { bits |= 1 << d; continue }
    }
    const m = stepTo(net, g, n, c)
    if (m === -1) continue
    bits |= 1 << d
    if (m !== c) { bits |= ODD; s.floors.set(n * 8 + d, m) }
  }
  return (s.bits[n] = bits | want)
}
/** The node a step of `goesFrom` leads to, in cell `c`. */
const toOf = (s: Steps, bits: number, n: number, d: number, c: number): number => ((bits & ODD) === 0 ? c : (s.floors.get(n * 8 + d) ?? c))

/**
 * A net in pieces, for what asks where one gets to and from where one gets back: ground that lies on the level is one piece, and gone about in any way; from one piece to another leads
 * a step at an edge, a stair, a bridge's end, a drop. There are a million cells and some ten thousand of those.
 */
interface Pieces {
  /** Per node its piece, -1 where the gait does not fit. */
  readonly of: Int32Array
  readonly count: number
  /** What leads out of a piece (`from`) and what leads into it (`into`), listed by piece: `at[p]` up to `at[p + 1]`. A drop beside a step is not taken going out. */
  readonly out: Links
  readonly into: Links
}
interface Links { readonly at: Int32Array; readonly to: Int32Array }
function linksOf(count: number, from: readonly number[], to: readonly number[]): Links {
  const at = new Int32Array(count + 1), into = new Int32Array(from.length)
  for (const p of from) at[p + 1] = at[p + 1]! + 1
  for (let p = 0; p < count; p++) at[p + 1] = at[p + 1]! + at[p]!
  const next = at.slice()
  for (let k = 0; k < from.length; k++) into[next[from[k]!]!++] = to[k]!
  return { at, to: into }
}
function piecesOf(net: Net, g: Gait): Pieces {
  const s = stepsOf(net, g)
  return (s.pieces ??= inPieces(net, s, g))
}
function inPieces(net: Net, s: Steps, g: Gait): Pieces {
  const { cols, rows, open, next, y, pen, nodes, cell } = net, cells = cols * rows, bit = BIT[g.fit], person = g.fit === 'person', level = levelFor(g)
  const of = new Int32Array(nodes).fill(-1)
  // Row by row: the piece of the cell before it or of the one over it, and pieces that meet are one from there on.
  const one: number[] = []
  const root = (p: number): number => { while (one[p] !== p) p = one[p] = one[one[p]!]!; return p }
  for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < cols; i++, k++) {
    if ((open[k]! & bit) === 0) continue
    let p = -1
    if (next[k] === -1) {
      const here = y[k]!, w = k - 1, n = k - cols
      if (i > 0 && of[w] !== -1 && next[w] === -1 && Math.abs(y[w]! - here) <= level && (person || pen[w] === pen[k])) p = of[w]!
      if (j > 0 && of[n] !== -1 && next[n] === -1 && Math.abs(y[n]! - here) <= level && (person || pen[n] === pen[k])) {
        if (p === -1) p = of[n]!
        else if (p !== of[n]) {
          const [a, b] = [root(p), root(of[n]!)]
          if (a !== b) one[Math.max(a, b)] = Math.min(a, b)
        }
      }
    }
    if (p === -1) { p = one.length; one.push(p) }
    of[k] = p
  }
  for (let n = cells; n < nodes; n++) if ((open[n]! & bit) !== 0) { of[n] = one.length; one.push(one.length) }
  const named = new Int32Array(one.length)
  let count = 0
  for (let p = 0; p < one.length; p++) named[p] = one[p] === p ? count++ : named[root(p)]!
  for (let n = 0; n < nodes; n++) if (of[n] !== -1) of[n] = named[of[n]!]!
  // ---- what leads from one to another
  const [from, to, back, backTo]: [number[], number[], number[], number[]] = [[], [], [], []]
  for (let n = 0; n < nodes; n++) {
    const p = of[n]!
    if (p === -1) continue
    const k = n < cells ? n : cell[n]!, i = k % cols, single = next[k] === -1
    let bits = -1
    for (let d = 0; d < 4; d++) {
      if (d === 0 ? i + 1 === cols : d === 1 ? i === 0 : d === 2 ? k + cols >= cells : k < cols) continue
      const c = d === 0 ? k + 1 : d === 1 ? k - 1 : d === 2 ? k + cols : k - cols
      if (single && of[c] === p && next[c] === -1) continue
      const shut = next[c] === -1 && (open[c]! & bit) === 0
      let steps = false
      if (!shut) {
        if (bits === -1) bits = goesFrom(net, s, g, n, false)
        if (((bits >> d) & 1) === 1) {
          steps = true
          const q = of[toOf(s, bits, n, d, c)]!
          if (q !== p) { from.push(p); to.push(q); back.push(q); backTo.push(p) }
        }
      }
      if (g.drops !== true) continue
      const m = fallsTo(net, s, g, n, d)
      if (m === -1 || of[m] === p) continue
      const q = of[m]!
      if (!steps) { from.push(p); to.push(q) }
      back.push(q)
      backTo.push(p)
    }
  }
  return { of, count, out: linksOf(count, from, to), into: linksOf(count, back, backTo) }
}
/** Every node of the pieces one comes to from some of them by such links, 1 each. `doors`: pieces that lead to others besides. */
function flooded({ of, count }: Pieces, { at, to }: Links, begins: readonly number[], doors: ReadonlyMap<number, readonly number[]>): Uint8Array {
  const met = new Uint8Array(count), queue: number[] = []
  const add = (p: number): void => { if (met[p] === 0) { met[p] = 1; queue.push(p) } }
  begins.forEach(add)
  for (let head = 0; head < queue.length; head++) {
    const p = queue[head]!
    for (let k = at[p]!, end = at[p + 1]!; k < end; k++) add(to[k]!)
    if (doors.size > 0) doors.get(p)?.forEach(add)
  }
  const seen = new Uint8Array(of.length)
  for (let n = 0; n < of.length; n++) if (of[n] !== -1) seen[n] = met[of[n]!]!
  return seen
}

/** Every node a step from `n`, with its cost: ten a cell straight, fourteen across a corner that is open both ways. */
function around(net: Net, g: Gait, n: number, visit: (m: number, cost: number) => void): void {
  const s = stepsOf(net, g), goes = goesFrom(net, s, g, n, true), k = net.cell[n]!, { cols, y } = net, cells = cols * net.rows
  for (let d = 0; d < 8; d++) {
    if (((goes >> d) & 1) === 0 || (d > 3 && (goes & BESIDE[d]!) !== BESIDE[d]!)) continue
    const c = k + DI[d]! + DJ[d]! * cols, m = toOf(s, goes, n, d, c), cost = d > 3 ? 14 : 10
    const rise = Math.abs(y[m]! - y[n]!)
    visit(m, (g.ways === true && m < cells && net.footing[c]! >= ROUGH ? cost * HEIGHTS.rough : cost) + (rise > HEIGHTS.step ? 40 + rise * 20 : 0))
  }
}

/**
 * Whether a body walks straight from one place to another: open nodes under it all the way, each a step from the last. Every
 * cell the line crosses is asked, however little of it: what is straight from here is straight from every place on the line, so
 * nothing that walks by it turns back halfway.
 */
export function walksStraight(net: Net, g: Gait, from: Spot, to: Spot): boolean {
  const [x0, z0, dx, dz] = [(from.x - net.origin.x) / S, (from.z - net.origin.z) / S, (to.x - from.x) / S, (to.z - from.z) / S]
  let [i, j] = [Math.floor(x0), Math.floor(z0)]
  const [il, jl] = [Math.floor(x0 + dx), Math.floor(z0 + dz)]
  if (Math.min(i, j, il, jl) < 0 || Math.max(i, il) >= net.cols || Math.max(j, jl) >= net.rows) return false
  let node = ownNode(net, g, from)
  if (node !== -1 && !isOn(net, node, from)) return false
  const [si, sj] = [dx > 0 ? 1 : -1, dz > 0 ? 1 : -1]
  const s = stepsOf(net, g), [east, south] = [dx > 0 ? 0 : 1, dz > 0 ? 2 : 3]
  // How far along the line, 0 to 1, it next goes into another column, and another row; and what a whole cell is of it.
  let tx = dx === 0 ? Infinity : ((dx > 0 ? i + 1 : i) - x0) / dx
  let tz = dz === 0 ? Infinity : ((dz > 0 ? j + 1 : j) - z0) / dz
  while (node !== -1 && (i !== il || j !== jl)) {
    const d = (tx <= tz && i !== il) || j === jl ? east : south
    if (d < 2) {
      i += si
      tx += Math.abs(1 / dx)
    } else {
      j += sj
      tz += Math.abs(1 / dz)
    }
    const bits = goesFrom(net, s, g, node, false)
    node = ((bits >> d) & 1) === 0 ? -1 : toOf(s, bits, node, d, j * net.cols + i)
  }
  // There, and not on the floor over it or under it.
  return node !== -1 && Math.abs(net.y[node]! - to.y) <= NEAR_FLOOR
}

// ---------------------------------------------------------------- the way between two places

/** The search's own ground, one for every net: stamped, never cleared. */
interface Scratch {
  stamp: Int32Array
  done: Int32Array
  cost: Float64Array
  from: Int32Array
  turn: number
  heap: Float64Array
  what: Int32Array
  size: number
}
let scratch: Scratch | null = null
/** And one for the search that is carried on from tick to tick (`wayInSteps`), beside which others are made. */
let slow: Scratch | null = null
const scratchOf = (was: Scratch | null, n: number): Scratch => {
  const s = was === null || was.stamp.length < n ? { stamp: new Int32Array(n), done: new Int32Array(n), cost: new Float64Array(n), from: new Int32Array(n), turn: 0, heap: new Float64Array(4096), what: new Int32Array(4096), size: 0 } : was
  s.turn++
  return s
}

/** How many nodes an animal's search looks at before it takes the nearest it has found. */
const MOST = 24000

interface Found {
  /** The nodes from start to goal, or to the nearest place to it that can be walked to. */
  readonly nodes: readonly number[]
  readonly there: boolean
  readonly cost: number
}

/** What a step off a place costs over the walk itself, metres of walking: 0 for nothing. */
export type Price = (at: Spot) => number

/** A search as it stands: what it goes by, and the node nearest its goal so far. */
interface Search { readonly net: Net; readonly g: Gait; readonly goal: number; readonly most: number; readonly price: Price | undefined; readonly s: Scratch; readonly turn: number; near: number; nearBy: number; looked: number }

/** The cheapest way over the net from one node to another; where there is none, to the node found nearest it in plan. */
const search = (net: Net, g: Gait, start: number, goal: number, most: number, price?: Price): Found => lookOn({ net, g, goal, most, price, s: (scratch = scratchOf(scratch, net.nodes)), turn: scratch.turn, near: start, nearBy: -1, looked: 0 }, Infinity)!

/** So many nodes more of a search; null: it is not over yet. */
function lookOn(q: Search, more: number): Found | null {
  const { net, g, goal, most, price, s, turn } = q, { stamp, done, cost, from } = s
  const to = nodeCentre(net, goal), of = stepsOf(net, g), { cols, cell, y, footing, origin } = net, cells = cols * net.rows, ways = g.ways === true
  // With a price it hastens a little toward the goal: the cheapest way or one near it, over far fewer places.
  const haste = price === undefined ? 1 : 1.3
  /** How far a cell is from the goal's at the least. */
  const left = (i: number, j: number): number => {
    const dx = Math.abs(origin.x + (i + 0.5) * S - to.x) / S, dz = Math.abs(origin.z + (j + 0.5) * S - to.z) / S
    return haste * (10 * Math.max(dx, dz) + 4 * Math.min(dx, dz))
  }
  let { near, nearBy, looked } = q
  if (nearBy < 0) {
    stamp[near] = turn
    cost[near] = 0
    from[near] = -1
    s.size = 0
    nearBy = left(cell[near]! % cols, Math.floor(cell[near]! / cols))
    pushOn(s, near, nearBy)
  }
  const till = looked + more
  while (s.size > 0) {
    if (looked >= till) {
      Object.assign(q, { near, nearBy, looked })
      return null
    }
    const n = popOff(s)
    if (done[n] === turn) continue
    done[n] = turn
    if (n === goal) {
      near = goal
      break
    }
    if (++looked > most) break
    const k = n < cells ? n : cell[n]!, i = k % cols, j = (k - i) / cols, by = left(i, j)
    if (by < nearBy) [near, nearBy] = [n, by]
    // As `around` goes round it.
    const goes = goesFrom(net, of, g, n, true), here = y[n]!, base = price === undefined ? cost[n]! : cost[n]! + (price(nodeCentre(net, n)) * 10) / S
    for (let d = 0; d < 8; d++) {
      if (((goes >> d) & 1) === 0 || (d > 3 && (goes & BESIDE[d]!) !== BESIDE[d]!)) continue
      const di = DI[d]!, dj = DJ[d]!, c = k + di + dj * cols, m = toOf(of, goes, n, d, c)
      if (done[m] === turn) continue
      const rise = Math.abs(y[m]! - here), step = d > 3 ? 14 : 10
      const next = base + ((ways && m < cells && footing[c]! >= ROUGH ? step * HEIGHTS.rough : step) + (rise > HEIGHTS.step ? 40 + rise * 20 : 0))
      if (stamp[m] === turn && next >= cost[m]!) continue
      stamp[m] = turn
      cost[m] = next
      from[m] = n
      pushOn(s, m, next + left(i + di, j + dj))
    }
  }
  const nodes: number[] = []
  for (let n = near; n !== -1; n = from[n]!) nodes.push(n)
  return { nodes: nodes.reverse(), there: near === goal, cost: cost[near]! }
}

function pushOn(s: Scratch, n: number, key: number): void {
  if (s.size === s.heap.length) {
    const heap = new Float64Array(s.size * 2)
    heap.set(s.heap)
    const what = new Int32Array(s.size * 2)
    what.set(s.what)
    s.heap = heap
    s.what = what
  }
  const { heap, what } = s
  let c = s.size++
  while (c > 0) {
    const p = (c - 1) >> 1
    if (heap[p]! <= key) break
    heap[c] = heap[p]!
    what[c] = what[p]!
    c = p
  }
  heap[c] = key
  what[c] = n
}
function popOff(s: Scratch): number {
  const { heap, what } = s, size = --s.size, top = what[0]!, key = heap[size]!, n = what[size]!
  let c = 0
  while (2 * c + 1 < size) {
    let l = 2 * c + 1
    if (l + 1 < size && heap[l + 1]! < heap[l]!) l++
    if (key <= heap[l]!) break
    heap[c] = heap[l]!
    what[c] = what[l]!
    c = l
  }
  heap[c] = key
  what[c] = n
  return top
}

export interface Way {
  /** Places a body walks straight between, the first where it stands, the last where it was asked to go (or as near as it gets). */
  readonly at: readonly Spot[]
  readonly there: boolean
  readonly metres: number
}

/** Whether a body in a node's cell stands on its floor, and is not still on or beside the end of a bridge it leaps from. */
function isOn(net: Net, n: number, at: Spot): boolean {
  const { land } = net.world
  return Math.abs(net.y[n]! - at.y) <= HEIGHTS.step || land === null || [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]].every(([x, z]) => crossingAt(land, { x: at.x + x!, z: at.z + z! }, at.y) === null)
}

/** Down a way that was found, the farthest node from `k` on that a body at `here` walks straight to. Kept to the ways, a leg is no longer than it takes to stay on them; `ok`: and as the way's price has it. */
function legFrom(net: Net, g: Gait, here: Spot, nodes: readonly number[], k: number, ok: (far: number) => boolean = () => true): number {
  let far = k + 1
  // Brushing against something it stands in no cell of its way, and at an edge it is not on its floor yet: there first.
  // Come to the middle of that cell it goes on whatever the floor there says: a pair of raptors stood four seconds five metres from a player on one, each sent
  // to the place it stood on (exposed, 2026-12-23).
  if (k === 0 && distance(here, nodeCentre(net, nodes[0]!)) > 0.05 && (cellAt(net, here) !== net.cell[nodes[0]!] || !isOn(net, nodes[0]!, here)) && !walksStraight(net, g, here, nodeCentre(net, nodes[1]!))) return 0
  for (let step = 24; step >= 1; step = Math.floor(step / 2)) {
    while (far + step < nodes.length && (g.ways !== true || far + step - k <= 14) && walksStraight(net, g, here, nodeCentre(net, nodes[far + step]!)) && ok(far + step)) far += step
  }
  return far
}

/** What a straight walk costs by a price, a look every cell. */
function dearness(price: Price, a: Spot, b: Spot): number {
  const n = Math.max(1, Math.round(distance(a, b) / S))
  let sum = 0
  for (let k = 1; k <= n; k++) sum += price({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n, y: a.y + ((b.y - a.y) * k) / n })
  return sum
}

/** The way a body walks from one place to another. Null where neither stands on the net. `price`: what each place on it costs over the walk (what lies in a gun's sight): it goes round that where that is cheaper. */
export function wayBetween(level: BreachLevel, g: Gait, from: Spot, to: Spot, most = Infinity, price?: Price): Way | null {
  const net = netOf(level)
  if (g.ways !== true && price === undefined && walksStraight(net, g, from, to)) return { at: [from, to], there: true, metres: distance(from, to) }
  const start = beginsAt(net, g, from)
  const goal = nodeNear(net, g.fit, to, 6)
  return start === -1 || goal === -1 ? null : wayOf(net, g, from, to, search(net, g, start, goal, most, price), price)
}

/** The same, so many places of the net at a time: each call looks at so many more, and gives the way once it has it; undefined: not yet. They share one ground to search on: where another was begun meanwhile, this one begins anew, and finds the same. */
export function wayInSteps(level: BreachLevel, g: Gait, from: Spot, to: Spot, most: number, price: Price): (more: number) => Way | null | undefined {
  const net = netOf(level), start = beginsAt(net, g, from), goal = nodeNear(net, g.fit, to, 6)
  if (start === -1 || goal === -1) return () => null
  const begun = (): Search => { slow = scratchOf(slow, net.nodes); return { net, g, goal, most, price, s: slow, turn: slow.turn, near: start, nearBy: -1, looked: 0 } }
  let q = begun(), way: Way | undefined
  return (more) => {
    if (way !== undefined) return way
    // Carried on over what the other has written there, its steps led round in a ring.
    if (q.s.turn !== q.turn) q = begun()
    const found = lookOn(q, more)
    if (found !== null) way = wayOf(net, g, from, to, found, price)
    return way
  }
}

/** What was found as places a body walks straight between. */
function wayOf(net: Net, g: Gait, from: Spot, to: Spot, found: Found, price?: Price): Way {
  const out: Spot[] = [from]
  // A corner is cut only over ground no dearer than the way round it.
  const paid = [0]
  if (price !== undefined) for (const n of found.nodes) paid.push(paid[paid.length - 1]! + price(nodeCentre(net, n)))
  for (let k = 0; k < found.nodes.length - 1; ) {
    const here = out[out.length - 1]!, at = k
    k = legFrom(net, g, here, found.nodes, k, price === undefined ? undefined : (far) => dearness(price, here, nodeCentre(net, found.nodes[far]!)) <= paid[far + 1]! - paid[at]! + 1e-9)
    out.push(nodeCentre(net, found.nodes[k]!))
  }
  if (found.there) {
    const before = out[out.length - 2]
    if (before !== undefined && walksStraight(net, g, before, to)) out[out.length - 1] = to
    else if (distance(out[out.length - 1]!, to) > 1e-6 && walksStraight(net, g, out[out.length - 1]!, to)) out.push(to)
  }
  return { at: out, there: found.there, metres: out.reduce((t, p, i) => (i === 0 ? 0 : t + distance(out[i - 1]!, p)), 0) }
}

/** The last ways found, by the nodes they lead from and to and nothing else, so what is kept never shows (a night saved and gone on with is the same night). */
const found = new WeakMap<Net, Map<string, Found>>()

/** The way an animal takes from `from` to `to`, found once for the nodes it leads between; null where either stands on none. */
function keptWay(net: Net, g: Gait, from: Spot, to: Spot): Found | null {
  const start = beginsAt(net, g, from)
  const goal = nodeNear(net, g.fit, to, 6)
  if (start === -1 || goal === -1) return null
  let kept = found.get(net)
  if (kept === undefined) found.set(net, (kept = new Map()))
  const key = `${g.fit}${g.bounds ? 'b' : ''}${g.ways === true ? 'w' : ''}:${start}:${goal}`
  let way = kept.get(key)
  if (way === undefined) {
    way = search(net, g, start, goal, MOST)
    if (kept.size > 400) kept.clear()
    kept.set(key, way)
  }
  return way
}

/** Whether an animal at `from` has a way to `to`, or to beside it. */
export function comesTo(level: BreachLevel, g: Gait, from: Spot, to: Spot): boolean {
  const net = netOf(level)
  return walksStraight(net, g, from, to) || keptWay(net, g, from, to)?.there === true
}

/** Where an animal at `from` walks to next on its way to `to`: the place itself where it walks straight to it. */
export function aimFor(level: BreachLevel, g: Gait, from: Spot, to: Spot): Spot {
  const net = netOf(level)
  if (walksStraight(net, g, from, to)) return to
  const way = keptWay(net, g, from, to)
  if (way === null) return to
  return way.nodes.length < 2 ? nodeCentre(net, way.nodes[0]!) : nodeCentre(net, way.nodes[legFrom(net, g, from, way.nodes, 0)]!)
}

/** One tick of an animal's walk of `metres` toward `to`: where it is and which way it goes; null where it stands there already. `facing`: the way it went a tick ago, which it keeps in the air. */
export function stepToward(level: BreachLevel, g: Gait, from: Spot, to: Spot, metres: number, dt: number, facing: number): { readonly at: Vec2; readonly feet: number; readonly aim: Spot } | null {
  if (distance(from, to) <= 1e-6 && Math.abs(from.y - to.y) <= HEIGHTS.step) return null
  const w = worldOf(level)
  // Off an edge it goes on the way it leapt until it lands: thinking again in the air it hung there, half in each of two ways.
  const leaps = g.bounds && Math.abs(floorAt(w, from, from.y) - from.y) > 0.6
  const aim = leaps ? { x: from.x - exact.sin(facing), z: from.z - exact.cos(facing), y: to.y } : aimFor(level, g, from, to)
  const left = distance(from, aim)
  if (left <= 1e-6) return { at: from, feet: landed(w, from, from.y, dt), aim: to }
  const by = Math.min(metres, left) / left
  const delta = { x: (aim.x - from.x) * by, z: (aim.z - from.z) * by }
  const { position } = moveCircle(w.set, from, delta, HEIGHTS.moves, stopsAt(w, from, from.y, HEIGHTS.fits[g.fit].tall, g.bounds, g.fit !== 'person'))
  return { at: position, feet: landed(w, position, from.y, dt), aim }
}

/** How far a body walks from a place to every other within `metres` of its walk; Infinity for the rest. */
export function walksRound(level: BreachLevel, g: Gait, from: Spot, metres: number): (to: Spot) => number {
  const net = netOf(level), start = beginsAt(net, g, from), most = (metres * 10) / S, cost = new Map<number, number>()
  // By rounds of a cell's cost each: what is a step farther waits for its round.
  const rounds: number[][] = [start === -1 ? [] : [start]]
  if (start !== -1) cost.set(start, 0)
  for (let r = 0; r < rounds.length; r++) for (const n of rounds[r] ?? []) {
    const here = cost.get(n)!
    if (Math.floor(here / 10) !== r) continue
    around(net, g, n, (m, c) => {
      const there = here + c
      if (there > most || there >= (cost.get(m) ?? Infinity)) return
      cost.set(m, there)
      const at = Math.floor(there / 10)
      ;(rounds[at] ??= []).push(m)
    })
  }
  return (to) => {
    const k = cellAt(net, to), n = k < 0 ? -1 : nodeIn(net, k, to.y, BIT[g.fit], NEAR_FLOOR), c = n === -1 ? undefined : cost.get(n)
    return c === undefined ? Infinity : (c / 10) * S
  }
}

// ---------------------------------------------------------------- everything within reach

/** Every node a body gets to from a place, 1 each. `doors`: pairs of places one is taken between (the keepers' gates). */
export function reached(level: BreachLevel, g: Gait, from: Spot, doors: readonly (readonly [Spot, Spot])[] = []): Uint8Array {
  const net = netOf(level), start = beginsAt(net, g, from)
  if (start === -1) return new Uint8Array(net.nodes)
  const pieces = piecesOf(net, g), { of } = pieces, through: (readonly [number, number])[] = []
  for (const [a, b] of doors) {
    const [x, y] = [nodeNear(net, g.fit, a, 2), nodeNear(net, g.fit, b, 2)]
    if (x === -1 || y === -1) continue
    through.push([x, y], [y, x])
  }
  return flooded(pieces, pieces.out, [of[start]!], byPiece(pieces, through))
}
/** Doors from node to node as doors from piece to piece. */
function byPiece({ of }: Pieces, doors: Iterable<readonly [number, number]>): ReadonlyMap<number, readonly number[]> {
  const out = new Map<number, number[]>()
  for (const [a, b] of doors) out.set(of[a]!, [...(out.get(of[a]!) ?? []), of[b]!])
  return out
}

/**
 * Every node a body gets to one of `goals` from, 1 each: `reached` the other way round. With it a place one drops into and does not
 * get out of is found (src/core/testing/landReach.ts). `doors`: pairs of nodes one is taken between (the keepers' gates).
 */
export function leadsBack(level: BreachLevel, g: Gait, goals: readonly Spot[], doors: readonly (readonly [Spot, Spot])[] = []): Uint8Array {
  const net = netOf(level), pieces = piecesOf(net, g)
  const through = doors.map(([a, b]) => [nodeNear(net, g.fit, a, 2), nodeNear(net, g.fit, b, 2)] as const).filter(([x, y]) => x !== -1 && y !== -1)
  return flooded(pieces, pieces.into, goals.map((p) => nodeNear(net, g.fit, p, 3)).filter((n) => n !== -1).map((n) => pieces.of[n]!), byPiece(pieces, through.flatMap(([x, y]) => [[x, y], [y, x]] as const)))
}

/** Whether `at` is among what `reached` found: a node of it within `metres` on its own floor. */
export function isReached(level: BreachLevel, seen: Uint8Array, at: Spot, metres = 1): boolean {
  const net = netOf(level)
  const span = Math.ceil(metres / S)
  const gi = Math.floor((at.x - net.origin.x) / S)
  const gj = Math.floor((at.z - net.origin.z) / S)
  for (let j = Math.max(0, gj - span); j <= Math.min(net.rows - 1, gj + span); j++) for (let i = Math.max(0, gi - span); i <= Math.min(net.cols - 1, gi + span); i++) {
    for (let n = j * net.cols + i; n !== -1; n = net.next[n]!) if (seen[n] === 1 && Math.abs(net.y[n]! - at.y) <= 2 * HEIGHTS.step) return true
  }
  return false
}

/** The open place nearest `p` within `metres`, on the floor nearest `p.y`; null when there is none. `among`: only what `reached` found. */
export function openNear(level: BreachLevel, fit: Fit, p: Spot, metres: number, among?: Uint8Array): Spot | null {
  const net = netOf(level)
  const span = Math.ceil(metres / S)
  const gi = Math.floor((p.x - net.origin.x) / S)
  const gj = Math.floor((p.z - net.origin.z) / S)
  let best: Spot | null = null
  let bestD = Infinity
  for (let ring = 0; ring <= span; ring++) {
    if ((ring - 1) * S > bestD) break
    for (let j = gj - ring; j <= gj + ring; j++) for (let i = gi - ring; i <= gi + ring; i++) {
      if (Math.max(Math.abs(i - gi), Math.abs(j - gj)) !== ring || i < 0 || j < 0 || i >= net.cols || j >= net.rows) continue
      for (let n = j * net.cols + i; n !== -1; n = net.next[n]!) {
        if ((net.open[n]! & BIT[fit]) === 0 || (among !== undefined && among[n] !== 1)) continue
        const c = nodeCentre(net, n)
        const d = distance(c, p) + 1.5 * Math.max(0, Math.abs(c.y - p.y) - HEIGHTS.step)
        if (d < bestD && distance(c, p) <= metres) [best, bestD] = [c, d]
      }
    }
  }
  return best
}

// ---------------------------------------------------------------- a field to one place, for whoever asks the way there again and again

/** The walking cost to one place, settled outward only as far as it has been asked. */
interface Field {
  readonly goal: number
  readonly g: Gait
  readonly cost: Float32Array
  readonly settled: Uint8Array
  heap: Float64Array
  what: Int32Array
  size: number
}
const fields = new WeakMap<Net, Field[]>()
const FIELDS_KEPT = 20

function fieldTo(net: Net, g: Gait, goal: number): Field {
  let kept = fields.get(net)
  if (kept === undefined) fields.set(net, (kept = []))
  const at = kept.findIndex((f) => f.goal === goal && f.g.fit === g.fit && f.g.ways === g.ways && f.g.bounds === g.bounds && f.g.breaks === g.breaks)
  if (at >= 0) {
    const [f] = kept.splice(at, 1)
    kept.push(f!)
    return f!
  }
  const old = kept.length >= FIELDS_KEPT ? kept.shift() : undefined
  const f: Field = old === undefined
    ? { goal, g, cost: new Float32Array(net.nodes).fill(Infinity), settled: new Uint8Array(net.nodes), heap: new Float64Array(4096), what: new Int32Array(4096), size: 0 }
    : { ...old, goal, g, size: 0 }
  if (old !== undefined) {
    f.cost.fill(Infinity)
    f.settled.fill(0)
  }
  f.cost[goal] = 0
  pushTo(f, goal, 0)
  kept.push(f)
  return f
}

function pushTo(f: Field, n: number, key: number): void {
  if (f.size === f.heap.length) {
    const heap = new Float64Array(f.size * 2)
    heap.set(f.heap)
    const what = new Int32Array(f.size * 2)
    what.set(f.what)
    f.heap = heap
    f.what = what
  }
  let c = f.size++
  while (c > 0) {
    const p = (c - 1) >> 1
    if (f.heap[p]! <= key) break
    f.heap[c] = f.heap[p]!
    f.what[c] = f.what[p]!
    c = p
  }
  f.heap[c] = key
  f.what[c] = n
}

function popFrom(f: Field): number {
  const top = f.what[0]!
  const key = f.heap[--f.size]!
  const n = f.what[f.size]!
  let c = 0
  while (2 * c + 1 < f.size) {
    let l = 2 * c + 1
    if (l + 1 < f.size && f.heap[l + 1]! < f.heap[l]!) l++
    if (key <= f.heap[l]!) break
    f.heap[c] = f.heap[l]!
    f.what[c] = f.what[l]!
    c = l
  }
  f.heap[c] = key
  f.what[c] = n
  return top
}

/**
 * Settles `n`, and from it what is walked to it from. A few steps go one way only, as round the corner of a bridge's end: with those counted, places had a way that broke off on it, and the
 * large one stood in the open for as long as he sat in his hut (island 108's last road, 2026-12-30); and a person's broke off on 15 grounds of 87, with everything that is laid along it (journey/finds.ts, tide.ts).
 */
function spread(net: Net, f: Field, n: number): void {
  f.settled[n] = 1
  around(net, f.g, n, (m, c) => {
    const cost = f.cost[n]! + c
    if (cost >= f.cost[m]! || (f.g.breaks !== true && !goesTo(net, f.g, m, n))) return
    f.cost[m] = cost
    pushTo(f, m, cost)
  })
}
/** Whether `to` is one step on from `n`, corners asked as `around` asks them. */
function goesTo(net: Net, g: Gait, n: number, to: number): boolean {
  let goes = false
  around(net, g, n, (m) => { if (m === to) goes = true })
  return goes
}

function settle(net: Net, f: Field, node: number): boolean {
  while (f.settled[node] === 0) {
    if (f.size === 0) return false
    const n = popFrom(f)
    if (f.settled[n] === 0) spread(net, f, n)
  }
  return true
}

/** The metres a person walks from one place to another by the ways, Infinity where there is none; and the next place on it to walk straight to. */
export function onwardTo(level: BreachLevel, from: Spot, to: Spot, ahead = 16, g: Gait = BY_THE_WAYS): { readonly metres: number; readonly aim: Spot } | null {
  const net = netOf(level)
  const start = beginsAt(net, g, from)
  const goal = nodeNear(net, g.fit, to, 6)
  if (start === -1 || goal === -1) return null
  const f = fieldTo(net, g, goal)
  if (!settle(net, f, start)) return null
  let n = start
  let far = -1
  for (let k = 0; k < ahead && n !== goal; k++) {
    let best = n
    around(net, g, n, (m) => {
      if (f.settled[m] === 1 && f.cost[m]! < f.cost[best]!) best = m
    })
    if (best === n) break
    n = best
    // The farthest it walks straight to, whatever lies off its line before that: stopped at the first that was not, it turned back and forth across one spot.
    if (far === -1 || walksStraight(net, g, from, nodeCentre(net, n))) far = n
  }
  const aim = far === -1 ? to : far === goal && walksStraight(net, g, from, to) ? to : nodeCentre(net, far)
  return { metres: (f.cost[start]! / 10) * S, aim }
}

/** `units` more of the work of the ways to `to` (a person's by the ways, unless another gait is given), settled outward from it, so that nothing waits when `wayDown` is asked. */
export function warmWay(level: BreachLevel, to: Spot, units: number, g: Gait = BY_THE_WAYS): void {
  const net = netOf(level), goal = nodeNear(net, g.fit, to, 6)
  if (goal === -1) return
  const f = fieldTo(net, g, goal)
  let left = units
  // To a node nothing reaches: outward until the work is spent.
  while (left > 0 && f.size > 0) {
    const n = popFrom(f)
    left--
    if (f.settled[n] === 0) spread(net, f, n)
  }
}

/** The way a person walks from `from` to `to` by the ways, or a body of another gait goes, a place every `every` metres or so with the metres walked to it, the last beside `to`; null while it is not worked out that far (`warmWay`), or there is none. */
export function wayDown(level: BreachLevel, from: Spot, to: Spot, every = 4, g: Gait = BY_THE_WAYS): readonly { readonly at: Spot; readonly metres: number }[] | null {
  const net = netOf(level)
  const start = beginsAt(net, g, from), goal = nodeNear(net, g.fit, to, 6)
  if (start === -1 || goal === -1) return null
  const f = fieldTo(net, g, goal)
  if (f.settled[start] === 0) return null
  const out: { at: Spot; metres: number }[] = [{ at: from, metres: 0 }]
  let n = start, walked = 0, told = 0
  while (n !== goal) {
    let best = n
    around(net, g, n, (m) => {
      if (f.settled[m] === 1 && f.cost[m]! < f.cost[best]!) best = m
    })
    if (best === n) break
    walked += distance(nodeCentre(net, n), nodeCentre(net, best))
    n = best
    if (walked - told >= every || n === goal) {
      told = walked
      out.push({ at: nodeCentre(net, n), metres: walked })
    }
  }
  return out
}

/** Whether a body of that gait has a way from `from` to `to`, as far as it is worked out (`warmWay`). */
export function hasWay(level: BreachLevel, from: Spot, to: Spot, g: Gait): boolean {
  const net = netOf(level), start = beginsAt(net, g, from), goal = nodeNear(net, g.fit, to, 6)
  return start !== -1 && goal !== -1 && fieldTo(net, g, goal).settled[start] === 1
}

/** Feet put down on the net's floor nearest a height. */
export const onFloor = (level: BreachLevel, p: Vec2, near: number): Spot => ({ x: p.x, z: p.z, y: floorAt(worldOf(level), p, near) })
