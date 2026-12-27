/**
 * The gates a park has by itself: nobody builds them. One stands wherever a path runs between two solid things and the way round is long. A
 * function of the park alone, made once and kept, so that a player finds them where they were.
 */
import { GATES } from '../data/control.ts'
import { penEnds, type FbPark } from '../frontback/park.ts'
import { FH, FINE, FW, GROUND, cellMiddle, far, goes, groundOf, lengthOf, middleOf, squareAt, wayTo, type Ground, type Spot } from './ground.ts'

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

