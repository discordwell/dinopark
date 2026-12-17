/**
 * R84: the owner's taste is good advice. "Personally I recommend giving people what they expect!
 * Velociraptors to scare the kids, then a diplodocus that'll eat from their hands." Round two
 * measured raptors at -$8M in the hand in a park without a tyrannosaur and -$123M to -$136M beside
 * one. Two causes: the hand charged a new animal with the running costs of the whole park while the
 * demo pen waited for its walk, and the park's fear counted two looks at the tyrannosaur (platform
 * and deck) as two of its three scariest moments, so raptors tipped every moment's appeal into
 * "too scary".
 */
import { describe, expect, it } from 'vitest'
import type { BuildAct, GameState } from '../../contract/game.ts'
import type { ParkState, RiskRecord, SpeciesId } from '../../contract/park.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { applyCommand } from '../park/commands.ts'
import { handChoices } from '../scripted/firstTimerBot.ts'
import { followLine } from '../scripted/followerBot.ts'
import { FOLLOWERS, type Persona } from '../scripted/personas.ts'
import { personaInput } from '../scripted/run.ts'
import { bestPlacement } from './advice.ts'
import { ratePark } from './rate.ts'

const plan = FOLLOWERS.followerLinear.follower
/** Each case plays a seed act and weighs every animal and view the hand offers, several times. */
const SLOW = 120_000

/** The persona's game at the start of Series A, with money enough that price never hides a value. */
function seriesAStart(persona: Persona, seed: number): BuildAct {
  let state: GameState = newGame(seedOf(seed))
  for (let i = 0; i < 2_000 && !(state.act === 'build' && state.round === 'seriesA'); i++) {
    const input = personaInput(state, persona)
    if (input === null) break
    const next = advanceGame(state, input)
    if (!next.ok) break
    state = next.state
  }
  if (state.act !== 'build') throw new Error(`${persona} ${seed}: no Series A`)
  return { ...state, park: { ...state.park, rounds: [...state.park.rounds, { kind: 'bridge', amountM: 500, demoThrill: null }] } }
}

/** What the hand shows for a pen of `species` in its plainest place. */
function hand(state: BuildAct, species: SpeciesId): number {
  const choice = handChoices(state).find((c) => c.command.kind === 'placePen' && c.command.species === species)
  if (!choice) throw new Error(`no place for ${species}`)
  return choice.shownM
}

const apply = (state: BuildAct, command: Parameters<typeof applyCommand>[2]): BuildAct => {
  const applied = applyCommand(state.park, state.risk, command, state.round)
  if (!('park' in applied)) throw new Error(`refused ${command.kind}`)
  return { ...state, park: applied.park, risk: applied.risk }
}

/** `species` placed where the hand would put it, then seen from the platform the advisor asks for. */
function withSeen(state: BuildAct, species: SpeciesId): BuildAct {
  const pen = handChoices(state).find((c) => c.command.kind === 'placePen' && c.command.species === species)
  if (!pen) throw new Error(`no place for ${species}`)
  const placed = apply(state, pen.command)
  const id = placed.park.pens[placed.park.pens.length - 1]?.id
  const view = id === undefined ? null : followLine(placed, { key: `view:${id}`, text: '' }, plan)
  if (view === null) throw new Error(`no view for ${species}`)
  return apply(placed, view)
}

/** A tyrannosaur seen twice: from a platform and from a feeding deck at its fence. */
function withTyrannosaur(state: BuildAct): BuildAct {
  const seen = withSeen(state, 'tyrannosaurus')
  const pen = seen.park.pens[seen.park.pens.length - 1]
  const deck = pen ? bestPlacement(seen.park, seen.risk, seen.round, { kind: 'deck', pen: pen.id }) : null
  if (!deck?.command) throw new Error('no deck at the tyrannosaur')
  return apply(seen, deck.command)
}

const fearOf = (park: ParkState, risk: RiskRecord): number => ratePark(park, risk).fear

describe('R84: raptors, then a diplodocus, each raise the value in the hand', () => {
  for (const persona of ['followerLinear', 'careful'] as const) {
    it(`${persona}: without a tyrannosaur, from the first click of Series A`, () => {
      const start = seriesAStart(persona, 1)
      // Regression: the demo pen nobody sees until the walk is laid is seen on both sides of the hand's sum.
      expect(hand(start, 'velociraptor')).toBeGreaterThan(0)
      expect(hand(withSeen(start, 'velociraptor'), 'diplodocus')).toBeGreaterThan(0)
    }, SLOW)

    it(`${persona}: beside a tyrannosaur seen from a platform and a deck`, () => {
      const trex = withTyrannosaur(seriesAStart(persona, 1))
      expect(hand(trex, 'velociraptor')).toBeGreaterThan(0)
      expect(hand(withSeen(trex, 'velociraptor'), 'diplodocus')).toBeGreaterThan(0)
    }, SLOW)
  }

  it('a good pick, not the best: the tyrannosaur is worth more in the hand than the raptors', () => {
    const start = seriesAStart('followerLinear', 1)
    expect(hand(start, 'tyrannosaurus')).toBeGreaterThan(hand(start, 'velociraptor'))
  }, SLOW)

  it('r28 as amended: a second look at the same animal is not a second scare', () => {
    const trex = withTyrannosaur(seriesAStart('followerLinear', 1))
    const rated = ratePark(trex.park, trex.risk)
    const trexMoments = rated.moments.filter((m) => m.species === 'tyrannosaurus')
    expect(trexMoments.length).toBe(2)
    // The park's fear takes the tyrannosaur once, at its scariest (the deck), among the three it averages.
    const scariest = Math.max(...trexMoments.map((m) => m.fear))
    const others = rated.moments.filter((m) => m.species !== 'tyrannosaurus').map((m) => m.fear)
    const rest = others.sort((a, b) => b - a).slice(0, 2)
    expect(fearOf(trex.park, trex.risk)).toBeCloseTo((scariest + rest.reduce((a, b) => a + b, 0)) / 3, 6)
  }, SLOW)
})
