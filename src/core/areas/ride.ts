/**
 * The stables' riding loop (R252): a way the player draws out of one gate and home by the other. What it passes makes
 * its worth: each different sight within RIDE.sightCells counts once, a short loop is a short ride, and each place a
 * path or a lane crosses it takes some of its riders. Animals the grooms can reach carry them, so many a day each.
 */
import { RIDE, heartOf, type Hearted } from '../data/areas.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { along, type Genes } from '../data/genes.ts'
import { KIND, N, cellOf, cheb, isLane, isPath, isSolid, sideOf, xOf, yOf } from '../frontback/park.ts'
import { fedFrom, stepsTo } from '../frontback/rules.ts'
import { beside } from './range.ts'
import type { Area } from './state.ts'

export interface RideGates { readonly out: number; readonly home: number }
export function rideGates(area: Hearted): RideGates | null {
  const r = heartOf(area).ride
  return r ? { out: cellOf(r.out[0], r.out[1]), home: cellOf(r.in[0], r.in[1]) } : null
}

/** Cells a loop may not enter: a ridge, a pen, a range, a building. It crosses paths, lanes and shallow water. */
const shut = (area: Area, c: number): boolean => area.site.terrain[c] === 'ridge' || isSolid(area.site.kind[c]!)

/**
 * The square a pointer means while a loop is drawn. On an arch or the yard behind it, that arch: the one it begins at while nothing is drawn ("No way through" was said on the ring round it,
 * 2026-12-29), else the arch home. On open ground by the arch home it is a stretch like any other: it had closed by itself a square before the arch, and took $1.7M (d 15 of the fifth jobs, 2026-12-30).
 */
export function rideAim(area: Area, line: readonly number[], at: number): number {
  const g = rideGates(area)
  if (!g || at < 0) return at
  const by = (gate: number): boolean => cheb(at, gate) <= 2, stands = shut(area, at)
  if (line.length <= 1 && stands && by(g.out) && cheb(at, g.out) <= cheb(at, g.home)) return g.out
  if (!by(g.home) || at === g.home) return at
  return stands ? g.home : at
}

/** What a trail costs that runs so, $M: only squares it did not have are paid for (acts.ts). */
export const rideM = (area: Area, line: readonly number[]): number => { const had = new Set(area.ride ?? []); return line.filter((c) => !had.has(c)).length * RIDE.cellM }
/** And one that is only begun, brought home the shortest way from where it is; null where none is left. No trail is shorter than `RIDE.least`. */
export function rideHomeM(area: Area, line: readonly number[]): number | null {
  const g = rideGates(area), home = g && (line.at(-1) === g.home ? [] : rideOn(area, line, g.home))
  return home === null ? null : Math.max(RIDE.least * RIDE.cellM - rideM(area, []), rideM(area, [...line, ...home]) + Math.max(0, RIDE.least - line.length - home.length) * RIDE.cellM)
}

/** Whether with this line drawn no way is left to the arch home. Of one that is not begun, or has come home, never. */
export function shutsHome(area: Area, line: readonly number[]): boolean {
  const g = rideGates(area)
  return g !== null && line.length > 1 && line.at(-1) !== g.home && rideOn(area, line, g.home) === null
}

/** Where the line finds no way to `to`: whether it is the line itself that is in the way. */
export const inOwnWay = (area: Area, line: readonly number[], to: number): boolean => line.length > 1 && rideOn(area, line.slice(-1), to) !== null

/**
 * The way from the line's end to `to`: the shortest that goes round what stands and round the line itself, turning
 * little and keeping off paths and lanes where it can. Null when there is none.
 */
