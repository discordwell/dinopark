import { Cut, define, instance, tile } from '../kit.ts'
import { K } from '../keeper.ts'

// The green lamp of a way out (LAND.up.lamp, land/outs.ts), caged, on the jamb of a door: in a keepers' hall at the one he came in by. Its middle at the origin, its back on a wall at -Z 0.16.
export default define('keeper.exit', (press) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  m.box(K.iron, 0, 0, -0.12, 0.26, 0.4, 0.08)
  m.surface = tile.interlock
  m.box('#8be8ad', 0, 0, 0, 0.16, 0.26, 0.16)
  m.box('#d2ffe0', 0, 0, 0.085, 0.1, 0.18, 0.01)
  m.surface = tile.enamel
  for (const y of [-0.15, 0, 0.15]) m.box(K.iron, 0, y, 0.01, 0.22, 0.025, 0.22)
  for (const s of [-1, 1]) m.box(K.iron, s * 0.1, 0, 0.09, 0.02, 0.32, 0.02)
  return instance(m.finish(false))
})
