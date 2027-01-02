/**
 * The island on the zoo's clock (R272, R441): one tick of everything. The clock, its months and its
 * speeds are the zoo's (src/core/running/clock.ts, data/running.ts); each area's guests and keepers walk by the zoo's own
 * rules on that area's site (walks.ts). The money is one: it comes in as guests leave their beds and reach what they came
 * for, and runs out tick by tick. What comes once a month has a moment of its own in it (ISLE_MONTH.when), and its first brings nothing.
 *
 * An IsleRun is changed in place, tick by tick, by this file, escapes.ts and bigOne.ts alone. What of it a save keeps is
 * core/keep/isleKeep.ts's.
 */
import { book, together, type BookLine, type Books } from '../running/books.ts'
import { BIG_ONE, HATCHERY, ISLE_MONTH, LOAN, PARTY } from '../data/areas.ts'
import { RUN_ESCAPE } from '../data/running.ts'
import type { Case, CaseKind } from '../control/state.ts'
import type { EscapeResult } from '../control/result.ts'
import type { NightReport } from '../frontback/morning.ts'
import { FALLS, MONTH_TICKS, isAt, isLast, isStep, months, ofMonth } from '../running/clock.ts'
import { sendHome, walkTick } from '../running/guests.ts'
import { ridesChanged, rideTick } from '../running/ride.ts'
import { keepersTick } from '../running/keepers.ts'
import { mendTick } from '../running/mends.ts'
import { penById } from '../frontback/park.ts'
import { emptyDay, type Run } from '../running/state.ts'
import { maneatersOf, thrillFor } from '../running/weight.ts'
import { areaAct, type AreaAct, type AreaOutcome } from './acts.ts'
import { bigComes, bigSettled, morningAfterBig } from './bigOne.ts'
import { broods } from './broods.ts'
import { carersMet } from './carers.ts'
import { askable, billsBy, billsM, guns, herds, leaseTakes, letterComes, letterDue, lettersMet, recordComes, wishesMet, type Passed } from './day.ts'
import { closedFor, escapeOver, isOut, talkOf, unrestOn } from './escapes.ts'
import { givenComes } from './given.ts'
import { hostDawn, hostPays } from './host.ts'
import { lostHour } from './lost.ts'
import { ordersCome } from './orders.ts'
import { readIsle, type AreaReading, type IsleReading } from './reading.ts'
import { parted } from './names.ts'
import { comeOn, partyDawn, partyDusk, partySees } from './parties.ts'
import { partyComes, partyNoon } from './partyAsks.ts'
import { ownDayDawn, ownDayDusk, ownDayNow, staying } from './ownDay.ts'
import { seatDawn } from './seatTold.ts'
import { stoneDawn } from './stone.ts'
import { crewPosted, type CameHome } from './crew.ts'
import { withDeeds, type Deed } from './deeds.ts'
import { litterDawn } from './litter.ts'
import type { LitterThing } from '../../contract/journey.ts'
import { areaOf, mostEver, withArea, type Area, type Happened, type Isle } from './state.ts'
import { crossOver, setsOver, shareOver, waysOver } from './crossOver.ts'
import { areaRun, offersOf, setOut } from './walks.ts'
import type { HeartId } from '../data/areas.ts'

export interface IsleRun {
  /** The island as it stands; its money is up to the tick. */
  isle: Isle
  /** Ticks since the landing. */
  tick: number
  /** Each area's guests and keepers, on their feet. */
  readonly walks: Map<HeartId, { readonly run: Run; of: Area; /** What its rides were read as: of a line from zone to zone that turns on the other zone too. */ rows?: AreaReading['lines'] }>
  /** $M come in and gone out this month, what was bought aside. */
  inM: number
  outM: number
  /** What of it went by no area's guests, by its lines (running/books.ts); the rest is in each area's own month (`booksOf`). */
  by?: Books | undefined
  /** An animal is out: where, and since when. The clock goes on a moment, then stands until its result comes. */
  escape: { readonly area: HeartId; readonly case: Case; readonly tick: number } | null
  /** The big one has come: the night is ahead, and the clock is over once what is out has been seen. */
  cut: boolean
  /** The island as it was when this month began, or as the page opened on it: what the month has changed is told against it, and no rule reads it. */
  began: Isle
  readonly events: (Happened & { readonly tick: number })[]
  told: number
}

