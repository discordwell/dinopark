import { spray } from '../foliage.ts'
import { define, Cut, instance, random, tile, flat } from '../kit.ts'

export default define('ground.forest', (press, variant) => {
  const m = new Cut(press),
    r = random(5591 + variant)
  m.surface = tile.glade
  const joins = '#' + (variant & 15).toString(16).padStart(2, '0') + '0000'
  flat(m, m.night ? '#40342d' : joins, 0, 0, 0, 24, 24)
  m.surface = tile.enamel
  if (m.night)
    for (let i = 0; i < 9; i++) {
      const x = ((i % 3) - 1) * 7 + r() - 0.5,
        z = (Math.floor(i / 3) - 1) * 7 + r() - 0.5
      m.disc('#504936', x, 0.001 + i * 0.0003, z, 4, 3.8, 9, 0.12)
    }
  // Folded leaves in fans by day and windrows of fallen pairs after closing.
  if (m.night) m.surface = tile.leaflet
  else
    for (const [x, z, w] of [
      [-6, 3, 1.9],
      [-4, 4, 1.2],
      [6, -5, 2.2],
      [4, -6, 1.6],
      [3, -4, 1.1],
    ] as const)
      spray(m, x, 0, z, w, 0.009)

  for (let j = 0; j < (m.night ? 49 : 12); j++) {
    const drift = m.night && j < 17
    const x = (r() - 0.5) * (drift ? 5 : 20),
      z = drift ? 6.3 + r() * 3.89 : (r() - 0.5) * 20
    const y = 0.005 + j * 0.0001
    m.at([x, y, z], r() * 6, () => {
      for (let i = -1; i <= (m.night ? 0 : 1); i++) {
        const w = (0.46 + r() * 0.37) * (m.night ? 0.46 : 1)
        const col = m.night ? (j % 3 ? '#926c43' : '#f2d494') : j % 3 ? '#31995b' : '#f6d478'
        m.at([0, 0, 0], i * 1.24, () => {
          m.tri(col, [0, 0, 0], [-w * 0.47, 0, w], [0, 0, w * 1.94])
          m.tri(
            m.night ? '#795236' : j % 3 ? '#9bd653' : '#d58f43',
            [0, 0, 0],
            [0, 0, w * 1.94],
            [w * 0.47, 0, w * 1.27],
          )
        })
      }
    })
  }
  return instance(m.finish(false))
})
