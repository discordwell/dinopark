/**
 * What a park's ground gives whoever sits at the screen: its gates and its parts. Nobody builds them. A gate stands wherever a path runs
 * between two solid things and the way round is long; a part is the ground that is nearer to one rail (or to the way in, or to a place on a
 * path far from both) than to any other.
 * Both are functions of the park alone, made once and kept, so that a player finds them where they were.
 */
import { GATES, PARTS } from '../data/control.ts'
import { buildingsOf, doorOf, penEnds, type FbPark } from '../frontback/park.ts'
import { FH, FINE, FW, GROUND, cellMiddle, far, footing, goes, groundOf, lengthOf, middleOf, squareAt, wayTo, type Ground, type Spot } from './ground.ts'

export interface Gate {
  readonly at: Spot
  /** The squares it shuts, and its two posts. */
  readonly line: readonly number[]
  readonly posts: readonly [Spot, Spot]
  /** Metres from one side to the other once it is shut; Infinity where there is no other way. */
  readonly round: number
}

const keptGates = new WeakMap<FbPark, readonly Gate[]>()
export function gatesOf(park: FbPark): readonly Gate[] {
  let out = keptGates.get(park)
  if (!out) keptGates.set(park, (out = foundGates(park)))
  return out
}

/** The squares across a path from one solid thing to another, `dx`, `dy` the way across; null where that is too wide, or runs out of the site. */
function across(g: Ground, i: number, dx: number, dy: number): number[] | null {
  const x = i % FW, y = Math.floor(i / FW), line = [i], most = GATES.wideM / FINE
  for (const side of [1, -1]) for (let k = 1; ; k++) {
    const nx = x + dx * k * side, ny = y + dy * k * side
    if (nx < 0 || ny < 0 || nx >= FW || ny >= FH || !goes(g, 'foot', ny * FW + nx)) break
    if (line.length >= most) return null
    line.push(ny * FW + nx)
  }
  return line.sort((a, b) => a - b)
}
/** The ground with these squares shut. */
export function shutOff(g: Ground, squares: Iterable<number>): Ground {
  const kind = g.kind.slice()
  for (const q of squares) kind[q] = GROUND.rock
  return { ...g, kind }
}

function foundGates(park: FbPark): Gate[] {
  const g = groundOf(park), fronts = park.pens.flatMap((p) => { const { front } = penEnds(p); return front >= 0 ? [cellMiddle(front)] : [] })
  // One line for every stretch of a narrow way: its lines lie side by side, and the first within a square's width of the site stands for them.
  const lines: { readonly at: Spot; readonly line: number[]; readonly dx: number; readonly dy: number }[] = []
  for (let i = 0; i < FW * FH; i++) {
    if (!g.path[i]) continue
    for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
      const line = across(g, i, dx, dy)
      if (!line) continue
      const a = middleOf(line[0]!), b = middleOf(line.at(-1)!), at = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      if (lines.every((o) => far(o.at, at) > PER)) lines.push({ at, line, dx, dy })
    }
  }
  const found: { readonly gate: Gate; readonly worth: number }[] = []
  for (const { at, line, dx, dy } of lines) {
    const step = (side: number): Spot => middleOf(squareAt({ x: at.x + dy * FINE * side, y: at.y + dx * FINE * side })), from = step(-1), to = step(1)
    if (!goes(g, 'foot', squareAt(from)) || !goes(g, 'foot', squareAt(to))) continue
    const way = wayTo(shutOff(g, line), 'foot', from, to), round = way.length ? lengthOf(from, way) : Infinity
    if (round < GATES.roundM) continue
    const half = (line.length * FINE) / 2
    // Of most use where the way round is long and people stand near.
    found.push({ gate: { at, line, round, posts: [{ x: at.x - dx * half, y: at.y - dy * half }, { x: at.x + dx * half, y: at.y + dy * half }] }, worth: Math.min(round, 500) / 100 + fronts.filter((f) => far(f, at) < 120).length })
  }
  const out: Gate[] = []
  for (const { gate } of found.sort((p, q) => q.worth - p.worth || p.gate.line[0]! - q.gate.line[0]!)) if (out.length < GATES.most && out.every((o) => far(o.at, gate.at) >= GATES.apartM)) out.push(gate)
  // In their order over the screen, from the left.
  return out.sort((p, q) => p.at.x - p.at.y - (q.at.x - q.at.y))
}
/** Metres within which narrow lines are one stretch. */
const PER = 24

