/**
 * Unit `breach-core`. The walkable way over the rules' own nav grid (levelNav): a walking-cost field to a goal, the
 * cost from where you stand, and the next point to head for down it. The lead (05 rule 6, `lead.ts`) and the
 * scripted players (src/core/scripted/breachBot.ts) walk the same way. Moved here from the bot, unchanged, in
 * 05 step 5.
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { doorstepOf, levelColliders, levelNav, outOfHut } from '../../level/geometry.ts'
import { ANIMAL_WAY } from '../data/animals.ts'
import { BOT } from '../data/bot.ts'
import type { NavGrid } from '../geom/nav.ts'
import { raycast } from '../geom/ray.ts'
import { distance, sub, type Vec2 } from '../geom/vec2.ts'
import { cellOfWorld } from '../ids.ts'
import * as exact from '../geom/exactMath.ts'

/**
 * Walking cost from every nav cell to a goal (Dijkstra, eight ways, never cutting a blocked
 * corner, slow ground dearer as r74 and R21 make it, and dearer again by `offWalkCost`). A level is immutable, so the memo is
 * invisible: the same level and goal always give the same field. The `BOT.fieldsKept` last asked for are kept: an animal that walks round to a
 * place that moves asks for another each time, and on one ground a night held 1.6 GB of them (2026-12-23, the hatchery).
 */
const fieldMemo = new WeakMap<BreachLevel, Map<string, Float32Array>>()

/** R157 (2): a squeeze the lead's way keeps off: off the park's paths and gates, open ground narrower than `metres` costs `cost` times as much. */
export interface Narrow {
  readonly metres: number
  readonly cost: number
}

export function fieldTo(level: BreachLevel, goal: Vec2, offWalkCost: number, avoid: readonly SiteCell[] = [], narrow?: Narrow): Float32Array {
  let byGoal = fieldMemo.get(level)
  if (!byGoal) {
    byGoal = new Map()
    fieldMemo.set(level, byGoal)
  }
  const key = fieldKey(goal, offWalkCost, avoid, narrow)
  let field = byGoal.get(key)
  if (!field) {
    // Round twenty-two: a field warmed in part (warmField) is finished, not begun again.
    const work = fieldWork.get(level)?.get(key) ?? beginField(level, goal, offWalkCost, new Set(avoid), narrow)
    stepField(level, work, Infinity)
    fieldWork.get(level)?.delete(key)
    field = work.dist
    // Fields round a moving animal are many and each used briefly: keep the newest few.
    if (avoid.length > 0 && byGoal.size >= BOT.fieldMemoMax) {
      const oldest = [...byGoal.keys()].find((k) => !k.endsWith(':'))
      if (oldest !== undefined) byGoal.delete(oldest)
    }
    byGoal.set(key, field)
    if (byGoal.size > BOT.fieldsKept) byGoal.delete(byGoal.keys().next().value!)
  } else if (byGoal.size === BOT.fieldsKept) {
    byGoal.delete(key)
    byGoal.set(key, field)
  }
  return field
}
/** The fields a level has, and the weights they share, as they go from the worker that laid the night to the page (src/core/ground/made.ts). */
export interface FieldsPart { readonly fields: readonly (readonly [string, Float32Array])[]; readonly weights: readonly (readonly [string, Float32Array])[]; readonly widths: Float32Array | null }
export const fieldsPart = (level: BreachLevel): FieldsPart => ({ fields: [...(fieldMemo.get(level) ?? [])], weights: [...(weightMemo.get(level) ?? [])], widths: widthMemo.get(level) ?? null })
export function fieldsMade(level: BreachLevel, { fields, weights, widths }: FieldsPart): void {
  fieldMemo.set(level, new Map(fields))
  weightMemo.set(level, new Map(weights))
  if (widths !== null) widthMemo.set(level, widths)
}

/** How many fields a level holds, for the test. */
export const fieldsHeld = (level: BreachLevel): number => fieldMemo.get(level)?.size ?? 0

