/**
 * Unit `ratings`. R67: what the advisor asks for next, worked out with the rules themselves. Before
 * the walk it asks for animals while the park as planned is worth less than the IPO needs; once the
 * park can open it names the one thing worth the most toward the gate (another animal, a feeding
 * deck, a second look, a lighter fence), never a sum. Every placement it weighs is a real one.
 */
import type { BuilderCommand, BuildRound } from '../../contract/builder.ts'
import type { PenId, SiteCell, ViewId } from '../../contract/ids.ts'
import type { FenceTier, ParkState, RiskRecord, SpeciesId } from '../../contract/park.ts'
import { ADVISOR_PLAN, ADVISOR_TASTE } from '../data/advisor.ts'
import { FUNDING, MONEY } from '../data/economy.ts'
import { SPECIES, SPECIES_IDS } from '../data/species.ts'
import { applyCommand, checkCommand, eachCost, penPrice } from '../park/commands.ts'
import { gapBetween, walkCheck } from '../park/facts.ts'
import { cashOf, neighbours, penCells } from '../park/footprint.ts'
import { rateWith } from './rate.ts'
import type { Exhibit } from './moments.ts'

/** One thing the advisor can ask for. */
export type Move =
  | { readonly kind: 'animal'; readonly species: SpeciesId }
  | { readonly kind: 'deck'; readonly pen: PenId }
  | { readonly kind: 'look'; readonly pen: PenId }
  | { readonly kind: 'lighter'; readonly pen: PenId }

export interface Advice {
  readonly move: Move
  /** What it adds to the valuation, its price already paid, in millions. */
  readonly worthM: number
  readonly costM: number
  /** The placement weighed, when the move is one command on the park as it stands. */
  readonly command: BuilderCommand | null
}

// The builder's view asks for the advice every frame; the park and risk objects change only with a
// command, so each answer is kept for the pair it was worked out for.
const memo = new WeakMap<ParkState, WeakMap<RiskRecord, Map<string, unknown>>>()
function cached<T>(park: ParkState, risk: RiskRecord, key: string, work: () => T): T {
  let byRisk = memo.get(park)
  if (!byRisk) memo.set(park, (byRisk = new WeakMap()))
  let answers = byRisk.get(risk)
  if (!answers) byRisk.set(risk, (answers = new Map()))
  if (!answers.has(key)) answers.set(key, work())
  return answers.get(key) as T
}

/** r10, r11, a platform at its fence and the walk out to it: what a new exhibit of `species` costs in `park`. */
export const exhibitCostM = (park: ParkState, species: SpeciesId): number =>
  penPrice(species, 1) + MONEY.deliveryM + eachCost('platform') + (park.walk.length === 0 ? ADVISOR_PLAN.exhibitWalkM : ADVISOR_PLAN.rerouteWalkM)

/** The pens no moment sees yet. */
function unseenPens(park: ParkState, seen: ReadonlySet<PenId>): Exhibit[] {
  return park.pens.filter((p) => !seen.has(p.id)).map((p) => ({ species: p.species, pen: p.id }))
}

/** The money the advisor keeps back for what the park still needs before it can open, and a spare station. */
export function reserveM(park: ParkState, seen: ReadonlySet<PenId>): number {
  // A park with stations keeps one more back: a longer walk may need it to meet the regulation.
  const stations = (park.stations.length === 0 ? ADVISOR_PLAN.stations : ADVISOR_PLAN.spareStations) * eachCost('station')
  const walk = park.walk.length === 0 ? ADVISOR_PLAN.walkM : 0
  const platforms = park.pens.filter((p) => !seen.has(p.id)).length * eachCost('platform')
  return (park.bunker === null ? eachCost('bunker') : 0) + (park.strongpoint === null ? eachCost('strongpoint') : 0) + stations + walk + platforms
}

const seenPens = (park: ParkState, risk: RiskRecord): Set<PenId> => new Set(rateWith(park, risk, {}).moments.map((m) => m.pen))

