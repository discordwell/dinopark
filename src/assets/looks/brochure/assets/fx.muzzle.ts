import { muzzleLight } from '../fixtures.ts'
import { define, effect, Cut, arc, gold, paper, red, tile, type V } from '../kit.ts'

export default define('fx.muzzle', (press) => {
  const m = new Cut(press)
  // Pinwheel seen down the rifle, long spear seen from beside the detail.
  // Print the white shape on both faces, leaving a red keyline round each vent.
  const point = (i: number, r: number, z: number): V => {
    const [x, y] = arc(i, 12)
    return [x * r, y * r, z]
  }
  for (let i = 0; i < 12; i++) {
    const radius = (j: number) => (j % 2 ? 0.058 : j % 4 ? 0.126 : 0.199)
    m.surface = press.night ? tile.stop : tile.enamel
    m.tri(red, [0, 0, 0], point(i, radius(i), 0), point(i + 1, radius(i + 1), 0))
    for (const side of [-1, 1]) {
      const white = (j: number) => point(j, radius(j) * 0.74, side * 0.006)
      m.surface = tile.pin
      m.tri(paper, [0, 0, side * 0.057], white(i), white(i + 1))
    }
  }
  // Split gas ahead of the vents so the flash has points in profile too.
  for (let i = 0; i < 6; i++) {
    m.surface = press.night ? tile.stop : tile.enamel
    m.tri(red, point(i * 2, 0.096, 0), point(i * 2, 0.172, 0.19), [0, 0, 0.06])
    const edge = (j: number) => point(2 * j, 0.067, 0.018)
    m.surface = tile.pin
    m.tri(i % 2 ? gold : paper, edge(i), edge(i + 1), [0, 0, 0.3])
  }
  const star = m.finish(false)
  return effect([star], 'fire', 0.115, (u) => {
    const frame = Math.floor(u * 3)
    star.rotation.z = [0.15, -0.27, 0.55][frame]!
    star.scale.setScalar([0.84, 1, 0.41][frame]!)
  })
}, (_, t) => muzzleLight(t))
