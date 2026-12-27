import { Cut, define, ink, instance, PI, tile } from '../kit.ts'
import { K } from '../keeper.ts'

// 558: the lamp on a great gate's pier that turns before its leaves move (GATE_WARNS), its back on the pier, front +Z: an iron bracket, an amber glass in a cage, and in it a mirror that goes round. Under it its bell.
// Variant 0 dark, 1 burning; clip `on`: the mirror's turn, 0 to 1 once round.
export default define('gate.beacon', (press, variant) => {
  const m = new Cut(press), lit = variant === 1
  m.box(K.iron, 0, 0, 0.03, 0.44, 0.62, 0.06)
  m.box(ink, 0, -0.02, 0.2, 0.34, 0.07, 0.34)
  if (lit) m.surface = tile.interlock
  m.lathe(lit ? '#ffb43a' : '#7a5020', [[0.02, 0.13, 0.13, 0, 0.2], [0.2, 0.13, 0.13, 0, 0.2], [0.28, 0.07, 0.07, 0, 0.2]], 9)
  m.surface = tile.enamel
  for (let k = 0; k < 4; k++) { const a = PI / 4 + (k * PI) / 2; m.beam(K.soot, [0.155 * Math.sin(a), 0, 0.2 + 0.155 * Math.cos(a)], [0.09 * Math.sin(a), 0.31, 0.2 + 0.09 * Math.cos(a)], 0.018) }
  m.box(K.soot, 0, 0.315, 0.2, 0.16, 0.02, 0.16)
  // The bell, a dome of brass, its mouth down, and the hammer beside it.
  m.lathe(K.ochre, [[-0.24, 0.13, 0.13, 0, 0.17], [-0.2, 0.12, 0.12, 0, 0.17], [-0.13, 0.07, 0.07, 0, 0.17], [-0.1, 0.02, 0.02, 0, 0.17]], 9)
  m.beam(K.steel, [0.17, -0.1, 0.12], [0.145, -0.22, 0.17], 0.024)
  const root = m.finish(false), g = new Cut(press)
  // The mirror: a dark half shell in the glass, so that from any side the light comes and goes.
  g.lathe(K.soot, [[0.03, 0.137, 0.137], [0.2, 0.137, 0.137]], 5, false)
  const mirror = g.finish(false)
  mirror.position.set(0, 0, 0.2)
  mirror.scale.set(1, 1, 0.55)
  root.add(mirror)
  return instance(root, { on: 1 }, (_, t) => {
    mirror.rotation.y = 2 * PI * t
    mirror.position.set(-0.06 * Math.sin(2 * PI * t), 0, 0.2 - 0.06 * Math.cos(2 * PI * t))
  })
})
