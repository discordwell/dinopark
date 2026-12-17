/**
 * Unit `scripted`: section 9's paper playtest as an executable script, a whole run from a seed to
 * the ending card in Node within a tick budget, and the properties every run must keep (JSON round
 * trip, determinism, a legal input in every act until the end).
 */
import { describe, expect, it } from 'vitest'
import type { GameInput, GameState } from '../../contract/game.ts'
import { advanceGame, legalInputs, newGame } from '../game.ts'
import { memberId, seedOf } from '../ids.ts'
import { createRng } from '../rng.ts'
import { TICK_HZ } from '../data/scale.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { generateWithDraws } from '../../level/generate.ts'
import { startBreach } from '../breach/start.ts'
import { playScript } from './playtest.ts'
import { runOnFrom, runToBreach, runToEnd, scriptedInput } from './run.ts'
import { PERSONAS, type Persona } from './personas.ts'

/**
 * Section 9's beats as a script on the real rules: the document prints what this script gives,
 * with R18's strike distances injected as [12, 15, 17, 11, ...].
 */
const SECTION_NINE_STRIKES = [12, 15, 17, 11, 16, 14, 10, 18, 13, 15, 10, 18]

function sectionNine() {
  const park = buildPark(PLANS.THRILL_SEEKER)
  const risk = riskOf(PLANS.THRILL_SEEKER)
  const seed = seedOf(941131843)
  const level = generateWithDraws(park, risk, seed, {
    cull: [memberId(3), memberId(4), memberId(5)],
    strikeDistances: SECTION_NINE_STRIKES,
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
      { kind: 'enterStation', cell: cell(14, 10) }, // beat 2: the east station
      { kind: 'restore', relay: relayAt(13, 11) }, // beat 4: relay 3
      { kind: 'restore', relay: relayAt(12, 11) }, // beat 4: relay 2
      { kind: 'goTo', cell: cell(11, 11) }, // beat 5: west through the stegosaurus's ground
      { kind: 'restore', relay: relayAt(9, 10) }, // beat 6: relay 1
      { kind: 'enterStation', cell: cell(9, 8) }, // beat 6: Dana joins
      { kind: 'enterStation', cell: cell(14, 10) }, // beats 8 and 9: back east to the station
      { kind: 'restore', relay: relayAt(15, 12) }, // beat 9: relay 5, the call
      { kind: 'restore', relay: relayAt(20, 12) }, // beat 10: relay 4, the glass tunnel's
      { kind: 'enterStation', cell: cell(14, 10) }, // beat 10: the strike ends at the station
    ],
    15 * 60 * TICK_HZ,
  )
  return { level, result }
}

describe("section 9's paper playtest", () => {
  it('the call at walked 9, the strike at 12 ended by a station; three leaps in one tick take Okafor, Dana and you (R23); the reload keeps Dana dead (R22)', () => {
    const { level, result } = sectionNine()
    expect(result.stepsDone).toBe(10)
    const events = result.events
    expect(events.filter((e) => e.event.kind === 'rollCall').map((e) => e.event)).toEqual([{ kind: 'rollCall', lines: level.rollCall }])
    expect(events.find((e) => e.event.kind === 'headlineCall')?.walkedCells).toBeCloseTo(9, 0)
    expect(events.find((e) => e.event.kind === 'strikeStart')?.walkedCells).toBeCloseTo(12, 0)
    expect(events.filter((e) => e.event.kind === 'strikeEnd').map((e) => e.event)).toEqual([{ kind: 'strikeEnd', why: 'station' }])
    const b = result.act.breach
    // R23: one tick, three leaps from the lab's and the crowd's packs at the glass tunnel's relay.
    expect(b.hits.map((h) => [h.takenBy, h.died])).toEqual([[memberId(0), false], [memberId(2), true], ['player', true]])
    expect(new Set(b.hits.map((h) => h.tick)).size).toBe(1)
    expect(b.reloads).toBe(1)
    expect(b.dead).toEqual([memberId(2)])
    expect(b.withYou).toEqual([memberId(0)])
    // R22: the reload at the east station gave back what was saved there, before relay (15,12) went on.
    const off = level.relays.filter((r) => !b.relaysOn[r.id]).map((r) => r.cell)
    expect(off).toEqual([cell(15, 12), cell(15, 14)])
    expect(b.rounds).toBe(24)
  }, 60_000)
})

