import { outcome, relayArrow, rosterPin } from '../day-marks.ts'
import { define, mapFace, stamp, Cut, arc, gold, ink, instance, paper, tile } from '../kit.ts'

// The star and pointed shoulders from the station, filled with Marsh's helmet blue.
const shield = [
  [0, 1.5],
  [1.5, 1.04],
  [1.32, -0.43],
  [0.91, -0.99],
  [0, -1.5],
  [-0.91, -0.99],
  [-1.32, -0.43],
  [-1.5, 1.04],
] as const

export default define('marker.team', (press, variant) => {
  const m = new Cut(press)
  if (!press.night) {
    if (variant >= 1 && variant <= 3) return outcome(m, variant)
    if (variant === 4) return relayArrow(m)
    if (variant >= 6 && variant < 18) return rosterPin(m, variant % 6, variant >= 12)
  }
  stamp(m, shield, ink, 1, 0.19, 0)
  stamp(m, shield, paper, 0.91, 0.33, 0.19)
  stamp(m, shield, '#217be1', 0.79, 0.41, 0.33)
  const star = Array.from({ length: 10 }, (_, i): [number, number] => {
    const [x, y] = arc(i, 10),
      r = i % 2 ? 0.349 : 0.81
    return [x * r, y * r + 0.124]
  })
  if (m.night) m.surface = tile.leaflet
  stamp(m, star, gold, 1, 0.49, 0.41)
  stamp(m, star, paper, 0.81, 0.5)
  if (m.night) {
    // A deep gouge crosses the star and takes a chip from its left arm.
    m.surface = tile.enamel
    m.tri(ink, [-1.09, 0.6, 0.515], [-0.61, 0.17, 0.515], [0.19, -0.27, 0.515])
    m.tri(ink, [-0.82, 0.48, 0.522], [-0.49, 0.29, 0.522], [0.91, -0.4, 0.522])
    m.tri(ink, [0.31, -0.23, 0.514], [-0.03, -0.29, 0.514], [0.93, -0.92, 0.514])
  }
  return instance(mapFace(m, 3, 23))
})
