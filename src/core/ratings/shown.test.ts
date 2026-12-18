/**
 * R76: the value does not lurch while you edit. Round one measured the sprawling follower's re-route
 * on seed 20 taking the value to $18M and the walk's closing adding $135M at once on the thrill park;
 * each animal the advisor asked for dropped the value by its price before anyone could see it.
 */
import { describe, expect, it } from 'vitest'
import type { BuildAct, GameState } from '../../contract/game.ts'
import type { BuilderCommand } from '../../contract/builder.ts'
import type { ParkState, RiskRecord } from '../../contract/park.ts'
import { FUNDING } from '../data/economy.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { applyCommand } from '../park/commands.ts'
import { advisorLine } from '../scripted/followerBot.ts'
import type { Persona } from '../scripted/personas.ts'
import { personaInput } from '../scripted/run.ts'
import { ratePark } from './rate.ts'
import { builderView } from '../view/builderView.ts'
import { shownValue } from './shown.ts'
import { valueChange } from './valueChange.ts'

/** A persona's Series A, each builder command with the park before and after, up to the first opening. */
function seriesA(persona: Persona, seed: number): { steps: { park: ParkState; risk: RiskRecord; command: BuilderCommand; after: ParkState; afterRisk: RiskRecord }[]; open: BuildAct } {
  let state: GameState = newGame(seedOf(seed))
  const steps: { park: ParkState; risk: RiskRecord; command: BuilderCommand; after: ParkState; afterRisk: RiskRecord }[] = []
  let open: BuildAct | null = null
  for (let i = 0; i < 20_000 && state.act !== 'operations'; i++) {
    const input = personaInput(state, persona)
    if (input === null) break
    const next = advanceGame(state, input)
    if (!next.ok) break
    if (state.act === 'build' && input.act === 'build' && input.input.kind === 'command' && next.state.act === 'build') {
      steps.push({ park: state.park, risk: state.risk, command: input.input.command, after: next.state.park, afterRisk: next.state.risk })
      if (advisorLine(next.state).key === 'open') open ??= next.state
    }
    if (state.act === 'build' && next.state.act === 'operations') open ??= state
    state = next.state
  }
  if (open === null) throw new Error(`${persona} ${seed}: never ready to open`)
  return { steps, open }
}

const quarterGate = FUNDING.ipoGateM / 4

describe('R76: the value does not lurch while you edit', () => {
  it('a re-route holds the value as the walk last stood finished, and says what finishing makes it', () => {
    const { open } = seriesA('followerSprawling', 20)
    const before = shownValue(open.park, open.risk)
    expect(before.pendingM).toBeNull()
    // Take the walk apart, half of it, as a re-route starts.
    const trimmed = applyCommand(open.park, open.risk, { kind: 'trimWalk', count: Math.floor(open.park.walk.length / 2) }, 'seriesA')
    if (!('park' in trimmed)) throw new Error('trim refused')
    const during = shownValue(trimmed.park, trimmed.risk)
    // The rules value the open walk at its cash: that was the fall to $18M.
    expect(ratePark(trimmed.park, trimmed.risk).valuationM).toBeLessThan(before.valueM - quarterGate)
    expect(Math.abs(during.valueM - before.valueM)).toBeLessThan(2)
    expect(during.pendingM).not.toBeNull()
    // The builder's gauge carries both: the held value and, pending, what finishing makes it.
    const gauge = builderView({ ...open, park: trimmed.park, risk: trimmed.risk }, { tool: { tool: 'walk' }, hover: null, drag: [], showRegulation: false, selected: null }, []).gauge
    expect(gauge.valueM).toBeCloseTo(during.valueM, 6)
    expect(gauge.pendingM).toBeCloseTo(during.pendingM as number, 6)
    // Laid back as it was, the value is where it stood, with nothing pending.
    const back = applyCommand(trimmed.park, trimmed.risk, { kind: 'extendWalk', cells: open.park.walk.slice(trimmed.park.walk.length) }, 'seriesA')
    if (!('park' in back)) throw new Error('extend refused')
    const after = shownValue(back.park, back.risk)
    expect(after.pendingM).toBeNull()
    // Less only the half of the path price the trim did not refund.
    expect(Math.abs(after.valueM - before.valueM)).toBeLessThan(2)
  })

  for (const [persona, seed] of [['followerLinear', 1], ['followerSprawling', 20], ['thrillSeeker', 1], ['careful', 2]] as const) {
    it(`${persona} on seed ${seed}: no move of Series A changes the value shown by more than a quarter of the gate unless the hand said so first`, () => {
      const { steps } = seriesA(persona, seed)
      for (const step of steps) {
        const was = shownValue(step.park, step.risk)
        const now = shownValue(step.after, step.afterRisk)
        const moved = now.valueM - was.valueM
        if (Math.abs(moved) <= quarterGate) continue
        // A large move is one the hand showed before the click, with its cause: the same number.
        const hand = valueChange(step.park, step.risk, step.command, step.after, step.afterRisk)
        expect(hand.deltaM).toBeCloseTo(moved, 6)
        expect(hand.cause).not.toBe('price')
        // Closing a walk that was open was announced as pending, within what a different way home
        // costs. R78: the first platform lays the walk where none stood; then the hand is the announcement.
        if (hand.cause === 'walkDone' && step.park.walk.length > 0) expect(Math.abs((was.pendingM ?? 0) - now.valueM)).toBeLessThan(Math.abs(moved) * 0.1)
      }
    }, 120_000)
  }

  it('an animal bought before its view stands is an investment out of sight, not a loss', () => {
    const { steps } = seriesA('followerLinear', 1)
    const pen = steps.find((s) => s.command.kind === 'placePen')
    if (!pen) throw new Error('no pen placed')
    const was = shownValue(pen.park, pen.risk)
    const now = shownValue(pen.after, pen.afterRisk)
    expect(now.outOfSightM).toBeGreaterThan(was.outOfSightM)
    expect(Math.abs(now.valueM - was.valueM)).toBeLessThan(0.01)
    expect(ratePark(pen.after, pen.afterRisk).valuationM).toBeLessThan(ratePark(pen.park, pen.risk).valuationM)
  })
})