/** An island as a month begins, set going. */
export const startIsle = (isle: Isle): IsleRun => isleAt({ isle, tick: isle.day * MONTH_TICKS, inM: 0, outM: 0, escape: null, cut: false })
/** An island at any tick (keep/isleKeep.ts), with those on their feet in each area as they were. */
export function isleAt(at: Pick<IsleRun, 'isle' | 'tick' | 'inM' | 'outM' | 'by' | 'escape' | 'cut'>, walks: ReadonlyMap<string, Partial<Run>> = new Map()): IsleRun {
  const r: IsleRun = { ...at, walks: new Map(), began: at.isle, events: [], told: 0 }
  walked(r)
  for (const [id, { run }] of r.walks) Object.assign(run, walks.get(id))
  return r
}

const KEPT = 200
export function tell(r: IsleRun, h: Happened): void {
  r.events.push({ ...h, tick: r.tick })
  r.told++
  if (r.events.length > KEPT * 2) r.events.splice(0, r.events.length - KEPT)
}
const take = (r: IsleRun, p: Passed): void => { r.isle = p.isle; for (const h of p.happened) tell(r, h) }

/** Money in or out as the month runs; the lease has its share of what comes in as it comes. */
export function moves(r: IsleRun, m: number): void {
  const lease = m > 0 ? m * leaseTakes(r.isle, r.tick, r.inM) : 0
  if (m > 0) r.inM += m
  r.outM += lease - Math.min(0, m)
  book(r, 'lease', lease)
  const { cashM } = r.isle
  r.isle = { ...r.isle, cashM: m < 0 ? Math.max(cashM + m, Math.min(cashM, -LOAN.owedMostM)) : cashM + m - lease }
}

/** This month's money by its lines, all over the island. */
export const booksOf = (r: Pick<IsleRun, 'by' | 'walks'>): Books | undefined => together([r.by, ...[...r.walks.values()].map(({ run }) => run.today.by)])
/** A month of the island as its window shows it: which, by `Isle.day` as that is over, the guests, and what came in and went out. */
export interface MonthOf { readonly day: number; readonly beds: number; readonly inM: number; readonly outM: number; readonly by?: Books | undefined }
/** The last so many months, the running one at the end. On its very last tick it is in the books already (`written`), and the next begins with the tick after: whoever paused just there had it twice (2026-12-31). */
export function monthsOf(r: Pick<IsleRun, 'isle' | 'inM' | 'outM' | 'by' | 'walks'>, back: number): readonly MonthOf[] {
  const day = r.isle.day + 1
  return [...r.isle.nights.filter((n) => n.day !== day), { day, beds: staying(r.isle), inM: r.inM, outM: r.outM, by: booksOf(r) }].slice(-back)
}

/** Every area's walkers given what it offers now; one bought since has its own. */
function walked(r: IsleRun): void {
  for (const a of readIsle(r.isle).areas) {
    const w = r.walks.get(a.area.id)
    if (w?.of === a.area && (a.farReads === undefined || w.rows === a.lines)) continue
    const run = w?.run ?? areaRun(r.isle, a.area, r.tick), was = run.park
    run.park = a.area.site
    if (was.lines !== run.park.lines || was.farLines !== run.park.farLines || was.coasters !== run.park.coasters) ridesChanged(run, was)
    run.offers = offersOf(a)
    if (w) { w.of = a.area; w.rows = a.lines } else r.walks.set(a.area.id, { run, of: a.area, rows: a.lines })
  }
}
export const walkOf = (r: IsleRun, area: HeartId): Run | undefined => r.walks.get(area)?.run

/** Those on the island now who came for a Maneater and nothing else (R451), of all of them; whatever weighs on the rest does not keep them away. */
const thrillsOn = (isle: Isle, read: IsleReading): number => Math.min(isle.guests, read.guests * thrillFor(isle.areas.reduce((n, a) => n + maneatersOf(a.site).length, 0)))
/** And of these, those who are there for this area's. */
function thrillsFor(isle: Isle, read: IsleReading, a: AreaReading): number {
  const here = maneatersOf(a.area.site).length, all = here && isle.areas.reduce((n, x) => n + maneatersOf(x.site).length, 0)
  return all ? (thrillsOn(isle, read) * here) / all : 0
}
/** Guests on the island now who are there for this area. */
export const hereFor = (isle: Isle, read: IsleReading, a: AreaReading): number => (read.guests > 0 ? ((isle.guests - thrillsOn(isle, read)) * a.guests) / read.guests : 0) + thrillsFor(isle, read, a)
/** Those who would come, less or more by what people say. */
export const comingTo = (r: Pick<IsleRun, 'isle' | 'tick'>): number => ((read) => Math.round(comeOn(r.isle, read) * talkOf(r.isle, r.tick) + thrillsOn({ ...r.isle, guests: Infinity }, read)))(readIsle(r.isle))

