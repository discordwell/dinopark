/**
 * Round eleven, the built world (src/contract/levels.ts): what the houses are made of as the rules meet it. A plan's parts
 * become colliders with an underside and a top (`Collider.band`) and surfaces to stand on; a sight, a shot and a step are
 * asked of them by height; and the animals walk a grid with a node for every surface a body fits on. Pure, and the indexes
 * are memoised per level as geometry.ts's are.
 */
import type { House, Opening, Part, Plan } from '../contract/levels.ts'
import type { BreachLevel } from '../contract/level.ts'
import { LEVELS } from '../core/data/levels/tuning.ts'
import { PROPS } from '../core/data/levels/props.ts'
import { PLANS } from '../core/data/levels/plans.ts'
import { collidersIn, createColliderSet, type ColliderSet } from '../core/geom/colliders.ts'
import { CellHeap } from '../core/geom/heap.ts'
import { moveCircle } from '../core/geom/move.ts'
import { raySpan, signedDistance, type Collider, type Shape } from '../core/geom/shapes.ts'
import { add, distance, scale, sub, type Bounds, type Vec2 } from '../core/geom/vec2.ts'
import * as exact from '../core/geom/exactMath.ts'

// ---------------------------------------------------------------- frames

/** A point of a house's plan in the world: quarter turns clockwise seen from above (x east, z south). */
export function placed(h: Pick<House, 'at' | 'turn'>, p: Vec2): Vec2 {
  const [x, z] = h.turn === 0 ? [p.x, p.z] : h.turn === 1 ? [-p.z, p.x] : h.turn === 2 ? [-p.x, -p.z] : [p.z, -p.x]
  return { x: h.at.x + x, z: h.at.z + z }
}
/** The entity facing (radians about +Y) that lays a plan's frame as `placed` does. */
export const turnOf = (h: Pick<House, 'turn'>): number => (h.turn === 0 ? 0 : (-h.turn * Math.PI) / 2)

const boundsOf = (a: Vec2, b: Vec2): Bounds => ({ min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) } })
const within = (p: Vec2, b: Bounds): boolean => p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z

export function planOf(h: Pick<House, 'plan'>): Plan {
  const plan = PLANS[h.plan]
  if (plan === undefined) throw new Error(`built: no plan named ${h.plan}`)
  return plan
}

// ---------------------------------------------------------------- solids

/** The metres of a stair's run one block of it covers. */
const TREAD = 0.4

interface Solid {
  readonly shape: Shape
  readonly from: number
  readonly to: number
  readonly move: boolean
  readonly sight: boolean
}

/** The solid pieces of a wall round its openings, as stretches of its length each with a height band; a filled opening's own piece with them. */
export function wallPieces(length: number, from: number, to: number, open: readonly Opening[] = []): { readonly a: number; readonly b: number; readonly from: number; readonly to: number; readonly fill: 'wall' | Opening['fill'] }[] {
  const out: { a: number; b: number; from: number; to: number; fill: 'wall' | Opening['fill'] }[] = []
  let at = 0
  for (const o of [...open].sort((p, q) => p.at - q.at)) {
    const a = Math.max(0, o.at - o.width / 2)
    const b = Math.min(length, o.at + o.width / 2)
    if (a > at) out.push({ a: at, b: a, from, to, fill: 'wall' })
    if (o.from > 0) out.push({ a, b, from, to: from + o.from, fill: 'wall' })
    if (from + o.to < to) out.push({ a, b, from: from + o.to, to, fill: 'wall' })
    if (o.fill !== 'open') out.push({ a, b, from: from + o.from, to: Math.min(to, from + o.to), fill: o.fill })
    at = Math.max(at, b)
  }
  if (at < length) out.push({ a: at, b: length, from, to, fill: 'wall' })
  return out
}

const box = (min: Vec2, max: Vec2): Shape => ({ kind: 'box', min, max })