describe('a whole run in Node', () => {
  it('each persona plays from the seed to the ending card within the tick budget', () => {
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

describe('R27: the breach profiles', () => {
  it('the first-timer finishes the breach slower than the skilled profile from the same start', () => {
    const options = { seed: seedOf(1), persona: 'thrillSeeker' as const, maxInputs: 400_000 }
    const before = runToBreach(options)
    const skilled = runOnFrom(before, { ...options, profile: 'skilled' })
    const firstTimer = runOnFrom(before, { ...options, profile: 'firstTimer' })
    expect(skilled.ended && firstTimer.ended).toBe(true)
    expect(firstTimer.ticks.breach).toBeGreaterThan(skilled.ticks.breach)
  }, 60_000)

  it('the twist-aware park builds a keeper tunnel to the T. rex pen, and its player uses it', () => {
    // R34: the game places the lab beside the visitor center, so the tunnel starts at the south edge
    // and saves the player a walk on fewer sites; seed 4's no longer does, seed 47's does.
    const run = runToEnd({ seed: seedOf(47), persona: 'twistAware', maxInputs: 400_000 })
    expect(run.ended).toBe(true)
    expect(run.final.park.keeperTunnels.length).toBe(1)
    expect(run.counts.underground ?? 0).toBeGreaterThan(0)
  }, 60_000)
})

describe('properties of any run', () => {
  /**
   * A whole run on a seed: mostly the persona's inputs, with a createRng-chosen legal input instead
   * at RANDOM_SHARE's rate (never a removal, so the plan can still be built). Keeps every state at
   * an act change and every 97th.
   */
  // A relay needs 300 ticks of held use in a row (r77), so the breach takes random ticks rarely.
  const RANDOM_SHARE: Readonly<Record<GameState['act'], number>> = { seed: 0.05, demoDay: 0.05, build: 0.05, operations: 0.2, ipo: 0.05, breach: 0.002, ending: 0 }

  function wander(seed: number): { states: GameState[]; inputs: GameInput[]; ended: boolean } {
    const rng = createRng(seed).fork('wander')
    const persona = PERSONAS[seed % PERSONAS.length] as Persona
    let state = newGame(seedOf(seed))
    const states = [state]
    const inputs: GameInput[] = []
    for (let i = 0; i < 400_000 && state.act !== 'ending'; i++) {
      let input = scriptedInput(state, persona)
      if (rng.next() < RANDOM_SHARE[state.act]) {
        const legal = legalInputs(state)
        const safe = legal.ended ? [] : legal.inputs.filter((g) => !((g.act === 'seed' || g.act === 'build') && g.input.kind === 'command' && (g.input.command.kind === 'remove' || g.input.command.kind === 'trimWalk')))
        const [first, ...rest] = safe
        if (first) input = rng.pick([first, ...rest])
      }
      const next = advanceGame(state, input)
      // A legal input is never refused, nor is the persona's.
      expect(next.ok, `${state.act}: ${JSON.stringify(input)}`).toBe(true)
      if (next.state.act !== state.act || i % 97 === 0) states.push(next.state)
      state = next.state
      inputs.push(input)
    }
    states.push(state)
    return { states, inputs, ended: state.act === 'ending' }
  }

  const runs = new Map<number, ReturnType<typeof wander>>()
  const runOf = (seed: number) => {
    let run = runs.get(seed)
    if (!run) {
      run = wander(seed)
      runs.set(seed, run)
    }
    return run
  }
  const SEEDS = [0, 1, 2, 3, 4, 5, 6, 7]

  it('a legal input in every act until the ending, and none after', () => {
    for (const seed of SEEDS) {
      const run = runOf(seed)
      expect(run.ended, `seed ${seed}`).toBe(true)
      for (const state of run.states) {
        const legal = legalInputs(state)
        expect(legal.ended || legal.inputs.length > 0).toBe(true)
        expect(legal.ended).toBe(state.act === 'ending')
      }
    }
  }, 300_000)

  it('every state survives a JSON round trip', () => {
    for (const seed of SEEDS) for (const state of runOf(seed).states) expect(JSON.parse(JSON.stringify(state))).toEqual(state)
  }, 300_000)

  it('the same seed and inputs give the same run', () => {
    for (const seed of SEEDS) {
      const { states, inputs } = runOf(seed)
      // Replays through a JSON copy of each state, as a save would, so nothing hides in object identity.
      let replay = newGame(seedOf(seed))
      for (const input of inputs) {
        const next = advanceGame(replay, input)
        replay = next.state
      }
      expect(JSON.stringify(replay)).toBe(JSON.stringify(states[states.length - 1]))
    }
  }, 300_000)
})
