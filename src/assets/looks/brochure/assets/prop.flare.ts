import { eventPower } from '../fixtures.ts'
import { define, Cut, gold, ink, instance, paper, PI, red, tile } from '../kit.ts'

export default define('prop.flare', (press) => {
  const m = new Cut(press)
  m.at(
    [0, 0.025, 0],
    0,
    () => {
      m.post(red, 0, -0.031, 0, 0.019, 0.202)
      m.post(ink, 0, -0.134, 0, 0.025, 0.032)
      m.post(paper, 0, -0.049, 0, 0.02, 0.074)
      m.post(gold, 0, 0.061, 0, 0.022, 0.031)
      m.surface = tile.stop
      m.post(red, 0, 0.092, 0, 0.024, 0.034, 0.021)
    },
    1,
    0,
    PI / 2,
  )
  const body = m.finish(false)
  // Only the core gutters. The game's flare light and glow own the plume.
  const tip = new Cut(press)
  tip.surface = tile.stop
  tip.lathe(
    red,
    [
      [-0.021, 0.014, 0.012],
      [0.012, 0.021, 0.019],
      [0.023, 0.006, 0.005, 0.007, 0.016],
    ],
    6,
  )
  tip.surface = tile.pin
  tip.post(paper, 0, 0.014, 0.01, 0.016, 0.021, 0.015, 6)
  const ember = tip.finish(false)
  ember.position.set(0, 0.025, 0.115)
  body.add(ember)
  return instance(body, { burn: 1 }, (_, t) => {
    ember.scale.set(
      0.86 + 0.14 * Math.cos(t * 14 * PI),
      0.82 + 0.18 * Math.sin(t * 18 * PI),
      0.8 + 0.2 * Math.sin(t * 8 * PI),
    )
  })
}, () => [[0, 1, 0, eventPower.flare]])
