/**
 * The parties' asks as dates on the running clock (R247), and a day's end. An ask is met the moment the day's count
 * reaches it, late and missed by the same rules as the day that was run by a button (frontback/day.ts): short by under
 * a tenth on its date, one day more for a fee; short by more, the bridge's days once; then missed. Nothing here stops
 * the clock but an animal out of its pen and the cut.
 */
import { BRIDGE, DAY, ICE_AGE, NEAR_MISS, ROUNDS } from '../data/frontBack.ts'
import { MOVE_CLOCK } from '../data/theMove.ts'
import { RUN_CLOCK, RUN_ESCAPE, RUN_GUESTS, RUN_LETTERS, RUN_ROUNDS } from '../data/running.ts'
import { createRng } from '../rng.ts'
import { act, layLanesForStandingPens, type Action, type Outcome } from '../frontback/actions.ts'
import { answersFor, breakoutChance, type Answer } from '../frontback/day.ts'
import { reading } from '../frontback/hand.ts'
import { attackOn, land, landsOn, nightAhead, projectOf } from '../frontback/iceAge.ts'
import { morningAfter, type NightReport } from '../frontback/morning.ts'
import { moveStart, stepMove, type MoveState } from '../frontback/move.ts'
import { draftOf, penById, penEnds, type FbPark, type RoundRecord } from '../frontback/park.ts'
import { STAR_ROUND, mendTurns } from '../frontback/rules.ts'
import { DAY_TICKS, OPEN_TICKS, daysAt, ofDay, tickAt } from './clock.ts'
import { scatter } from './guests.ts'
import { cashOf, emptyDay, tell, type Result, type Run } from './state.ts'

/** The round's ask: the guests its party counts in one day; on a day late, what will do. Null when no party asks. */
export function askOf(run: Pick<Run, 'park' | 'stage' | 'letterAt'>): number | null {
  const spec = ROUNDS[run.park.round]
  if (run.stage !== 'rounds' || !spec || run.park.over || run.letterAt !== null) return null
  return run.park.late ? Math.ceil(spec.guests * (1 - NEAR_MISS.share)) : spec.guests
}

/** The park with the clock's money settled into its cash. */
const settled = (run: Run, change: Partial<FbPark> = {}): FbPark => ({ ...run.park, cashM: cashOf(run), ...change })
function setPark(run: Run, park: FbPark): void {
  run.park = park
  run.flowM = 0
}

const record = (run: Run, met: boolean, counted: number): RoundRecord => ({
  round: run.park.round, firstDeadline: met && !run.park.bridged && !run.park.late, met, bridged: run.park.bridged, late: run.park.late,
  day: run.park.day + 1, guests: counted,
})

/** The first letter, or the one a stamp was waiting for: the next party's, or the year the zoo has to close. */
function letterComes(run: Run): void {
  run.letterAt = null
  if (run.tick <= RUN_LETTERS.postTicks) return void tell(run, { kind: 'letter', round: 0, grantM: RUN_ROUNDS[0]!.grantM })
  const round = run.park.round + 1
  if (run.endsAt !== null && round >= run.endsAt) {
    run.stage = 'closing'
    run.move = moveStart(run.park)
    return void tell(run, { kind: 'news', news: 'closure' })
  }
  const spec = RUN_ROUNDS[round]
  if (!spec) return
  const grantM = spec.grantM * run.park.grantShare
  const opening = settled(run, { round, deadline: run.park.day + spec.days, bridged: false, late: false, grantShare: 1 })
  const opened: FbPark = { ...opening, cashM: opening.cashM + grantM, ...projectOf(opening) }
  setPark(run, round === STAR_ROUND.kept ? layLanesForStandingPens(opened) : opened)
  run.openedOn = run.park.day + 1
  if (round === DAY.firstSirenRound) run.firstEscapeOn = run.openedOn + RUN_ESCAPE.firstDay - 1
  tell(run, { kind: 'letter', round, grantM })
}

function stamp(run: Run, kind: 'met' | 'late' | 'bridge' | 'missed', counted: number, demand: number): void {
  const { round } = run.park
  let next = settled(run)
  if (kind === 'met' || kind === 'missed') {
    next = { ...next, record: [...next.record, record(run, kind === 'met', counted)], grantShare: kind === 'met' ? next.grantShare : BRIDGE.secondMissGrantShare }
    if (kind === 'met' && run.park.late) next = { ...next, cashM: next.cashM - NEAR_MISS.feeM }
    run.letterAt = (daysAt(run.tick) + 1) * DAY_TICKS + RUN_LETTERS.postTicks
  } else if (kind === 'late') next = { ...next, late: true, deadline: run.park.day + 2 }
  else next = { ...next, bridged: true, late: false, deadline: run.park.day + 1 + BRIDGE.days, cashM: next.cashM + BRIDGE.loanM, grantShare: next.grantShare * BRIDGE.nextGrantShare }
  // 04 8.3: the last round decided is the bell, and the bell is the cut.
  if (run.letterAt !== null && !ROUNDS[round + 1]) {
    run.letterAt = null
    next = { ...next, over: true }
    if (next.attack === null) next = { ...next, attack: attackOn(next, 'bell', run.park.day + 1) }
  }
  setPark(run, next)
  tell(run, { kind: 'stamp', stamp: kind, round, counted, demand, byDay: next.deadline })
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
  const next = settled(run, { day, best, ...(mended.length ? { broken: park.broken.filter((id) => !mended.includes(id)) } : {}) })
  setPark(run, landed ? land(next, day) : next)
  run.past.push(run.today)
  run.today = emptyDay(day + 1)
  run.passed.fill(0)
  tell(run, { kind: 'morning', day: day + 1 })
  if (run.stage === 'closing' && run.move) month(run)
}