function solidsOf(part: Part): Solid[] {
  switch (part.k) {
    case 'wall': {
      const len = distance(part.a, part.b)
      if (len === 0) return []
      const u = scale(sub(part.b, part.a), 1 / len)
      const along = Math.abs(u.x) > 1 - 1e-9 || Math.abs(u.z) > 1 - 1e-9
      const h = part.thick / 2
      return wallPieces(len, part.from, part.to, part.open).flatMap((p): Solid[] => {
        // A broken pane is a hole; a glass one, bars and a shut door stop you, and only the shut door is not seen through.
        if (p.fill === 'broken') return []
        const a = add(part.a, scale(u, p.a))
        const b = add(part.a, scale(u, p.b))
        // Along an axis a piece is a box, square at its ends, so a doorway is as wide as it is drawn.
        const shape: Shape = along ? box({ x: Math.min(a.x, b.x) - (u.x === 0 ? h : 0), z: Math.min(a.z, b.z) - (u.z === 0 ? h : 0) }, { x: Math.max(a.x, b.x) + (u.x === 0 ? h : 0), z: Math.max(a.z, b.z) + (u.z === 0 ? h : 0) }) : { kind: 'wall', a, b, thickness: part.thick }
        return [{ shape, from: p.from, to: p.to, move: true, sight: p.fill === 'wall' || p.fill === 'shut' }]
      })
    }
    case 'slab':
      // A floor at the ground is drawn only.
      return part.top - part.thick <= 0 && part.top < LEVELS.stepMetres && !part.walk ? [] : [{ shape: box(part.min, part.max), from: part.top - part.thick, to: part.top, move: true, sight: true }]
    case 'box':
      return [{ shape: box(part.min, part.max), from: part.from, to: part.to, move: part.move !== false, sight: part.sight !== false }]
    case 'post':
      return [{ shape: { kind: 'circle', center: part.at, radius: part.r }, from: part.from, to: part.to, move: true, sight: true }]
    case 'rail':
      return [{ shape: { kind: 'wall', a: part.a, b: part.b, thickness: 0.12 }, from: part.base, to: part.base + 1.1, move: true, sight: false }]
    case 'gable':
      return [{ shape: box(part.min, part.max), from: part.eaves, to: part.top, move: true, sight: part.skin !== 'glasshouse' }]
    case 'stair': {
      const alongX = part.up === 'e' || part.up === 'w'
      const [lo, hi] = alongX ? [part.min.x, part.max.x] : [part.min.z, part.max.z]
      const n = Math.max(1, Math.ceil((hi - lo) / TREAD))
      const out: Solid[] = []
      const rises = part.up === 'e' || part.up === 's'
      for (let i = 0; i < n; i++) {
        const a = lo + ((hi - lo) * i) / n
        const b = lo + ((hi - lo) * (i + 1)) / n
        const share = rises ? (i + 1) / n : (n - i) / n
        const top = part.from + (part.to - part.from) * share
        const [min, max] = alongX ? [{ x: a, z: part.min.z }, { x: b, z: part.max.z }] : [{ x: part.min.x, z: a }, { x: part.max.x, z: b }]
        out.push({ shape: box(min, max), from: part.from, to: top - 0.02, move: true, sight: true })
        // Its two side rails, seen through, over the tread.
        const rails: [Vec2, Vec2][] = alongX ? [[{ x: a, z: part.min.z }, { x: b, z: part.min.z }], [{ x: a, z: part.max.z }, { x: b, z: part.max.z }]] : [[{ x: part.min.x, z: a }, { x: part.min.x, z: b }], [{ x: part.max.x, z: a }, { x: part.max.x, z: b }]]
        // Low on the first tread, so one steps on from the side of the foot too.
        if (top - part.from > LEVELS.stepMetres) for (const [ra, rb] of rails) out.push({ shape: { kind: 'wall', a: ra, b: rb, thickness: 0.1 }, from: part.from, to: top + 1, move: true, sight: false })
      }
      return out
    }
    case 'prop': {
      const c = exact.cos(part.turn)
      const s = exact.sin(part.turn)
      const base = part.base ?? 0
      const at = (x: number, z: number): Vec2 => ({ x: part.at.x + x * c + z * s, z: part.at.z - x * s + z * c })
      return PROPS[part.what].map((p): Solid => ({
        shape: 'disc' in p ? { kind: 'circle', center: at(p.disc[0], p.disc[1]), radius: p.disc[2] } : { kind: 'wall', a: at(p.bar[0], p.bar[1]), b: at(p.bar[2], p.bar[3]), thickness: p.bar[4] },
        from: base + p.from, to: base + p.to, move: true, sight: p.sight,
      }))
    }
    case 'dress':
      return []
  }
}