const fieldKey = (goal: Vec2, offWalkCost: number, avoid: readonly SiteCell[], narrow: Narrow | undefined): string =>
  `${goal.x.toFixed(2)},${goal.z.toFixed(2)}:${offWalkCost}${narrow === undefined ? '' : `~${narrow.metres}x${narrow.cost}`}:${avoid.join(',')}`

/**
 * Round twenty-two (the hitch: a rules tick of 70 to 130 ms where the lead first needed a job's field): `units` more of the
 * work of `fieldTo`'s field (nav cells weighed, then cells settled), kept between calls, so a field the night will want
 * is built a little a tick before it is wanted. The field is the one `fieldTo` builds whole, to the last bit. Returns the
 * units left over: none spent once the field is built.
 */
export function warmField(level: BreachLevel, goal: Vec2, offWalkCost: number, narrow: Narrow | undefined, units: number): number {
  const key = fieldKey(goal, offWalkCost, [], narrow)
  if (fieldMemo.get(level)?.has(key) === true) return units
  let works = fieldWork.get(level)
  if (!works) {
    works = new Map()
    fieldWork.set(level, works)
  }
  let work = works.get(key)
  if (!work) {
    work = beginField(level, goal, offWalkCost, new Set(), narrow)
    works.set(key, work)
  }
  const left = stepField(level, work, units)
  if (work.phase === 'done') fieldTo(level, goal, offWalkCost, [], narrow)
  return left
}

/** R219: `fieldTo`'s field to a goal nothing will ask for again is let go (invisible: asked again, it is built again, the same). */
export function dropField(level: BreachLevel, goal: Vec2, offWalkCost: number): void {
  const key = fieldKey(goal, offWalkCost, [], undefined)
  fieldMemo.get(level)?.delete(key)
  fieldWork.get(level)?.delete(key)
}

/** The middle of the open nav cell nearest `p` within `metres` of it, joined to `like`'s own ground; null when there is none. */
export function openNear(level: BreachLevel, p: Vec2, metres: number, like: Vec2): Vec2 | null {
  const nav = levelNav(level)
  const region = regionOf(nav, like)
  const k = navIndex(nav, p)
  if (k < 0 || region < 0) return null
  if (nav.region[k] === region) return navCentre(nav, k)
  const near = around(nav, k, Math.ceil(metres / nav.cellSize)).filter((m) => nav.region[m] === region)
  const d = (m: number): number => distance(navCentre(nav, m), p)
  const best = near.reduce((a, b) => (a < 0 || d(b) < d(a) ? b : a), -1)
  return best < 0 || d(best) > metres ? null : navCentre(nav, best)
}

/** The region `p` stands in, or the nearest open cell's within two when its own is blocked; -1 for none. */
function regionOf(nav: NavGrid, p: Vec2): number {
  const k = navIndex(nav, p)
  if (k < 0) return -1
  const open = nav.blocked[k] ? nearestOpen(nav, k, p) : k
  return open < 0 ? -1 : (nav.region[open] as number)
}

/** The way from `from` down a field to its goal: its points about a nav cell apart, each with the metres walked to it, `most` metres at most. */
export function wayPoints(level: BreachLevel, field: Float32Array, from: Vec2, most = Infinity): { readonly at: Vec2; readonly metres: number }[] {
  const out: { at: Vec2; metres: number }[] = []
  let walked = 0
  for (const k of wayCells(level, field, from)) {
    const at = navCellCentre(level, k)
    walked += out.length === 0 ? 0 : distance(out[out.length - 1]!.at, at)
    if (walked > most) break
    out.push({ at, metres: walked })
  }
  return out
}

/** A field in the making: its nav cells weighed up to `next`, then settled from the goal outward. */
interface FieldWork {
  readonly nav: NavGrid
  readonly dist: Float32Array
  readonly weight: Float32Array
  readonly offWalkCost: number
  readonly avoid: ReadonlySet<SiteCell>
  readonly narrow: Narrow | undefined
  readonly goal: Vec2
  phase: 'weigh' | 'settle' | 'done'
  next: number
  heap: MinHeap | null
}

const fieldWork = new WeakMap<BreachLevel, Map<string, FieldWork>>()

