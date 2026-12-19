/**
 * Round fifteen: with the rounds counted to the raptors (05 rule 12), a player who misses its way dry finds every
 * rack spent. Wander seed 3's follower then backed off the guard of its next job, stepped on when the guard
 * settled, and backed off again, for 220 minutes. Stranded, the bot takes a job no pack guards while the door's
 * slack allows (05 rule 7: K of M), and walks in on a guarded one when none is left.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { TICK_HZ } from '../data/scale.ts'
import { advanceBreach } from '../acts/breach.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { FRESH_MIND, nextBreachStep, nextOpeningInput, type BotMind } from './breachBot.ts'

const MINUTES = 20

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

/**
 * The skilled player's night (it sneaks from the first, so the guards warn it off) from the door with a dry rifle and every rack taken, for `MINUTES` or until it is
 * taken or leaves the crossing: whether it is still crossing then, alive, with fewer than two jobs done.
 */
function dancesStranded(cut: BreachAct): boolean {
  const start = mapInHand(cut)
  let act: BreachAct = { ...start, breach: { ...start.breach, rounds: 0, racksTaken: start.level.stations.map((s) => s.cell) } }
  let mind: BotMind = FRESH_MIND
  for (let t = 0; t < MINUTES * 60 * TICK_HZ && act.breach.phase === 'crossing' && act.breach.reloads === 0; t++) {
    const step = nextBreachStep(act, 0.5, 'escape', 'skilled', mind)
    mind = step.mind
    const next = advanceBreach(act, step.input)
    if (!next.ok || next.state.act !== 'breach') break
    act = next.state
  }
  return act.breach.phase === 'crossing' && act.breach.reloads === 0 && act.breach.relaysOn.filter(Boolean).length < 2
}

describe('a stranded player (dry, every rack taken) does not dance with a guard', () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(`the ${name} night: past the first job within ${MINUTES} minutes, or taken`, () => {
      expect(dancesStranded(cutAt(buildReferencePark(name)).act)).toBe(false)
    }, 300_000)
  }
})