/** A shape of a house's plan in the world. */
function placedShape(h: House, s: Shape): Shape {
  switch (s.kind) {
    case 'circle': return { ...s, center: placed(h, s.center) }
    case 'wall': return { ...s, a: placed(h, s.a), b: placed(h, s.b) }
    case 'box': return { kind: 'box', ...boundsOf(placed(h, s.min), placed(h, s.max)) }
  }
}

/** The colliders of the houses, each with its underside and top: ids `built:<house>:<part's kind>:<n>`. */
export function builtColliders(houses: readonly House[]): Collider[] {
  return houses.flatMap((h) => planOf(h).parts.flatMap((part, i) => solidsOf(part).map((s, j): Collider => ({
    id: `built:${h.key}:${part.k === 'prop' ? part.what : part.k}:${i}.${j}`,
    shape: placedShape(h, s.shape),
    blocksMove: s.move,
    blocksSight: s.sight,
    band: { from: s.from, to: s.to },
  }))))
}

// ---------------------------------------------------------------- surfaces

/** What is stood on over the ground: flat at `y0`, or rising from `y0` at its low x or z to `y1` at its high. */
export interface Surface {
  readonly box: Bounds
  readonly axis: 'x' | 'z' | null
  readonly y0: number
  readonly y1: number
}

function surfacesOf(houses: readonly House[]): Surface[] {
  return houses.flatMap((h) => planOf(h).parts.flatMap((part): Surface[] => {
    if (part.k === 'slab' && part.walk) return [{ box: boundsOf(placed(h, part.min), placed(h, part.max)), axis: null, y0: part.top, y1: part.top }]
    if (part.k !== 'stair') return []
    const b = boundsOf(placed(h, part.min), placed(h, part.max))
    // Where its head is, in the world.
    const mid = { x: (part.min.x + part.max.x) / 2, z: (part.min.z + part.max.z) / 2 }
    const step = part.up === 'n' ? { x: 0, z: -1 } : part.up === 's' ? { x: 0, z: 1 } : part.up === 'e' ? { x: 1, z: 0 } : { x: -1, z: 0 }
    const up = sub(placed(h, add(mid, step)), placed(h, mid))
    const axis = Math.abs(up.x) > 0.5 ? 'x' : 'z'
    const high = (axis === 'x' ? up.x : up.z) > 0
    return [{ box: b, axis, y0: high ? part.from : part.to, y1: high ? part.to : part.from }]
  }))
}

const heightOn = (s: Surface, p: Vec2): number => {
  if (s.axis === null) return s.y0
  const [lo, hi, at] = s.axis === 'x' ? [s.box.min.x, s.box.max.x, p.x] : [s.box.min.z, s.box.max.z, p.z]
  return s.y0 + (s.y1 - s.y0) * Math.min(1, Math.max(0, (at - lo) / (hi - lo)))
}

// ---------------------------------------------------------------- the world of a level

export interface BuiltWorld {
  /** Every collider of the level, the houses' with their bands. */
  readonly set: ColliderSet
  readonly surfaces: readonly Surface[]
}

const worldMemo = new WeakMap<BreachLevel, BuiltWorld>()

/** The built world of a level that has one. */
export function worldOf(level: BreachLevel): BuiltWorld {
  let w = worldMemo.get(level)
  if (w === undefined) {
    w = { set: createColliderSet(level.geometry.colliders), surfaces: surfacesOf(level.levels?.houses ?? []) }
    worldMemo.set(level, w)
  }
  return w
}

