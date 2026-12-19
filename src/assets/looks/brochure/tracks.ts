import { Matrix4, Vector3 } from 'three'
import { stamp } from './effects.ts'
import { Cut, PI, paper, tile } from './ink.ts'

// A blunt heel and three splayed toes. The deep notches leave daylight
// between the claws even when the whole print is a dozen pixels across.
const foot = [
  [-0.28, -0.73], [-0.49, -0.24], [-0.91, 0.22], [-0.98, 0.68],
  [-0.62, 0.54], [-0.24, 0.11], [-0.19, 0.78], [0, 1.28],
  [0.19, 0.78], [0.24, 0.11], [0.62, 0.54], [0.98, 0.68],
  [0.91, 0.22], [0.49, -0.24], [0.28, -0.73], [0, -0.82],
] as const

export function impression(m: Cut, x: number, y: number, z: number, yaw: number, size: number) {
  m.at([x, y, z], yaw, () => {
    stamp(m, foot, '#ffd284', size * 1.15, 0)
    stamp(m, foot, '#542837', size, -0.02)
  }, 1, 0, PI / 2)
}

// On the wide map the fence itself is a hairline. Overprint the route
// in the joined ways, from the mat 16 m inside to a stride beyond the
// tear. Align the toes with projected +Z, free of ground foreshortening.
export function planTracks(m: Cut, mat: Matrix4) {
  const out = new Vector3(0, 0, 1).transformDirection(mat)
  const angle = Math.atan2(-(out.x - out.z), -0.5 * (out.x + out.z))
  m.surface = tile.lit
  for (const [i, z] of [-8, 8, 24].entries()) {
    const centre = new Vector3(0, 0, z).applyMatrix4(mat)
    const s = i === 1 ? -1 : 1
    const size = 4.7 + i * 0.54
    m.at(centre.toArray(), PI / 4, () => {
      m.at([s * 2.1, 0, 10], 0, () => {
        stamp(m, foot, paper, size * 1.26, 0)
        stamp(m, foot, '#231d32', size, 0.1)
      }, 1, s * 0.12)
    }, 1, angle, -PI / 6)
  }
}