/** Whether the clock moves: not while an animal is out, but for the moment people run from it, nor once the big one has come, which begins the same way. */
export const isleRuns = (r: IsleRun): boolean => (r.escape === null ? !r.cut : r.tick < r.escape.tick + (r.cut ? BIG_ONE.goes.ticks : RUN_ESCAPE.beforeTicks))
/** Whether the control screen comes now: the moment the clock has after something is out has gone by, or he has pressed on it. On the great evening as on any other: there his press had waited for the daylight to go, so that nobody should notice another alarm, and each of four who pressed did (2027-01-02). */
export const screenComes = (r: IsleRun, pressed: boolean): boolean => pressed || !isleRuns(r)

export function tickIsle(r: IsleRun): void {
  if (!isleRuns(r)) return
  r.tick++
  const { tick } = r
  if (ofMonth(tick) === 0) turn(r)
  unrestOn(r)
  if (isStep(tick)) r.isle = askable(r.isle, tick)
  if (r.isle.letter.at !== undefined && tick >= r.isle.letter.at) posts(r, letterComes(r.isle, tick))
  // Each guest goes out once in every month he is here, the one he lands in as well: the share of it that is gone goes out as the plane is down. Without that a young island, which grows with every
  // plane, had a fifth less money than it had by the day, and missed its first letter (2026-12-27, tools/areas/table.ts).
  const landed = PLANES.has(ofMonth(tick)) ? (Math.max(0, plane(r)) * ofMonth(tick)) / MONTH_TICKS : 0
  if (BROODS.has(ofMonth(tick))) brooded(r)
  for (const what of WHAT) if (isAt(tick, ISLE_MONTH.when[what])) COMES[what](r)
  mends(r)
  if (isLast(tick)) ends(r)
  moves(r, -billsM(r.isle) / MONTH_TICKS)
  for (const [line, m] of Object.entries(billsBy(r.isle)) as [BookLine, number][]) book(r, line, m / MONTH_TICKS)
  walked(r)
  const read = readIsle(r.isle), over = waysOver(r.isle, read), own = ofMonth(tick) >= FALLS ? ownDayNow(r.isle) : null, closed = (id: HeartId): boolean => closedFor(r.isle, id, tick)
  for (const a of read.areas) {
    const { run } = r.walks.get(a.area.id)!
    run.tick = tick
    for (const [pen, until] of run.shut) if (tick >= until) run.shut.delete(pen)
    if (landed > 0 && read.guests > 0) run.owed += (landed * a.guests) / read.guests
    // Closed for a storm nobody sets out there, for another zone neither, and whoever is there goes home.
    const ways = over.get(a.area.id)?.filter((w) => !closed(w.from))
    if (closed(a.area.id)) sendHome(run)
    else setOut(run, hereFor(r.isle, read, a), read.roomM, thrillsFor(r.isle, read, a), own?.area === a.area.id, ways && ((p, roll) => setsOver(r.walks, a.area.id, ways, p, roll, shareOver(a, ways), read.roomM)))
    rideTick(run)
    walkTick(run)
    keepersTick(run)
  }
  if (over.size > 0) crossOver(r.walks, closed)
  // Once all have walked, for whoever walks over pays in the zone he sets out from (crossOver.ts): taken zone by zone, his room stood among the lines a tick before it was in the sum, $1.8M at the most (2026-12-31).
  let m = 0
  for (const { run } of r.walks.values()) { m += run.flowM; run.flowM = 0 }
  if (m !== 0) moves(r, m)
  if (isLast(tick)) written(r)
}
const PLANES: ReadonlySet<number> = new Set(ISLE_MONTH.planes.map(months))
/** A brood's steps lie evenly in the month, none on its first. */
const BROODS: ReadonlySet<number> = new Set(Array.from({ length: HATCHERY.steps }, (_, i) => months((i + 0.5) / HATCHERY.steps)))