/** The highest thing to stand on at `p` that is no more than a step over `feet`: the ground when nothing is. */
export function floorUnder(w: BuiltWorld, p: Vec2, feet: number): number {
  let best = 0
  for (const s of w.surfaces) {
    if (!within(p, s.box)) continue
    const y = heightOn(s, p)
    if (y > best && y <= feet + LEVELS.stepMetres + 1e-9) best = y
  }
  return best
}

/** Whether a collider stands in the way of a body `tall` metres high with its feet at `feet`: over its step and under its head. */
export const inTheWay = (c: Collider, feet: number, tall: number): boolean =>
  c.blocksMove && (c.band === undefined || (c.band.to > feet + LEVELS.stepMetres && c.band.from < feet + tall))

/** Whether a body fits standing at `at`. */
export function fitsAt(w: BuiltWorld, at: Vec2, feet: number, radius: number, tall: number): boolean {
  return collidersIn(w.set, { min: { x: at.x - radius, z: at.z - radius }, max: { x: at.x + radius, z: at.z + radius } }, (c) => inTheWay(c, feet, tall))
    .every((c) => signedDistance(c.shape, at).distance >= radius - 1e-3)
}

/** One step of a body: along what it meets, up and down stairs and kerbs, and off an edge at the falling pace. */
export function moveBody(w: BuiltWorld, at: Vec2, feet: number, delta: Vec2, radius: number, tall: number, dt: number): { readonly at: Vec2; readonly feet: number; readonly touched: boolean } {
  const { position, touched } = moveCircle(w.set, at, delta, radius, (c) => inTheWay(c, feet, tall))
  return { at: position, feet: settled(w, position, feet, dt), touched }
}

/** Where feet at `feet` over `at` are a tick later: on the floor within a step of them, else falling to the one below. */
export function settled(w: BuiltWorld, at: Vec2, feet: number, dt: number): number {
  const floor = floorUnder(w, at, feet)
  return floor < feet - LEVELS.stepMetres ? Math.max(floor, feet - LEVELS.fallMetresPerSecond * dt) : floor
}

/** Whether nothing that blocks sight stands on the straight line between two points, by height. */
export function clearSight(w: BuiltWorld, a: { readonly x: number; readonly y: number; readonly z: number }, b: { readonly x: number; readonly y: number; readonly z: number }): boolean {
  const d = { x: b.x - a.x, z: b.z - a.z }
  const rise = b.y - a.y
  return collidersIn(w.set, boundsOf(a, b), (c) => c.blocksSight).every((c) => {
    const span = raySpan(c.shape, a, d)
    if (span === null) return true
    if (c.band === undefined) return false
    const [y0, y1] = [a.y + rise * span[0], a.y + rise * span[1]]
    return Math.max(y0, y1) <= c.band.from || Math.min(y0, y1) >= c.band.to
  })
}

/** How far along the ground a straight line from `eye` along `dir`, rising `slope` a metre, goes before what `stops` it or the ground does; `range` at most. */
export function lineReach(w: BuiltWorld, eye: { readonly x: number; readonly y: number; readonly z: number }, dir: Vec2, slope: number, range: number, stops: (c: Collider) => boolean = (c) => c.blocksSight): number {
  const d = scale(dir, range)
  const end = { x: eye.x + d.x, z: eye.z + d.z }
  let best = slope < 0 ? Math.min(range, eye.y / -slope) : range
  for (const c of collidersIn(w.set, boundsOf(eye, end), stops)) {
    const span = raySpan(c.shape, eye, d)
    if (span === null) continue
    let [t0, t1] = [span[0] * range, span[1] * range]
    if (c.band !== undefined) {
      const { from, to } = c.band
      if (Math.abs(slope) < 1e-9) {
        if (eye.y <= from || eye.y >= to) continue
      } else {
        const [ya, yb] = [(from - eye.y) / slope, (to - eye.y) / slope]
        t0 = Math.max(t0, Math.min(ya, yb))
        t1 = Math.min(t1, Math.max(ya, yb))
        if (t0 > t1) continue
      }
    }
    if (t0 < best) best = t0
  }
  return best
}

// ---------------------------------------------------------------- the animals' grid

/** A body's build for the grid: `LEVELS.fits`. */
export type Fit = keyof typeof LEVELS.fits