export interface Part {
  /** Whose rail it is at; empty by the way in, and between. */
  readonly pens: readonly number[]
  /** Where its number stands. */
  readonly at: Spot
  /** Path squares just over its edge. */
  readonly edges: readonly Spot[]
}
export interface Parts {
  readonly parts: readonly Part[]
  /** The part of every square, -1 where nobody walks. */
  readonly of: Int8Array
}

const keptParts = new WeakMap<FbPark, Parts>()
export function partsOf(park: FbPark): Parts {
  let out = keptParts.get(park)
  if (!out) keptParts.set(park, (out = foundParts(park)))
  return out
}
function foundParts(park: FbPark): Parts {
  const g = groundOf(park), of = new Int8Array(FW * FH).fill(-1), steps = new Int32Array(FW * FH).fill(1e9)
  const seeds: { readonly pens: number[]; readonly at: Spot[] }[] = [{ pens: [], at: buildingsOf(park, 'visitorCenter').map((b) => cellMiddle(doorOf(b))) }]
  for (const p of park.pens) {
    const { front } = penEnds(p)
    if (front < 0) continue
    const at = cellMiddle(front), with_ = seeds.find((s) => s.pens.length > 0 && s.at.some((o) => far(o, at) < PARTS.joinsM))
    if (with_) { with_.pens.push(p.id); with_.at.push(at) } else seeds.push({ pens: [p.id], at: [at] })
  }
  /** Every square that is nearer to these than to any before them is part `n`. */
  const spreads = (n: number, at: readonly Spot[]): void => {
    let queue = at.map((s) => squareAt(footing(g, 'foot', s)))
    for (const i of queue) { of[i] = n; steps[i] = 0 }
    while (queue.length) {
      const next: number[] = []
      for (const i of queue) {
        const x = i % FW, y = Math.floor(i / FW)
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const nx = x + dx, ny = y + dy, n_ = ny * FW + nx
          if (nx < 0 || ny < 0 || nx >= FW || ny >= FH || steps[n_]! <= steps[i]! + 1 || !goes(g, 'foot', n_)) continue
          of[n_] = n
          steps[n_] = steps[i]! + 1
          next.push(n_)
        }
      }
      queue = next
    }
  }
  seeds.forEach((s, n) => spreads(n, s.at))
  // No part is so large that one is long in getting out of it: where a path is far from every rail there is another.
  for (;;) {
    let most = -1
    for (let i = 0; i < FW * FH; i++) if (g.path[i] && of[i] !== -1 && (most < 0 || steps[i]! > steps[most]!)) most = i
    if (most < 0 || steps[most]! * FINE <= PARTS.mostM || seeds.length >= 40) break
    seeds.push({ pens: [], at: [middleOf(most)] })
    spreads(seeds.length - 1, [middleOf(most)])
  }
  const parts = seeds.map((s, n): Part => {
    const edges: Spot[] = []
    for (let i = 0; i < FW * FH; i++) {
      if (!g.path[i] || of[i] === n || of[i] === -1) continue
      const x = i % FW, y = Math.floor(i / FW)
      // Two squares over the edge, so that whoever stops there is out of it.
      if (![[2, 0], [-2, 0], [0, 2], [0, -2]].some(([dx, dy]) => { const nx = x + dx!, ny = y + dy!; return nx >= 0 && ny >= 0 && nx < FW && ny < FH && of[ny * FW + nx] === n })) continue
      const at = middleOf(i)
      if (edges.every((o) => far(o, at) > 20)) edges.push(at)
    }
    return { pens: s.pens, at: s.at[0] ?? { x: 0, y: 0 }, edges }
  })
  return { parts, of }
}
/** The part a place is in, or -1. */
export const partAt = (park: FbPark, s: Spot): number => { const { of } = partsOf(park), g = groundOf(park); return of[squareAt(footing(g, 'foot', s))]! }
