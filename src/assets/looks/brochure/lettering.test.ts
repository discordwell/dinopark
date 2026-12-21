/**
 * Regression (map night round five; the cold check of round four, frame 013 at compact's airfield 26 m out and 135
 * degrees round: the box's two faces read "AJRFIELD AIRFJELD"). The I's bars stood a stroke's stub past its upright, under
 * a print pixel wide seen at a slant, so one side of a bar printed and the other did not: a J. A place's word is printed
 * here as the night prints it (nearest, one sample in the middle of each print pixel), its face turned off square-on and
 * at a distance a ring holds, at every phase of the grid.
 */
import { describe, expect, it } from 'vitest'
import { NIGHT_PRINT } from '../../../core/data/look.ts'
import { boardHalf, boardY, PLACE_SIGNS } from '../../../core/data/mapNight.ts'
import { PLAYER } from '../../../core/data/breach.ts'
import { BOARD, wordCells } from './assets/prop.sign.place.ts'
import { letterQuads } from './lettering.ts'

/** Whether a point lies inside a convex quad. */
const inside = (q: readonly (readonly [number, number])[], x: number, y: number): boolean => {
  let sign = 0
  for (let k = 0; k < 4; k++) {
    const [ax, ay] = q[k]!
    const [bx, by] = q[(k + 1) % 4]!
    const c = (bx - ax) * (y - ay) - (by - ay) * (x - ax)
    if (c === 0) continue
    if (sign === 0) sign = Math.sign(c)
    else if (Math.sign(c) !== sign) return false
  }
  return true
}

/** One letter of a place's sign as printed: rows of lit columns, top first, the face `degrees` off square-on `metres` away, the grid shifted by `phase` of a print pixel. */
function printed(letter: string, metres: number, degrees: number, phase: readonly [number, number]): number[][] {
  const quads = letterQuads(letter, wordCells('AIRFIELD', boardHalf('AIRFIELD'))[0]!.cell, BOARD.cap / 0.8, BOARD.stroke)
  // A print pixel's side where the face stands, metres; the face's width seen at the slant.
  const pixel = (2 * metres * Math.tan(((NIGHT_PRINT.fovDegrees / 2) * Math.PI) / 180)) / NIGHT_PRINT.rows
  const slant = Math.cos((degrees * Math.PI) / 180)
  const rows: number[][] = []
  for (let j = -12; j <= 12; j++) {
    const lit: number[] = []
    for (let i = -12; i <= 12; i++) {
      const [x, y] = [((i + 0.5 - phase[0]) * pixel) / slant, -(j + 0.5 - phase[1]) * pixel]
      if (quads.some((q) => inside(q, x, y))) lit.push(i)
    }
    if (lit.length > 0) rows.push(lit)
  }
  return rows
}

describe('a place\'s word on its sign, seen at a slant', () => {
  it('prints its I the same on both sides of its upright: never a bar to one side alone (AJRFIELD)', () => {
    const onesided = new Set<string>()
    for (const metres of [12, 20, 26, 30])
      for (const degrees of [0, 30, 45, 60])
        for (let px = 0; px < 10; px++)
          for (let py = 0; py < 10; py++) {
            const rows = printed('I', metres, degrees, [px / 10, py / 10])
            // Far and steep, a stroke narrower than a print pixel can fall between them, the I's as every letter's stem.
            if (rows.length === 0) continue
            // The upright: the columns lit in the letter's middle row.
            const upright = rows[Math.floor(rows.length / 2)]!
            const [left, right] = [Math.min(...upright), Math.max(...upright)]
            for (const row of rows) {
              const l = row.filter((c) => c < left).length
              const r = row.filter((c) => c > right).length
              if ((l === 0) !== (r === 0)) onesided.add(`${metres} m ${degrees} deg phase ${px / 10},${py / 10}`)
            }
          }
    expect([...onesided]).toEqual([])
  })
})

type Point = readonly [number, number]
/** A word's letters as they stand on one side of its box, each with the quads of any letter laid in its place. */
type Lettered = readonly { readonly letter: string; readonly as: (letter: string) => readonly (readonly Point[])[] }[]

/**
 * The share of the print's phases in which one of the two faces seen from a box's diagonal, `metres` out, prints its whole
 * word: every letter nearer in print to itself than to any other letter laid in its place, and no two run together in more
 * than two rows. As the night draws it: the box in perspective, the eye 8 degrees under the word, corners snapped to a
 * quarter of a print pixel (press.ts), one sample in the middle of each pixel.
 */