/** What comes once a month, each at its own moment (ISLE_MONTH.when). */
const COMES: Readonly<Record<keyof typeof ISLE_MONTH.when, (r: IsleRun) => void>> = {
  crew(r) { r.isle = crewPosted(stoneDawn(r.isle)) },
  host(r) { r.isle = hostDawn(r.isle) },
  writes(r) { if (r.isle.lost && !r.cut) take(r, lostHour(r.isle)) },
  planes(r) { take(r, hostPays(r.isle)) },
  party(r) { take(r, partyComes(r.isle)) },
  herds(r) { take(r, herds(r.isle)); take(r, wishesMet(r.isle, r.tick)) },
  given(r) { take(r, givenComes(r.isle)) },
  orders(r) {
    const posted = ordersCome(r.isle)
    if (posted !== r.isle) { r.isle = posted; tell(r, { kind: 'order', key: posted.bred.lastOrder }) }
  },
  guns(r) {
    const p = guns(r.isle)
    take(r, p)
    moves(r, p.paidM)
    book(r, 'sold', p.paidM)
    take(r, wishesMet(r.isle, r.tick))
  },
  record(r) { posts(r, recordComes(r.isle, r.tick)) },
  // Where nothing else has been said for a while.
  seat(r) { r.isle = seatDawn(r.isle, !r.events.some((e) => e.kind !== 'plane' && e.tick > r.tick - months(0.1)) && !(r.isle.stone && !r.isle.stone.yes)) },
}
const WHAT = Object.keys(COMES) as (keyof typeof COMES)[]

/** The next letter, where it has come. */
function posts(r: IsleRun, isle: Isle): void {
  if (isle === r.isle) return
  r.isle = isle
  tell(r, { kind: 'post' })
}

function brooded(r: IsleRun): void {
  const b = broods(r.isle)
  take(r, b)
  if (b.paidM) { moves(r, b.paidM); book(r, 'sold', b.paidM) }
  // The head nurse was there as each came out of its shell (R399).
  r.isle = withDeeds(r.isle, b.happened.flatMap((h) => (h.kind === 'hatched' ? [{ what: 'hatched' as const, area: h.area, day: r.isle.day, who: h.who }] : [])))
  // An egg laid or a call heard can be what the head nurse asked for.
  take(r, wishesMet(r.isle, r.tick))
}

/** The men are at the broken pens of every area. */
function mends(r: IsleRun): void {
  for (const a of r.isle.areas) {
    const w = r.walks.get(a.id), up = w ? mendTick(w.run, a.site) : []
    if (!up.length) continue
    r.isle = withArea(r.isle, { ...a, site: { ...a.site, broken: a.site.broken.filter((id) => !up.includes(id)) } })
    for (const pen of up) tell(r, { kind: 'mended', area: a.id, pen })
  }
}

/** A plane down: it brings, or takes home, a share of the difference between those who are here and those who would come; how many it brought. */
function plane(r: IsleRun): number {
  const gap = comingTo(r) - r.isle.guests
  const n = Math.abs(gap) <= 2 ? gap : Math.round(gap * ISLE_MONTH.lands)
  const guests = r.isle.guests + n
  const had = mostEver({ ...r.isle, guests: 0 })
  r.isle = { ...r.isle, guests }
  r.isle = { ...r.isle, most: Math.max(staying(r.isle), had) }
  tell(r, { kind: 'plane', n })
  take(r, lettersMet(r.isle, r.tick))
  // A wish that is met as it opens is thanked for and never asked: the groom asked for water by a loop that had it (day-2, 2026-12-25).
  take(r, wishesMet(r.isle, r.tick))
  take(r, partySees(r.isle))
  if (isAt(r.tick, ISLE_MONTH.planes[PARTY.late.plane])) take(r, partyNoon(r.isle))
  return n
}

/** The end of a month: what is due by it is judged. */
function ends(r: IsleRun): void {
  take(r, letterDue(r.isle, r.tick))
  take(r, partyDusk(r.isle))
  r.isle = carersMet(ownDayDusk(r.isle))
}
/** And it goes into the books, with what its last tick brought and cost. */
function written(r: IsleRun): void {
  r.isle = { ...r.isle, nights: [...r.isle.nights, { day: r.isle.day + 1, beds: staying(r.isle), inM: r.inM, outM: r.outM, ...((by) => by && { by })(booksOf(r)) }].slice(-12) }
}

