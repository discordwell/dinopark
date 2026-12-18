import { outcrop } from '../outcrop.ts'
import { define, Cut, instance, random, contour, fill, tile } from '../kit.ts'

export default define('ground.ridge', (press, variant) => {
  const m = new Cut(press),
    mask = variant & 15
  if (!m.night) {
    outcrop(m, variant)
    return instance(m.finish())
  }
  const form = 0
  const r = random(915 + (variant >>> 4))
  // A dark cleft under a projecting lip of turf. The horizontal bands
  // keep their levels at the joins, fractures fall differently on each face.
  contour(
    m,
    mask,
    (section) => {
      const foot = section(-0.65, 0),
        step = section(0.08, 1.45),
        rock = section(0.64, 4.85)
      const rim = section(0.28, 5.14),
        crown = section(1.16, 6)
      m.surface = tile.summit
      fill(m, crown, '#465c45')
      m.surface = tile.enamel
      for (let j = 1; j < foot.length - 1; j++) {
        step[j]![1] += r() * 1.6 - 0.9
        rock[j]![1] -= r() * 0.8
        rim[j]![1] += r() * 0.68 - 0.34
      }
      for (let j = 1; j < foot.length; j++) {
        const a = j - 1,
          b = j
        const light = r() > 0.5
        m.quad(light ? '#ac7752' : '#926449', foot[a]!, foot[b]!, step[b]!, step[a]!)
        m.tri(light ? '#ffcc82' : '#e19b5d', step[a]!, step[b]!, rock[b]!)
        m.tri(light ? '#e9aa69' : '#bb8053', step[a]!, rock[b]!, rock[a]!)
        // Deep roots trace the face where the soil has split.
        if (j % 2) {
          const [x, y, z] = rim[b]!
          const [u, , v] = step[b]!
          const q = 1.023
          m.tri('#221d16', [x * q, y - 0.07, z * q], [x * q - 0.11, y - 0.24, z * q + 0.16], [u * q, 1.13, v * q])
          m.tri('#46302a', [x * q, y - 0.26, z * q], [x * q + 0.29, y - 0.34, z * q], [u * q, 2.77, v * q])
        }
        m.quad('#745337', rock[a]!, rock[b]!, rim[b]!, rim[a]!)
        m.quad('#435842', rim[a]!, rim[b]!, crown[b]!, crown[a]!)
      }
    },
    form,
  )
  return instance(m.finish())
})
