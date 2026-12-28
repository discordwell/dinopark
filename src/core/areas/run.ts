/**
 * The island on the zoo's clock (R272): one tick of everything. The clock, its hours, its night and its
 * speeds are the zoo's (src/core/running/clock.ts, data/running.ts); each area's guests and keepers walk by the zoo's own
 * rules on that area's site (walks.ts). The money is one: it comes in as guests leave their beds and reach what they came
 * for, and goes out as the keepers set out and at nightfall.
 *
 * An IsleRun is changed in place, tick by tick, by this file, escapes.ts and bigOne.ts alone. What of it a save keeps is
 * core/keep/isleKeep.ts's.
 */
import { HATCHERY, HOST, ISLE_DAY, LOAN, LOST, PARTY } from '../data/areas.ts'
import { RUN_ESCAPE } from '../data/running.ts'
import type { Case, CaseKind } from '../control/state.ts'
import type { EscapeResult } from '../control/result.ts'
import type { NightReport } from '../frontback/morning.ts'
import { mendTurns } from '../frontback/rules.ts'
import { reading as readSite } from '../frontback/hand.ts'
import { DAY_TICKS, OPEN_TICKS, hourAt, ofDay, tickAt } from '../running/clock.ts'
import { walkTick } from '../running/guests.ts'
import { ridesChanged, rideTick } from '../running/ride.ts'
import { keepersTick } from '../running/keepers.ts'
import { doorOf, penById } from '../frontback/park.ts'
import { emptyDay, spend, type Run } from '../running/state.ts'
import { maneatersOf, thrillFor } from '../running/weight.ts'
import { areaAct, type AreaAct, type AreaOutcome } from './acts.ts'
import { asksNow } from './ask.ts'
import { bigComes, bigSettled, morningAfterBig } from './bigOne.ts'
import { broods } from './broods.ts'
import { carersMet } from './carers.ts'
import { askable, billM, guns, heldFor, leaseTakes, letterDawn, letterDue, lettersMet, night, wishesMet, type Passed } from './day.ts'
import { escapeOver, isOut, talkOf, unrestOn } from './escapes.ts'
import { givenComes } from './given.ts'
import { hostDawn, hostPays } from './host.ts'
import { lostHour } from './lost.ts'
import { ordersCome } from './orders.ts'
import { readIsle, type AreaReading, type IsleReading } from './reading.ts'
import { parted } from './names.ts'
import { comeOn, partyDawn, partyDusk, partySees } from './parties.ts'
import { partyComes, partyNoon } from './partyAsks.ts'
import { ownDayDawn, ownDayDusk, staying } from './ownDay.ts'
import { seatDawn } from './seatTold.ts'
import { stoneDawn } from './stone.ts'
import { crewPosted, greeted, type CameHome } from './crew.ts'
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
  /** Ticks since the first dawn. */
  tick: number
  /** Each area's guests and keepers, on their feet. */
  readonly walks: Map<HeartId, { readonly run: Run; of: Area }>
  /** $M come in and gone out since dawn, what was bought aside. */
  inM: number
  outM: number
  /** An animal is out: where, and since when. The clock goes on a moment, then stands until its result comes. */
  escape: { readonly area: HeartId; readonly case: Case; readonly tick: number } | null
  /** The big one has come: the night is ahead, and the clock is over once what is out has been seen. */
  cut: boolean
  /** The island as it was when this day began, or as the page opened on it: what the day has changed is told against it, and no rule reads it. */
  began: Isle
  readonly events: (Happened & { readonly tick: number })[]
  told: number
}

