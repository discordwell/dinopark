import { contour, fill } from './terrain.ts'
import { type Cut, PI, random, tile, type V } from './ink.ts'
import { spray } from './foliage.ts'

// Inset, height for each terrace where two cells meet. The centre of the
// crest stays at six metres, but its sides and nose wear away independently.
const courses = [
  [-0.62, 0],
  [0.83, 1.12],
  [1.74, 3.87],
  [2.26, 4.29],
  [4.36, 6],
] as const

/** End the incoming spurs on either side of the walk. The same profile
 * works for a corner, a fork and a road meeting a path. */
function cutting(m: Cut, mask: number) {
  function sides(c: Cut, shadow: boolean) {
    for (let i = 0; i < 4; i++)
      c.at([0, 0, 0], (-i * PI) / 2, () => {
        if (!(mask & (1 << i))) {
          if (!mask && !shadow) {
            c.lathe(
              (_, j) => (j ? '#ffce7e' : '#aa5743'),
              [
                [0, 2.12, 1.92, 8.4, -9],
                [1.58, 1.61, 1.45, 8.4, -9],
                [2, 0.91, 0.87, 8.2, -9],
              ],
              5,
            )
            spray(c, 6.8, 0, -8.3, 1.28, 0.81, 5)
          }
          return
        }
        const row = (u: number, y: number, side: number): V[] => {
          const a = 10.6 - u
          return [
            [side * a, y, -12],
            [side * a * 0.72, y * 0.84, -9.76 - u * 0.17],
            [side * a * 0.58, y * 0.72, -6.21 - u * 0.76],
            [0, y * 0.83, -5.84 - u * 0.68],
          ]
        }
        for (const s of [-1, 1]) {
          const rows = courses.map(([u, y]) => row(u, y, s))
          if (!shadow) {
            const colours = ['#914742', '#d27a43', '#ffd181', '#85ba46']
            for (let j = 0; j < 4; j++) {
              c.surface = j === 3 ? tile.slope : tile.enamel
              const a = rows[j]!,
                b = rows[j + 1]!
              for (let k = 0; k < 3; k++) c.quad(colours[j]!, a[k]!, a[k + 1]!, b[k + 1]!, b[k]!)
            }
            c.surface = tile.enamel
            if (mask !== 15) spray(c, s * 4.7, 0, -7.26, 1.24, 0.88, 4)
          }
          const rim = rows[4]!
          if (shadow) {
            c.quad('#000000', [0, 6, -12], rim[0]!, rim[2]!, rim[3]!)
            continue
          }
          c.surface = tile.slope
          for (let j = 1; j < rim.length; j++) c.tri('#92c84c', [0, 6, -12], rim[j - 1]!, rim[j]!)
          c.surface = tile.enamel
        }
      })
  }
  sides(m, false)
  m.shadowShape((c) => sides(c, true))
}

export function outcrop(m: Cut, variant: number) {
  const mask = variant & 15
  if (variant & 64) return cutting(m, mask)
  const form = ((variant >> 4) & 3) % 3
  const r = random(7691 + form * 827 + mask * 5199)
  const nose = mask === 1 || mask === 2 || mask === 4 || mask === 8
  // On either flank of the terminal quadrant the scale reaches exactly
  // one at the transverse centre line. Adjacent quadrants share endpoints.
  function wear(edge: V[], side: number) {
    if (!nose) return edge
    const local = ((mask >> side) | (mask << (4 - side))) & 15
    for (const p of edge) {
      const distance = local === 4 ? -p[2] : local === 8 ? p[0] : 0
      const f = Math.min(1, distance / 8)
      p[1] *= 1 - 0.94 * f * f
      if (local === 4) p[0] *= 1 - 0.41 * f
      if (local === 8) p[2] *= 1 - 0.41 * f
    }
    return edge
  }

  contour(
    m,
    mask,
    (section, side) => {
      const rows = courses.map(([u, y]) => wear(section(u, y), side))
      const [foot, step, rock, rim, top] = rows as [V[], V[], V[], V[], V[]]
      for (let j = 1; j < foot.length - 1; j++) {
        const f = 0.51 + r() * 0.73
        step[j]![1] *= 0.76 + r() * 0.72
        rock[j]![1] *= f
        rim[j]![1] *= j === 2 ? Math.min(f, 0.96) : f
        if (j === 2) rock[j]![1] = Math.min(rock[j]![1], 0.91 * rim[j]![1])
      }
      // Weather one side of the shelf back into the rock. Leave the
      // centre and both ends at their surveyed grade for the next fan.
      if (top.length > 3) top[2]![1] *= 0.72 + 0.064 * ((side + form) % 4)
      const cap = [...top]
      if (cap[0]![2] === -12) cap.unshift([0, 6, -12])
      if (cap.at(-1)![0] === 12) cap.push([12, 6, 0])
      for (let j = 1; j < cap.length; j++) {
        const a = cap[j - 1]!,
          b = cap[j]!
        m.surface = a[1] < 6 || b[1] < 6 ? tile.slope : tile.summit
        m.tri('#8cbc47', [0, 6, 0], b, a)
      }
      m.surface = tile.enamel
      for (let j = 1; j < foot.length; j++) {
        const k = j - 1
        const light = r() < 0.51
        m.quad(light ? '#994c3b' : '#83403e', foot[k]!, foot[j]!, step[j]!, step[k]!)
        m.tri(light ? '#ce7140' : '#ae5341', step[k]!, step[j]!, rock[j]!)
        m.tri(
          j % 2 ? (light ? '#ed9853' : '#d57c4b') : light ? '#d17a47' : '#b3613f',
          step[k]!,
          rock[j]!,
          rock[k]!,
        )
        m.quad('#ffda87', rock[k]!, rock[j]!, rim[j]!, rim[k]!)
        m.surface = tile.slope
        m.quad('#8db34a', rim[k]!, rim[j]!, top[j]!, top[k]!)
        m.surface = tile.enamel
      }
      // Tuff chips and spiky purslane in the clefts. Reserve the
      // last triangles for the four extra join fans.
      const p = foot[Math.floor(foot.length / 2)]!
      const [x, , z] = p
      const w = Math.min(11.96 - Math.max(Math.abs(x), Math.abs(z)), 1.82)
      if ((side + form) % 2) spray(m, x, 0, z, w, 0.89, 5)
      else {
        // Triangular column with a sloping cap.
        m.lathe(
          (_, j) => (j ? '#ffbe6a' : '#a4583d'),
          [
            [0, w, w, x, z],
            [0.94 * w, 0.86 * w, 0.76 * w, x, z],
            [1.21 * w, 0.47 * w, 0.54 * w, x - 0.13 * w, z],
          ],
          3,
          false,
        )
        const c: V = [x - 0.13 * w, 1.21 * w, z]
        const p = (i: number): V => [
          c[0] + 0.47 * w * Math.sin((2 * PI * i) / 3),
          c[1],
          z + 0.54 * w * Math.cos((2 * PI * i) / 3),
        ]
        m.tri('#ffda87', p(0), p(1), p(2))
      }
    },
    form,
  )
  m.shadowShape((c) => contour(c, mask, (section, i) => fill(c, wear(section(1.6, 4.65), i), '#000000'), form))
}
