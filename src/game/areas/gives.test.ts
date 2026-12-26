/** day-4, 2026-12-26 (D147): one click on "Sell", on the open range's sign, sold all 28 raptors. No question, no price; 62 guests a day became 6. */
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { areaAct, type AreaAct } from '../../core/areas/acts.ts'
import { readIsle } from '../../core/areas/reading.ts'
import type { Isle, Range } from '../../core/areas/state.ts'
import { landIsle } from '../../core/areas/acts.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { HUNTER } from '../../core/data/island.ts'
import { givesAsks, givesAway, isMuchGiven } from './gives.ts'

/** An island with 28 raptors loose on a range of the open country. */
function open(): { isle: Isle; range: number } {
  let isle: Isle = { ...landIsle(3, landingZoo(3)), cashM: 900 }
  const does = (a: AreaAct): void => { const out = areaAct(isle, a); if (!out.ok) throw new Error(`${a.do}: ${out.refusal.code}`); isle = out.isle }
  if (!isle.areas.some((a) => a.id === 'safari')) does({ do: 'buy', area: 'safari' })
  const area = isle.areas.find((a) => a.id === 'safari')!
  if (!area.ranges.length) for (let y = 2; y < 16 && !isle.areas.find((a) => a.id === 'safari')!.ranges.length; y++) { const out = areaAct(isle, { do: 'range', area: 'safari', range: null, from: y * 30 + 4, to: (y + 5) * 30 + 12 }); if (out.ok) isle = out.isle }
  const range = isle.areas.find((a) => a.id === 'safari')!.ranges[0]!
  isle = { ...isle, areas: isle.areas.map((a) => (a.id === 'safari' ? { ...a, ranges: a.ranges.map((r): Range => (r === range ? { ...r, pack: { kind: 'velociraptor', n: 28 } } : r)) } : a)) }
  return { isle, range: range.id }
}
const pack = (isle: Isle): number => isle.areas.find((a) => a.id === 'safari')!.ranges[0]!.pack?.n ?? 0

it('sells as many of a herd as he says, for half their price, and gives those back for the same', () => {
  const { isle, range } = open(), out = areaAct(isle, { do: 'clear', area: 'safari', range, what: 'pack', n: 18 })
  if (!out.ok) throw new Error('not sold')
  expect(pack(out.isle)).toBe(10)
  expect(out.isle.cashM - isle.cashM).toBeCloseTo((18 * HUNTER.velociraptor.eggM) / 2, 6)
  const back = areaAct(out.isle, { do: 'herdBack', area: 'safari', range, kind: 'velociraptor', n: 18 })
  if (!back.ok) throw new Error('not had back')
  expect(pack(back.isle)).toBe(28)
  expect(back.isle.cashM).toBeCloseTo(isle.cashM, 6)
  expect(readIsle(back.isle).wanted).toBeCloseTo(readIsle(isle).wanted, 6)
})
it('takes for much whatever sends off more than one animal, or more than a tenth of the purse', () => {
  const { isle, range } = open(), asks = (a: AreaAct): boolean => isMuchGiven(givesAway(isle, a), isle.cashM)
  const all: AreaAct = { do: 'clear', area: 'safari', range, what: 'pack' }
  expect(asks(all)).toBe(true)
  expect(givesAsks(isle, all, givesAway(isle, all)!)).toMatch(/^Sell 28 raptors for \$[\d.]+M\? Click once more\.$/)
  expect(asks({ do: 'openUp', area: 'safari', range })).toBe(true)
  expect(asks({ ...all, n: 1 })).toBe(false)
  expect(asks({ do: 'planes' })).toBe(false)
})
it('asks in the one place every act of the page goes through, but for the buttons that ask by themselves', () => {
  const src = readFileSync(new URL('./areasGame.ts', import.meta.url), 'utf8')
  expect(src).toMatch(/isMuchGiven\(gives, r\.isle\.cashM\) && !no\.ask\(/)
  expect(src.match(/enterNow\(\{ tick: r\.tick, kind: 'act', act: a \}\)/g)).toHaveLength(1)
})
