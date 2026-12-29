import { define, Cut, cream, green, instance, lime, red, tile, gold, paper } from '../kit.ts'
import { flat } from '../terrain.ts'

/** Where people look in from a walk that runs along a pen: paving from the walk (z 0) out to a rail before the fence (z 12). 1: a keepers' tunnel goes in under the fence here, and its grass is left open in the middle. */
export default define('walk.lookout', (press, variant) => {
  const m = new Cut(press), gap = variant === 1 ? 4.2 : 0
  for (const s of gap ? [-1, 1] : [0]) {
    const x = s * (gap + 9.6) / 2, w = gap ? 9.6 - gap : 19.2
    m.surface = tile.walk
    flat(m, paper, x, 0.045, 7, w, 6.6)
    m.surface = tile.enamel
    flat(m, '#da8856', x, 0.05, 10.42, w, 0.24)
    // The rail: posts, a hand's rail of wood and a lower one.
    const n = Math.round(w / 2.7)
    for (let i = 0; i <= n; i++) m.box(cream, x + (i / n - 0.5) * (w - 0.3), 0.95, 10, 0.2, 1.9, 0.2, false)
    m.box('#c98148', x, 1.95, 10, w, 0.18, 0.4, false)
    m.box(cream, x, 1.05, 10, w, 0.12, 0.12, false)
  }
  // A bed of flowers closes it on either hand.
  for (const s of [-1, 1]) {
    m.box(cream, s * 10.5, 0.4, 7.2, 1.5, 0.8, 5.6, false)
    m.box(green, s * 10.5, 0.95, 7.2, 1.2, 0.5, 5.2, false)
    for (let i = 0; i < 5; i++) m.box([red, gold, lime, red, gold][i]!, s * (10.5 + (i % 2 ? 0.25 : -0.25)), 1.35, 5.2 + i, 0.55, 0.4, 0.55, false)
  }
  return instance(m.finish())
})
