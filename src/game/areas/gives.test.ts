/** day-4, 2026-12-26 (D147): one click on "Sell", on the open range's sign, sold all 28 raptors. No question, no price; 62 guests a day became 6. */
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { areaAct, type AreaAct } from '../../core/areas/acts.ts'
import { readIsle } from '../../core/areas/reading.ts'
import type { Isle, Range } from '../../core/areas/state.ts'
import { HUNTER } from '../../core/data/island.ts'
import { asPlanned } from '../../core/testing/zonesThere.ts'
import { givesAsks, givesAway, isMuchGiven } from './gives.ts'
import { headsOf } from './isleView.ts'

/** A safari with 28 raptors loose on a range of it. */
const { isle: LAND, id: SAFARI } = asPlanned('safari', 900, true)
function open(): { isle: Isle; range: number } {
  let isle = LAND
  const out = areaAct(isle, { do: 'range', area: SAFARI, range: null, from: 7 * 30 + 4, to: 12 * 30 + 12 })
  if (!out.ok) throw new Error(`no range: ${out.refusal.code}`)
  isle = out.isle
  const range = isle.areas.find((a) => a.id === SAFARI)!.ranges[0]!
  isle = { ...isle, areas: isle.areas.map((a) => (a.id === SAFARI ? { ...a, ranges: a.ranges.map((r): Range => (r === range ? { ...r, pack: { kind: 'velociraptor', n: 28 } } : r)) } : a)) }
  return { isle, range: range.id }
}
const pack = (isle: Isle): number => isle.areas.find((a) => a.id === SAFARI)!.ranges[0]!.pack?.n ?? 0

it('sells as many of a herd as he says, for half their price, and gives those back for the same', () => {
  const { isle, range } = open(), out = areaAct(isle, { do: 'clear', area: SAFARI, range, what: 'pack', n: 18 })
  if (!out.ok) throw new Error('not sold')
  expect(pack(out.isle)).toBe(10)
  expect(out.isle.cashM - isle.cashM).toBeCloseTo((18 * HUNTER.velociraptor.eggM) / 2, 6)
  const back = areaAct(out.isle, { do: 'herdBack', area: SAFARI, range, kind: 'velociraptor', n: 18 })
  if (!back.ok) throw new Error('not had back')
  expect(pack(back.isle)).toBe(28)
  expect(back.isle.cashM).toBeCloseTo(isle.cashM, 6)
  expect(readIsle(back.isle).wanted).toBeCloseTo(readIsle(isle).wanted, 6)
})
it('takes for much whatever sends off more than one animal, or more than a tenth of the purse', () => {
  const { isle, range } = open(), asks = (a: AreaAct): boolean => isMuchGiven(givesAway(isle, a), isle.cashM)
  const all: AreaAct = { do: 'clear', area: SAFARI, range, what: 'pack' }
  expect(asks(all)).toBe(true)
  expect(givesAsks(isle, all, givesAway(isle, all)!)).toMatch(/^Sell 28 raptors for \$[\d.]+M\? Click again\.$/)
  expect(asks({ do: 'openUp', area: SAFARI, range })).toBe(true)
  expect(asks({ ...all, n: 1 })).toBe(false)
  expect(asks({ do: 'planes' })).toBe(false)
})
// day-7, 2026-12-27: "Take it down" asked "Sell 3 gallimimus for $1.5M?" of Robin, Basil and Tumble (R425).
it('gives nobody with a name away with a herd, and asks of the others alone', () => {
  const { isle: bare, range } = open(), out = areaAct({ ...bare, crates: [{ key: 70, species: 'velociraptor', name: 'Hazel', genes: {}, who: 70 }, { key: 71, species: 'gallimimus', name: 'Robin', genes: {}, who: 71 }] }, { do: 'found', area: SAFARI, range, crate: 71 })
  const only = out.ok ? { ...out.isle, areas: out.isle.areas.map((a) => (a.id === SAFARI ? { ...a, ranges: a.ranges.map((r): Range => ({ ...r, pack: null })) } : a)) } : bare
  expect(givesAway(only, { do: 'openUp', area: SAFARI, range })).toBeNull()
  const herd = areaAct(only, { do: 'lot', area: SAFARI, range, kind: 'gallimimus' })
  if (!herd.ok) throw new Error('no herd')
  const asks = givesAway(herd.isle, { do: 'openUp', area: SAFARI, range })!
  expect(asks.animals).toBe(herd.isle.areas.find((a) => a.id === SAFARI)!.ranges[0]!.prey!.n - 1)
  const hazel = areaAct(herd.isle, { do: 'found', area: SAFARI, range, crate: 70 })
  expect(hazel.ok && givesAway(hazel.isle, { do: 'openUp', area: SAFARI, range })!.animals).toBe(asks.animals)
  // On the island's map each of them is a head of its own beside so many of the herd.
  expect(hazel.ok && headsOf(hazel.isle.areas.find((a) => a.id === SAFARI)!).filter((h) => ['Robin', 'Hazel'].includes(h.name)).map((h) => h.n)).toEqual([1, 1])
})
it('asks in the one place every act of the page goes through, but for the buttons that ask by themselves', () => {
  const src = readFileSync(new URL('./areasGame.ts', import.meta.url), 'utf8')
  expect(src).toMatch(/isMuchGiven\(gives, r\.isle\.cashM\) && !no\.ask\(/)
  expect(src.match(/enterNow\(\{ tick: r\.tick, kind: 'act', act: a \}\)/g)).toHaveLength(1)
})