/**
 * The walking grid: cells of LEVELS.navMetres over the world's area, each with a node for the ground and one for every
 * surface over it, open where a body of the fit stands clear.
 */
export interface BuiltNav {
  readonly origin: Vec2
  readonly cols: number
  readonly rows: number
  /** Per node: its height, its cell, the next node of the same cell (-1: none), whether a body fits. The first cols x rows are the ground's. */
  readonly y: Float64Array
  readonly cell: Int32Array
  readonly next: Int32Array
  readonly open: Uint8Array
}

const navMemo = new WeakMap<BreachLevel, Map<Fit, BuiltNav>>()

export function builtNav(level: BreachLevel, fit: Fit): BuiltNav {
  let byFit = navMemo.get(level)
  if (byFit === undefined) navMemo.set(level, (byFit = new Map()))
  let nav = byFit.get(fit)
  if (nav === undefined) byFit.set(fit, (nav = buildNav(level, fit)))
  return nav
}

function buildNav(level: BreachLevel, fit: Fit): BuiltNav {
  const w = worldOf(level)
  const s = LEVELS.navMetres
  const { radius, tall } = LEVELS.fits[fit]
  const area = level.levels!.area
  const min = { x: Math.min(...area.map((b) => b.min.x)), z: Math.min(...area.map((b) => b.min.z)) }
  const max = { x: Math.max(...area.map((b) => b.max.x)), z: Math.max(...area.map((b) => b.max.z)) }
  const cols = Math.ceil((max.x - min.x) / s)
  const rows = Math.ceil((max.z - min.z) / s)
  const cells = cols * rows
  const y: number[] = new Array<number>(cells).fill(0)
  const cell: number[] = Array.from({ length: cells }, (_, k) => k)
  const next: number[] = new Array<number>(cells).fill(-1)
  const centre = (k: number): Vec2 => ({ x: min.x + ((k % cols) + 0.5) * s, z: min.z + (Math.floor(k / cols) + 0.5) * s })
  const each = (b: Bounds, visit: (k: number) => void): void => {
    const i0 = Math.max(0, Math.floor((b.min.x - min.x) / s))
    const i1 = Math.min(cols - 1, Math.floor((b.max.x - min.x) / s))
    const j0 = Math.max(0, Math.floor((b.min.z - min.z) / s))
    const j1 = Math.min(rows - 1, Math.floor((b.max.z - min.z) / s))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) visit(j * cols + i)
  }
  for (const surface of w.surfaces) each(surface.box, (k) => {
    const c = centre(k)
    if (!within(c, surface.box)) return
    y.push(heightOn(surface, c))
    cell.push(k)
    next.push(next[k]!)
    next[k] = y.length - 1
  })
  const open = new Uint8Array(y.length).fill(1)
  // A step under another node of its cell is the same place to stand: the higher one is it.
  for (let k = 0; k < cells; k++) {
    if (next[k] === -1) continue
    const here: number[] = []
    for (let n = k; n !== -1; n = next[n]!) here.push(n)
    for (const n of here) if (here.some((m) => m !== n && y[m]! > y[n]! + 1e-9 && y[m]! <= y[n]! + LEVELS.stepMetres + 1e-9)) open[n] = 0
  }
  for (const c of w.set.colliders) {
    if (!c.blocksMove) continue
    const b = shapeSpan(c.shape, radius)
    each(b, (k) => {
      if (signedDistance(c.shape, centre(k)).distance >= radius) return
      for (let n = k; n !== -1; n = next[n]!) if (inTheWay(c, y[n]!, tall)) open[n] = 0
    })
  }
  return { origin: min, cols, rows, y: Float64Array.from(y), cell: Int32Array.from(cell), next: Int32Array.from(next), open }
}

function shapeSpan(s: Shape, by: number): Bounds {
  if (s.kind === 'box') return { min: { x: s.min.x - by, z: s.min.z - by }, max: { x: s.max.x + by, z: s.max.z + by } }
  if (s.kind === 'circle') return { min: { x: s.center.x - s.radius - by, z: s.center.z - s.radius - by }, max: { x: s.center.x + s.radius + by, z: s.center.z + s.radius + by } }
  const r = s.thickness / 2 + by
  const b = boundsOf(s.a, s.b)
  return { min: { x: b.min.x - r, z: b.min.z - r }, max: { x: b.max.x + r, z: b.max.z + r } }
}

