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

// R444, looked at on 2026-12-27: he stood at the open range's fence for half a minute, and the herd was a few white dots at the far end of it.
it('comes over to him who stands at its fence, and goes its own way again', () => {
  const act = (isle: Isle, a: AreaAct): Isle => { const out = tryAct(isle, a); if (!out.ok) throw new Error(`${a.do}: ${out.refusal.code}`); return out.isle }
  const bare = newArea(1, 'safari', 0), land = landIsle(1, { cashM: 900, crates: [] })
  let isle: Isle = { ...land, areas: [...land.areas, { ...bare, site: { ...bare.site, terrain: bare.site.terrain.map(() => 'open' as const) } }] }
  isle = act(isle, { do: 'range', area: 'safari', range: null, from: cellOf(6, 5), to: cellOf(17, 13) })
  for (let i = 0; i < 2; i++) isle = act(isle, { do: 'lot', area: 'safari', range: isle.areas[1]!.ranges[0]!.id, kind: 'gallimimus' })
  const parent = new Group(), herds = createHerds(parent), reading = readIsle(isle).areas[1]!, him = { x: 6 * 24 - 3, z: 6.5 * 24 }
  /** How many of them are within thirty metres of him after so many seconds. */
  const near = (seconds: number, there: boolean): number => {
    for (let t = 0; t < seconds; t += 0.1) herds.draw(reading, 0.1, 1, 24, true, [], [], 1, there ? him : null)
    return herds.placed().filter((p) => Math.hypot(p.x - him.x, p.z - him.z) < 32).length
  }
  expect(near(30, false)).toBeLessThan(5)
  expect(near(55, true)).toBeGreaterThan(5)
  expect(near(60, true)).toBeLessThan(6)
  // A jeep with him in it comes among them (they stood round it at the gate, and it crept through them at a walk): they get out of its way.
  near(40, true)
  const jeep = herds.placed()[0]!, at = { x: jeep.x, z: jeep.z }, close = (): number => herds.placed().filter((p) => p.kind === 'prey' && Math.hypot(p.x - at.x, p.z - at.z) < 5).length
  expect(close()).toBeGreaterThan(0)
  herds.makeWay(at)
  near(5, true)
  expect(close()).toBe(0)
  herds.dispose()
})
