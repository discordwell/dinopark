/**
 * The parties' asks as dates on the running clock (R247), and a day's end. An ask is met the moment the day's count
 * reaches it, late and missed by the same rules as the day that was run by a button (frontback/day.ts): short by under
 * a tenth on its date, one day more for a fee; short by more, the bridge's days once; then missed. Nothing here stops
 * the clock but an animal out of its pen and the cut.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { BRIDGE, DAY, FB_SPECIES, ICE_AGE, LAND, NEAR_MISS, ROUNDS } from '../data/frontBack.ts'
import { COASTER, COASTER_ENJOYED_DAYS } from '../data/coaster.ts'
import { MOVE_CLOCK } from '../data/theMove.ts'
import { FURTHER, RUN_CLOCK, RUN_ESCAPE, RUN_LETTERS, RUN_MISSED, RUN_ROUNDS } from '../data/running.ts'
import { act, layLanesForStandingPens, type Action, type Outcome } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import { attackOn, land, landsOn, nightAhead, projectOf } from '../frontback/iceAge.ts'
import { morningAfter, type NightReport } from '../frontback/morning.ts'
import { readCoasters } from '../frontback/coasterRead.ts'
import { readLines } from '../frontback/line.ts'
import { moveStart, stayed, stepMove, type MoveState } from '../frontback/move.ts'
import type { FbPark, RoundRecord } from '../frontback/park.ts'
import { STAR_ROUND, mendTurns } from '../frontback/rules.ts'
import { DAY_TICKS, GATE_TO, OPEN_TICKS, daysAt, ofDay, tickAt } from './clock.ts'
import { didNow } from './back.ts'
import { carersEvening, carersMorning } from './carers.ts'
import { councilOf } from './council.ts'
import { eveningDawn } from './evening.ts'
import { pageMorning, pagePrinted } from './firstPage.ts'
import { furtherFor, furtherPays, theyLook } from './further.ts'
import { goneFares, goneNow } from './gone.ts'
import { isBig, lastDayDawn, lastDayUnheld } from './lastDay.ts'
import { giftGoes, leftOpen, offerComes, saleComes } from './offers.ts'
import { ridesChanged } from './ride.ts'
import { shedBrings, shedNow } from './shed.ts'
import { cashOf, emptyDay, tell, type Run } from './state.ts'

const SPECIES = Object.keys(FB_SPECIES) as SpeciesId[]
const LAMPS_LIT = tickAt(FURTHER.dusk.at)

/** The round's ask: the guests its party counts in one day; on a day late, what will do. Null when no party asks. */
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

/**
 * The post a stamp was waiting for: what the last party owes, once, and the next letter, which lies there unopened (R308).
 * After the zoo's last ask some mornings bring none. The first letter of all is opened as it comes: nothing is built yet.
 */
function postComes(run: Run): void {
  run.letterAt = null
  if (run.tick <= RUN_LETTERS.postTicks) return void tell(run, { kind: 'letter', round: 0, grantM: RUN_ROUNDS[0]!.grantM })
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
  // The first morning nobody wants anything, and he has money: something of his own to lay (R324). And while the newest ride has not been open for two days, the bad news waits (R325).
  if (last) coasterComes(run)
  if (last && (run.park.day + 1 - run.park.record.at(-1)!.day <= RUN_LETTERS.quietDays || enjoys(run.park) || run.further)) {
    run.letterAt = run.tick + DAY_TICKS
    carersMorning(run)
    pageMorning(run)
    return
  }
  if (!last && !RUN_ROUNDS[round]) return
  run.sealed = { round, opensOn: run.park.day + 1 + (last ? RUN_LETTERS.lastWaits : RUN_LETTERS.waits) }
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
/** Asked on the hour: the money lies about, and every kind that can be bought has been. */
const idleMoney = (run: Run): boolean => run.coaster === undefined && run.park.round >= COASTER.round && cashOf(run) >= COASTER.comesAtM && SPECIES.every((s) => FB_SPECIES[s].round > run.park.round || run.park.pens.some((p) => p.species === s))

/** What he has paid for land in the last days, $M: the sale of it is not through when the zoo's end comes, and the money is his again. He has the use of it till he goes. */
const landBackM = (park: FbPark): number => (park.landOn ?? []).reduce((m, day, i) => m + (park.day - day <= LAND.backDays ? LAND.plots[park.bought - park.landOn!.length + i]?.priceM ?? 0 : 0), 0)

/** The letter that lies there, opened by the player or on its own morning: the next party's ask, or the year the zoo has to close. */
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
  // Its day is counted, unless the gate has shut on it.
  const opening = settled(run, { round, deadline: run.park.day + spec.days + (ofDay(run.tick) >= GATE_TO ? 1 : 0), bridged: false, late: false, grantShare: 1 })
  const opened: FbPark = { ...opening, ...projectOf(opening) }
  // The keepers' first lanes, to pens that stood before there were any, are paid out of this letter's own money and not from the
  // purse, and the letter says so (R327: three of three had lost $2M to $3.4M by opening it, for lanes nobody had asked for).
  const laid = round === STAR_ROUND.kept ? layLanesForStandingPens({ ...opened, cashM: 1e6 }) : null
  const lanesM = laid ? 1e6 - laid.cashM : 0
  if (laid && lanesM > 0) {
    tell(run, { kind: 'lanes', pens: opened.pens.map((p) => p.id), m: lanesM })
    setPark(run, { ...laid, cashM: opened.cashM, grantShare: Math.max(0, 1 - lanesM / spec.grantM) })
  } else setPark(run, opened)
  run.openedOn = run.park.day + 1
  if (round === DAY.firstSirenRound) run.firstEscapeOn = run.openedOn + RUN_ESCAPE.firstDay - 1
  tell(run, { kind: 'letter', round, grantM: paysM(run.park) })
  return true
}

