import { describe, expect, it } from 'vitest'
import { NOTICE_TYPE } from '../../../core/data/look.ts'
import { REGULATION } from '../../../core/data/regulation.ts'
import { regulationBoard, regulationPaper } from './assets/prop.sign.regulation.ts'
import { notice, typeLayout } from './lettering.ts'

// Round sixteen: strangers local-2 and -4 read the owner's sentence on the station's sign cut short at every line's end
// ("Regulations requ... a security stati... located within 5..."): the type ran to 0.95 of the paper, its last letters
// against the frame. The sentence is set whole inside its paper, with a margin, and the paper on its board.
describe('the regulation sign', () => {
  const p = regulationPaper
  const glyphs = typeLayout(notice, p.x, p.y, p.w, p.h, NOTICE_TYPE.measure)

  it('sets every letter of the sentence, in order', () => {
    expect(glyphs.map((g) => g.letter).join('')).toBe(notice.join(''))
    expect(notice.join(' ')).toBe(REGULATION.sentence)
  })

  it('keeps every letter inside the paper, clear of its edges, and the paper on the board', () => {
    const margin = NOTICE_TYPE.margin * p.w
    for (const g of glyphs) {
      expect(g.x - g.w / 2, g.letter).toBeGreaterThanOrEqual(p.x - p.w / 2 + margin)
      expect(g.x + g.w / 2, g.letter).toBeLessThanOrEqual(p.x + p.w / 2 - margin)
      expect(g.y - g.h / 2).toBeGreaterThanOrEqual(p.y - p.h / 2 - 1e-9)
      expect(g.y + g.h / 2).toBeLessThanOrEqual(p.y + p.h / 2 + 1e-9)
    }
    const b = regulationBoard
    expect(p.x - p.w / 2).toBeGreaterThanOrEqual(b.x - b.w / 2)
    expect(p.x + p.w / 2).toBeLessThanOrEqual(b.x + b.w / 2)
    expect(p.y - p.h / 2).toBeGreaterThanOrEqual(b.y - b.h / 2)
    expect(p.y + p.h / 2).toBeLessThanOrEqual(b.y + b.h / 2)
  })

  it('samples each letter from inside its own block of the type sheet', () => {
    for (const g of glyphs) {
      const [u, , w] = g.rect
      const block = 800 + Math.floor((u - 800) / 28) * 28
      expect(u, g.letter).toBeGreaterThanOrEqual(block)
      expect(u + w, g.letter).toBeLessThanOrEqual(block + 28)
    }
  })
})
