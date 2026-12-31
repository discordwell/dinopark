/** What the island's lines, cards and heads say is so. */
import { expect, it } from 'vitest'
import { areaAct, landIsle, type AreaAct } from '../../core/areas/acts.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { actOn, startIsle } from '../../core/areas/run.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import type { HeartId } from '../../core/data/areas.ts'
import { N, TURNS, cellOf } from '../../core/frontback/park.ts'
import { withKind, withPen, type ZoneThere } from '../../core/testing/isleWith.ts'
import { parentSays } from './broodWords.ts'
import { fenceRowsOn, headsOf, threatOf, threatRowOf, whyOf } from './isleView.ts'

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

/** 2026-12-29: after "Fence all" the word "Hungry" was gone from her row, and nobody heard any more that she was not fed. */
it('says that one is hungry for as long as it is so, whatever its fence and whether it may escape or not', () => {
  const isle = landIsle(3, { cashM: 900, crates: [{ species: 'velociraptor', name: 'Fennel' }] }), bare = { ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) }
  const hungry = (i: Isle): boolean => readIsle(i).areas[0]!.site.pens[0]?.lack === 'bowl'
  let far = null as Isle | null
  for (let corner = 0; corner < N && !far; corner++) { const out = areaAct(bare, { do: 'uncrate', area: 'landing', crate: 1, corner, turn: 'west' }); if (out.ok && hungry(out.isle)) far = out.isle }
  const r = startIsle(far!), pen = areaOf(r.isle, 'landing')!.site.pens[0]!, says = () => threatRowOf(r, 'landing', pen.id)!
  expect(says()).toMatchObject({ lacks: 'feed', why: 'Hungry' })
  expect(actOn(r, { do: 'site', area: 'landing', action: { type: 'fence', id: pen.id, fence: 'electric' } }).ok).toBe(true)
  expect(threatOf(r)!.all).toEqual([])
  expect(says()).toMatchObject({ when: null, fenced: true, lacks: 'feed', why: 'Hungry' })
  expect(fenceRowsOn(r).map((x) => x.why)).toEqual(['Hungry'])
  // Fed, it is not said any more.
  let fed = null as Isle | null
  for (let corner = 0; corner < N && !fed; corner++) for (const turn of TURNS) { const out = areaAct({ ...r.isle, cashM: 900 }, { do: 'site', area: 'landing', action: { type: 'building', kind: 'yard', corner, turn } }); if (out.ok && !hungry(out.isle)) { fed = out.isle; break } }
  r.isle = fed!
  expect(says()).toMatchObject({ lacks: null, why: null })
})

// "May escape in the storm." had "Electric fence $1.0M" beside it, and in a storm the fences are without power (2026-12-31).
it('offers no fence to one that a storm lets out', () => {
  const isle = landIsle(3, { cashM: 900, met: ['first'], crates: [{ species: 'velociraptor', name: 'Fennel' }] }), r = startIsle({ ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) })
  expect(actOn(r, { do: 'uncrate', area: 'landing', crate: 1, corner: cellOf(12, 4), turn: 'west' }).ok).toBe(true)
  const pen = areaOf(r.isle, 'landing')!.site.pens[0]!.id, row = (): ReturnType<typeof threatRowOf> => threatRowOf(r, 'landing', pen)
  r.isle = { ...r.isle, outs: 1, lastOver: -5000, unrest: [{ area: 'landing', pen, at: 1 }] }
  expect(row()).toMatchObject({ lacks: null })
  r.isle = { ...r.isle, storms: { n: 0, since: 0, now: { area: 'landing', pen, on: r.tick + 200, told: r.tick } } }
  expect(row()).toMatchObject({ when: 'in the storm', lacks: 'station' })
})

const RICH = { cashM: 900, crates: [] } as const
/** An island with a zone of this kind on six squares, rich, its land open. */
function owning(kind: 'hatchery' | 'aviary'): ZoneThere {
  const there = withKind({ ...landIsle(3, RICH), cashM: 900 }, kind, 0, [6])
  return { ...there, isle: { ...there.isle, areas: there.isle.areas.map((a) => (a.sky ? a : { ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) } }
}
const buys = (isle: Isle, act: AreaAct): Isle => { const out = areaAct(isle, act); if (!out.ok) throw new Error(`${act.do}: ${out.refusal.code}`); return { ...out.isle, cashM: 900 } }

// isle-3, 575.jpg: "No other of its kind here", with a pair of its kind two pens away.
it('says nothing false of an animal whose kind is paired already, and of a zone with every nest taken that it is', () => {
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
  expect(said(two!)).toBe('')
  // One without a mate has a button that finds one, and no sentence (2026-12-29: "No mate here." at the foot of the card, and nothing to press); but where no pair more could lay it is told so.
  const third = more(two!, paired)!, { brood: b, ...rest } = brood(third), full = { ...rest, brood: { ...b!, pairs: b!.pairs.map((p) => ({ ...p, lays: true })), holds: { ...b!.holds, nests: 1 } } }
  expect([said(one), said(third)]).toEqual(['', ''])
  expect(parentSays(full, full.brood.parents.find((p) => p.mate === null)!.pen).map((l) => l.text)).toEqual(['The nursery only takes 1 pair.'])
})

// isle-3, 827.jpg: one head over the stables' four animals, none over the cliffs' ten.
it('puts a head over an area for all that lives there', () => {
  const heads = (i: Isle, id: HeartId) => headsOf(areaOf(i, id)!).map((h) => [h.species, h.n]), nests = owning('hatchery'), cliffs = owning('aviary')
  expect(heads(withPen(withPen(nests.isle, nests.id, 'stegosaurus'), nests.id, 'gallimimus'), nests.id)).toEqual([['stegosaurus', 1], ['gallimimus', 1]])
  expect(heads(buys(cliffs.isle, { do: 'flyer', area: cliffs.id }), cliffs.id)).toEqual([['pteranodon', 3]])
})

it('says what people talk of while somebody was hurt, and nothing else', () => {
  const r = startIsle(landIsle(3, RICH)), talk = { share: -0.3, from: r.tick, ticks: 1e5, pen: 0, name: 'Pippin' }
  expect(whyOf(r).text).toBe('')
  r.isle = { ...r.isle, talk }
  expect(whyOf(r).text).toMatch(/Pippin and the dead/)
  r.isle = { ...r.isle, talk: { ...talk, share: 0.3 } }
  expect(whyOf(r).text).toBe('')
})