export function rideOn(area: Area, line: readonly number[], to: number): number[] | null {
  const from = line[line.length - 1]
  const gates = rideGates(area)
  if (from === undefined || !gates || to < 0 || shut(area, to) || line.includes(to)) return null
  const own = new Set(line)
  const cost = new Float64Array(N).fill(Infinity)
  const prev = new Int32Array(N).fill(-1)
  const done = new Uint8Array(N)
  cost[from] = 0
  for (;;) {
    let at = -1
    for (let c = 0; c < N; c++) if (!done[c] && cost[c]! < Infinity && (at < 0 || cost[c]! < cost[at]!)) at = c
    if (at < 0 || at === to) break
    done[at] = 1
    for (const n of beside(at)) {
      if (done[n] || own.has(n) || shut(area, n) || (n === gates.home && to !== gates.home)) continue
      const k = area.site.kind[n]!
      const turn = prev[at]! >= 0 && n - at !== at - prev[at]! ? 0.05 : 0
      const c = cost[at]! + 1 + turn + (k !== KIND.free ? 3 : 0) + (area.site.terrain[n] === 'water' ? 1 : 0)
      if (c < cost[n]! - 1e-9) { cost[n] = c; prev[n] = at }
    }
  }
  if (cost[to] === Infinity) return null
  const out: number[] = []
  for (let c = to; c !== from; c = prev[c]!) out.push(c)
  return out.reverse()
}

/** Whether a press on this square takes hold of the line's end, to pull it along: on it or right beside it, and before anything is drawn on the arch it begins at or the yard behind that. */
export function holdsEnd(area: Area, line: readonly number[], at: number): boolean {
  const end = line.at(-1)
  return end !== undefined && at >= 0 && (cheb(at, end) <= 1 || (line.length <= 1 && rideAim(area, line, at) === end))
}
/**
 * The line with its end pulled to a square: on to there by the way a click would lay, or, where it has been already, back to there. It stays as it is where no way leads, and at the arch home,
 * from which it only goes back. A pull from the red arch had moved the map, as if nothing had been taken hold of (2026-12-29).
 */
export function ridePulled(area: Area, line: readonly number[], at: number): readonly number[] {
  const been = line.indexOf(at)
  if (been >= 0) return been === line.length - 1 ? line : line.slice(0, been + 1)
  if (at < 0 || line.at(-1) === rideGates(area)?.home) return line
  const aim = rideAim(area, line, at), on = aim === line.at(-1) ? null : rideOn(area, line, aim)
  return on === null ? line : [...line, ...on]
}

/** A line is a loop: it begins at the gate out, ends at the gate home, runs from cell to cell and never over itself. */
export function isLoop(area: Area, line: readonly number[]): boolean {
  const g = rideGates(area)
  if (!g || line.length < 2 || line[0] !== g.out || line[line.length - 1] !== g.home) return false
  if (new Set(line).size !== line.length) return false
  return line.every((c, i) => !shut(area, c) && (i === 0 || beside(line[i - 1]!).includes(c)))
}

export type Sight = SpeciesId | 'herd' | 'hunt' | 'water' | 'woods' | 'rocks'
export interface SightSeen { readonly sight: Sight; readonly cell: number }

/** What a line passes, each once, in the order it comes to them, with the cell it is seen at. */
export function sightsOf(area: Area, line: readonly number[]): SightSeen[] {
  const out: SightSeen[] = []
  const have = new Set<Sight>()
  const add = (sight: Sight, cell: number): void => { if (!have.has(sight)) { have.add(sight); out.push({ sight, cell }) } }
  const r = RIDE.sightCells
  const animals = new Map<number, Sight>()
  for (const p of area.site.pens) animals.set(p.id, p.species)
  for (const g of area.ranges) {
    if (g.prey) animals.set(g.id, 'herd')
    if (g.pack && (g.pack.n >= 2 || !g.prey)) animals.set(g.id, 'hunt')
  }
  for (const c of line) {
    for (let y = yOf(c) - r; y <= yOf(c) + r; y++) {
      for (let x = xOf(c) - r; x <= xOf(c) + r; x++) {
        const n = cellOf(x, y)
        if (n < 0) continue
        const t = area.site.terrain[n]
        // Woods and rocks are seen from beside them; an animal and water from a cell further off.
        if (t === 'water') add('water', n)
        if (cheb(n, c) <= 1 && t === 'forest') add('woods', n)
        if (cheb(n, c) <= 1 && t === 'ridge') add('rocks', n)
        if (area.site.kind[n] === KIND.pen) {
          const a = animals.get(area.site.owner[n]!)
          if (a) add(a, n)
          const range = area.ranges.find((q) => q.id === area.site.owner[n])
          if (range?.prey && range.pack) add('herd', n)
        }
      }
    }
  }
  return out
}

