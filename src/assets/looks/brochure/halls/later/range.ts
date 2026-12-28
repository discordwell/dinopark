import { LATER, type LaterId } from '../../../../../core/data/laterHalls.ts'
import { PI, arc, random, type Cut, type V } from '../../ink.ts'
import { K } from '../../keeper.ts'
import { flat } from '../a-common.ts'

export const tar = '#13191c', brass = '#d59c43'

/** Cold joints in the floor, with the occasional short pour. The strips run in Z. */
export function courses(m: Cut, id: LaterId, colours: string[], roof: string, strips: number, seams: number) {
  const { wide: x, long: z } = LATER[id].half, w = 2 * x / strips, d = 2 * z / seams, rand = random(1990)
  flat(m, tar, 0, 0, 0, 2 * x, 2 * z)
  m.quad(roof, [-x, 5, -z], [x, 5, -z], [x, 5, z], [-x, 5, z])
  for (let i = 0; i < strips; i++) {
    const off = seams > 1 && i % 2 ? .5 : 0
    for (let j = -off; j < seams; j++) {
      const a = Math.max(0, j), b = Math.min(seams, j + 1)
      flat(m, colours[Math.floor(rand() * colours.length)]!, (i + .5) * w - x, .003, (a + b) * d / 2 - z, w - .014, (b - a) * d - .012)
    }
  }
}

/** Part or all of a flat rim in the XY plane, measured in sectors from the top. */
export function band(m: Cut, col: string, x: number, y: number, z: number, r: number, inner: number, n = 16, start = 0, end = n) {
  const p = (i: number, radius: number): V => {
    const [s, c] = arc(i, n)
    return [x + radius * s, y + radius * c, z]
  }
  for (let i = start; i < end; i++) m.quad(col, p(i, r), p(i + 1, r), p(i + 1, inner), p(i, inner))
}

export function wheel(m: Cut, col: string, x: number, y: number, z: number, r: number, depth: number, n = 12) {
  m.at([x, y, z], 0, () => m.post(col, 0, 0, 0, r, depth, r, n), 1, 0, PI / 2)
}

export function line(m: Cut, col: string, width: number, ...p: V[]) {
  for (let i = 1; i < p.length; i++) m.beam(col, p[i - 1]!, p[i]!, width)
}

/** The oblong, split links of a shackle. */
export function link(m: Cut, x: number, y: number, z: number, size: number, turn = 0, col: string = K.steel) {
  m.at([x, y, z], turn, () => {
    for (const dz of [-.11, .11]) band(m, col, 0, 0, dz, .56, .32, 8)
    m.at([0, 0, 0], 0, () => m.lathe(col, [[-.11, .56, .56], [.11, .56, .56]], 8, false), 1, 0, PI / 2)
  }, [size, size * 1.5, size])
}
