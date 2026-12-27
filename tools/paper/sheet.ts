// The page tools/paper/print.ts opens: draws a park's printed map (src/game/paper) and hands the pictures and what was
// printed back. Served by the tool's own Vite; it is no page of the game's build.
import { WebGLRenderer } from 'three'
import type { ParkPaper } from '../../src/contract/paper.ts'
import { slantBox } from '../../src/core/paper/slant.ts'
import { dayPicture } from '../../src/game/paper/dayPicture.ts'
import { SLANTED, slantedSheet } from '../../src/game/paper/slantedSheet.ts'
import { createPictures, type PictureOf } from '../../src/game/paper/pictures.ts'
import { brochure } from '../../src/game/paper/brochure.ts'
import { registerAssets } from '../../src/assets/registry.ts'
import { heartAssets } from '../../src/assets/looks/brochure/areas/nightHeart.ts'
import { loadFaces, printSheet, type Printed, type SheetShape } from '../../src/game/paper/sheet.ts'

// An area's houses, which the island's pages load for themselves.
registerAssets(heartAssets)
const renderer = new WebGLRenderer({ antialias: true, alpha: true })
const pictures = createPictures(renderer)
let last: { canvas: HTMLCanvasElement; printed: Printed } | null = null

const api = {
  async print(paper: ParkPaper, pixels: number, flat = false): Promise<{ printed: Printed; ms: number; width: number; height: number }> {
    await loadFaces(brochure.faces)
    const began = performance.now()
    const slants = paper.asLeft !== undefined && !flat, day = slants ? await dayPicture(renderer, paper.asLeft!, SLANTED.taken(pixels), paper.site, () => new Promise((done) => setTimeout(done))) : null
    const drawing = day === null ? brochure : slantedSheet(paper, day)
    last = printSheet(drawing, paper, pictures, pixels)
    window.__paperShape = drawing.shape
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
  /** The area as the day drew it, put into ink, and nothing written on it: `out` pixels across. */
  async day(paper: ParkPaper, pixels: number, out: number): Promise<{ readonly ms: number; readonly url: string }> {
    const { width, height } = paper.site, box = slantBox(width, height), room = 46, wide = box.right - box.left + 24, began = performance.now()
    const canvas = await dayPicture(renderer, paper.asLeft!, { left: box.left - 12, top: -room, wide, high: box.foot + room + 12, scale: pixels / wide }, paper.site, () => new Promise((done) => setTimeout(done)))
    const ms = performance.now() - began
    last = { canvas, printed: { words: [], things: [] } }
    return { ms, url: api.part(0, 0, 1, 1, out) }
  },
  /** One of the kit's pictures alone, on grey. */
  picture(of: PictureOf): string {
    return pictures.take(of).canvas.toDataURL('image/png')
  },
}
declare global {
  interface Window {
    __paper?: typeof api
    __paperShape?: SheetShape
  }
}
window.__paperShape = brochure.shape
window.__paper = api
