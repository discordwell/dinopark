/** The brochure sheet's inks and type (brochure.ts): the kit's own navy, cream, red and gold, as the park prints its signs. */
import { FONT } from '../../fonts/faces.ts'
import type { Box, Face } from '../sheet.ts'

export const INK = {
  paper: '#f7edcd',
  navy: '#12313c',
  cream: '#fff6dc',
  red: '#e03c30',
  gold: '#ffb928',
  grass: '#cfe2a4',
  grassLight: '#d8e9b1',
  grassDark: '#c5d998',
  wood: '#a5cc85',
  woodEdge: '#7fae68',
  water: '#93d3cf',
  waterLine: '#2f8f95',
  waterLight: '#c4e9e2',
  bank: '#a9bf74',
  bankEdge: '#6f7f3f',
  track: '#a5834f',
  roof: '#b9a48c',
  path: '#fffaf0',
  pathEdge: '#12313c',
  lane: '#c79f68',
  laneEdge: '#6b4a2a',
  grazer: '#f7e6a6',
  hunter: '#f8bd8e',
  steel: '#8fa5ab',
  rock: ['#d9c7a5', '#bda680', '#967e5c'],
} as const

export const TYPE = {
  /** The animals' names and the title. */
  name: '"Dinopark Name"',
  /** What a thing is. */
  label: '"Dinopark Label"',
  /** Kinds of animal, notes. */
  slant: '"Dinopark Slant"',
} as const

/** The faces a sheet is set in. */
export const SHEET_FACES: readonly Face[] = [
  { family: 'Dinopark Name', url: FONT.url('LilitaOne') },
  { family: 'Dinopark Label', url: FONT.url('BarlowSemiCondensed-SemiBold') },
  { family: 'Dinopark Slant', url: FONT.url('BarlowSemiCondensed-MediumItalic') },
]

/**
 * The smallest type on the sheet, for what is read at arm's length: some nine pixels in a window 800 high (HOLD.far). 2026-12-23: the kinds of animal
 * and the stations were set at 6.4 and the key at 7.2, five of the window's pixels, and no fresh player could read them there.
 */
export const LEAST_TYPE = 10.5

export type Ctx = CanvasRenderingContext2D

export interface Set {
  readonly text: string
  readonly font: string
  readonly size: number
  readonly ink?: string
  /** A pale edge round the letters, so they hold over a line or a colour. */
  readonly halo?: string
  readonly track?: number
}

const use = (ctx: Ctx, s: Set): void => {
  ctx.font = `${s.size}px ${s.font}, "Arial Narrow", Arial, sans-serif`
  ctx.letterSpacing = `${s.track ?? 0}px`
  // The narrow face's own space closes up at the size a legend is set in.
  ctx.wordSpacing = `${s.size * 0.07}px`
}

/** The box a line of words takes, from its letters' own tops and feet. */
export function sizeOf(ctx: Ctx, s: Set): { readonly w: number; readonly h: number; readonly up: number } {
  ctx.save()
  use(ctx, s)
  const m = ctx.measureText(s.text)
  ctx.restore()
  return { w: m.width, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, up: m.actualBoundingBoxAscent }
}

/** A name in one line, and in two where it has a space: the split that leaves the shorter longest line. */
export function linesOf(text: string): readonly (readonly string[])[] {
  const parts = text.split(' ')
  if (parts.length === 1) return [[text]]
  const splits = parts.slice(1).map((_, i) => [parts.slice(0, i + 1).join(' '), parts.slice(i + 1).join(' ')] as const)
  return [[text], splits.reduce((a, b) => (Math.max(a[0].length, a[1].length) <= Math.max(b[0].length, b[1].length) ? a : b))]
}

/** Sets a line of words with their box's top left at `x`, `y`. */
export function say(ctx: Ctx, s: Set, x: number, y: number): Box {
  const { w, h, up } = sizeOf(ctx, s)
  ctx.save()
  use(ctx, s)
  ctx.textBaseline = 'alphabetic'
  if (s.halo !== undefined) {
    ctx.strokeStyle = s.halo
    ctx.lineWidth = Math.max(1.6, s.size * 0.24)
    ctx.lineJoin = 'round'
    ctx.strokeText(s.text, x, y + up)
  }
  ctx.fillStyle = s.ink ?? INK.navy
  ctx.fillText(s.text, x, y + up)
  ctx.restore()
  return { x, y, w, h }
}

export function box(ctx: Ctx, b: Box, r: number): void {
  ctx.beginPath()
  ctx.roundRect(b.x, b.y, b.w, b.h, r)
}