function wholeFromTheDiagonal(word: Lettered, half: number, y: number, metres: number, phases: number): number {
  const { rows, snap } = NIGHT_PRINT
  const scale = rows / 2 / Math.tan(((NIGHT_PRINT.fovDegrees / 2) * Math.PI) / 180)
  const others = [...'ABCDEFGIJLMOQRSTWZ']
  let whole = 0
  for (let p = 0; p < phases; p++) {
    const [jx, jz] = [((p * 0.618) % 1) * 0.3, ((p * 0.414) % 1) * 0.3]
    const pitch = Math.max(0, Math.atan2(y - PLAYER.eyeHeight, metres) - (8 * Math.PI) / 180) + ((p * 0.27) % 1) * 0.004
    const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)]
    const reads = [Math.PI / 4, -Math.PI / 4].map((turn) => {
      const print = ([x, up]: Point): Point => {
        const across = jx + Math.sin(turn) * half + Math.cos(turn) * x
        const away = metres + jz - Math.cos(turn) * half + Math.sin(turn) * x
        const high = y + up - PLAYER.eyeHeight
        const k = scale / (away * cp + high * sp)
        return [across * k, -(high * cp - away * sp) * k].map((v) => Math.floor(v * snap.perPixel + 0.5) / snap.perPixel) as unknown as Point
      }
      let last = new Map<number, number>()
      for (const { letter, as } of word) {
        const laid = (c: string) => as(c).map((q) => q.map(print))
        const own = laid(letter)
        const xs = own.flat().map((c) => c[0]), ys = own.flat().map((c) => c[1])
        const [x0, x1, y0, y1] = [Math.floor(Math.min(...xs)) - 1, Math.ceil(Math.max(...xs)) + 1, Math.floor(Math.min(...ys)) - 1, Math.ceil(Math.max(...ys)) + 1]
        const shade = (quads: readonly (readonly Point[])[], n: number): number[] => {
          // Each quad marks the samples inside it, n by n a pixel; a pixel's shade is its share of samples marked.
          const [w, h] = [(x1 - x0) * n, (y1 - y0) * n]
          const marked = new Uint8Array(w * h)
          for (const q of quads) {
            const [qx, qy] = [q.map((c) => (c[0] - x0) * n), q.map((c) => (c[1] - y0) * n)]
            for (let j = Math.max(0, Math.floor(Math.min(...qy))); j < Math.min(h, Math.ceil(Math.max(...qy))); j++)
              for (let i = Math.max(0, Math.floor(Math.min(...qx))); i < Math.min(w, Math.ceil(Math.max(...qx))); i++)
                if (marked[j * w + i] === 0 && inside(q, x0 + (i + 0.5) / n, y0 + (j + 0.5) / n)) marked[j * w + i] = 1
          }
          const out = new Array<number>((x1 - x0) * (y1 - y0)).fill(0)
          marked.forEach((v, k) => { if (v) out[Math.floor(Math.floor(k / w) / n) * (x1 - x0) + Math.floor((k % w) / n)]! += 1 / (n * n) })
          return out
        }
        const bits = shade(own, 1)
        const off = (c: string): number => shade(laid(c), 3).reduce((sum, v, i) => sum + Math.abs(v - bits[i]!), 0)
        const self = off(letter)
        if (others.some((c) => c !== letter && off(c) < self)) return false
        const now = new Map<number, number>()
        let touching = 0
        for (let j = y0; j < y1; j++) {
          const row = bits.slice((j - y0) * (x1 - x0), (j - y0 + 1) * (x1 - x0))
          if (!row.includes(1)) continue
          if ((last.get(j) ?? -Infinity) >= x0 + row.indexOf(1) - 1) touching++
          now.set(j, x0 + row.lastIndexOf(1))
        }
        if (touching > 2) return false
        last = now
      }
      return true
    })
    if (reads.some((r) => r)) whole++
  }
  return whole / phases
}

// Regression (the cold check of map night round five, sheets/compact-mast-26-diag: from the four diagonals of compact's shared
// mast 26 m out one face read "/IRFIELD" and the other "AIRFIE").
describe("a box sign's word from its diagonal, 26 m out", () => {
  const at = (x: number, cell: number) => (letter: string) => letterQuads(letter, cell, BOARD.cap / 0.8, BOARD.stroke).map((q) => q.map(([a, b]) => [x - cell / 2 + a, b] as const))
  const word = 'AIRFIELD'
  const half = boardHalf(word)
  const y = boardY({ place: 'airfield', beside: true })

  it("prints AIRFIELD whole on one face in nearly every phase of the print, where letters of one width did in two of three", () => {
    const now = wordCells(word, half).map(({ letter, x, cell }) => ({ letter, as: at(x, cell) }))
    const w = PLACE_SIGNS.board.letterMetres
    const before = [...word].map((letter, i) => ({ letter, as: at((i - (word.length - 1) / 2) * w, w) }))
    const [a, b] = [wholeFromTheDiagonal(now, half, y, 26, 30), wholeFromTheDiagonal(before, half, y, 26, 30)]
    expect({ now: a >= 0.85, better: a - b >= 0.2 }, `now ${a}, before ${b}`).toEqual({ now: true, better: true })
  }, 180_000)
})
