/**
 * Round twenty-one, stranger U (docs/play/first-half-u, frame 348): a stray "=" stood before "The night took" on the
 * float card. The letter's note is a strip of the sheet's paper laid over its two ruled lines, and it began 4 px right
 * of where they start, so their ends showed. The note's paper starts where the rules do, on every party's sheet.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parties, stationery } from '../../assets/looks/brochure/ui/letters.ts'
import { fittedSize } from './fbScreen.ts'

const css = readFileSync(new URL('./fbScreen.ts', import.meta.url), 'utf8')

describe("a letter's note", () => {
  it("covers the sheet's ruled lines from where they start", () => {
    const left = Number(/\.fb-letter \.note\{left:(\d+)px/.exec(css)?.[1])
    expect(left).toBeGreaterThan(0)
    for (const party of parties) {
      const starts = [...stationery(party).matchAll(/M(\d+) 10\dH/g)].map((m) => Number(m[1]))
      expect(starts.length, party).toBeGreaterThan(0)
      for (const x of starts) expect(left, party).toBeLessThanOrEqual(x)
    }
  })
})

// 2026-12-22: "The Animal Welfare Board" and "A tyrannosaur would make the headlines." ran past the letter's right edge.
describe("a letter's title and sentence", () => {
  it('are set smaller only where they are too wide for their room, and then fit it', () => {
    expect(fittedSize(21, 180, 244)).toBe(21)
    expect(fittedSize(21, 244, 244)).toBe(21)
    const small = fittedSize(21, 290, 244)
    expect(small).toBeLessThan(21)
    expect((290 * small) / 21).toBeLessThanOrEqual(244)
    expect((290 * small) / 21).toBeGreaterThan(242)
  })
})
