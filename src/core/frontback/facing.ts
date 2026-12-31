/**
 * Which way round a thing in hand stands (R312): at every spot the way that works best there, until the player turns it
 * himself. One rule for the zoo and the island: it is fed, its guests see no works, it spoils nothing that stands, it
 * brings most, it costs least, in that order. And how far keepers carry an animal's food, as ground to light.
 */
import { N, cellOf, doorIn, endsOf, squareCells, xOf, yOf, type FbPark, type StaffWay, type Turn } from './park.ts'
import { keeperSteps } from './rules.ts'
import { cachedField } from './actions.ts'
import { waysOffered } from './staffWay.ts'
import { stepsDug } from './ways.ts'

/** What a thing comes to, turned one way at a spot. */
export interface Way {
  readonly turn: Turn
  /** The pens the click leaves fed: its own, or those a yard feeds; for a resort what it looks out on. */
  readonly fed: number
  /** On the island: an animal that is not fed there, or a yard that feeds nobody; and how much the hint would say in red of it that other ground might spare him (areas/faults.ts). */
  readonly idle?: boolean
  readonly faults?: number
  /** On the island: pairs that lay more, or fewer, for it. */
  readonly nests?: number
  /** On the island, where there are nests: 2, it has its mate; 1, there is room for one in its sight; 0, there is none (R364). */
  readonly mate?: number
  /** Guests at its front see no lane, yard or station. */
  readonly clear: boolean
  /** What stands already and would lose its view or its riders by it. */
  readonly spoils: number
  /** Guests a day it brings. */
  readonly guests: number
  readonly priceM: number
}

/** Guests fewer than this, and $M less than this, are no reason to turn. */
const ALIKE = { guests: 0.5, priceM: 0.05 } as const

/** Whether `a` works better than `b`: less than nothing, more than nothing, or alike. First that it does what it is for, then that there is nothing to complain of, and only then how much it does. */
export function better(a: Way, b: Way): number {
  if (a.idle !== b.idle) return a.idle ? -1 : 1
  if ((a.faults ?? 0) !== (b.faults ?? 0)) return (b.faults ?? 0) - (a.faults ?? 0)
  if (a.fed !== b.fed) return a.fed - b.fed
  if ((a.nests ?? 0) !== (b.nests ?? 0)) return (a.nests ?? 0) - (b.nests ?? 0)
  if ((a.mate ?? 0) !== (b.mate ?? 0)) return (a.mate ?? 0) - (b.mate ?? 0)
  if (a.clear !== b.clear) return a.clear ? 1 : -1
  if (a.spoils !== b.spoils) return b.spoils - a.spoils
  if (Math.abs(a.guests - b.guests) > ALIKE.guests) return a.guests - b.guests
  return Math.abs(a.priceM - b.priceM) > ALIKE.priceM ? b.priceM - a.priceM : 0
}
/** The best of these ways round; of two alike the one it has now, so that the hand does not spin. Null when there is none. */
export function bestWay<W extends Way>(ways: readonly W[], now: Turn): W | null {
  let best: W | null = null
  for (const w of [...ways].sort((a, b) => Number(b.turn === now) - Number(a.turn === now))) if (!best || better(w, best) > 0) best = w
  return best
}

const steps = new WeakMap<FbPark, Int16Array>(), BESIDE = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
/** Squares a keeper would walk to each square with the food, if the lane went on to it the way lanes are laid; -1 where none can. */
export function stepsWithFood(park: FbPark): Int16Array {
  let out = steps.get(park)
  if (out) return out
  const { prev, dist } = cachedField(park, 'lane'), had = keeperSteps(park)
  /** From a lane that stands beside a square already: a new one that comes by nearer to the yard than where it set out is a short cut. Told "none", he had nine places for a staff path among tunnels (2026-12-29). */
  const beside = (c: number): number => { let n = Infinity; for (const [x, y] of BESIDE) { const q = cellOf(xOf(c) + x, yOf(c) + y); if (q >= 0 && had[q]! >= 0 && had[q]! < n) n = had[q]! } return n + 1 }
  out = had.slice()
  steps.set(park, out)
  for (let c = 0; c < N; c++) {
    if (out[c]! >= 0 || dist[c] === Infinity) continue
    const way: number[] = []
    let at = c
    while (at >= 0 && out[at]! < 0 && dist[at]! > 0) { way.push(at); at = prev[at]! }
    // A lane no keeper's door is joined to feeds nobody.
    if (at < 0 || out[at]! < 0) continue
    // From one to the next, and under a walk that lies between them as far as that is wide.
    for (let i = way.length - 1, n = out[at]!, from = at; i >= 0; from = way[i--]!) { const c = way[i]!; out[c] = n = Math.min(n + Math.abs(xOf(c) - xOf(from)) + Math.abs(yOf(c) - yOf(from)), beside(c)) }
  }
  return out
}

const dug = new WeakMap<FbPark, Int16Array>()
/** The squares keepers would go with the food to a pen that stood so, up to its fence, over a back area or by a tunnel dug to it; -1 where they could not come. */
export function foodSteps(park: FbPark, corner: number, side: number, turn: Turn, way: StaffWay): number {
  if (way === 'back') { const { back } = endsOf(corner, side, turn); return back >= 0 ? stepsWithFood(park)[back]! : -1 }
  let steps = dug.get(park)
  if (!steps) dug.set(park, (steps = stepsDug(park)))
  return Math.max(-1, steps[doorIn(corner, side, turn)]! - 1)
}

export interface Lit { readonly near: readonly number[]; readonly far: readonly number[] }
/** A thing at a corner, turned a way. */
export type Stand = readonly [corner: number, turn: Turn]
/**
 * The ground a pen of this size covers wherever it fits, square by square: `near` where the hand, pointed at that square,
 * stands it so that keepers bring its food within `reach` squares; `far` where it does not. `at`: how the hand would stand
 * it, pointed at a square, every way round it may choose from there. Whether they come over a staff path or from below is all one to it.
 */
export function litGround(park: FbPark, side: number, reach: number, corners: Iterable<number>, at: (cell: number) => readonly Stand[]): Lit {
  const near: number[] = [], far: number[] = []
  for (const c of new Set([...corners].flatMap((corner) => squareCells(corner, side) ?? []))) {
    const fed = at(c).some(([corner, turn]) => waysOffered().some((way) => { const n = foodSteps(park, corner, side, turn, way); return n >= 0 && n <= reach }))
    ;(fed ? near : far).push(c)
  }
  return { near, far }
}
