/**
 * The cliffs' net (R275): hung between masts, each on a rock, it covers every square inside the outline of them all.
 * What it covers is the pteranodons' air: how many it holds, and what they are seen to do in it, which is what the
 * ground below gives them (a rock face to hang on, water to dive for, a long way to glide). It is safe and dark under
 * it: nothing gets out and guests see little; no resort and no range stands there. Guests watch from lookouts beside
 * it, and a square of net two lookouts see counts once. So the net and all that is not the net want the same ground.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { NET, heartOf, type Hearted } from '../data/areas.ts'
import { N, cellOf, endsOf, isPath, sideOf, squareCells, xOf, yOf, type Turn } from '../frontback/park.ts'
import * as exact from '../geom/exactMath.ts'
import type { Area, Lookout } from './state.ts'

const turnOf = (o: number, a: number, b: number): number => (xOf(a) - xOf(o)) * (yOf(b) - yOf(o)) - (yOf(a) - yOf(o)) * (xOf(b) - xOf(o))

/** The masts at the corners of the outline round all of them, in order round it. Whole numbers only. */
export function outlineOf(masts: readonly number[]): number[] {
  const s = [...new Set(masts)].sort((a, b) => xOf(a) - xOf(b) || yOf(a) - yOf(b))
  const half = (list: readonly number[]): number[] => {
    const out: number[] = []
    for (const c of list) { while (out.length > 1 && turnOf(out[out.length - 2]!, out[out.length - 1]!, c) <= 0) out.pop(); out.push(c) }
    return out.slice(0, -1)
  }
  return [...half(s), ...half([...s].reverse())]
}

const covers = new Map<string, readonly number[]>()
/** Every square under the net: those whose middle lies inside the outline or on it. Kept by the masts' places. */
export function coveredBy(masts: readonly number[]): readonly number[] {
  const key = [...masts].sort((a, b) => a - b).join()
  let out = covers.get(key)
  if (!out) {
    const line = outlineOf(masts)
    out = line.length < 3 ? [] : Array.from({ length: N }, (_, c) => c).filter((c) => line.every((a, i) => turnOf(a, line[(i + 1) % line.length]!, c) >= 0))
    if (covers.size > 400) covers.clear()
    covers.set(key, out)
  }
  return out
}
const shades = new WeakMap<Area, Uint8Array>()
/** 1 on each square under the area's net. */
export function shadeOf(area: Area): Uint8Array {
  let out = shades.get(area)
  if (!out) { out = new Uint8Array(N); if (area.sky) for (const c of coveredBy(area.sky.masts)) out[c] = 1; shades.set(area, out) }
  return out
}

/** The longest straight way through the air under the net, in squares, tip to tip. */
export function flightOf(masts: readonly number[]): number {
  const line = outlineOf(masts)
  let most = 0
  for (const a of line) for (const b of line) most = Math.max(most, exact.hypot2(xOf(a) - xOf(b), yOf(a) - yOf(b)))
  return most
}

export const roomOf = (masts: readonly number[]): number => Math.min(NET.flyersMost, Math.floor(coveredBy(masts).length / NET.room))
export const givenMasts = (area: Hearted): readonly number[] => (heartOf(area).net?.masts ?? []).map(([x, y]) => cellOf(x, y))

/** Rock a mast may stand on: a ridge square with no mast on it or beside it. */
export const takesMast = (area: Area, c: number): boolean =>
  c >= 0 && !!area.sky && area.site.terrain[c] === 'ridge' && !area.sky.masts.some((m) => Math.abs(xOf(m) - xOf(c)) <= 1 && Math.abs(yOf(m) - yOf(c)) <= 1)
/** Squares from the nearest mast, straight: the rope reaches NET.reach. */
export const ropeTo = (masts: readonly number[], c: number): number => Math.min(...masts.map((m) => exact.hypot2(xOf(m) - xOf(c), yOf(m) - yOf(c))))

/** The rocks a next mast could be set on now. */
export const rocksInReach = (area: Area): readonly number[] => Array.from({ length: N }, (_, c) => c).filter((c) => takesMast(area, c) && ropeTo(area.sky!.masts, c) <= NET.reach)

/** What `n` pteranodons count for: past NET.full each counts for less. */
export const birdsWorth = (n: number): number => Math.min(n, NET.full) + Math.max(0, n - NET.full) * NET.moreCount

/** What guests see them do. Each is seen once, whatever number of lookouts see it. */
export type Show = 'circle' | 'hang' | 'dive' | 'glide' | 'flock'
export const SHOWS: readonly Show[] = ['circle', 'hang', 'dive', 'glide', 'flock']

