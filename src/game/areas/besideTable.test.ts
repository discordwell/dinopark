/** What a row of the money's table leads to stands beside the table and not under it, on a small page and with large words as well (the coordinator, 2026-12-29). */
import { expect, it } from 'vitest'
import { viewBeside, type Room } from './besideTable.ts'

const M = 24, NEAR = 118
/** The list and a card with words so large, as moneyTable.ts and bar/style.ts have them. */
const page = (w: number, h: number, words: number): Room => ({ w, h, list: 336 * words, card: 342 * words })
const pages = [page(1280, 800, 1), page(1100, 700, 1), page(1100, 700, 1.5), page(1920, 1080, 1.5), page(1280, 800, 1.5)]

it('shows the thing between the list and its card, or puts the list away', () => {
  const kept: boolean[] = [], zone = 12
  for (const room of pages) for (const side of [2, 3, 4, 5, zone]) {
    const of = { x0: 5 * M, z0: 7 * M, x1: (5 + side) * M, z1: (7 + side) * M }, v = viewBeside(of, room, NEAR), across = (x: number, z: number): number => room.w / 2 + ((x - v.x - (z - v.z)) * Math.SQRT1_2 * room.h) / (2 * v.half)
    kept.push(v.list)
    expect(v.half).toBeGreaterThanOrEqual(NEAR)
    // As large as a zone it has no room beside anything.
    if (side === zone && !v.list) continue
    // Its western corner is its left end on the page, its eastern one the right.
    expect(across(of.x0, of.z1), `${side} on ${room.w}`).toBeGreaterThanOrEqual(v.list ? room.list : 0)
    expect(across(of.x1, of.z0), `${side} on ${room.w}`).toBeLessThanOrEqual(room.w - room.card)
  }
  expect(kept.slice(0, 4)).toEqual([true, true, true, true])
  // At 1100 by 700 with large words list and card take all there is.
  expect(kept.slice(10, 15)).toEqual([false, false, false, false, false])
})
