/**
 * The test door's core (round ten, the owner's ask of 2026-12-18: to bring the attack forward).
 * `cutAt` takes the game at any act and returns it at the cut: the breach's first tick, the opening
 * scene about to start, on the park as it stands. Ruling R109 (the cut can come at any moment) is
 * built on it. A park that lacks something the night cannot do without gets the least that lets the
 * night start and finish, placed where the advisor-follower would have put it and not paid for
 * (`Supplied` says what). `atTheDoor` plays the opening scene through to the door, the map not yet
 * taken. Pure, like the acts: the same state gives the same cut.
 */
import type { BuilderCommand } from '../../contract/builder.ts'
import type { BreachAct, BuildAct, GameState } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { OpenPark, ParkState, PublicPark, RiskRecord } from '../../contract/park.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { advanceBreach } from '../acts/breach.ts'
import { withBodies } from '../breach/bodies.ts'
import { outAtTheDoor } from '../breach/opening.ts'
import { startBreach } from '../breach/start.ts'
import { tickOf } from '../ids.ts'
import { FUNDING } from '../data/economy.ts'
import { SPECIES, SPECIES_IDS } from '../data/species.ts'
import { applyCommand } from '../park/commands.ts'
import { regulationOverlay } from '../park/regulation.ts'
import { ipoValuation } from '../ratings/funding.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { followLine, type FollowerPlan } from '../scripted/followerBot.ts'

/** What the cut put in a park that lacked it, in the order it was put. */
export type Supplied =
  | { readonly what: 'pen'; readonly corner: SiteCell }
  | { readonly what: 'bunker' | 'strongpoint' | 'station'; readonly cell: SiteCell }
  | { readonly what: 'walk'; readonly cells: number }
  | { readonly what: 'view'; readonly cell: SiteCell }

export interface Cut {
  readonly act: BreachAct
  readonly supplied: readonly Supplied[]
}

/** The follower whose placements the cut borrows: the advisor's linear walk, the first starter. */
const FOLLOWER: FollowerPlan = { shape: 'linear', demo: null }
/** Money lent to the follower's checks so a placement is never refused for cash; the park keeps its own books. */
const LOAN_M = 1e6
/** More stations than any park needs to meet the regulation: a guard on a loop that cannot place one. */
const MAX_STATIONS = 8
/** The follower's walk line takes the walk, a viewing point per pen and the stops' order: a few commands. */
const MAX_WALK_STEPS = 8

/** The park with one command applied as the follower would place it, unpaid; null when it finds no legal place. */
function placed(park: ParkState, risk: RiskRecord, seed: BuildAct['seed'], key: string): { park: ParkState; command: BuilderCommand } | null {
  const rich: ParkState = { ...park, rounds: [...park.rounds, { kind: 'bridge', amountM: LOAN_M, demoThrill: null }] }
  const act: BuildAct = { version: 1, act: 'build', seed, park: rich, risk, round: 'seriesA' }
  const command = followLine(act, { key, text: '' }, FOLLOWER)
  if (command === null) return null
  const after = applyCommand(rich, risk, command, 'seriesA')
  if (!('park' in after)) return null
  return { park: { ...after.park, rounds: park.rounds, spentM: park.spentM }, command }
}

/** The park with what the night cannot do without: an animal, a command center, a strongpoint, the regulation's stations. */
export function supplyPark(park: ParkState, risk: RiskRecord, seed: BuildAct['seed']): { readonly park: ParkState; readonly supplied: readonly Supplied[] } {
  const supplied: Supplied[] = []
  const must = (step: { park: ParkState; command: BuilderCommand } | null, what: string): { park: ParkState; command: BuilderCommand } => {
    if (step === null) throw new Error(`the cut found no legal place for ${what} on this park`)
    return step
  }
  let p = park
  if (p.pens.length === 0) {
    const species = SPECIES_IDS.find((s) => SPECIES[s].builder.starter) as string
    const step = must(placed(p, risk, seed, `animal:${species}`), 'a first animal')
    p = step.park
    if (step.command.kind === 'placePen') supplied.push({ what: 'pen', corner: step.command.corner })
  }
  const building = (kind: 'bunker' | 'strongpoint'): void => {
    if (p[kind] !== null) return
    const step = must(placed(p, risk, seed, kind), `the ${kind}`)
    p = step.park
    if (step.command.kind === 'placeBuilding') supplied.push({ what: kind, cell: step.command.corner })
  }
  building('bunker')
  // A strongpoint stands within reach of the walk (r41): a park with none gets the follower's walk, out past its pens and back, with their viewing points.
  if (p.walk.length === 0) {
    for (let i = 0; i < MAX_WALK_STEPS; i++) {
      const step = placed(p, risk, seed, 'walk')
      if (step === null) break
      p = step.park
      if (step.command.kind === 'extendWalk') supplied.push({ what: 'walk', cells: step.command.cells.length })
      if (step.command.kind === 'placeView') supplied.push({ what: 'view', cell: step.command.cell })
    }
    if (p.walk.length === 0) throw new Error('the cut found no walk for this park')
  }
  building('strongpoint')
  for (let i = 0; p.walk.length > 0 && regulationOverlay(p).uncovered.length > 0 && i < MAX_STATIONS; i++) {
    const step = placed(p, risk, seed, 'regulation')
    if (step === null) break
    p = step.park
    if (step.command.kind === 'placeStation') supplied.push({ what: 'station', cell: step.command.cell })
  }
  return { park: p, supplied }
}

