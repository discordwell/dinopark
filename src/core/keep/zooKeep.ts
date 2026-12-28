/** A zoo in a save, and out of one (keep.ts): the clock with everybody on it, the escape in the middle of it, and what was done since the first morning. */
import type { Fight } from '../control/escape.ts'
import type { YearLeft } from './runShape.ts'
import { reading } from '../frontback/hand.ts'
import { penById } from '../frontback/park.ts'
import { DAY_TICKS } from '../running/clock.ts'
import { settled } from '../running/rounds.ts'
import { cashOf, type Run } from '../running/state.ts'
import { namedFrom } from '../frontback/actions.ts'
import { ZOO_NAMES_BEFORE } from './oldNames.ts'
import { RUN_RULES_STAMP, enter, replay, tickRun, type Entry, type RunLog, type RunStart } from '../running/step.ts'
import { KEPT, backOf, counting, fitted, penM, type Gone } from './keep.ts'
import { fightShape, runShape } from './runShape.ts'
import { maybe } from './shape.ts'

/** A zoo as it is left. */
export interface ZooAsLeft {
  readonly run: Run
  /** The escape on the control screen, left in the middle of it. */
  readonly fight?: Fight | undefined
  /** All that was done since its first morning, for whoever looks for a fault in it; null once it has come over from other rules, which would play it otherwise. */
  readonly entries: readonly Entry[] | null
}
/** The same as plain data. */
export interface ZooKept {
  readonly kept: number
  readonly rules: string
  readonly run: unknown
  readonly fight?: unknown
  readonly entries?: readonly Entry[]
}
export interface ZooOpened extends ZooAsLeft {
  readonly gone: readonly Gone[]
}

const yearOf = (run: Run): YearLeft | null => { if (!run.move) return null; const { park: _, ...year } = run.move; return year }
export const keepZoo = ({ run, fight, entries }: ZooAsLeft): ZooKept => ({
  kept: KEPT, rules: RUN_RULES_STAMP, run: runShape.write({ ...run, year: yearOf(run) }), ...(fight ? { fight: fightShape.write(fight) } : {}), ...(entries ? { entries } : {}),
})

/** The run a save holds, by today's shapes and rules; `alone`: with nobody on his feet. Throws where it cannot be read. */
function readRun(kept: ZooKept, alone: boolean): { readonly run: Run; readonly gone: readonly Gone[] } {
  const on = counting(kept.kept), { year, ...read } = runShape.read(kept.run, on), { park, gone, pens, stirred } = fitted(read.park)
  const all = [...on.gone, ...gone, ...pens.map((p): Gone => ({ what: 'animal', name: p.name, backM: penM(p) }))]
  const run: Run = { ...read, park: { ...park, cashM: park.cashM + backOf(all) }, move: null, offers: null, events: [], told: 0 }
  if (year) run.move = { ...year, park: settled(run) }
  if (stirred || alone) { run.parties = []; run.keepers = [] }
  if (run.escape?.case.pens.some((id) => !penById(run.park, id))) run.escape = null
  return { run, gone: all }
}

/** Whether today's rules can play it: a day of it, on a copy. */
function lives(run: Run): boolean {
  try {
    run.escape = null
    for (let i = 0; i < DAY_TICKS; i++) tickRun(run)
    return reading(run.park).guests >= 0 && Number.isFinite(cashOf(run))
  } catch { return false }
}

/** A zoo as it was left, whichever version it was left in; null for one this build cannot make anything of. */
export function openZoo(kept: ZooKept): ZooOpened | null {
  const same = kept.rules === RUN_RULES_STAMP && kept.kept === KEPT
  for (const alone of [false, true]) {
    try {
      if (!same && !lives(readRun(kept, alone).run)) continue
      const { run, gone } = readRun(kept, alone), fight = run.escape ? maybe(fightShape).read(kept.fight, counting(kept.kept)) : undefined
      return { run, fight, gone, entries: same && !gone.length ? kept.entries ?? null : null }
    } catch { /* with nobody in it, then; or not at all */ }
  }
  return null
}

/** The zoo a log leaves. */
export const zooOf = (log: RunLog, start?: RunStart): ZooAsLeft => ({ run: replay(log, start), fight: log.fight, entries: log.entries })
/** More than any one click costs, $M. */
const LENT = 1000
/**
 * A zoo from before saves held it as it stands: what was done, done again by today's rules. What the purse does not stretch to under them is lent for
 * the click, for the money was there when it was done; null where they refuse a thing all the same.
 */
export function openZooLog(log: RunLog, rules: unknown): ZooOpened | null {
  let refused = false
  // Every such zoo is from before 2026-12-27, and its animals have the names of then.
  const run = namedFrom(ZOO_NAMES_BEFORE, () => replay(log, undefined, (e, at) => {
    at.flowM += LENT
    // A look at an animal's card is no loss.
    if (!enter(at, e) && !(e.kind === 'act' && e.action.type === 'look')) refused = true
    at.flowM -= LENT
  }))
  run.flowM -= Math.min(0, cashOf(run))
  return refused ? null : { run, fight: log.fight, gone: [], entries: rules === RUN_RULES_STAMP ? log.entries : null }
}
