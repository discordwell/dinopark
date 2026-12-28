/** The way his jeep takes over the open range (R444): out of its yard by the gate, round by the places that lie farthest apart, and home by the same gate. Squares only; no drawing. */
import type { Area } from '../../core/areas/state.ts'
import { heartOf } from '../../core/data/areas.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { W, cellOf, xOf, yOf } from '../../core/frontback/park.ts'

export interface Spot { readonly x: number; readonly z: number }
/** Places it goes round by, metres from one point of the way to the next, and metres over which its bends are round. */
const ROUND = 7, POINT = 2, BEND = 11
/** Metres to either side of the arch's middle at which a jeep still clears its posts. */
const ARCH = 5.5
/** What a square of trees costs against one of grass, and how much more one it has been on. */
const WOODS = 5, TWICE = 4

const mid = (c: number): Spot => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })
/** The cheapest way from square to square, over sides and over corners both of whose neighbours are of the range too; empty: there is none. */
function across(cells: ReadonlySet<number>, from: number, to: number, cost: (c: number) => number): number[] {
  const best = new Map([[from, 0]]), before = new Map<number, number>(), open = new Set([from])
  while (open.size) {
    const c = [...open].reduce((a, b) => (best.get(b)! < best.get(a)! ? b : a))
    if (c === to) break
    open.delete(c)
    const x = xOf(c), y = yOf(c)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const n = (y + dy) * W + x + dx
      if (x + dx < 0 || x + dx >= W || !cells.has(n) || (dx && dy && (!cells.has(y * W + x + dx) || !cells.has((y + dy) * W + x)))) continue
      const d = best.get(c)! + Math.hypot(dx, dy) * cost(n)
      if (d < (best.get(n) ?? Infinity) - 1e-9) { best.set(n, d); before.set(n, c); open.add(n) }
    }
  }
  if (!best.has(to)) return []
  const out = [to]
  while (out[0] !== from) out.unshift(before.get(out[0]!)!)
  return out
}

/**
 * Points of the way, `POINT` metres apart, from where it stands in the yard and back. `cells`: the range's own that it can drive on; `shut`: squares where something stood in its way; empty where
 * the range has no gate for jeeps or is too small to go round.
 */
export function jeepWay(area: Pick<Area, 'id' | 'site'>, cells: readonly number[], from: Spot, shut: ReadonlySet<number> = new Set()): readonly Spot[] {
  const gates = (heartOf({ id: area.id }).jeepGate ?? []).map(([x, y]) => cellOf(x, y)), free = new Set(cells.filter((c) => !shut.has(c))), into = gates.filter((c) => free.has(c))
  if (into.length === 0 || free.size < 9) return []
  const cost = (c: number): number => (area.site.terrain[c] === 'forest' ? WOODS : 1), gate = into[0]!, back = into.at(-1)!
  // Those that lie farthest from one another, and then round by them the way of the clock.
  const picked: number[] = [gate], round8 = [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1]
  // Where there is room about it to go on another way than it came.
  const wide = [...free].filter((c) => cost(c) === 1 && round8.filter((d) => free.has(c + d)).length >= 7)
  while (picked.length <= ROUND) {
    const far = wide.map((c) => ({ c, d: Math.min(...picked.map((p) => Math.hypot(xOf(p) - xOf(c), yOf(p) - yOf(c)))) })).reduce((a, b) => (b.d > a.d ? b : a), { c: -1, d: 1.5 })
    if (far.c < 0) break
    picked.push(far.c)
  }
  const cx = picked.reduce((n, c) => n + xOf(c), 0) / picked.length, cy = picked.reduce((n, c) => n + yOf(c), 0) / picked.length, turn = (c: number): number => Math.atan2(yOf(c) - cy, xOf(c) - cx), first = turn(gate)
  const round = picked.slice(1).sort((a, b) => ((turn(a) - first + 4 * Math.PI) % (2 * Math.PI)) - ((turn(b) - first + 4 * Math.PI) % (2 * Math.PI)))
  const squares: number[] = [gate]
  // Not back over the squares it has just come by, or it would turn about on the spot.
  const been = new Set<number>()
  for (const to of [...round, back]) { const leg = across(free, squares.at(-1)!, to, (c) => cost(c) + (been.has(c) ? TWICE : 0)); squares.push(...leg.slice(1)); for (const c of leg.slice(0, -1)) been.add(c) }
  if (squares.length < 6 || squares.at(-1) !== back) return []
  // Under the arch, on that side of it which the range takes in: with one of its two squares outside, a fence goes in from its middle.
  const under = (cs: readonly number[]): number => cs.reduce((n, c) => n + mid(c).x, 0) / cs.length, arch = under(gates)
  const door: Spot = { x: Math.min(arch + ARCH, Math.max(arch - ARCH, under(into))), z: yOf(gates[0]!) * M }, ahead = (d: number): Spot => ({ x: door.x, z: door.z + d })
  // Home round behind its own place, so that it stands as it stood, its nose to the gate.
  const yard = ([[13, 6], [12, -9], [0, -11]] as const).map(([dx, dz]) => ({ x: from.x + dx, z: from.z + dz }))
  const corners: Spot[] = [from, ahead(-16), ahead(-2), ahead(8), ...squares.slice(1, -1).map(mid), ahead(8), ahead(-2), ahead(-16), ...yard, from]
  return rounded(corners)
}

/** The line through these corners, a point every `POINT` metres, its bends round. */
function rounded(corners: readonly Spot[]): Spot[] {
  const long: number[] = [0]
  for (let i = 1; i < corners.length; i++) long.push(long[i - 1]! + Math.hypot(corners[i]!.x - corners[i - 1]!.x, corners[i]!.z - corners[i - 1]!.z))
  const all = long.at(-1)!
  let i = 1
  const at = (s: number): Spot => { while (i > 1 && long[i - 1]! > s) i--; while (i < corners.length - 1 && long[i]! < s) i++; const a = corners[i - 1]!, b = corners[i]!, t = Math.min(1, Math.max(0, (s - long[i - 1]!) / Math.max(1e-9, long[i]! - long[i - 1]!))); return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t } }
  return Array.from({ length: Math.floor(all / POINT) + 1 }, (_, n) => {
    const s = n * POINT, d = Math.min(BEND, s, all - s), ps = [-1, -0.5, 0, 0.5, 1].map((k) => at(s + k * d))
    return { x: ps.reduce((q, p) => q + p.x, 0) / 5, z: ps.reduce((q, p) => q + p.z, 0) / 5 }
  })
}
/** Where one is who has gone `s` metres along such a way, and the way he goes there. */
export function alongWay(way: readonly Spot[], s: number): Spot & { readonly facing: number } {
  const at = (q: number): Spot => { const t = Math.min(way.length - 1, Math.max(0, q / POINT)), i = Math.min(way.length - 2, Math.floor(t)), a = way[i]!, b = way[i + 1]!; return { x: a.x + (b.x - a.x) * (t - i), z: a.z + (b.z - a.z) * (t - i) } }
  const a = at(s - 1.4), b = at(s + 1.4), p = at(s)
  return { ...p, facing: Math.atan2(b.x - a.x, b.z - a.z) }
}
export const wayLong = (way: readonly Spot[]): number => (way.length - 1) * POINT