/** Round twenty-two: the cells' weights, which every field with no animal to avoid shares, by offWalkCost and narrow. */
const weightMemo = new WeakMap<BreachLevel, Map<string, Float32Array>>()

function beginField(level: BreachLevel, goal: Vec2, offWalkCost: number, avoid: ReadonlySet<SiteCell>, narrow: Narrow | undefined): FieldWork {
  const nav = levelNav(level)
  const n = nav.cols * nav.rows
  const weighed = avoid.size === 0 ? weightMemo.get(level)?.get(fieldKey({ x: 0, z: 0 }, offWalkCost, [], narrow)) : undefined
  const weight = weighed ?? new Float32Array(n).fill(1)
  return { nav, dist: new Float32Array(n).fill(Infinity), weight, offWalkCost, avoid, narrow, goal, phase: 'weigh', next: weighed === undefined ? 0 : n, heap: null }
}

/** Up to `units` of a field's work (a cell weighed or a cell settled each); returns the units not spent. */
function stepField(level: BreachLevel, w: FieldWork, units: number): number {
  const { nav, dist, weight, offWalkCost, avoid, narrow } = w
  const n = nav.cols * nav.rows
  let left = units
  if (w.phase === 'weigh') {
    const widths = narrow === undefined ? null : clearWidths(level)
    const end = Math.min(n, w.next + left)
    for (let k = w.next; k < end; k++) {
      const cell = cellOfWorld(navCentre(nav, k), level.cellWorldMetres)
      // r74, R21: the night's slow ground costs more to cross, and a profile that keeps to the walk counts it dearer still.
      const speed = cell === null ? 1 : (level.geometry.groundSpeed[cell] ?? 1)
      weight[k] = speed < 1 ? offWalkCost / speed : 1
      // R157 (2): the lead keeps off squeezes a person cannot see are open: narrow ground off the paths and gates.
      if (narrow !== undefined && widths !== null && (widths[k] as number) < narrow.metres && !(cell !== null && OPEN_WAY.has(level.grid[cell] ?? 'blocked'))) weight[k] = (weight[k] as number) * narrow.cost
      if (cell !== null && avoid.has(cell)) weight[k] = BOT.avoidCost
    }
    left -= end - w.next
    w.next = end
    if (end < n) return 0
    if (avoid.size === 0) {
      const byKey = weightMemo.get(level) ?? new Map<string, Float32Array>()
      weightMemo.set(level, byKey)
      byKey.set(fieldKey({ x: 0, z: 0 }, offWalkCost, [], narrow), weight)
    }
    const start = goalCell(nav, w.goal)
    if (start < 0) {
      w.phase = 'done'
      return left
    }
    w.heap = new MinHeap(n)
    dist[start] = 0
    w.heap.push(start, 0)
    w.phase = 'settle'
  }
  if (w.phase === 'settle') {
    const heap = w.heap!
    const { cols, rows, blocked } = nav
    while (left > 0) {
      const k = heap.pop()
      if (k < 0) {
        w.phase = 'done'
        w.heap = null
        break
      }
      left -= 1
      const d = dist[k] as number
      const i = k % cols
      const j = (k - i) / cols
      const west = i > 0 && !blocked[k - 1]
      const east = i < cols - 1 && !blocked[k + 1]
      const north = j > 0 && !blocked[k - cols]
      const south = j < rows - 1 && !blocked[k + cols]
      const relax = (m: number, step: number): void => {
        const nd = d + step * (((weight[m] as number) + (weight[k] as number)) / 2)
        if (nd < (dist[m] as number)) {
          dist[m] = nd
          heap.push(m, nd)
        }
      }
      if (west) relax(k - 1, 1)
      if (east) relax(k + 1, 1)
      if (north) relax(k - cols, 1)
      if (south) relax(k + cols, 1)
      if (north && west && !blocked[k - cols - 1]) relax(k - cols - 1, Math.SQRT2)
      if (north && east && !blocked[k - cols + 1]) relax(k - cols + 1, Math.SQRT2)
      if (south && west && !blocked[k + cols - 1]) relax(k + cols - 1, Math.SQRT2)
      if (south && east && !blocked[k + cols + 1]) relax(k + cols + 1, Math.SQRT2)
    }
  }
  return left
}

