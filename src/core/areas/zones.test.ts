/** R449: a zone's id says its kind, its number and its place, so there may be two stables and three zoos, by day and by night. */
import { describe, expect, it } from 'vitest'
import type { HeartId } from '../data/areas.ts'
import { areaSpec, kindOf } from '../data/areas.ts'
import { gateName } from '../data/journey.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg, legAfter } from '../journey/legs.ts'
import { isleSheetOf } from '../paper/isle.ts'
import { MANY, manyOfAKind } from '../testing/manyOfAKind.ts'
import { namesOver } from '../view/roadView.ts'
import { startIsle } from './run.ts'
import { readIsle } from './reading.ts'
import { areaOf } from './state.ts'

const seed = 3, isle = manyOfAKind(seed, 14)

describe('an island with a second stables and three zoos', () => {
  it('is built on, earns and is kept', () => {
    const read = readIsle(isle)
    for (const id of MANY) {
      const area = areaOf(isle, id)!
      expect(area.site.pens.length + area.site.grounds.length, id).toBeGreaterThan(0)
      expect(read.areas.find((a) => a.area.id === id)!.guests, `${id}: guests`).toBeGreaterThan(0)
    }
    expect(areaOf(isle, 'stables2@0,7')!.site.terrain.join()).not.toBe(areaOf(isle, 'stables')!.site.terrain.join())
    const kept = openIsle(encodeIsle({ run: startIsle(isle) }, 0))!
    expect(kept.run.isle.areas.map((a) => [a.id, a.site.pens.length])).toEqual(isle.areas.map((a) => [a.id, a.site.pens.length]))
    expect(kept.gone).toEqual([])
  })

  it('has a night through whichever of them he likes, each with the hall of its kind and its own name over its gate', () => {
    const seen: HeartId[] = ['landing', 'stables', 'stables2@0,7', 'high2@3,7'], j = { ...startJourney(isle), areas: seen }
    const road = layLeg(isle, legAfter(isle, { ...j, done: ['landing'] }, 'road'))
    expect(namesOver(road.level.road!, () => 0).map((n) => n.text)).toEqual(['Stables', 'Stables 2', 'Zoo 2'])
    for (const id of seen.slice(1)) {
      const at = layLeg(isle, legAfter(isle, { ...j, done: ['landing'] }, id))
      expect(at.level.rooms!.map((r) => r.hall), id).toEqual([kindOf(id)])
      expect(at.level.animals.length, `${id}: animals`).toBeGreaterThan(0)
    }
    expect(gateName('stables2@0,7', { 'stables2@0,7': 'Far barn' })).toBe('Far barn')
  }, 120_000)

  it('has them all on the printed island, where they stand', () => {
    const sheet = isleSheetOf({ ...startJourney(isle), names: { 'woods3@6,7': 'Oak hill' } })
    for (const id of MANY) expect(sheet.areas.find((a) => a.id === id), id).toMatchObject({ kind: kindOf(id), own: true, at: { x: areaSpec(id).x, z: areaSpec(id).z }, name: id === 'woods3@6,7' ? 'Oak hill' : areaSpec(id).name })
  })
})
