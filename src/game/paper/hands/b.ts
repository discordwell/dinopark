import type { PaperHand } from '../sheet.ts'

const map = { x: 24, y: 30, w: 840, h: 560 }

/** The design model's sheet. */
export const handB: PaperHand = {
  id: 'b',
  shape: { width: 1060, height: 620, map },
  faces: [],
  draw({ ctx, paper, at, k }) {
    ctx.fillStyle = '#f3e7c4'
    ctx.fillRect(0, 0, 1060, 620)
    for (const pen of paper.pens) {
      ctx.beginPath()
      pen.outline.forEach((p, i) => (i === 0 ? ctx.moveTo(...at(p)) : ctx.lineTo(...at(p))))
      ctx.closePath()
      ctx.strokeStyle = '#12313c'
      ctx.lineWidth = 1.5 * k
      ctx.stroke()
    }
    return { words: [], things: [] }
  },
}