/** The year the zoo has to close turns a month each dawn (move.ts): its lines are said on the clock, its money is the zoo's own. */
function month(run: Run): void {
  const out = stepMove({ ...run.move!, park: settled(run) }, { type: 'month' })
  if (!out.ok) return
  run.move = carried(run, out.state)
  for (const line of out.heard) if (line === 'noDice' || line === 'nothingGreat' || line === 'lease' || line === 'resorts') tell(run, { kind: 'news', news: line })
  if (run.move.moved) run.stage = 'moved'
}
/** The move's state with the clock's money in place of the month it would have added. */
const carried = (run: Run, s: MoveState): MoveState => ({ ...s, park: settled(run), moved: s.moved && { ...s.moved, cashM: cashOf(run) } })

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
  const out = stepMove({ ...run.move, park: settled(run) }, { type: 'move' })
  if (!out.ok) return false
  run.move = carried(run, out.state)
  run.stage = 'moved'
  return true
}

/** The clock's own marks: letters, nightfall and dawn. */
export function datesTick(run: Run): void {
  const t = ofDay(run.tick)
  if (t === 0) dawn(run)
  if (t === OPEN_TICKS) {
    tell(run, { kind: 'night', day: run.park.day + 1 })
    judge(run)
  }
  if (run.letterAt !== null && run.tick >= run.letterAt) letterComes(run)
}

// ---------------------------------------------------------------- an animal out of its pen

const ESCAPE_HOURS = RUN_ESCAPE.to - RUN_ESCAPE.from
/** On the hour, each pen's share of its day's chance; and the first one of the game, forced. */
export function escapesTick(run: Run): void {
  const day = run.park.day + 1
  if (run.lastEscapeDay === day || run.stage === 'moved' || !run.park.pens.length) return
  const t = ofDay(run.tick)
  const pens = reading(run.park).pens.filter((p) => !p.broken && !run.shut.has(p.pen.id))
  if (run.escapes === 0 && run.firstEscapeOn !== null && day >= run.firstEscapeOn && t === tickAt(RUN_ESCAPE.firstHour) && pens.length) {
    let top = pens[0]!, chance = -1
    for (const p of pens) {
      const c = breakoutChance(run.park, p.pen.id, p.kept)
      if (c > chance) { chance = c; top = p }
    }
    return breakOut(run, top.pen.id)
  }
  if (t % RUN_CLOCK.hourTicks !== 0 || t < tickAt(RUN_ESCAPE.from) || t >= tickAt(RUN_ESCAPE.to)) return
  for (const p of pens) {
    if (createRng(run.seed).fork(`out:${day}:${t}:${p.pen.id}`).next() < breakoutChance(run.park, p.pen.id, p.kept) / ESCAPE_HOURS) return breakOut(run, p.pen.id)
  }
}

export function breakOut(run: Run, pen: number): void {
  run.escape = { pen, tick: run.tick }
  run.escapes++
  run.lastEscapeDay = run.park.day + 1
  const p = penById(run.park, pen)
  if (p) scatter(run, penEnds(p).front, RUN_ESCAPE.scareCells)
  tell(run, { kind: 'out', pen })
}

/** The present card's answers, cheapest first (frontback/day.ts): what the clock waits on until a screen takes the escape. */
export const answersNow = (run: Run): readonly Answer[] => {
  const pen = run.escape ? penById(run.park, run.escape.pen) : undefined
  return pen ? answersFor(run.park, pen) : []
}
export const resultOf = (pen: number, a: Answer): Result => ({ pen, billM: a.billM, rounds: a.rounds, team: a.team })

/**
 * The escape is over, however it was played: its bill, its line in the park's history, and the pen shut a while. The one
 * place a result touches the park: what the control screen's says of each animal goes in here (its `afterEscape`).
 */
export function endEscape(run: Run, r: Result): boolean {
  if (!run.escape || run.escape.pen !== r.pen) return false
  const draft = draftOf(settled(run))
  draft.cashM -= r.billM
  draft.breakouts.push({ day: run.park.day + 1, round: run.park.round, pen: r.pen, team: r.team, rounds: r.rounds, steps: 0, billM: r.billM })
  setPark(run, draft)
  run.today.escapesM += r.billM
  run.shut.set(r.pen, run.tick + RUN_ESCAPE.shutTicks)
  // Guests hurt tell the rest: each party of them is one who came and did not see it.
  const d = run.draw.get(r.pen)
  if (d && r.hurt) d.word = Math.max(0, d.word - r.hurt / (RUN_GUESTS.party.length * 4))
  run.escape = null
  tell(run, { kind: 'back', pen: r.pen, billM: r.billM })
  return true
}

// ---------------------------------------------------------------- the player's acts

/** One click as the rules take it, at this tick, with the clock's money. */
export function actNow(run: Run, action: Action): Outcome {
  const out = act(settled(run), action)
  if (!out.ok) return out
  setPark(run, out.park)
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
