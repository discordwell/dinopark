/** The town by its hours (D288): far-8 waited at the gate from dusk to morning, "its lamp never burned and no window lit", though the first window had been the end of its night. */
import { expect, it } from 'vitest'
import { TOWN } from '../../core/data/areas.ts'
import { LANDMARKS } from '../../core/data/landmarks.ts'
import { HOUSES, litHouses, townFolk, townLights } from './townLife.ts'

const gate = LANDMARKS.find((l) => l.what === 'gate')!

it('lights its windows one after another as it gets dark, the one at the end of the street from the gate first, and that one goes dark last', () => {
  expect(litHouses(18)).toEqual([])
  const evening = Array.from({ length: 60 }, (_, i) => litHouses(19 + i * 0.05)), first = evening.find((e) => e.length)!
  expect(first).toHaveLength(1)
  // Down the street, no farther to a side of it than a house stands, and none nearer the street's middle beyond it.
  const h = HOUSES[first[0]!]!
  expect(Math.abs(h.z - gate.z)).toBeLessThan(30)
  expect(h.x).toBeGreaterThan(gate.x + 100)
  evening.forEach((e, i) => { if (i) { expect(e.length).toBeGreaterThanOrEqual(evening[i - 1]!.length); expect(e.length - evening[i - 1]!.length).toBeLessThanOrEqual(1); expect(e.slice(0, evening[i - 1]!.length)).toEqual(evening[i - 1]) } })
  expect(litHouses(22.5)).toHaveLength(HOUSES.length)
  const late = Array.from({ length: 90 }, (_, i) => litHouses((23 + i * 0.05) % 24))
  expect(late.filter((e) => e.length).at(-1)).toEqual(first)
  expect(litHouses(4)).toEqual([])
})
it('has the lamp by its gate burning all night, and no window before his night has been', () => {
  for (const hour of [20, 23, 2, 5]) {
    const all = townLights(hour, false)
    expect(all.every((l) => Math.hypot(l.x - gate.x, l.z - gate.z) < 40), String(hour)).toBe(true)
    expect(all.length).toBeGreaterThan(0)
  }
  expect(townLights(22, true).length).toBeGreaterThan(townLights(22, false).length + HOUSES.length)
})
it('has people about by day, on its ground and in none of its houses, and nobody at night', () => {
  for (const time of [0, 40, 95, 300]) for (const p of townFolk(12, time)) {
    expect(Math.abs(p.x - TOWN.x - 14)).toBeLessThan(155)
    expect(Math.abs(p.z - TOWN.z)).toBeLessThan(103)
    for (const h of HOUSES) expect(Math.abs(p.x - h.x) < h.east && Math.abs(p.z - h.z) < h.south).toBe(false)
  }
  expect(townFolk(12, 0).length).toBeGreaterThan(8)
  expect(townFolk(23, 0)).toEqual([])
})
