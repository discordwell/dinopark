/** 438, 405 (playtest far-9: the letters of far signs "flicker and garble", "mirrored at a distance"): from afar no stroke of a name is thinner than a line of the picture, from whichever side one comes. */
import { expect, it } from 'vitest'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { fromAfar, lettered } from './skyNames.ts'

const PIXEL = (2 * Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360)) / NIGHT_PRINT.rows
/** How many of the picture's dots a dot of the name is wide, seen from `to` (the way from it to the eye). */
const wide = (away: number, dot: number, facing: number, to: number): number => { const { scale, turn } = fromAfar(away, dot, facing, to); return (dot * scale * Math.abs(Math.cos(to - turn))) / away / PIXEL }

it.each(['THE ROAD', 'HATCHERY', 'CLIFFS', 'STABLES'])('%s: from where its strokes would be finer than the picture on, each keeps a dot of its own', (name) => {
  const { dot } = lettered(name)
  for (let away = 70; away <= 400; away += 15) for (let k = 0; k < 24; k++) expect(wide(away, dot, 0.4, (k * Math.PI) / 12), `${away} m, ${k * 15} degrees`).toBeGreaterThan(0.98)
})
it('near by it is as large as it is and looks where it looks', () => {
  const { dot } = lettered('THE ROAD'), near = fromAfar(25, dot, 0.4, 1.2)
  expect(near).toEqual({ scale: 1, turn: 0.4, behind: false })
})
it('it grows and turns without a jump as he walks up to it', () => {
  const { dot } = lettered('THE ROAD')
  let was = fromAfar(200, dot, 0, 1)
  for (let away = 199.5; away > 5; away -= 0.5) { const now = fromAfar(away, dot, 0, 1); expect(Math.abs(now.turn - was.turn)).toBeLessThan(0.06); expect(Math.abs(now.scale / away - was.scale / (away + 0.5)) * away).toBeLessThan(0.12); was = now }
})
it('from behind he sees its second face, and it does not swing round as he comes by its line', () => {
  const { dot } = lettered('THE ROAD'), before = fromAfar(200, dot, 0, Math.PI / 2 - 0.01), after = fromAfar(200, dot, 0, Math.PI / 2 + 0.01)
  expect([before.behind, after.behind]).toEqual([false, true])
  // The one face to him, then the other: the same plane.
  expect(Math.abs(Math.sin(before.turn - after.turn))).toBeLessThan(0.05)
  expect(Math.cos(Math.PI / 2 + 0.01 - after.turn)).toBeLessThan(-0.99)
})
