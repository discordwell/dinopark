/** The ways a person goes through the arches between two zones of an island, along the paving: for the tests and tools that walk there by script. */
import { crossingsOn, type Crossing } from '../areas/crossings.ts'
import type { Isle } from '../areas/state.ts'
import { SQUARE_M, areaSpec, type HeartId } from '../data/areas.ts'
import { SQUARE_CELLS } from '../data/squares.ts'
import { cellOf, isPath, xOf, yOf } from '../frontback/park.ts'

const CELL_M = SQUARE_M / SQUARE_CELLS
export interface Spot { readonly x: number; readonly z: number }
export interface ArchWay {
  readonly arch: Crossing
  /** Places of the island, metres, from the middle of one square of paving to the next: from inside the first zone, under the arch, to as far inside the second. */
  readonly way: readonly Spot[]
}
/** From the square at the arch inward, the longest way there is over so many squares of paving that never comes back beside the line. */
function inward(isle: Pick<Isle, 'areas'>, id: HeartId, cell: number, squares: number, beyond: readonly [number, number]): readonly number[] {
  const { kind } = isle.areas.find((a) => a.id === id)!.site, back = new Map<number, number>([[cell, -1]]), all = [cell]
  let far = cell, most = 0
  const deep = new Map<number, number>([[cell, 0]])
  for (const c of all) {
    // The deepest in, of those as many squares off as he goes.
    const in_ = -((xOf(c) - xOf(cell)) * beyond[0] + (yOf(c) - yOf(cell)) * beyond[1]), at = deep.get(c)! * 100 + in_
    if (at > most) { most = at; far = c }
    if (deep.get(c)! >= squares) continue
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const n = cellOf(xOf(c) + dx, yOf(c) + dy); if (n >= 0 && isPath(kind[n]!) && !back.has(n)) { back.set(n, c); deep.set(n, deep.get(c)! + 1); all.push(n) } }
  }
  const way: number[] = []
  for (let c = far; c >= 0; c = back.get(c)!) way.unshift(c)
  return way
}
/** A square of paving in a zone. */
export interface Paved { readonly id: HeartId; readonly cell: number }
/** The shortest way over his paving from one square to another, through whatever arches lie between, by the middles of its squares, metres of the island; null where there is none. `round`: squares it keeps off. */
export function pavedWay(isle: Pick<Isle, 'areas'>, from: Paved, to: Paved, round: (p: Paved) => boolean = () => false): readonly Spot[] | null {
  const arches = crossingsOn(isle), key = (p: Paved): string => `${p.id}:${p.cell}`, back = new Map<string, Paved | null>([[key(from), null]]), open = [from], site = (id: HeartId) => isle.areas.find((a) => a.id === id)!.site
  for (const p of open) {
    if (p.id === to.id && p.cell === to.cell) {
      const way: Spot[] = []
      for (let q: Paved | null = p; q; q = back.get(key(q))!) {
        const s = areaSpec(q.id), next = back.get(key(q)), arch = next && next.id !== q.id ? arches.find((c) => [c.a, c.b].every((e) => (e.id === q!.id && e.cell === q!.cell) || (e.id === next.id && e.cell === next.cell))) : undefined
        way.unshift({ x: s.x + (xOf(q.cell) + 0.5) * CELL_M, z: s.z + (yOf(q.cell) + 0.5) * CELL_M })
        if (arch) way.unshift(arch.at)
      }
      return way
    }
    const { kind } = site(p.id), on: Paved[] = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([dx, dy]) => ({ id: p.id, cell: cellOf(xOf(p.cell) + dx, yOf(p.cell) + dy) })).filter((q) => q.cell >= 0 && isPath(kind[q.cell]!))
    for (const c of arches) for (const [a, b] of [[c.a, c.b], [c.b, c.a]] as const) if (a.id === p.id && a.cell === p.cell) on.push(b)
    for (const q of on) if (!back.has(key(q)) && !round(q)) { back.set(key(q), p); open.push(q) }
  }
  return null
}
/** Every arch there is, and a way through it over up to `squares` squares of paving to each side. */
export const archWays = (isle: Pick<Isle, 'areas'>, squares = 4): readonly ArchWay[] => crossingsOn(isle).map((arch) => {
  const beyond = arch.down ? [0, 1] as const : [1, 0] as const, mid = (id: HeartId) => (c: number): { x: number; z: number } => { const s = areaSpec(id); return { x: s.x + (xOf(c) + 0.5) * CELL_M, z: s.z + (yOf(c) + 0.5) * CELL_M } }
  return { arch, way: [...inward(isle, arch.a.id, arch.a.cell, squares, beyond).map(mid(arch.a.id)).reverse(), arch.at, ...inward(isle, arch.b.id, arch.b.cell, squares, [-beyond[0], -beyond[1]]).map(mid(arch.b.id))] }
})
