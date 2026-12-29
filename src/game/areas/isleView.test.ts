/** What the island's lines, cards and heads say is so. */
import { expect, it, vi } from 'vitest'
import { areaAct, landIsle, type AreaAct } from '../../core/areas/acts.ts'
import * as reading from '../../core/areas/reading.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { actOn, startIsle } from '../../core/areas/run.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import type { HeartId } from '../../core/data/areas.ts'
import { N, TURNS, cellOf } from '../../core/frontback/park.ts'
import { withKind, withPen, type ZoneThere } from '../../core/testing/isleWith.ts'
import { parentSays } from './broodWords.ts'
import { HELD_BY } from './areasWords.ts'
import { fewerOf, headsOf, threatOf, threatRowOf, whyOf } from './isleView.ts'

// breeds-1 to breeds-3: three animals lost, and nobody had named one of them or said what would hold it (R332).
it('names who goes next, where, and what would hold it, and says so aloud only as it is about to', () => {
  const isle = landIsle(3, { cashM: 400, met: ['first', 'hunter', 'runner', 'pair', 'rain', 'large'], crates: [{ species: 'velociraptor', name: 'Fennel' }] })
  const r = startIsle({ ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) })
  expect(actOn(r, { do: 'uncrate', area: 'landing', crate: 1, corner: cellOf(12, 4), turn: 'west' }).ok).toBe(true)
  const pen = areaOf(r.isle, 'landing')!.site.pens[0]!, calm = threatOf(r)!, restless = (at: number): void => { r.isle = { ...r.isle, unrest: [{ area: 'landing', pen: pen.id, at }] } }
  expect([calm.all, calm.warns]).toEqual([[], null])
  restless(1)
  const soon = threatOf(r)!, row = threatRowOf(r, 'landing', pen.id)!
  expect(row).toMatchObject({ name: 'Fennel', where: 'The landing', when: 'any time now', soon: true, lacks: null, fenced: false })
  expect(soon.all).toEqual([{ area: 'landing', pen: pen.id }])
  expect(soon.at).toEqual({ area: 'landing', pen: pen.id })
  // What would hold it is a button beside the line that says so aloud, and in the window beside its name.
  expect(row.fence?.priceM).toBeGreaterThan(0)
  expect(soon.warns).toBe('Fennel may escape soon.')
  expect(soon.wired).toEqual([{ area: 'landing', pen: pen.id }])
  // The cure taken, it is off the window, or says what is left to do.
  expect(actOn(r, { do: 'site', area: 'landing', action: { type: 'fence', id: pen.id, fence: 'electric' } }).ok).toBe(true)
  const now = threatOf(r)!
  expect(now.why).not.toBe(soon.why)
  expect(now.wired).toEqual([])
  const left = threatRowOf(r, 'landing', pen.id)!
  expect([left.fence, left.fenced]).toEqual([null, true])
  expect(now.all.length > 0).toBe(left.lacks === 'feed')
})

// breeds-1: 255 wanted to come and a day later 247, "I never learned why". breeds-2: "180 rooms let, of 200", and $28M for larger planes that changed nothing.
it('says why fewer want to come, and why rooms stand empty', () => {
  const crates = Array.from({ length: 4 }, (_, i) => ({ species: (['stegosaurus', 'triceratops', 'diplodocus', 'gallimimus'] as const)[i]!, name: ['Ada', 'Bo', 'Cleo', 'Dot'][i]! }))
  const isle = landIsle(3, { cashM: 900, crates })
  const r = startIsle({ ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) })
  for (const [i, [x, y]] of ([[8, 3], [13, 3], [18, 3], [4, 9]] as const).entries()) actOn(r, { do: 'uncrate', area: 'landing', crate: i + 1, corner: cellOf(x, y), turn: 'west' })
  const morning = readIsle(r.isle), site = areaOf(r.isle, 'landing')!.site, [best, , , least] = [...morning.areas[0]!.pens].sort((a, b) => b.guests - a.guests), name = site.pens.find((p) => p.id === best!.pen)!.name
  const without = (i: Isle, pen: number): Isle => { const out = areaAct(i, { do: 'crate', area: 'landing', pen }); if (!out.ok) throw new Error(out.refusal.code); return out.isle }
  expect(fewerOf(morning, readIsle(without(without(r.isle, best!.pen), least!.pen)))).toContain(`${name} is not in its pen`)
  expect(fewerOf(morning, morning)).toBeNull()
  // The landing's own hotel stands beside the runway.
  expect(HELD_BY({ ...morning, heldBy: 'beds' })).toBe('20 rooms empty in the hotel at the landing: too close to the airstrip')
})

