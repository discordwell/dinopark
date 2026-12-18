import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { asOpenPark } from '../park/commands.ts'
import { walkCheck } from '../park/facts.ts'
import { atTheDoor, cutAt } from './cut.ts'
import { nightLine, playNight } from './night.ts'
import { REFERENCE_PARK_NAMES } from './referenceParks.ts'

// Round ten kept the parks as files and a rules change left them unloadable on the live test page twice.
it('keeps no copy of a reference park for the site to serve: the page builds each from its own rules', () => {
  expect(existsSync(join(import.meta.dirname, '..', '..', '..', 'public', 'test', 'parks'))).toBe(false)
})

describe.each(REFERENCE_PARK_NAMES)('the reference park %s', (name) => {
  // The test page builds the park the same way at load, from the same rules.
  it('is built by its scripted player into a legal park at the moment the bell would ring', () => {
    const game = buildReferencePark(name)
    expect(game.ops.phase.phase).toBe('betweenDays')
    expect(game.ops.day).toBe(game.ops.lastDay)
    expect(asOpenPark(game.park)).not.toBeNull()
    expect(walkCheck(game.park).ok).toBe(true)
  })

  it('cuts to the breach with nothing supplied, and both scripted night players reach an ending, from the cut and from the door', () => {
    const cut = cutAt(buildReferencePark(name))
    expect(cut.supplied).toEqual([])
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
