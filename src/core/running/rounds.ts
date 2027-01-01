/**
 * The parties' asks as dates on the running clock (R247, R441), and what a month brings. An ask is met the moment the
 * guests of the last month are as many as it wants; at the end of its own month it is judged, late and missed by the same
 * rules as the day that was run by a button (frontback/day.ts): short by under a tenth, one month more for a fee; short by
 * more, the bridge's months once; then missed. The first of a month is for the books and brings nothing: what comes once a
 * month has a moment of its own in it (RUN_WHEN). Nothing here stops the clock but an animal out of its pen and the cut.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { BRIDGE, DAY, FB_SPECIES, ICE_AGE, LAND, NEAR_MISS, ROUNDS } from '../data/frontBack.ts'
import { COASTER, COASTER_ENJOYED_DAYS } from '../data/coaster.ts'
import { MOVE_CLOCK } from '../data/theMove.ts'
import { RUN_ESCAPE, RUN_LETTERS, RUN_MISSED, RUN_ROUNDS, RUN_WHEN } from '../data/running.ts'
import { act, layLanesForStandingPens, type Action, type Outcome } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import { attackOn, land, landsOn, nightAhead, projectOf } from '../frontback/iceAge.ts'
import { morningAfter, type NightReport } from '../frontback/morning.ts'
import { readCoasters } from '../frontback/coasterRead.ts'
import { readLines } from '../frontback/line.ts'
import { moveStart, stayed, stepMove, type MoveState } from '../frontback/move.ts'
import type { FbPark, RoundRecord } from '../frontback/park.ts'
import { STAR_ROUND, hasKeepers } from '../frontback/rules.ts'
import { MONTH_TICKS, isAt, isLast, isStep, months, monthsAt, ofMonth } from './clock.ts'
import { didNow } from './back.ts'
import { carersMorning, carersSettle } from './carers.ts'
import { councilOf } from './council.ts'
import { eveningDawn } from './evening.ts'
import { pageMorning, pagePrinted } from './firstPage.ts'
import { furtherFor, furtherPays, theyLook } from './further.ts'
import { goneFares, goneNow } from './gone.ts'
import { isBig, lastDayDawn, lastDayUnheld } from './lastDay.ts'
import { mendTick } from './mends.ts'
import { giftGoes, leftOpen, offerComes, saleComes } from './offers.ts'
import { ridesChanged } from './ride.ts'
import { shedBrings, shedNow } from './shed.ts'
import { cashOf, emptyDay, tell, type Run } from './state.ts'

const SPECIES = Object.keys(FB_SPECIES) as SpeciesId[]

/** The round's ask: the guests its party counts in a month; in a month late, what will do. Null when no party asks. */
export function askOf(run: Pick<Run, 'park' | 'stage' | 'letterAt' | 'sealed'>): number | null {
  const spec = ROUNDS[run.park.round]
  if (run.stage !== 'rounds' || !spec || run.park.over || run.letterAt !== null || run.sealed) return null
  return run.park.late ? Math.ceil(spec.guests * (1 - NEAR_MISS.share)) : spec.guests
}

/** The park with the clock's money settled into its cash. */
export const settled = (run: Run, change: Partial<FbPark> = {}): FbPark => ({ ...run.park, cashM: cashOf(run), ...change })
export function setPark(run: Run, park: FbPark): void {
  run.park = remembering(run.park, park)
  run.flowM = 0
}
/** The park with the names of those who were in the one before and are in it no more, sold, given away or dead: nobody who comes gets one of them (day-7, D389: "a little stab"). One he has only called something else is there still. */
function remembering(was: FbPark, now: FbPark): FbPark {
  if (was.pens === now.pens && was.ahead === now.ahead) return now
  const here = new Set([...now.pens, ...(now.ahead ?? [])].map((p) => p.name)), called = new Set(now.pens.flatMap((p) => (p.named ? [p.id] : [])))
  const left = [...was.pens.filter((p) => !called.has(p.id)), ...(was.ahead ?? [])].map((p) => p.name).filter((n) => !here.has(n) && !now.gone?.includes(n))
  return left.length ? { ...now, gone: [...(now.gone ?? []), ...left] } : now
}

const record = (run: Run, met: boolean, counted: number): RoundRecord => ({
  round: run.park.round, firstDeadline: met && !run.park.bridged && !run.park.late, met, bridged: run.park.bridged, late: run.park.late,
  day: run.park.day + 1, guests: counted,
})