/** The goal's nav cell, or the nearest walkable cell to it when the goal stands in a blocked one; -1 off the grid or with none near. */
function goalCell(nav: NavGrid, goal: Vec2): number {
  const start = navIndex(nav, goal)
  if (start < 0 || !nav.blocked[start]) return start
  let best = -1
  let bestD = Infinity
  const r = 4
  const gi = start % nav.cols
  const gj = Math.floor(start / nav.cols)
  for (let j = Math.max(0, gj - r); j <= Math.min(nav.rows - 1, gj + r); j++) {
    for (let i = Math.max(0, gi - r); i <= Math.min(nav.cols - 1, gi + r); i++) {
      const k = j * nav.cols + i
      const d = exact.hypot2(i - gi, j - gj)
      if (!nav.blocked[k] && d < bestD) {
        best = k
        bestD = d
      }
    }
  }
  return best
}

function navIndex(nav: NavGrid, p: Vec2): number {
  const i = Math.floor((p.x - nav.origin.x) / nav.cellSize)
  const j = Math.floor((p.z - nav.origin.z) / nav.cellSize)
  return i < 0 || j < 0 || i >= nav.cols || j >= nav.rows ? -1 : j * nav.cols + i
}

const navCentre = (nav: NavGrid, k: number): Vec2 => ({
  x: nav.origin.x + ((k % nav.cols) + 0.5) * nav.cellSize,
  z: nav.origin.z + (Math.floor(k / nav.cols) + 0.5) * nav.cellSize,
})

/** R157 (2): the park's own ways, which a person reads as open however narrow: its paths and its gates. */
const OPEN_WAY: ReadonlySet<string> = new Set(['path', 'gate'])

const widthMemo = new WeakMap<BreachLevel, Float32Array>()

/**
 * R157 (2): each open nav cell's clear width, metres: the gap between the blocked cells nearest it on either side,
 * (2d - 1) cells for a distance of d cells to the nearest blocked cell's (an 8-way chamfer), plus the agent's radius
 * either side that the blocked cells were grown by. Blocked cells are 0.
 */
export function clearWidths(level: BreachLevel): Float32Array {
  const memo = widthMemo.get(level)
  if (memo) return memo
  const nav = levelNav(level)
  const { cols, rows, blocked } = nav
  const d = new Float32Array(cols * rows)
  for (let k = 0; k < d.length; k++) d[k] = blocked[k] ? 0 : Infinity
  const pass = (k: number, m: number, step: number): void => {
    const via = (d[m] as number) + step
    if (via < (d[k] as number)) d[k] = via
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i
      if (i > 0) pass(k, k - 1, 1)
      if (j > 0) pass(k, k - cols, 1)
      if (i > 0 && j > 0) pass(k, k - cols - 1, Math.SQRT2)
      if (i < cols - 1 && j > 0) pass(k, k - cols + 1, Math.SQRT2)
    }
  }
  for (let j = rows - 1; j >= 0; j--) {
    for (let i = cols - 1; i >= 0; i--) {
      const k = j * cols + i
      if (i < cols - 1) pass(k, k + 1, 1)
      if (j < rows - 1) pass(k, k + cols, 1)
      if (i < cols - 1 && j < rows - 1) pass(k, k + cols + 1, Math.SQRT2)
      if (i > 0 && j < rows - 1) pass(k, k + cols - 1, Math.SQRT2)
    }
  }
  const out = new Float32Array(cols * rows)
  for (let k = 0; k < out.length; k++) out[k] = blocked[k] ? 0 : (2 * (d[k] as number) - 1) * nav.cellSize + 2 * level.geometry.agentRadius
  widthMemo.set(level, out)
  return out
}

