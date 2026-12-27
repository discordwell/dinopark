/**
 * Small breaks of the running zoo (R268, R450): who is next, when it goes, and what a break leaves behind. Each animal's unrest decides it
 * (running/unrest.ts), stepped as the clock runs. The control screen plays it (src/core/control, src/game/control); the clock stands meanwhile
 * and takes its result. The page asks at every tick whether one is due, and what comes is put in the log.
 */
import { DAY } from '../data/frontBack.ts'
import { MONTH_TICKS, UNREST } from '../data/breaks.ts'
import { RUN_ESCAPE, RUN_OFFERS, RUN_TALK } from '../data/running.ts'
import { createRng } from '../rng.ts'
import { afterEscape, cleanEnd, type EscapeResult } from '../control/result.ts'
import { happenedTo } from '../frontback/moments.ts'
import { calledDay } from './clock.ts'
import type { Case } from '../control/state.ts'
import { draftOf, penById, penEnds } from '../frontback/park.ts'
import { DAY_TICKS } from './clock.ts'
import { scatter } from './guests.ts'
import { lastDayNow } from './lastDay.ts'
import { setPark, settled } from './rounds.ts'
import { tell, type Run } from './state.ts'
import { STEP_TICKS, breakOf, moment, nextOf, owedOf, quieted, steppedOn, type Herd, type Next } from './unrest.ts'

/**
 * The zoo's animals; null while none of them goes: before the first round with keepers, and on the day he has given the town, when all the
 * keepers are about (R382). The first of all is owed to everybody, and it is a quiet one: he learns the screen by it.
 */
function herdOf(run: Run): Herd | null {
  if ((lastDayNow(run)?.paidM ?? 0) > 0 || run.park.round < DAY.firstSirenRound || (run.firstEscapeOn !== null && run.park.day + 1 < run.firstEscapeOn)) return null
  const h = { park: run.park, unrest: run.unrest, shut: (pen: number): boolean => run.shut.has(pen) }, only = run.met.length === 0
  return { ...h, only, owed: only ? owedOf(h)?.pen ?? null : null }
}
/** Months until another can go: none does so soon after the last. */
const restLeft = (run: Pick<Run, 'met' | 'tick' | 'lastOver'>): number => (run.met.length ? Math.max(0, UNREST.rests - (run.tick - run.lastOver) / MONTH_TICKS) : 0)
/** Who is next as the zoo stands, and in how many months; null where nobody can go. */
export function nextNow(run: Run): Next | null {
  const h = herdOf(run), next = h && nextOf(h)
  return next && { ...next, months: Math.max(next.months, restLeft(run)) }
}
/** Each step of the clock: the zoo's animals grow more restless, or less. While people camp by a fence it goes twice as fast. */
export function unrestTick(run: Run): void {
  if (run.tick % STEP_TICKS !== 0) return
  const h = herdOf(run)
  if (h) run.unrest = steppedOn(h, (run.tick < run.campers ? 2 : 1) / UNREST.steps)
}
/** What the THREAT needle says, 0 to 1: how near the next one is, and people who camp by a fence on top of it. */
export const threatNow = (run: Run): number => { const next = nextNow(run); return next ? Math.min(1, next.near + (run.tick < run.campers ? RUN_OFFERS.campThreat : 0)) : 0 }

/** The break this zoo would have now, by its pens, its fences and how they are fed alone. */
export function caseNow(run: Run): Case | null {
  const next = nextNow(run)
  return next && breakOf(run.park, next.pens, createRng(run.seed).fork(`case:${run.met.length}`).int(2147483648))
}
/** The break that begins at this tick, or null; asked at every tick, answered as unrest is reckoned, and only while there are people. */
export function dueEscape(run: Run): Case | null {
  if (run.escape || run.cut || run.stage === 'moved' || run.tick % STEP_TICKS !== 0 || !run.parties.length) return null
  const h = herdOf(run), next = h && nextOf(h), late = moment(run.seed, run.met.length)
  if (!next || next.months > -late || (run.met.length && (run.tick - run.lastOver) / MONTH_TICKS < UNREST.rests + late)) return null
  return caseNow(run)
}

/** It is out: people near its pen run for the gate. */
export function breakOut(run: Run, c: Case): boolean {
  if (run.escape || c.pens.some((id) => !penById(run.park, id))) return false
  run.escape = { case: c, tick: run.tick }
  run.met.push(c.kind)
  run.lastOut = c.pens[0]!
  for (const id of c.pens) {
    scatter(run, penEnds(penById(run.park, id)!).front, RUN_ESCAPE.scareCells)
    tell(run, { kind: 'out', pen: id })
  }
  return true
}

/**
 * It is over, however it was played: the one place an escape touches the park. The bill is paid; the pens stand shut for
 * an hour, or broken when somebody was hurt or an animal was; a lost animal's place has a new one (control/result.ts);
 * and what people tell of it brings fewer, or more, for a day or two.
 */
export function endEscape(run: Run, r: EscapeResult, where: { readonly on: string; readonly when: string } = { on: 'zoo', when: calledDay(run, run.park.day) }): boolean {
  if (!run.escape || run.escape.case.pens[0] !== r.pen) return false
  const draft = draftOf(settled(run))
  draft.cashM -= r.billM
  draft.breakouts.push({ day: run.park.day + 1, round: run.park.round, pen: r.pen, team: r.team, rounds: r.rounds, steps: 0, billM: r.billM })
  const clean = cleanEnd(r)
  for (const a of r.animals) if (a.at !== undefined) draft.pens = happenedTo(draft.pens, a.pen, { what: 'out', ...where, at: a.at })
  setPark(run, afterEscape(draft, r))
  run.today.escapesM += r.billM
  if (clean) for (const a of r.animals) run.shut.set(a.pen, run.tick + RUN_ESCAPE.shutTicks)
  if (r.killed > 0) run.talk = { share: -Math.min(RUN_TALK.most, r.killed * RUN_TALK.aHurt), from: run.tick, ticks: RUN_TALK.hurtDays * DAY_TICKS, pen: r.pen, name: r.animals[0]!.name, hurt: r.killed }
  else if (clean) run.talk = { share: RUN_TALK.clean, from: run.tick, ticks: RUN_TALK.cleanDays * DAY_TICKS, pen: r.pen, name: r.animals[0]!.name }
  run.escape = null
  run.lastOver = run.tick
  run.unrest = quieted(run.unrest, r.animals.map((a) => a.pen))
  tell(run, { kind: 'back', result: r })
  return true
}
