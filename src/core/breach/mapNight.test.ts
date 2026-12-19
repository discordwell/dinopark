/**
 * lane/way, 2026-12-19 (R173 to R175): the map's night's switch and its level's things. Its rules' tests are beside
 * each rule (bearings, the checkpoint, the lie) below.
 */
import { describe, expect, it } from 'vitest'
import { nightOf } from '../frontback/night.ts'
import { referencePark, REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import type { Seed } from '../../contract/ids.ts'
import { withWay } from './mapNight.ts'
import { BEARINGS } from '../data/mapNight.ts'
import { distance } from '../geom/vec2.ts'

const plainNight = (name: (typeof REFERENCE_PARK_NAMES)[number]) => {
  const found = referencePark(name)
  return nightOf(found.park, found.seed as Seed).act
}

describe("the map's night's switch", () => {
  it.each(REFERENCE_PARK_NAMES)('is off on the night %s makes at the cut, as the plain address makes it', (name) => {
    const act = plainNight(name)
    expect([act.breach.way, act.breach.mapNight, act.level.way]).toEqual([undefined, undefined, undefined])
  })

  it.each(REFERENCE_PARK_NAMES)('on %s, lays the checkpoint at the door, the wrecks and the radio at the airstrip and the locked gate at the town', (name) => {
    const act = withWay(plainNight(name), 'map')
    const way = act.level.way!
    expect(act.breach.way).toBe('map')
    // The checkpoint stands where the tunnel comes out, within a sign's reach of where you stand once the door is shut.
    expect(distance(way.checkpoint.desk, act.level.opening.door)).toBeLessThan(BEARINGS.signMetres + 3)
    expect(way.airfield.cell).toBe(act.level.strongpoint)
    expect(way.airfield.wrecks.length).toBeGreaterThan(0)
    expect(way.town.cell).not.toBe(act.level.strongpoint)
    expect(way.named.filter((n) => n.kind === 'station')).toHaveLength(act.level.stations.length)
    expect(way.named.filter((n) => n.kind === 'penGate')).toHaveLength(act.park.pens.length)
    // The pistol to come, tight bearings (the character knows where the tunnel comes out), no rings yet.
    expect(act.breach.mapNight).toMatchObject({ gun: 'pistol', rings: [], bearings: { circleMetres: BEARINGS.tightestStanding.circleMetres, fanDegrees: BEARINGS.tightestStanding.fanDegrees } })
  })

  it('leaves a night as it is when no way is chosen', () => {
    const act = plainNight('compact')
    expect(withWay(act, undefined)).toBe(act)
  })
})
