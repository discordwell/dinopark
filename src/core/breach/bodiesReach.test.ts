/**
 * The coordinating session's ruling S (2026-12-21, R212): the night's bodies cut nothing off. Over the three test parks
 * and the built parks of the map's night's checks (wayParks: 60), on today's night and on the map's night: every place a
 * night sends you to or hands you something at (each job's box, each station's cell and its rack, the checkpoint and
 * where control comes back there, the radio, the town's gate) and every animal's ground (each pen's middle, each pack's
 * spot) that the walking grid joined to the door before the bodies is joined to it with them, so a person walks there
 * and an animal walks from there (src/core/geom/nav.ts, the grid the animals and the scripted players walk).
 */
import { describe, expect, it } from 'vitest'
import { builtWayPark, wayParks } from '../testing/wayParks.ts'
import { cutOff, nightBodies, withoutBodies } from './bodies.ts'

describe('R212: the night\'s bodies cut no place and no animal off', () => {
  it('on the test parks and the built parks, today\'s night and the map\'s', () => {
    const parks = wayParks()
    expect(parks.length).toBe(63)
    const found = parks.flatMap((p) => [
      ...cutOff(p.today.level).map(([s, at]) => `${p.name} today: ${s} at ${at.x.toFixed(0)},${at.z.toFixed(0)}`),
      ...cutOff(p.act.level).map(([s, at]) => `${p.name} map: ${s} at ${at.x.toFixed(0)},${at.z.toFixed(0)}`),
    ])
    expect(found).toEqual([])
  }, 900_000)

  // Found by this check: on optimiser 13 the town's gate's front stands between a viewing deck's legs, and the walk lamp of
  // its cell 3 m before it closed the walking grid's one way in; that lamp's post is left out, and only it.
  it("leaves out a body that would close a place's only way, and no other", () => {
    const p = builtWayPark(13)!
    const laid = new Set(p.act.level.geometry.colliders.filter((c) => c.id.startsWith('body:')).map((c) => c.id))
    const all = nightBodies(withoutBodies(p.act.level), p.act.park, p.act.risk).map((c) => c.id)
    expect(all.filter((id) => !laid.has(id))).toEqual(['body:post:lamp:511'])
  }, 120_000)
})
