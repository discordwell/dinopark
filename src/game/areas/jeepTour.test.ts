/** In a jeep of the open range's yard over the range and home (R444). */
import { Group, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { areaAct, landIsle, tryAct, type AreaAct } from '../../core/areas/acts.ts'
import { readIsle, type AreaReading } from '../../core/areas/reading.ts'
import type { Isle } from '../../core/areas/state.ts'
import { heartOf } from '../../core/data/areas.ts'
import { squareAt } from '../../core/data/squares.ts'
import { W, cellOf } from '../../core/frontback/park.ts'
import { createJeepTour } from './jeepTour.ts'
import { alongWay, jeepWay, wayLong } from './jeepWay.ts'

/** A safari he has bought, all of it open land: its house, with its yard and its gate, stands where it was fitted onto his squares (until 2026-12-28 no jeep went round there: the way began at the gate of the old whole areas). */
const bought = areaAct({ ...landIsle(1, { cashM: 900, crates: [] }), cashM: 900 }, { do: 'zone', use: 'safari', squares: [0, 1, 2, 3, 4, 5].map((i) => squareAt(6 + (i % 3), 1 + Math.floor(i / 3))) })
if (!bought.ok) throw new Error(bought.refusal.code)
const safari = bought.isle.areas.at(-1)!, open: Isle = { ...bought.isle, areas: bought.isle.areas.map((a) => (a === safari ? { ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } } : a)) }
const gate = heartOf(safari).jeepGate!, [gx, gy] = gate[0]!
/** Fenced from beside the gate: so many squares below it, and as far as this. */
const range = (below: number): AreaReading => {
  const act: AreaAct = { do: 'range', area: safari.id, range: null, from: cellOf(gx - 6, gy + below), to: cellOf(gx + 7, gy + 8) }, out = tryAct(open, act)
  if (!out.ok) throw new Error(out.refusal.code)
  return readIsle(out.isle).areas.find((a) => a.area.id === safari.id)!
}
const yard = heartOf(safari).pieces.find((p) => p.what === 'jeepYard')!, from = { x: (yard.x + yard.w / 2) * 24, z: (yard.y + yard.d / 2) * 24 + 6 }

describe('the way of a jeep', () => {
  it('goes out and home by its gate, over nothing but the range, and turns about nowhere', () => {
    const a = range(0), cells = a.ranges[0]!.ground.cells, way = jeepWay(a.area, cells, from), long = wayLong(way)
    expect(a.ranges[0]!.jeeps).toBe(true)
    expect(long).toBeGreaterThan(500)
    expect([way[0], way.at(-1)].map((p) => Math.hypot(p!.x - from.x, p!.z - from.z) < 2.5)).toEqual([true, true])
    for (let s = 0; s < long; s++) {
      const p = alongWay(way, s), n = alongWay(way, s + 1), turn = Math.atan2(Math.sin(n.facing - p.facing), Math.cos(n.facing - p.facing))
      expect(Math.abs(turn)).toBeLessThan(0.6)
      if (p.z > gate[0]![1] * 24 + 1) expect(cells).toContain(Math.floor(p.z / 24) * W + Math.floor(p.x / 24))
    }
    // It stands again as it stood, its nose to the gate.
    expect(Math.abs(alongWay(way, long).facing)).toBeLessThan(0.4)
  })
  it('there is none over a range that does not take in the gate', () => {
    const a = range(4)
    expect(jeepWay(a.area, a.ranges[0]!.ground.cells, from)).toEqual([])
  })
})

describe('the jeeps in their yard', () => {
  it('take him round and home, stop for what stands before them, and let him out in the yard alone', () => {
    const a = range(0), tour = createJeepTour(new Group()), off = (x: number, z: number) => ({ x, z, feet: 0 }), flat = (): number => 0
    tour.draw(a, 0.05, [], flat)
    expect(tour.at({ x: from.x + 30, z: from.z + 20, feet: 0, falls: 0 }, off, () => 9)).toBe(null)
    const on = tour.at({ x: from.x - 2, z: from.z, feet: 0, falls: 0 }, off, () => 9)!(), eye = new Vector3(), turn = new Quaternion()
    on.sits()
    expect(tour.people()).toHaveLength(3)
    const goes = (seconds: number, animals: readonly { x: number; z: number }[] = []): number => {
      let most = 0
      for (let t = 0; t < seconds; t += 0.05) { const was = eye.clone(); tour.draw(a, 0.05, animals, flat); on.eyes(0, 0, 0.05, eye, turn); if (was.lengthSq()) most = Math.max(most, was.distanceTo(eye)) }
      return most
    }
    expect(goes(1.4)).toBeLessThan(0.05)
    expect(on.off()).not.toBe(null)
    // Under way nobody gets out, and no picture is a jump.
    expect(goes(30)).toBeLessThan(0.05 * 8)
    expect(on.off()).toBe(null)
    // One stands before it: it stops, and after a while goes on past.
    const p = eye.clone(), way = new Vector3(0, 0, 1).applyQuaternion(turn), stands = [{ x: p.x + way.x * 7, z: p.z + way.z * 7 }]
    goes(3, stands)
    const at = eye.clone()
    goes(1.5, stands)
    expect(eye.distanceTo(at)).toBeLessThan(0.3)
    goes(6, stands)
    expect(eye.distanceTo(at)).toBeGreaterThan(1.5)
    goes(400)
    const out = on.off()!
    expect(Math.hypot(out.x - from.x, out.z - from.z)).toBeLessThan(4)
    on.out()
    expect(tour.people()).toHaveLength(0)
    tour.dispose()
  })
})