/** The nav cells down the field from `from` to its goal (the way the lead names), at most `most` of them. */
export function wayCells(level: BreachLevel, field: Float32Array, from: Vec2, most = 4000): number[] {
  const nav = levelNav(level)
  let k = navIndex(nav, from)
  if (k < 0) return []
  if (!Number.isFinite(field[k] as number)) {
    const open = around(nav, k, 2).filter((m) => Number.isFinite(field[m] as number))
    if (open.length === 0) return []
    k = open.reduce((a, b) => ((field[a] as number) <= (field[b] as number) ? a : b))
  }
  const out = [k]
  for (let i = 0; i < most; i++) {
    let best = k
    for (const m of steps(nav, k)) if ((field[m] as number) < (field[best] as number)) best = m
    if (best === k) break
    k = best
    out.push(k)
  }
  return out
}

/** The middle of a nav cell, world metres. */
export const navCellCentre = (level: BreachLevel, k: number): Vec2 => navCentre(levelNav(level), k)

/** A binary min-heap of cell indices keyed by cost; a cell may sit in it more than once (lazy deletion). */
class MinHeap {
  private idx: Int32Array
  private key: Float32Array
  private size = 0
  private readonly done: Uint8Array
  constructor(n: number) {
    this.idx = new Int32Array(n * 2)
    this.key = new Float32Array(n * 2)
    this.done = new Uint8Array(n)
  }
  push(k: number, cost: number): void {
    if (this.size === this.idx.length) {
      const idx = new Int32Array(this.idx.length * 2)
      idx.set(this.idx)
      const key = new Float32Array(this.key.length * 2)
      key.set(this.key)
      this.idx = idx
      this.key = key
    }
    let c = this.size++
    while (c > 0) {
      const p = (c - 1) >> 1
      if ((this.key[p] as number) <= cost) break
      this.idx[c] = this.idx[p] as number
      this.key[c] = this.key[p] as number
      c = p
    }
    this.idx[c] = k
    this.key[c] = cost
  }
  pop(): number {
    while (this.size > 0) {
      const top = this.idx[0] as number
      const lastI = this.idx[--this.size] as number
      const lastK = this.key[this.size] as number
      let c = 0
      for (;;) {
        const l = 2 * c + 1
        if (l >= this.size) break
        const m = l + 1 < this.size && (this.key[l + 1] as number) < (this.key[l] as number) ? l + 1 : l
        if ((this.key[m] as number) >= lastK) break
        this.idx[c] = this.idx[m] as number
        this.key[c] = this.key[m] as number
        c = m
      }
      this.idx[c] = lastI
      this.key[c] = lastK
      if (this.done[top]) continue
      this.done[top] = 1
      return top
    }
    return -1
  }
}

/** Cost to walk from `from` to the field's goal; Infinity when not joined. */
export function costFrom(level: BreachLevel, field: Float32Array, from: Vec2): number {
  const nav = levelNav(level)
  // R217: from inside a station's hut (its middle is what a way through a station is measured from), from its doorstep.
  const k = navIndex(nav, doorstepOf(level, from) ?? from)
  if (k < 0) return Infinity
  const d = field[k] as number
  if (Number.isFinite(d)) return d
  // Standing in a blocked nav cell (against a wall): take the best neighbour.
  let best = Infinity
  for (const m of around(nav, k, 2)) best = Math.min(best, field[m] as number)
  return best
}

function around(nav: NavGrid, k: number, r: number): number[] {
  const out: number[] = []
  const i0 = k % nav.cols
  const j0 = Math.floor(k / nav.cols)
  for (let j = Math.max(0, j0 - r); j <= Math.min(nav.rows - 1, j0 + r); j++) {
    for (let i = Math.max(0, i0 - r); i <= Math.min(nav.cols - 1, i0 + r); i++) if (i !== i0 || j !== j0) out.push(j * nav.cols + i)
  }
  return out
}

/**
 * 2026-12-23 (playtest one-4: the first animal it met, a triceratops, flicked between two ways every few frames on the spot): a body that
 * brushes round a corner stands for a moment in a cell the grid calls blocked. Sent back to the open cell it came from, it was sent round the corner
 * again a tick later, for as long as it lived. It goes on instead: to the open cell beside it that is farthest down its way and in a straight step's
 * reach. -1: none is. Asked only on a night with heights; the older nights stay as they were to the bit.
 */
