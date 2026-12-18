import { cordon, exitTrail, carry, stretcher } from '../day-marks.ts'
import { define, mapFace, stamp, Cut, arc, ink, instance, paper, red, tile } from '../kit.ts'

// A round callout with one blunt point. The tail leads back to the loose animal.
const bubble = Array.from({ length: 32 }, (_, i): [number, number] => {
  const [x, y] = arc(i, 32)
  return [x * 3, i === 16 ? -3 : y * 2.54 + 0.46]
})

export default define('marker.incident', (press, variant) => {
  const m = new Cut(press)
  if (!press.night) {
    if (variant === 1 || variant === 2) return cordon(m, variant === 2)
    if (variant === 3) return exitTrail(m)
    if (variant === 4) return carry(m)
    if (variant === 5) return stretcher(m)
  }
  stamp(m, bubble, ink, 1, 0.16, 0)
  stamp(m, bubble, paper, 0.944, 0.26, 0.16)
  stamp(m, bubble, red, 0.85, 0.32, 0.26)
  if (m.night) m.surface = tile.leaflet
  m.at(
    [0, 0.99, 0.34],
    0,
    () => {
      stamp(
        m,
        [
          [-0.47, 0.91],
          [0.47, 0.91],
          [0.29, -0.91],
          [-0.29, -0.91],
        ],
        paper,
        1,
        0.06,
        -0.02,
      )
    },
    1,
    -0.09,
  )
  m.at([-0.12, -0.69, 0], 0, () => {
    stamp(
      m,
      Array.from({ length: 12 }, (_, i) => arc(i, 12)),
      paper,
      0.452,
      0.4,
      0.32,
    )
  })
  if (m.night) {
    m.surface = tile.enamel
    // Three rakes through the enamel, the third down to the steel.
    for (const i of [-1, 0, 1]) {
      const x = i * 0.34
      m.tri(ink, [x - 1.74, -0.73, 0.42], [x + 1.06, 0.87, 0.42], [x + 1.23, 1.18, 0.42])
      m.tri(ink, [x + 1.06, 0.87, 0.42], [x + 1.23, 1.18, 0.42], [x + 1.87, 1.49, 0.42])
    }
  }
  return instance(mapFace(m, 6, 30, 12))
})
