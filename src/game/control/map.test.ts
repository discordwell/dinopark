/** Ground, water, empty pen and road were one black, water 1.07 to 1 and a pen 1.05 to 1 against the ground; the roads decide every order and were the hardest thing to see (2026-12-31). */
import { expect, it } from 'vitest'
import { LOOK } from './look.ts'
import { INK } from './map.ts'

const light = (hex: string): number => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }) as [number, number, number]; return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const against = (a: string, b: string): number => { const [p, q] = [light(a), light(b)].sort((m, n) => n - m) as [number, number]; return (p + 0.05) / (q + 0.05) }

it('has roads that stand out of the ground most, then the water, then the pens, and all of it far under the figures', () => {
  const [road, lane, water, pen, wall] = [INK.path, INK.lane, INK.river, INK.floor, INK.wall].map((c) => against(c, LOOK.ground)) as [number, number, number, number, number]
  expect(road).toBeGreaterThan(2.3)
  expect(road).toBeGreaterThan(lane)
  expect(lane).toBeGreaterThan(water)
  expect(water).toBeGreaterThan(pen)
  expect(pen).toBeGreaterThan(1.2)
  expect(wall).toBeGreaterThan(1.5)
  // An animal, a truck and a person are read on a road as well.
  for (const c of [LOOK.out, LOOK.crew, LOOK.people]) expect(against(c, INK.path)).toBeGreaterThan(2)
})
