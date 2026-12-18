/**
 * Round twelve (R126 (a) and its addition of 12:46Z, "the chevron stands only over the place where E or the
 * door works"; the coordinator's 09:57Z, "the lead points along the way a person can walk, the next bend the
 * rules' nav gives from where the player stands, never as the crow flies through a fence or a wall"): from
 * where you stand, the point to head for on the walk to a place, over the rules' own nav grid (levelNav, the
 * colliders as the rules move you), and whether the place itself is a straight walk away.
 *
 * A place is where something happens: a dead relay's box (within the hand's reach), a station's cell (a door
 * that opens as you step in), the strongpoint's doorway. Its `reach` is how near you must stand.
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { Vec2 } from '../geom/vec2.ts'
import type { NavGrid } from '../geom/nav.ts'
import { levelColliders, levelNav } from '../../level/geometry.ts'
import { raycast } from '../geom/ray.ts'
import { cellOfWorld } from '../ids.ts'
import { WAY } from '../data/look.ts'

export interface Way {
  /** Where to head now, world metres: the place itself when `clear`, else the farthest point down the walk you can walk straight to. */
  readonly toward: Vec2
  /** The place is a straight, open walk from where you stand, or within WAY.nearMetres of you: the V may stand over it. */
  readonly clear: boolean
}

const navIndex = (nav: NavGrid, p: Vec2): number => {
  const i = Math.floor((p.x - nav.origin.x) / nav.cellSize)
  const j = Math.floor((p.z - nav.origin.z) / nav.cellSize)
  return i < 0 || j < 0 || i >= nav.cols || j >= nav.rows ? -1 : j * nav.cols + i
}
const navCentre = (nav: NavGrid, k: number): Vec2 => ({ x: nav.origin.x + ((k % nav.cols) + 0.5) * nav.cellSize, z: nav.origin.z + (Math.floor(k / nav.cols) + 0.5) * nav.cellSize })

/** Whether every nav cell under the segment past the one you stand in, sampled at a quarter cell, is open (a person of the rules' size walks it straight). */
export function clearWalk(nav: NavGrid, a: Vec2, b: Vec2): boolean {
  const n = Math.ceil((Math.hypot(b.x - a.x, b.z - a.z) / nav.cellSize) * 4)
  const own = navIndex(nav, a)
  for (let s = 1; s <= n; s++) {
    const k = navIndex(nav, { x: a.x + ((b.x - a.x) * s) / n, z: a.z + ((b.z - a.z) * s) / n })
    // The cell you stand in is where you already are, though the grid's margin off a wall may call it blocked.
    if (k === own) continue
    if (k < 0 || nav.blocked[k]) return false
  }
  return true
}

/** Close by, where the nav grid's margin is no guide: whether the straight step from `a` to `b` meets nothing that blocks a walk. */
function openStep(level: BreachLevel, a: Vec2, b: Vec2): boolean {
  const d = Math.hypot(b.x - a.x, b.z - a.z)
  return d === 0 || raycast(levelColliders(level), a, { x: b.x - a.x, z: b.z - a.z }, d, (c) => c.blocksMove) === null
}

const weights = new WeakMap<BreachLevel, Float32Array>()

/** Each nav cell's cost to cross: 1 on firm ground, slow ground (off the walk) dearer by WAY.offWalkCost and its slowness. */
function weightsOf(level: BreachLevel, nav: NavGrid): Float32Array {
  const known = weights.get(level)
  if (known) return known
  const weight = new Float32Array(nav.cols * nav.rows)
  for (let k = 0; k < weight.length; k++) {
    const cell = cellOfWorld(navCentre(nav, k), level.cellWorldMetres)
    const speed = cell === null ? 1 : (level.geometry.groundSpeed[cell] ?? 1)
    weight[k] = speed < 1 ? WAY.offWalkCost / speed : 1
  }
  weights.set(level, weight)
  return weight
}

