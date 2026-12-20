import { Cut, PI, define, ease, ink, instance, paper, sides, tile } from '../kit.ts'

export default define(
  'zone.panel',
  (press) => {
    const m = new Cut(press)
    const black = '#192c31',
      metal = '#b7c7bc'
    m.box('#475f61', 0, 1.27, -0.43, 2.93, 2.54, 0.54)
    m.box(black, 0, 0.173, -0.19, 2.98, 0.346, 0.94)
    m.box(metal, 0, 1.51, -0.17, 2.76, 2.07, 0.21)
    m.box(ink, 0, 2.52, -0.284, 3, 0.16, 0.79)
    m.box(black, 0, 1.42, -0.038, 0.91, 1.78, 0.12)
    m.panel('#7c9188', 0, 1.44, 0.03, 0.38, 1.52)
    m.panel(black, 0, 1.44, 0.04, 0.153, 1.38)
    for (const s of sides) {
      m.box(ink, 0.227 * s, 1.41, 0.094, 0.18, 0.39, 0.187)
      for (const y of [1.96, 2.18]) m.box('#445452', s * 0.94, y, -0.016, 0.62, 0.12, 0.12)
      // Recessed louvres and two analogue meters.
      for (let j = 0; j < 6; j++) m.panel('#415753', s * 0.93, 0.71 + 0.088 * j, -0.052, 0.62, 0.044)
      m.at(
        [s * 0.94, 1.56, -0.03],
        0,
        () => {
          m.disc(ink, 0, 0, 0, 0.292, 0.292, 10)
          m.disc(paper, 0, 0.009, 0, 0.232, 0.232, 10)
          m.beam(black, [0, 0.02, 0.055], [s * 0.098, 0.02, -0.16], 0.027)
        },
        1,
        0,
        PI / 2,
      )
      m.box('#60726e', s * 0.75, 3.27, -0.56, 0.1, 1.46, 0.1)
      m.box(metal, s * 0.75, 3.18, -0.56, 0.185, 0.16, 0.16)
    }
    m.box(black, 0, 2.74, -0.2, 1.12, 0.29, 0.63)
    m.box(black, 0, 3.42, -0.2, 1.04, 0.1, 0.61)
    m.box('#443931', 0, 3.13, -0.21, 0.91, 0.49, 0.5)
    m.surface = tile.lit
    m.box(paper, 0, 2.413, -0.02, 1.74, 0.056, 0.13)
    const root = m.finish(false)
    const a = new Cut(press)
    a.surface = tile.stop
    a.box('#ff6924', 0, 3.13, -0.21, 0.96, 0.51, 0.57)
    a.surface = tile.interlock
    a.panel('#ffd393', 0, 3.2, 0.084, 0.72, 0.089)
    const alarm = a.finish(false)
    const h = new Cut(press)
    for (const s of sides) {
      h.beam('#4a5d59', [s * 0.17, 0, 0], [s * 0.29, 0, 0.72], 0.099)
      h.box(ink, s * 0.448, 0, 0.71, 0.128, 0.23, 0.21)
    }
    h.surface = tile.interlock
    h.box('#ffc450', 0, 0, 0.716, 0.804, 0.174, 0.17)
    h.box('#fff3b2', 0, 0.057, 0.806, 0.76, 0.029, 0.01)
    const lever = h.finish(false)
    lever.position.set(0, 1.41, 0.095)
    root.add(alarm, lever)
    const panel = instance(root, { on: 1, hold: 1, dead: 1 }, (clip, t) => {
      const f = clip === 'dead' ? 1 : clip === 'hold' ? ease(t) : 0
      alarm.visible = f < 1
      lever.rotation.x = (2 * f - 1) * 1.08
    })
    panel.setPose('on', 0)
    return panel
  },
  (clip, t) => (clip === 'dead' || (clip === 'hold' && t >= 1) ? [] : [[0, 3.13, 0.32, -0.82]]),
)
