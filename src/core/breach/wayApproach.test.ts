/**
 * lane/way, 2026-12-19 (Addendum 30 (2), the brief's step 2 (d); night-local-9: 5.5 minutes to find the one stair to the
 * pad): every place the map's night sends you to (the airstrip's radio, the town's gate, each ringed job, each weapon
 * station) is reached from the side the map's straight line brings you, with no approach that only a way round the back
 * opens (wayApproach.ts). Here: the reference parks, and two built parks that had one at 07ec025e (optimiser 1 and 69: each a ringed job or a station
 * just outside a ground's fence, the walker come in through the ground's break). A third, 41, whose gate the cut built, is no longer asked, nor are 60 more (2026-12-31): it was built for a sensor, and no night has had one since
 * the keepers' rooms; of 33 zones of islands 1 to 6 none needs such a gate.
 */
import { describe, expect, it } from 'vitest'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { builtWayPark, referenceWayPark } from '../testing/wayParks.ts'
import { withWay } from './mapNight.ts'
import { WAY_APPROACH } from '../data/mapNight.ts'
import { approaches, hidden } from './wayApproach.ts'

const left = (name: string, level: Parameters<typeof approaches>[0]): string[] =>
  approaches(level).filter(hidden).map((a) => `${name}: ${a.to.kind} at ${a.to.at.x.toFixed(0)},${a.to.at.z.toFixed(0)} from ${a.from.kind}: ${Math.round(a.walk)} m for ${Math.round(a.straight)}`)

describe("Addendum 30 (2): no place of the map's night is reached only round the back", () => {
  it('on the reference parks', () => {
    expect(REFERENCE_PARK_NAMES.flatMap((n) => left(n, referenceWayPark(n).act.level))).toEqual([])
  }, 120_000)

  // lane/way, 2026-12-20 (round three, step 3): under MAP_LIE.rung the jobs their fence hid on optimiser 1 and 69 are no
  // longer ringed, so no gate is built there and none hides a place.
  for (const seed of [1, 69]) {
    it(`built park ${seed}: nothing the map's night sends you to is hidden, and its approaches need no gate`, () => {
      const p = builtWayPark(seed)!
      expect(left(p.name, p.act.level)).toEqual([])
      // R214 (2026-12-21) gates the grounds' ways out on every park (headlong.test.ts); without it the approaches build none.
      const waysOut = WAY_APPROACH.waysOut as { on: boolean }
      waysOut.on = false
      try {
        expect(withWay(p.today, 'map').level.way?.opened ?? []).toEqual([])
      } finally {
        waysOut.on = true
      }
    }, 120_000)
  }
})
