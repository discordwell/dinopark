import { type Matrix4, Vector3 } from 'three'
import { stamp, type Outline } from './effects.ts'
import { Cut, PI, ink, paper, red, tile, type V } from './ink.ts'

// Start at the heel and splay each claw separately. In the large
// impression a wider outer cut leaves light in the two toe clefts.
const foot = [
  [-0.42, -0.72], [-0.54, -0.33], [-0.97, 0.06], [-1.15, 0.68],
  [-0.63, 0.51], [-0.24, 0.06], [-0.24, 0.79], [0, 1.28],
  [0.24, 0.79], [0.24, 0.06], [0.63, 0.51], [1.15, 0.68],
  [0.97, 0.06], [0.54, -0.33], [0.42, -0.72], [0, -0.9],
] as const

export function impression(m: Cut, x: number, y: number, z: number, yaw: number, size: number) {
  m.at([x, y, z], yaw, () => {
    stamp(m, foot, '#ffd284', size * 1.15, 0)
    stamp(m, foot, '#542837', size, -0.02)
  }, 1, 0, PI / 2)
}

const toe = [[-0.27, -0.2], [-0.24, 0.21], [0, 0.69], [0.24, 0.21], [0.27, -0.2], [0, -0.3]] as const
const pad = [[0, -0.48], [-0.5, -0.3], [-0.52, 0.05], [0, 0.4], [0.52, 0.05], [0.5, -0.3]] as const

// Convex pads need no spokes from the centre.
function padCut(m: Cut, shape: Outline, col: string) {
  const p = (i: number): V => [...shape[i]!, 0]
  for (let i = 2; i < shape.length; i++) m.tri(col, p(0), p(i - 1), p(i))
}

function mapPrint(m: Cut) {
  // Leave a pale cut between each pointed toe and the heel.
  for (const [j, col] of [paper, '#291d30'].entries()) {
    const z = j * 0.1
    m.at([0, -0.49, z], 0, () => padCut(m, pad, col), j ? 1.06 : 1.44)
    for (const side of [-1, 0, 1])
      m.at([side * 0.68, side ? 0.13 : 0.42, z], 0, () => padCut(m, toe, col),
        [j ? 1.08 : 1.53, j ? 1.06 : 1.4, 1], -0.8 * side)
  }
}

// On the wide map the fence itself is a hairline. Overprint the route
// in the joined ways, from the mat 16 m inside to a stride beyond the
// tear. Align the toes with projected +Z, free of ground foreshortening.
export function planTracks(m: Cut, mat: Matrix4) {
  const out = new Vector3(0, 0, 1).transformDirection(mat)
  const angle = Math.atan2(-(out.x - out.z), -0.5 * (out.x + out.z))
  m.surface = tile.lit
  for (const [i, z] of [-10, 7, 28].entries()) {
    const centre = new Vector3(0, 0, z).applyMatrix4(mat)
    const s = i === 1 ? -1 : 1
    const size = 5.4 + i * 0.48
    m.at(centre.toArray(), PI / 4, () => {
      m.at([s * 3.3, 0, 12], 0, () => mapPrint(m), [size, size, 1], -s * 0.14)
      if (i === 2) {
        // Just beyond the last claw, one red point faces out.
        for (const [j, col] of [paper, ink, red].entries()) {
          const p = (x: number, y: number): V => [x, 14 + y, 13 + j * 0.1]
          const w = [9.4, 8, 6.8][j]!
          for (const k of [-1, 1])
            m.tri(col, p(k * w, -w * 0.67), p(0, w * 0.92), p(0, -3.4 + j * 1.1))
        }
      }
    }, 1, angle, -PI / 6)
  }
}
