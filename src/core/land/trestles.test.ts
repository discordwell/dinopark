/** 415 (playtest far-9, held three times before a stair in plain sight, and bitten there): no leg of a footbridge stands before the mouth of a way up. */
import { expect, it } from 'vitest'
import type { LandWay } from '../../contract/land.ts'
import { LAND } from '../data/land.ts'
import { trestlesOf } from './ground.ts'

const deck = { a: { x: 0, z: 0 }, b: { x: 16, z: 0 }, half: 1.3 }
/** Both legs of a trestle, a share `t` along it. */
const legs = (t: number): readonly { readonly x: number; readonly z: number }[] => [-1, 1].map((s) => ({ x: 16 * t, z: s * (deck.half + 0.18) }))
/** A way up beside the bridge, going up along -X from a foot at `x`, `z`. */
const up = (x: number, z: number): LandWay => ({ id: 'steps:test', kind: 'steps', half: 1.15, at: [[x + 1, z, -2.2], [x, z, -2.2], [x - 5.2, z, 0], [x - 6.2, z, 0]] }) as unknown as LandWay

it('stands where it always did where no way up is by it', () => {
  expect(trestlesOf(deck, [])).toEqual([1 / 3, 2 / 3])
  expect(trestlesOf(deck, [up(40, 40)])).toEqual([1 / 3, 2 / 3])
})
it('keeps clear of a stair\'s mouth, and does not leave the bridge without any', () => {
  // As it was on far-9's island: a leg a metre before the lowest step, at the edge of its width.
  const x = 16 / 3 - 1, z = 0.4, stair = up(x, z), M = LAND.up.mouth, there = trestlesOf(deck, [stair])
  expect(there.length).toBeGreaterThan(0)
  const inMouth = (p: { readonly x: number; readonly z: number }): boolean => { const along = x - p.x; return along >= -M.before && along <= M.in && Math.abs(p.z - z) <= 1.15 + M.beside }
  expect(legs(1 / 3).some(inMouth), 'the place it had').toBe(true)
  for (const t of there) expect(legs(t).some(inMouth), `${(16 * t).toFixed(1)} m along`).toBe(false)
})