/** The park's valuation with every pen it has seen from its fence, and `extra` animals more, less their price. */
export function plannedValueM(park: ParkState, risk: RiskRecord, extra: readonly SpeciesId[] = []): number {
  return cached(park, risk, `planned:${extra.join(',')}`, () => planned(park, risk, extra))
}

function planned(park: ParkState, risk: RiskRecord, extra: readonly SpeciesId[]): number {
  const seen = seenPens(park, risk)
  const exhibits = [...unseenPens(park, seen), ...extra.map((species) => ({ species, pen: null }))]
  return rateWith(park, risk, { exhibits }).valuationM - extra.reduce((sum, s) => sum + exhibitCostM(park, s), 0)
}

/**
 * The value the advisor aims the park at: in Series A two thirds of the gate (R75), the rest the
 * player's; in the bridge round above the gate, for the week's incidents and the drill.
 */
export const aimM = (round: BuildRound | null): number => FUNDING.ipoGateM * (round === 'seriesA' ? ADVISOR_PLAN.firstAimShare : ADVISOR_PLAN.aimShare)

/**
 * The animal worth the most to the park as planned, affordable with the reserve kept and
 * `moreCashM` besides (the board's card counts the bridge round's money); with `affordableOnly`
 * false, whatever it costs. Null when none adds value.
 */
export function nextAnimal(park: ParkState, risk: RiskRecord, round: BuildRound | null, moreCashM = 0, affordableOnly = true): Advice | null {
  if (round === 'seed') return null
  return cached(park, risk, `animal:${moreCashM}:${affordableOnly}`, () => findAnimal(park, risk, moreCashM, affordableOnly))
}

function findAnimal(park: ParkState, risk: RiskRecord, moreCashM: number, affordableOnly: boolean): Advice | null {
  const seen = seenPens(park, risk)
  const spare = cashOf(park) + moreCashM - reserveM(park, seen)
  const base = plannedValueM(park, risk)
  let best: Advice | null = null
  for (const species of SPECIES_IDS) {
    const costM = exhibitCostM(park, species)
    if (affordableOnly && costM > spare) continue
    const worthM = plannedValueM(park, risk, [species]) - base
    if (worthM > 0 && (best === null || worthM > best.worthM)) best = { move: { kind: 'animal', species }, worthM, costM, command: null }
  }
  // R75: its taste first, a kind the park lacks, when it is one the money allows and it adds value.
  const had = new Set(park.pens.map((p) => p.species))
  for (const species of ADVISOR_TASTE) {
    if (had.has(species) || !(SPECIES_IDS as readonly SpeciesId[]).includes(species)) continue
    const costM = exhibitCostM(park, species)
    const worthM = plannedValueM(park, risk, [species]) - base
    if ((!affordableOnly || costM <= spare) && worthM > 0) return { move: { kind: 'animal', species }, worthM, costM, command: null }
  }
  return best
}

/** The stops in the order the walk first reaches them, so a new view on the walk joins in place (r18). */
function inWalkOrder(park: ParkState): ParkState {
  const reach = (id: ViewId): number => {
    const cells = new Set(park.views.find((v) => v.id === id)?.cells ?? [])
    const i = park.walk.findIndex((c) => cells.has(c))
    return i < 0 ? Infinity : i
  }
  return { ...park, stops: [...park.stops].sort((a, b) => reach(a) - reach(b)) }
}

/** The park after `command`, its stops in walk order; null when the act would refuse it. */
function after(park: ParkState, risk: RiskRecord, command: BuilderCommand, round: BuildRound): ParkState | null {
  if (!checkCommand(park, risk, command, round).ok) return null
  const applied = applyCommand(park, risk, command, round)
  return 'park' in applied ? inWalkOrder(applied.park) : null
}

/**
 * Cells for a view beside a pen that no view stands on: walk cells at most `maxGap` cells from its
 * fence, and (R78: a view off the walk brings its own path) the cells at the fence itself.
 */
