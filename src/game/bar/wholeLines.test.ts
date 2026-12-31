import { expect, it } from 'vitest'
import { between, type Line } from './wholeLines.ts'

const rows = (n: number, high: number, gap: number, from = 0): Line[] => Array.from({ length: n }, (_, i) => ({ top: from + i * (high + gap), bottom: from + i * (high + gap) + high })), through = (lines: readonly Line[], at: number): boolean => lines.some((l) => l.top < at - 0.5 && l.bottom > at + 0.5)

// The look from outside, 2026-12-31: a ride's card ended through "Dinosaur head", and an animal's through "Electric fence".
it('ends a list between two of its lines, wherever it is scrolled to', () => {
  for (let by = 0; by < 60; by++) {
    const lines = [...rows(20, 17, 8, -by), ...rows(12, 32, 7, -by + 3)], to = between(lines.slice(0, 20), 0, 200)
    expect(through(lines.slice(0, 20), to.top)).toBe(false)
    expect(through(lines.slice(0, 20), to.bottom)).toBe(false)
    expect(to.top).toBeLessThan(26); expect(to.bottom).toBeGreaterThan(174)
  }
})
it('looks at all that stands beside each other', () => {
  const lines = [{ top: 80, bottom: 110 }, { top: 70, bottom: 84 }, { top: 40, bottom: 66 }]
  expect(between(lines, 0, 100).bottom).toBe(70)
})
it('lets a tall picture be cut, and leaves what fits as it is', () => {
  expect(between([{ top: 20, bottom: 300 }], 0, 200)).toEqual({ top: 0, bottom: 200 })
  expect(between(rows(4, 17, 8), 0, 200)).toEqual({ top: 0, bottom: 200 })
})
