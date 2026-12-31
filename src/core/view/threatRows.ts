/**
 * The Threat window: a row for everybody that may escape within two months (running/unrest.ts `comingOf`), the soonest first. It had named one at a time, and
 * whoever that one hid came as a surprise (the coordinating session, 2026-12-29: $5.0M where the window had said $1.0M, and then one got out that it had never named).
 * The words of the window, and the zoo's rows; the island's are game/areas/isleView.ts's.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { FB_BUILDING, FB_FENCE } from '../data/frontBack.ts'
import { STAR_ROUND } from '../frontback/rules.ts'
import { buildingsOf, openTo, penById, type FbPark, type FbPen } from '../frontback/park.ts'
import { comingNow, nextNow, pensByFence, wireEnough } from '../running/escapes.ts'
import { cashOf, type Run } from '../running/state.ts'
import { monthOf } from '../running/clock.ts'
import { MONTH_TICKS } from '../data/breaks.ts'
import type { Storm } from '../running/storm.ts'
import { stirsOf, wireDoes, type Goes, type Restless } from '../running/unrest.ts'
import type { Doing } from './runView.ts'
import { AFTER_GOAL } from './lineWords.ts'
import { DOING_SAYS, whenSays } from './runWords.ts'

export interface ThreatRow {
  /** Its own on this ground, and on the island its zone's with it. */
  readonly key: string
  readonly name: string
  readonly species: SpeciesId
  /** Its zone; null in the zoo. */
  readonly where: string | null
  /** When it may go, and whether that is any time; null for one that the window named when it was opened and that stays now. */
  readonly when: string | null
  readonly soon: boolean
  /** What drives it that no fence ends: a click on it leads to the remedy. */
  readonly lacks: 'feed' | 'move' | null
  /** That in a word or two, and of a Maneater that it is one. */
  readonly why: string | null
  /** An electric fence for it; `costs`: the guests who would stay away because the zone gets too safe, and that for the pointer. Null where it has one, or where there is none to be had yet. */
  readonly fence: { readonly priceM: number; readonly affordable: boolean; readonly costs?: { readonly guests: number; readonly why: string } | null; /** The same for this one and the one that goes with it. */ readonly bothCost?: { readonly guests: number; readonly why: string } | null } | null
  readonly fenced: boolean
  /** Behind wire while there is no electric fence to be had yet: when there will be (jobs-3, the one job of fifteen not done: the handbook spoke of one, and no window had it). */
  readonly later?: string | undefined
  /** It is the one that goes next, or goes with that one: "any time now" beside eight names told nobody who was first (2026-12-29). */
  readonly next?: boolean
  /** Wire holds it for good while it is fed. */
  readonly enough?: boolean
  /** Wire holds one like it as long as it is fed, whoever is the first to go: while nobody is coming no fence is offered for it. */
  readonly holds?: boolean
}

/** Over the rows, while a storm is told: where the fences lose their power, and what helps, for no fence does. */
export interface StormRow {
  readonly where: string
  /** The month it comes in; null once it is there. */
  readonly month: string | null
  /** Whether a security station stands there; null where none can be had yet. */
  readonly station: boolean | null
  readonly shut: boolean
}
/** `since`: months gone by before the first of this ground's. */
export const stormRow = (s: Storm, tick: number, since: number, own: Pick<StormRow, 'where' | 'station'>): StormRow => ({ ...own, month: tick < s.on ? monthOf(since + Math.floor(s.on / MONTH_TICKS)) : null, shut: s.shut === true })

export const THREAT_WORDS = {
  zoo: 'The zoo',
  storm: (month: string | null): string => `Storm${month ? ` in ${month}` : ''}: fences without power`,
  /** When the animal goes that it lets out. */
  inIt: 'in the storm',
  station: 'Security station',
  stationDoes: 'Guards there in seconds',
  close: 'Close it',
  closed: 'Closed',
  closeDoes: 'No guests, no takings during the storm',
  fence: 'Fence',
  all: 'Fence all',
  /** Of two that go together, whose row is one (the coordinating session, 2026-12-29). */
  both: 'Fence both',
  and: 'and',
  /** Nobody may go within two months. */
  calm: 'All fences hold.',
  /** Under that, of each pen: its fence. `enough`: a strong one would do no more; but wire holds none that is hungry. */
  stands: ({ fenced, enough, lacks }: Pick<ThreatRow, 'fenced' | 'enough' | 'lacks'>): string => (fenced ? 'Electric fence' : enough && !lacks ? 'Wire holds it' : 'Wire fence'),
  /** Beside the one that goes next. */
  next: 'Next',
  fewer: (n: number): string => `−${n} ${n === 1 ? 'guest' : 'guests'}`,
  /** Under the pointer on what drives it. */
  feed: 'Build a keeper yard nearby',
  move: 'Move the pen or the ride',
  /** Under the pointer on "Restless", on its card: why, and what helps. */
  restless: (when: string, why: string | null, helps: string): string => `May escape ${when}. ${why ? `${why}: ${helps.charAt(0).toLowerCase()}${helps.slice(1)}` : helps}.`,
  holds: 'An electric fence holds it',
} as const
const WHY: Readonly<Partial<Record<Restless, string>>> = { hungry: 'Hungry', stirred: 'Near a coaster', cabins: 'Near a gondola', maneater: 'Maneater' }

