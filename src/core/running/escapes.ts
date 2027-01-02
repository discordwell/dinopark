/**
 * Small breaks of the running zoo (R268, R450): who is next, when it goes, and what a break leaves behind. Each animal's unrest decides it
 * (running/unrest.ts), stepped as the clock runs. The control screen plays it (src/core/control, src/game/control); the clock stands meanwhile
 * and takes its result. The page asks at every tick whether one is due, and what comes is put in the log.
 */
import { book } from './books.ts'
import { DAY } from '../data/frontBack.ts'
import { MONTH_TICKS, UNREST } from '../data/breaks.ts'
import { RUN_CLOCK, RUN_ESCAPE } from '../data/running.ts'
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
import { talkAfter, toldAfter } from './weight.ts'
import { STEP_TICKS, heldWith, lastStep, breakOf, caseSeed, causesOf, foretold, goingOf, holdsOf, isOwed, moment, named, namedOn, nextOf, owedOf, quieted, reckoned, steppedOn, stirsOf, weaker, type Done, type Goes, type Herd, type Next } from './unrest.ts'
import { STORM } from '../data/storm.ts'
import { canGo, goesOnTick, hasCurrent, isClosed, outOfMonth, soonerOf, stirsMost, stormShut, stormsOn, withStorm } from './storm.ts'
import { eveningAhead } from './evening.ts'

/**
 * The zoo's animals; null while none of them goes: before the first round with keepers, and on the day he has given the town, when all the
 * keepers are about (R382). The first of all is owed to everybody, and it is a quiet one: he learns the screen by it. With a strong fence round that
 * one the first is a storm (storm.ts), or whoever is restless by himself before it.
 */
function herdOf(run: Run): Herd | null {
  if ((lastDayNow(run)?.paidM ?? 0) > 0 || run.park.round < DAY.firstSirenRound || (run.firstEscapeOn !== null && run.park.day + 1 < run.firstEscapeOn)) return null
  const h = { park: run.park, unrest: run.unrest, shut: (pen: number): boolean => run.shut.has(pen) || !leadsOut(run.park, pen) }
  const owed = run.met.length ? null : run.first === undefined ? owedOf(h)?.pen ?? null : isOwed(h, run.first) ? run.first : null
  return { ...h, named: new Map([...(run.named ?? [])].map(([pen, since]) => [pen, (lastStep(run.tick) - since) / MONTH_TICKS])), only: owed !== null, owed }
}
/** Months until another can go: none does so soon after the last. */
const restLeft = (run: Pick<Run, 'met' | 'tick' | 'lastOver'>): number => (run.met.length ? Math.max(0, UNREST.rests - (run.tick - run.lastOver) / MONTH_TICKS) : 0)
/** Who goes next, by itself or in a storm, and in how many ticks, as the zoo stands. */
function nextIn(run: Run): { readonly next: Next | null; readonly ticks: number } {
  const h = herdOf(run), first = h && nextOf(h)
  if (!h) return { next: null, ticks: Infinity }
  const late = moment(run.seed, run.met.length), since = run.met.length ? run.tick - run.lastOver : null
  // Who it is then, and who goes with it (unrest.ts foretold); when it can be, as it stands.
  const next = first && { ...(nextOf(foretold(h, reckoned(first, late, since, run.tick))) ?? first), months: first.months, near: first.near }
  return soonerOf(next, run.storms?.now, run.tick, late, since, (_, of) => of)
}
/** Who is next as the zoo stands, and in how many months; null where nobody can go. */
export function nextNow(run: Run): Next | null {
  const { next } = nextIn(run)
  return next && { ...next, months: Math.max(next.months, restLeft(run)) }
}
interface Comes { readonly park: FbPark; readonly tick: number; readonly unrest: Run['unrest']; readonly storms: Run['storms']; readonly all: readonly Goes[]; readonly later: readonly Goes[] }
const comes = new WeakMap<Run, Comes>()
function comesNow(run: Run): Comes {
  const { park, tick, unrest, storms } = run, was = comes.get(run)
  if (was && was.park === park && was.tick === tick && was.unrest === unrest && was.storms === storms) return was
  const h = herdOf(run), rest = restLeft(run), going = h ? goingOf(h) : []
  const all = h ? withStorm(going.filter(named).map((g) => (g.months < rest ? { ...g, months: rest } : g)), storms?.now, tick, (g) => g.pen === storms!.now!.pen, (_, g) => g) : []
  const now = { park, tick, unrest, storms, all, later: going.filter((g) => !all.some((a) => a.pen === g.pen)) }
  comes.set(run, now)
  return now
}
/** Whom the Threat window names (unrest.ts `comingOf`); asked for several times a frame. */
export const comingNow = (run: Run): readonly Goes[] => comesNow(run).all
/** Those it does not name yet, and who will go all the same if they are kept as they are. */
export const laterNow = (run: Run): readonly Goes[] => comesNow(run).later
/** For how many months one that goes for what it lacks would be held by what helps it (unrest.ts). */
export const heldFor = (run: Run, pen: number, done: Done): number => { const h = herdOf(run); return h ? Math.max(heldWith(h, pen, done), restLeft(run)) : Infinity }
/** Its pens by their fences, the weakest first. */
export const pensByFence = (run: Run): readonly number[] => [...holdsOf(run)].sort(weaker).map((h) => h.pen)
/** Whether a wire fence holds this one for good, so that a strong one would be money for nothing. Before it is settled who is owed the first escape it can be said of nobody. */
export const wireEnough = (run: Run, pen: number): boolean => (run.met.length > 0 || (run.first !== undefined && run.first !== pen)) && stirsOf(run.park).find((s) => s.pen === pen)?.wireDoes === true
/** Each step of the clock: the zoo's animals grow more restless, or less. While people camp by a fence it goes twice as fast. */
export function unrestTick(run: Run): void {
  if (run.tick % STEP_TICKS !== 0) return
  const h = herdOf(run)
  if (!h) return
  run.unrest = steppedOn(h, (run.tick < run.campers ? 2 : 1) / UNREST.steps)
  run.named = namedOn({ ...h, unrest: run.unrest }, run.named ?? new Map(), run.tick)
  if (run.first === undefined && h.owed !== null) run.first = h.owed
  stormTick(run, h)
}
/** The storms: from the first escape on, which is one itself where the one that was to go has a strong fence already. */
function stormTick(run: Run, h: Herd): void {
  const first = run.met.length === 0, { tick, seed } = run
  if (first && h.owed !== null) return
  const kept = run.storms ?? { n: 0, since: first ? tick : run.lastOver }, { within, from, by } = STORM.first
  run.storms = stormsOn(kept, {
    seed, tick,
    first: first ? Math.min(Math.max(kept.since + months(STORM.told + createRng(seed).fork('storm:first').next() * within), months(from)), months(by - STORM.lasts)) : null,
    soonest: (on) => outOfMonth(Math.max(on, first ? 0 : run.lastOver + months(UNREST.rests)), eveningAhead(run)?.on ?? null),
    pick() { const pen = hasCurrent(h) ? stirsMost(h, first) : null; return pen === null ? null : { pen } },
    stands: (s) => hasCurrent(h) && canGo(h, s.pen),
  })
}
/** He closes the zoo for the storm that is told, or opens it again. */
export function closesForStorm(run: Run, shut: boolean): boolean {
  const storms = stormShut(run.storms, shut, run.tick)
  if (storms) run.storms = storms
  return storms !== null
}

