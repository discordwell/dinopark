/**
 * Storms, for the zoo and for the island alike: when the next one is told, whose fence fails in it, and when it is over (data/storm.ts). The zoo keeps its own in `Run.storms`
 * (running/escapes.ts), the island in `Isle.storms` (areas/escapes.ts); each says here where a storm can be now and how soon.
 */
import type { HeartId } from '../data/areas.ts'
import { MONTH_TICKS } from '../data/breaks.ts'
import { STORM } from '../data/storm.ts'
import { penById } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { STEP_TICKS, owedOf, reckoned, stirsOf, ticksTo, type Goes, type Herd, type Next } from './unrest.ts'

/** Where the current fails, and who gets out there. */
export interface Fails { readonly pen: number; /** Its zone; absent in the zoo. */ readonly area?: HeartId | undefined }
/** One that is told. */
export interface Storm extends Fails {
  /** The tick it begins at, and the one since which that animal has been named. */
  readonly on: number
  readonly told: number
  /** It is out. */
  readonly went?: true | undefined
  /** He closes the zone for it. */
  readonly shut?: true | undefined
}
/** How many there have been, the tick from which the next one is counted, and the one that is told. */
export interface Storms { readonly n: number; readonly since: number; readonly now?: Storm | undefined }

const ticks = (months: number): number => Math.round(months * MONTH_TICKS)
/** The tick the next one is to begin at. */
export const nextStorm = (seed: number, { n, since }: Storms): number => since + ticks(STORM.apart + createRng(seed).fork(`storm:${n}`).next() * 2 * (STORM.every - STORM.apart))
const ends = (s: Storm): number => s.on + ticks(STORM.lasts)
/** The tick at which its animal is out. */
export const goesAt = (s: Storm): number => s.on + ticks(STORM.lasts * STORM.goes)
export const isStorming = (s: Storm | undefined, tick: number): boolean => s !== undefined && tick >= s.on && tick < ends(s)
/** The zone it is told for is closed just now: nobody goes in, and whoever is there goes home. */
export const isClosed = (s: Storm | undefined, tick: number): boolean => s?.shut === true && tick >= s.on - ticks(STORM.empties) && tick < ends(s)

/** About what closing for it costs from now on, $M, where a month takes so much. */
export const closingM = (s: Storm, tick: number, monthM: number, where: keyof typeof STORM.takes): number => (monthM * STORM.takes[where] * Math.max(0, ends(s) - Math.max(tick, s.on - ticks(STORM.empties)))) / ticks(STORM.empties + STORM.lasts)

/** Whether a ground has a strong fence that could fail. */
export const hasCurrent = (h: Pick<Herd, 'park' | 'shut'>): boolean => stirsOf(h.park).some((s) => s.top > 1 && !h.shut(s.pen))
/** Whoever is most restless on a ground, whatever its fence; the first of all is a quiet one, as without a storm (unrest.ts `owedOf`). */
export function stirsMost(h: Pick<Herd, 'park' | 'unrest' | 'shut'>, first: boolean): number | null {
  if (first) return owedOf(h, true)?.pen ?? null
  const at = (pen: number): number => h.unrest.get(pen) ?? 0
  return stirsOf(h.park).filter((s) => !h.shut(s.pen)).sort((a, b) => at(b.pen) - at(a.pen) || b.temper - a.temper || a.pen - b.pen)[0]?.pen ?? null
}

