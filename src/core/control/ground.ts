/**
 * The ground of a small escape: the zoo's site on a grid of FINE-metre squares, in world metres from its north-west
 * corner (x east, y south). It says what stops a walk, what stops a look and what the way from one place to another is.
 * Made once a park and kept: a pure function of it.
 *
 * What a cell of the site is comes from the park as the player built it: paths and keeper lanes are roads, a run of them
 * over water is a bridge, pens and buildings stand solid, a forest hides. `groves` adds the clumps of trees that stand on
 * open ground nothing is built on, by the map's seed.
 */
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { H, KIND, W, doorOf, endsOf, penEnds, sideOf, xOf, yOf, type FbPark } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { hypot2 } from '../geom/exactMath.ts'

export interface Spot {
  readonly x: number
  readonly y: number
}

/** Squares of the grid along one cell of the site, and their side in metres. */
export const PER_CELL = 4
export const FINE = CELL_WORLD_METRES / PER_CELL
export const FW = W * PER_CELL
export const FH = H * PER_CELL
export const SITE_X = W * CELL_WORLD_METRES
export const SITE_Y = H * CELL_WORLD_METRES

export const GROUND = { open: 0, road: 1, trees: 2, water: 3, rock: 4, building: 5, pen: 6 } as const
export type GroundKind = (typeof GROUND)[keyof typeof GROUND]

/** Who is walking: a truck keeps to roads and firm ground, people and small animals go round water, a large animal wades. */
export type Walker = 'truck' | 'foot' | 'small' | 'large' | 'creep'

export interface Ground {
  readonly kind: Uint8Array
  /** The pen a square belongs to, or -1. */
  readonly pen: Int16Array
  /** Whether a square is guest path (guests walk there), not keeper lane. */
  readonly path: Uint8Array
  /** Whether a square is the ground of a yard or a runway of the island's, with no road on it: a truck goes round it (D292). */
  readonly yard: Uint8Array
  /** Middles of the clumps of trees on open ground, for the picture. */
  readonly groves: readonly Spot[]
}

const squareOf = (sx: number, sy: number): number => {
  const x = Math.min(FW - 1, Math.max(0, Math.floor(sx / FINE)))
  const y = Math.min(FH - 1, Math.max(0, Math.floor(sy / FINE)))
  return y * FW + x
}
export const squareAt = (s: Spot): number => squareOf(s.x, s.y)
export const middleOf = (i: number): Spot => ({ x: ((i % FW) + 0.5) * FINE, y: (Math.floor(i / FW) + 0.5) * FINE })
export const cellMiddle = (c: number): Spot => ({ x: (xOf(c) + 0.5) * CELL_WORLD_METRES, y: (yOf(c) + 0.5) * CELL_WORLD_METRES })
export const cellAtSpot = (s: Spot): number => Math.min(H - 1, Math.max(0, Math.floor(s.y / CELL_WORLD_METRES))) * W + Math.min(W - 1, Math.max(0, Math.floor(s.x / CELL_WORLD_METRES)))
export const far = (a: Spot, b: Spot): number => hypot2(a.x - b.x, a.y - b.y)
export const toward = (a: Spot, b: Spot, m: number): Spot => {
  const d = far(a, b)
  return d < 1e-9 ? { x: a.x, y: a.y } : { x: a.x + ((b.x - a.x) / d) * m, y: a.y + ((b.y - a.y) / d) * m }
}
export const inSite = (s: Spot, margin = 4): Spot => ({ x: Math.min(SITE_X - margin, Math.max(margin, s.x)), y: Math.min(SITE_Y - margin, Math.max(margin, s.y)) })

const grounds = new WeakMap<FbPark, Ground>()

