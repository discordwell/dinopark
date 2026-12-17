import { define } from '../definition.ts'
import { effect, mapFace, stamp } from '../fx-stock.ts'
import { Cut, arc, blue, gold, ink, paper, red, tile, type V } from '../ink.ts'

export default define('fx.stun', (press) => {
  const m = new Cut(press)
  // Eight lightning points and a paper glint. At night only the
  // glint and the broken ends remain hot.
  const burst = Array.from({ length: 16 }, (_, i): [number, number] => {
    const [x, y] = arc(i, 16)
    const r = i % 2 ? 0.61 : i % 4 ? 0.89 : 1
    return [x * r, y * r]
  })
  if (press.night) {
    // Tear the eight points away from the core. The target stays visible
    // through the gaps, even when seen head on.
    m.surface = tile.stop
    for (let i = 0; i < 16; i += 2) {
      const tip = (index: number, radius: number, z: number): V => {
        const [x, y] = burst[(index + 16) % 16]!
        return [x * radius, y * radius, z]
      }
      const z = 0.18 * Math.sin(i * 2.14)
      const a = tip(i, 0.71 + z, z)
      m.tri(red, a, tip(i - 1, 0.72 + z, 0), tip(i, 0.49, 0.03))
      m.tri(red, a, tip(i + 1, 0.59, -0.17), tip(i, 0.49, 0.03))
    }
  } else {
    stamp(m, burst, ink, 1, 0)
    stamp(m, burst, blue, 0.84, 0.025)
    stamp(m, burst, gold, 0.63, 0.05)
  }
  m.surface = tile.pin
  stamp(
    m,
    [
      [0, 1],
      [0.25, 0.27],
      [1, 0],
      [0.25, -0.27],
      [0, -1],
      [-0.25, -0.27],
      [-1, 0],
      [-0.25, 0.27],
    ],
    paper,
    press.night ? 0.34 : 0.49,
    0.07,
  )
  const flash = mapFace(m, 2, 28)
  if (press.night) flash.rotation.x = Math.PI / 2
  return effect([flash], 'fire', 0.43, (u) => {
    flash.scale.setScalar(0.72 + 0.28 * Math.sin(Math.PI * u) - 0.72 * u ** 5)
  })
})