export interface RideReading {
  readonly cells: number
  readonly sights: readonly SightSeen[]
  readonly crossings: number
  /** The squares of it that a path or a staff path crosses. */
  readonly crossed: readonly number[]
  /** Riders a day who want it, and the most the saddled animals carry. */
  readonly wanted: number
  readonly saddles: number
  /** The pens whose animals the grooms can reach, by id. */
  readonly saddled: readonly number[]
  readonly feeM: number
}

/** What an animal carries of what the usual one of its kind does: more riders for a gentle one and for a big one, none for a fierce one (R290). */
export const carriesOf = (g: Genes | undefined): number => (along(g, 'temper') === 2 ? 0 : 1 + RIDE.gentle * -Math.min(0, along(g, 'temper')) / 2 + (RIDE.big * along(g, 'size')) / 2)

/** The animals the grooms reach along the lanes, and the riders they carry a day. */
export function saddlesOf(area: Area): { readonly pens: readonly number[]; readonly riders: number } {
  if (!heartOf(area).ride) return { pens: [], riders: 0 }
  const fed = fedFrom(area.site)
  let riders = 0
  const pens: number[] = []
  for (const p of area.site.pens) {
    const carries = Math.round((RIDE.saddles[p.species] ?? 0) * carriesOf(p.genes)), steps = stepsTo(fed, p)
    if (carries <= 0 || steps < 0 || steps > RIDE.reach) continue
    pens.push(p.id)
    riders += carries
  }
  return { pens, riders }
}

/** What its crossings leave of those who want to ride. */
const crossedShare = (crossings: number): number => Math.max(0.2, 1 - RIDE.crossing * crossings)
/**
 * The share of its riders that a trail loses by its crossings, or by so many more; 0 while the animals carry no more than come all the same: "24% fewer riders" stood over a longer trail of which nobody was lost, and he gave up $6M for it
 * (2027-01-02). Of one that is not ridden yet what they would cost.
 */
export function crossingsCost({ crossings, wanted, saddles }: Pick<RideReading, 'crossings' | 'wanted' | 'saddles'>, more?: number): number {
  const [was, is] = more === undefined ? [1, crossedShare(crossings)] : [crossedShare(crossings), crossedShare(crossings + more)], all = wanted / crossedShare(crossings), rode = Math.min(all * was, saddles)
  return 1 - (rode > 0 ? Math.min(all * is, saddles) / rode : is / was)
}
/** A loop, or the line drawn so far, read. */
export function readRide(area: Area, line: readonly number[]): RideReading {
  const sights = sightsOf(area, line)
  const crossed = line.filter((c) => isPath(area.site.kind[c]!) || isLane(area.site.kind[c]!)), crossings = crossed.length
  const n = Math.min(sights.length, RIDE.sightsMost)
  const long = Math.min(1, Math.max(0, (line.length - RIDE.least / 2) / (RIDE.full - RIDE.least / 2)))
  const wanted = line.length < RIDE.least ? 0 : (RIDE.base + RIDE.sight * n) * (0.4 + 0.6 * long) * crossedShare(crossings)
  const s = saddlesOf(area)
  return { cells: line.length, sights, crossings, crossed, wanted, saddles: s.riders, saddled: s.pens, feeM: RIDE.feeM + RIDE.sightFeeM * n }
}
export const penSpan = (species: SpeciesId): number => sideOf(species)