/** What the party of the round pays, all of it or the share a bridge or a miss left (RUN_ROUNDS). */
const paysM = (park: Pick<FbPark, 'round' | 'grantShare'>): number => RUN_ROUNDS[park.round]!.grantM * park.grantShare
/** What the next post brings, $M: a goal's money is under way from the day it is met, and waits where the party is asked to come and look first (R406). */
export const dueM = (run: Run): number => (run.letterAt === null || run.tick <= RUN_LETTERS.firstTicks || run.further?.goes ? 0 : paysM(run.park))

/**
 * The post a stamp was waiting for: what the last party owes, once, and the next letter, which lies there unopened (R308).
 * After the zoo's last ask some months bring none. The first letter of all is opened as it comes: nothing is built yet.
 */
function postComes(run: Run): void {
  run.letterAt = null
  if (run.tick <= RUN_LETTERS.firstTicks) return void tell(run, { kind: 'letter', round: 0, grantM: RUN_ROUNDS[0]!.grantM })
  // The town's paper comes with the post (R411).
  pagePrinted(run)
  const paid = paysM(run.park), round = run.park.round + 1, last = run.endsAt !== null && round >= run.endsAt
  // Asked to come and look, they bring it on the letter's own day (R406); else it is here, and their question is over.
  const waits = run.further?.goes === true && run.further.round === run.park.round
  if (waits) setPark(run, settled(run, { grantShare: 0 }))
  else if (!run.further?.goes) run.further = undefined
  if (paid > 0 && !waits) {
    tell(run, { kind: 'party', round: run.park.round, m: paid })
    setPark(run, settled(run, { cashM: cashOf(run) + paid, grantShare: 0 }))
  }
  // The first month nobody wants anything, and he has money: something of his own to lay (R324). And while the newest ride has not been open for two months, the bad news waits (R325).
  if (last) coasterComes(run)
  if (last && ((run.quiet ?? 0) < RUN_LETTERS.quiet || enjoys(run.park) || run.further)) {
    run.quiet = (run.quiet ?? 0) + 1
    run.letterAt = run.tick + MONTH_TICKS
    carersMorning(run)
    pageMorning(run)
    return
  }
  if (!last && !RUN_ROUNDS[round]) return
  run.sealed = { round, opensAt: run.tick + months(last ? RUN_LETTERS.lastWaits : RUN_LETTERS.waits) }
  tell(run, { kind: 'sealed', round })
}

/** The coaster can be laid from now on: said once. */
function coasterComes(run: Run): void {
  if (run.coaster !== undefined || run.park.round < COASTER.round) return
  run.coaster = run.park.day + 1
  tell(run, { kind: 'coaster' })
}
/** A coaster stands that has not been open for COASTER_ENJOYED_DAYS. */
const enjoys = (park: FbPark): boolean => (park.coasters ?? []).some((c) => c.open === undefined || park.day - c.open < COASTER_ENJOYED_DAYS)
/** Asked at each step of the month: the money lies about, and every kind that can be bought has been. */
const idleMoney = (run: Run): boolean => run.coaster === undefined && run.park.round >= COASTER.round && cashOf(run) >= COASTER.comesAtM && SPECIES.every((s) => FB_SPECIES[s].round > run.park.round || run.park.pens.some((p) => p.species === s))

/** What he has paid for land in the last months, $M: the sale of it is not through when the zoo's end comes, and the money is his again. He has the use of it till he goes. */
const landBackM = (park: FbPark): number => (park.landOn ?? []).reduce((m, day, i) => m + (park.day - day <= LAND.backDays ? LAND.plots[park.bought - park.landOn!.length + i]?.priceM ?? 0 : 0), 0)

/** A park with its keepers: lanes to the pens that stand, which nobody asked for. They are paid out of the next party's money and not from the purse (R327: three of three had lost $2M to $3.4M). */
function withKeepers(run: Run, park: FbPark): FbPark {
  const laid = layLanesForStandingPens({ ...park, cashM: 1e6 }), lanesM = Math.max(0, 1e6 - laid.cashM)
  if (lanesM > 0) tell(run, { kind: 'lanes', pens: park.pens.map((p) => p.id), m: lanesM })
  return { ...laid, cashM: park.cashM, keepersM: (park.keepersM ?? 0) + lanesM }
}

