import { define } from '../definition.ts'
import { effect, mapFace, stamp } from '../fx-stock.ts'
import { Cut, arc, blue, gold, ink, paper, red, tile } from '../ink.ts'

export default define('fx.stun', (press) => {
  const m = new Cut(press)
  // Eight rounded lightning points and a paper glint. At night only the
  // glint and the broken ends remain hot.
  const burst = Array.from({ length: 16 }, (_, i): [number, number] => {
    const [x, y] = arc(i, 16)
    const r = i % 2 ? 0.61 : i % 4 ? 0.89 : 1
    return [x * r, y * r]
  })
  stamp(m, burst, ink, 1, 0)
  if (press.night) m.surface = tile.stop
  stamp(m, burst, press.night ? red : blue, 0.87, 0.025)
  m.surface = tile.enamel
  stamp(m, burst, press.night ? ink : gold, 0.6, 0.05)
  m.surface = tile.pin
  stamp(m, [[0, 1], [0.25, 0.27], [1, 0], [0.25, -0.27], [0, -1],
    [-0.25, -0.27], [-1, 0], [-0.25, 0.27]], paper, 0.49, 0.07)
  const flash = mapFace(m, 2, 22)
  if (press.night) flash.rotation.x = Math.PI / 2
  return effect([flash], 'fire', 0.43, (u) => {
    flash.scale.setScalar(0.72 + 0.28 * Math.sin(Math.PI * u) - 0.72 * u ** 5)
  })
})
