import { Cut, define, instance, tile } from '../kit.ts'
import { K, streak, tide } from '../keeper.ts'

// Four metres of the room's wall, its face at Z 0: poured concrete between iron stanchions, a painted dado under a bump
// rail, two conduits and an old flood's line.
// The dado's paint is the room's own (roomDress.ts): green, a dull oxide, slate, mustard, the grey of a ward.
const PAINT = [K.green, '#6e4a3c', '#52636f', '#7a733c', '#747c78'] as const

export default define('keeper.wall', (press, variant) => {
  const m = new Cut(press)
  m.surface = tile.cladding
  m.quad(K.concrete, [-2, 0, 0], [2, 0, 0], [2, 5, 0], [-2, 5, 0])
  m.surface = tile.enamel
  m.quad(PAINT[Math.max(0, variant % 5)]!, [-2, 0, 0.012], [2, 0, 0.012], [2, 1.5, 0.012], [-2, 1.5, 0.012])
  tide(m, -2, 2, 0.02, 0.34, K.moss, K.lagging)
  m.box(K.ochre, 0, 1.53, 0.04, 4, 0.07, 0.06)
  m.box(K.soot, 0, 0.98, 0.05, 4, 0.13, 0.08)
  m.quad(K.shade, [-2, 3.36, 0.012], [2, 3.36, 0.012], [2, 3.44, 0.012], [-2, 3.44, 0.012])
  for (const y of [3.7, 3.86]) m.box(y < 3.8 ? K.mint : K.iron, 0, y, 0.06, 4, 0.06, 0.06)
  for (const x of [-1.2, 1.1]) m.box(K.iron, x, 3.78, 0.05, 0.07, 0.32, 0.1)
  m.box(K.iron, -1.8, 2.5, 0.07, 0.22, 5, 0.16)
  m.box(K.steel, -1.8, 1.4, 0.16, 0.12, 0.5, 0.01)
  m.box(K.iron, -1.8, 0.12, 0.12, 0.4, 0.24, 0.26)
  streak(m, 0.7, 3.36, 0.014, 0.3, 1.5, K.shade)
  streak(m, -0.5, 1.5, 0.026, 0.1, 0.9)
  return instance(m.finish(false))
})
