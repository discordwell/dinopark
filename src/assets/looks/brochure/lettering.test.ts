/**
 * Regression (map night round five; the cold check of round four, frame 013 at compact's airfield 26 m out and 135
 * degrees round: the box's two faces read "AJRFIELD AIRFJELD"). The I's bars stood a stroke's stub past its upright, under
 * a print pixel wide seen at a slant, so one side of a bar printed and the other did not: a J. A place's word is printed
 * here as the night prints it (nearest, one sample in the middle of each print pixel), its face turned off square-on and
 * at a distance a ring holds, at every phase of the grid.
 */
import { describe, expect, it } from 'vitest'
import { NIGHT_PRINT } from '../../../core/data/look.ts'
import { PLACE_SIGNS } from '../../../core/data/mapNight.ts'
import { BOARD } from './assets/prop.sign.place.ts'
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
  const quads = letterQuads(letter, PLACE_SIGNS.board.letterMetres, BOARD.cap / 0.8, BOARD.stroke)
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
