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
import { breakoutChance } from '../frontback/day.ts'
import { reading } from '../frontback/hand.ts'
import { draftOf, penById, penEnds, type FbPark } from '../frontback/park.ts'
import { DAY_TICKS, ofDay, tickAt } from './clock.ts'
import { scatter, sendHome } from './guests.ts'
import { setPark, settled } from './rounds.ts'
import { tell, type Run } from './state.ts'

/** Why an animal is the likeliest: hunger, what it is, or only that it is there. */
export type Restless = 'hungry' | 'hunter' | 'calm'
export interface Likely {
  readonly pen: number
  readonly chance: number
  readonly why: Restless
}

const kept = new WeakMap<FbPark, readonly Likely[]>()
/** Each pen that can be got out of, the likeliest first. */
export function likelies(park: FbPark): readonly Likely[] {
  let out = kept.get(park)
  if (!out) {
    out = reading(park).pens.filter((p) => !p.broken).map((p): Likely => ({
      pen: p.pen.id, chance: breakoutChance(park, p.pen.id, p.kept),
      why: p.lack === 'bowl' ? 'hungry' : WILD[p.pen.species].nature === 'hunter' || WILD[p.pen.species].nature === 'tyrant' ? 'hunter' : 'calm',
    })).sort((a, b) => b.chance - a.chance || a.pen - b.pen)
    kept.set(park, out)
  }
  return out
}

/**
 * What the THREAT needle says, 0 to 1: how near the next one is. The pens' chances added up, and nothing just after an
 * escape, when none can come.
 */
export function threatNow(run: Pick<Run, 'park' | 'buses' | 'tick'>, quiet: number): number {
  const sum = likelies(run.park).reduce((n, p) => n + p.chance, 0) / RUN_ESCAPE.fullThreat + (run.tick < run.buses ? RUN_OFFERS.busesThreat : 0)
  return Math.min(1, sum) * Math.min(1, quiet / RUN_ESCAPE.restSeconds)
}

/** The hour the first comes at, its own in every zoo. */
const firstHour = (run: Run): number => RUN_ESCAPE.from + 0.5 + createRng(run.seed).fork('first out').next() * (RUN_ESCAPE.to - RUN_ESCAPE.from - 1.5)

/** Whether an animal gets out at this tick, and how, `quiet` seconds of play after the last was over; asked at every tick, answered on the half hours. */
export function dueEscape(run: Run, quiet: number): Case | null {
  const t = ofDay(run.tick), half = RUN_CLOCK.hourTicks / 2
  if (run.escape || run.cut || run.stage === 'moved' || t % half !== 0 || t < tickAt(RUN_ESCAPE.from) || t > tickAt(RUN_ESCAPE.to)) return null
  if (!run.park.pens.length || run.park.round < DAY.firstSirenRound || !run.parties.length) return null
  if (run.met.length === 0) {
    const day = run.park.day + 1, on = run.firstEscapeOn ?? day
    if (quiet < RUN_ESCAPE.firstSeconds || day < on || (day === on && t < tickAt(firstHour(run)))) return null
    return caseNow(run)
  }
  if (quiet < RUN_ESCAPE.restSeconds) return null
  const chance = (RUN_ESCAPE.anHour + RUN_ESCAPE.threatAdds * threatNow(run, quiet)) / 2
  return createRng(run.seed).fork(`out:${run.tick}`).next() < chance ? caseNow(run) : null
}

/** The escape this park has come to: the next kind it has the animals for, from the likeliest pens (control/cases.ts). */
export function caseNow(run: Run): Case | null {
  const chance = new Map(likelies(run.park).filter((p) => !run.shut.has(p.pen)).map((p) => [p.pen, p.chance * (p.pen === run.lastOut ? RUN_ESCAPE.again : 1)]))
  return nextCase(run.park, run.met, (pen) => chance.get(pen) ?? 0, createRng(run.seed).fork(`case:${run.tick}`).int(2147483648))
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
