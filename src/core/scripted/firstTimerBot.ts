/**
 * Unit `scripted`. R75's scripted first-timer: it does what the advisor says while the advisor
 * leads, and once the advisor says the park can open it picks for itself, one thing at a time, by
 * the value the part in its hand shows (R66): the affordable move that number says is worth most.
 * Its mistakes are a first-timer's: it never plans two moves together, so an animal goes in before
 * anyone can see it, and it never touches a finished walk unless the advisor tells it to (the
 * advisor's line for a pen nobody sees, or for what the main button still needs).
 */
import type { BuilderCommand, BuildRound } from '../../contract/builder.ts'
import type { BuildAct, BuilderInput, SeedAct } from '../../contract/game.ts'
import { SPECIES_IDS } from '../data/species.ts'
import { applyCommand, checkCommand } from '../park/commands.ts'
import { cashOf } from '../park/footprint.ts'
import { bestPlacement } from '../ratings/advice.ts'
import { valueChange } from '../ratings/valueChange.ts'
import { advisorLine, followLine, penCorner, type FollowerPlan } from './followerBot.ts'

const roundOf = (state: SeedAct | BuildAct): BuildRound => (state.act === 'seed' ? 'seed' : state.round)

/** The advisor's lines that only say the park can open: past them, the first-timer chooses. */
const OPEN_LINES: ReadonlySet<string> = new Set(['open', 'short'])

/** One move the first-timer weighs: the command and what the hand shows for it. */
export interface HandChoice {
  readonly command: BuilderCommand
  /** The value the hand shows: the change in value, or for an animal nobody sees yet what it adds once seen. */
  readonly shownM: number
  readonly costM: number
}

/**
 * Every move the first-timer would think of, with what the hand shows for it: an animal of each
 * kind the round sells, in its plainest place (nearest the visitor center), and a feeding deck, a
 * second platform or a lighter fence on each pen, where the walk already runs.
 */
export function handChoices(state: SeedAct | BuildAct): HandChoice[] {
  const { park, risk } = state
  const round = roundOf(state)
  const out: HandChoice[] = []
  const shown = (command: BuilderCommand): HandChoice | null => {
    const check = checkCommand(park, risk, command, round)
    if (!check.ok) return null
    const applied = applyCommand(park, risk, command, round)
    if (!('park' in applied)) return null
    const change = valueChange(park, risk, command, applied.park, applied.risk)
    // An animal nobody sees yet is shown with the price of seeing it (R66, R75), so the first-timer counts that too.
    if (change.seenDeltaM !== null && (change.seenCostM ?? null) === null) return null
    return { command, shownM: change.seenDeltaM ?? change.deltaM, costM: check.costM + (change.seenCostM ?? 0) }
  }
  for (const species of SPECIES_IDS) {
    const corner = penCorner(state, species)
    const choice = corner === null ? null : shown({ kind: 'placePen', species, corner, errand: null })
    if (choice) out.push(choice)
  }
  for (const pen of park.pens) {
    for (const kind of ['deck', 'look', 'lighter'] as const) {
      const placed = bestPlacement(park, risk, round, { kind, pen: pen.id })
      const choice = placed?.command ? shown(placed.command) : null
      if (choice) out.push(choice)
    }
  }
  return out
}

/** The move the hand says is worth most among those the money allows; null when none adds value. */
export function bestByHand(state: SeedAct | BuildAct): HandChoice | null {
  const cash = cashOf(state.park)
  return handChoices(state)
    .filter((c) => c.costM <= cash && c.shownM > 0)
    .reduce<HandChoice | null>((best, c) => (best === null || c.shownM > best.shownM ? c : best), null)
}

/** The first-timer's next command for the seed act or a build round; null when it has nothing the act accepts. */
export function firstTimerCommand(state: SeedAct | BuildAct, plan: FollowerPlan): BuilderCommand | null {
  const line = advisorLine(state)
  const kind = line.key.split(':')[0] ?? ''
  // The advisor leads, or tells it what a pen or the main button still needs: it does that.
  if (state.act === 'seed' || !OPEN_LINES.has(kind)) {
    const told = followLine(state, line, plan)
    // What it is told costs more than it has (a pen bought before its platform): it opens as it stands.
    if (state.act === 'build' && (told === null || !ok(state, told))) {
      if (ok(state, OPEN)) return OPEN
      // Nor can it open (the re-route needs a station it cannot pay for): it lays the walk for the pens
      // it has, and failing that takes the last animal back.
      const back = followLine(state, { key: 'walk', text: '' }, plan)
      if (back !== null && ok(state, back)) return back
      const last = state.park.pens[state.park.pens.length - 1]
      if (last) return { kind: 'remove', target: { kind: 'pen', pen: last.id } }
    }
    return told
  }
  return bestByHand(state)?.command ?? OPEN
}

const OPEN: BuilderCommand = { kind: 'openPark' }
const ok = (state: SeedAct | BuildAct, command: BuilderCommand): boolean => checkCommand(state.park, state.risk, command, roundOf(state)).ok

/** The first-timer's next input, when the act accepts it; null otherwise. */
export function nextFirstTimerInput(state: SeedAct | BuildAct, plan: FollowerPlan): BuilderInput | null {
  const next = firstTimerCommand(state, plan)
  return next !== null && ok(state, next) ? { kind: 'command', command: next } : null
}