const centreOf = (nav: BuiltNav, n: number): Vec2 => {
  const k = nav.cell[n]!
  return { x: nav.origin.x + ((k % nav.cols) + 0.5) * LEVELS.navMetres, z: nav.origin.z + (Math.floor(k / nav.cols) + 0.5) * LEVELS.navMetres }
}

/** The node of the cell at column i, row j within a step of height `y`, open; -1 for none. */
function nodeIn(nav: BuiltNav, i: number, j: number, y: number, step: number = LEVELS.stepMetres): number {
  if (i < 0 || j < 0 || i >= nav.cols || j >= nav.rows) return -1
  let best = -1
  for (let n = j * nav.cols + i; n !== -1; n = nav.next[n]!) {
    if (nav.open[n] === 0 || Math.abs(nav.y[n]! - y) > step + 1e-9) continue
    if (best === -1 || Math.abs(nav.y[n]! - y) < Math.abs(nav.y[best]! - y)) best = n
  }
  return best
}

/** The open node nearest a place, on its own floor: within `reach` metres and a step or two of its height; -1 for none. */
export function nodeNear(nav: BuiltNav, at: Vec2, feet: number, reach = 2): number {
  const s = LEVELS.navMetres
  const gi = Math.floor((at.x - nav.origin.x) / s)
  const gj = Math.floor((at.z - nav.origin.z) / s)
  const span = Math.ceil(reach / s)
  let best = -1
  let bestD = Infinity
  for (let ring = 0; ring <= span && best === -1; ring++) {
    for (let j = gj - ring; j <= gj + ring; j++) for (let i = gi - ring; i <= gi + ring; i++) {
      if (Math.max(Math.abs(i - gi), Math.abs(j - gj)) !== ring) continue
      const n = nodeIn(nav, i, j, feet, 2 * LEVELS.stepMetres)
      if (n === -1) continue
      const d = distance(centreOf(nav, n), at)
      if (d < bestD) [best, bestD] = [n, d]
    }
  }
  return best
}

const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const

/** Every node a step from `n`, with its cost: ten a cell straight, fourteen across a corner that is open both ways. */
function stepsFrom(nav: BuiltNav, n: number, visit: (m: number, cost: number) => void): void {
  const k = nav.cell[n]!
  const i = k % nav.cols
  const j = Math.floor(k / nav.cols)
  const y = nav.y[n]!
  for (const [di, dj] of AROUND) {
    const m = nodeIn(nav, i + di, j + dj, y)
    if (m === -1) continue
    if (di !== 0 && dj !== 0) {
      if (nodeIn(nav, i + di, j, y) === -1 || nodeIn(nav, i, j + dj, y) === -1) continue
      visit(m, 14)
    } else visit(m, 10)
  }
}

/** A field of walking cost to one node, settled outward only as far as it has been asked. */
interface Field {
  readonly goal: number
  readonly cost: Int32Array
  readonly settled: Uint8Array
  readonly heap: CellHeap
}

/** The fields kept for a grid, newest last. */
const FIELDS_KEPT = 10
const fieldMemo = new WeakMap<BuiltNav, Field[]>()

function fieldTo(nav: BuiltNav, goal: number): Field {
  let kept = fieldMemo.get(nav)
  if (kept === undefined) fieldMemo.set(nav, (kept = []))
  const at = kept.findIndex((f) => f.goal === goal)
  if (at >= 0) {
    const [f] = kept.splice(at, 1)
    kept.push(f!)
    return f!
  }
  if (kept.length >= FIELDS_KEPT) kept.shift()
  const n = nav.y.length
  const f: Field = { goal, cost: new Int32Array(n).fill(0x7fffffff), settled: new Uint8Array(n), heap: new CellHeap(n, 1024) }
  f.cost[goal] = 0
  f.heap.push(goal, 0)
  kept.push(f)
  return f
}

