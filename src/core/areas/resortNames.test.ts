/** day-7, 2026-12-27 (D363): "Cannot give it a name, pity. That a house is placed by what one sees from its windows, that is MY kind of game." */
import { beforeAll, expect, it } from 'vitest'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { fitCorners } from './fits.ts'
import { standsOf } from './night.ts'
import { playIsle } from './play.ts'
import { RESORT_NAMES, RESORT_NAME_MAX, freeResortName } from './resortNames.ts'
import { startIsle } from './run.ts'
import { areaOf, type Isle, type Resort } from './state.ts'
import { lastStep, takenBack, type Done } from './undo.ts'
import { landingZoo } from './zoo.ts'

let isle: Isle
beforeAll(() => { const { party: _, ...rest } = playIsle(3, landingZoo(3), 'sensible', 2).isle; isle = { ...rest, cashM: 2000 } }, 60_000)

const done = (i: Isle, a: AreaAct): Isle => { const out = areaAct(i, a); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return out.isle }
const houses = (i: Isle): readonly Resort[] => areaOf(i, 'landing')!.resorts
/** One more resort on the landing, wherever there is ground for it. */
function built(i: Isle): Isle {
  for (const turn of ['south', 'east', 'north', 'west'] as const) for (const corner of fitCorners(areaOf(i, 'landing')!, { resort: true }, turn)) { const out = areaAct(i, { do: 'resort', area: 'landing', corner, turn }); if (out.ok) return out.isle }
  throw new Error('no ground for a resort')
}

it('a resort comes with a name of its own that no other goes by, and the hotel is the hotel', () => {
  const two = built(built(isle)), names = houses(two).filter((r) => !r.given).map((r) => r.name)
  expect(names.length).toBeGreaterThanOrEqual(2)
  expect(new Set(names).size).toBe(names.length)
  for (const n of names) expect(RESORT_NAMES).toContain(n)
  expect(houses(two).find((r) => r.given)!.name).toBeUndefined()
  for (const n of RESORT_NAMES) expect(n.length, n).toBeLessThanOrEqual(RESORT_NAME_MAX)
  // More houses than names: a second of one, and never the same twice.
  const all = { seed: 3, areas: [{ ...two.areas[0]!, resorts: RESORT_NAMES.map((name, id): Resort => ({ id, corner: 0, side: 3, turn: 'south', given: false, name })) }] }
  expect(freeResortName(all)).toMatch(/ 2$/)
})

it('goes by the name he gives it, wherever it is moved, for nothing; Z gives the old one back', () => {
  const one = built(isle), { id, name: was } = houses(one).at(-1)!, act: AreaAct = { do: 'nameHouse', area: 'landing', resort: id, name: '  Wood   House ' }
  const named = done(one, act), name = (i: Isle): string | undefined => houses(i).find((r) => r.id === id)?.name
  expect(named.cashM).toBe(one.cashM)
  expect(name(named)).toBe('Wood House')
  const turn = (['north', 'east', 'south', 'west'] as const).find((t) => fitCorners(areaOf(named, 'landing')!, { resort: true }, t, id).some((corner) => areaAct(named, { do: 'resort', area: 'landing', corner, turn: t, moving: id }).ok))!
  const corner = fitCorners(areaOf(named, 'landing')!, { resort: true }, turn, id).find((c) => areaAct(named, { do: 'resort', area: 'landing', corner: c, turn, moving: id }).ok)!
  expect(name(done(named, { do: 'resort', area: 'landing', corner, turn, moving: id }))).toBe('Wood House')
  expect(standsOf(areaOf(named, 'landing')!).find((s) => s.key === `resort${id}`)?.name).toBe('Wood House')
  // No name is none: it keeps the one it has.
  expect(areaAct(named, { do: 'nameHouse', area: 'landing', resort: id, name: '   ' })).toMatchObject({ ok: false, refusal: { code: 'name' } })
  expect(areaAct(named, { ...act, name: 'Wood House' })).toMatchObject({ ok: false, refusal: { code: 'same' } })
  const clicks: Done[] = [{ act, before: one }]
  expect(lastStep(clicks)).toBe(0)
  expect(name(takenBack(clicks, 0, 5)!.isle)).toBe(was)
})

it('the hotel may have a name as well, and is the hotel again without one', () => {
  const hotel = houses(isle).find((r) => r.given)!, sign = (i: Isle): string | undefined => standsOf(areaOf(i, 'landing')!).find((s) => s.what === 'hotel')!.name
  expect(sign(isle)).toBeUndefined()
  const named = done(isle, { do: 'nameHouse', area: 'landing', resort: hotel.id, name: 'Bramble Arms' })
  expect(sign(named)).toBe('Bramble Arms')
  expect(sign(done(named, { do: 'nameHouse', area: 'landing', resort: hotel.id, name: '' }))).toBeUndefined()
})

it('is kept, and the resorts of an island from before they had names get one each', () => {
  const two = built(built(isle)), id = houses(two).at(-1)!.id, named = done(two, { do: 'nameHouse', area: 'landing', resort: id, name: 'Lake House' })
  const again = openIsle(encodeIsle({ run: startIsle(named) }, 0))!.run.isle
  expect(houses(again).map((r) => r.name)).toEqual(houses(named).map((r) => r.name))
  const before: Isle = { ...two, areas: two.areas.map((a) => ({ ...a, resorts: a.resorts.map(({ name: _, ...r }) => r) })) }
  const names = houses(openIsle(encodeIsle({ run: startIsle(before) }, 0))!.run.isle).filter((r) => !r.given).map((r) => r.name)
  expect(names.every((n) => n !== undefined && RESORT_NAMES.includes(n))).toBe(true)
  expect(new Set(names).size).toBe(names.length)
}, 30_000)
