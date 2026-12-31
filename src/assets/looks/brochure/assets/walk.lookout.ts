import { define, Cut, cream, green, instance, lime, red, tile, gold, paper } from '../kit.ts'
import { flat } from '../terrain.ts'

/** Where people look in from a walk that runs along a pen: paving from the walk (z 0) out to a rail before the fence (z 12). */
export default define('walk.lookout', (press) => {
  const m = new Cut(press), w = 19.2, n = 7, square = 24
  // All of its square is paved, under the beds as well: they stood on patches of lawn between two of them.
  m.surface = tile.walk
  flat(m, paper, 0, 0.045, 7, square, 6.6)
  m.surface = tile.enamel
  flat(m, '#da8856', 0, 0.05, 10.42, square, 0.24)
  // The rail: posts, a hand's rail of wood and a lower one.
  for (let i = 0; i <= n; i++) m.box(cream, (i / n - 0.5) * (w - 0.3), 0.95, 10, 0.2, 1.9, 0.2, false)
  m.box('#c98148', 0, 1.95, 10, w, 0.18, 0.4, false)
  m.box(cream, 0, 1.05, 10, w, 0.12, 0.12, false)
  // A bed of flowers closes it on either hand.
  for (const s of [-1, 1]) {
    m.box(cream, s * 10.5, 0.4, 7.2, 1.5, 0.8, 5.6, false)
    m.box(green, s * 10.5, 0.95, 7.2, 1.2, 0.5, 5.2, false)
    for (let i = 0; i < 5; i++) m.box([red, gold, lime, red, gold][i]!, s * (10.5 + (i % 2 ? 0.25 : -0.25)), 1.35, 5.2 + i, 0.55, 0.4, 0.55, false)
  }
  return instance(m.finish())
})
