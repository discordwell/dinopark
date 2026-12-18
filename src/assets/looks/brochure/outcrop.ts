import { contour, fill } from './terrain.ts'
import { type Cut, PI, random, tile, type V } from './ink.ts'
import { almond, fern, sandstone, hibiscus, shale } from './foliage.ts'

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
            c.card(sandstone, 8.2, 0, -9.1, 5.4, 2.6)
            c.card(fern, 6.4, 0, -8.7, 2.7, 1.32)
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
            const colours = ['#b27551', '#efad6a', '#ffdb91', '#85ba46']
            for (let j = 0; j < 4; j++) {
              c.surface = j === 3 ? tile.slope : tile.enamel
              const a = rows[j]!,
                b = rows[j + 1]!
              for (let k = 0; k < 3; k++) c.quad(colours[j]!, a[k]!, a[k + 1]!, b[k + 1]!, b[k]!)
            }
            if (mask !== 15) c.card(s === 1 ? fern : sandstone, s * 4.7, 0, -6.76, 3.2, 1.63)
            if (mask !== 15) c.card(fern, s * 2.5, 3.76, -8.88, 3.6, 1.9)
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
        const col = r() < 0.54 ? '#e8a162' : '#f5b670'
        m.wash('#a86751', '#d99560', foot[k]!, foot[j]!, step[j]!, step[k]!)
        m.wash('#c88458', col, step[k]!, step[j]!, rock[j]!, rock[k]!)
        m.quad('#ffda92', rock[k]!, rock[j]!, rim[j]!, rim[k]!)
        m.surface = tile.slope
        m.quad('#8db34a', rim[k]!, rim[j]!, top[j]!, top[k]!)
        m.surface = tile.enamel
      }
      // Leave room at the joins. Large companion boulders split the
      // lip, half-buried chips carry it out into the surrounding talus.
      for (let j = 1; j < foot.length - 1; j++) {
        const [x, , z] = foot[j]!
        const w = Math.min((11.95 - Math.max(Math.abs(x), Math.abs(z))) * 2, 2.8 + 3.9 * r())
        const h = w * (0.38 + r() * 0.34)
        const green = (j + side + form) % 3 === 0
        m.card(green ? fern : r() > 0.54 ? sandstone : shale, x, 0, z, w, h)
        const [u, y, v] = step[j]!
        const bough = j === 2 ? (side % 2 ? hibiscus : almond) : fern
        m.card(
          bough,
          u,
          y * 0.64,
          v,
          Math.min(w + 0.56, 2 * (11.92 - Math.max(Math.abs(u), Math.abs(v)))),
          (j === 2 ? 2.69 : 1.53) + r() * 0.84,
        )
        const [a, t, b] = rim[j]!
        if (j === 2) m.card(fern, a, Math.max(0, t - 0.52), b, Math.min(w, 3.95), Math.min(2.46, 6.48 - t))
      }
      const [x, , z] = foot[Math.floor(foot.length / 2)]!
      m.card(shale, x * 0.8, 0.03, z, 1.87, 0.76)
    },
    form,
  )
  m.shadowShape((c) => contour(c, mask, (section, i) => fill(c, wear(section(1.6, 4.65), i), '#000000'), form))
}