function onRound(level: BreachLevel, nav: NavGrid, k: number, from: Vec2, cost: (cell: number) => number): number {
  if (level.heights === undefined) return -1
  for (const r of [1, 2]) {
    let best = -1
    for (const m of around(nav, k, r)) {
      if (nav.blocked[m] || !Number.isFinite(cost(m)) || (best !== -1 && cost(m) >= cost(best))) continue
      const to = sub(navCentre(nav, m), from)
      if (raycast(levelColliders(level), from, to, exact.hypot2(to.x, to.z), (c) => c.blocksMove) === null) best = m
    }
    if (best !== -1) return best
  }
  return -1
}

/** The point to head for next on the way to the field's goal: down the field up to `aheadCells` nav cells, as far as a straight walk reaches. */
export function nextPoint(level: BreachLevel, field: Float32Array, from: Vec2, goal: Vec2, aheadCells: number = BOT.lookaheadNavCells): Vec2 {
  // R217: in a station's hut, solid to the grid, the way is out by its door first.
  const hut = outOfHut(level, from)
  if (hut !== null) return hut
  const nav = levelNav(level)
  let k = navIndex(nav, from)
  if (k < 0) return goal
  if (!Number.isFinite(field[k] as number)) {
    const on = onRound(level, nav, k, from, (m) => field[m] as number)
    if (on !== -1) return navCentre(nav, on)
    // Pressed against a wall, the player's own nav cell is blocked: step out to the nearest open
    // cell, which is on the player's side of the wall, rather than the lowest one, which may not be.
    const reachable = around(nav, k, 2).filter((m) => Number.isFinite(field[m] as number))
    if (reachable.length === 0) return goal
    const d = (m: number): number => distance(navCentre(nav, m), from)
    k = reachable.reduce((a, b) => (d(a) < d(b) || (d(a) === d(b) && (field[a] as number) <= (field[b] as number)) ? a : b))
    return navCentre(nav, k)
  }
  // Down the field, then aim at the farthest of the next few cells the player can walk straight to.
  let aim = navCentre(nav, k)
  for (let step = 0; step < aheadCells; step++) {
    let best = k
    for (const m of steps(nav, k)) if ((field[m] as number) < (field[best] as number)) best = m
    if (best === k) return clearLine(nav, from, goal) ? goal : aim
    k = best
    const centre = navCentre(nav, k)
    if (step > 0 && !clearLine(nav, from, centre)) break
    aim = centre
  }
  return aim
}

/**
 * Round twenty-one (cut.seed4: the big one stood all night between a gate's leaf, a trunk and a relay's case, called to
 * that relay's horn): the point an animal heads for next on its way to `to`, walked over the level's own nav cells in
 * the square `ANIMAL_WAY.localMetres` round `to`, as far down that way as it can walk straight. A goal it cannot get to
 * (inside something solid, or behind a fence with no way round in the square) is walked to the nearest cell of the
 * square it can get to: as near as its way goes. Null when `from` lies outside the square or no cell of it joins.
 * Fields are kept per goal cell and the walker's side, the newest `ANIMAL_WAY.memoMax`.
 */
