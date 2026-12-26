/** day-5, 2026-12-26, step 780: "moving the view when near: could not find how to slide sideways, went out and in again with the wheel". */
import { expect, it } from 'vitest'
import { createSlides, type SlideNow } from './slides.ts'

const page = () => { let known = false; const s = createSlides({ known: () => known, learnt: () => { known = true } }); return { s, known: () => known } }
const look = (half: number, x: number, more: Partial<SlideNow> = {}): SlideNow => ({ seconds: 0.5, half, at: { x, z: 100 }, slid: 0, star: false, ...more })

it('is said to one who went out with the wheel and in again somewhere else, once', () => {
  const { s } = page()
  for (const [half, x] of [[40, 100], [40, 100], [80, 120], [120, 140]] as const) expect(s.frame(look(half, x))).toBe(false)
  expect(s.frame(look(80, 180))).toBe(false)
  expect(s.frame(look(40, 180))).toBe(true)
  for (const [half, x] of [[120, 140], [40, 100]] as const) expect(s.frame(look(half, x))).toBe(false)
})

it('is not said to one who looks at the whole and goes back to where he was, nor to one who stays out and goes in later', () => {
  const { s } = page()
  for (const [half, x] of [[40, 100], [120, 110], [40, 104]] as const) expect(s.frame(look(half, x))).toBe(false)
  expect(s.frame(look(120, 110))).toBe(false)
  for (let i = 0; i < 40; i++) expect(s.frame(look(120, 110))).toBe(false)
  expect(s.frame(look(40, 300))).toBe(false)
})

it('is said where a star has pointed off the window for a moment, and never to one who has slid the map', () => {
  const { s } = page()
  expect(s.frame(look(40, 100, { star: true }))).toBe(false)
  expect(s.frame(look(40, 100, { star: true }))).toBe(false)
  expect(s.frame(look(40, 100, { star: true }))).toBe(true)
  const other = page()
  other.s.frame(look(40, 100, { slid: 1 }))
  expect(other.known()).toBe(true)
  for (let i = 0; i < 6; i++) expect(other.s.frame(look(40, 100, { star: true }))).toBe(false)
})
