/**
 * Round one's list (lane/economy round two, step 6): the advisor never says the same line twice
 * running (it asked for "A feeding deck at the triceratops fence" again right after the first), the
 * near-miss line reads right for every fence tier ("leaned on the moat and wall fence" did not), and
 * R75's taste: raptors first, then a diplodocus, while it asks for animals.
 */
import { describe, expect, it } from 'vitest'
import type { FenceTier, ParkState } from '../../contract/park.ts'
import type { BuildAct, GameState } from '../../contract/game.ts'
import { ADVISOR_PLAN, ADVISOR_TASTE, DAY_LINES } from '../data/advisor.ts'
import { FENCES } from '../data/parts.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { advisorLine, followLine, nextFollowerInput } from '../scripted/followerBot.ts'
import { FOLLOWERS, type Follower } from '../scripted/personas.ts'
import { nearMissLine } from '../ops/dayReport.ts'
import { applyCommand } from '../park/commands.ts'
import { bestMove, bestPlacement, nextAnimal, plannedValueM } from '../ratings/advice.ts'

/** The advisor's lines a follower is given in the build acts of one game, one per command it obeys. */
function gameOf(persona: Follower, seed: number): { lines: { key: string; text: string }[]; state: GameState } {
  let state: GameState = newGame(seedOf(seed))
  const out: { key: string; text: string }[] = []
  for (let n = 0; n < 400 && state.act !== 'operations'; n++) {
    if (state.act === 'seed' || state.act === 'build') {
      if (state.act === 'build') out.push(advisorLine(state))
      const input = nextFollowerInput(state, FOLLOWERS[persona].follower)
      if (input === null) break
      const next = advanceGame(state, { act: state.act, input } as never)
      if (!next.ok) break
      state = next.state
    } else {
      const next = advanceGame(state, { act: 'demoDay', input: { kind: 'continue' } } as never)
      if (!next.ok) break
      state = next.state
    }
  }
  return { lines: out, state }
}

const linesOf = (persona: Follower, seed: number): { key: string; text: string }[] => gameOf(persona, seed).lines

const MOVE = /^(animal|deck|look|lighter):/

describe('the advisor does not repeat itself', () => {
  it('two moves it asks for one after the other never read the same', () => {
    // The follower's Series A park (two thirds of the gate) with money to spare in the bridge round,
    // where the advisor leads past the gate.
    const opened = gameOf('followerLinear', 1).state
    if (opened.act !== 'operations') throw new Error('the follower did not open')
    const park = { ...opened.park, operations: null, rounds: [...opened.park.rounds, { kind: 'bridge' as const, amountM: 150, demoThrill: null }] }
    let act: BuildAct = { version: 1, act: 'build', seed: seedOf(1), park, risk: opened.risk, round: 'bridge' }
    const said: { key: string; text: string }[] = []
    // An advisor aiming far past the gate keeps asking while the money lasts.
    const plan = ADVISOR_PLAN as { aimShare: number }
    const aim = plan.aimShare
    plan.aimShare = 4
    for (let n = 0; n < 40; n++) {
      const line = advisorLine(act)
      if (line.key === 'open' || line.key.startsWith('short')) break
      if (MOVE.test(line.key) && said[said.length - 1]?.key !== line.key) said.push(line)
      const command = followLine(act, line, FOLLOWERS.followerLinear.follower)
      const next = command && advanceGame(act, { act: 'build', input: { kind: 'command', command } })
      if (!next || !next.ok || next.state.act !== 'build') break
      act = next.state
    }
    plan.aimShare = aim
    expect(said.length).toBeGreaterThan(2)
    for (let i = 1; i < said.length; i++) expect(said[i]?.text, said.map((l) => l.key).join(' ')).not.toBe(said[i - 1]?.text)
  }, 60_000)

  it('after a feeding deck on a pen it asks for no second one there', () => {
    const opened = gameOf('followerLinear', 1).state
    if (opened.act !== 'operations') throw new Error('the follower did not open')
    let park: ParkState = { ...opened.park, operations: null, rounds: [...opened.park.rounds, { kind: 'bridge' as const, amountM: 150, demoThrill: null }] }
    const risk = opened.risk
    const decked = park.pens.map((pen) => ({ pen, deck: bestPlacement(park, risk, 'bridge', { kind: 'deck', pen: pen.id }) })).find((p) => p.deck?.command)
    if (!decked?.deck?.command) throw new Error('no deck anywhere')
    const applied = applyCommand(park, risk, decked.deck.command, 'bridge')
    if (!('park' in applied)) throw new Error('deck refused')
    park = applied.park
    const move = bestMove(park, risk, 'bridge')?.move
    expect(move === undefined || !(move.kind === 'deck' && move.pen === decked.pen.id)).toBe(true)
  })

  it('R75: after the headline it asks for its own taste, a diplodocus, when the park lacks one and it adds value', () => {
    for (const seed of [1, 2]) {
      const opened = gameOf('followerLinear', seed).state
      if (opened.act !== 'operations') throw new Error('the follower did not open')
      const park: ParkState = { ...opened.park, operations: null, rounds: [...opened.park.rounds, { kind: 'bridge' as const, amountM: 60, demoThrill: null }] }
      const ask = nextAnimal(park, opened.risk, 'bridge')
      const kind = ask?.move.kind === 'animal' ? ask.move.species : null
      const lacking = ADVISOR_TASTE.filter((s) => !park.pens.some((p) => p.species === s))
      const firstGood = lacking.find((s) => plannedValueM(park, opened.risk, [s]) > plannedValueM(park, opened.risk))
      if (firstGood !== undefined) expect(kind).toBe(firstGood)
      expect(kind).toBe('diplodocus')
    }
  })
})

describe('the near-miss line', () => {
  it('reads right for every fence tier: it names the fence as it is called, and what held', () => {
    for (const tier of [1, 2, 3] as FenceTier[]) {
      const text = nearMissLine('velociraptor', tier)
      expect(text).toContain(FENCES[tier].name.toLowerCase())
      expect(text).not.toMatch(/moat and wall fence/)
      expect(text).toBe(DAY_LINES.nearMiss[tier].replace('{species}', 'velociraptor'))
    }
    expect(nearMissLine('velociraptor', 3)).toMatch(/They held\.$/)
  })
})