/** What of a party's money the first staff paths have taken, $M. */
export const pathsPaidM = (park: Pick<FbPark, 'keepersM'>, round: number): number => (round === STAR_ROUND.kept ? park.keepersM ?? 0 : 0)

/** The letter that lies there, opened by the player or once its time is up: the next party's ask, or the year the zoo has to close. */
export function openLetter(run: Run): boolean {
  if (!run.sealed || run.escape || run.cut) return false
  const { round } = run.sealed
  run.sealed = null
  if (run.endsAt !== null && round >= run.endsAt) {
    run.stage = 'closing'
    const backM = landBackM(run.park)
    if (backM > 0) setPark(run, settled(run, { cashM: cashOf(run) + backM }))
    run.move = moveStart(run.park)
    tell(run, { kind: 'news', news: 'closure' })
    if (backM > 0) tell(run, { kind: 'landBack', m: backM })
    return true
  }
  const spec = RUN_ROUNDS[round]!
  // The month that runs is counted, unless half of it is over.
  const opening = settled(run, { round, deadline: run.park.day + spec.months + (ofMonth(run.tick) * 2 >= MONTH_TICKS ? 1 : 0), bridged: false, late: false, grantShare: 1 })
  const opened: FbPark = { ...opening, ...projectOf(opening) }
  if (round === STAR_ROUND.kept) {
    // They are there since the hundredth guest, or come with this letter where the goal was missed; its own sum says what their lanes took.
    const kept = withKeepers(run, opened)
    setPark(run, { ...kept, grantShare: Math.max(0, 1 - kept.keepersM! / spec.grantM) })
  } else setPark(run, opened)
  run.openedOn = run.park.day + 1
  if (round === DAY.firstSirenRound) run.firstEscapeOn = run.openedOn + RUN_ESCAPE.firstMonth - 1
  tell(run, { kind: 'letter', round, grantM: paysM(run.park) })
  return true
}

function stamp(run: Run, kind: 'met' | 'late' | 'bridge' | 'missed', counted: number, demand: number): void {
  const { round } = run.park
  let next = settled(run)
  if (kind === 'met' || kind === 'missed') {
    next = { ...next, record: [...next.record, record(run, kind === 'met', counted)], grantShare: kind === 'met' ? next.grantShare : RUN_MISSED.nextGrantShare }
    // What comes with it is for sale from now on; after the last goal nothing does.
    if (kind === 'met' && RUN_ROUNDS[round + 1] && (run.endsAt === null || round + 1 < run.endsAt)) next = { ...next, opened: round + 1 }
    if (kind === 'met' && run.park.late) next = { ...next, cashM: next.cashM - NEAR_MISS.feeM }
    // What was lent to meet the ask is wanted back when it was not (a zoo that waited three asks out was the richest of all).
    if (kind === 'missed') next = { ...next, cashM: next.cashM - Math.max(0, Math.min(next.cashM, BRIDGE.loanM)) }
    run.letterAt = run.tick + months(RUN_LETTERS.post)
  } else if (kind === 'late') next = { ...next, late: true, deadline: run.park.day + 2 }
  else next = { ...next, bridged: true, late: false, deadline: run.park.day + 1 + BRIDGE.days, cashM: next.cashM + BRIDGE.loanM, grantShare: next.grantShare * BRIDGE.nextGrantShare }
  // 04 8.3: the last round decided is the bell, and the bell is the cut.
  if (run.letterAt !== null && !ROUNDS[round + 1]) {
    run.letterAt = null
    next = { ...next, over: true }
    if (next.attack === null) next = { ...next, attack: attackOn(next, 'bell', run.park.day + 1) }
  }
  // One at a time: nobody asks while another is still to come.
  if (kind === 'met' && run.letterAt !== null) run.further ??= furtherFor(run) ?? undefined
  setPark(run, next)
  tell(run, { kind: 'stamp', stamp: kind, round, counted, demand, byDay: next.deadline, paysM: paysM(next) })
  if (nightAhead(run.park)) cutNow(run)
}

function cutNow(run: Run): void {
  run.cut = true
  tell(run, { kind: 'cut' })
}

