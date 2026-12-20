/**
 * lane/way, 2026-12-19 (R182 (2), Addendum 30 (1); the brief's step 2 (a) to (c)): as vagueNeverWrong.reference.test.ts,
 * over the built parks (wayParks.ts), half 2 of two: on each, from the map taken the skilled reader is set at the
 * airstrip's radio so the lockdown's moment rings every job, and WAY_PARKS.readSeconds of night are read every second.
 * And Addendum 30 (2) on the same parks (wayApproach.ts): no place is reached only round the back once the cut has
 * mended what it must, and the mend is needed on few: on the first 60 at 07ec025e, 3 (optimiser 1, 41, 69).
 */
import { describe, expect, it } from 'vitest'
import { WAY_PARKS } from '../data/mapNight.ts'
import { readTheNight } from './vagueNeverWrong.ts'
import { wayParks } from './wayParks.ts'
import { approaches, hidden } from '../breach/wayApproach.ts'

describe("the map's night is vague, never wrong, on the built parks (2 of 2)", () => {
  it('every park', () => {
    const parks = wayParks().slice(3).filter((_, i) => i % 2 === 1)
    const lies = parks.flatMap((p) => {
      const read = readTheNight(p, WAY_PARKS.readSeconds, true)
      const hid = approaches(p.act.level).filter(hidden).map((a) => `${p.name}: ${a.to.kind} at ${a.to.at.x.toFixed(0)},${a.to.at.z.toFixed(0)} reached only round the back from ${a.from.kind}`)
      return [...read.lies.map((l) => `${p.name}: ${l}`), ...(read.rings > 2 ? [] : [`${p.name}: only ${read.rings} rings`]), ...hid]
    })
    expect(parks.length).toBe(WAY_PARKS.built / 2)
    expect(lies).toEqual([])
    const mended = parks.filter((p) => (p.act.level.way?.opened?.length ?? 0) > 0)
    console.log(`the cut built a gate in a ground's fence on ${mended.length} of ${parks.length} built parks: ${mended.map((p) => p.name).join(', ')}`)
    expect(mended.length).toBeLessThanOrEqual(parks.length / 5)
  }, 600_000)
})
