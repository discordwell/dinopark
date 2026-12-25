/** A herd that takes after the animal let loose in it is drawn, day after day (it stopped the game: played by hand, 2026-12-23). */
import { Group } from 'three'
import { expect, it } from 'vitest'
import { tryAct, landIsle, type AreaAct } from '../../core/areas/acts.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { newArea } from '../../core/areas/site.ts'
import type { Isle } from '../../core/areas/state.ts'
import { cellOf } from '../../core/frontback/park.ts'
import { createHerds } from './herds.ts'

it('draws the herd of an animal of the player’s own colours and shape', () => {
  const act = (isle: Isle, a: AreaAct): Isle => { const out = tryAct(isle, a); if (!out.ok) throw new Error(`${a.do}: ${out.refusal.code}`); return out.isle }
  const bare = newArea(1, 'safari', 0)
  const land = landIsle(1, { cashM: 900, crates: [{ species: 'diplodocus', name: 'Hazel', genes: { coat: ['rust', 'moss'], marking: ['back', 'back'], size: ['big', 'big'] } }] })
  let isle: Isle = { ...land, areas: [...land.areas, { ...bare, site: { ...bare.site, terrain: bare.site.terrain.map(() => 'open' as const) } }] }
  isle = act(isle, { do: 'range', area: 'safari', range: null, from: cellOf(8, 6), to: cellOf(17, 13) })
  isle = act(isle, { do: 'found', area: 'safari', range: isle.areas[1]!.ranges[0]!.id, crate: isle.crates[0]!.key })
  const parent = new Group(), herds = createHerds(parent), read = () => readIsle(isle).areas[1]!
  expect(herds.draw(read(), 0.1, 1, 200, true)).toBe(true)
  for (let i = 0; i < 40; i++) expect(herds.draw(read(), 0.5, 1, 200, true)).toBe(false)
  herds.dispose()
  expect(parent.children).toHaveLength(0)
})
