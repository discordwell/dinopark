/**
 * Small escapes of the running zoo (R268): when an animal gets out, which, and what the escape leaves behind. The
 * control screen plays it (src/core/control, src/game/control); the clock stands meanwhile and takes its result.
 *
 * When one is due is asked with the seconds the player has played since the last was over, which no rule knows: the page
 * asks (`dueEscape`), and what comes is put in the log, so the same log still gives the same zoo.
 */
import { DAY } from '../data/frontBack.ts'
import { WILD } from '../data/control.ts'
import { RUN_CLOCK, RUN_ESCAPE, RUN_OFFERS, RUN_TALK } from '../data/running.ts'
import { createRng } from '../rng.ts'
import { nextCase } from '../control/cases.ts'
import { afterEscape, cleanEnd, type EscapeResult } from '../control/result.ts'
import type { Case } from '../control/state.ts'
import { stirredBy } from '../frontback/coasterRead.ts'
import { breakoutChance } from '../frontback/day.ts'
import { reading } from '../frontback/hand.ts'
import { draftOf, penById, penEnds, type FbPark } from '../frontback/park.ts'
import { DAY_TICKS, ofDay, tickAt } from './clock.ts'
import { scatter, sendHome } from './guests.ts'
import { setPark, settled } from './rounds.ts'
import { tell, type Run } from './state.ts'

/** Why an animal is the one: hunger, a coaster's trains that go by it, what it is behind wire, wire alone, or that it is the last left to try a strong fence. */
export type Restless = 'hungry' | 'stirred' | 'hunter' | 'wire' | 'strong'
export interface Likely {
  readonly pen: number
  readonly chance: number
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
      pen: p.pen.id, chance: breakoutChance(park, p.pen.id, p.kept),
      why: p.lack === 'bowl' ? 'hungry' : stirredBy(park, p.pen.id) >= STIRRED ? 'stirred' : p.pen.fence !== 'wire' ? 'strong' : WILD[p.pen.species].nature === 'hunter' || WILD[p.pen.species].nature === 'tyrant' ? 'hunter' : 'wire',
    })).sort((a, b) => b.chance - a.chance || a.pen - b.pen)
    kept.set(park, out)
  }
  return out
}

type Resting = Pick<Run, 'park' | 'met' | 'stage' | 'tick' | 'lastOver' | 'firstEscapeOn'>
/**
 * How much of the rest before the next one is over, 0 to 1, by the player's own seconds. In the closing year the first two
 * are owed him before he can leave, however fast he runs the zoo (R284): the first at once, and for the second the four
 * minutes are the zoo's, as many ticks as four minutes have at the first speed. The island is named in its fifth month at the
 * soonest, and one who never hurries meets no two within four minutes of his own.
 */
function rested(run: Resting, quiet: number): number {
  if (run.park.round < DAY.firstSirenRound || (run.firstEscapeOn !== null && run.park.day + 1 < run.firstEscapeOn)) return 0
  const own = quiet / (run.met.length ? RUN_ESCAPE.restSeconds : RUN_ESCAPE.firstSeconds)
  const zoos = !owed(run) ? 0 : run.met.length ? (run.tick - run.lastOver) / (RUN_ESCAPE.restSeconds * RUN_CLOCK.ticksASecond) : 1
  return Math.min(1, Math.max(own, zoos))
}
/** The first two are not left to chance in the closing year. */
const owed = (run: Pick<Run, 'met' | 'stage'>): boolean => run.stage === 'closing' && run.met.length < 2

/**
 * What the THREAT needle says, 0 to 1: how near the next one is. The pens' chances added up, high while one is sure to come
 * (the first two), and nothing just after an escape, when none can.
 */
export function threatNow(run: Resting & Pick<Run, 'campers'>, quiet: number): number {
  const sum = likelies(run.park).reduce((n, p) => n + p.chance, 0) / RUN_ESCAPE.fullThreat + (run.tick < run.campers ? RUN_OFFERS.campThreat : 0)
  const sure = run.met.length === 0 || owed(run)
  return Math.min(1, Math.max(sum, sure ? RUN_ESCAPE.dueThreat : 0)) * rested(run, quiet)
}

