/**
 * What the ranges say of a morning. day-7, 2026-12-27 (D396), with 35 on its range, eleven more a day and grass for 96: "I ask myself what I do when it is full." "The naming may become a round I do each morning."
 * And D395: the button "Hunting" stood under the names of Basil's children.
 */
import { expect, it } from 'vitest'
import { landIsle } from '../../core/areas/acts.ts'
import { night } from '../../core/areas/day.ts'
import { fillsIn, rangeLand } from '../../core/areas/range.ts'
import { groundOf } from '../../core/areas/site.ts'
import { areaOf, type Happened, type Isle, type Range } from '../../core/areas/state.ts'
import { whereOf } from '../../core/areas/where.ts'
import { cellOf } from '../../core/frontback/park.ts'
import { done, flat } from '../../core/testing/nursery.ts'
import { WHERE_SAYS } from './areasWords.ts'
import { askedAlready, wordOfRanges } from './fromRanges.ts'

const range = (i: Isle): Range => areaOf(i, 'landing')!.ranges[0]!
const land = (i: Isle) => rangeLand(areaOf(i, 'landing')!, groundOf(areaOf(i, 'landing')!, range(i).id)!.cells)
const crateOf = (i: Isle, name: string): number => i.crates.find((c) => c.name === name)!.key
/** Robin and Basil loose on a wide range of the landing, each with his keeper, and a lot of their kind. */
const herdOn = (seed: number): Isle => {
  const isle = flat({ ...landIsle(seed, { cashM: 0, crates: [{ species: 'gallimimus', name: 'Robin', carer: 1 }, { species: 'gallimimus', name: 'Basil', carer: 3 }] }), cashM: 900, day: 5 })
  let i = done(isle, { do: 'range', area: 'landing', range: null, from: cellOf(8, 4), to: cellOf(18, 14) })
  for (const n of ['Robin', 'Basil']) i = done(i, { do: 'found', area: 'landing', range: range(i).id, crate: crateOf(i, n) })
  return done(i, { do: 'lot', area: 'landing', range: range(i).id, kind: 'gallimimus' })
}
const herd = herdOn(4)
const next = (i: Isle): { readonly isle: Isle; readonly fresh: readonly Happened[] } => { const out = night(i); return { isle: { ...out.isle, day: i.day + 1 }, fresh: out.happened } }

it('says some days before a herd is full what comes then, by the keeper of the first with a name, once; and so it comes', () => {
  const heads = fillsIn(range(herd), land(herd))!.heads, said = new Set<string>()
  let i = herd, told: { readonly n: number; readonly as: string | undefined; readonly text: string } | null = null, days = 0
  for (let d = 0; d < 40; d++) {
    i = next(i).isle
    const w = wordOfRanges(i, (key) => said.has(key))
    if (w) said.add(w.key)
    if (w?.key.startsWith('full:')) { expect(told).toBeNull(); told = { n: range(i).prey!.n, as: w.as, text: w.text } }
    if (told && range(i).prey!.n < heads * 0.9) days++
  }
  expect(told).toMatchObject({ as: 'Reyes', text: `I have told them that there is grass for ${heads}, and then no more young. They took it better than I did.` })
  expect(days).toBeGreaterThanOrEqual(3)
  expect(told!.n).toBeLessThan(heads * 0.75)
  // Never more than its ground feeds, nobody hungry on the way there, and then nobody is born.
  const m = night(i)
  expect(range(i).prey!.n).toBeLessThanOrEqual(heads)
  expect(range(i).prey!.n).toBeGreaterThan(heads * 0.9)
  expect(m.happened).toEqual([])
  expect(range(m.isle).prey).toEqual(range(i).prey)
})

it('has nothing to say of a herd that is hunted', () => {
  const hunted = done(herd, { do: 'lot', area: 'landing', range: range(herd).id, kind: 'velociraptor' })
  expect(fillsIn(range(hunted), land(hunted))).toBeNull()
})

it('asks for one name a morning and for each pair once, and on a morning when somebody else has asked for him not at all', () => {
  let i = herd, asked = 0, born = 0
  for (const seed of [4, 5, 6, 7, 8]) {
    const said = new Set<string>()
    i = herdOn(seed)
    for (let d = 0; d < 10; d++) {
      const n = next(i)
      i = n.isle
      born += n.fresh.filter((h) => h.kind === 'born' && h.calf).length
      expect(askedAlready(i, n.fresh)).toBe(false)
      // One word of whatever the night has brought.
      const w = wordOfRanges(i, (key) => said.has(key))
      if (!w) continue
      expect(said.has(w.key)).toBe(false)
      said.add(w.key)
      if (w.key.startsWith('calf:')) asked++
    }
  }
  expect(asked).toBeGreaterThan(0)
  // The same pair's next one waits on the card without a word.
  expect(born).toBeGreaterThan(asked)
  const party = { kind: 'sees', nth: 0, on: i.day, by: i.day + 3, paysM: 12, costM: 3, how: 'rail', who: [1] } as const
  for (const busy of [[{ kind: 'order', key: 2 }], [{ kind: 'party', party, how: 'comes' }]] as readonly (readonly Happened[])[]) expect(askedAlready(i, busy)).toBe(true)
  expect(askedAlready({ ...i, letter: { ...i.letter, from: i.day } }, [])).toBe(true)
})

it('leads whoever asks for hunting to the shelf where ranges are fenced and stocked, and not to the card with the names', () => {
  let i = flat({ ...landIsle(4, { cashM: 0, crates: [] }), cashM: 9000 })
  i = done(done(i, { do: 'buy', area: 'safari' }), { do: 'range', area: 'safari', range: null, from: cellOf(4, 1), to: cellOf(22, 12) })
  const r = areaOf(i, 'safari')!.ranges[0]!
  i = done(done(i, { do: 'lot', area: 'safari', range: r.id, kind: 'gallimimus' }), { do: 'lot', area: 'safari', range: r.id, kind: 'velociraptor' })
  const at = whereOf(i, 'safari', 'hunters')!
  expect(at).toEqual({ on: 'shelf', shelf: 'range', tile: 'hunting' })
  expect(WHERE_SAYS(at, areaOf(i, 'safari')!)).toBe('Range: open it for hunting')
})
