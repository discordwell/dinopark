/** What the night left lies there in the morning (R409). far-8: "all of last night's metal is gone ... I saw no wreck". */
import { describe, expect, it } from 'vitest'
import { LITTER } from '../data/areas.ts'
import { ISLE_HALTS, ISLE_ROADS } from '../data/isleRoads.ts'
import { offLine } from '../journey/roadLine.ts'
import { areaSpec } from '../data/areas.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { KIND, cellOf, xOf, yOf } from '../frontback/park.ts'
import { playIsle } from './play.ts'
import { landingZoo } from './zoo.ts'
import { apart, litterDawn, litterNow, roadsShut, withLitter } from './litter.ts'
import { months } from '../running/clock.ts'
import type { Isle } from './state.ts'

const ROADS = ISLE_ROADS.map((l) => l.map(([x, z]) => ({ x, z }))), DAY = 14
const lying = [{ what: 'jeep' as const, x: 640, z: 510, turn: 2 }, { what: 'tree' as const, x: 1200, z: 560, turn: 0 }, { what: 'helicopter' as const, x: 420, z: 60, turn: 1 }]
const on = (days: number): Isle => ({ ...withLitter({ day: DAY } as Isle, lying, DAY), day: DAY + days })

describe('what lay on his way', () => {
  it('lies where it lay the whole of the first month, with nobody at it', () => {
    for (const share of [0, 0.5, 0.99]) expect(litterNow(on(0), months(share)).map((l) => [l.what, l.at.x, l.at.z, l.lorry])).toEqual(lying.map((l) => [l.what, l.x, l.z, undefined]))
  })
  it('is towed away in sight on its last: a lorry comes, stands by it, and takes it along the island\'s own roads to the landing', () => {
    const last = on(LITTER.lies.jeep), at = (share: number) => litterNow(last, months(share)).find((l) => l.what === 'jeep')
    expect(at(LITTER.from - 0.01)!.lorry).toBeUndefined()
    expect(at(LITTER.from + 0.01)).toMatchObject({ at: { x: 640, z: 510 }, lorry: { drives: false } })
    let before = at(LITTER.from + LITTER.loads + 0.002)!.at, moved = 0
    for (let h = LITTER.from + LITTER.loads + 0.004; h < 1; h += 0.004) {
      const now = at(h)
      if (!now) break
      moved += apart(now.at, before)
      before = now.at
      expect(now.lorry!.drives).toBe(true)
      expect(Math.min(...ROADS.map((r) => offLine(r, now.at).d)), `at ${h.toFixed(2)}`).toBeLessThan(6)
      expect(apart(now.at, now.lorry!.at)).toBeLessThan(LITTER.stands + 1)
    }
    expect(moved).toBeGreaterThan(200)
    expect(apart(before, { x: ISLE_HALTS.landing[0], z: ISLE_HALTS.landing[1] })).toBeLessThan(60)
    expect(at(0.99)).toBeUndefined()
    // Nobody drives through a tree: the roads are shut till the last of it is on its way.
    expect([roadsShut(litterNow(on(0), months(0.5))), roadsShut(litterNow(last, months(LITTER.from))), roadsShut(litterNow(last, months(LITTER.from + LITTER.apart + LITTER.loads + 0.01))), roadsShut(litterNow(on(2), months(0.5)))]).toEqual([true, true, false, false])
    // The helicopter has a month more, and its lorry then.
    expect(litterNow(last, months(0.5)).find((l) => l.what === 'helicopter')!.lorry).toBeUndefined()
  })
  it('goes round his pens from the airfield, and not through them', () => {
    const isle = playIsle(3, landingZoo(3), 'sensible', 9).isle, site = isle.areas[0]!.site, s = areaSpec('landing')
    // As a real night has them: on open ground of the landing, 330 m from any road.
    const cell = [...site.kind.keys()].filter((c) => site.kind[c] === KIND.free && yOf(c) < 5 && xOf(c) > 12)[4]!, x = s.x + (xOf(cell) + 0.5) * M, z = s.z + (yOf(cell) + 0.5) * M
    const last: Isle = { ...withLitter(isle, [{ what: 'helicopter', x, z, turn: 0 }], isle.day), day: isle.day + LITTER.lies.helicopter }
    let towed = 0
    for (let h = LITTER.from; h < 1; h += 0.0015) for (const l of litterNow(last, months(h))) {
      const c = cellOf(Math.floor((l.at.x - s.x) / M), Math.floor((l.at.z - s.z) / M))
      if (l.lorry?.drives) towed++
      if (c >= 0) expect([KIND.pen, KIND.building].includes(site.kind[c] as never), `${h.toFixed(2)} on square ${c}`).toBe(false)
    }
    expect(towed).toBeGreaterThan(20)
  })
  it('comes one after another, and is gone from the island the month after', () => {
    const last = on(LITTER.lies.jeep), begins = (what: string): number => { for (let h = 0; h < 1; h += 0.002) if (litterNow(last, months(h)).find((l) => l.what === what)?.lorry) return h; return 99 }
    expect(begins('tree') - begins('jeep')).toBeCloseTo(LITTER.apart, 2)
    expect(litterDawn(on(LITTER.lies.jeep + 1)).litter!.map((l) => l.what)).toEqual(['helicopter'])
    expect('litter' in litterDawn(on(LITTER.lies.helicopter + 1))).toBe(false)
    const first = on(0)
    expect(litterDawn(first)).toBe(first)
  })
})
