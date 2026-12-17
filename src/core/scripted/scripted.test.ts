/**
 * Unit `scripted`: section 9's paper playtest as an executable script, a whole run from a seed to
 * the ending card in Node within a tick budget, and the properties every run must keep (JSON round
 * trip, determinism, a legal input in every act until the end). These need every gameplay unit;
 * they go green last. Pending until then: flip LIVE.
 */
import { describe, expect } from 'vitest'
import type { GameInput, GameState } from '../../contract/game.ts'
import { advanceGame, legalInputs, newGame } from '../game.ts'
import { memberId, seedOf } from '../ids.ts'
import { createRng } from '../rng.ts'
import { TICK_HZ } from '../data/scale.ts'
import { pending } from '../../testing/pending.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { generateWithDraws } from '../../level/generate.ts'
import { startBreach } from '../breach/start.ts'
import { playScript } from './playtest.ts'
import { runToEnd } from './run.ts'

const LIVE = false
const test = pending('scripted', LIVE)
// The property tests need only the acts, which are live; the personas above wait for the scripted players.
const liveTest = pending('scripted', true)

describe("section 9's paper playtest", () => {
  test('ten minutes of the thrill-seeker\'s breach play as written', () => {
    const park = buildPark(PLANS.THRILL_SEEKER)
    const risk = riskOf(PLANS.THRILL_SEEKER)
    const seed = seedOf(941131843)
    const level = generateWithDraws(park, risk, seed, {
      cull: [memberId(3), memberId(4), memberId(5)],
      strikeDistances: [24, 29, 33, 21, 30, 27, 22, 35, 26, 31, 20, 36],
      memberRolls: [0.81, 0.12],
    })
    const relayAt = (x: number, y: number) => {
      const r = level.relays.find((relay) => relay.cell === cell(x, y))
      if (!r) throw new Error(`no relay at (${x}, ${y})`)
      return r.id
    }
    const act = { version: 1, seed, act: 'breach', park, risk, level, breach: startBreach(park, risk, level) } as const
    const result = playScript(
      act,
      [
        { kind: 'enterStation', cell: cell(14, 10) }, // beat 2: the east station, walked 1
        { kind: 'restore', relay: relayAt(13, 11) }, // beat 3: relay 1
        { kind: 'goTo', cell: cell(11, 11) }, // beat 5: west through the stegosaurus's ground
        { kind: 'restore', relay: relayAt(9, 10) }, // beat 6: relay 2
        { kind: 'enterStation', cell: cell(9, 8) }, // beat 6: Dana joins
        { kind: 'restore', relay: relayAt(15, 12) }, // beat 8: relay 3, the call mid-fight
        { kind: 'enterStation', cell: cell(14, 10) }, // beat 9: the strike ends at the station
      ],
      12 * 60 * TICK_HZ,
    )
    expect(result.stepsDone).toBe(7)
    const events = result.events
    const call = events.find((e) => e.event.kind === 'headlineCall')
    expect(call?.walkedCells).toBe(21)
    const strike = events.find((e) => e.event.kind === 'strikeStart')
    expect(strike?.walkedCells).toBe(24)
    const end = events.find((e) => e.event.kind === 'strikeEnd')
    expect(end?.event).toEqual({ kind: 'strikeEnd', why: 'station' })
    const b = result.act.breach
    expect(b.hits.map((h) => h.cause.kind)).toEqual(['scatter', 'fence'])
    expect(b.hits.map((h) => h.takenBy)).toEqual([memberId(0), memberId(0)])
    expect(b.hits.some((h) => h.takenBy === 'player')).toBe(false)
    expect(b.reloads).toBe(0)
    expect(b.relaysOn.filter(Boolean)).toHaveLength(3)
    expect(b.rounds).toBe(24)
    expect(b.withYou).toEqual([memberId(2)])
  }, 30_000)
})

describe('a whole run in Node', () => {
  test('each persona plays from the seed to the ending card within the tick budget', () => {
    for (const persona of ['careful', 'thrillSeeker', 'twistAware'] as const) {
      const run = runToEnd({ seed: seedOf(20261217), persona, maxInputs: 400_000 })
      expect(run.ended, `${persona}: ${run.log.slice(-5).join(' / ')}`).toBe(true)
      expect(run.final.act).toBe('ending')
      // Six operations days of 30 s, three more after a bridge; a breach under an hour.
      expect(run.ticks.operations).toBeLessThanOrEqual(9 * 30 * TICK_HZ + 9 * 60)
      expect(run.ticks.breach).toBeLessThanOrEqual(60 * 60 * TICK_HZ)
    }
  }, 120_000)
})

describe('properties of any run', () => {
  /** Random legal inputs from a seeded Rng; returns every state visited. */
  function wander(seed: number, steps: number): { states: GameState[]; inputs: GameInput[] } {
    const rng = createRng(seed).fork('wander')
    let state = newGame(seedOf(seed))
    const states = [state]
    const inputs: GameInput[] = []
    for (let i = 0; i < steps; i++) {
      const legal = legalInputs(state)
      if (legal.ended) break
      const input = rng.pick(legal.inputs)
      const next = advanceGame(state, input)
      // A legal input is never refused.
      expect(next.ok, `${state.act}: ${JSON.stringify(input)}`).toBe(true)
      state = next.state
      states.push(state)
      inputs.push(input)
    }
    return { states, inputs }
  }

  liveTest('every state survives a JSON round trip', () => {
    for (let s = 0; s < 8; s++) for (const state of wander(s, 300).states) expect(JSON.parse(JSON.stringify(state))).toEqual(state)
  })

  liveTest('the same seed and inputs give the same states', () => {
    for (let s = 0; s < 8; s++) {
      const { states, inputs } = wander(s, 300)
      let replay = newGame(seedOf(s))
      inputs.forEach((input, i) => {
        const next = advanceGame(replay, input)
        replay = next.state
        expect(JSON.stringify(replay)).toBe(JSON.stringify(states[i + 1]))
      })
    }
  })

  liveTest('no act lacks a legal input until the run ends', () => {
    for (let s = 0; s < 8; s++) {
      for (const state of wander(s, 300).states) {
        const legal = legalInputs(state)
        expect(legal.ended || legal.inputs.length > 0).toBe(true)
        expect(legal.ended).toBe(state.act === 'ending')
      }
    }
  })
})
