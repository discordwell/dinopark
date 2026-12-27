/**
 * Small escapes of the running zoo (R268): when an animal gets out, which, and what the escape leaves behind. The
 * control screen plays it (src/core/control, src/game/control); the clock stands meanwhile and takes its result.
 *
 * When one is due is asked with the seconds the player has played since the last was over, which no rule knows: the page
 * asks (`dueEscape`), and what comes is put in the log, so the same log still gives the same zoo.
 */
import { DAY, FB_FENCE } from '../data/frontBack.ts'
import { WILD } from '../data/control.ts'
import { RUN_CLOCK, RUN_ESCAPE, RUN_OFFERS, RUN_TALK } from '../data/running.ts'
import { createRng } from '../rng.ts'
import { nextCase } from '../control/cases.ts'
import { afterEscape, cleanEnd, type EscapeResult } from '../control/result.ts'
import { happenedTo } from '../frontback/moments.ts'
import { calledDay } from './clock.ts'
import type { Case, CaseKind } from '../control/state.ts'
import { stirredBy, trainStirs } from '../frontback/coasterRead.ts'
import { breakoutChance } from '../frontback/day.ts'
import { reading } from '../frontback/hand.ts'
import { draftOf, penById, penEnds, type FbPark } from '../frontback/park.ts'
import { DAY_TICKS, ofDay, tickAt } from './clock.ts'
import { scatter, sendHome } from './guests.ts'
import { lastDayNow } from './lastDay.ts'
import { setPark, settled } from './rounds.ts'
import { tell, type Run, type Talk } from './state.ts'

/** Why an animal is the one: hunger, a coaster's trains that go by it, what it is behind wire, wire alone, or that it is the last left to try a strong fence. */
export type Restless = 'hungry' | 'stirred' | 'cabins' | 'hunter' | 'wire' | 'strong'
export interface Likely {
  readonly pen: number
  /** How likely it is to be out, its fence reckoned with: what the THREAT needle adds up. */
  readonly chance: number
  /** How likely it is to try: the same behind any fence. */
  readonly tries: number
  readonly why: Restless
}

/** How much sooner it has to try its fence for the trains for them to be named as why. */
const STIRRED = 0.4
const kept = new WeakMap<FbPark, readonly Likely[]>()
/** Each pen that can be got out of, the likeliest first. */
export function likelies(park: FbPark): readonly Likely[] {
  let out = kept.get(park)
  if (!out) {
    out = reading(park).pens.filter((p) => !p.broken).map((p): Likely => ({
      pen: p.pen.id, chance: breakoutChance(park, p.pen.id, p.kept), tries: breakoutChance(park, p.pen.id, p.kept) / FB_FENCE[p.pen.fence].risk,
      why: p.lack === 'bowl' ? 'hungry' : stirredBy(park, p.pen.id) >= STIRRED ? (trainStirs(park, p.pen.id) ? 'stirred' : 'cabins') : p.pen.fence !== 'wire' ? 'strong' : WILD[p.pen.species].nature === 'hunter' || WILD[p.pen.species].nature === 'tyrant' ? 'hunter' : 'wire',
    })).sort((a, b) => b.tries - a.tries || a.pen - b.pen)
    kept.set(park, out)
  }
  return out
}

type Resting = Pick<Run, 'park' | 'met' | 'stage' | 'tick' | 'lastOver' | 'firstEscapeOn' | 'holds' | 'lastDay'>
/** A strong fence held before anybody was out: the first is still to come, and soon. */
export const heldFirst = (run: Pick<Run, 'met' | 'holds'>): boolean => run.met.length === 0 && (run.holds?.length ?? 0) > 0
/**
 * How much of the rest before the next one is over, 0 to 1, by the player's own seconds. In the closing year the first two
 * are owed him before he can leave, however fast he runs the zoo (R284): the first at once, and for the second the four
 * minutes are the zoo's, as many ticks as four minutes have at the first speed. The island is named in its fifth month at the
 * soonest, and one who never hurries meets no two within four minutes of his own.
 */
