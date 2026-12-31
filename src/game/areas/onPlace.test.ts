/** 2026-12-29: after "Best place" the yard "stayed fixed at 'Build here $6.0M' and the hint did not change at three other places. I had to leave with Escape". */
import { expect, it } from 'vitest'
import { letGo, type Waits } from './onPlace.ts'

const BUTTON = { x: 90, y: 559 }, PLACE = { x: 700, y: 400 }, asked = (): Waits => ({ from: BUTTON, met: false, at: null, since: 0 })
/** Squares off the place, at 20 pixels a square. */
const off = (p: { readonly x: number; readonly y: number }): number => Math.max(0, Math.round(Math.hypot(p.x - PLACE.x, p.y - PLACE.y) / 20) - 2)

it('goes with the pointer again at the first ground he points at that is not on the way to the place', () => {
  for (const p of [{ x: 420, y: 225 }, { x: 470, y: 215 }, { x: 720, y: 175 }, { x: 400, y: 740 }, { x: 1100, y: 400 }]) expect(letGo(asked(), p, off(p), PLACE, false, 0.1), JSON.stringify(p)).toBe(true)
})
it('stays there while he goes from the button to the sign on it, however slow, and lets go where he rests on the way', () => {
  const w = asked()
  for (let i = 1; i <= 40; i++) { const p = { x: BUTTON.x + ((PLACE.x - BUTTON.x) * i) / 40, y: BUTTON.y + ((PLACE.y - BUTTON.y) * i) / 40 + 12 * Math.sin(i / 4) }; expect(letGo(w, p, off(p), PLACE, false, i * 0.3)).toBe(false) }
  expect(w.met).toBe(true)
  const rests = asked(), half = { x: 395, y: 480 }
  expect([0, 0.5, 1].map((t) => letGo(rests, half, off(half), PLACE, false, t))).toEqual([false, false, true])
})
it('lets go over the ground of another zone, where no square of its own is under the pointer (2026-12-30: it hung in the old one, and a click elsewhere did nothing)', () => {
  const w = asked(), over = { x: 1100, y: 300 }
  expect(letGo(w, PLACE, 0, PLACE, false, 1)).toBe(false)
  expect(letGo(w, over, Infinity, PLACE, false, 2)).toBe(true)
  expect(letGo(asked(), over, Infinity, PLACE, false, 2)).toBe(true)
})
it('stays there while he points at the panel or the map is moving, and lets go as he goes on from it', () => {
  const w = asked(), away = { x: 420, y: 225 }
  expect(letGo(w, null, null, PLACE, false, 9)).toBe(false)
  expect(letGo(w, away, off(away), PLACE, true, 9)).toBe(false)
  expect(letGo(w, PLACE, 0, PLACE, false, 10)).toBe(false)
  expect(letGo(w, { x: 740, y: 400 }, 1, PLACE, false, 20)).toBe(false)
  expect(letGo(w, { x: 790, y: 400 }, 3, PLACE, false, 20)).toBe(true)
})
