/** R449: a zone's id says its kind, its number and its place, so there may be two stables and three zoos, by day and by night. */
import { describe, expect, it } from 'vitest'
import { SQUARE_M, kindOf } from '../data/areas.ts'
import { gateName } from '../data/journey.ts'
import { colOf, rowOf } from '../data/squares.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg, legAfter } from '../journey/legs.ts'
import { isleSheetOf } from '../paper/isle.ts'
import { manyIds, manyOfAKind } from '../testing/manyOfAKind.ts'
import { namesOver } from '../view/roadView.ts'
import { startIsle } from './run.ts'
import { readIsle } from './reading.ts'
import { areaName, areaOf, waysOn } from './state.ts'

const isle = manyOfAKind(3, 12), ids = manyIds(isle), [stables, second, , oak] = ids

describe('an island with two stables and three zoos', () => {
  it('is built on, earns and is kept', () => {
    const read = readIsle(isle)
    expect(ids.map((id) => areaName(isle, id))).toEqual(['Stables', 'Stables 2', 'Zoo', 'Oak Hill', 'Zoo 3'])
    for (const id of ids) {
      const area = areaOf(isle, id)!
      expect(area.site.pens.length + area.site.grounds.length + (area.ride === null ? 0 : 1), id).toBeGreaterThan(0)
      expect(read.areas.find((a) => a.area.id === id)!.guests, `${id}: guests`).toBeGreaterThan(0)
    }
    expect(areaOf(isle, second!)!.site.terrain.join()).not.toBe(areaOf(isle, stables!)!.site.terrain.join())
    const kept = openIsle(encodeIsle({ run: startIsle(isle) }, 0))!, plain = (i: typeof isle): unknown => i.areas.map((a) => [a.id, a.squares, a.heart, a.name, a.site.pens.length])
    expect(plain(kept.run.isle)).toEqual(plain(isle))
    expect(kept.gone).toEqual([])
  })

  it('has a night through whichever of them he likes, each with the hall of its kind and its own name over its gate', () => {
    const seen = ['landing' as const, stables!, second!, oak!], j = { ...startJourney(isle), areas: seen }
    const road = layLeg(isle, legAfter(isle, { ...j, done: ['landing'] }, 'road'))
    expect(namesOver(road.level.road!, () => 0).map((n) => n.text).sort()).toEqual(['Oak Hill', 'Stables', 'Stables 2'])
    for (const id of seen.slice(1)) {
      const at = layLeg(isle, legAfter(isle, { ...j, done: ['landing'] }, id))
      expect(at.level.rooms!.map((r) => r.hall), id).toEqual([kindOf(id)])
      expect(at.level.animals.length, `${id}: animals`).toBeGreaterThan(0)
    }
    expect(gateName(second!, { [second!]: 'Far barn' })).toBe('Far barn')
  }, 120_000)

  it('has them all on the printed island, where they stand', () => {
    const sheet = isleSheetOf(startJourney(isle)), ways = waysOn(isle)
    for (const id of ids) {
      const drawn = sheet.areas.find((a) => a.id === id)!, zone = ways.zones.find((z) => z.id === id)!
      expect(drawn, id).toMatchObject({ kind: kindOf(id), own: true, name: areaName(isle, id) })
      expect(drawn.on!.squares, id).toEqual(zone.squares.map((q) => ({ x: colOf(q) * SQUARE_M, z: rowOf(q) * SQUARE_M })))
    }
    // Those and the lake, and nothing that is not his.
    expect(sheet.areas.filter((a) => a.own)).toHaveLength(isle.areas.length)
  })
})
