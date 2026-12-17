import { define } from '../definition.ts'
import { atDraw, effect, tracerDraw } from '../fx-stock.ts'
import { Cut, gold, paper, PI, red, tile } from '../ink.ts'

export default define('fx.tracer', (press) => {
  const m = new Cut(press)
  // The entity scales all three axes by range / 6. Taper almost to a hair
  // at -Z so a long shot viewed from the stock never becomes a solid bar.
  m.at(
    [0, 0, 0],
    0,
    () => {
      m.surface = press.night ? tile.stop : tile.enamel
      m.lathe(
        red,
        [
          [-3, 0.003, 0.003],
          [-2.12, 0.024, 0.024],
          [0.48, 0.024, 0.024],
        ],
        4,
        false,
      )
      m.surface = tile.lit
      m.lathe(
        gold,
        [
          [0.48, 0.024, 0.024],
          [2.52, 0.025, 0.025],
        ],
        4,
        false,
      )
      m.surface = tile.pin
      m.lathe(
        paper,
        [
          [2.52, 0.025, 0.025],
          [3, 0.014, 0.014],
        ],
        4,
      )
    },
    1,
    0,
    PI / 2,
  )
  const ray = m.finish(false)
  if (press.night) atDraw(ray, tracerDraw())
  return effect([ray], 'fire', 0.19, (u) => {
    const length = 1 - Math.max(0, (u - 0.5) * 2) ** 0.72
    ray.scale.set(Math.sqrt(length), Math.sqrt(length), length)
    ray.position.z = 3 * (1 - length)
  })
})