function freeWalkCells(park: ParkState, pen: ParkState['pens'][number], maxGap: number): SiteCell[] {
  const cells = penCells(pen)
  const inside = new Set(cells)
  const taken = new Set(park.views.flatMap((v) => v.cells))
  const onWalk = [...new Set(park.walk)].filter((c) => !taken.has(c) && gapBetween([c], cells) - 1 <= maxGap && gapBetween([c], cells) >= 1)
  const atFence = [...new Set(cells.flatMap(neighbours))].filter((c) => !inside.has(c) && !taken.has(c) && !onWalk.includes(c))
  return [...onWalk, ...atFence]
}

/** The best placement of a deck, a second platform or a lighter fence on `pen`, with what it is worth. */
export function bestPlacement(park: ParkState, risk: RiskRecord, round: BuildRound, move: Exclude<Move, { kind: 'animal' }>): Advice | null {
  const pen = park.pens.find((p) => p.id === move.pen)
  if (!pen) return null
  const now = rateWith(park, risk, {}).valuationM
  const commands: BuilderCommand[] =
    move.kind === 'lighter'
      ? pen.tier > 1
        ? [{ kind: 'setTier', pen: pen.id, tier: (pen.tier - 1) as FenceTier }]
        : []
      : freeWalkCells(park, pen, move.kind === 'deck' ? 0 : 2).map((cell) => ({ kind: 'placeView', view: move.kind === 'deck' ? 'deck' : 'platform', pen: pen.id, cell }))
  let best: Advice | null = null
  for (const command of commands) {
    const next = after(park, risk, command, round)
    if (next === null || !walkCheck(next).ok) continue
    const worthM = rateWith(next, risk, {}).valuationM - now
    const check = checkCommand(park, risk, command, round)
    const costM = check.ok ? check.costM : 0
    if (best === null || worthM > best.worthM) best = { move, worthM, costM, command }
  }
  return best
}

/**
 * Once the park can open: the one thing worth the most toward the gate that the money allows, or,
 * when nothing affordable adds value, null.
 */
export function bestMove(park: ParkState, risk: RiskRecord, round: BuildRound): Advice | null {
  return cached(park, risk, `move:${round}`, () => findMove(park, risk, round))
}

function findMove(park: ParkState, risk: RiskRecord, round: BuildRound): Advice | null {
  const options: Advice[] = []
  const animal = nextAnimal(park, risk, round)
  if (animal) options.push(animal)
  for (const pen of park.pens) {
    for (const kind of ['deck', 'look', 'lighter'] as const) {
      if (!askedOnce(park, pen.id, kind)) continue
      const placed = bestPlacement(park, risk, round, { kind, pen: pen.id })
      if (placed && placed.worthM > 0) options.push(placed)
    }
  }
  return options.reduce<Advice | null>((best, a) => (best === null || a.worthM > best.worthM ? a : best), null)
}

/**
 * The advisor never says the same line twice running (round one: "A feeding deck at the triceratops
 * fence" again after the first): it asks for one feeding deck and one second platform on a pen, never
 * more; a lighter fence is asked for by the fence it goes to, so two steps down read differently.
 */
function askedOnce(park: ParkState, pen: PenId, kind: 'deck' | 'look' | 'lighter'): boolean {
  const views = park.views.filter((v) => v.pen === pen)
  if (kind === 'deck') return !views.some((v) => v.kind === 'deck')
  if (kind === 'look') return views.filter((v) => v.kind === 'platform').length < 2
  return true
}

/** The species a move is about, for the advisor's line. */
export function moveSpecies(park: ParkState, move: Move): SpeciesId | null {
  if (move.kind === 'animal') return move.species
  const pen = park.pens.find((p) => p.id === move.pen)
  return pen ? pen.species : null
}

/** Is the species name usable in a line (SPECIES has it)? */
export const speciesName = (species: SpeciesId): string => SPECIES[species].name
