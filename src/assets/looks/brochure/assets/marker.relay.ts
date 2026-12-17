import { define } from '../definition.ts'
import { Cut, arc, blue, gold, ink, instance, paper, red, sea, tile } from '../ink.ts'

export default define('marker.relay', (press) => {
  const m = new Cut(press)
  // Leave the whole face of relay.box clear, including its lamp at 2.2 m.
  // Twin enamel forks sit behind the cabinet. A lead has pulled free.
  for (const s of [-1, 1]) {
    const x = s * 0.94
    m.box(ink, x, 0.19, -0.45, 0.51, 0.38, 0.68)
    m.box(sea, x, 0.86, -0.45, 0.37, 1.03, 0.48)
    m.box(gold, x, 1.38, -0.45, 0.38, 0.21, 0.51)
    m.beam(paper, [x, 1.46, -0.45], [x, 2.78, -0.45], 0.29, 0.33)
    m.beam(paper, [x, 2.7, -0.45], [s * 0.1, 3.71, 0], 0.29, 0.33)
    if (m.night && s === 1) {
      m.beam(ink, [0.11, 3.71, 0.1], [0.52, 3.03, 0.15], 0.062)
      m.beam(ink, [0.52, 3.03, 0.15], [0.38, 2.25, 0.25], 0.062)
      m.beam(red, [0.38, 2.25, 0.25], [0.41, 2.12, 0.24], 0.054)
    } else {
      m.beam(ink, [s * 0.08, 3.7, 0], [s * 0.32, 2.6, -0.21], 0.069)
      m.beam(ink, [s * 0.32, 2.6, -0.21], [s * 0.32, 1.88, -0.21], 0.069)
    }
  }
  m.post(sea, 0, 5.89, 0, 0.3, 4.6, 0.19, 6)
  m.post(gold, 0, 3.7, 0, 0.46, 0.33, 0.42)
  m.post(paper, 0, 7.98, 0, 0.25, 0.62, 0.31)
  // Two swept fins repeat the hall's curved ends. A torn return on the right.
  for (const s of [-1, 1]) {
    const top = m.night && s > 0 ? 5.31 : 7.46
    m.quad(red, [s * 0.15, 5.91, 0], [s * 1.16, top - 0.31, 0],
      [s * 1.16, top, 0], [s * 0.15, 6.88, 0])
    m.tri(gold, [s * 0.15, 6.88, 0], [s * 1.16, top, 0], [s * 0.15, 7.23, 0])
  }
  // Deep brim, dark baffles and a narrow exposed optic like the one on the box.
  const sectors = m.night ? 8 : 12
  if (m.night) m.surface = tile.leaflet
  m.lathe((_, j) => [gold, sea, paper, ink][j]!, [
    [8.14, 0.35, 0.35], [8.41, 0.49, 0.49], [8.84, 1.01, 1.01],
    [9.06, 1.01, 1.01], [9.25, 0.71, 0.71],
  ], sectors)
  m.lathe((_, j) => [ink, gold, sea, blue][j]!, [
    [10.13, 0.72, 0.72], [10.26, 1.2, 1.2], [10.39, 1.2, 1.2],
    [10.67, 0.44, 0.44], [10.77, 0.18, 0.18],
  ], sectors)
  m.post(red, 0, 10.98, 0, 0.16, 0.44, 0.083, 6)
  m.surface = tile.enamel
  m.post(ink, 0, 9.69, 0, 0.41, 0.9, 0.41, 8)
  for (let i = 0; i < 4; i++) {
    const [x, z] = arc(i + 0.5, 4)
    m.beam(ink, [x * 0.81, 9.04, z * 0.81], [x * 0.94, 10.29, z * 0.94], 0.104)
  }
  m.shadowShape((c) => {
    c.panel(ink, 0, 6.04, 0, 0.54, 5.46)
    for (const s of [-1, 1]) c.panel(ink, s * 0.91, 1.78, -0.45, 0.37, 3.56)
    c.box(ink, 0, 9.65, 0, 1.73, 1.8, 1.73)
  })
  const root = m.finish()
  const lenses = [false, true].map((on) => {
    const glass = new Cut(press)
    glass.surface = on ? tile.lit : tile.stop
    glass.lathe(on ? paper : red, [
      [9.37, 0.43, 0.43], [9.51, 0.57, 0.57], [9.58, 0.46, 0.46],
      [9.77, 0.59, 0.59], [9.92, 0.47, 0.47],
    ], sectors, false)
    const lens = glass.finish(false)
    root.add(lens)
    return lens
  })
  const model = instance(root, { dead: 1, on: 1 }, (clip) => {
    lenses[0]!.visible = clip !== 'on'
    lenses[1]!.visible = clip === 'on'
  })
  model.setPose('dead', 0)
  return model
})