export function groundOf(park: FbPark): Ground {
  const known = grounds.get(park)
  if (known) return known
  const kind = new Uint8Array(FW * FH)
  const pen = new Int16Array(FW * FH).fill(-1)
  const path = new Uint8Array(FW * FH)
  const each = (c: number, visit: (i: number, dx: number, dy: number) => void): void => {
    const x0 = xOf(c) * PER_CELL, y0 = yOf(c) * PER_CELL
    for (let dy = 0; dy < PER_CELL; dy++) for (let dx = 0; dx < PER_CELL; dx++) visit((y0 + dy) * FW + x0 + dx, dx, dy)
  }
  // A yard or a runway of the island's is ground to cross, whatever it is to build on.
  const floor = new Set((park.stands ?? []).filter((s) => s.walls === 'open' || s.walls === 'rail').flatMap((s) => s.cells))
  const sameOwner = (c: number, x: number, y: number): boolean => x >= 0 && y >= 0 && x < W && y < H && park.kind[y * W + x] === KIND.building && park.owner[y * W + x] === park.owner[c]
  for (let c = 0; c < W * H; c++) {
    const k = park.kind[c]!, t = park.terrain[c]!
    const base = t === 'water' ? GROUND.water : t === 'ridge' ? GROUND.rock : t === 'forest' ? GROUND.trees : GROUND.open
    each(c, (i, dx, dy) => {
      if (k === KIND.pen) {
        kind[i] = GROUND.pen
        pen[i] = park.owner[c]!
      } else if (k === KIND.building && !floor.has(c)) {
        // A walk goes round a building: its outer square is open ground.
        const x = xOf(c), y = yOf(c)
        const edge = (dx === 0 && !sameOwner(c, x - 1, y)) || (dx === PER_CELL - 1 && !sameOwner(c, x + 1, y)) || (dy === 0 && !sameOwner(c, x, y - 1)) || (dy === PER_CELL - 1 && !sameOwner(c, x, y + 1))
        kind[i] = edge ? GROUND.open : GROUND.building
      } else kind[i] = k === KIND.free || k === KIND.plot ? base : base === GROUND.water ? GROUND.water : GROUND.open
    })
  }
  // The roads: two squares wide from each cell's middle to the cell it was laid from, and to the ends and doors on it.
  const lay = (a: number, b: number, isPath: boolean): void => {
    const ax = xOf(a) * PER_CELL + 1, ay = yOf(a) * PER_CELL + 1, bx = xOf(b) * PER_CELL + 1, by = yOf(b) * PER_CELL + 1
    for (let y = Math.min(ay, by); y <= Math.max(ay, by) + 1; y++) {
      for (let x = Math.min(ax, bx); x <= Math.max(ax, bx) + 1; x++) {
        const i = y * FW + x
        if (kind[i] === GROUND.pen || kind[i] === GROUND.building) continue
        kind[i] = GROUND.road
        if (isPath) path[i] = 1
      }
    }
  }
  for (let c = 0; c < W * H; c++) {
    if (park.pathParent[c]! >= -1) lay(c, park.pathParent[c]! < 0 ? c : park.pathParent[c]!, true)
    if (park.laneParent[c]! >= -1) lay(c, park.laneParent[c]! < 0 ? c : park.laneParent[c]!, false)
  }
  const stub = (from: number, corner: number, side: number, isPath: boolean): void => {
    if (from < 0) return
    const cx = Math.min(xOf(corner) + side - 1, Math.max(xOf(corner), xOf(from))), cy = Math.min(yOf(corner) + side - 1, Math.max(yOf(corner), yOf(from)))
    lay(from, cy * W + cx, isPath)
  }
  for (const p of park.pens) {
    const ends = penEnds(p)
    stub(ends.front, p.corner, sideOf(p), true)
    // One that is fed by a tunnel has no way at its back, nor has one that no staff path reaches: the bit of road there lay alone, the truck made for it, and the page said no road led to it (2026-12-31, 2027-01-02).
    if (!p.tunnel && ends.back >= 0 && park.laneParent[ends.back]! >= -1) stub(ends.back, p.corner, sideOf(p), false)
  }
  for (const b of park.buildings) stub(doorOf(b), b.corner, 2, b.kind === 'visitorCenter' || b.kind === 'shelter')
  // Clumps of trees on open ground with nothing built on it, by the map's seed: never on the way of anything laid.
  const groves: Spot[] = []
  for (let c = 0; c < W * H; c++) {
    if (park.kind[c] !== KIND.free || park.terrain[c] !== 'open') continue
    const rng = createRng(park.mapSeed).fork(`grove:${c}`)
    if (rng.next() >= GROVE_CHANCE) continue
    const x = xOf(c) * PER_CELL + rng.int(2), y = yOf(c) * PER_CELL + rng.int(2)
    const cut = rng.int(4)
    for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) if (dy * 3 + dx !== [0, 2, 6, 8][cut]) { const i = (y + dy) * FW + x + dx; if (kind[i] === GROUND.open) kind[i] = GROUND.trees }
    groves.push({ x: (x + 1.5) * FINE, y: (y + 1.5) * FINE })
  }
  const yard = new Uint8Array(FW * FH)
  for (const c of floor) each(c, (i) => { if (kind[i] === GROUND.open) yard[i] = 1 })
  const made = { kind, pen, path, yard, groves }
  grounds.set(park, made)
  return made
}
/** The share of open cells that carry a clump of trees. */
const GROVE_CHANCE = 0.3