export function localNextPoint(level: BreachLevel, from: Vec2, to: Vec2): Vec2 | null {
  const nav = levelNav(level)
  const goal = navIndex(nav, to)
  let k = navIndex(nav, from)
  if (goal < 0 || k < 0) return null
  // Pressed against something, its own cell is blocked: the nearest open cell is the side it stands on.
  const own = nav.blocked[k] ? nearestOpen(nav, k, from) : k
  if (own < 0) return null
  const region = nav.region[own] as number
  let byGoal = localMemo.get(level)
  if (!byGoal) {
    byGoal = new Map()
    localMemo.set(level, byGoal)
  }
  const key = `${goal}:${region}`
  let field = byGoal.get(key)
  if (field === undefined) {
    field = localField(nav, goal, Math.ceil((level.heights === undefined ? ANIMAL_WAY.localMetres : ANIMAL_WAY.wideMetres) / nav.cellSize), region)
    if (byGoal.size >= ANIMAL_WAY.memoMax) byGoal.delete(byGoal.keys().next().value as string)
    byGoal.set(key, field)
  }
  if (field === null) return null
  const f = field
  const cost = (m: number): number => {
    const i = (m % nav.cols) - f.i0
    const j = Math.floor(m / nav.cols) - f.j0
    return i < 0 || j < 0 || i >= f.w || j >= f.h ? Infinity : (f.dist[j * f.w + i] as number)
  }
  if (own !== k) {
    const on = onRound(level, nav, k, from, cost)
    return on !== -1 ? navCentre(nav, on) : Number.isFinite(cost(own)) ? navCentre(nav, own) : null
  }
  if (!Number.isFinite(cost(k))) return null
  // A way that runs out of the square is no shorter than this: where the one found inside it is longer, the park's field is asked (step.ts wayRound).
  if (level.heights !== undefined && f.reached && cost(k) > (2 * ANIMAL_WAY.wideMetres - distance(from, to)) / nav.cellSize) return null
  const end = f.reached ? to : navCentre(nav, f.start)
  let aim = navCentre(nav, k)
  for (let step = 0; step < ANIMAL_WAY.lookaheadCells; step++) {
    let best = k
    for (const m of steps(nav, k)) if (cost(m) < cost(best)) best = m
    if (best === k) return clearLine(nav, from, end) ? end : aim
    k = best
    const centre = navCentre(nav, k)
    if (step > 0 && !clearLine(nav, from, centre)) break
    aim = centre
  }
  return aim
}

/** The open nav cell nearest `p` within two cells of its blocked cell `k`, or -1. */
function nearestOpen(nav: NavGrid, k: number, p: Vec2): number {
  const open = around(nav, k, 2).filter((m) => !nav.blocked[m])
  if (open.length === 0) return -1
  const d = (m: number): number => distance(navCentre(nav, m), p)
  return open.reduce((a, b) => (d(b) < d(a) ? b : a))
}

/** A walking-cost field over the square of nav cells within `half` cells of a goal's cell, in that square's own indexing. */
interface LocalField {
  readonly i0: number
  readonly j0: number
  readonly w: number
  readonly h: number
  readonly dist: Float32Array
  /** The nav cell the field runs from: the goal's own, or the nearest of the walker's side to it. */
  readonly start: number
  /** Whether `start` is the goal's own cell. */
  readonly reached: boolean
}

const localMemo = new WeakMap<BreachLevel, Map<string, LocalField | null>>()

/** Dijkstra over the square round `goal` (eight ways, never cutting a blocked corner), from the nearest cell of `region` to it. */
function localField(nav: NavGrid, goal: number, half: number, region: number): LocalField | null {
  const gi = goal % nav.cols
  const gj = Math.floor(goal / nav.cols)
  const i0 = Math.max(0, gi - half)
  const j0 = Math.max(0, gj - half)
  const w = Math.min(nav.cols, gi + half + 1) - i0
  const h = Math.min(nav.rows, gj + half + 1) - j0
  const blocked = (i: number, j: number): boolean => nav.blocked[(j + j0) * nav.cols + i + i0] === 1
  let start = -1
  let bestD = Infinity
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const d = exact.hypot2(i + i0 - gi, j + j0 - gj)
      if (d < bestD && nav.region[(j + j0) * nav.cols + i + i0] === region) {
        start = j * w + i
        bestD = d
      }
    }
  }
  if (start < 0) return null
  const dist = new Float32Array(w * h).fill(Infinity)
  const heap = new MinHeap(w * h)
  dist[start] = 0
  heap.push(start, 0)
  for (;;) {
    const k = heap.pop()
    if (k < 0) break
    const d = dist[k] as number
    const i = k % w
    const j = (k - i) / w
    const west = i > 0 && !blocked(i - 1, j)
    const east = i < w - 1 && !blocked(i + 1, j)
    const north = j > 0 && !blocked(i, j - 1)
    const south = j < h - 1 && !blocked(i, j + 1)
    const relax = (m: number, step: number): void => {
      if (d + step < (dist[m] as number)) {
        dist[m] = d + step
        heap.push(m, d + step)
      }
    }
    if (west) relax(k - 1, 1)
    if (east) relax(k + 1, 1)
    if (north) relax(k - w, 1)
    if (south) relax(k + w, 1)
    if (north && west && !blocked(i - 1, j - 1)) relax(k - w - 1, Math.SQRT2)
    if (north && east && !blocked(i + 1, j - 1)) relax(k - w + 1, Math.SQRT2)
    if (south && west && !blocked(i - 1, j + 1)) relax(k + w - 1, Math.SQRT2)
    if (south && east && !blocked(i + 1, j + 1)) relax(k + w + 1, Math.SQRT2)
  }
  const startNav = (Math.floor(start / w) + j0) * nav.cols + (start % w) + i0
  return { i0, j0, w, h, dist, start: startNav, reached: startNav === goal }
}

