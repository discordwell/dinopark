/**
 * A sheet printed bit by bit (R445): the bare paper, the picture of the ground square by square as it comes off the press (dayPicture.ts), and when that is whole the names on it. What of it is new is
 * handed over in small pieces, each at every size it is seen at, that the page lays into its own copy between two frames (sheets.ts, held.ts): whoever raises the map before it is done sees ink still coming.
 */
import type { IslePaper, ParkPaper } from '../../contract/paper.ts'
import { AREA_SHAPE, areaSheet } from './areaSheet.ts'
import { SHEET_FACES } from './brochure/ink.ts'
import { dayPicture, islePicture, pageOf } from './dayPicture.ts'
import { ISLE_SHAPE, islandSheet } from './island.ts'
import { PEN_FACES } from './ink.ts'
import type { Press } from './press.ts'
import { loadFaces, onSheet, type Printed, type SheetDrawing } from './sheet.ts'

/** What is printed: the ground he is on, or the back of the sheet, his island. */
export type Asked = { readonly area: ParkPaper } | { readonly isle: IslePaper }
/** A bit of a sheet at one of its sizes (0: its own; each further one half of the one before), its first row the lowest: where it lies there, pixels from the lower left. */
export interface Piece { readonly size: number; readonly x: number; readonly y: number; readonly image: ImageBitmap }
export const PIECE = 256
/** How many sizes a sheet so large has, down to a single point. */
export const sizesOf = (width: number, height: number): number => Math.floor(Math.log2(Math.max(width, height))) + 1
export const atSize = (long: number, size: number): number => Math.max(1, long >> size)

/** The sheet at all its sizes, and what of it has changed since it was last handed over. */
function pages(width: number, height: number): { readonly ctx: CanvasRenderingContext2D; stale(x: number, y: number, w: number, h: number): void; handOver(): Promise<Piece[]> } {
  const all = Array.from({ length: sizesOf(width, height) }, (_, n) => pageOf(atSize(width, n), atSize(height, n))), changed = new Set<number>()
  const cols = Math.ceil(width / PIECE)
  return {
    ctx: all[0]!,
    stale(x, y, w, h) {
      for (let j = Math.max(0, Math.floor(y / PIECE)); j * PIECE < Math.min(height, y + h); j++) for (let i = Math.max(0, Math.floor(x / PIECE)); i * PIECE < Math.min(width, x + w); i++) changed.add(j * cols + i)
    },
    async handOver() {
      const out: Promise<Piece>[] = []
      let of = new Set([...changed].map((k) => `${k % cols},${Math.floor(k / cols)}`))
      changed.clear()
      for (const [size, page] of all.entries()) {
        const { width: w, height: h } = page.canvas, next = new Set<string>()
        for (const key of of) {
          const [i, j] = key.split(',').map(Number) as [number, number], x = i * PIECE, y = j * PIECE, pw = Math.min(PIECE, w - x), ph = Math.min(PIECE, h - y)
          if (pw <= 0 || ph <= 0) continue
          // Brought down by halves, as the card would do it.
          if (size > 0) { const up = all[size - 1]!.canvas, [sx, sy] = [up.width / w, up.height / h]; page.drawImage(up, x * sx, y * sy, pw * sx, ph * sy, x, y, pw, ph) }
          out.push(createImageBitmap(page.canvas, x, y, pw, ph, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then((image) => ({ size, x, y: h - y - ph, image })))
          next.add(`${i >> 1},${j >> 1}`)
        }
        of = next
      }
      return Promise.all(out)
    },
  }
}

/** Prints a sheet `pixels` across and hands it over as it comes; what is printed on it is known at the end. */
export async function print(press: Press, asked: Asked, pixels: number, came: (pieces: Piece[]) => void): Promise<Printed> {
  const drawing: SheetDrawing = 'area' in asked ? areaSheet(asked.area) : islandSheet(asked.isle), { shape } = drawing, at = onSheet(shape)
  const width = pixels, height = Math.round((pixels * shape.height) / shape.width), sheet = pages(width, height), day = pageOf(width, height), k = width / shape.width
  /** The sheet's own units on it. */
  const drawn = <T>(draw: (ctx: CanvasRenderingContext2D) => T): T => { sheet.ctx.save(); sheet.ctx.scale(k, k); const out = draw(sheet.ctx); sheet.ctx.restore(); return out }
  drawn((ctx) => drawing.bare({ ctx, at }))
  sheet.stale(0, 0, width, height)
  came(await sheet.handOver())
  let handing: Promise<void> = Promise.resolve()
  const bit = (from: HTMLCanvasElement, x: number, y: number): void => {
    day.drawImage(from, x, y)
    sheet.ctx.drawImage(from, x, y)
    sheet.stale(x, y, from.width, from.height)
    handing = handing.then(async () => came(await sheet.handOver()))
  }
  await ('area' in asked ? dayPicture(press, asked.area.asLeft!, shape, pixels, bit) : islePicture(press, asked.isle, shape, pixels, bit))
  await Promise.all([handing, loadFaces([...SHEET_FACES, ...PEN_FACES])])
  const printed = drawn((ctx) => drawing.draw({ ctx, at }, day.canvas))
  sheet.stale(0, 0, width, height)
  came(await sheet.handOver())
  return printed
}

export const shapeOf = (asked: Asked): typeof AREA_SHAPE => ('area' in asked ? AREA_SHAPE : ISLE_SHAPE)