// ---------------------------------------------------------------- sight

/** Metres of trees a look goes through. */
const THROUGH_TREES = 9
const LOOK_STEP = 3

/**
 * Whether nothing stands between `a` and `b`: a building or a rock ends a look, so do more than a few metres of trees; fences
 * do not. `own`: metres of trees round `a` that do not count, for men who lie at the edge of them to look out.
 */
export function clear(g: Ground, a: Spot, b: Spot, own = 0): boolean {
  const d = far(a, b)
  const steps = Math.ceil(d / LOOK_STEP)
  let trees = 0
  for (let i = 1; i < steps; i++) {
    const k = g.kind[squareOf(a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps)]!
    if (k === GROUND.building || k === GROUND.rock) return false
    if (k === GROUND.trees && (d * i) / steps > own && (trees += LOOK_STEP) > THROUGH_TREES) return false
  }
  return true
}
export const underTrees = (g: Ground, s: Spot): boolean => g.kind[squareAt(s)] === GROUND.trees
/** Ground a truck cannot stand on, nor a person: what a drag there is moved off of. */
export const standable = (g: Ground, s: Spot): boolean => {
  const k = g.kind[squareAt(s)]!
  return k === GROUND.open || k === GROUND.road || k === GROUND.trees
}

// ---------------------------------------------------------------- the way

const NO = 0
const COST: Readonly<Record<Walker, readonly number[]>> = {
  //        open  road trees water rock building pen
  truck: [2.2, 1, NO, NO, NO, NO, NO],
  foot: [1.25, 1, 1.5, NO, NO, NO, NO],
  small: [1, 1, 1, NO, NO, NO, NO],
  /** A small hunter that would rather not be seen. */
  creep: [1.7, 2.2, 0.8, NO, NO, NO, NO],
  large: [1, 1, 1.15, 2, NO, NO, NO],
}
/** Metres a second on this ground, as a share of the walker's own speed. */
const PACE: Readonly<Record<Walker, readonly number[]>> = {
  truck: [0.5, 1, 0.3, 0.3, 0.3, 0.3, 0.5],
  foot: [0.92, 1, 0.75, 0.4, 0.4, 1, 1],
  small: [1, 1, 0.95, 0.5, 1, 1, 1],
  creep: [1, 1, 0.95, 0.5, 1, 1, 1],
  large: [1, 1, 0.9, 0.55, 1, 1, 1],
}
export const paceOn = (g: Ground, who: Walker, s: Spot): number => PACE[who][g.kind[squareAt(s)]!]!
export const goes = (g: Ground, who: Walker, i: number, own = -1): boolean => COST[who][g.kind[i]!]! > 0 || (own >= 0 && g.pen[i] === own)

/**
 * What a square costs who goes over it, against a road. far-8, 2026-12-26 (D292): "The truck crawls over the lawn of the young at a walking pace, maddening", with six people hurt meanwhile:
 * over somebody's yard it goes only where the way round would take it a good deal longer.
 */
