/**
 * Unit `scripted`. R75's scripted first-timer: it does what the advisor says while the advisor
 * leads, and once the advisor says the park can open it picks for itself, one thing at a time, by
 * the value the part in its hand shows (R66): the affordable move that number says is worth most.
 * Its mistakes are a first-timer's: it never plans two moves together, so an animal goes in before
 * anyone can see it, and it never touches a finished walk unless the advisor tells it to (the
 * advisor's line for a pen nobody sees, or for what the main button still needs).
 */
import type { BuilderCommand, BuildRound } from '../../contract/builder.ts'
import type { BuildAct, BuilderInput, OperationsAct, SeedAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { ParkState, SpeciesId } from '../../contract/park.ts'
import { SPECIES, SPECIES_IDS } from '../data/species.ts'
import { SPRAWLING_JOIN } from '../data/advisor.ts'
import { applyCommand, checkCommand, joinRuns } from '../park/commands.ts'
import { deadEnds } from '../park/loop.ts'
import { cashOf } from '../park/footprint.ts'
import { bestPlacement } from '../ratings/advice.ts'
import { valueChange } from '../ratings/valueChange.ts'
import { advisorLine, followLine, penCorner, type FollowerPlan } from './followerBot.ts'

const roundOf = (state: SeedAct | BuildAct): BuildRound => (state.act === 'seed' ? 'seed' : state.round)

/** The advisor's lines that only say the park can open: past them, the first-timer chooses. */
const OPEN_LINES: ReadonlySet<string> = new Set(['open', 'short', 'yours'])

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
  const shown = handOf(state)
  for (const species of SPECIES_IDS) {
    const corner = penCorner(state, species)
    const choice = corner === null ? null : shown({ kind: 'placePen', species, corner })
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

/** What the hand shows for `command` in this act, or null when the act refuses it. */
function handOf(state: SeedAct | BuildAct): (command: BuilderCommand) => HandChoice | null {
  const { park, risk } = state
  const round = roundOf(state)
  return (command) => {
    const check = checkCommand(park, risk, command, round)
    if (!check.ok) return null
    const applied = applyCommand(park, risk, command, round)
    if (!('park' in applied)) return null
    const change = valueChange(park, risk, command, applied.park, applied.risk)
    // An animal nobody sees yet is shown with the price of seeing it (R66, R75), so the first-timer counts that too.
    if (change.seenDeltaM !== null && (change.seenCostM ?? null) === null) return null
    return { command, shownM: change.seenDeltaM ?? change.deltaM, costM: check.costM + (change.seenCostM ?? 0) }
  }
}

/**
 * R85: the joins a sprawling player sees: from each dead end of the walk, free ground (at most
 * SPRAWLING_JOIN.maxCells) to a part of the walk farther round, the nearest few, laid with the walk
 * tool, with what the hand shows.
 */
export function joinChoices(state: SeedAct | BuildAct): HandChoice[] {
  const { park } = state
  const shown = handOf(state)
  const tips = [...new Set(deadEnds(park.walk).map((i) => park.walk[i] as SiteCell))]
  const out: HandChoice[] = []
  for (const tip of tips) {
    for (const cells of joinRuns(park, tip, SPRAWLING_JOIN.maxCells).slice(0, SPRAWLING_JOIN.perDeadEnd)) {
      const choice = shown({ kind: 'extendWalk', cells })
      if (choice) out.push(choice)
    }
  }
  return out
}

/**
 * How a player weighs what the hand shows: the number it would pick by, or null for a move it would
 * never make. A first-timer goes by the number alone.
 */
export type Taste = (choice: HandChoice, park: ParkState) => number | null

const byTheNumber: Taste = (c) => c.shownM

/** The species a move is about: the animal placed, or the pen a view or fence is on. */
const speciesOf = (c: HandChoice, park: ParkState): SpeciesId | null => {
  const command = c.command
  if (command.kind === 'placePen') return command.species
  const pen = 'pen' in command ? park.pens.find((p) => p.id === command.pen) : undefined
  return pen?.species ?? null
}

/**
 * The plan personas once their own plan is built (R75: everyone who keeps building builds by the
 * hand): the careful player buys no predator, no lighter fence and no deck on a predator; the
 * thrill-seeker and the twist-aware player weigh each move by the menace of its animal.
 */
export const TASTES: Readonly<Record<'firstTimer' | 'careful' | 'daring', Taste>> = {
  firstTimer: byTheNumber,
  careful: (c, park) => {
    const species = speciesOf(c, park)
    const predator = species !== null && SPECIES[species].builder.diet === 'pred'
    if (c.command.kind === 'setTier' || (predator && (c.command.kind === 'placePen' || (c.command.kind === 'placeView' && c.command.view === 'deck')))) return null
    return c.shownM
  },
  daring: (c, park) => {
    const species = speciesOf(c, park)
    return c.shownM * (1 + (species === null ? 0 : SPECIES[species].builder.menace) / 10)
  },
}

/** The move the hand says is worth most among those the money allows, as `taste` weighs it; null when none adds value. */
export function bestByHand(state: SeedAct | BuildAct, taste: Taste = byTheNumber): HandChoice | null {
  const cash = cashOf(state.park)
  let best: { choice: HandChoice; weight: number } | null = null
  for (const c of handChoices(state)) {
    if (c.costM > cash || c.shownM <= 0) continue
    const weight = taste(c, state.park)
    if (weight !== null && (best === null || weight > best.weight)) best = { choice: c, weight }
  }
  return best?.choice ?? null
}

/** The first-timer's next command for the seed act or a build round; null when it has nothing the act accepts. */
export function firstTimerCommand(state: SeedAct | BuildAct, plan: FollowerPlan, taste: Taste = byTheNumber): BuilderCommand | null {
  const line = advisorLine(state)
  const kind = line.key.split(':')[0] ?? ''
  // The advisor leads, or tells it what a pen or the main button still needs: it does that.
  if (state.act === 'seed' || !OPEN_LINES.has(kind)) {
    const told = ownAnimal(state, followLine(state, line, plan), taste)
    // What it is told costs more than it has (a pen bought before its platform): it opens as it stands.
    if (state.act === 'build' && (told === null || !ok(state, told))) {
      if (ok(state, OPEN)) return OPEN
      // Nor can it open (its spur or re-route needs a station it cannot pay for): it takes the last
      // animal back, with its platform and spur, and failing that lays the walk for the pens it has.
      const last = state.park.pens[state.park.pens.length - 1]
      const removeLast: BuilderCommand | null = last ? { kind: 'remove', target: { kind: 'pen', pen: last.id } } : null
      if (removeLast !== null && state.park.pens.length > 1 && ok(state, removeLast)) return removeLast
      const back = followLine(state, { key: 'walk', text: '' }, plan)
      if (back !== null && ok(state, back)) return back
    }
    return told
  }
  return sprawlingJoin(state, plan) ?? bestByHand(state, taste)?.command ?? OPEN
}

/**
 * R94: a player with a taste of its own does what the advisor says, except which animal: when the
 * advisor names one, it buys the animal its taste weighs most among those it can afford (the gentle
 * player a plant-eater, the daring one a predator), or the advisor's when its taste finds none.
 */
function ownAnimal(state: SeedAct | BuildAct, told: BuilderCommand | null, taste: Taste): BuilderCommand | null {
  if (taste === byTheNumber || state.act !== 'build' || told?.kind !== 'placePen') return told
  const cash = cashOf(state.park)
  let best: { command: BuilderCommand; weight: number } | null = null
  for (const c of handChoices(state)) {
    if (c.command.kind !== 'placePen' || c.costM > cash || c.shownM <= 0) continue
    const weight = taste(c, state.park)
    if (weight !== null && (best === null || weight > best.weight)) best = { command: c.command, weight }
  }
  return best?.command ?? told
}

/** R85: a sprawling player joins two parts of its walk whenever the hand shows that gains, before anything else; the linear player never does. */
function sprawlingJoin(state: SeedAct | BuildAct, plan: FollowerPlan): BuilderCommand | null {
  if (plan.shape !== 'sprawling') return null
  const cash = cashOf(state.park)
  const loop = joinChoices(state)
    .filter((c) => c.shownM > 0 && c.costM <= cash)
    .sort((a, b) => b.shownM - a.shownM)[0]
  // A first-timer's habit: it does not look past the join to the move it would make next, so a join
  // can take the ground that move wanted (R85, measured in notes/design/economy-account.md).
  return loop?.command ?? null
}

const OPEN: BuilderCommand = { kind: 'openPark' }
const ok = (state: SeedAct | BuildAct, command: BuilderCommand): boolean => checkCommand(state.park, state.risk, command, roundOf(state)).ok

/**
 * R75: what a player spends Series B on between Series B's day and the next (r56's rebuild): a platform
 * for a pen nobody sees yet, as the advisor would ask, else the move the hand shows is worth most
 * by `taste`; null when nothing affordable adds value or the console refuses it.
 */
export function seriesBCommand(state: OperationsAct, plan: FollowerPlan, taste: Taste = byTheNumber, joins = true): BuilderCommand | null {
  // Between days a part costs what it cost in Series A (rule 56), so the hand is read as in Series A.
  const asBuilt: BuildAct = { version: 1, act: 'build', seed: state.seed, park: state.park, risk: state.risk, round: 'seriesA' }
  const seen = new Set(state.park.views.map((v) => v.pen))
  const unseen = state.park.pens.find((p) => !seen.has(p.id))
  const told = unseen ? followLine(asBuilt, { key: `view:${unseen.id}`, text: '' }, plan) : null
  // Only the platform itself: between days the walk is touched only by a sprawling player's join (R85).
  const command = unseen ? (told?.kind === 'placeView' ? told : null) : ((joins ? sprawlingJoin(asBuilt, plan) : null) ?? bestByHand(asBuilt, taste)?.command ?? null)
  return command !== null && checkCommand(state.park, state.risk, command, 'betweenDays').ok ? command : null
}

/** The first-timer's next input, when the act accepts it; null otherwise. */
export function nextFirstTimerInput(state: SeedAct | BuildAct, plan: FollowerPlan, taste: Taste = byTheNumber): BuilderInput | null {
  const next = firstTimerCommand(state, plan, taste)
  return next !== null && ok(state, next) ? { kind: 'command', command: next } : null
}