/** Settles the field outward until `node` is settled (its cost is then final), or nothing is left to walk to. */
function settle(nav: BuiltNav, f: Field, node: number): boolean {
  while (f.settled[node] === 0) {
    const n = f.heap.pop()
    if (n === -1) return false
    f.settled[n] = 1
    stepsFrom(nav, n, (m, c) => {
      const cost = f.cost[n]! + c
      if (cost < f.cost[m]!) {
        f.cost[m] = cost
        f.heap.push(m, cost)
      }
    })
  }
  return true
}

/** Whether a body walks straight from one place to another: open nodes under it all the way, each a step from the last. */
export function walksStraight(nav: BuiltNav, from: Vec2, feet: number, to: Vec2): boolean {
  const s = LEVELS.navMetres
  const gap = distance(from, to)
  const n = Math.max(1, Math.ceil(gap / (s / 2)))
  let y = feet
  for (let k = 0; k <= n; k++) {
    const p = add(from, scale(sub(to, from), k / n))
    const node = nodeIn(nav, Math.floor((p.x - nav.origin.x) / s), Math.floor((p.z - nav.origin.z) / s), y)
    if (node === -1) return false
    y = nav.y[node]!
  }
  return true
}

/** The metres a body walks from one place to another, Infinity where it cannot; the way itself as places a body walks straight between. */
export function wayBetween(nav: BuiltNav, from: { readonly at: Vec2; readonly feet: number }, to: { readonly at: Vec2; readonly feet: number }): { readonly metres: number; readonly way: readonly { readonly at: Vec2; readonly feet: number }[] } {
  const goal = nodeNear(nav, to.at, to.feet)
  const start = nodeNear(nav, from.at, from.feet)
  const none = { metres: Infinity, way: [] }
  if (goal === -1 || start === -1) return none
  const f = fieldTo(nav, goal)
  if (!settle(nav, f, start)) return none
  const way: { at: Vec2; feet: number }[] = [from]
  let here = start
  let at = from.at
  let feet = nav.y[start]!
  while (here !== goal) {
    // As far down the field as one walks straight to.
    let far = here
    let n = here
    for (let k = 0; k < 400 && n !== goal; k++) {
      n = downhill(nav, f, n)
      if (!walksStraight(nav, at, feet, centreOf(nav, n))) break
      far = n
    }
    if (far === here) far = downhill(nav, f, here)
    here = far
    at = centreOf(nav, here)
    feet = nav.y[here]!
    way.push({ at, feet })
  }
  // The last leg is to the place asked for, not to its cell's middle.
  const last = way[way.length - 1]!
  if (way.length > 1 && walksStraight(nav, way[way.length - 2]!.at, way[way.length - 2]!.feet, to.at)) way[way.length - 1] = to
  else if (distance(last.at, to.at) > 1e-6) way.push(to)
  return { metres: (f.cost[start]! / 10) * LEVELS.navMetres, way }
}

function downhill(nav: BuiltNav, f: Field, n: number): number {
  let best = n
  stepsFrom(nav, n, (m) => {
    if (f.settled[m] === 1 && (f.cost[m]! < f.cost[best]! || (f.cost[m]! === f.cost[best]! && m < best))) best = m
  })
  return best
}

/** The nodes down a field looked at for the next straight leg. */
const LOOK_AHEAD = 14

/**
 * One tick of an animal's walk: straight to the place where it can, else down the way to it; where it cannot get there
 * (a room too small for it, a floor no stair of its size reaches), as near as it can. Null when it stands there already.
 */