const YARD = 4
const costOf = (g: Ground, who: Walker, i: number): number => (who === 'truck' && g.yard[i] ? YARD : COST[who][g.kind[i]!]! || 1)
const prices = new WeakMap<Ground, Partial<Record<Walker, Float64Array>>>()
/** The same of every square at once, 0 where who walks does not go: a ground is never changed once it is made. Asked square by square and by name it was two thirds of the search for a station's best place (2027-01-01). */
function pricesOf(g: Ground, who: Walker): Float64Array {
  let of = prices.get(g)
  if (!of) prices.set(g, (of = {}))
  return (of[who] ??= Float64Array.from({ length: FW * FH }, (_, i) => (goes(g, who, i) ? costOf(g, who, i) : 0)))
}

/** Places to keep away from: a square within `metres` of `at` costs `more` times as much. */
export interface Shun {
  readonly at: Spot
  readonly metres: number
  readonly more: number
}

const seenBy = new Int32Array(FW * FH)
const costTo = new Float64Array(FW * FH)
const cameFrom = new Int32Array(FW * FH)
let stamp = 0
/** A binary heap of squares by their cost so far and the straight line left. */
const heapAt = new Int32Array(FW * FH * 4)
const heapKey = new Float64Array(FW * FH * 4)
let heapSize = 0
const push = (at: number, key: number): void => {
  let i = heapSize++
  while (i > 0) {
    const up = (i - 1) >> 1
    if (heapKey[up]! <= key) break
    heapKey[i] = heapKey[up]!
    heapAt[i] = heapAt[up]!
    i = up
  }
  heapKey[i] = key
  heapAt[i] = at
}
const pop = (): number => {
  const top = heapAt[0]!
  const key = heapKey[--heapSize]!, at = heapAt[heapSize]!
  let i = 0
  for (;;) {
    let down = i * 2 + 1
    if (down >= heapSize) break
    if (down + 1 < heapSize && heapKey[down + 1]! < heapKey[down]!) down++
    if (heapKey[down]! >= key) break
    heapKey[i] = heapKey[down]!
    heapAt[i] = heapAt[down]!
    i = down
  }
  heapKey[i] = key
  heapAt[i] = at
  return top
}

/** The nearest square to `s` that `who` can stand on, itself when it can. */
export function footing(g: Ground, who: Walker, s: Spot, own = -1): Spot {
  const i = squareAt(s)
  if (goes(g, who, i, own)) return s
  const x0 = i % FW, y0 = Math.floor(i / FW)
  let best = -1, bestD = Infinity
  for (let r = 1; r < 24 && best < 0; r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue
      const x = x0 + dx, y = y0 + dy
      if (x < 0 || y < 0 || x >= FW || y >= FH || !goes(g, who, y * FW + x, own)) continue
      const d = far(s, middleOf(y * FW + x))
      if (d < bestD) { bestD = d; best = y * FW + x }
    }
  }
  return best < 0 ? s : middleOf(best)
}

const joined = new WeakMap<Ground, Int32Array>()
/** Which squares a truck comes from one to another by (`wayTo`'s own steps): one number for all that hang together, the most of them first; -1 where none stands. */
function partsOf(g: Ground): Int32Array {
  const known = joined.get(g)
  if (known) return known
  const part = new Int32Array(FW * FH).fill(-1), many: number[] = []
  for (let s = 0; s < FW * FH; s++) {
    if (part[s] !== -1 || !goes(g, 'truck', s)) continue
    const left = [s]
    part[s] = many.length
    for (const i of left) {
      const x = i % FW, y = Math.floor(i / FW)
      // A step aslant wants both squares beside it, and so leads nowhere that these four do not.
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) { const n = ny * FW + nx; if (nx >= 0 && ny >= 0 && nx < FW && ny < FH && part[n] === -1 && goes(g, 'truck', n)) { part[n] = many.length; left.push(n) } }
    }
    many.push(left.length)
  }
  const order = many.map((_, i) => i).sort((p, q) => many[q]! - many[p]! || p - q), nth = order.map((_, i) => order.indexOf(i))
  for (let i = 0; i < part.length; i++) if (part[i]! >= 0) part[i] = nth[part[i]!]!
  joined.set(g, part)
  return part
}
/**
 * The nearest square to `to` that a truck comes to from `from`; without one, that it comes to from most of the site. An animal stood on a bit of ground between woods and a fence, the truck was sent to that very square, no way led
 * there, and it never went (2026-12-31).
 */
