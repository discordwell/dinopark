/**
 * r93's contain walk as the bot plays it. Found in round fifteen (wander seed 1's thrill-seeker): its hold at the gate
 * was broken with its flare spent, and it stood at the gate for 200 minutes, every step toward a locker turned back
 * by the walk to the gate. With no flare in hand and none burning in the pen it fetches one first.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellCentreWorld } from '../ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { FRESH_MIND, nextBreachStep, nextOpeningInput, type BotMind } from './breachBot.ts'

const SECONDS = 120

function mapInHand(cut: BreachAct): BreachAct {
  let act = atTheDoor(cut)
  for (let i = 0; act.breach.opening !== null; i++) {
    if (i > 60 * TICK_HZ) throw new Error('the map was never taken')
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('the opening left the breach')
    act = next.state
  }
  return act
}

describe('r93: on the contain walk with no flare, the bot fetches one before the gate', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(`the ${name} night: from the gate empty-handed, it comes in to a locker`, () => {
      const start = mapInHand(cutAt(buildReferencePark(name)).act)
      const { level } = start
      const gate = cellCentreWorld(level.ending.headlineGate, level.cellWorldMetres)
      let act: BreachAct = {
        ...start,
        // The contain walk comes after the shelter's door is open (r92): every job done.
        breach: { ...start.breach, phase: 'contain', relaysOn: level.relays.map(() => true), flares: 0, activeFlares: [], actors: [], attention: [], player: { ...start.breach.player, at: gate } },
      }
      let mind: BotMind = FRESH_MIND
      let ended = false
      for (let t = 0; t < SECONDS * TICK_HZ && act.breach.phase === 'contain' && act.breach.player.inside === null; t++) {
        const step = nextBreachStep(act, 0.5, 'contain', 'skilled', mind)
        mind = step.mind
        const next = advanceBreach(act, step.input)
        if (!next.ok) throw new Error('refused')
        if (next.state.act !== 'breach') {
          // In at the strongpoint, it chose again (r92) and the night ended.
          ended = true
          break
        }
        act = next.state
      }
      expect(ended || act.breach.player.inside !== null || act.breach.phase !== 'contain').toBe(true)
    }, 300_000)
  }
})
