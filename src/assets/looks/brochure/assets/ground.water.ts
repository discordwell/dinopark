import { define } from '../definition.ts'
import { Cut, instance, mint, paper, random } from '../ink.ts'
import { contour, fill, riverInk } from '../world-stock.ts'

// Low bits match ground.path (N=1, E=2, S=4, W=8). Higher bits vary the current.
export default define('ground.water', (press, variant) => {
  const m = new Cut(press),
    r = random(7184 + (variant >>> 4))
  const night = m.night
  const { water, bank } = riverInk(m)
  contour(m, variant & 15, (section, side) => {
    const edge = section(0, 0),
      foam = section(0.7, 0),
      shallows = section(1.02, 0),
      deep = section(2.52, 0)
    m.surface = water
    fill(m, deep, night ? '#09161d' : '#0dabbd')
    for (let j = 1; j < edge.length; j++) {
      m.surface = bank
      m.quad(
        night ? '#806e54' : (side + j) % 3 ? '#ffdd87' : '#ecc170',
        edge[j - 1]!,
        edge[j]!,
        foam[j]!,
        foam[j - 1]!,
      )
      m.quad(night ? '#93a5a0' : '#fff6c4', foam[j - 1]!, foam[j]!, shallows[j]!, shallows[j - 1]!)
      m.surface = water
      m.quad(night ? '#243639' : '#40d4ce', shallows[j - 1]!, shallows[j]!, deep[j]!, deep[j - 1]!)
    }
    if (!night && edge.length > 3) {
      const [x, , z] = foam[1]!
      for (const a of side % 2 ? [0] : [0, 1]) {
        const u = x + a * 1.03,
          v = z + a * 0.68,
          s = a ? 0.48 : 0.83
        m.disc('#6b935b', u + 0.09, 0.002, v - 0.12, s, s * 0.75, 6)
        m.disc('#d99b57', u, 0.004, v, s, s * 0.76, 6)
        m.disc('#ffecaa', u - 0.09, 0.007, v + 0.1, s * 0.84, s * 0.52, 6)
      }
    }
  })
  // Thread short runs of pale foam between longer strokes of current.
  for (let j = 0; j < (night ? 37 : 27); j++) {
    const z = (r() - 0.5) * 15
    const x = (r() - 0.5) * (variant & 15 ? 14 : 14 - 0.85 * Math.abs(z))
    const w = 0.31 + r() * 1.98,
      d = 0.083 + r() * 0.2
    const col = night ? '#263c41' : j % 3 ? (j % 2 ? '#17b7c4' : '#34cdda') : j % 4 ? mint : paper
    m.quad(
      col,
      [x - w, 0.009, z],
      [x + w * 0.75, 0.009, z + d],
      [x + w, 0.009, z],
      [x - w * 0.43, 0.009, z - d],
    )
  }
  return instance(m.finish(false))
})