export function truckTo(g: Ground, to: Spot, from?: Spot): Spot {
  const part = partsOf(g), its = from === undefined ? 0 : part[squareAt(footing(g, 'truck', from))]!
  if (its < 0) return footing(g, 'truck', to)
  if (part[squareAt(to)] === its) return to
  let best = -1, bestD = Infinity
  // From its own row outwards, till a row is farther off by itself than the best so far; of two as near the one that lies first on the site.
  const from0 = Math.min(FH - 1, Math.max(0, Math.floor(to.y / FINE)))
  for (let r = 0; r < FH; r++) {
    let near = false
    for (const y of r ? [from0 - r, from0 + r] : [from0]) {
      const dy = to.y - (y + 0.5) * FINE
      if (y < 0 || y >= FH || Math.abs(dy) > bestD) continue
      near = true
      for (let x = 0, i = y * FW; x < FW; x++, i++) if (part[i] === its) { const dx = to.x - (x + 0.5) * FINE; if (Math.abs(dx) > bestD) continue; const d = hypot2(dx, dy); if (d < bestD || (d === bestD && i < best)) { bestD = d; best = i } }
    }
    if (!near && best >= 0) break
  }
  return best < 0 ? to : middleOf(best)
}

/** Whether `who` can go straight from `a` to `b` at no more than `most` a metre of its own costs. */
function straight(g: Ground, who: Walker, a: Spot, b: Spot, own: number, most: number, shun: readonly Shun[]): boolean {
  const steps = Math.ceil(far(a, b)), price = pricesOf(g, who)
  for (let i = 0; i <= steps; i++) {
    const x = steps === 0 ? a.x : a.x + ((b.x - a.x) * i) / steps, y = steps === 0 ? a.y : a.y + ((b.y - a.y) * i) / steps, at = squareOf(x, y), c = price[at]! || (own >= 0 && g.pen[at] === own ? 1 : 0)
    if (c === 0 || c > most) return false
    for (const z of shun) if (hypot2(z.at.x - x, z.at.y - y) < z.metres) return false
  }
  return true
}

/**
 * The way from `from` to `to` for `who`, as the points it turns at after `from`, `to`'s footing the last; empty when there
 * is none. A pen's own animal may cross `own`. `shun`: places it goes round when it can.
 */
