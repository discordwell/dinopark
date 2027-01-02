/**
 * The Threat window: a row for everybody that may escape within two months (running/unrest.ts `comingOf`), the soonest first. It had named one at a time, and
 * whoever that one hid came as a surprise (the coordinating session, 2026-12-29: $5.0M where the window had said $1.0M, and then one got out that it had never named).
 * The words of the window, and the zoo's rows; the island's are game/areas/isleView.ts's.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { FB_BUILDING, FB_FENCE, MOVE } from '../data/frontBack.ts'
import { STAR_ROUND } from '../frontback/rules.ts'
import { buildingsOf, openTo, penById, type FbPark, type FbPen } from '../frontback/park.ts'
import { comingNow, heldFor, laterNow, nextNow, pensByFence, wireEnough } from '../running/escapes.ts'
import { cashOf, type Run } from '../running/state.ts'
import { monthOf } from '../running/clock.ts'
import { MONTH_TICKS } from '../data/breaks.ts'
import { closingM, type Storm } from '../running/storm.ts'
import { stirsOf, wireDoes, type Done, type Goes, type Restless } from '../running/unrest.ts'
import { PART_NAME } from './fbWords.ts'
import { reading } from '../frontback/hand.ts'
import { wayOut, type Way } from './penReason.ts'
import { feedWay, fedSays, moveWay } from './fedSays.ts'
import type { Doing } from './runView.ts'
import { AFTER_GOAL } from './lineWords.ts'
import { CAUSE_IS, GUARDS_NEED, asHead } from './outWords.ts'
import { DOING_SAYS, whenSays } from './runWords.ts'

/**
 * What helps, by the reason it goes for: the handbook's own table (handbook.ts 'after-an-escape'); null: an electric fence. Three of seven newcomers bought fences for Daisy beside "The first escape always comes", which
 * no fence ends (2026-12-31). In a storm it is a station as well, whatever else there is but hunger, for the fences are without power.
 */
export type Ends = 'feed' | 'move' | 'station'
const ENDS: Readonly<Record<Restless, Ends | null>> = { hungry: 'feed', stirred: 'move', cabins: 'move', first: 'station', wire: null, maneater: null, strong: null }
/** What each of them takes here, or null where it can do nothing; `road`: what brings guards to one that no road leads to. */
export type WaysOut = (by: Ends | 'road') => Way | null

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
  /** When it will go if it is kept as it is, while that is farther off than the window names. */
  readonly then?: string
  /** What drives it that no fence ends, by what does. Hunger and a ride a fence puts off: then it stands after that, with for how long. */
  readonly lacks: Ends | null
  /** That, as a button; null where it is a fence that helps, and where nothing does now. */
  readonly way: Way | null
  /** What brings guards to one that no road leads to. */
  readonly road?: Way | null
  /** Why it goes, in a word or three (outWords.ts CAUSE_IS); null for one that stays, and for one that goes in a storm, whose row says so already. */
  readonly why: string | null
  /** Seconds till guards are at it once it is out, as the control screen will open with; null while that is not worked out. */
  readonly guards?: number | null
  /** That is still being worked out: its card keeps room for it. Else a null says that it outruns whoever comes. */
  readonly waits?: boolean
  /** An electric fence for it; `costs`: the guests who would stay away because the zone gets too safe, and that for the pointer. Null where it has one, or where there is none to be had yet. */
  readonly fence: { readonly priceM: number; readonly affordable: boolean; /** Of one that lacks something: the months until it goes behind it. */ readonly holds?: number; readonly costs?: { readonly guests: number; readonly why: string } | null; /** The same for this one and the one that goes with it. */ readonly bothCost?: { readonly guests: number; readonly why: string } | null } | null
  /** Of one that wire does not hold, whatever it has: an electric fence holds it longer than what it lacks would. */
  readonly fenceFirst?: boolean
  readonly fenced: boolean
  /** While what helps cannot be had yet, a security station for the first of all, else an electric fence: when there will be (jobs-3, the one job of fifteen not done: the handbook spoke of one, and no window had it). */
  readonly later?: string | undefined
  /** There will never be one here: no word of it, and no room kept for one. */
  readonly never?: boolean
  /** It has killed: its reason is red. */
  readonly tag?: boolean
  /** It is the one that is owed as the first of all. */
  readonly first?: boolean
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
  /** About what it costs to close it from now on, $M. */
  readonly closingM: number
}
/** `since`: months gone by before the first of this ground's. */
export const stormRow = (s: Storm, tick: number, since: number, own: Pick<StormRow, 'where' | 'station' | 'closingM'>): StormRow => ({ ...own, month: tick < s.on ? monthOf(since + Math.floor(s.on / MONTH_TICKS)) : null, shut: s.shut === true })