/** What the ground says of a storm on it. */
export interface Sky {
  readonly seed: number
  readonly tick: number
  /** The soonest tick at which one that would begin at `on` may: after the last escape, and not in a month with an evening of his; Infinity: not for now. `told`: it has been told already. */
  soonest(on: number, told: boolean): number
  /** The first escape of the game is to be one: the tick it begins at. */
  readonly first: number | null
  /** Where the current could fail and who would go, the `n`th time; null where there is nothing to fail. */
  pick(n: number): Fails | null
  /** Whether it is still so of the one that is told. */
  stands(f: Fails): boolean
}
/** Each step of the clock: the storm that is told comes and is over, or the next one is told. */
export function stormsOn(kept: Storms, sky: Sky): Storms {
  const { now } = kept, { tick } = sky, half = ticks(STORM.told)
  if (now) {
    if (tick >= ends(now)) return { n: kept.n + 1, since: now.on }
    if (now.went) return kept
    const on = sky.soonest(now.on, true)
    // Somebody else has got out by himself since: before it began it is put off, and in the middle of it that was the one.
    if (on > now.on) return { ...kept, now: tick < now.on ? { ...now, on } : { ...now, went: true } }
    if (sky.stands(now)) return kept
    // Sold, or gone to another zone: whoever goes in its place is named as long as anybody.
    const next = sky.pick(kept.n)
    return next ? { ...kept, now: { ...next, told: tick, on: Math.max(now.on, tick + half), ...(now.shut && next.area === now.area ? { shut: true } : {}) } } : { n: kept.n + 1, since: tick }
  }
  const at = sky.first ?? nextStorm(sky.seed, kept)
  if (at - half > tick) return kept
  const on = sky.soonest(Math.max(at, tick + half), false)
  // Not so long before: it waits until it is near enough to be told.
  if (on - half > tick) return kept
  const next = sky.pick(kept.n)
  // With nothing to fail it goes by unseen, and the next is counted from here: nobody's first strong fence brings one on the spot.
  if (!next) return sky.first === null ? { n: kept.n + 1, since: tick } : kept
  return { ...kept, now: { ...next, told: tick, on } }
}
/** The storm that is told, with its zone closed or open again; null where it is so already, or there is none. */
export const stormShut = (kept: Storms | undefined, shut: boolean, tick: number): Storms | null => {
  const now = kept?.now
  if (!kept || !now || tick >= ends(now) || (now.shut === true) === shut) return null
  const { shut: _, ...open } = now
  return { ...kept, now: shut ? { ...open, shut: true } : open }
}
/** The tick, moved out of a month that is taken (0-based; null: none is). */
export const outOfMonth = (on: number, month: number | null): number => (month !== null && Math.floor(on / MONTH_TICKS) === month ? (month + 1) * MONTH_TICKS : on)

/** Whose storm is still to come, or is going on with its animal in its pen yet. */
const waits = (s: Storm | undefined): s is Storm => s !== undefined && !s.went
/** Who goes next, by itself or in the storm that is told, whichever is sooner; and in how many ticks. `late`, `since`: unrest.ts `ticksTo`. */
export function soonerOf<N extends Next>(natural: N | null, s: Storm | undefined, tick: number, late: number, since: number | null, storm: (s: Storm, next: Next) => N): { readonly next: N | null; readonly ticks: number } {
  const by = natural ? ticksTo(natural, late, since) : Infinity, on = waits(s) ? Math.max(0, goesAt(s) - tick) : Infinity
  return on < by || (waits(s) && on === by) ? { next: storm(s!, { pens: [s!.pen], months: (goesAt(s!) - tick) / MONTH_TICKS, near: 1, why: null, whys: [], storm: true }), ticks: on } : { next: natural, ticks: by }
}
/** The very tick at which it goes, as things stand: whether one does is asked only as unrest is reckoned, so that "in 1 s" had stood for three (2026-12-31). `natural`: as `soonerOf` has it, unrested. */
export const goesOnTick = (next: Next, s: Storm | undefined, late: number, since: number | null, tick: number): number =>
  next.storm && s ? Math.max(tick, Math.ceil(goesAt(s) / STEP_TICKS) * STEP_TICKS) : Math.floor(tick / STEP_TICKS) * STEP_TICKS + Math.round(reckoned(next, late, since, tick) * MONTH_TICKS)
/** Whom the window names, with the one that goes in the storm at their head. */
export function withStorm<G extends Goes>(all: readonly G[], s: Storm | undefined, tick: number, is: (g: G) => boolean, goes: (s: Storm, g: Goes) => G): readonly G[] {
  if (!waits(s)) return all
  const months = (goesAt(s) - tick) / MONTH_TICKS, own = all.find(is)
  return own && own.months < months ? all : [goes(s, { pen: s.pen, months, near: 1, why: own?.why ?? 'strong', storm: true }), ...all.filter((g) => g !== own)]
}
/** Whether a park has that pen yet, with a gate it can get out of. */
export const canGo = (h: Pick<Herd, 'park' | 'shut'>, pen: number): boolean => penById(h.park, pen) !== undefined && !h.shut(pen) && stirsOf(h.park).some((s) => s.pen === pen)