export function wayTo(g: Ground, who: Walker, from: Spot, to: Spot, own = -1, shun: readonly Shun[] = []): Spot[] {
  const start0 = footing(g, who, from, own), end = footing(g, who, to, own)
  if (who !== 'truck' && who !== 'creep' && straight(g, who, start0, end, own, who === 'foot' ? 1.3 : Infinity, shun)) return start0 === from ? [end] : [start0, end]
  const start = squareAt(start0), goal = squareAt(end)
  stamp++
  heapSize = 0
  seenBy[start] = stamp
  costTo[start] = 0
  cameFrom[start] = -1
  push(start, 0)
  const gx = goal % FW, gy = Math.floor(goal / FW), price = pricesOf(g, who), { pen } = g
  const least = who === 'creep' ? 0.8 : 1
  let found = false
  let steps = 0
  while (heapSize > 0) {
    const i = pop()
    if (i === goal) { found = true; break }
    if (++steps > 40000) break
    const x = i % FW, y = Math.floor(i / FW), so = costTo[i]!
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue
      const nx = x + dx, ny = y + dy
      if (nx < 0 || ny < 0 || nx >= FW || ny >= FH) continue
      const n = ny * FW + nx
      let c = price[n]! || (own >= 0 && pen[n] === own ? 1 : 0)
      if (c === 0) continue
      // A step aslant wants both squares beside it.
      if (dx !== 0 && dy !== 0) { const a = y * FW + nx, b = ny * FW + x; if (!(price[a]! > 0 || (own >= 0 && pen[a] === own)) || !(price[b]! > 0 || (own >= 0 && pen[b] === own))) continue }
      for (const z of shun) if (hypot2(z.at.x - (nx + 0.5) * FINE, z.at.y - (ny + 0.5) * FINE) < z.metres) c *= z.more
      const total = so + c * (dx !== 0 && dy !== 0 ? 1.4142 : 1)
      if (seenBy[n] === stamp && costTo[n]! <= total) continue
      seenBy[n] = stamp
      costTo[n] = total
      cameFrom[n] = i
      const ax = Math.abs(gx - nx), ay = Math.abs(gy - ny)
      push(n, total + least * (Math.max(ax, ay) + 0.4142 * Math.min(ax, ay)))
    }
  }
  if (!found) return []
  const squares: number[] = []
  for (let i = goal; i !== -1; i = cameFrom[i]!) squares.push(i)
  return pulled(g, who, from, start0, squares.reverse(), end, own, shun)
}
/** A way over these squares, pulled straight where the line between two of its points is no worse ground than the way itself. */
function pulled(g: Ground, who: Walker, from: Spot, start0: Spot, squares: readonly number[], end: Spot, own: number, shun: readonly Shun[]): Spot[] {
  const points = squares.map(middleOf)
  points[points.length - 1] = end
  const out: Spot[] = []
  let at = 0
  let here = start0
  if (start0 !== from) out.push(start0)
  while (at < points.length - 1) {
    let next = at + 1
    let most = 0
    for (let k = at + 1; k < points.length && k <= at + 24; k++) {
      most = Math.max(most, costOf(g, who, squares[k]!))
      if (straight(g, who, here, points[k]!, own, most + 1e-9, shun)) next = k
    }
    here = points[next]!
    out.push(here)
    at = next
  }
  return out.length ? out : [end]
}

/** Where one may go to, and what it counts beside a metre of way: the least first. */
export interface Haven { readonly square: number; readonly counts: number }
/** From every square the next one of the way that costs least, over it and what the haven at its end counts; itself where he is best off already, -1 where no way leads out. `shun`: a metre nearer than `metres` to one of these costs up to `more` times as much, the nearer the more. `from`: how far what they flee has to run to every square; a step to where that is less costs `back` times as much. */
export function waysToAny(g: Ground, who: Walker, havens: readonly Haven[], shun: readonly Shun[], from?: Float32Array, back = 1): Int32Array {
  const next = new Int32Array(FW * FH).fill(-1), costs = new Float32Array(FW * FH).fill(Infinity), done = new Uint8Array(FW * FH)
  heapSize = 0
  for (const h of havens) if (h.counts < costs[h.square]!) { costs[h.square] = h.counts; next[h.square] = h.square; push(h.square, h.counts) }
  while (heapSize > 0) {
    const i = pop()
    if (done[i]) continue
    done[i] = 1
    const x = i % FW, y = Math.floor(i / FW), at = middleOf(i)
    let c = costOf(g, who, i) * FINE
    for (const z of shun) c *= 1 + (z.more - 1) * Math.max(0, 1 - far(z.at, at) / z.metres)
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy, n = ny * FW + nx
      if ((dx === 0 && dy === 0) || nx < 0 || ny < 0 || nx >= FW || ny >= FH || done[n] || !goes(g, who, n)) continue
      if (dx !== 0 && dy !== 0 && (!goes(g, who, y * FW + nx) || !goes(g, who, ny * FW + x))) continue
      const all = costs[i]! + c * (dx !== 0 && dy !== 0 ? 1.4142 : 1) * (from && from[i]! < from[n]! ? back : 1)
      if (all < costs[n]!) { costs[n] = all; next[n] = i; push(n, all) }
    }
  }
  return next
}
/** The way of one of them from where he stands; empty where he is best off, null where none leads out. */
export function wayBy(g: Ground, who: Walker, next: Int32Array, from: Spot, shun: readonly Shun[]): Spot[] | null {
  const start0 = footing(g, who, from), squares = [squareAt(start0)]
  if (next[squares[0]!] === -1) return null
  for (let i = squares[0]!; next[i] !== i; ) squares.push((i = next[i]!))
  return squares.length < 2 ? [] : pulled(g, who, from, start0, squares, middleOf(squares.at(-1)!), -1, shun)
}