function stamp(run: Run, kind: 'met' | 'late' | 'bridge' | 'missed', counted: number, demand: number): void {
  const { round } = run.park
  let next = settled(run)
  if (kind === 'met' || kind === 'missed') {
    next = { ...next, record: [...next.record, record(run, kind === 'met', counted)], grantShare: kind === 'met' ? next.grantShare : RUN_MISSED.nextGrantShare }
    if (kind === 'met' && run.park.late) next = { ...next, cashM: next.cashM - NEAR_MISS.feeM }
    // What was lent to meet the ask is wanted back when it was not (a zoo that waited three asks out was the richest of all).
    if (kind === 'missed') next = { ...next, cashM: next.cashM - Math.max(0, Math.min(next.cashM, BRIDGE.loanM)) }
    run.letterAt = (daysAt(run.tick) + 1) * DAY_TICKS + RUN_LETTERS.postTicks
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
  const ask = askOf(run)
  if (ask === null || run.today.counted < ask || run.park.round === ICE_AGE.round) return
  stamp(run, 'met', run.today.counted, ROUNDS[run.park.round]!.guests)
}

/** Nightfall: a date come and its ask not met is decided. */
function judge(run: Run): void {
  const ask = askOf(run)
  if (ask === null || run.park.day + 1 < run.park.deadline) return
  const { counted } = run.today
  const demand = ROUNDS[run.park.round]!.guests
  if (counted >= ask) return stamp(run, 'met', counted, demand)
  if (run.park.bridged) return stamp(run, 'missed', counted, demand)
  const nearly = !run.park.late && NEAR_MISS.share > 0 && reading(run.park).breaches.length === 0 && counted >= demand * (1 - NEAR_MISS.share)
  stamp(run, nearly ? 'late' : 'bridge', counted, demand)
}

/** Dawn: the day before is done; what a day's end did to the park (frontback/day.ts) is done to it. */
function dawn(run: Run): void {
  const { park } = run
  const day = daysAt(run.tick)
  const mended = park.broken.length ? mendTurns(park, reading(park)).filter((m) => m.days === 1).map((m) => m.pen) : []
  const landed = landsOn(park) === day
  const best = !park.best || run.today.guests > park.best.guests ? { day, guests: run.today.guests } : park.best
  // What a new pen under a gondola adds goes on its station's board.
  const lines = park.lines?.map((l) => { const { view } = readLines(park).get(l.id)!; return l.open && view > l.best ? { ...l, best: view } : l })
  const coasters = park.coasters?.map((c) => { const { thrill } = readCoasters(park).get(c.id)!; return c.open !== undefined && thrill > c.best ? { ...c, best: thrill } : c })
  const piece = shedBrings(park)
  const next = settled(run, { day, best, ...(lines ? { lines } : {}), ...(coasters ? { coasters } : {}), ...(piece ? { shed: [...park.shed!, piece] } : {}), ...(mended.length ? { broken: park.broken.filter((id) => !mended.includes(id)) } : {}) })
  setPark(run, landed ? land(next, day) : next)
  const over = eveningDawn(run, run.today.guests), said = lastDayDawn(run, run.today.guests)
  run.past.push(run.today)
  run.today = emptyDay(day + 1)
  run.passed.fill(0)
  run.used.clear()
  tell(run, { kind: 'morning', day: day + 1 })
  if (over) tell(run, { kind: 'evening', evening: over })
  if (said && isBig(said)) tell(run, { kind: 'lastDay', day: said })
  if (piece) tell(run, { kind: 'shed', piece })
  goneFares(run)
  if (run.stage === 'closing' && run.move) month(run)
}

/** The year the zoo has to close turns a month each dawn (move.ts): its lines are said on the clock, its money is the zoo's own. */
function month(run: Run): void {
  giftGoes(run)
  leftOpen(run)
  const out = stepMove({ ...run.move!, park: settled(run) }, { type: 'month' })
  if (!out.ok) return
  run.move = carried(run, out.state)
  for (const line of out.heard) if (line === 'noDice' || line === 'nothingGreat' || line === 'lease' || line === 'resorts') tell(run, { kind: 'news', news: line })
  if (run.move.moved) run.stage = 'moved'
  else offerComes(run, run.move.month)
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

/** The clock's own marks: letters, nightfall and dawn. */
export function datesTick(run: Run): void {
  const t = ofDay(run.tick)
  if (t === 0) dawn(run)
  if (t % RUN_CLOCK.hourTicks === 0 && idleMoney(run)) coasterComes(run)
  if (t === OPEN_TICKS) {
    tell(run, { kind: 'night', day: run.park.day + 1 })
    judge(run)
    theyLook(run)
    carersEvening(run)
  }
  if (t === LAMPS_LIT) run.today.dusk = run.parties.reduce((n, p) => n + p.size, 0)
  const owed = t === RUN_LETTERS.postTicks ? furtherPays(run) : null
  if (owed) {
    setPark(run, settled(run, { cashM: cashOf(run) + owed.m }))
    tell(run, { kind: 'party', ...owed, again: true })
  }
  if (run.letterAt !== null && run.tick >= run.letterAt) postComes(run)
  if (run.sealed && t === RUN_LETTERS.postTicks && run.park.day + 1 >= run.sealed.opensOn) openLetter(run)
}

// ---------------------------------------------------------------- the player's acts

/** One click as the rules take it, at this tick, with the clock's money. */
export function actNow(run: Run, action: Action): Outcome {
  const before = run.park.sale, was = run.park, from = settled(run)
  const out = act(from, action)
  if (!out.ok) return out
  // Nobody buys what is not in its pen: sold in the moment before the men went out, there was no pen to get out of, and the page stood still for good (2026-12-23).
  if (run.escape?.case.pens.some((id) => !out.park.pens.some((p) => p.id === id))) return { ok: false, refusal: { code: 'out' } }
  setPark(run, out.park)
  if (action.type === 'fence' && action.fence !== 'wire') run.fenced = new Map([...(run.fenced ?? []), [action.id, run.tick]])
  goneNow(run, was, action)
  if (was.lines !== out.park.lines || was.coasters !== out.park.coasters) ridesChanged(run, was)
  // One a month goes straight into a crate; one that is given a pen makes way for the next.
  if (before && !out.park.sale && action.type !== 'ahead') tell(run, { kind: 'sale', species: saleComes(run), why: 'room' })
  const piece = shedNow(run.park)
  if (piece) {
    setPark(run, { ...run.park, shed: [...run.park.shed!, piece] })
    tell(run, { kind: 'shed', piece })
  }
  didNow(run, action, from)
  if (nightAhead(run.park)) cutNow(run)
  return out
}

/** The morning after the cut's night (04 8.5): the clock goes on from the next dawn. */
export function morningNow(run: Run, report: NightReport): boolean {
  if (!run.cut) return false
  setPark(run, morningAfter(settled(run), report))
  run.cut = false
  run.parties = []
  run.keepers = []
  // The night the game played was this day's: the clock stands at the dawn after it.
  run.tick = (daysAt(run.tick) + 1) * DAY_TICKS - 1
  return true
}