const RICH = { cashM: 900, crates: [] } as const
/** An island with a zone of this kind on six squares, rich, its land open. */
function owning(kind: 'hatchery' | 'aviary'): ZoneThere {
  const there = withKind({ ...landIsle(3, RICH), cashM: 900 }, kind, 0, [6])
  return { ...there, isle: { ...there.isle, areas: there.isle.areas.map((a) => (a.sky ? a : { ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) } }
}
const buys = (isle: Isle, act: AreaAct): Isle => { const out = areaAct(isle, act); if (!out.ok) throw new Error(`${act.do}: ${out.refusal.code}`); return { ...out.isle, cashM: 900 } }

// isle-3, 575.jpg: "No other of its kind here", with a pair of its kind two pens away.
it('says of an animal whose kind is paired already that they are, not that there are none', () => {
  const { isle: bare, id } = owning('hatchery'), brood = (i: Isle) => readIsle(i).areas.find((q) => q.area.id === id)!
  const paired = (i: Isle): boolean => brood(i).brood!.pairs.length === 1
  /** One more stegosaurus, at the first place after which `want` holds; null: there is none. */
  const more = (i: Isle, want: (i: Isle) => boolean): Isle | null => {
    for (let corner = 0; corner < N; corner++) for (const turn of TURNS) { const out = areaAct({ ...i, cashM: 900 }, { do: 'site', area: id, action: { type: 'pen', species: 'stegosaurus', corner, turn, fence: 'wire' } }); if (out.ok && want(out.isle)) return out.isle }
    return null
  }
  const said = (i: Isle): string => { const a = brood(i); return parentSays(a, a.area.site.pens.at(-1)!.id).map((l) => l.text).join(' ') }
  let two = null as Isle | null
  const one = more(bare, (i) => (two = more(i, paired)) !== null)!
  expect(said(two!)).toContain(brood(one).area.site.pens.at(-1)!.name)
  // What a third is told is not what the first was told, who had none to pair with.
  expect(said(more(two!, paired)!)).not.toBe(said(one))
})

// isle-3, 827.jpg: one head over the stables' four animals, none over the cliffs' ten.
it('puts a head over an area for all that lives there', () => {
  const heads = (i: Isle, id: HeartId) => headsOf(areaOf(i, id)!).map((h) => [h.species, h.n]), nests = owning('hatchery'), cliffs = owning('aviary')
  expect(heads(withPen(withPen(nests.isle, nests.id, 'stegosaurus'), nests.id, 'gallimimus'), nests.id)).toEqual([['stegosaurus', 1], ['gallimimus', 1]])
  expect(heads(buys(cliffs.isle, { do: 'flyer', area: cliffs.id }), cliffs.id)).toEqual([['pteranodon', 3]])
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
  expect(whyOf(r, safe).text).toContain('safety 9/10')
  r.isle = { ...r.isle, day: r.isle.day + 1 }
  expect(whyOf(r, safe).text).not.toContain('safety')
  r.isle = { ...r.isle, talk: { share: -0.3, from: r.tick, ticks: 1e5, pen: 0, name: 'Pippin' } }
  expect(whyOf(r).text).toMatch(/Pippin and the dead/)
  r.isle = { ...r.isle, talk: { share: -0.3, from: r.tick - 95000, ticks: 1e5, pen: 0, name: 'Pippin' } }
  expect(whyOf(r).text).not.toContain('safety')
})