function rested(run: Resting, quiet: number): number {
  // On the day he has given the town none of them goes for its fence (R382): all the keepers are about, and the day is theirs.
  if ((lastDayNow(run)?.paidM ?? 0) > 0) return 0
  if (run.park.round < DAY.firstSirenRound || (run.firstEscapeOn !== null && run.park.day + 1 < run.firstEscapeOn)) return 0
  const next = heldFirst(run), rest = next ? RUN_ESCAPE.nextSeconds : run.holds?.at(-1)?.tick === run.lastOver ? RUN_ESCAPE.heldSeconds : RUN_ESCAPE.restSeconds
  const own = quiet / (next || run.met.length ? rest : RUN_ESCAPE.firstSeconds)
  const zoos = !owed(run) ? 0 : next || run.met.length ? (run.tick - run.lastOver) / (rest * RUN_CLOCK.ticksASecond) : 1
  return Math.min(1, Math.max(own, zoos))
}
/** The first two are not left to chance in the closing year. */
const owed = (run: Pick<Run, 'met' | 'stage'>): boolean => run.stage === 'closing' && run.met.length < 2

/**
 * What the THREAT needle says, 0 to 1: how near the next one is. The pens' chances added up, high while one is sure to come
 * (the first two), and nothing just after an escape, when none can.
 */
export const threatNow = (run: Resting & Pick<Run, 'campers'>, quiet: number): number => needleOf(run, quiet, (p) => p.chance)
/** The same with every pen's tries: how soon the next is made, whatever holds it. */
const triesNow = (run: Resting & Pick<Run, 'campers'>, quiet: number): number => needleOf(run, quiet, (p) => p.tries)
function needleOf(run: Resting & Pick<Run, 'campers'>, quiet: number, of: (p: Likely) => number): number {
  const sum = likelies(run.park).reduce((n, p) => n + of(p), 0) / RUN_ESCAPE.fullThreat + (run.tick < run.campers ? RUN_OFFERS.campThreat : 0)
  const sure = run.met.length === 0 || owed(run)
  return Math.min(1, Math.max(sum, sure ? RUN_ESCAPE.dueThreat : 0)) * rested(run, quiet)
}

/**
 * The hour the first and the second come at when nothing is left to chance, its own in every zoo. A first of the closing
 * year comes before one o'clock, so that a hurried player's second falls in the third month, the emptiest there was.
 */
const hourOf = (run: Run): number =>
  RUN_ESCAPE.from + 0.5 + createRng(run.seed).fork(run.met.length ? 'second out' : 'first out').next() * (run.met.length === 0 && run.stage === 'closing' ? 2 : RUN_ESCAPE.to - RUN_ESCAPE.from - 1.5)

/** A try at a fence: the escape it would be, and the pen whose electric fence held, or null where it is out. */
export interface Try { readonly case: Case; readonly held: number | null }
const strong = (park: FbPark, pen: number): boolean => (penById(park, pen)?.fence ?? 'wire') !== 'wire'
/**
 * Whose strong fence among these nothing has tried yet: the first try at one it holds, whoever makes it. A stranger bought one after three
 * warnings and saw that very animal out three hours later: "electric fence for nothing" (day-2, 2026-12-24).
 */
export const untried = (park: FbPark, pens: readonly number[], tried: (pen: number) => boolean): number | null => pens.find((id) => strong(park, id) && !tried(id)) ?? null
/**
 * Who is not to be the first of all, in the order it is asked: none whose fence has held while anybody else is left, none behind a strong
 * one at all once enough have held; and where every fence is strong, one that has held (so what was bought last is never what fails).
 */
export const spared = (park: FbPark, holds: number, held: (pen: number) => boolean): readonly ((pen: number) => boolean)[] =>
  (holds === 0 ? [() => false] : [holds < RUN_ESCAPE.heldBefore ? held : (pen) => strong(park, pen), (pen) => !held(pen), () => false])
/** Whether a pen's fence has held a try. */
export const hasHeld = (run: Pick<Run, 'holds'>) => (pen: number): boolean => run.holds?.some((h) => h.pen === pen) === true
/**
 * Whether an electric fence holds a try, by a throw of its own, and whose (R332). Two strangers paid $3M again and again and saw the
 * very animal get out; measured, one alone of its kind was out as often behind it as behind wire, since only the choice among many
 * turned on the fence. Now it is the try that turns on it: the first is held, and after it one in two, whoever makes it; where two go
 * together each strong fence has its own throw, and one that holds is enough. `tried`: whose fence has held before; `roll`: a new throw at each call.
 */
export const heldBy = (park: FbPark, pens: readonly number[], tried: (pen: number) => boolean, roll: () => number): number | null => untried(park, pens, tried) ?? pens.find((id) => strong(park, id) && roll() < RUN_ESCAPE.holds) ?? null

