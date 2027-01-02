import { afterEach, expect, it, vi } from 'vitest'
import { ENDS_CSS, between, createWholeLines, type Line } from './wholeLines.ts'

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

afterEach(() => vi.unstubAllGlobals())
// The arrow at a card's foot was painted on, and the press went to what lay cut off under it (a newcomer, 2027-01-02).
it('its arrow goes on down the page, and no press goes through the strip it stands on', () => {
  class El { parentElement: El | null = null; clientHeight = 300; went = 0; readonly cls: string; constructor(cls: string) { this.cls = cls } matches(q: string): boolean { return q === this.cls } scrollBy({ top }: { top: number }): void { this.went += top } }
  vi.stubGlobal('HTMLElement', El)
  const heard = new Map<string, (e: unknown) => void>(), lines = createWholeLines({ addEventListener: (k: string, f: (e: unknown) => void) => heard.set(k, f), removeEventListener: (k: string) => heard.delete(k), querySelectorAll: () => [] } as unknown as HTMLElement), page = new El('page'), arrow = new El('.b-end.more'), row = new El('button'), stopped = vi.fn()
  arrow.parentElement = row.parentElement = page
  heard.get('click')!({ target: row, stopPropagation: stopped })
  expect([page.went, stopped.mock.calls.length]).toEqual([0, 0])
  heard.get('click')!({ target: arrow, stopPropagation: stopped })
  expect([page.went, stopped.mock.calls.length]).toEqual([240, 1])
  expect(/\.b-end\{[^}]*pointer-events:(\w+)/.exec(ENDS_CSS)?.[1]).toBe('auto')
  lines.dispose()
  expect(heard.size).toBe(0)
})