/** A month more. Nobody is told anything but by a day of his own that has come or is over; a rail he has given somebody for the month is shut. */
function turn(r: IsleRun): void {
  // A ride's news grows old by its site's own months (frontback/line.ts, coasterRead.ts).
  const day = r.isle.day + 1, areas = r.isle.areas.map((a) => (a.site.lines?.length || a.site.coasters?.length ? { ...a, site: { ...a.site, day } } : a))
  r.isle = litterDawn({ ...r.isle, areas, day, shut: r.isle.shut.filter((s) => s.until > r.tick) })
  r.inM = r.outM = 0
  delete r.by
  tell(r, { kind: 'month', day: r.isle.day + 1 })
  const own = ownDayDawn(r.isle)
  // What was paid for it and comes back is no income: the lease has nothing of it.
  r.isle = { ...own.isle, cashM: own.isle.cashM + own.backM }
  if (own.told) tell(r, { kind: 'ownDay', day: own.told })
  r.isle = bigSettled(r.isle)
  for (const { run } of r.walks.values()) {
    run.past.push(run.today)
    run.today = emptyDay(r.isle.day + 1)
    run.passed.fill(0)
  }
  const morn = partyDawn(r.isle)
  r.isle = morn.isle
  if (morn.shut) {
    const walk = walkOf(r, morn.shut.area)
    walk?.shut.set(morn.shut.pen, morn.shut.until)
    // Afterwards a few more walk by, to see whom it was all about.
    walk?.fame.set(morn.shut.pen, { share: PARTY.rail.fame, from: morn.shut.until })
  }
  r.began = r.isle
}

// ---------------------------------------------------------------- what is done to it

/** What a player does, or what comes over him, at its tick. */
export type IsleEntry = { readonly tick: number } & (
  | { readonly kind: 'act'; readonly act: AreaAct }
  /** An animal got out (escapes.ts: when is asked in the player's own seconds, so it is kept here), and what became of it. */
  | { readonly kind: 'out'; readonly area: HeartId; readonly case: Case }
  | { readonly kind: 'result'; readonly result: EscapeResult }
  /** In a game from before 2026-12-27: one tried its electric fence, and it held. Nothing comes of it any more. */
  | { readonly kind: 'held'; readonly area: HeartId; readonly pen: number; readonly case: CaseKind }
  /** The big one has come (bigOne.ts), and the night is over. */
  | { readonly kind: 'big' }
  | { readonly kind: 'morning'; readonly report: NightReport; /** R339: the other areas the night went through. */ readonly others?: readonly { readonly area: HeartId; readonly report: NightReport }[]; /** R399: what he did in it. */ readonly deeds?: readonly Deed[]; /** R408: who came home with him. */ readonly crew?: CameHome; /** R409: what lies about since. */ readonly litter?: readonly LitterThing[] }
)

/** One click, with what follows from it at once: a wish it fulfils, a letter it meets. */
export function actOn(r: IsleRun, act: AreaAct): AreaOutcome {
  const out = areaAct(r.isle, act, r.tick)
  if (!out.ok) return out
  // As in the zoo (running/rounds.ts): what is out is nobody's to sell or crate until it is home.
  if (r.escape) { const { area, case: c } = r.escape, there = areaOf(out.isle, area)!.site; if (c.pens.some((id) => !penById(there, id))) return { ok: false, refusal: { code: 'out' } } }
  r.isle = parted(r.isle, out.isle)
  take(r, wishesMet(r.isle, r.tick))
  take(r, partySees(r.isle))
  walked(r)
  return out
}

/** The island as it stands after something set down was turned or taken back, the clock standing (undo.ts). */
export function restood(r: IsleRun, isle: Isle): void { r.isle = isle; walked(r) }

/** Takes one entry at the run's tick; false when the rules refuse it. */
export function enterIsle(r: IsleRun, e: IsleEntry): boolean {
  switch (e.kind) {
    case 'act': return actOn(r, e.act).ok
    case 'out': return isOut(r, e.area, e.case)
    case 'held': return true
    case 'result': return escapeOver(r, e.result)
    case 'big': return bigComes(r)
    case 'morning': return morningAfterBig(r, e.report, e.others, e.deeds, e.crew, e.litter)
  }
}
