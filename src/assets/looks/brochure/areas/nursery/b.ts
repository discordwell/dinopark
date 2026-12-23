// The nursery's house, the session's hand (index.ts says which is drawn).
import { badge, hut, lamp, table } from '../hatchery.ts'
import { Cut, blue, cream, glass, gold, ink, lime, paper, PI, red } from '../../ink.ts'
import { sides } from '../../motion.ts'
import { flat } from '../../terrain.ts'
import { LAMP_TABLES } from './seam.ts'

const iris = '#6953ce', violet = '#40347f', lilac = '#9983f4', straw = '#edb635'

/**
 * A nursery for any area (R291), three squares by three: the lamp room along the back with its front open, two tables of eggs
 * under their lamps, and before it a yard with a low rail, a hut and a bowl.
 */
export function lampHouse(m: Cut): void {
  flat(m, '#89c950', 0, .03, 0, 72, 72)
  m.disc('#efbd6f', 0, .08, 12, 31, 20, 32, .05)
  m.disc('#ffe09a', 0, .11, 12, 29, 18.5, 32, .03)
  m.disc(lime, 0, .14, 12, 17, 9, 26, .08)
  // The lamp room: a floor, a back wall and two ends, a roof on posts that lets the light out in front.
  m.at([0, 0, -24], 0, () => {
    m.box(cream, 0, .5, 0, 58, 1, 22)
    m.box(iris, 0, 6.5, -10.2, 58, 12, 1.6)
    for (const s of sides) m.box(iris, s * 28.2, 6.5, -3, 1.6, 12, 14)
    for (let i = -2; i <= 2; i++) m.box(glass, i * 11, 7.6, -9.2, 7.4, 6, .5)
    for (const x of [-28, -9.4, 9.4, 28]) m.box(paper, x, 6.5, 10.2, 1.5, 12, 1.5)
    m.box(gold, 0, 13, 0, 61, 1.5, 24)
    m.box(violet, 0, 15, -4, 58, 2.6, 15); m.box(lilac, 0, 17, -4.6, 52, 1.6, 10)
    for (const [x, z] of LAMP_TABLES) { table(m, x, z); lamp(m, x, 11.4, z) }
    m.at([0, 19.6, 6.2], 0, () => badge(m), .9)
  })
  for (const s of sides) m.at([s * 34, 0, 11], s * PI / 2, () => rails(m, 24))
  for (const s of sides) m.at([s * 21.4, 0, 34], 0, () => rails(m, 12.6))
  m.at([-23, 0, 1.6], .5, () => hut(m), .62)
  m.disc('#6bb94c', 21, .2, 3, 6, 4.4, 12)
  m.at([21, 4.6, 3], .22, () => m.lathe((i, j) => j === 0 || j === 5 ? gold : [red, paper, blue, paper, gold, paper][Math.floor(i / 2) % 6]!,
    [[-4.4, .7, .7], [-4, 1.8, 1.8], [-2.4, 3.7, 3.7], [0, 4.4, 4.4], [2.4, 3.7, 3.7], [4, 1.8, 1.8], [4.4, .7, .7]], 12), 1, .44, .57)
  for (const [i, c] of [iris, red, glass].entries()) {
    const x = -24 + i * 6.4
    m.lathe((_, j) => j ? paper : c, [[.08, 1.7, 1.7, x, 28], [2, 2.7, 2.7, x, 28], [2.2, 2.2, 2.2, x, 28]], 9)
    m.disc(i % 2 ? straw : blue, x, 2.24, 28, 2.2, 2.2, 9)
  }
  m.shadowShape(p => {
    p.box(ink, 0, 8, -24, 60, 16, 24)
    p.post(ink, -23, 4, 1.6, 6.5, 7, 5)
    for (const s of sides) p.box(ink, s * 34, 1.36, 11, .62, 2.72, 48)
  })
}
/** A run of the yard's rail, `half` metres to each side, facing +Z. */
function rails(m: Cut, half: number) {
  for (const y of [1.34, 2.46]) m.box(paper, 0, y, 0, 2 * half, .49, .58)
  const n = Math.max(1, Math.round(half / 4))
  for (let i = 0; i <= n; i++) {
    const x = -half + (2 * half * i) / n
    m.box(paper, x, 1.42, 0, .94, 2.84, .94)
    m.box(i % 2 ? gold : iris, x, 2.8, 0, 1.24, .4, 1.24)
  }
}
