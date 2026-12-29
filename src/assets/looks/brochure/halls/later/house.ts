import { type Cut, PI, arc, type V } from '../../ink.ts'
import { flat } from '../a-common.ts'

export const black = '#111a20', rubber = '#243035', brass = '#d99942', ivory = '#ffebbd'

/** A face, or just its lip, looking out along +Z. */
export function oval(m: Cut, col: string, x: number, y: number, z: number, w: number, h: number, n = 10) {
  m.at([x, y, z], 0, () => m.disc(col, 0, 0, 0, w, h, n), 1, 0, PI / 2)
}

export function lip(m: Cut, col: string, x: number, y: number, z: number, r: number, inner: number, n = 12) {
  const at = (i: number, size: number): V => {
    const [s, c] = arc(i, n)
    return [x + size * s, y + size * c, z]
  }
  for (let i = 0; i < n; i++) m.quad(col, at(i, r), at(i, inner), at(i + 1, inner), at(i + 1, r))
}

export function room(m: Cut, w: number, d: number, floor: string, ceiling: string) {
  flat(m, floor, 0, 0, 0, 2 * w, 2 * d)
  m.quad(ceiling, [-w, 5, -d], [w, 5, -d], [w, 5, d], [-w, 5, d])
}