/** An island at a dawn, set going. */
export const startIsle = (isle: Isle): IsleRun => isleAt({ isle, tick: isle.day * DAY_TICKS, inM: 0, outM: 0, escape: null, cut: false })
/** An island at any hour (keep/isleKeep.ts), with those on their feet in each area as they were. */
export function isleAt(at: Pick<IsleRun, 'isle' | 'tick' | 'inM' | 'outM' | 'escape' | 'cut'>, walks: ReadonlyMap<string, Partial<Run>> = new Map()): IsleRun {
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

/** Money in or out as the day runs; the lease has its share of what comes in as it comes. */
export function moves(r: IsleRun, m: number): void {
  const lease = m > 0 ? m * leaseTakes(r.isle, r.inM) : 0
  if (m > 0) r.inM += m
  r.outM += lease - Math.min(0, m)
  const { cashM } = r.isle
  r.isle = { ...r.isle, cashM: m < 0 ? Math.max(cashM + m, Math.min(cashM, -LOAN.owedMostM)) : cashM + m - lease }
}

/** Every area's walkers given what it offers now; one bought since has its own. */
function walked(r: IsleRun): void {
  for (const a of readIsle(r.isle).areas) {
    const w = r.walks.get(a.area.id)
    if (w?.of === a.area) continue
    const run = w?.run ?? areaRun(r.isle, a.area, r.tick), was = run.park
    run.park = a.area.site
    if (was.lines !== run.park.lines || was.coasters !== run.park.coasters) ridesChanged(run, was)
    run.offers = offersOf(a)
    if (w) w.of = a.area
    else r.walks.set(a.area.id, { run, of: a.area })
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
export const isleRuns = (r: IsleRun): boolean => (r.escape === null ? !r.cut : r.tick < r.escape.tick + RUN_ESCAPE.beforeTicks)

export function tickIsle(r: IsleRun): void {
  if (!isleRuns(r)) return
  r.tick++
  const t = ofDay(r.tick)
  if (t === 0) dawn(r)
  unrestOn(r)
  if (PLANES.has(t)) plane(r)
  if (t === WRITES && r.isle.lost && !r.cut) take(r, lostHour(r.isle))
  if (t === GUNS) {
    const p = guns(r.isle)
    take(r, p)
    moves(r, p.paidM)
    take(r, wishesMet(r.isle))
  }
  if (BROODS.has(t)) {
    const b = broods(r.isle)
    take(r, b)
    if (b.paidM) moves(r, b.paidM)
    // The head nurse was there as each came out of its shell (R399).
    r.isle = withDeeds(r.isle, b.happened.flatMap((h) => (h.kind === 'hatched' ? [{ what: 'hatched' as const, area: h.area, day: r.isle.day, who: h.who, hour: hourAt(r.tick) }] : [])))
    // An egg laid or a call heard can be what the head nurse asked for.
    take(r, wishesMet(r.isle))
  }
  if (t === OPEN_TICKS) dusk(r)
  const due = PAYS.includes(t) ? 1 / PAYS.length : 0
  if (due) moves(r, -heldFor(r.isle) * due)
  if (t === HOST_PAYS) take(r, hostPays(r.isle))
  walked(r)
  const read = readIsle(r.isle), over = waysOver(r.isle, read)
  let m = 0
  for (const a of read.areas) {
    const { run } = r.walks.get(a.area.id)!
    run.tick = r.tick
    for (const [pen, until] of run.shut) if (r.tick >= until) run.shut.delete(pen)
    const ways = over.get(a.area.id)
    setOut(run, hereFor(r.isle, read, a), read.roomM, thrillsFor(r.isle, read, a), ways && ((p, roll) => setsOver(r.walks, a.area.id, ways, p, roll, shareOver(a, ways), read.roomM)))
    rideTick(run)
    walkTick(run)
    keepersTick(run)
    if (due) spend(run, a.costsM * due, doorOf(a.area.site.buildings.find((b) => b.kind === 'lab')!))
    if (run.flowM !== 0) { m += run.flowM; run.flowM = 0 }
  }
  if (over.size > 0) crossOver(r.walks)
  if (m !== 0) moves(r, m)
}
const PLANES: ReadonlySet<number> = new Set(ISLE_DAY.planes.map(tickAt))
const GUNS = tickAt(ISLE_DAY.guns)
const WRITES = tickAt(LOST.hour)
const BROODS: ReadonlySet<number> = new Set(HATCHERY.hours.map(tickAt))
const PAYS: readonly number[] = ISLE_DAY.pays.map(tickAt)
const HOST_PAYS = tickAt(HOST.hour)

/** What goes out next today for keepers, the lease and the bank, $M, and at what hour; null once the day is paid for. */
export function billsNext(r: IsleRun): { readonly hour: number; readonly m: number } | null {
  const i = PAYS.findIndex((at) => at > ofDay(r.tick))
  return i < 0 ? null : { hour: ISLE_DAY.pays[i]!, m: billM(r.isle) }
}

/** A plane down: it brings, or takes home, a share of the difference between those who are here and those who would come. */
function plane(r: IsleRun): void {
  const gap = comingTo(r) - r.isle.guests
  const n = Math.abs(gap) <= 2 ? gap : Math.round(gap * ISLE_DAY.lands)
  const guests = r.isle.guests + n
  const had = mostEver({ ...r.isle, guests: 0 })
  r.isle = { ...r.isle, guests }
  r.isle = { ...r.isle, most: Math.max(staying(r.isle), had) }
  tell(r, { kind: 'plane', n })
  take(r, lettersMet(r.isle))
  // What the night's herds did, or stood already when it was asked for this morning.
  take(r, wishesMet(r.isle))
  take(r, partySees(r.isle))
  if (ofDay(r.tick) === NOON) take(r, partyNoon(r.isle))
}
const NOON = tickAt(ISLE_DAY.planes[PARTY.late.plane])

/** Nightfall: the letter's date is judged, the night's beds go on the calendar. */
function dusk(r: IsleRun): void {
  tell(r, { kind: 'dusk', day: r.isle.day + 1 })
  take(r, letterDue(r.isle))
  take(r, partyDusk(r.isle))
  r.isle = carersMet(ownDayDusk(r.isle))
  r.isle = { ...r.isle, nights: [...r.isle.nights, { day: r.isle.day + 1, beds: staying(r.isle), inM: r.inM, outM: r.outM }].slice(-12) }
}

/** Dawn: a day more; the herds as the night left them, a broken pen mended, and the big one's day settled once there is cause. */
function dawn(r: IsleRun): void {
  // A ride's news grows old by its site's own day (frontback/line.ts, coasterRead.ts).
  const day = r.isle.day + 1, areas = r.isle.areas.map((a) => (a.site.lines?.length || a.site.coasters?.length ? { ...a, site: { ...a.site, day } } : a))
  r.isle = { ...r.isle, areas, day, shut: r.isle.shut.filter((s) => s.until > r.tick) }
  r.inM = r.outM = 0
  if (r.isle.crew?.owes) { tell(r, { kind: 'greets' }); r.isle = greeted(r.isle) }
  tell(r, { kind: 'dawn', day: r.isle.day + 1 })
  const { told } = r
  take(r, night(r.isle))
  const own = ownDayDawn(r.isle)
  r.isle = own.isle
  if (own.backM) moves(r, own.backM)
  if (own.told) tell(r, { kind: 'ownDay', day: own.told })
  for (const a of r.isle.areas) {
    if (!a.site.broken.length) continue
    const up = mendTurns(a.site, readSite(a.site)).filter((m) => m.days === 1).map((m) => m.pen)
    if (!up.length) continue
    r.isle = withArea(r.isle, { ...a, site: { ...a.site, broken: a.site.broken.filter((id) => !up.includes(id)) } })
    for (const pen of up) tell(r, { kind: 'mended', area: a.id, pen })
  }
  r.isle = bigSettled(r.isle)
  const posted = ordersCome(r.isle)
  if (posted !== r.isle) { r.isle = posted; tell(r, { kind: 'order', key: posted.bred.lastOrder }) }
  for (const { run } of r.walks.values()) {
    run.past.push(run.today)
    run.today = emptyDay(r.isle.day + 1)
    run.passed.fill(0)
    run.parties = []
    run.keepers = []
    run.nextParty = r.isle.day * 1000
  }
  r.isle = letterDawn(r.isle)
  if (!r.isle.letter.waits && r.isle.letter.from === r.isle.day) r.isle = asksNow(r.isle)
  r.isle = askable(r.isle)
  // A wish that is met as it opens is thanked for and never asked: the groom asked for water by a loop that had it (day-2, 2026-12-25).
  take(r, wishesMet(r.isle))
  take(r, givenComes(r.isle))
  r.isle = hostDawn(litterDawn(crewPosted(stoneDawn(r.isle))))
  const morn = partyDawn(r.isle)
  r.isle = morn.isle
  if (morn.shut) {
    const walk = walkOf(r, morn.shut.area)
    walk?.shut.set(morn.shut.pen, morn.shut.until)
    // Afterwards a few more walk by, to see whom it was all about.
    walk?.fame.set(morn.shut.pen, { share: PARTY.rail.fame, from: morn.shut.until })
  }
  take(r, partyComes(r.isle))
  r.isle = seatDawn(r.isle, r.told === told && r.isle.letter.from !== r.isle.day && !(r.isle.stone && !r.isle.stone.yes))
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
  take(r, wishesMet(r.isle))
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