/** Seconds `who` needs from every square to a place at so many metres a second, by the quickest way: near enough to a truck's road (`wayTo` keeps to roads) to choose places by, and all of them at once. Infinity where none leads there. */
export function secondsToAll(g: Ground, who: Walker, to: Spot, speed: number): Float32Array {
  const out = new Float32Array(FW * FH).fill(Infinity), done = new Uint8Array(FW * FH), start = squareAt(who === 'truck' ? truckTo(g, to) : footing(g, who, to))
  heapSize = 0
  out[start] = 0
  push(start, 0)
  while (heapSize > 0) {
    const i = pop()
    if (done[i]) continue
    done[i] = 1
    const x = i % FW, y = Math.floor(i / FW), slow = FINE / (speed * PACE[who][g.kind[i]!]!)
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy, n = ny * FW + nx
      if ((dx === 0 && dy === 0) || nx < 0 || ny < 0 || nx >= FW || ny >= FH || done[n] || !goes(g, who, n)) continue
      if (dx !== 0 && dy !== 0 && (!goes(g, who, y * FW + nx) || !goes(g, who, ny * FW + x))) continue
      const all = out[i]! + slow * (dx !== 0 && dy !== 0 ? 1.4142 : 1)
      if (all < out[n]!) { out[n] = all; push(n, all) }
    }
  }
  return out
}

/** Seconds `who` is on a way from `from` at so many metres a second, by the ground it runs over. */
export function secondsOn(g: Ground, who: Walker, from: Spot, way: readonly Spot[], speed: number): number {
  let seconds = 0, at = from
  for (const to of way) { const d = far(at, to), steps = Math.max(1, Math.ceil(d / 8)); for (let i = 1; i <= steps; i++) seconds += d / steps / (speed * paceOn(g, who, toward(at, to, (d * (i - 0.5)) / steps))); at = to }
  return seconds
}

export const lengthOf = (from: Spot, way: readonly Spot[]): number => {
  let n = 0, at = from
  for (const p of way) { n += far(at, p); at = p }
  return n
}

/** `metres` on along `way` from `at`; the points passed are taken off `way`. */
export function along(at: Spot, way: Spot[], metres: number): Spot {
  let left = metres
  while (way.length) {
    const d = far(at, way[0]!)
    if (d > left) return toward(at, way[0]!, left)
    left -= d
    at = way.shift()!
  }
  return at
}

/** The spot outside a pen's keepers' gate where its animal stands as it gets out, and the gate itself. */
export function gateOf(park: FbPark, penId: number): { readonly out: Spot; readonly gate: Spot; readonly middle: Spot } {
  const p = park.pens.find((q) => q.id === penId)!
  const side = sideOf(p), ends = endsOf(p.corner, side, p.turn)
  const cell = ends.back >= 0 ? ends.back : ends.front
  const middle = { x: (xOf(p.corner) + side / 2) * CELL_WORLD_METRES, y: (yOf(p.corner) + side / 2) * CELL_WORLD_METRES }
  const out = cellMiddle(cell)
  const x0 = xOf(p.corner) * CELL_WORLD_METRES, y0 = yOf(p.corner) * CELL_WORLD_METRES, s = side * CELL_WORLD_METRES
  return { out, gate: { x: Math.min(x0 + s, Math.max(x0, out.x)), y: Math.min(y0 + s, Math.max(y0, out.y)) }, middle }
}
