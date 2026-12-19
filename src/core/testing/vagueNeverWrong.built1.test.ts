/**
 * lane/way, 2026-12-19 (R182 (2), Addendum 30 (1); the brief's step 2 (a) to (c)): as vagueNeverWrong.reference.test.ts,
 * over the built parks (wayParks.ts), half 1 of two: on each, from the map taken the skilled reader is set at the
 * airstrip's radio so the lockdown's moment rings every job, and WAY_PARKS.readSeconds of night are read every second.
 */
import { describe, expect, it } from 'vitest'
import { WAY_PARKS } from '../data/mapNight.ts'
import { readTheNight } from './vagueNeverWrong.ts'
import { wayParks } from './wayParks.ts'

describe("the map's night is vague, never wrong, on the built parks (1 of 2)", () => {
  it('every park', () => {
    const parks = wayParks().slice(3).filter((_, i) => i % 2 === 0)
    const lies = parks.flatMap((p) => {
      const read = readTheNight(p, WAY_PARKS.readSeconds, true)
      return [...read.lies.map((l) => `${p.name}: ${l}`), ...(read.rings > 2 ? [] : [`${p.name}: only ${read.rings} rings`])]
    })
    expect(parks.length).toBe(WAY_PARKS.built / 2)
    expect(lies).toEqual([])
  }, 600_000)
})
