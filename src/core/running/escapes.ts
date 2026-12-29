/**
 * Small breaks of the running zoo (R268, R450): who is next, when it goes, and what a break leaves behind. Each animal's unrest decides it
 * (running/unrest.ts), stepped as the clock runs. The control screen plays it (src/core/control, src/game/control); the clock stands meanwhile
 * and takes its result. The page asks at every tick whether one is due, and what comes is put in the log.
 */
import { book } from './books.ts'
import { DAY } from '../data/frontBack.ts'
import { MONTH_TICKS, UNREST } from '../data/breaks.ts'
import { RUN_ESCAPE } from '../data/running.ts'
import { createRng } from '../rng.ts'
import { afterEscape, cleanEnd, type EscapeResult } from '../control/result.ts'
import { happenedTo } from '../frontback/moments.ts'
import { leadsOut } from '../control/cases.ts'
import type { Case } from '../control/state.ts'
import { draftOf, penById, penEnds, type FbPark } from '../frontback/park.ts'
import { dateOf, months } from './clock.ts'
import { scatter } from './guests.ts'
import { lastDayNow } from './lastDay.ts'
import { eveningOn } from './light.ts'
import { setPark, settled } from './rounds.ts'
import { tell, type Run } from './state.ts'
import { talkAfter } from './weight.ts'
import { STEP_TICKS, breakOf, comingOf, isOwed, moment, namedOn, nextOf, owedOf, quieted, steppedOn, ticksTo, type Goes, type Herd, type Next } from './unrest.ts'

/**
 * The zoo's animals; null while none of them goes: before the first round with keepers, and on the day he has given the town, when all the
 * keepers are about (R382). The first of all is owed to everybody, and it is a quiet one: he learns the screen by it. With a strong fence round that
 * one the debt is off (unrest.ts `owedOf`), and whoever is restless by himself goes.
 */
function herdOf(run: Run): Herd | null {
  if ((lastDayNow(run)?.paidM ?? 0) > 0 || run.park.round < DAY.firstSirenRound || (run.firstEscapeOn !== null && run.park.day + 1 < run.firstEscapeOn)) return null
  const h = { park: run.park, unrest: run.unrest, shut: (pen: number): boolean => run.shut.has(pen) || !leadsOut(run.park, pen) }
  const owed = run.met.length ? null : run.first === undefined ? owedOf(h)?.pen ?? null : isOwed(h, run.first) ? run.first : null
  return { ...h, named: new Map([...(run.named ?? [])].map(([pen, since]) => [pen, (run.tick - since) / MONTH_TICKS])), only: owed !== null, owed }
}
/** Months until another can go: none does so soon after the last. */
const restLeft = (run: Pick<Run, 'met' | 'tick' | 'lastOver'>): number => (run.met.length ? Math.max(0, UNREST.rests - (run.tick - run.lastOver) / MONTH_TICKS) : 0)
/** Who is next as the zoo stands, and in how many months; null where nobody can go. */
export function nextNow(run: Run): Next | null {
  const h = herdOf(run), next = h && nextOf(h)
  return next && { ...next, months: Math.max(next.months, restLeft(run)) }
}
const comes = new WeakMap<Run, { readonly park: FbPark; readonly tick: number; readonly unrest: Run['unrest']; readonly all: readonly Goes[] }>()
/** Whom the Threat window names (unrest.ts `comingOf`); asked for several times a frame. */
export function comingNow(run: Run): readonly Goes[] {
  const { park, tick, unrest } = run, was = comes.get(run)
  if (was && was.park === park && was.tick === tick && was.unrest === unrest) return was.all
  const h = herdOf(run), rest = restLeft(run), all = h ? comingOf(h).map((g) => (g.months < rest ? { ...g, months: rest } : g)) : []
  comes.set(run, { park, tick, unrest, all })
  return all
}
/** Each step of the clock: the zoo's animals grow more restless, or less. While people camp by a fence it goes twice as fast. */
export function unrestTick(run: Run): void {
  if (run.tick % STEP_TICKS !== 0) return
  const h = herdOf(run)
  if (!h) return
  run.unrest = steppedOn(h, (run.tick < run.campers ? 2 : 1) / UNREST.steps)
  run.named = namedOn({ ...h, unrest: run.unrest }, run.named ?? new Map(), run.tick)
  if (run.first === undefined && h.owed !== null) run.first = h.owed
}

/** The break this zoo would have now, by its pens, its fences and how they are fed alone. */
export function caseNow(run: Run): Case | null {
  const next = nextNow(run)
  return next && breakOf(run.park, next.pens, createRng(run.seed).fork(`case:${run.met.length}`).int(2147483648))
}
/** Ticks until the next one goes, as the zoo stands; Infinity where nobody ever does. */
export function goesIn(run: Run): number {
  const h = run.escape || run.cut || run.stage === 'moved' ? null : herdOf(run), next = h && nextOf(h)
  return next ? ticksTo(next, moment(run.seed, run.met.length), run.met.length ? run.tick - run.lastOver : null) : Infinity
}
/** The break that begins at this tick, or null; asked at every tick, answered as unrest is reckoned, only while there are people, and never once the light has gone on an evening of his. */
export function dueEscape(run: Run): Case | null {
  return run.tick % STEP_TICKS === 0 && run.parties.length > 0 && !eveningOn(run) && goesIn(run) === 0 ? caseNow(run) : null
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
 * a while, or broken when somebody was hurt or an animal was; a lost animal's stands empty (control/result.ts);
 * and what people tell of it brings fewer, or more, for some months (weight.ts).
 */
export function endEscape(run: Run, r: EscapeResult, where: { readonly on: string; readonly when: string } = { on: 'zoo', when: dateOf(run.park.day) }): boolean {
  if (!run.escape || run.escape.case.pens[0] !== r.pen) return false
  const draft = draftOf(settled(run))
  draft.cashM -= r.billM
  draft.breakouts.push({ day: run.park.day + 1, round: run.park.round, pen: r.pen, team: r.team, rounds: r.rounds, steps: 0, billM: r.billM })
  const clean = cleanEnd(r)
  for (const a of r.animals) if (a.at !== undefined) draft.pens = happenedTo(draft.pens, a.pen, { what: 'out', ...where, at: a.at })
  setPark(run, afterEscape(draft, r))
  run.today.escapesM += r.billM
  book(run.today, 'escapes', r.billM)
  if (clean) for (const a of r.animals) run.shut.set(a.pen, run.tick + months(RUN_ESCAPE.shut))
  run.talk = talkAfter(run.talk, run.tick, r)
  run.escape = null
  run.lastOver = run.tick
  run.unrest = quieted(run.unrest, r.animals.map((a) => a.pen))
  tell(run, { kind: 'back', result: r })
  return true
}
