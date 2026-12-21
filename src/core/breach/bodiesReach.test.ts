/**
 * The coordinating session's ruling S (2026-12-21, R212): the night's bodies cut nothing off. Over the three test parks
 * and the built parks of the map's night's checks (wayParks: 60), on today's night and on the map's night: every place a
 * night sends you to or hands you something at (each job's box, each station's cell and its rack, the checkpoint and
 * where control comes back there, the radio, the town's gate) and every animal's ground (each pen's middle, each pack's
 * spot) that the walking grid joined to the door before the bodies is joined to it with them, so a person walks there
 * and an animal walks from there (src/core/geom/nav.ts, the grid the animals and the scripted players walk).
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { levelColliders } from '../../level/geometry.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { cellAt, cellCentreWorld, cellX, cellY } from '../ids.ts'
import { pavedLayout } from '../view/dressing.ts'
import { builtWayPark, wayParks } from '../testing/wayParks.ts'
import { cutOff, isNightBody, nightBodies, withoutBodies } from './bodies.ts'

/** Each of R212's bodies within a walker's radius of the line between two joined cells of the walk or a road (a station's square aside, its walls stand on its cell). */
function onTheWalk(act: BreachAct): string[] {
  const { level, park } = act
  const layout = pavedLayout(level, park)
  const set = levelColliders(level)
  const r = level.geometry.agentRadius
  const found = new Set<string>()
  for (const [cell, sides] of layout.joins) {
    if (layout.kind.get(cell) === 'square') continue
    for (const side of sides) {
      if (side !== 'east' && side !== 'south') continue
      const next = side === 'east' ? cellAt(cellX(cell) + 1, cellY(cell)) : cellAt(cellX(cell), cellY(cell) + 1)
      if (next === null || layout.kind.get(next) === 'square') continue
      const [a, b] = [cellCentreWorld(cell, level.cellWorldMetres), cellCentreWorld(next, level.cellWorldMetres)]
      for (let k = 0; k <= 40; k++) {
        const p = { x: a.x + ((b.x - a.x) * k) / 40, z: a.z + ((b.z - a.z) * k) / 40 }
        for (const c of collidersIn(set, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, (c) => c.blocksMove && isNightBody(c)))
          if (signedDistance(c.shape, p).distance < r) found.add(`${cell}->${next} ${c.id}`)
      }
    }
  }
  return [...found]
}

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

  // Found by the frontback night's check (src/core/frontback/night.test.ts): a feeding deck stands where the walk runs
  // through its cell, and its exhibit sign stood at the platform's end on the walk's line; with its board's body, 648
  // steps of a walk or a road were closed over these 126 nights (level/geometry.ts exhibitSignSpot).
  it('stands no body on the line of a walk or a road, where a walker goes', () => {
    const found = wayParks().flatMap((p) => [...onTheWalk(p.today).map((s) => `${p.name} today: ${s}`), ...onTheWalk(p.act).map((s) => `${p.name} map: ${s}`)])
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
