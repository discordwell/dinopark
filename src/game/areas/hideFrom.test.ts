/**
 * 2027-01-02: with a wall in the hand the squares against every hunter were marked alike, also for a pair that stands so near to one that nothing hides it. $6.5M went into them, four squares short of the one pair they could have freed;
 * and a wall parted the last two, who were gone from the nursery's window without a word.
 */
import { beforeAll, expect, it } from 'vitest'
import { areaAct, landIsle, type AreaAct } from '../../core/areas/acts.ts'
import { HIDES, alwaysSeen, freedBy, rowLaid, watchedNow, type Freed } from '../../core/areas/hideFrom.ts'
import { readIsle, type AreaReading } from '../../core/areas/reading.ts'
import type { Isle } from '../../core/areas/state.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { cellOf } from '../../core/frontback/park.ts'
import { spotAt } from '../../core/frontback/pieces.ts'
import { hallCard } from './broodUi.ts'
import { pairSays } from './broodWords.ts'

const at = (species: SpeciesId, x: number, y: number): AreaAct => ({ do: 'site', area: 'landing', action: { type: 'pen', species, corner: cellOf(x, y), turn: 'north', fence: 'wire' } })
const does = (isle: Isle, a: AreaAct): Isle | null => { const out = areaAct({ ...isle, cashM: 9000 }, a); return out.ok ? out.isle : null }
const read = (isle: Isle): AreaReading => readIsle(isle).areas.find((a) => a.area.id === 'landing')!

/** Two stegosaurus that a hedge can hide, and two gallimimus with a hunter at their fence. */
let isle: Isle, far: Freed, near: Freed
beforeAll(() => {
  const bare = landIsle(3, { cashM: 900, crates: [] }), open: Isle = { ...bare, areas: bare.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) }
  const two = [at('stegosaurus', 3, 12), at('stegosaurus', 10, 12), at('velociraptor', 17, 12)].reduce<Isle>((i, a) => does(i, a)!, open), nursery = Array.from({ length: 600 }, (_, corner): AreaAct => ({ do: 'nursery', area: 'landing', corner, turn: 'north' })).find((a) => does(two, a))!
  const house = does(two, nursery)!
  for (let y = 1; y < 8; y++) for (let x = 8; x < 20; x++) {
    const all = [at('gallimimus', x, y), at('gallimimus', x + 4, y), at('dilophosaurus', x + 9, y)].reduce<Isle | null>((i, a) => i && does(i, a), house)
    if (!all) continue
    const f = freedBy(read(all), 'hedge'), a = f.find((z) => !z.sees), b = f.find((z) => z.sees && alwaysSeen(read(all), z.of))
    if (f.length === 2 && a && b) { isle = all; far = a; near = b; return }
  }
  throw new Error('no ground for the two pairs')
}, 60_000)

it('marks the squares of a pair that they free, and none for one that nothing frees', () => {
  expect(far.row.length).toBeGreaterThan(3)
  expect([near.row, near.sees!.of !== null && near.of.includes(near.sees!.of)]).toEqual([[], true])
  const freed = does(isle, { do: 'site', area: 'landing', action: rowLaid(far.row, 'hedge') })!
  expect(watchedNow(read(freed)).filter((w) => far.of.includes(w.of))).toEqual([])
  expect(read(freed).brood!.pairs.find((p) => far.of.includes(p.pens[0]))!.why).not.toBe('hunter')
  // And one short of it does nothing for them.
  const short = does(isle, { do: 'site', area: 'landing', action: rowLaid(far.row.slice(1), 'hedge') })!
  expect(read(short).brood!.pairs.find((p) => far.of.includes(p.pens[0]))!.why).toBe('hunter')
})
it('names the pair that nothing frees as that, in its row, with what would', () => {
  const a = read(isle), name = (id: number | null): string => a.area.site.pens.find((p) => p.id === id)!.name, says = (f: Freed): string => pairSays(a, a.brood!.pairs.find((p) => p.pens.join() === f.of.join())!).text
  expect(says(near)).toBe(`${name(near.sees!.hunter)} always sees ${name(near.sees!.of)}: too near, move one`)
  expect(says(far)).toMatch(/^Not breeding: .* can see /)
  for (const kind of HIDES) expect(freedBy(a, kind).find((f) => f.of.join() === near.of.join())!.sees).not.toBeNull()
})
it('loses no pair without a word: two whom a wall has parted stand in the nursery’s window still', () => {
  const a = read(isle), names = far.of.map((id) => a.area.site.pens.find((p) => p.id === id)!.name), use = { near: () => '', spare: () => [], calls: () => false, looks: () => null, month: () => 'May', pages: () => false, rests: () => null }, list = (r: AreaReading): string => hallCard(r, use, '', '', '').replace(/<[^>]*>/g, ' ')
  // A wall down the middle between the two, piece by piece wherever one may stand.
  const parted = [8, 9].flatMap((x) => Array.from({ length: 20 * 4 }, (_, k) => spotAt(x * 4 + 1, k))).reduce<Isle>((i, spot) => does(i, { do: 'site', area: 'landing', action: rowLaid([spot], 'wall') }) ?? i, isle)
  expect(list(a)).toContain(names.join(', '))
  expect(read(parted).brood!.pairs.some((p) => far.of.includes(p.pens[0]))).toBe(false)
  expect(list(read(parted))).toMatch(new RegExp(`${names.join(', ')}\\s+Not in view of each other`))
})
