/** What the island's lines, cards and heads say is so. */
import { expect, it, vi } from 'vitest'
import { areaAct, landIsle, type AreaAct } from '../../core/areas/acts.ts'
import * as reading from '../../core/areas/reading.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { actOn, startIsle } from '../../core/areas/run.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import { cellOf } from '../../core/frontback/park.ts'
import { parentSays } from './broodWords.ts'
import { HELD_BY } from './areasWords.ts'
import { fewerOf, headsOf, threatOf, whyOf } from './isleView.ts'

// isle-1 and isle-2, 2026-12-22: "Next to try the fence: Fennel and Tumble. They hunt", and Tumble is a triceratops.
it('says "they hunt" of hunters alone', () => {
  const isle = landIsle(3, { cashM: 400, met: ['first', 'hunter', 'runner', 'pair', 'rain', 'large'], crates: [{ species: 'triceratops', name: 'Tumble' }, { species: 'velociraptor', name: 'Fennel' }] })
  const r = startIsle({ ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) })
  // Both fed, and far enough apart for two to go at once.
  for (const [crate, x, y] of [[1, 5, 11], [2, 12, 4]] as const) expect(actOn(r, { do: 'uncrate', area: 'landing', crate, corner: cellOf(x, y), turn: 'west' }).ok).toBe(true)
  const { says } = threatOf(r, 1000)!
  expect(says).toContain('Fennel and Tumble')
  expect(says).toContain('Plain wire is all that holds them')
  expect(says).not.toMatch(/hunt/)
})

// breeds-1 to breeds-3: three animals lost, and nobody had named one of them or said what would hold it (R332).
it('names who goes next, where, and what would hold it, and says so aloud only as it is about to', () => {
  const isle = landIsle(3, { cashM: 400, met: ['first', 'hunter', 'runner', 'pair', 'rain', 'large'], crates: [{ species: 'velociraptor', name: 'Fennel' }] })
  const r = startIsle({ ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) })
  expect(actOn(r, { do: 'uncrate', area: 'landing', crate: 1, corner: cellOf(12, 4), turn: 'west' }).ok).toBe(true)
  const pen = areaOf(r.isle, 'landing')!.site.pens[0]!, soon = threatOf(r, 200)!
  expect(soon.at).toEqual({ area: 'landing', pen: pen.id })
  expect(soon.says).toMatch(/Fennel, at the landing.*electric fence.*\$1\.0M/i)
  expect(soon.warns).toMatch(/Fennel.*only wire/)
  expect(threatOf(r, 20)!.warns).toBeNull()
  // The cure taken, the dial says what is left to do, and no longer that.
  expect(actOn(r, { do: 'site', area: 'landing', action: { type: 'fence', id: pen.id, fence: 'electric' } }).ok).toBe(true)
  const now = threatOf(r, 200)!
  expect(now.why).not.toBe(soon.why)
  expect(now.says).not.toMatch(/Plain wire/)
})

// breeds-1: 255 wanted to come and a day later 247, "I never learned why". breeds-2: "180 rooms let, of 200", and $28M for larger planes that changed nothing.
it('says why fewer want to come than this morning, and why rooms stand empty', () => {
  const crates = Array.from({ length: 4 }, (_, i) => ({ species: (['stegosaurus', 'triceratops', 'diplodocus', 'gallimimus'] as const)[i]!, name: ['Ada', 'Bo', 'Cleo', 'Dot'][i]! }))
  const isle = landIsle(3, { cashM: 900, crates })
  const r = startIsle({ ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) })
  for (const [i, [x, y]] of ([[8, 3], [13, 3], [18, 3], [4, 9]] as const).entries()) actOn(r, { do: 'uncrate', area: 'landing', crate: i + 1, corner: cellOf(x, y), turn: 'west' })
  const morning = readIsle(r.isle), site = areaOf(r.isle, 'landing')!.site, [best, , , least] = [...morning.areas[0]!.pens].sort((a, b) => b.guests - a.guests), name = site.pens.find((p) => p.id === best!.pen)!.name
  const without = (i: Isle, pen: number): Isle => { const out = areaAct(i, { do: 'crate', area: 'landing', pen }); if (!out.ok) throw new Error(out.refusal.code); return out.isle }
  expect(fewerOf(morning, readIsle(without(without(r.isle, best!.pen), least!.pen)))).toContain(`${name} is not in its pen`)
  expect(fewerOf(morning, morning)).toBeNull()
  // The landing's own hotel stands beside the runway.
  expect(HELD_BY({ ...morning, heldBy: 'beds' })).toMatch(/for 20 rooms\. 20 more stand empty: the planes are too loud for the hotel at the landing/)
})