/** The throws of a tick's fences, one after another. */
export const throwsOf = (seed: number, tick: number): (() => number) => { const rng = createRng(seed).fork(`holds:${tick}`); return () => rng.next() }

/**
 * The tick from which a strong fence nobody has tried may be tried: some hour of that day or the next, its own for each. Two of day-6's (2026-12-26, D251) were
 * tried seventeen minutes and two hours after they were bought: "felt a bit too well timed". 0 for one that has stood since before that was kept.
 */
export function triedFrom(run: Pick<Run, 'seed' | 'fenced'>, pen: number): number {
  const since = run.fenced?.get(pen)
  if (since === undefined) return 0
  const first = tickAt(RUN_ESCAPE.from), last = tickAt(RUN_ESCAPE.to), morning = Math.floor(since / DAY_TICKS) * DAY_TICKS
  const today = Math.max(first, since - morning + RUN_ESCAPE.freshHours * RUN_CLOCK.hourTicks), left = Math.max(0, last - today)
  const at = Math.floor(createRng(run.seed).fork(`fresh:${pen}:${since}`).next() * (left + last - first))
  return morning + (at < left ? today + at : DAY_TICKS + first + at - left)
}

/** Whether an animal goes for its fence at this tick, and what comes of it, `quiet` seconds of play after the last was over; asked at every tick, answered on the half hours. The first of all, and the first two of the closing year, are held by nothing but a fence nobody has tried. */
export function dueEscape(run: Run, quiet: number): Try | null {
  const t = ofDay(run.tick), half = RUN_CLOCK.hourTicks / 2
  if (run.escape || run.cut || run.stage === 'moved' || t % half !== 0 || t < tickAt(RUN_ESCAPE.from) || t > tickAt(RUN_ESCAPE.to)) return null
  if (!run.park.pens.length || !run.parties.length || rested(run, quiet) < 1) return null
  const c = caseNow(run)
  if (!c) return null
  const sure = run.met.length === 0 || owed(run), roll = createRng(run.seed).fork(`out:${run.tick}`).next(), fresh = untried(run.park, c.pens, hasHeld(run))
  if (fresh !== null && run.tick < triedFrom(run, fresh)) return null
  // Before the first of all what he bought is tried as its hour comes, and does not wait for the first's.
  const early = run.met.length === 0 && fresh !== null && (run.fenced?.has(fresh) || roll < RUN_ESCAPE.firstTry)
  if (!early && (sure ? t < tickAt(hourOf(run)) : roll >= (RUN_ESCAPE.anHour + RUN_ESCAPE.threatAdds * triesNow(run, quiet)) / 2)) return null
  return { case: c, held: sure ? fresh : heldBy(run.park, c.pens, hasHeld(run), throwsOf(run.seed, run.tick)) }
}

/** The kinds that have been tried, the oldest first: those that came to an escape, and those a fence held, each in its place. */
export const triedOf = (met: readonly CaseKind[], holds: readonly { readonly kind: CaseKind; readonly met: number }[] = []): readonly CaseKind[] =>
  (!holds.length ? met : [...met, undefined].flatMap((k, i) => [...holds.filter((h) => h.met === i).map((h) => h.kind), ...(k ? [k] : [])]))

/** The fence held: everybody leaves theirs alone for a while. */
export function fenceHeld(run: Run, pen: number, kind: CaseKind): boolean {
  if (run.escape || !penById(run.park, pen)) return false
  run.holds = [...(run.holds ?? []), { pen, tick: run.tick, kind, met: run.met.length }]
  run.lastOut = pen
  run.lastOver = run.tick
  run.talk = heldTalk(run.talk, run.tick, pen, penById(run.park, pen)!.name)
  tell(run, { kind: 'held', pen })
  return true
}
/** What people tell of a fence that held, where they are not still telling of somebody hurt. */
export const heldTalk = (was: Talk | null, tick: number, pen: number, name: string): Talk =>
  (was && was.share < 0 && tick < was.from + was.ticks ? was : { share: RUN_TALK.clean, from: tick, ticks: RUN_TALK.cleanDays * DAY_TICKS, pen, name })

const comes = new WeakMap<FbPark, { readonly of: string; readonly case: Case | null }>()
/**
 * The escape this zoo would have now, by its pens, its fences and its hunger alone: the next kind it has the animals for, from
 * the likeliest pens (control/cases.ts). It does not turn on the hour, so the animal THREAT names is the one that goes (R283).
 * Before the first of all is out, a fence that has held spares its animal (spared).
 */