const FACING: Readonly<Record<Turn, readonly [number, number]>> = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }
/** The ground a lookout looks over: a fan before it, one square wider to each side for each square further off. */
export function fanOf(l: Pick<Lookout, 'corner' | 'turn'>): number[] {
  const side = NET.lookoutSide, [ox, oy] = FACING[l.turn], x0 = xOf(l.corner), y0 = yOf(l.corner), out: number[] = []
  for (let d = 1; d <= NET.sees; d++) {
    for (let k = -d; k < side + d; k++) {
      const c = ox === 0 ? cellOf(x0 + k, oy < 0 ? y0 - d : y0 + side - 1 + d) : cellOf(ox < 0 ? x0 - d : x0 + side - 1 + d, y0 + k)
      if (c >= 0) out.push(c)
    }
  }
  return out
}
/** Where its stairs come down: guests come up behind it. */
export const stairOf = (l: Pick<Lookout, 'corner' | 'turn'>): number => endsOf(l.corner, NET.lookoutSide, l.turn).back
export const lookoutCells = (l: Pick<Lookout, 'corner'>): readonly number[] => squareCells(l.corner, NET.lookoutSide) ?? []

export interface LookoutReading {
  readonly lookout: Lookout
  /** Squares of net it sees, and those of them no lookout before it sees. */
  readonly sees: readonly number[]
  readonly fresh: number
  /** It stands under the net now, and sees rope. */
  readonly under: boolean
  readonly joined: boolean
}
export interface SkyReading {
  readonly cells: readonly number[]
  /** Pteranodons it holds. */
  readonly room: number
  readonly flight: number
  readonly lookouts: readonly LookoutReading[]
  /** The share of the net somebody can see. */
  readonly seen: number
  readonly shows: readonly Show[]
  /** Water lies under it, whether or not a lookout sees it. */
  readonly water: boolean
  readonly wanted: number
  readonly feeM: number
  /** Pens under it. */
  readonly pens: readonly { readonly id: number; readonly species: SpeciesId }[]
}

/** Those of its lookouts that nobody comes for: no path reaches them, or they see nothing that another does not. */
export const idleLookouts = (sky: Pick<SkyReading, 'lookouts'>): readonly LookoutReading[] => sky.lookouts.filter((l) => !l.joined || l.fresh === 0)
export function readSky(area: Area): SkyReading | null {
  const { sky, site } = area
  if (!sky) return null
  const shade = shadeOf(area), cells = coveredBy(sky.masts), flight = flightOf(sky.masts)
  const had = new Uint8Array(N)
  let seenN = 0
  const lookouts = sky.lookouts.map((l): LookoutReading => {
    const stair = stairOf(l), under = lookoutCells(l).some((c) => shade[c]), joined = stair >= 0 && isPath(site.kind[stair]!)
    const sees = under || !joined ? [] : fanOf(l).filter((c) => shade[c])
    let fresh = 0
    for (const c of sees) if (!had[c]) { had[c] = 1; fresh++ }
    seenN += fresh
    return { lookout: l, sees, fresh, under, joined }
  })
  const seen = cells.length ? seenN / cells.length : 0, n = sky.flyers.length
  // Rock to hang on: a rock's face in the net that no mast stands on, or the gorge's own ledges.
  const gorge = new Set(heartOf(area).pieces.filter((p) => p.what === 'gorge').flatMap((p) => Array.from({ length: p.w * p.d }, (_, i) => cellOf(p.x + (i % p.w), p.y + Math.floor(i / p.w)))))
  const shows = n === 0 || seenN === 0 ? [] : SHOWS.filter((s) => s === 'circle' || (s === 'glide' && flight >= NET.glide) || (s === 'flock' && n >= NET.flock)
    || (s === 'hang' && cells.some((c) => had[c] && (gorge.has(c) || (site.terrain[c] === 'ridge' && !sky.masts.includes(c)))))
    || (s === 'dive' && cells.some((c) => had[c] && site.terrain[c] === 'water')))
  return {
    cells, room: roomOf(sky.masts), flight, lookouts, seen, shows, water: cells.some((c) => site.terrain[c] === 'water'),
    wanted: birdsWorth(n) * seen * (NET.draw + NET.showDraw * shows.length), feeM: NET.feeM + NET.showFeeM * shows.length,
    pens: site.pens.filter((p) => squareCells(p.corner, sideOf(p))!.some((c) => shade[c])).map((p) => ({ id: p.id, species: p.species })),
  }
}
