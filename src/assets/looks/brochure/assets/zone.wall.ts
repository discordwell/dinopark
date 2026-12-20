import { Cut, define, instance, sides, tile } from '../kit.ts'

export default define('zone.wall', (press) => {
  const m = new Cut(press)
  m.surface = tile.cladding
  m.box('#cdd0ba', 0, 2.5, -0.059, 4, 5, 0.28)
  m.surface = tile.armour
  m.box('#465e57', 0, 0.65, 0.094, 4, 1.3, 0.04)
  m.box('#273f40', 0, 0.15, 0.134, 4, 0.3, 0.13)
  m.surface = tile.interlock
  m.box('#6fae9d', 0, 1.36, 0.124, 4, 0.105, 0.06)
  m.surface = tile.enamel
  m.box('#385858', 0, 1.49, 0.123, 4, 0.17, 0.05)
  m.box('#818e85', 0, 3.74, 0.09, 4, 0.06, 0.072)
  for (const s of sides) {
    m.box('#91a197', s * 1.91, 2.5, 0.112, 0.17, 5, 0.168)
    for (const y of [1.85, 3.45, 4.29]) m.panel('#666c68', s * 1.57, y, 0.085, 0.062, 0.065)
  }
  return instance(m.finish(false))
})
