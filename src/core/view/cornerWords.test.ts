/** day-7, 2026-12-27 (D398): "'There are icicles on the roof!' of the town, word for word on the island: smiled at an old friend; half a twin." */
import { expect, it } from 'vitest'
import type { CornerCell, Corners } from '../frontback/corners.ts'
import type { FbPen, PenLook } from '../frontback/park.ts'
import { AGAIN, cornerFirst, cornerSays } from './cornerWords.ts'

/** So many corners in a row, each on the ground given, two squares of walk each. */
const corners = (...grounds: readonly number[]): Corners => new Map(grounds.flatMap((ground, i): (readonly [number, CornerCell])[] => {
  const look = { fence: 1, ground, plants: 1, sign: 0, walk: { day: 0, lamps: 3 } } as unknown as PenLook, pen = { id: i + 1, name: `N${i + 1}`, species: 'stegosaurus', look } as unknown as FbPen
  return [0, 1].map((k) => [10 * i + k, { pen, steps: k }] as const)
}))
const heard = (c: Corners, isle: boolean, days: number): readonly { readonly day: number; readonly text: string }[] =>
  Array.from({ length: days }, (_, day) => [...new Set([...c.keys()].map((cell) => cornerSays(c, cell, { day, isle })))].filter((t) => t !== null).map((text) => ({ day, text }))).flat()

it('what is said of a corner is not said again within ten days, of it or of another like it', () => {
  for (const isle of [false, true]) for (const c of [corners(5), corners(5, 5, 5), corners(0, 1, 2, 3, 4, 5, 5, 0)]) {
    const all = heard(c, isle, 60), last = new Map<string, number>()
    expect(all.length).toBeGreaterThan(10)
    for (const { day, text } of all) { expect(day - (last.get(text) ?? -Infinity), text).toBeGreaterThanOrEqual(AGAIN); last.set(text, day) }
  }
})

it('aloud it is first one thing and then another, and then nothing for ten days', () => {
  const said = new Map<string, number>(), c = corners(5, 5, 5), at = (cell: number, day: number): string | null => { const t = cornerFirst(c, cell, true, (x) => day - (said.get(x) ?? -Infinity) < AGAIN); if (t) said.set(t, day); return t }
  expect([at(0, 3), at(10, 3), at(20, 4), at(20, 13)]).toEqual(['Look, winter! They have kept a piece of it.', 'I touched it. It is cold. I touched it again.', null, 'Look, winter! They have kept a piece of it.'])
})

it('the island has other words for every ground than the zoo', () => {
  const c = corners(0, 1, 2, 3, 4, 5), words = (isle: boolean): Set<string> => new Set([...heard(c, isle, 200).map((h) => h.text), ...[...c.keys()].flatMap((cell) => { const out: string[] = []; for (let t = cornerFirst(c, cell, isle, () => false); t !== null; t = cornerFirst(c, cell, isle, (x) => out.includes(x))) out.push(t); return out })])
  const zoo = words(false), isle = words(true)
  expect(zoo).toContain('There are icicles on the roof!')
  expect(zoo.size).toBeGreaterThanOrEqual(24)
  expect(isle.size).toBeGreaterThanOrEqual(24)
  for (const t of isle) expect(zoo).not.toContain(t)
})