/** An ask met as its last guest comes in. The Ice Age's round waits for its date, the bell (04 8.3). */
export function checkMet(run: Run): void {
  if (run.stage === 'rounds' && !run.cut && !hasKeepers(run.park) && run.came >= ROUNDS[STAR_ROUND.kept - 1]!.guests) setPark(run, withKeepers(run, settled(run)))
  const ask = askOf(run)
  if (ask === null || run.came < ask || run.park.round === ICE_AGE.round) return
  stamp(run, 'met', run.came, ROUNDS[run.park.round]!.guests)
}

/** The end of its month: a date come and its ask not met is decided. */
function judge(run: Run): void {
  const ask = askOf(run)
  if (ask === null || run.park.day + 1 < run.park.deadline) return
  const counted = run.came
  const demand = ROUNDS[run.park.round]!.guests
  if (counted >= ask) return stamp(run, 'met', counted, demand)
  if (run.park.bridged) return stamp(run, 'missed', counted, demand)
  const nearly = !run.park.late && NEAR_MISS.share > 0 && reading(run.park).breaches.length === 0 && counted >= demand * (1 - NEAR_MISS.share)
  stamp(run, nearly ? 'late' : 'bridge', counted, demand)
}

function mends(run: Run): void {
  const up = mendTick(run, run.park)
  if (up.length) setPark(run, settled(run, { broken: run.park.broken.filter((id) => !up.includes(id)) }))
}

/** A month is over: it goes into the books, and what a day's end did to the park (frontback/day.ts) is done to it. Nobody is told anything but by an evening of his that is over. */
function turn(run: Run): void {
  const { park } = run
  const day = monthsAt(run.tick)
  const landed = landsOn(park) === day
  const best = !park.best || run.today.guests > park.best.guests ? { day, guests: run.today.guests } : park.best
  // What a new pen under a gondola adds goes on its station's board.
  const lines = park.lines?.map((l) => { const { view } = readLines(park).get(l.id)!; return l.open && view > l.best ? { ...l, best: view } : l })
  const coasters = park.coasters?.map((c) => { const { thrill } = readCoasters(park).get(c.id)!; return c.open !== undefined && thrill > c.best ? { ...c, best: thrill } : c })
  const next = settled(run, { day, best, ...(lines ? { lines } : {}), ...(coasters ? { coasters } : {}) })
  setPark(run, landed ? land(next, day) : next)
  const over = eveningDawn(run, run.today.guests), said = lastDayDawn(run, run.today.guests)
  run.past.push(run.today)
  run.today = emptyDay(day + 1)
  run.passed.fill(0)
  run.used.clear()
  tell(run, { kind: 'month', day: day + 1 })
  if (over) tell(run, { kind: 'evening', evening: over })
  if (said && isBig(said)) tell(run, { kind: 'lastDay', day: said })
  if (run.stage === 'closing' && run.move) yearGoes(run)
}

/** The year the zoo has to close goes on by a month (move.ts): its money is the zoo's own, and its lines are said a while into the month (RUN_WHEN.news). */
function yearGoes(run: Run): void {
  // As the year is out he leaves: what he promised is fetched and paid for first.
  if (run.move!.month + 1 >= MOVE_CLOCK.months) {
    giftGoes(run)
    leftOpen(run)
  }
  const out = stepMove({ ...run.move!, park: settled(run) }, { type: 'month' })
  if (!out.ok) return
  run.move = carried(run, out.state)
  const news = out.heard.filter((line) => line === 'noDice' || line === 'nothingGreat' || line === 'lease' || line === 'resorts')
  run.toSay = news.length ? news : undefined
  if (run.move.moved) run.stage = 'moved'
}
function newsComes(run: Run): void {
  for (const news of run.toSay ?? []) tell(run, { kind: 'news', news })
  run.toSay = undefined
}
/** What the last month of the closing year asked for is over, and another takes its place. */
function offersTurn(run: Run): void {
  if (run.stage !== 'closing' || !run.move || run.move.month === 0) return
  giftGoes(run)
  leftOpen(run)
  offerComes(run, run.move.month)
}
/** A new kind for the garden. */
function shedTurns(run: Run): void {
  const piece = shedBrings(run.park)
  if (!piece) return
  setPark(run, settled(run, { shed: [...run.park.shed!, piece] }))
  tell(run, { kind: 'shed', piece })
}
/** The move's state with the clock's money in place of the month it would have added, and what the council pays for the zoo as it stands. */
const carried = (run: Run, s: MoveState): MoveState => ({ ...s, park: settled(run), moved: s.moved && { ...s.moved, cashM: cashOf(run), councilM: councilOf({ ...run, move: s }).m } })

