/**
 * Where a line's cabins are at a moment (R288). They go by the clock alone and hold no state of their own: the same tick
 * gives the same cabins on every machine, in the rules (who gets on, running/ride.ts) and on the screen.
 */
import { LINE_CABINS } from '../data/gondola.ts'
import { ropeOf, type Rope } from './line.ts'
import type { FbLine, FbPark } from './park.ts'

/** One leg of a cabin's round: a stand at a station, or the way from one to the next. */
export interface Leg {
  readonly from: number
  readonly to: number
  /** The post it stands at; null while it goes. */
  readonly stand: number | null
  /** Squares along the cable where the leg begins and ends; equal while it stands. */
  readonly s0: number
  readonly s1: number
  /** 1 on the way out, -1 on the way home. */
  readonly way: 1 | -1
  /** It stands where the line ends, and turns round the wheel there. */
  readonly turns: boolean
}
export interface Round { readonly rope: Rope; readonly legs: readonly Leg[]; readonly ticks: number }

type Runs = Pick<FbLine, 'posts' | 'ring' | 'cabins'>
export function roundOf(park: Pick<FbPark, 'terrain'>, line: Pick<FbLine, 'posts' | 'ring'>): Round {
  const rope = ropeOf(park, line)
  const stops = line.posts.flatMap((p, i) => (p.what === 'station' ? [{ post: i, s: i === 0 ? 0 : i < rope.spans.length ? rope.spans[i]!.s : rope.long }] : []))
  const legs: Leg[] = []
  let t = 0
  const stand = (stop: (typeof stops)[number], way: 1 | -1, turns: boolean): void => { legs.push({ from: t, to: t + LINE_CABINS.standTicks, stand: stop.post, s0: stop.s, s1: stop.s, way, turns }); t += LINE_CABINS.standTicks }
  const go = (s0: number, s1: number, way: 1 | -1): void => { const ticks = Math.max(1, Math.round(Math.abs(s1 - s0) * LINE_CABINS.ticksACell)); legs.push({ from: t, to: t + ticks, stand: null, s0, s1, way, turns: false }); t += ticks }
  if (line.ring) stops.forEach((a, i) => { stand(a, 1, false); go(a.s, stops[i + 1]?.s ?? rope.long, 1) })
  else {
    const last = stops.length - 1
    for (let i = 0; i < last; i++) { stand(stops[i]!, 1, i === 0); go(stops[i]!.s, stops[i + 1]!.s, 1) }
    for (let i = last; i > 0; i--) { stand(stops[i]!, -1, i === last); go(stops[i]!.s, stops[i - 1]!.s, -1) }
  }
  return { rope, legs, ticks: Math.max(1, t) }
}

const rounds = new WeakMap<FbLine, Round>()
/** `roundOf` a standing line, remembered: its ground never changes under it. */
export function roundFor(park: Pick<FbPark, 'terrain'>, line: FbLine): Round {
  let r = rounds.get(line)
  if (!r) rounds.set(line, (r = roundOf(park, line)))
  return r
}

export interface CabinAt {
  readonly leg: number
  readonly s: number
  readonly way: 1 | -1
  readonly stand: number | null
  readonly turns: boolean
  /** How far through the leg it is, 0 to 1. */
  readonly t: number
  /** Ticks since the leg began. */
  readonly into: number
}
/** Cabin `k` of a line at `clock` (ticks the cable has run; fractions for the screen between ticks). They keep even distances. */
export function cabinAt(round: Round, line: Pick<Runs, 'cabins'>, k: number, clock: number): CabinAt {
  const at = (((clock + (k * round.ticks) / line.cabins) % round.ticks) + round.ticks) % round.ticks
  let i = round.legs.length - 1
  while (i > 0 && round.legs[i]!.from > at) i--
  const leg = round.legs[i]!, into = at - leg.from, t = Math.min(1, into / Math.max(1e-9, leg.to - leg.from))
  return { leg: i, s: leg.s0 + (leg.s1 - leg.s0) * t, way: leg.way, stand: leg.stand, turns: leg.turns, t, into }
}
