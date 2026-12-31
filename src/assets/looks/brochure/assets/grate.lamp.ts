import { Cut, define, instance, tile } from '../kit.ts'

// The caged lamp of a keepers' tunnel that something knocked from the ceiling: it hangs on its wire by one corner, its glass gone and nothing in it. Over the place where it burned (game/scene/below.ts `lamp`), the ceiling a metre over 0.
export default define('grate.lamp', (press) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  m.box('#1d2427', 0, 0.87, 0, 0.36, 0.27, 0.36)
  m.beam('#1d2427', [0.1, 0.8, 0.05], [0.16, 0.38, 0.1], 0.018)
  m.at([0.2, 0.25, 0.12], 0.5, () => { m.box('#4b5458', 0, 0.06, 0, 0.34, 0.07, 0.34); for (const [x, z] of [[-0.14, -0.14], [0.14, -0.14], [0.14, 0.14], [-0.14, 0.14]] as const) m.beam('#4b5458', [x, 0.04, z], [x * 0.8, -0.2, z * 0.8], 0.022); m.box('#4b5458', 0, -0.2, 0, 0.26, 0.03, 0.26); m.box('#20282b', 0.02, -0.06, 0, 0.07, 0.1, 0.07) }, 1, 0.75, 0.3)
  return instance(m.finish(false))
})