/**
 * What the window says of an animal, and what can be done: `goes` is null for one that stays. That it is hungry stands there for as long as it is so, whatever its fence (2026-12-29: after "Fence all" the word
 * was gone, and nobody heard any more that she was not fed).
 */
export const threatRow = (site: FbPark, p: FbPen, goes: Goes | null, own: Pick<ThreatRow, 'key' | 'where' | 'fence' | 'later' | 'next' | 'enough' | 'holds'>): ThreatRow => {
  const why = goes?.why === 'hungry' || stirsOf(site).some((s) => s.pen === p.id && s.why === 'hungry') ? 'hungry' : goes?.why
  return {
    ...own, name: p.name, species: p.species, fenced: p.fence !== 'wire',
    when: goes && (goes.storm ? THREAT_WORDS.inIt : whenSays(goes.months)), soon: goes !== null && (goes.storm === true || whenSays(goes.months) === whenSays(0)),
    lacks: why === 'hungry' ? 'feed' : why === 'stirred' || why === 'cabins' ? 'move' : null, why: (why && WHY[why]) ?? null,
  }
}

/** What an animal is about, on its card. That it is restless stands there only while there is something he can do about it, which is for the pointer. */
export function isAbout(what: Doing | undefined, goes: ThreatRow | null): { readonly does: string; readonly doesWhy?: string } {
  const does = (what && DOING_SAYS[what]) ?? ''
  if (what !== 'gazes') return { does }
  const helps = goes?.lacks ? THREAT_WORDS[goes.lacks] : goes?.fence ? THREAT_WORDS.holds : null
  return goes?.when && helps ? { does, doesWhy: THREAT_WORDS.restless(goes.when, goes.lacks && goes.why, helps) } : { does: '' }
}

/** When an electric fence for a pen behind wire can be had, while it cannot yet. */
export const fenceLater = (park: FbPark, p: Pick<FbPen, 'fence'>): string | undefined => (p.fence === 'wire' && openTo(park) < STAR_ROUND.kept ? AFTER_GOAL(STAR_ROUND.kept) : undefined)

/** The zoo's storm. */
export function stormIn(run: Run): StormRow | null {
  const s = run.storms?.now
  return s && !s.went ? stormRow(s, run.tick, 0, { where: THREAT_WORDS.zoo, station: openTo(run.park) >= FB_BUILDING.station.round ? buildingsOf(run.park, 'station').length > 0 : null }) : null
}
/** The zoo's: everybody the window names, and one of them by its pen, named or not. */
export const threatRows = (run: Run): readonly ThreatRow[] => comingNow(run).flatMap((g) => rowOf(run, g.pen) ?? [])
/** All of them, the weakest fence first: while nobody is named. */
export const fenceRows = (run: Run): readonly ThreatRow[] => pensByFence(run).flatMap((pen) => rowOf(run, pen) ?? [])
export function rowOf(run: Run, pen: number): ThreatRow | null {
  const p = penById(run.park, pen), priceM = FB_FENCE.electric.priceM - FB_FENCE[p?.fence ?? 'wire'].priceM
  const later = p ? fenceLater(run.park, p) : undefined, fence = p?.fence === 'wire' && !later ? { priceM, affordable: priceM <= cashOf(run) + 1e-9 } : null
  return p ? threatRow(run.park, p, comingNow(run).find((g) => g.pen === pen) ?? null, { key: String(pen), where: null, fence, later, next: nextNow(run)?.pens.includes(pen) === true, enough: wireEnough(run, pen), holds: wireDoes(run.park, pen) }) : null
}