/** The park as the bell would leave it: its week on record and its IPO valued; a miss counts as sold (r59), since the night comes anyway. */
function atTheBell(park: OpenPark, risk: RiskRecord): PublicPark {
  const operations = park.operations ?? { events: [], bridgeRounds: 0 }
  const open = { ...park, operations }
  const valuation = ipoValuation(open, risk)
  const reached = valuation.totalM >= FUNDING.ipoGateM
  return {
    ...open,
    operations: { ...operations, bridgeRounds: reached ? operations.bridgeRounds : 2 },
    ipo: {
      valuationAfterOperationsM: valuation.afterOperationsM,
      drillCells: valuation.drillCells,
      drillLossM: valuation.drillLossM,
      valuationM: valuation.totalM,
      reached,
      pastContainLine: reached && valuation.totalM >= FUNDING.containLineM,
    },
  }
}

/**
 * The game at the cut, from any act: the breach at its first tick on the park as it stands. A park
 * already past the bell keeps its IPO record; one cut earlier is valued as the bell would value it.
 * A breach or an ending starts the night again from its cut.
 */
export function cutAt(state: GameState): Cut {
  const { seed, risk } = state
  const after = state.act === 'ipo' || state.act === 'breach' || state.act === 'ending'
  const { park, supplied } = after ? { park: state.park as ParkState, supplied: [] } : supplyPark(state.park, risk, seed)
  if (park.bunker === null || park.strongpoint === null) throw new Error('the cut supplied no command center or strongpoint')
  const open: OpenPark = { ...park, bunker: park.bunker, strongpoint: park.strongpoint }
  const publicPark: PublicPark =
    after && open.ipo !== null && open.operations !== null
      ? { ...open, operations: { ...open.operations, bridgeRounds: open.ipo.reached ? open.operations.bridgeRounds : 2 }, ipo: open.ipo }
      : atTheBell(open, risk)
  // R212 (ruling S): what the night draws as solid has a body from the first tick.
  const level = withBodies(generateBreachLevel(publicPark, risk, seed), publicPark, risk)
  const act: BreachAct = { version: 1, act: 'breach', seed, park: publicPark, risk, level, breach: startBreach(publicPark, risk, level) }
  return { act, supplied }
}

/** A minute of ticks: the opening never takes this long to reach the door. */
const OPENING_TICKS_MAX = 60 * 30

/**
 * The cut at the door: outside the tunnel, its door shut behind him, the map not yet his; as far on and with as much breath as a run down that tunnel took while it was played each time (till 2027-01-02), so that
 * a night that goes on from here goes on as it did. One laid with its control room (oneNight.ts) is played out of it.
 */
export function atTheDoor(act: BreachAct): BreachAct {
  const { level, breach } = act, { opening } = breach
  if (opening === null) throw new Error('the opening is over')
  if (opening.shutters === undefined && opening.out === undefined) return { ...act, breach: { ...breach, tick: tickOf(DOOR.tick), player: { ...outAtTheDoor(level, breach.player), sprintLeft: DOOR.sprintLeft, walkedMetres: DOOR.walkedMetres }, opening: { ...opening, beat: 'map', sinceCut: DOOR.sinceCut, doorShut: 1 } } }
  let state = act
  for (let i = 0; state.breach.opening?.beat !== 'map'; i++) {
    if (state.breach.opening === null || i > OPENING_TICKS_MAX) throw new Error('the opening did not reach the door')
    const next = advanceBreach(state, nextOpeningInput(state))
    if (!next.ok || next.state.act !== 'breach') throw new Error('the opening left the breach')
    state = next.state
  }
  return state
}
const DOOR = { tick: 384, sinceCut: 12.799999999999965, sprintLeft: 1.8000000000000136, walkedMetres: 37.5 } as const
