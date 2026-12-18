/**
 * The test door's three reference parks (the owner, 2026-12-18: "do the attack with some prebuilt
 * park so we have a save park"), each built by a scripted player and kept at the moment the bell
 * would ring: the operations act after the last day, with `ringBell` the next command. The test
 * page (src/game/app/testDoor.ts) builds each at load, so a park is always one of the rules the page
 * was built with; no copy of one is kept anywhere.
 */
import type { GameInput, GameState, OperationsAct } from '../../src/contract/game.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { advanceGame, newGame } from '../../src/core/game.ts'
import { ordersToCommand } from '../../src/core/ops/orders.ts'
import { nextBuilderInput } from '../../src/core/scripted/builderBot.ts'
import type { PersonaPlan } from '../../src/core/scripted/personas.ts'
import { REFERENCE_PARKS, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import type { ParkPlan } from '../../src/testing/parks.ts'
import { THRILL_SEEKER } from '../../src/testing/parks.ts'
import { LINEAR_SHAPE, SPRAWLING_SHAPE } from '../shapes/plans.ts'
import { shapePlayer } from '../shapes/play.ts'

/**
 * The badly defended park: the thrill-seeker's T. rex, dilophosaurus and stegosaurus, every one
 * behind wire, and the two stations the regulation needs for its walk at the walk's south-west and
 * south-east ends, with the command center out in the north-east meadow: help is far from the door.
 */
export const EXPOSED_PLAN: ParkPlan = {
  ...THRILL_SEEKER,
  name: 'exposed',
  map: {},
  pens: THRILL_SEEKER.pens.map((p) => ({ ...p, tier: 1 })),
  bunker: [25, 5],
  stations: [[9, 13], [22, 11]],
  operations: [],
}

/** Each park's builder and the seed whose site it was laid for. */
export const PLAYERS: Readonly<Record<ReferenceParkName, { readonly player: PersonaPlan; readonly seed: number }>> = {
  compact: { player: shapePlayer(LINEAR_SHAPE), seed: 1 },
  sprawling: { player: shapePlayer(SPRAWLING_SHAPE), seed: 1 },
  // It stays in the command center its plan put down (R39), far from both stations, and stuns.
  exposed: { player: { ...shapePlayer(EXPOSED_PLAN), persona: 'thrillSeeker', seat: 'stay' }, seed: 1 },
}

const MAX_INPUTS = 100_000

export function inputFor(state: GameState, player: PersonaPlan): GameInput | null {
  switch (state.act) {
    case 'seed':
    case 'build': {
      const input = nextBuilderInput(state, player)
      return input && ({ act: state.act, input } as GameInput)
    }
    case 'demoDay':
      return { act: 'demoDay', input: { kind: 'continue' } }
    case 'operations':
      return { act: 'operations', input: { kind: 'tick', input: { command: ordersToCommand(state, player.orders) } } }
    default:
      return null
  }
}

/** The bell's moment: operations between days with no day left, so the console's next command rings it. */
export const atTheBell = (state: GameState): state is OperationsAct =>
  state.act === 'operations' && state.ops.phase.phase === 'betweenDays' && state.ops.day >= state.ops.lastDay

/** Plays the reference park's scripted builder from a new game to the moment the bell would ring. */
export function buildReferencePark(name: ReferenceParkName): OperationsAct {
  const { player, seed } = PLAYERS[name]
  let state: GameState = newGame(seed as Seed)
  for (let inputs = 0; !atTheBell(state); inputs++) {
    const input = inputFor(state, player)
    if (input === null || inputs > MAX_INPUTS) throw new Error(`${name}: the scripted builder stopped in the ${state.act} act (the plan does not fit seed ${seed})`)
    const next = advanceGame(state, input)
    if (!next.ok) throw new Error(`${name}: ${state.act} refused ${JSON.stringify(input).slice(0, 200)}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  return state
}

export { REFERENCE_PARKS }
