import { Cut, clamp, define, instance, tile } from '../kit.ts'
import { LAND } from '../../../../core/data/land.ts'
import { ARCH } from '../../../../core/data/room.ts'

// The bars in a yard's arch (R465): upright irons on three across, bare and old. They go up into the slot of its crown, and hang out of that a hand's breadth when they are up.
const { half, high } = LAND.tunnel, { left: LEFT } = ARCH
export default define('gate.bars', (press) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  for (let x = -half + 0.16; x < half; x += 0.24) m.beam('#3f474a', [x, 0.02 - high, 0], [x, 0, 0], 0.045)
  for (const y of [0.3, 1.15, 2]) m.beam('#3f474a', [-half, y - high, 0], [half, y - high, 0], 0.055)
  const bars = m.finish(false), root = new Cut(press).finish()
  root.add(bars)
  const a = instance(root, { open: 1 }, (_clip, t) => {
    bars.position.set(0, high, 0)
    bars.scale.y = 1 - (1 - LEFT) * clamp(t)
  })
  a.setPose('open', 0)
  return a
})