const RICH = { cashM: 900, crates: [] } as const
/** An island with this area, rich, its land open. */
function owning(area: 'hatchery' | 'aviary'): Isle {
  const out = areaAct({ ...landIsle(3, RICH), cashM: 900 }, { do: 'buy', area })
  if (!out.ok) throw new Error(out.refusal.code)
  return { ...out.isle, cashM: 900, areas: out.isle.areas.map((a) => (a.sky ? a : { ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) }
}
const buys = (isle: Isle, act: AreaAct): Isle => { const out = areaAct(isle, act); if (!out.ok) throw new Error(`${act.do}: ${out.refusal.code}`); return { ...out.isle, cashM: 900 } }

// isle-3, 575.jpg: "No other of its kind here", with a pair of its kind two pens away.
it('says of an animal whose kind is paired already that they are, not that there are none', () => {
  let isle = owning('hatchery')
  const pen = (x: number, y: number): AreaAct => ({ do: 'site', area: 'hatchery', action: { type: 'pen', species: 'stegosaurus', corner: cellOf(x, y), turn: 'north', fence: 'wire' } })
  const said = (i: Isle): string => { const a = readIsle(i).areas.find((q) => q.area.id === 'hatchery')!; return parentSays(a, a.area.site.pens.at(-1)!.id).map((l) => l.text).join(' ') }
  isle = buys(isle, pen(24, 2))
  expect(said(isle)).toMatch(/^With /)
  isle = buys(isle, pen(24, 13))
  expect(said(isle)).toContain('paired already')
})

// isle-3, 827.jpg: one head over the stables' four animals, none over the cliffs' ten.
it('puts a head over an area for all that lives there', () => {
  let isle = buys(owning('hatchery'), { do: 'site', area: 'hatchery', action: { type: 'pen', species: 'gallimimus', corner: cellOf(24, 13), turn: 'north', fence: 'wire' } })
  const heads = (i: Isle, id: 'hatchery' | 'aviary') => headsOf(areaOf(i, id)!).map((h) => [h.species, h.n])
  expect(heads(isle, 'hatchery')).toEqual([['stegosaurus', 1], ['gallimimus', 1]])
  isle = buys(owning('aviary'), { do: 'flyer', area: 'aviary' })
  expect(heads(isle, 'aviary')).toEqual([['pteranodon', 3]])
})

// isle-1 and isle-3: "11 guests keep away: the landing is too safe to be a thrill" stood for a week after two were carried off there.
it('says once that an area is too safe, and not while people talk of the hurt', () => {
  const isle = landIsle(3, { cashM: 900, crates: Array.from({ length: 5 }, (_, i) => ({ species: (['stegosaurus', 'triceratops', 'diplodocus', 'gallimimus', 'dilophosaurus'] as const)[i]!, name: `N${i}` })) })
  const r = startIsle({ ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) })
  const places: [number, number][] = [[8, 3], [13, 3], [18, 3], [4, 9], [8, 9]]
  places.forEach(([x, y], i) => actOn(r, { do: 'uncrate', area: 'landing', crate: i + 1, corner: cellOf(x, y), turn: 'west' }))
  const read = readIsle(r.isle), landing = read.areas[0]!
  // The same island with guards enough to put everybody to sleep, and beds for all who would come.
  const dull = { ...landing, rating: 9, comfort: 0.7, wanted: 60 }
  vi.spyOn(reading, 'readIsle').mockReturnValue({ ...read, areas: [dull], heldBy: 'wanted', wanted: 60, rooms: 200 })
  const safe = new Map()
  expect(whyOf(r, safe).text).toMatch(/too safe/)
  r.isle = { ...r.isle, day: r.isle.day + 1 }
  expect(whyOf(r, safe).text).not.toMatch(/too safe/)
  r.isle = { ...r.isle, talk: { share: -0.3, from: r.tick, ticks: 1e5, pen: 0, name: 'Pippin' } }
  expect(whyOf(r).text).toMatch(/Pippin and the dead/)
  r.isle = { ...r.isle, talk: { share: -0.3, from: r.tick - 95000, ticks: 1e5, pen: 0, name: 'Pippin' } }
  expect(whyOf(r).text).not.toMatch(/too safe/)
})
