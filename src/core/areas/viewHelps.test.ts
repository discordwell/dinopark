/** What a hotel's card advises can be done where it says, and brings what it says (e20 to e37 of the fifteen jobs, 2026-12-29). */
import { expect, it } from 'vitest'
import { tryAct } from './acts.ts'
import { playIsle } from './play.ts'
import { readIsle } from './reading.ts'
import type { Isle } from './state.ts'
import { viewHelpsNow } from './viewHelps.ts'
import { landingZoo } from './zoo.ts'

it('names only what he has the money for, at a place where it stands, and by its sum', () => {
  let animals = 0, moves = 0
  for (const seed of [7, 5]) {
    const isle: Isle = { ...playIsle(seed, landingZoo(seed), 'squares', 11).isle, cashM: 30 }
    for (const a of readIsle(isle).areas) for (const h of a.resorts) for (const t of viewHelpsNow(isle, a.area.id, h.resort.id)) {
      const { corner, turn } = t.place, area = a.area.id
      const out = tryAct(isle, t.species ? { do: 'site', area, action: { type: 'pen', species: t.species, corner, turn, fence: 'wire' } } : { do: 'resort', area, corner, turn, moving: h.resort.id })
      if (!out.ok) throw new Error(out.refusal.code)
      expect(out.netM).toBeCloseTo(t.bringsM, 6)
      expect(out.priceM).toBeCloseTo(t.priceM, 6)
      expect(out.after.areas.find((x) => x.area.id === area)!.resorts.find((x) => x.resort.id === h.resort.id)!.views.length).toBeGreaterThan(h.views.length)
      if (t.species) animals++; else { moves++; expect(h.resort.given).toBeFalsy() }
    }
  }
  expect(Math.min(animals, moves)).toBeGreaterThan(0)
}, 240_000)
