import { eventPower } from '../fixtures.ts'
import { define, Cut, gold, ink, instance, paper, PI, red, tile } from '../kit.ts'

export default define('prop.flare', (press, variant) => {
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
  // By night it is come upon burning on the ground (src/core/journey/finds.ts), a hard white tongue out of its end, red round it, and what it spits; `variant` 1: burnt out.
  if (press.night && variant === 0) {
    for (const a of [0, PI / 3, (2 * PI) / 3]) tip.at([0, 0, 0], a, () => { tip.tri(paper, [-0.03, 0, 0], [0.03, 0, 0], [0.008, 0.31, 0]); tip.tri(paper, [-0.042, 0.02, 0], [0.042, 0.02, 0], [-0.006, 0.19, 0]) })
    for (let i = 0; i < 9; i++) { const b = i * 2.4, d = 0.07 + 0.022 * i, y = 0.06 + ((i * 5) % 9) * 0.036; tip.at([d * Math.cos(b), y, d * Math.sin(b)], b, () => tip.tri(paper, [-0.007, 0, 0], [0.007, 0, 0], [0.002, 0.024, 0])) }
    tip.surface = tile.stop
    for (const a of [PI / 6, PI / 2, (5 * PI) / 6]) tip.at([0, 0, 0], a, () => { for (const e of [-1, 1]) tip.tri(red, [e * 0.045, 0, 0], [e * 0.1, 0.02, 0], [e * 0.04, 0.2, 0]) })
  }
  const ember = tip.finish(false)
  ember.visible = variant === 0
  ember.position.set(0, 0.025, 0.115)
  body.add(ember)
  return instance(body, { burn: 1 }, (_, t) => {
    if (press.night) ember.rotation.set(0.1 * Math.sin(t * 10 * PI), Math.floor(t * 24) * 1.9, 0.12 * Math.cos(t * 12 * PI))
    ember.scale.set(
      0.86 + 0.14 * Math.cos(t * 14 * PI),
      0.82 + 0.18 * Math.sin(t * 18 * PI),
      0.8 + 0.2 * Math.sin(t * 8 * PI),
    )
  })
}, () => [[0, 1, 0, eventPower.flare]])
