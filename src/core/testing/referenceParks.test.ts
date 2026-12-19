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
import { REFERENCE_PARK_NAMES, REFERENCE_PLAYERS, parkAtTheCut, referencePark, savedCut } from './referenceParks.ts'
import { BAND_05, LATE_PARK, REFERENCE_ATTENTION } from '../data/frontBack.ts'
import { nightOf } from '../frontback/night.ts'
import { seedOf } from '../ids.ts'
import { bandOf, ownsItsNight, siteOf } from '../frontback/band.ts'
import { cutOf } from '../frontback/cut.ts'

// Round ten kept the parks as files and a rules change left them unloadable on the live test page twice.
it('keeps no copy of a reference park for the site to serve: the page lays each from the saved park in its own source', () => {
  expect(existsSync(join(import.meta.dirname, '..', '..', '..', 'public', 'test', 'parks'))).toBe(false)
})

// 07's build order, step 9: the three test parks saved as data (src/core/data/parks, `node tools/reference-parks-save.ts`).
// While rounds 4 to 6 still play, each saved park is the one they build today, field by field; a rules change that
// moves a park shows here, and the tool saves it again.
it.each(REFERENCE_PARK_NAMES)('saved the test park %s as the park the rounds build today, field by field', (name) => {
  const { player, seed } = REFERENCE_PLAYERS[name]
  expect(savedCut(name)).toEqual(parkAtTheCut(seed, player))
}, 60_000)

describe.each(REFERENCE_PARK_NAMES)('the reference park %s', (name) => {
  // The owner, 2026-12-19: "we need the hostile dinosaur pool to draw from the pool of dinosaurs in your park."
  // Until core round nine the band served these parks 20 to 22 raptors, every one added (guards and the
  // walk's), with all the park's own asleep.
  it("is a late park: its raptors live on open ground, and the night's band holds no hostile the park does not own", () => {
    const cut = cutOf(referencePark(name).park)
    const site = siteOf(cut)
    const grounds = cut.grounds.filter((g) => g.hunter)
    expect(grounds.map((g) => [g.use, g.species, g.head])).toEqual(LATE_PARK.map((g) => [g.use, g.species, g.head]))
    expect(grounds.reduce((n, g) => n + g.head, 0)).toBeGreaterThanOrEqual(20)
    expect(ownsItsNight(site)).toBe(true)
    for (const seed of [1, 2, 3]) {
      const b = bandOf(site, seed)
      const from = new Map<number, number>()
      for (const p of b.packs) {
        const home = p.ground ?? p.pen
        expect(home).not.toBeNull()
        from.set(home!, (from.get(home!) ?? 0) + p.size)
      }
      for (const [home, n] of from) {
        const pen = cut.pens.find((p) => p.id === home)
        const ground = cut.grounds.find((g) => g.id === home)
        // A pen's packs come out two to a pack at most; a ground's are its head.
        if (pen) expect(pen.hunter && (pen.out === 'out' || pen.id === cut.headline) && n <= pen.packs * BAND_05.packMost).toBe(true)
        else expect(ground !== undefined && ground.hunter && ground.out === 'out' && n <= ground.head).toBe(true)
      }
      for (const l of b.larges) expect(cut.pens.find((p) => p.id === l.pen)?.large).toBe(true)
      if (b.bigOne !== null) expect(cut.pens.find((p) => p.id === b.bigOne)).toBeDefined()
      // R149 (2026-12-19): they stand along the way as 05's added raptors stood (its pacing, so a gap), each out of a home above.
      expect(b.gapS).not.toBeNull()
      // Every raptor on its grounds is in the night: under the amount nothing sleeps.
      expect(b.packs.filter((p) => p.ground !== null).reduce((n, p) => n + p.size, 0)).toBe(grounds.reduce((n, g) => n + g.head, 0))
    }
  })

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

// The actors' ask (12:13Z, R150 "that painted dinosaur should show up a lot"): the coat painted by day reaches the night.
it.each(REFERENCE_PARK_NAMES)('carries the coat its cared-for animal was painted by day to the night of %s', (name) => {
  const { seed, park } = referencePark(name)
  const { species, coat } = REFERENCE_ATTENTION[name]
  const level = nightOf(park, seedOf(seed)).act.level
  const painted = level.animals.filter((a) => a.coat !== undefined)
  expect(painted.map((a) => [a.species, a.coat])).toEqual([[species, coat]])
})
