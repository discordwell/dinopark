import { define } from '../definition.ts'
import { Cut, instance, random, tile } from '../ink.ts'
import { flat } from '../world-stock.ts'

export default define('ground.forest', (press, variant) => {
  const m = new Cut(press),
    r = random(5591 + variant)
  // The constant edge tone carries under the next stand. Pool the shade
  // around small clearings rather than dropping the entire tile into shadow.
  flat(m, m.night ? '#40342d' : '#87c653', 0, 0, 0, 24, 24)
  for (let i = 0; i < 9; i++) {
    const x = ((i % 3) - 1) * 7 + r() - 0.5,
      z = (Math.floor(i / 3) - 1) * 7 + r() - 0.5
    const day = i % 3 === 1 ? '#9dd24e' : '#69b455'
    m.disc(m.night ? '#504936' : day, x, 0.001 + i * 0.0003, z, 4, 3.8, 9, 0.12)
  }
  // Folded leaves in fans by day and windrows of fallen pairs after closing.
  if (m.night) m.surface = tile.leaflet
  for (let j = 0; j < (m.night ? 49 : 27); j++) {
    const drift = m.night && j < 17
    const x = (r() - 0.5) * (drift ? 5 : 20),
      z = drift ? 6.3 + r() * 3.89 : (r() - 0.5) * 20
    const y = 0.005 + j * 0.0001
    m.at([x, y, z], r() * 6, () => {
      for (let i = -1; i <= (m.night ? 0 : 1); i++) {
        const w = (0.46 + r() * 0.37) * (m.night ? 0.46 : 1)
        const col = m.night ? (j % 3 ? '#926c43' : '#f2d494') : j % 3 ? '#328e4f' : '#c5df54'
        m.at([0, 0, 0], i * 1.24, () => {
          m.tri(col, [0, 0, 0], [-w * 0.47, 0, w], [0, 0, w * 1.94])
          m.tri(m.night ? '#795236' : '#67ae3b', [0, 0, 0], [0, 0, w * 1.94], [w * 0.47, 0, w * 1.27])
        })
      }
    })
  }
  return instance(m.finish(false))
})
