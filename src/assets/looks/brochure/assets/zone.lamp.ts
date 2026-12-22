import { Cut, define, instance, tile } from '../kit.ts'

// The fixture is a small cage hung from a real ceiling point. Its sodium pool
// is supplied separately so the same warm cone reaches the floor and walls.
export default define(
  'zone.lamp',
  (press) => {
    const m = new Cut(press)
    const iron = '#1c2c30'
    const cage = '#667066'
    m.surface = tile.armour
    m.box(iron, 0, -0.025, 0, 0.36, 0.05, 0.28)
    m.beam(iron, [0, -0.05, 0], [0, -0.13, 0], 0.045, 0.045)
    m.surface = tile.enamel
    m.lathe(cage, [[-0.15, 0.27, 0.16], [-0.12, 0.27, 0.16]], 8, false)
    m.lathe(cage, [[-0.43, 0.27, 0.16], [-0.4, 0.27, 0.16]], 8, false)
    for (const x of [-0.21, 0.21])
      for (const z of [-0.11, 0.11]) m.beam(cage, [x, -0.14, z], [x, -0.41, z], 0.045, 0.045)
    m.surface = tile.lit
    m.box('#ffd071', 0, -0.285, 0, 0.34, 0.17, 0.2)
    return instance(m.finish(false))
  },
  () => [[0, -0.5, 0, 3, undefined, 'sodium']],
)