/** The cells one move from `k`: four ways, and diagonals only past two open cells (as the field was built). */
function steps(nav: NavGrid, k: number): number[] {
  const { cols, rows, blocked } = nav
  const i = k % cols
  const j = (k - i) / cols
  const west = i > 0 && !blocked[k - 1]
  const east = i < cols - 1 && !blocked[k + 1]
  const north = j > 0 && !blocked[k - cols]
  const south = j < rows - 1 && !blocked[k + cols]
  const out: number[] = []
  if (west) out.push(k - 1)
  if (east) out.push(k + 1)
  if (north) out.push(k - cols)
  if (south) out.push(k + cols)
  if (north && west) out.push(k - cols - 1)
  if (north && east) out.push(k - cols + 1)
  if (south && west) out.push(k + cols - 1)
  if (south && east) out.push(k + cols + 1)
  return out
}

/**
 * Whether every nav cell the segment passes through, after the one it starts in, is open. Every cell is walked
 * (a grid traversal), not samples: found in round fourteen, optimiser 30's night switches on, a line a quarter
 * cell's sample stepped over clipped the corner of a fence's blocked cell, the bot aimed down it, stepped into
 * that cell, turned back out of it, and did so every tick for 57 minutes.
 */
export function clearLine(nav: NavGrid, a: Vec2, b: Vec2): boolean {
  const size = nav.cellSize
  const fx = (a.x - nav.origin.x) / size
  const fz = (a.z - nav.origin.z) / size
  const dx = (b.x - a.x) / size
  const dz = (b.z - a.z) / size
  let i = Math.floor(fx)
  let j = Math.floor(fz)
  const iEnd = Math.floor(fx + dx)
  const jEnd = Math.floor(fz + dz)
  const si = Math.sign(dx)
  const sj = Math.sign(dz)
  // The segment's share at which it next crosses a column's or a row's line, and the share between such lines.
  let ti = si === 0 ? Infinity : ((si > 0 ? i + 1 - fx : fx - i) / Math.abs(dx))
  let tj = sj === 0 ? Infinity : ((sj > 0 ? j + 1 - fz : fz - j) / Math.abs(dz))
  const di = si === 0 ? Infinity : 1 / Math.abs(dx)
  const dj = sj === 0 ? Infinity : 1 / Math.abs(dz)
  const open = (ci: number, cj: number): boolean => ci >= 0 && cj >= 0 && ci < nav.cols && cj < nav.rows && !nav.blocked[cj * nav.cols + ci]
  while (i !== iEnd || j !== jEnd) {
    if (Math.min(ti, tj) > 1) break
    if (Math.abs(ti - tj) < 1e-9) {
      // Through a corner: both cells beside it as well as the one past it.
      if (!open(i + si, j) || !open(i, j + sj)) return false
      i += si
      j += sj
      ti += di
      tj += dj
    } else if (ti < tj) {
      i += si
      ti += di
    } else {
      j += sj
      tj += dj
    }
    if (!open(i, j)) return false
  }
  return true
}
