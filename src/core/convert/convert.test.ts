/**
 * R459, one script from the park he built to the horror level: every thing of a zone's day has its night by its own id, where it stood; and what differs from the day stands in the list of changes with its reason, or, till the last
 * step of the change-over, among what the table still owes (table.ts). Wide: `node tools/areas/nightGround.ts --things`.
 */
import { describe, expect, it } from 'vitest'
import { playIsle } from '../areas/play.ts'
import type { IslePlayer } from '../areas/players.ts'
import { areaNight, dayHouses, standsOf, zoneDay } from '../areas/night.ts'
import type { Area, Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { laidByDay } from '../frontback/meadow.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { furnish } from '../testing/furnishedIsle.ts'
import { changesOf } from './changes.ts'
import { unnamed } from './compare.ts'
import { handedOver } from './handOver.ts'
import type { Conversion, Day, NightForm } from './kinds.ts'
import { CONVERSION, converted } from './table.ts'

/** Of several players and purses, and one of somebody who builds everything there is. */
const played = (seed: number, player: IslePlayer, purse: number): Isle => { const zoo = landingZoo(seed); return playIsle(seed, { ...zoo, cashM: zoo.cashM * purse }, player, 18, { desk: 'good' }).isle }
const ISLES: readonly (readonly [string, () => Isle])[] = [
  ['squares', () => played(2, 'squares', 1)], ['zoos, short of money', () => played(5, 'zoos', 0.8)], ['hasty, rich', () => played(11, 'hasty', 1.3)], ['one who builds everything', () => furnish(played(3, 'breeder', 1))],
]

describe.each(ISLES)('the island of %s', (_, made) => {
  const isle = made(), j = startJourney(isle), of = (id: string): Area => isle.areas.find((a) => a.id === id)!

  it('has every thing of each zone\'s day once, by its own id, and hands it over where it was', () => {
    for (const id of j.areas) {
      const area = of(id), day = zoneDay(area, areaNight(isle, id)!.park, isle.crates), zone = converted(day), over = handedOver(zone, day.own?.cells ?? [])
      expect(zone.failed, id).toEqual([])
      expect([...zone.things.values()].every((t) => t.form !== null), id).toBe(true)
      expect(over.stands, id).toEqual(standsOf(area))
      expect(over.laid, id).toEqual(laidByDay(area.site, area.ride ?? [], dayHouses(area)))
      expect([over.own, over.coasters, over.corners], id).toEqual([day.own, day.coasters, day.corners])
    }
  })

  // Two zones an island: the first, where his chair is, and one he comes to by road; each some seconds.
  it.each([0, 1])('differs by night from the day in nothing that is not said: leg %i', (n) => {
    const id = j.areas[n]
    if (id === undefined) return
    const act = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area: id } }), { zone } = areaNight(isle, id)!
    expect(unnamed(zone, act).map((d) => `${d.of} ${d.part ?? ''} ${d.how} ${d.by?.toFixed(1) ?? ''}`), id).toEqual([])
    const ids = new Set(zone.things.keys())
    expect(changesOf(zone, act).flatMap((c) => (c.does === 'adds' || ids.has(c.of) ? [] : [c.of])), 'an entry for something the day has not').toEqual([])
  })
})

describe('what is not said of a night', () => {
  const isle = furnish(played(3, 'breeder', 1)), j = startJourney(isle), id = j.areas[1]!, act = layLeg(isle, { ...j, seen: j.areas.slice(0, 2), done: [j.areas[0]!], leg: { kind: 'area', area: id } }), { zone } = areaNight(isle, id)!
  const { level } = act, land = level.land!, own = level.own!, kinds = (more: Partial<typeof level>): string[] => [...new Set(unnamed(zone, { ...act, level: { ...level, ...more } }).map((d) => `${zone.things.get(d.of)!.kind.replace(/\..*/, '')} ${d.how}`))]
  it('is named, whatever it is', () => {
    expect(kinds({})).toEqual([])
    expect(kinds({ own: { ...own, pieces: own.pieces.map((p, i) => (i === 0 ? { ...p, x: p.x + 4 } : p)) } })).toEqual(['garden moved'])
    expect(kinds({ own: { ...own, pieces: own.pieces.slice(1) } })).toEqual(['garden missing'])
    expect(kinds({ own: { ...own, lines: [] } })).toEqual(['line missing'])
    expect(kinds({ animals: level.animals.slice(1) })).toEqual(['pen missing'])
    // A tree may give way to a stair, and a whole wood may not.
    expect(kinds({ land: { ...land, stands: land.stands.filter((s) => !s.id.startsWith('grown:') && !s.id.startsWith('tree:day:')) } }).sort()).toEqual(['clump missing', 'tree missing'].filter((k) => [...zone.things.values()].filter((t) => t.kind === k.split(' ')[0] && !('built' in t.is)).length > 8))
    expect(kinds({ land: { ...land, lamps: [] } })).toEqual(['lamp missing'])
  })
})

it('says what it could not read, and hands over the rest', () => {
  const area = played(2, 'squares', 1).areas[0]!, day = zoneDay(area), broken: Day = { ...day, laid: null as never }
  const zone = converted(broken)
  expect(zone.failed.length).toBeGreaterThan(0)
  expect(handedOver(zone, []).stands).toEqual(standsOf(area))
})

it('owes nothing without a step that ends it, and nothing twice', () => {
  for (const [kind, form] of Object.entries(CONVERSION)) {
    const { owes } = (form as (is: unknown) => ReturnType<(typeof CONVERSION)['walk']>)({ key: '', what: '', walls: 'solid' })
    expect(new Set(owes.map((o) => `${o.how} ${o.part}`)).size, kind).toBe(owes.length)
  }
})

it('does not compile with a kind of the builder\'s left out, nor with a form that would move its thing', () => {
  const { 'garden.hedge': _hedge, ...noHedge } = CONVERSION, { station: _hut, ...noHut } = CONVERSION
  // @ts-expect-error a piece of the garden without a night
  const a: Conversion = noHedge
  // @ts-expect-error a building without a night
  const b: Conversion = noHut
  // @ts-expect-error a form has no word for a place
  const c: NightForm = { stands: 'as by day', owes: [], at: { x: 0, z: 0 } }
  expect([a, b, c]).toHaveLength(3)
})
