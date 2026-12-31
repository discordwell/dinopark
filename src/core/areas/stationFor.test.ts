/** A security station taken for one animal, from its row in the Threat window: its best place has guards at that one a good deal sooner. On the best place for the whole zone they had been 3 seconds sooner at the one that was to escape, and 19 on another (2026-12-31). */
import { expect, it } from 'vitest'
import { guardsWith } from '../control/soon.ts'
import { firstWith } from '../testing/isleWith.ts'
import { othersRoad } from './escapes.ts'
import { fieldOf } from './night.ts'
import { findPlace, type Found, type InHand } from './places.ts'
import { playIsle } from './play.ts'
import { handServed } from './servedOn.ts'
import { canLeave, soonIn, stationHelps, worksOut } from './soonOn.ts'
import { areaOf } from './state.ts'
import { landingZoo } from './zoo.ts'

it('stands where guards are soonest at the one it was taken for', () => {
  const { isle, area, pen } = firstWith(5, (n) => {
    const { isle } = playIsle(n, landingZoo(n), 'squares', 4)
    for (const area of isle.areas) {
      while (worksOut(isle, area.id, canLeave(area))) { /* one at a call */ }
      const pen = canLeave(area).find((p) => stationHelps(isle, area, p))
      if (pen !== undefined) return { isle, area, pen }
    }
    return null
  })
  const best = (whom?: number): number => {
    const hand: InHand = handServed(isle, { part: { building: true }, ignore: -1, kind: 'station', ...(whom === undefined ? {} : { whom }), act: (id, corner, turn) => ({ do: 'site', area: id, action: { type: 'building', kind: 'station', corner, turn } }) }), steps = findPlace(isle, area.id, hand)
    let found: Found | null = null
    for (let s = steps.next(); !found; s = steps.next()) if (s.done) found = s.value
    return guardsWith(fieldOf(area), fieldOf(areaOf(found.best!.way.tried.isle, area.id)!), pen, othersRoad(isle, area.id)).seconds
  }
  const now = soonIn(isle, area, pen)!.seconds, his = best(pen)
  expect(his).toBeLessThan(now - 2)
  expect(his).toBeLessThanOrEqual(best())
}, 240_000)
