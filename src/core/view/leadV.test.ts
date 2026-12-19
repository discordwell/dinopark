/**
 * Look round twenty-one, stranger P (docs/play/breach-p, verdict line 9: "the relay shows its V from twenty metres"): on
 * main 92fa8b9c no V stood over a job past 15 m, at no place 15 to 25 m out of 912 round compact's jobs, because the rules'
 * straight walk ends at the last open nav cell, a few metres off the lever's box, and the view asked it to end on the box.
 * The V stands over a job whenever the straight walk down the rules' way ends within the lever's reach.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { LeadPlace } from '../../contract/view.ts'
import { advanceBreach } from '../acts/breach.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { breachView } from './firstPersonView.ts'
import { doorRelaysOf } from '../breach/power.ts'
import { relayId } from '../ids.ts'

function mapInHand(): BreachAct {
  let act = atTheDoor(cutAt(buildReferencePark('compact')).act)
  for (let i = 0; act.breach.opening !== null; i++) {
    if (i > 60 * 30) throw new Error('the map was never taken')
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('the opening left the breach')
    act = next.state
  }
  return act
}

describe('the V over a job a straight walk away', () => {
  const act = mapInHand()
  const leadAt = (x: number, z: number): LeadPlace => {
    // Gameplay, round sixteen: the lead takes the jobs in the night's order (doorRelaysOf), so job 1 is the lead once
    // the job before it in that order is pulled.
    const order = doorRelaysOf(act.level)
    const before = order[(order.indexOf(relayId(1)) + order.length - 1) % order.length]!
    const relaysOn = act.breach.relaysOn.map((on, i) => on || i === before)
    const b = { ...act.breach, relaysOn, pulls: [{ job: before, packs: 0 }], player: { ...act.breach.player, at: { x, z } } }
    const lead = breachView({ ...act, breach: b }, []).hud.map?.leads?.[0]
    if (!lead) throw new Error('no lead')
    return lead
  }
  // Places 22 m from relay 1's box at (619.5, 4.5) on compact as core round eleven's towers and plots left it (core moved
  // them from (310, 295) and (323, 313), found by .audit/c11/tmp/leadv.ts on lane/core: every 5 degrees round the box).
  it('stands over the job from 22 m when the way there is straight', () => {
    const lead = leadAt(620, 27)
    expect(lead).toMatchObject({ kind: 'relay', relay: 1, clear: true })
  })
  it('does not stand over it from 22 m when the way turns first', () => {
    expect(leadAt(605, 21)).toMatchObject({ kind: 'relay', relay: 1, clear: false })
  })
}, 120_000)
