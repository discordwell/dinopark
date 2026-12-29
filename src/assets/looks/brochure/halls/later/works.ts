import { LATER, type LaterId } from '../../../../../core/data/laterHalls.ts'
import { type Cut, tile } from '../../ink.ts'
import { flat } from '../a-common.ts'

/** Subdivide the floor so a little pool of light can die away between courses. */
export function courses(m: Cut, id: LaterId, roof: string, joint: string, colours: string[], across: number, down: number, gap = .02) {
  const { wide, long } = LATER[id].half, w = 2 * wide / across, d = 2 * long / down
  flat(m, roof, 0, 5, 0, 2 * wide, 2 * long)
  flat(m, joint, 0, 0, 0, 2 * wide, 2 * long)
  for (let i = 0; i < across; i++) for (let j = 0; j < down; j++) {
    flat(m, colours[(17 * i + 3 * j + i * j) % colours.length]!, (i + .5) * w - wide, .003, (j + .5) * d - long, w - gap, d - gap)
  }
}

export function lens(m: Cut, draw: () => void) {
  const surface = m.surface
  m.surface = tile.lens
  draw()
  m.surface = surface
}

/** An open iron ring in the XY plane. */
export function eye(m: Cut, col: string, x: number, y: number, z: number, r: number, bar: number, n = 10) {
  m.at([x, y, z], 0, () => {
    const h = bar / 2, a = r - bar
    m.lathe(col, [[-h, a, a], [-h, r, r], [h, r, r], [h, a, a], [-h, a, a]], n, false)
  }, 1, 0, Math.PI / 2)
}