export function caseNow(run: Run): Case | null {
  const of = turnsOn(run)
  let kept = comes.get(run.park)
  if (kept?.of !== of) comes.set(run.park, (kept = { of, case: drawn(run) }))
  return kept!.case
}
type Drawn = Pick<Run, 'park' | 'seed' | 'met' | 'holds' | 'lastOut' | 'shut'>
const triedIn = (run: Drawn): readonly CaseKind[] => (run.met.length ? triedOf(run.met, run.holds) : [])
/** All of a run that who goes next turns on, beside its park. */
const turnsOn = (run: Drawn): string => `${run.seed}:${triedIn(run).join()}:${run.met.length ? '' : run.holds?.map((h) => h.pen).join()}:${run.lastOut}:${[...run.shut.keys()].join()}`
function drawn(run: Drawn): Case | null {
  const tried = triedIn(run), chance = new Map(likelies(run.park).filter((p) => !run.shut.has(p.pen)).map((p) => [p.pen, p.tries * (p.pen === run.lastOut ? RUN_ESCAPE.again : 1)]))
  let next: Case | null = null
  for (const but of spared(run.park, heldFirst(run) ? run.holds!.length : 0, hasHeld(run))) next ??= nextCase(run.park, tried, (pen) => (but(pen) ? 0 : chance.get(pen) ?? 0), createRng(run.seed).fork(`case:${tried.length}`).int(2147483648))
  return next
}

const follows = new WeakMap<FbPark, { readonly of: string; readonly pens: readonly number[] }>()
/**
 * Who goes the same day after the one that caseNow names, in their order: before the first of all is out a new electric fence holds for certain, and
 * twenty seconds of play later somebody else is out. day-5 (2026-12-26) had been told of Juniper, bought her fence and saw it hold, and two hours later
 * it was Bramble: "I had NO warning" (R387). Of 98 that got out of 48 zoos whose owner heeds THREAT every morning 78 had not been named that day
 * (tools/play/named.ts). Empty where the next to go may well be out: after that there is a rest.
 */
export function thenNow(run: Run): readonly number[] {
  if (run.met.length) return []
  const of = turnsOn(run)
  let kept = follows.get(run.park)
  if (kept?.of !== of) follows.set(run.park, (kept = { of, pens: afterHolds(run) }))
  return kept!.pens
}
function afterHolds(run: Run): readonly number[] {
  const all: number[] = []
  let at: Drawn = run, next = caseNow(run)
  for (let i = 0; next && i <= RUN_ESCAPE.heldBefore; i++) {
    const held = untried(run.park, next.pens, hasHeld(at))
    if (held === null) break
    at = { ...at, holds: [...(at.holds ?? []), { pen: held, tick: run.tick, kind: next.kind, met: 0 }], lastOut: held }
    next = drawn(at)
    all.push(...(next?.pens.filter((p) => p !== held && !all.includes(p)) ?? []))
  }
  const first = new Set(caseNow(run)?.pens)
  return all.filter((p) => !first.has(p))
}
/** Why the animal of a pen is the one to go. */
export const restless = (park: FbPark, pen: number): Restless => likelies(park).find((p) => p.pen === pen)?.why ?? 'wire'
/** Why these are the ones to go, as far as it is so of every one of them; null where nothing is ("They hunt" was said of a triceratops beside a hunter). */
export function restlessAll(park: FbPark, pens: readonly number[]): Restless | null {
  const why = new Set(pens.map((p) => restless(park, p)))
  return why.size === 1 ? [...why][0]! : [...why].every((w) => w === 'hunter' || w === 'wire') ? 'wire' : null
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
 * people sent out are gone, and what they tell the rest brings fewer, or more, for a day or two.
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
  if (r.sentHome > 0) sendHome(run)
  if (r.hurt > 0) run.talk = { share: -Math.min(RUN_TALK.most, r.hurt * RUN_TALK.aHurt), from: run.tick, ticks: RUN_TALK.hurtDays * DAY_TICKS, pen: r.pen, name: r.animals[0]!.name, hurt: r.hurt }
  else if (clean) run.talk = { share: RUN_TALK.clean, from: run.tick, ticks: RUN_TALK.cleanDays * DAY_TICKS, pen: r.pen, name: r.animals[0]!.name }
  run.escape = null
  run.lastOver = run.tick
  tell(run, { kind: 'back', result: r })
  return true
}
