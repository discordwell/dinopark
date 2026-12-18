import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { walkCheck } from '../park/facts.ts'
import { atTheDoor, cutAt } from './cut.ts'
import { nightLine, playNight } from './night.ts'
import { CUT_AFTER_ROUND } from '../view/fbFlow.ts'
import { ICE_AGE } from '../data/frontBack.ts'
import { nightAhead } from '../frontback/iceAge.ts'
import { REFERENCE_PARK_NAMES, referencePark } from './referenceParks.ts'

// Round ten kept the parks as files and a rules change left them unloadable on the live test page twice.
it('keeps no copy of a reference park for the site to serve: the page builds each from its own rules', () => {
  expect(existsSync(join(import.meta.dirname, '..', '..', '..', 'public', 'test', 'parks'))).toBe(false)
})

describe.each(REFERENCE_PARK_NAMES)('the reference park %s', (name) => {
  // The test page builds the park the same way at load, from the same rules.
  it('is its scripted player\'s park in the new rules when the cut round is read, a walk the old night accepts', () => {
    const { park } = referencePark(name)
    // At the IPO the cut comes inside the round (04 8): the park is the one the night is ahead of.
    if (CUT_AFTER_ROUND >= ICE_AGE.round) expect(nightAhead(park)).toBe(true)
    else expect(park.round).toBe(CUT_AFTER_ROUND + 1)
    expect(park.pens.length).toBeGreaterThan(0)
    const game = buildReferencePark(name)
    expect(walkCheck(game.park).ok).toBe(true)
  })

  it("cuts to the breach with only the old regulation's stations supplied, and both scripted night players reach an ending, from the cut and from the door", () => {
    const cut = cutAt(buildReferencePark(name))
    // Before the licence a park has no stations; the cut adds the ones the night's regulation wants (nightOf).
    expect(cut.supplied.every((s) => s.what === 'station')).toBe(true)
    const door = atTheDoor(cut.act)
    expect(door.breach.opening?.beat).toBe('map')
    expect(door.breach.map).toBeNull()
    for (const profile of ['skilled', 'firstTimer'] as const) {
      const night = playNight(cut.act, profile)
      // The gameplay lane holds these against the difficulty band.
      console.log(`reference park ${name}, the ${profile} player: ${nightLine(night)}`)
      expect(night.ending).not.toBeNull()
    }
    expect(playNight(door, 'skilled').ending).not.toBeNull()
  }, 300_000)
})