export function walkBuilt(level: BreachLevel, fit: Fit, from: { readonly at: Vec2; readonly feet: number }, to: { readonly at: Vec2; readonly feet: number }, metres: number, dt: number): { readonly at: Vec2; readonly feet: number; readonly facing: number } | null {
  const gap = distance(from.at, to.at)
  if (gap <= 1e-6 && Math.abs(from.feet - to.feet) <= LEVELS.stepMetres) return null
  const nav = builtNav(level, fit)
  const w = worldOf(level)
  let aim = to.at
  if (!walksStraight(nav, from.at, from.feet, to.at)) {
    const start = nodeNear(nav, from.at, from.feet)
    const goal = nodeNear(nav, to.at, to.feet, 6)
    if (start === -1) aim = to.at
    else if (goal === -1) return null
    else {
      const f = fieldTo(nav, goal)
      if (!settle(nav, f, start)) {
        // No way there: as near as it stands (its own region's nearest to the place, over ground already walked).
        const near = nearestReach(nav, start, to.at)
        if (near === start || distance(centreOf(nav, near), from.at) < LEVELS.navMetres) return { at: from.at, feet: from.feet, facing: yawTo(from.at, to.at) }
        return walkBuilt(level, fit, from, { at: centreOf(nav, near), feet: nav.y[near]! }, metres, dt)
      }
      let n = start
      let far = start
      for (let k = 0; k < LOOK_AHEAD && n !== goal; k++) {
        n = downhill(nav, f, n)
        if (!walksStraight(nav, from.at, from.feet, centreOf(nav, n))) break
        far = n
      }
      if (far === start) far = downhill(nav, f, start)
      aim = far === goal && distance(centreOf(nav, goal), to.at) < LEVELS.navMetres ? to.at : centreOf(nav, far)
    }
  }
  const left = distance(from.at, aim)
  if (left <= 1e-6) return null
  const step = Math.min(metres, left)
  const { radius, tall } = LEVELS.fits.small
  const moved = moveBody(w, from.at, from.feet, scale(sub(aim, from.at), step / left), radius, fit === 'big' ? LEVELS.fits.big.tall : tall, dt)
  return { at: moved.at, feet: moved.feet, facing: yawTo(from.at, aim) }
}

/** Of the nodes a body reaches from `start` within NEAR_NODES of it, the one nearest `to` in plan. */
const NEAR_NODES = 6000
const nearMemo = new WeakMap<BuiltNav, Map<string, number>>()
function nearestReach(nav: BuiltNav, start: number, to: Vec2): number {
  let memo = nearMemo.get(nav)
  if (memo === undefined) nearMemo.set(nav, (memo = new Map()))
  const key = `${start}:${Math.floor(to.x)}:${Math.floor(to.z)}`
  const had = memo.get(key)
  if (had !== undefined) return had
  const seen = new Set([start])
  const queue = [start]
  let best = start
  for (let head = 0; head < queue.length && queue.length < NEAR_NODES; head++) {
    const n = queue[head]!
    if (distance(centreOf(nav, n), to) < distance(centreOf(nav, best), to) - 1e-9) best = n
    stepsFrom(nav, n, (m) => {
      if (!seen.has(m)) {
        seen.add(m)
        queue.push(m)
      }
    })
  }
  if (memo.size > 400) memo.clear()
  memo.set(key, best)
  return best
}

/** The places a body walks to from one: asked by plan and height. */
export function placesReached(nav: BuiltNav, from: { readonly at: Vec2; readonly feet: number }): (at: Vec2, feet: number) => boolean {
  const seen = new Uint8Array(nav.y.length)
  const start = nodeNear(nav, from.at, from.feet)
  const queue = start === -1 ? [] : [start]
  if (start !== -1) seen[start] = 1
  for (let head = 0; head < queue.length; head++) stepsFrom(nav, queue[head]!, (m) => {
    if (seen[m] === 1) return
    seen[m] = 1
    queue.push(m)
  })
  return (at, feet) => {
    const n = nodeIn(nav, Math.floor((at.x - nav.origin.x) / LEVELS.navMetres), Math.floor((at.z - nav.origin.z) / LEVELS.navMetres), feet, 0.2)
    return n !== -1 && seen[n] === 1
  }
}

const yawTo = (a: Vec2, b: Vec2): number => {
  const d = sub(b, a)
  return d.x === 0 && d.z === 0 ? 0 : exact.atan2(-d.x, -d.z) + 0
}

/** Whether a place stands on the world's own ground. */
export const inArea = (level: Pick<BreachLevel, 'levels'>, p: Vec2): boolean => level.levels?.area.some((b) => within(p, b)) ?? false
