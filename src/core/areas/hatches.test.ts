/** R429: by day a pen shows where its hatch, its keepers' gate and its animal's bed stand by night: the places are the night's own. */
import { beforeAll, describe, expect, it } from 'vitest'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { penById, sideOf, xOf, yOf } from '../frontback/park.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { leftEmpty } from './empty.ts'
import { hatchesOf, type PenWays } from './hatches.ts'
import { gotAway } from './lost.ts'
import { playIsle } from './play.ts'
import { areaOf, withArea, type Area, type Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

let isle: Isle, area: Area, day: readonly PenWays[]
beforeAll(() => {
  // One of his got away through its gate, and is out on the island yet.
  const built = playIsle(5, landingZoo(5), 'sensible', 12).isle, at = areaOf(built, 'landing')!, one = at.site.pens.at(-1)!
  isle = gotAway(withArea(built, leftEmpty(at, one, built.day)), at, [one])
  area = areaOf(isle, 'landing')!
  day = hatchesOf({ seed: isle.seed, area, lost: isle.lost })
}, 240_000)

describe('the hatches by day', () => {
  it('stand where the night on that island has them, with their gates and beds, one of his still out', () => {
    expect(isle.lost?.some((l) => l.from.area === 'landing')).toBe(true)
    const night = layLeg(isle, startJourney(isle)).level.rooms!.flatMap((r) => r.hatches).filter((h) => h.stall === undefined && penById(area.site, h.pen))
    expect(night.length).toBeGreaterThan(1)
    for (const h of night) {
      const d = day.find((x) => x.pen === (h.pen as number))
      expect(d?.hatch, `pen ${h.pen}`).toEqual(h.at)
      expect(d?.gate).toEqual(h.gate.at)
      if (h.bed) expect(Math.hypot(d!.bed.x - h.bed.x, d!.bed.z - h.bed.z)).toBeLessThan(6)
    }
  }, 240_000)

  it('stand in their own pens, the gate in its fence and the way out through it', () => {
    for (const { pen, hatch, gate, out, bed } of day) {
      const p = penById(area.site, pen)!, x0 = xOf(p.corner) * M, z0 = yOf(p.corner) * M, span = sideOf(p) * M
      const inside = (q: { x: number; z: number }): boolean => q.x > x0 && q.x < x0 + span && q.z > z0 && q.z < z0 + span
      expect([inside(hatch), inside(bed), inside({ x: gate.x - out.x, z: gate.z - out.z }), inside({ x: gate.x + out.x, z: gate.z + out.z })]).toEqual([true, true, true, false])
    }
  })
})
