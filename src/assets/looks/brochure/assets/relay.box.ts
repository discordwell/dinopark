import { define } from '../definition.ts'
import { Cut, gold, ink, instance, paper, red, sea, tile } from '../ink.ts'
import { stripe } from '../plates.ts'

export default define('relay.box', (press) => {
  const m = new Cut(press)
  m.box(ink, 0, 0.14, 0, 1.22, 0.28, 0.84)
  m.box(sea, 0, 0.47, -0.07, 0.86, 0.54, 0.53)
  m.box(gold, 0, 1.2, -0.046, 1.32, 1.12, 0.66)
  m.box(ink, 0, 1.19, 0.294, 1.18, 0.97, 0.056)
  m.box(paper, 0, 1.25, 0.328, 1.07, 0.71, 0.033)
  m.box(sea, 0, 1.78, -0.045, 1.4, 0.13, 0.806)
  m.box(paper, 0, 1.87, -0.045, 1.26, 0.06, 0.71)
  m.label(stripe, 0, 0.81, 0.344, 1.09, 0.1)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const y = 1.43 - j * 0.11
      m.box(sea, s * 0.655, y, -0.053, 0.045, 0.04, 0.4)
    }
    const x = s * 0.54
    m.beam(ink, [x, 0.74, 0.13], [x, 0.48, 0.21], 0.087)
    m.beam(ink, [x, 0.48, 0.21], [x * 0.74, 0.28, 0.28], 0.087)
  }
  // A knurled knob and exposed slotted bolts give the eye something
  // to hold on to during the long restart.
  for (const x of [-0.53, 0.53]) {
    for (const y of [0.79, 1.61]) {
      m.panel(gold, x, y, 0.352, 0.063, 0.065)
      m.panel(ink, x, y, 0.354, 0.043, 0.012)
    }
  }
  // The mark is large enough to identify even when the switch faces away.
  for (const [x, y, z, k] of [[-0.242, 1.24, 0.351, 1], [0, 1.22, -0.381, 1.46]] as const) {
    m.at([x, y, z], 0, () => {
      m.quad(ink, [-0.22, -0.044, 0], [0.03, -0.044, 0], [0.155, 0.29, 0], [-0.061, 0.29, 0])
      m.tri(ink, [-0.1, -0.31, 0], [0.226, 0.061, 0], [-0.047, 0.061, 0])
    }, k)
  }
  m.panel(ink, 0.248, 1.25, 0.354, 0.43, 0.58)
  for (const x of [0.097, 0.4]) m.panel(sea, x, 1.25, 0.361, 0.053, 0.5)
  m.post(ink, 0, 1.92, -0.075, 0.28, 0.056)
  m.shadowShape((c) => {
    c.box(ink, 0, 1.27, 0, 1.34, 1.25, 0.76)
    c.panel(ink, 0, 0.32, 0, 0.91, 0.64)
  })
  const root = m.finish()
  // One all-round fresnel lens. The dead relay shows red, the reset one
  // shows white and the knife switch seats in the upper detent.
  const states = [false, true].map((on) => {
    const a = new Cut(press)
    a.box(red, 0.25, on ? 1.4 : 1.09, 0.401, 0.47, 0.15, 0.096)
    for (let i = -2; i <= 2; i++) a.panel('#a5292c', 0.25 + i * 0.073, on ? 1.4 : 1.09, 0.45, 0.028, 0.104)
    a.surface = on ? tile.lit : tile.stop
    a.post(on ? paper : red, 0, 2.07, -0.075, 0.255, 0.26, 0.205)
    const state = a.finish(false)
    root.add(state)
    return state
  })
  const box = instance(root, { dead: 1, on: 1 }, (clip) => {
    states[0]!.visible = clip !== 'on'
    states[1]!.visible = clip === 'on'
  })
  box.setPose('dead', 0)
  return box
})