/** The break this zoo would have now, by its pens, its fences and how they are fed alone. */
export function caseNow(run: Run): Case | null {
  const next = nextNow(run)
  return next && { ...breakOf(run.park, next.pens, caseSeed(run.seed, run.met.length), next.storm, causesOf(next)), ...(isClosed(run.storms?.now, run.tick) ? { empty: true as const } : {}) }
}
/** Seconds of the clock's first speed until the next one is out, to the tick; null where nobody is about to, and while it only waits for people to come. */
export function outIn(run: Run): number | null {
  const { next } = nextIn(run)
  if (!next || (!next.storm && !run.parties.length)) return null
  return (goesOnTick(next, run.storms?.now, moment(run.seed, run.met.length), run.met.length ? run.tick - run.lastOver : null, run.tick) - run.tick) / RUN_CLOCK.ticksASecond
}
/** Ticks until the next one goes, as the zoo stands; Infinity where nobody ever does. */
export const goesIn = (run: Run): number => (run.escape || run.cut || run.stage === 'moved' ? Infinity : nextIn(run).ticks)
/** The break that begins at this tick, or null; asked at every tick, answered as unrest is reckoned, only while there are people, or in a storm, and never once the light has gone on an evening of his. */
export function dueEscape(run: Run): Case | null {
  if (run.tick % STEP_TICKS !== 0 || eveningOn(run) || goesIn(run) !== 0) return null
  return run.parties.length > 0 || nextNow(run)!.storm ? caseNow(run) : null
}

/** It is out: people near its pen run for the gate. */
export function breakOut(run: Run, c: Case): boolean {
  if (run.escape || c.pens.some((id) => !penById(run.park, id))) return false
  run.escape = { case: c, tick: run.tick }
  run.met.push(c.kind)
  run.lastOut = c.pens[0]!
  if (c.rain && run.storms?.now) run.storms = { ...run.storms, now: { ...run.storms.now, went: true } }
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
  for (const a of r.animals) if (a.at !== undefined) draft.pens = happenedTo(draft.pens, a.pen, { what: 'out', ...where, at: a.at, came: { ...(a.why ? { why: a.why } : {}), killed: r.killed, hurt: r.menHurt, billM: r.billM } })
  setPark(run, afterEscape(draft, r))
  run.today.escapesM += r.billM
  book(run.today, 'escapes', r.billM)
  if (clean) for (const a of r.animals) run.shut.set(a.pen, run.tick + months(RUN_ESCAPE.shut))
  const told = toldAfter(run.talk, run.tick, r)
  run.talk = talkAfter(run.talk, run.tick, r)
  run.escape = null
  run.lastOver = run.tick
  run.ended = { ...where, result: r, ...(told ? { told } : {}) }
  run.unrest = quieted(run.unrest, r.animals.map((a) => a.pen))
  tell(run, { kind: 'back', result: r })
  return true
}
