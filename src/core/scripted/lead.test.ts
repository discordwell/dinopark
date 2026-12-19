/**
 * Round ten, the coordinator's first ask from stranger H ("no rifle for all of sprawling and the first
 * 6.5 minutes of exposed"): a first-timer's first stops are the screen's lead alone (`leadOf`, the
 * chevron's place, not the planner's path). From the door with the map in hand, the lead's first stop
 * must be a place that arms the player or wakes the station that does, and with that done, the next must
 * be that station, staffed.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { stationState } from '../breach/power.ts'
import { nightOf } from '../frontback/night.ts'
import { parkAtRound } from '../frontback/play.ts'
import { advanceBreach } from '../acts/breach.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { breachView } from '../view/firstPersonView.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { nextOpeningInput } from './breachBot.ts'
import { leadOf } from './screenEye.ts'

function mapInHand(cut: BreachAct): BreachAct {
  let act = atTheDoor(cut)
  for (let i = 0; act.breach.opening !== null; i++) {
    if (i > 60 * 30) throw new Error('the map was never taken')
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('the opening left the breach')
    act = next.state
  }
  return act
}

// 05 rule 1 (over R122; the owner, 2026-12-19: "Agreed with giving you the rifle early"): the hand that takes the
// map takes the rifle, so the screen's first lead is the first job's, never a station for a first rifle.
function firstStops(cut: BreachAct): void {
  const act = mapInHand(cut)
  expect(act.breach.armed).toBe(true)
  const first = leadOf(act, breachView(act, []))
  if (first === null) throw new Error('the screen leads nowhere with the map in hand')
  expect(first.kind).toBe('beacon')
  expect(act.level.relays.find((r) => first.key === `beacon:${r.id}`)).toBeDefined()
}

describe("with the map in hand the player is armed and the screen leads to a job", () => {
  for (const name of REFERENCE_PARK_NAMES) it(`the ${name} night`, () => firstStops(cutAt(buildReferencePark(name)).act), 120_000)
  it.each([1, 30, 60])('a new-rules park at the end of the game (follower seed %i)', (seed) => {
    firstStops(nightOf(parkAtRound(seed, 'follower', 6), seed as Seed).act)
  }, 120_000)
})
