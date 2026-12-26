import type { Cut, V } from '../ink.ts'
import { join } from '../wild/a-common.ts'
export { black, iron, join, oval, sides, tape, tar, tin } from '../wild/a-common.ts'

export const oak = '#a36539', end = '#673923', brass = '#eaa648', bone = '#fff0c4', scarlet = '#ef3927', petrol = '#147570'

// Open ends where the rail goes into another piece. Three or four sides.
export function rail(m: Cut, color: string, a: V, b: V, w: number, d = w, back = true) {
  const dx = b[0] - a[0], dy = b[1] - a[1], k = w / (2 * Math.hypot(dx, dy))
  const section = ([x, y, z]: V): V[] => [
    [x - dy * k, y + dx * k, z - d / 2], [x - dy * k, y + dx * k, z + d / 2],
    [x + dy * k, y - dx * k, z + d / 2], [x + dy * k, y - dx * k, z - d / 2],
  ]
  join(m, color, section(a), section(b), back)
}