const fields = new WeakMap<BreachLevel, Map<string, Float32Array>>()
const fieldKey = (place: Vec2, reach: number) => `${place.x.toFixed(2)},${place.z.toFixed(2)},${reach}`

/**
 * Walking cost from every nav cell to the open cells within `reach` of `place` (the nearest open cells when none
 * is): eight ways, never cutting a blocked corner, slow ground (off the walk) dearer by WAY.offWalkCost. A level
 * is immutable, so the memo is invisible.
 */
function fieldTo(level: BreachLevel, place: Vec2, reach: number): Float32Array {
  let memo = fields.get(level)
  if (!memo) fields.set(level, (memo = new Map()))
  const key = fieldKey(place, reach)
  const known = memo.get(key)
  if (known) return known
  const nav = levelNav(level)
  const { cols, rows, blocked } = nav
  const n = cols * rows
  const weight = weightsOf(level, nav)
  const dist = new Float32Array(n).fill(Infinity)
  const open: number[] = []
  const r = Math.ceil(reach / nav.cellSize) + 1
  const c0 = navIndex(nav, place)
  for (let grow = 0; open.length === 0 && grow <= 6 && c0 >= 0; grow++) {
    const span = r + grow
    const [ci, cj] = [c0 % cols, Math.floor(c0 / cols)]
    for (let j = Math.max(0, cj - span); j <= Math.min(rows - 1, cj + span); j++)
      for (let i = Math.max(0, ci - span); i <= Math.min(cols - 1, ci + span); i++) {
        const k = j * cols + i
        const c = navCentre(nav, k)
        if (!blocked[k] && Math.hypot(c.x - place.x, c.z - place.z) <= reach + grow * nav.cellSize) open.push(k)
      }
  }
  // A binary min-heap of cells by cost; a cell may sit in it more than once (the later copies are skipped).
  let keys = new Float64Array(1024)
  let cells = new Int32Array(1024)
  let size = 0
  const push = (k: number, d: number) => {
    if (size === keys.length) {
      const [nk, nc] = [new Float64Array(size * 2), new Int32Array(size * 2)]
      nk.set(keys)
      nc.set(cells)
      ;[keys, cells] = [nk, nc]
    }
    let c = size++
    while (c > 0) {
      const p = (c - 1) >> 1
      if (keys[p]! <= d) break
      keys[c] = keys[p]!
      cells[c] = cells[p]!
      c = p
    }
    keys[c] = d
    cells[c] = k
  }
  const pop = (): number => {
    const top = cells[0]!
    const lastD = keys[--size]!
    const lastK = cells[size]!
    let c = 0
    for (;;) {
      const l = 2 * c + 1
      if (l >= size) break
      const m = l + 1 < size && keys[l + 1]! < keys[l]! ? l + 1 : l
      if (keys[m]! >= lastD) break
      keys[c] = keys[m]!
      cells[c] = cells[m]!
      c = m
    }
    keys[c] = lastD
    cells[c] = lastK
    return top
  }
  for (const k of open) {
    dist[k] = 0
    push(k, 0)
  }
  const done = new Uint8Array(n)
  while (size > 0) {
    const k = pop()
    if (done[k]) continue
    done[k] = 1
    const d = dist[k]!
    const i = k % cols
    const j = (k - i) / cols
    const west = i > 0 && !blocked[k - 1]
    const east = i < cols - 1 && !blocked[k + 1]
    const north = j > 0 && !blocked[k - cols]
    const south = j < rows - 1 && !blocked[k + cols]
    const relax = (m: number, step: number) => {
      const nd = d + step * ((weight[m]! + weight[k]!) / 2)
      if (nd < dist[m]!) {
        dist[m] = nd
        push(m, nd)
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
  memo.set(key, dist)
  return dist
}

/** Makes the field to a place now if it is not made yet (firstPersonView.ts warmLeads); whether it made one. */
export function warmWay(level: BreachLevel, place: Vec2, reach: number): boolean {
  if (fields.get(level)?.has(fieldKey(place, reach))) return false
  // The nav grid and its weights first, a view of their own.
  if (!weights.has(level)) {
    weightsOf(level, levelNav(level))
    return true
  }
  fieldTo(level, place, reach)
  return true
}

/** The open cells one move from `k`, eight ways, a diagonal only past two open cells. */
function steps(nav: NavGrid, k: number): number[] {
  const { cols, rows, blocked } = nav
  const i = k % cols
  const j = (k - i) / cols
  const w = i > 0 && !blocked[k - 1]
  const e = i < cols - 1 && !blocked[k + 1]
  const nn = j > 0 && !blocked[k - cols]
  const s = j < rows - 1 && !blocked[k + cols]
  const out: number[] = []
  if (w) out.push(k - 1)
  if (e) out.push(k + 1)
  if (nn) out.push(k - cols)
  if (s) out.push(k + cols)
  if (nn && w && !blocked[k - cols - 1]) out.push(k - cols - 1)
  if (nn && e && !blocked[k - cols + 1]) out.push(k - cols + 1)
  if (s && w && !blocked[k + cols - 1]) out.push(k + cols - 1)
  if (s && e && !blocked[k + cols + 1]) out.push(k + cols + 1)
  return out
}

/**
 * The way from `from` to the place at `place` (stand within `reach` metres of it): the place itself when you
 * can walk straight to where you would stand there or are within WAY.nearMetres of it, else the farthest point down the walk (at most
 * WAY.lookaheadMetres on) that you can walk straight to.
 */
export function wayTo(level: BreachLevel, from: Vec2, place: Vec2, reach: number): Way {
  const nav = levelNav(level)
  const off = Math.hypot(from.x - place.x, from.z - place.z)
  // Where you would stand: on the line from the place to you, at the reach.
  const stand = off <= reach ? from : { x: place.x + ((from.x - place.x) * reach) / off, z: place.z + ((from.z - place.z) * reach) / off }
  // Round fourteen (WAY.nearMetres): near the place the lead stands over it and leaves the way round to you.
  if (off <= reach || off <= WAY.nearMetres || clearWalk(nav, from, stand)) return { toward: place, clear: true }
  const field = fieldTo(level, place, reach)
  let k = navIndex(nav, from)
  if (k < 0) return { toward: place, clear: false }
  if (!Number.isFinite(field[k]!)) {
    // Close by a wall your own nav cell is blocked (the grid keeps a margin off every collider): go on from the open
    // cell round you that is furthest down the way.
    const [ci, cj] = [k % nav.cols, Math.floor(k / nav.cols)]
    let best = -1
    for (let j = cj - 2; j <= cj + 2; j++)
      for (let i = ci - 2; i <= ci + 2; i++) {
        const m = j * nav.cols + i
        if (i >= 0 && j >= 0 && i < nav.cols && j < nav.rows && Number.isFinite(field[m]!) && (best < 0 || field[m]! < field[best]!) && openStep(level, from, navCentre(nav, m))) best = m
      }
    if (best < 0) return { toward: place, clear: false }
    k = best
  }
  let aim = navCentre(nav, k)
  for (let step = 0; step < WAY.lookaheadMetres / nav.cellSize; step++) {
    let best = k
    for (const m of steps(nav, k)) if (field[m]! < field[best]!) best = m
    if (best === k) break
    k = best
    const centre = navCentre(nav, k)
    // Round a corner close by, the way's next metres: a point a step or two off would swing the arrow with every step.
    const near = Math.hypot(centre.x - from.x, centre.z - from.z) < WAY.nearestMetres
    if (near ? !openStep(level, from, centre) : step > 0 && !clearWalk(nav, from, centre)) break
    aim = centre
  }
  return { toward: aim, clear: false }
}
