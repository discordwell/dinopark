import { type Cut, HOLDS, PI, tile, type V } from '../ink.ts'
export { black, chalk, edge, held, iron, type Rand, sides, sky, tape, tar, tin } from '../roadside/a-common.ts'

export const stone = tile.outcrop + HOLDS
export const red = '#d64531', gold = '#ffb63b', navy = '#173442', white = '#fff6da', teal = '#368e89'

/** An oval painted on the XY face. */
export function oval(m: Cut, ink: string, x: number, y: number, z: number, w: number, h: number, n = 8) {
  m.at([x, y, z], 0, () => m.disc(ink, 0, 0, 0, w, h, n), 1, 0, PI / 2)
}

/** Join the matching vertices of two sections. Most of these pieces are shells. */
export function join(m: Cut, ink: string | ((i: number) => string), a: V[], b: V[], closed = false) {
  for (let i = 0; i < a.length - (closed ? 0 : 1); i++) {
    const j = (i + 1) % a.length
    m.quad(typeof ink === 'string' ? ink : ink(i), a[i]!, a[j]!, b[j]!, b[i]!)
  }
}

export function cap(m: Cut, ink: string, pts: V[]) {
  for (let i = 2; i < pts.length; i++) m.tri(ink, pts[0]!, pts[i - 1]!, pts[i]!)
}