/** The first who will go later than the window names anybody. */
export interface Later { readonly name: string; readonly months: number }
/** What the shield and its window say while nobody is named. That all fences hold is said only where they do as things are: it stood over one with four months left and another with three, and was passed on as settled (2027-01-01). */
export const CALM = (first: boolean, later: Later | null = null): string => (first ? 'the first escape is still to come' : later ? `${later.name} may escape ${whenSays(later.months)}` : 'all fences hold')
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
  closing: (m: number): string => `about −$${Math.max(1, Math.round(m))}M`,
  fence: 'Fence',
  all: 'Fence all',
  /** While one stands among them that no fence helps: the loudest button in the window was for everybody but the one that comes next (three readers, 2026-12-31). */
  others: 'Fence the others',
  toRoad: 'Move to a road',
  /** Of two that go together, whose row is one (the coordinating session, 2026-12-29). */
  both: 'Fence both',
  and: 'and',
  /** Nobody may go within two months. Before the first of all, which always comes, it is not said that the fences hold (a stranger of 2026-12-30 read both, and could not say whether his animals were safe). */
  calm: (first: boolean, later: Later | null = null): string => `${asHead(CALM(first, later))}.`,
  /** In place of a list of ticks, once there is nothing left to do. How soon guards are there stood here too, "All done: guards need 11 s": one took them for on their way, and let the 17 seconds of his warning go by (2027-01-02). It stands in the row of whoever goes, as of all others. */
  done: 'All done.',
  /** Under that, of each pen: its fence. `enough`: a strong one would do no more; but wire holds none that is hungry. */
  stands: ({ fenced, enough, lacks }: Pick<ThreatRow, 'fenced' | 'enough' | 'lacks'>): string => (fenced ? 'Electric fence' : enough && !lacks ? 'Wire holds it' : 'Wire fence'),
  /** Beside the one that goes next. */
  next: 'Next',
  fewer: (n: number): string => `−${n} ${n === 1 ? 'guest' : 'guests'}`,
  /** On the fence of one that goes behind it as well, only later; and on what gains him nothing by itself: "holds 1 month" stood there as well, and he was out at once (2027-01-02). */
  holds: (months: number): string => (months < 0.5 ? `still ${whenSays(0)}` : ((n) => `holds ${n === 1 ? '1 month' : `${n} months`}`)(Math.round(months))),
  /** Under the rows, while the first is among them: what no fence does, and what helps. */
  first: 'No fence stops the first escape. Guards nearby help.',
  /** On its card, to be read without a pointer. */
  may: (when: string, why: string | null, guards: number | null): string => `May escape ${when}${why ? `: ${why.charAt(0).toLowerCase()}${why.slice(1)}` : ''}.${guards === null ? '' : ` ${asHead(GUARDS_NEED(guards))}.`}`,
} as const

/** Taken up for want of a road, it is told to where. */
export const toRoad = (cashM: number): Way => wayOut('move', THREAT_WORDS.toRoad, MOVE.priceM, cashM, {}, true)
/** Whether an electric fence only puts it off: what ends it stands before that, on every sign of it (`fenceFirst`: nothing does alone, and the fence does more). */
export const putsOff = (r: Pick<ThreatRow, 'lacks' | 'fence'>): boolean => (r.lacks === 'feed' || r.lacks === 'move') && r.fence?.holds !== undefined
/**
 * What the window says of an animal, and what can be done: `goes` is null for one that stays, and `own.then` says that it goes later than the window names. That it is hungry stands there for as long as it is so, whatever its fence (2026-12-29: after "Fence all" the word
 * was gone, and nobody heard any more that she was not fed).
 */
export const threatRow = (site: FbPark, p: FbPen, goes: Goes | null, own: Pick<ThreatRow, 'key' | 'where' | 'fence' | 'later' | 'never' | 'next' | 'enough' | 'holds' | 'guards' | 'waits' | 'then'>, ways: WaysOut, heldFor: (done: Done) => number): ThreatRow => {
  const why = goes?.why === 'hungry' || stirsOf(site).some((s) => s.pen === p.id && s.why === 'hungry') ? 'hungry' : goes?.why, lacks = goes?.storm && why !== 'hungry' ? 'station' : why === undefined ? null : ENDS[why]
  const way = lacks && ways(lacks), once = way && goes && (lacks === 'feed' || lacks === 'move') ? heldFor(lacks) : Infinity, fence = own.fence && goes && (lacks === 'feed' || lacks === 'move') ? heldFor('fence') : undefined
  return {
    ...own, lacks, way: way && Number.isFinite(once) ? { ...way, brings: THREAT_WORDS.holds(once) } : way, ...(fence === undefined ? {} : { fence: { ...own.fence!, holds: fence }, ...(once < fence ? { fenceFirst: true } : {}) }), ...(own.guards === Infinity ? { road: ways('road') } : {}), ...(why === 'first' ? { first: true } : {}), ...(why === 'maneater' ? { tag: true } : {}), name: p.name, species: p.species, fenced: p.fence !== 'wire',
    when: goes && !own.then ? (goes.storm ? THREAT_WORDS.inIt : whenSays(goes.months)) : null, soon: goes !== null && !own.then && (goes.storm === true || whenSays(goes.months) === whenSays(0)),
    why: why === undefined || why === 'strong' || (goes?.storm && why !== 'hungry') ? null : asHead(CAUSE_IS[why]),
  }
}

