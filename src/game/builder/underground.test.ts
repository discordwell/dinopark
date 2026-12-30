/** "Show tunnels" as a view (R465): there and gone in a quarter of a second, and nothing at all while it is off. */
import { expect, it } from 'vitest'
import type { Below } from '../../gfx/below.ts'
import { createUnderground } from './underground.ts'

it('comes and goes in a quarter of a second, and asks for nothing and lays nothing while it is off', () => {
  let laid: Below | null = null, asked = 0
  const view = createUnderground({ setBelow: (b) => { laid = b } }), strong = (): number => laid?.strength ?? 0
  const frame = (on: boolean, seconds: number): number => { view.frame(on, seconds, () => { asked++; return { tunnels: [], who: [], full: [] } }); return strong() }
  for (let i = 0; i < 5; i++) expect(frame(false, 1 / 60)).toBe(0)
  expect([asked, laid]).toEqual([0, null])
  let was = 0
  for (let t = 0; t < 0.24; t += 0.02) { const now = frame(true, 0.02); expect(now).toBeGreaterThan(was); expect(now - was).toBeLessThan(0.2); was = now }
  expect(frame(true, 0.02)).toBe(1)
  expect(frame(false, 0.1)).toBeLessThan(1)
  expect(frame(false, 0.2)).toBe(0)
  expect(laid).toBeNull()
  // On his feet, by night: at once.
  frame(true, 1)
  view.off()
  expect(laid).toBeNull()
})
