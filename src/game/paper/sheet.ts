/**
 * home/paper-map, 2026-12-22 (R240): the printed map as a sheet. The brochure (brochure.ts) draws the survey
 * (src/contract/paper.ts) on a sheet measured in units, drawn once at SHEET.pixels across, far finer than the night's
 * picture, so that every line and letter is there when the sheet is brought to the face (held.ts).
 */
import type { ParkPaper } from '../../contract/paper.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import type { Pictures } from './pictures.ts'

/** A box in the sheet's units, from its top left. */
export interface Box {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

export const SHEET = {
  /**
   * The sheet's own pixels across. Held to the face on a 1920 pixel wide window it is shown a little under one of its pixels
   * to one of the window's (held.ts LEAN.near), so nothing on it is ever drawn larger than it was printed. Undo: 2048 (soft
   * at the face on a large window).
   */
  pixels: 4096,
} as const

/** A sheet's size and where the site lies on it, in its own units. */
export interface SheetShape {
  readonly width: number
  readonly height: number
  /** The site's rectangle, north up. */
  readonly map: Box
}

/** A typeface the sheet is set in, from src/game/paper/fonts (each with its licence beside it). */
export interface Face {
  readonly family: string
  readonly url: string
  readonly weight?: string
  readonly style?: string
}

/** Words printed on the map's field, for the check of what lies over what (labels.ts) and for the blue ink, which keeps off them. */
export interface PrintedWord {
  readonly text: string
  /** What it names: a pen's id as `pen:7`, a building's key, a place's kind; null for a word that names no one thing. */
  readonly of: string | null
  readonly box: Box
  /** A line is drawn from it to what it names. */
  readonly tied?: boolean
}

/** A thing drawn on the map's field that no word may lie over. */
export interface PrintedThing {
  readonly key: string
  readonly what: 'animal' | 'building' | 'gate' | 'front' | 'hatch' | 'stairs' | 'place' | 'line'
  readonly box: Box
}

/** What was printed on the sheet. */
export interface Printed {
  readonly words: readonly PrintedWord[]
  readonly things: readonly PrintedThing[]
  /** Print a pen's word is hard to read over (ways, rock) or would seem to belong to (an animal's pen): his own writing keeps off it where it can. */
  readonly busy?: readonly Box[]
}

/** What a sheet is drawn with: the context's unit is the sheet's. */
export interface SheetContext {
  readonly ctx: CanvasRenderingContext2D
  readonly paper: ParkPaper
  readonly pictures: Pictures
  /** Sheet units in a metre of the park. */
  readonly k: number
  /** Where a point of the park lies on the sheet. */
  at(p: Vec2): readonly [number, number]
}

/** How a sheet is drawn (brochure.ts). */
export interface SheetDrawing {
  readonly shape: SheetShape
  readonly faces: readonly Face[]
  draw(c: SheetContext): Printed
}

/** Where a point of the park, world metres, lies on a sheet of `shape`, in its units. */
export const onSheet = (shape: SheetShape, site: ParkPaper['site']) => (p: Vec2): readonly [number, number] => [shape.map.x + (p.x / site.width) * shape.map.w, shape.map.y + (p.z / site.height) * shape.map.h]

const faced = new Map<string, Promise<void>>()

/** Loads a sheet's faces, each once a page; a face that will not load leaves the browser's own in its place, never no map. */
export async function loadFaces(faces: readonly Face[]): Promise<void> {
  await Promise.all(
    faces.map((f) => {
      let loaded = faced.get(f.family)
      if (loaded === undefined) faced.set(f.family, (loaded = new FontFace(f.family, `url(${f.url})`, { weight: f.weight ?? '400', style: f.style ?? 'normal' }).load().then(
        (face) => void document.fonts.add(face),
        (error: unknown) => console.warn(`the map's type ${f.family} did not load`, error),
      )))
      return loaded
    }),
  )
}

/** The sheet drawn, `pixels` across. */
export function printSheet(drawing: SheetDrawing, paper: ParkPaper, pictures: Pictures, pixels: number = SHEET.pixels): { readonly canvas: HTMLCanvasElement; readonly printed: Printed } {
  const { shape } = drawing
  const canvas = document.createElement('canvas')
  canvas.width = pixels
  canvas.height = Math.round((pixels * shape.height) / shape.width)
  const ctx = canvas.getContext('2d')!
  const s = pixels / shape.width
  ctx.scale(s, s)
  ctx.imageSmoothingQuality = 'high'
  const printed = drawing.draw({ ctx, paper, pictures, k: shape.map.w / paper.site.width, at: onSheet(shape, paper.site) })
  return { canvas, printed }
}

/** Numbers between 0 and 1 from a seed and a place in a series: the same sheet every time it is drawn. */
export function scatter(seed: number): () => number {
  let n = (seed >>> 0) || 1
  return () => {
    n = (n + 0x6d2b79f5) >>> 0
    let t = Math.imul(n ^ (n >>> 15), 1 | n)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * One of the kit's flat drawings (an SVG of paths and circles, src/assets/looks/brochure/ui/print.ts) drawn on the sheet
 * with its top left at `x`, `y` and `size` units to its own width, as lines and not as a picture, so it stays sharp.
 */
export function drawKit(ctx: CanvasRenderingContext2D, svg: string, x: number, y: number, size: number): void {
  const view = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg)
  if (!view) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / Number(view[1]), size / Number(view[1]))
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (const [, tag, rest] of svg.matchAll(/<(path|circle)\b([^>]*)>/g)) {
    const attribute = (name: string): string | undefined => new RegExp(`\\b${name}="([^"]*)"`).exec(` ${rest}`)?.[1]
    const shape = new Path2D(tag === 'path' ? attribute('d') : undefined)
    if (tag === 'circle') shape.arc(Number(attribute('cx')), Number(attribute('cy')), Number(attribute('r')), 0, Math.PI * 2)
    const fill = attribute('fill')
    if (fill !== undefined && fill !== 'none') {
      ctx.fillStyle = fill
      ctx.fill(shape)
    }
    const stroke = attribute('stroke')
    if (stroke !== undefined) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = Number(attribute('stroke-width') ?? 1)
      ctx.stroke(shape)
    }
  }
  ctx.restore()
}