/**
 * The hour the first and the second come at when nothing is left to chance, its own in every zoo. A first of the closing
 * year comes before one o'clock, so that a hurried player's second falls in the third month, the emptiest there was.
 */
const hourOf = (run: Run): number =>
  RUN_ESCAPE.from + 0.5 + createRng(run.seed).fork(run.met.length ? 'second out' : 'first out').next() * (run.met.length === 0 && run.stage === 'closing' ? 2 : RUN_ESCAPE.to - RUN_ESCAPE.from - 1.5)

/** Whether an animal gets out at this tick, and how, `quiet` seconds of play after the last was over; asked at every tick, answered on the half hours. */
export function dueEscape(run: Run, quiet: number): Case | null {
  const t = ofDay(run.tick), half = RUN_CLOCK.hourTicks / 2
  if (run.escape || run.cut || run.stage === 'moved' || t % half !== 0 || t < tickAt(RUN_ESCAPE.from) || t > tickAt(RUN_ESCAPE.to)) return null
  if (!run.park.pens.length || !run.parties.length || rested(run, quiet) < 1) return null
  if (run.met.length === 0 || owed(run)) return t < tickAt(hourOf(run)) ? null : caseNow(run)
  const chance = (RUN_ESCAPE.anHour + RUN_ESCAPE.threatAdds * threatNow(run, quiet)) / 2
  return createRng(run.seed).fork(`out:${run.tick}`).next() < chance ? caseNow(run) : null
}

const comes = new WeakMap<FbPark, { readonly of: string; readonly case: Case | null }>()
/**
 * The escape this zoo would have now, by its pens, its fences and its hunger alone: the next kind it has the animals for, from
 * the likeliest pens (control/cases.ts). It does not turn on the hour, so the animal THREAT names is the one that goes (R283).
 */
export function caseNow(run: Run): Case | null {
  const of = `${run.seed}:${run.met.join()}:${run.lastOut}:${[...run.shut.keys()].join()}`
  let kept = comes.get(run.park)
  if (kept?.of !== of) {
    const chance = new Map(likelies(run.park).filter((p) => !run.shut.has(p.pen)).map((p) => [p.pen, p.chance * (p.pen === run.lastOut ? RUN_ESCAPE.again : 1)]))
    comes.set(run.park, (kept = { of, case: nextCase(run.park, run.met, (pen) => chance.get(pen) ?? 0, createRng(run.seed).fork(`case:${run.met.length}`).int(2147483648)) }))
  }
  return kept!.case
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
export function endEscape(run: Run, r: EscapeResult): boolean {
  if (!run.escape || run.escape.case.pens[0] !== r.pen) return false
  const draft = draftOf(settled(run))
  draft.cashM -= r.billM
  draft.breakouts.push({ day: run.park.day + 1, round: run.park.round, pen: r.pen, team: r.team, rounds: r.rounds, steps: 0, billM: r.billM })
  const clean = cleanEnd(r)
  setPark(run, afterEscape(draft, r))
  run.today.escapesM += r.billM
  if (clean) for (const a of r.animals) run.shut.set(a.pen, run.tick + RUN_ESCAPE.shutTicks)
  if (r.sentHome > 0) sendHome(run)
  if (r.hurt > 0) run.talk = { share: -Math.min(RUN_TALK.most, r.hurt * RUN_TALK.aHurt), from: run.tick, ticks: RUN_TALK.hurtDays * DAY_TICKS, pen: r.pen, name: r.animals[0]!.name }
  else if (clean) run.talk = { share: RUN_TALK.clean, from: run.tick, ticks: RUN_TALK.cleanDays * DAY_TICKS, pen: r.pen, name: r.animals[0]!.name }
  run.escape = null
  run.lastOver = run.tick
  tell(run, { kind: 'back', result: r })
  return true
}
