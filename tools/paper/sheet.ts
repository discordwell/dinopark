// The page tools/paper/print.ts opens: draws a park's printed map (src/game/paper) and hands the pictures and what was
// printed back. Served by the tool's own Vite; it is no page of the game's build.
import { WebGLRenderer } from 'three'
import type { PaperHandId, ParkPaper } from '../../src/contract/paper.ts'
import { createPictures, type PictureOf } from '../../src/game/paper/pictures.ts'
import { HANDS } from '../../src/game/paper/hands/index.ts'
import { loadFaces, printSheet, type Printed, type SheetShape } from '../../src/game/paper/sheet.ts'

const renderer = new WebGLRenderer({ antialias: true, alpha: true })
const pictures = createPictures(renderer)
let last: { canvas: HTMLCanvasElement; printed: Printed } | null = null

const api = {
  async print(paper: ParkPaper, hand: PaperHandId, pixels: number): Promise<{ printed: Printed; ms: number; width: number; height: number }> {
    const drawn = HANDS[hand]
    await loadFaces(drawn.faces)
    const began = performance.now()
    last = printSheet(drawn, { ...paper, hand }, pictures, pixels)
    const ms = performance.now() - began
    return { printed: last.printed, ms, width: last.canvas.width, height: last.canvas.height }
  },
  /** A part of the last sheet, shares of it from its top left, `out` pixels across. */
  part(x: number, y: number, w: number, h: number, out: number): string {
    const from = last!.canvas
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(out)
    canvas.height = Math.round((out * h * from.height) / (w * from.width))
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    // Brought down by halves, as the screen's own smaller copies of it are.
    let source: HTMLCanvasElement = from
    while (source.width * w > canvas.width * 2) {
      const half = document.createElement('canvas')
      half.width = Math.round(source.width / 2)
      half.height = Math.round(source.height / 2)
      const c = half.getContext('2d')!
      c.imageSmoothingQuality = 'high'
      c.drawImage(source, 0, 0, half.width, half.height)
      source = half
    }
    ctx.drawImage(source, x * source.width, y * source.height, w * source.width, h * source.height, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/png')
  },
  /** One of the kit's pictures alone, on grey. */
  picture(of: PictureOf): string {
    return pictures.take(of).canvas.toDataURL('image/png')
  },
}
declare global {
  interface Window {
    __paper?: typeof api
    __paperShape?: Record<PaperHandId, SheetShape>
  }
}
window.__paperShape = { a: HANDS.a.shape, b: HANDS.b.shape }
window.__paper = api