export function payLobby(run: Run): boolean {
  if (run.stage !== 'closing' || !run.move) return false
  const out = stepMove({ ...run.move, park: settled(run) }, { type: 'lobby' })
  if (!out.ok) return false
  setPark(run, settled(run, { cashM: cashOf(run) - MOVE_CLOCK.lobbyM }))
  run.move = carried(run, out.state)
  return true
}

export function moveAway(run: Run): boolean {
  if (run.stage !== 'closing' || !run.move) return false
  giftGoes(run)
  const out = stepMove({ ...run.move, park: settled(run) }, { type: 'move' })
  if (!out.ok) return false
  lastDayUnheld(run)
  run.move = carried(run, out.state)
  run.stage = 'moved'
  return true
}

/** He turned round on the farewell page: the zoo goes on where he had left it. */
export function turnBack(run: Run): boolean {
  const back = run.stage === 'moved' && run.move ? stayed(run.move) : null
  if (!back) return false
  run.move = { ...back, park: settled(run) }
  run.stage = 'closing'
  return true
}

/** The clock's own marks: the letters, each at its own time; what comes once a month, each at its moment; and the month's end. */
export function datesTick(run: Run): void {
  const { tick } = run
  if (ofMonth(tick) === 0) turn(run)
  if (run.stage === 'moved') return
  if (isStep(tick)) {
    if (idleMoney(run)) coasterComes(run)
    run.today.most = Math.max(run.today.most ?? 0, run.parties.reduce((n, p) => n + p.size, 0))
  }
  mends(run)
  if (isAt(tick, RUN_WHEN.news)) newsComes(run)
  if (isAt(tick, RUN_WHEN.offer)) offersTurn(run)
  if (isAt(tick, RUN_WHEN.shed)) shedTurns(run)
  if (isAt(tick, RUN_WHEN.fares)) goneFares(run)
  if (isAt(tick, RUN_WHEN.carers)) carersSettle(run)
  const owed = isAt(tick, RUN_WHEN.party) ? furtherPays(run) : null
  if (owed) {
    setPark(run, settled(run, { cashM: cashOf(run) + owed.m }))
    tell(run, { kind: 'party', ...owed, again: true })
  }
  if (run.letterAt !== null && tick >= run.letterAt) postComes(run)
  if (run.sealed && tick >= run.sealed.opensAt) openLetter(run)
  if (isLast(tick)) {
    judge(run)
    theyLook(run)
  }
}

// ---------------------------------------------------------------- the player's acts

/** One click as the rules take it, at this tick, with the clock's money. */
export function actNow(run: Run, action: Action, same = false): Outcome {
  const before = run.park.sale, was = run.park, from = settled(run)
  const out = act(from, action)
  if (!out.ok) return out
  // Nobody buys what is not in its pen: sold in the moment before the men went out, there was no pen to get out of, and the page stood still for good (2026-12-23).
  if (run.escape?.case.pens.some((id) => !out.park.pens.some((p) => p.id === id))) return { ok: false, refusal: { code: 'out' } }
  setPark(run, out.park)
  goneNow(run, was, action)
  if (was.lines !== out.park.lines || was.coasters !== out.park.coasters) ridesChanged(run, was)
  // One a month goes straight into a crate; one that is given a pen makes way for the next.
  if (before && !out.park.sale && action.type !== 'ahead') tell(run, { kind: 'sale', species: saleComes(run), why: 'room' })
  const piece = shedNow(run.park)
  if (piece) {
    setPark(run, { ...run.park, shed: [...run.park.shed!, piece] })
    tell(run, { kind: 'shed', piece })
  }
  didNow(run, action, from, same)
  if (nightAhead(run.park)) cutNow(run)
  return out
}

/** The morning after the cut's night (04 8.5): the clock goes on with the next month, and nobody has come in the last. */
export function morningNow(run: Run, report: NightReport): boolean {
  if (!run.cut) return false
  setPark(run, morningAfter(settled(run), report))
  run.cut = false
  run.parties = []
  run.keepers = []
  run.came = 0
  run.cameAt.fill(0)
  run.tick = (monthsAt(run.tick) + 1) * MONTH_TICKS - 1
  return true
}