/** What an animal is about, on its card. That it is restless stands there only while it may escape, which the line under it says, with why and what helps. */
export function isAbout(what: Doing | undefined, goes: ThreatRow | null): { readonly does: string; readonly doesWhy?: string } {
  const does = (what && DOING_SAYS[what]) ?? ''
  return what !== 'gazes' ? { does } : goes?.when && (goes.way || goes.fence || goes.first) ? { does, doesWhy: THREAT_WORDS.may(goes.when, goes.why, goes.guards ?? null) } : { does: '' }
}

/** When an electric fence for a pen behind wire can be had, while it cannot yet. */
export const fenceLater = (park: FbPark, p: Pick<FbPen, 'fence'>): string | undefined => (p.fence === 'wire' && openTo(park) < STAR_ROUND.kept ? AFTER_GOAL(STAR_ROUND.kept) : undefined)

/**
 * When a security station can be had, while it cannot yet; null where it never can: the zoo ends with the goal before it. "After your third goal" had stood here from the first warning on, and three of four players
 * planned for it, met that goal and looked for it again and again (2027-01-01).
 */
const stationLater = (run: Run): string | null | undefined => { const { round } = FB_BUILDING.station; return openTo(run.park) >= round ? undefined : run.endsAt !== null && round >= run.endsAt ? null : AFTER_GOAL(round) }
/** The zoo's storm. */
export function stormIn(run: Run): StormRow | null {
  const s = run.storms?.now
  return s && !s.went ? stormRow(s, run.tick, 0, { where: THREAT_WORDS.zoo, closingM: closingM(s, run.tick, run.past.at(-1)?.takenM ?? run.today.takenM, 'zoo'), station: openTo(run.park) >= FB_BUILDING.station.round ? buildingsOf(run.park, 'station').length > 0 : null }) : null
}
/** Seconds till guards are at the animal of a pen, in a storm or not (control/soon.ts, which the page fetches with the control screen); null while nobody knows. */
export type GuardsAt = (pen: number, storm: boolean) => number | null
/** The name and the least price of a security station, for the button that puts one into the hand for an animal. */
export const stationWay = (cashM: number): Way => ({ ...wayOut('station', PART_NAME.station, FB_BUILDING.station.priceM, cashM, {}, true), brings: 'guards sooner' })
/** In the zoo; `sooner`: whether a station has guards at it a good deal sooner (guardSpot.ts). */
const zooWays = (run: Run, p: FbPen, sooner: boolean): WaysOut => (by) => {
  const cashM = cashOf(run), read = by === 'feed' ? reading(run.park).pens.find((x) => x.pen.id === p.id) : undefined
  return by === 'feed' ? read ? feedWay(fedSays(run, read, run.offers !== null, cashM), cashM, run.park, p.id) : null : by === 'move' ? moveWay(run.park, p.id, cashM) : sooner ? stationWay(cashM) : by === 'road' ? toRoad(cashM) : null
}
/** The zoo's: everybody the window names, and one of them by its pen, named or not. */
export const threatRows = (run: Run, guards?: GuardsAt, sooner?: (pen: number) => boolean, waits?: (pen: number, storm: boolean) => boolean): readonly ThreatRow[] => comingNow(run).flatMap((g) => rowOf(run, g.pen, guards, sooner, waits) ?? [])
/** All of them, the weakest fence first: while nobody is named. */
export const fenceRows = (run: Run): readonly ThreatRow[] => pensByFence(run).flatMap((pen) => rowOf(run, pen) ?? [])
/** `sooner`: whether a station has guards there a good deal sooner; false while none can be had. */
export function rowOf(run: Run, pen: number, guards: GuardsAt = () => null, sooner: (pen: number) => boolean = () => false, waits: (pen: number, storm: boolean) => boolean = () => false): ThreatRow | null {
  const p = penById(run.park, pen), priceM = FB_FENCE.electric.priceM - FB_FENCE[p?.fence ?? 'wire'].priceM
  const goes = comingNow(run).find((g) => g.pen === pen) ?? null, late = laterNow(run).find((g) => g.pen === pen), unfenced = p ? fenceLater(run.park, p) : undefined, fence = p?.fence === 'wire' && !unfenced ? { priceM, affordable: priceM <= cashOf(run) + 1e-9 } : null
  const house = stationLater(run), later = goes?.why !== 'first' && !goes?.storm ? unfenced : house ?? undefined
  return p ? threatRow(run.park, p, goes ?? late ?? null, { key: String(pen), where: null, fence, later, ...(house === null ? { never: true } : {}), next: nextNow(run)?.pens.includes(pen) === true, guards: guards(pen, goes?.storm === true), waits: waits(pen, goes?.storm === true), enough: wireEnough(run, pen), holds: wireDoes(run.park, pen), ...(late ? { then: whenSays(late.months) } : {}) }, zooWays(run, p, openTo(run.park) >= FB_BUILDING.station.round && sooner(pen)), (done) => heldFor(run, pen, done)) : null
}
