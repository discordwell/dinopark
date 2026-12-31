/** What is written over the map: plates with a name, numbers of seconds with their clocks, a team's numeral. Each knows its size before it is drawn, so that all of them can be given a place first (signs.ts). */
import type { Point } from './apart.ts'
import { LOOK, clockOf, saidIn } from './look.ts'

export type Ctx = CanvasRenderingContext2D
/** `y`: its upper edge. */
export interface Piece { readonly w: number; readonly h: number; draw(c: Ctx, x: number, y: number): void }

/** This screen's one typeface, for a canvas. */
export const face = (weight: number, px: number): string => `${weight} ${px}px ${LOOK.font}`
const BACK = 'rgba(5,7,8,.88)'
const wide = (c: Ctx, font: string, text: string): number => { c.font = font; return c.measureText(text).width }

/** Words on a dark plate with an edge in the colour of whose they are, and in that colour or an `ink` of their own; `size` 1 is the smallest there is. */
export function plate(c: Ctx, text: string, ui: number, colour: string, size = 1, ink = colour): Piece {
  const px = 13 * ui * size, font = face(700, px), edge = 3 * ui * size, w = wide(c, font, text) + 14 * ui * size, h = 19 * ui * size
  return { w, h, draw(k, x, y) {
    k.fillStyle = BACK
    k.fillRect(x, y, w, h)
    k.fillStyle = colour
    k.fillRect(x, y, edge, h)
    k.fillStyle = ink
    k.font = font
    k.textAlign = 'center'
    k.textBaseline = 'middle'
    k.fillText(text, x + w / 2 + edge / 2, y + h / 2 + 0.5)
  } }
}

/** Words with nothing round them: nothing to be pressed. */
export function words(c: Ctx, text: string, ui: number, colour: string): Piece {
  const font = face(600, 13 * ui), w = wide(c, font, text), h = 16 * ui
  return { w, h, draw(k, x, y) { k.font = font; k.textAlign = 'left'; k.textBaseline = 'middle'; k.lineWidth = 3 * ui; k.lineJoin = 'round'; k.strokeStyle = BACK; k.strokeText(text, x, y + h / 2); k.fillStyle = colour; k.fillText(text, x, y + h / 2) } }
}

/** A team's numeral, as on its card. */
export function tag(text: string, ui: number, h = 19 * ui): Piece {
  const w = 18 * ui
  return { w, h, draw(k, x, y) {
    k.fillStyle = LOOK.crew
    k.fillRect(x, y, w, h)
    k.font = face(700, 13 * ui)
    k.textAlign = 'center'
    k.textBaseline = 'middle'
    k.fillStyle = LOOK.onCrew
    k.fillText(text, x + w / 2, y + h / 2 + 0.5)
  } }
}

/**
 * A number of seconds with a clock that runs down beside it and, over it, what happens when they are over. It is as wide with one figure as with two, so nothing beside it moves as it runs down; `beats`: how much larger it is
 * at this moment than its place.
 */
export function countdown(c: Ctx, seconds: number, px: number, ui: number, colour: string, { word = '', solid = false, beats = 1 }: { readonly word?: string; readonly solid?: boolean; readonly beats?: number } = {}): Piece {
  const [n, unit = ''] = saidIn(seconds).split(' ') as [string, string?], number = face(800, px), small = face(700, px * 0.62), high = Math.max(13 * ui, px * 0.4), over = face(700, high)
  const r = px * 0.34, gap = px * 0.2, pad = 7 * ui, wn = wide(c, number, n), row = r * 2 + gap + Math.max(wn, wide(c, number, '88')) + px * 0.14 + wide(c, small, 's')
  const w = Math.max(row, word ? wide(c, over, word) : 0) + pad * 2, up = word ? high * 1.25 : 0, h = px * 0.98 + up + 4 * ui
  return { w, h, draw(k, x, y) {
    k.save()
    if (beats !== 1) { k.translate(x + w / 2, y + h / 2); k.scale(beats, beats); k.translate(-x - w / 2, -y - h / 2) }
    const base = y + h - px * 0.16 - 1 * ui, at = { x: x + pad + r, y: base - px * 0.35 }
    k.textAlign = 'left'
    k.textBaseline = 'alphabetic'
    k.fillStyle = solid ? colour : BACK
    k.fillRect(x, y, w, h)
    k.fillStyle = k.strokeStyle = solid ? '#080202' : colour
    if (word) { k.font = over; k.fillText(word, x + pad, y + up * 0.9) }
    k.lineWidth = Math.max(1.4 * ui, px * 0.07)
    k.beginPath(); k.arc(at.x, at.y, r, 0, Math.PI * 2); k.stroke()
    k.beginPath(); k.moveTo(at.x, at.y); k.arc(at.x, at.y, r * 0.72, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clockOf(seconds)); k.closePath(); k.fill()
    k.font = number
    k.fillText(n, at.x + r + gap, base)
    k.font = small
    k.fillText(unit, at.x + r + gap + wn + px * 0.14, base)
    k.restore()
  } }
}

/** Side by side, their lower edges on one line. */
export function beside(pieces: readonly Piece[], gap: number): Piece {
  const h = Math.max(...pieces.map((p) => p.h)), w = pieces.reduce((n, p) => n + p.w, gap * (pieces.length - 1))
  return { w, h, draw(k, x, y) { let at = x; for (const p of pieces) { p.draw(k, at, y + h - p.h); at += p.w + gap } } }
}
/** One over the other, their left edges on one line. */
export function stacked(pieces: readonly Piece[], gap: number): Piece {
  const w = Math.max(...pieces.map((p) => p.w)), h = pieces.reduce((n, p) => n + p.h, gap * (pieces.length - 1))
  return { w, h, draw(k, x, y) { let at = y; for (const p of pieces) { p.draw(k, x, at); at += p.h + gap } } }
}

/** A thin line from a plate to what it belongs to, where it does not stand close by. */
export function leads(k: Ctx, plate_: { readonly x: number; readonly y: number; readonly w: number; readonly h: number }, to: Point, ui: number, colour: string): void {
  const from = { x: Math.max(plate_.x, Math.min(plate_.x + plate_.w, to.x)), y: Math.max(plate_.y, Math.min(plate_.y + plate_.h, to.y)) }
  k.beginPath()
  k.moveTo(from.x, from.y)
  k.lineTo(to.x, to.y)
  k.strokeStyle = BACK
  k.lineWidth = 4 * ui
  k.stroke()
  k.strokeStyle = colour
  k.lineWidth = 1.8 * ui
  k.stroke()
}
