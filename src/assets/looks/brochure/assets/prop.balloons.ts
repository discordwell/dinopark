import { Cut, PI, badge, blue, define, ink, instance, lemon, paper, red, tile, type V } from '../kit.ts'

// Tie pivot, on the queue rail or the dropped parcel. A balloon from each
// pair survives. Its silk-screened smile stays the right way round.
export default define('prop.balloons', (press, variant) => {
  const m = new Cut(press)
  const east = Math.abs(variant % 2) === 1
  function balloon(knot: V, colour: string) {
    m.surface = tile.leaflet
    m.beam(paper, [0, 0.005, 0], knot, m.night ? 0.032 : 0.022)
    m.at(knot, 0, () => {
      m.surface = m.night ? tile.enamelRed : tile.enamel
      m.lathe(colour, [[0, 0.053, 0.05], [0.41, 0.46, 0.43], [0.77, 0.41, 0.38], [0.98, 0.2, 0.19]], 10)
      m.post(colour, 0, -0.025, 0, 0.08, 0.084, 0.03, 5)
      m.surface = tile.leaflet
      for (const yaw of [0, PI]) m.at([0, 0, 0], yaw, () => {
        m.label(badge, 0, 0.49, 0.437, 0.54, 0.51)
        m.panel(paper, -0.19, 0.75, 0.36, 0.072, 0.13)
      })
    })
  }
  if (press.night) {
    if (east) {
      // Caught in the doors, with a torn paper bag still on the thread.
      balloon([0.18, 1.54, 0.02], red)
      m.box(paper, 0, 0.12, 0, 0.46, 0.24, 0.36)
      m.panel(red, 0, 0.18, -0.19, 0.47, 0.078)
      m.tri(paper, [-0.23, 0.24, 0.16], [0.23, 0.24, 0.16], [0.32, 0.47, 0.34])
    } else balloon([-0.28, 0.94, -0.17], red)
  } else {
    balloon([0.41, 1.6, -0.11], red)
    balloon([-0.41, 1.26, -0.3], east ? lemon : blue)
  }
  m.shadowShape(c => c.disc(ink, 0, 1.94, -0.23, 0.81, 0.45, 8))
  return instance(m.finish())
})
