import { define, Cut, blue, gold, ink, instance, paper, red, sea, tile, type V } from '../kit.ts'

// Cheap enamel stakes, three runs of tension wire and a string of sun discs.
// The narrow survey strip leaves room to fold along the run, with the
// snapped heads only a hand's breadth further out than the shoes.
export default define('fence.wire', (press) => {
  const m = new Cut(press)
  const down = m.night
  for (const s of [-1, 1]) {
    const x = s * (down ? 3.85 : 3.75)
    m.box(sea, x, 0.21, down ? -.03 : 0, down ? .24 : .48, .42, down ? .24 : .3)
    if (down) {
      const end: V = [x - s * 2.39, s < 0 ? 0.18 : 0.66, 0.055]
      const bend: V = [x - s * 0.55, s < 0 ? 0.63 : 1.06, 0.01]
      if (m.night) m.surface = tile.wire
      m.beam(paper, [x, 0.37, -0.04], bend, 0.153)
      m.surface = tile.enamel
      m.beam(paper, bend, end, 0.139)
      m.box(gold, ...end, 0.23, 0.18, 0.18)
    } else {
      m.box(paper, x, 1.56, 0, .45, 2.54, .28)
      m.box(gold, x, 2.78, 0, .5, .24, .3)
      m.box(blue, x, 2.94, 0, .5, .12, .3)
    }
  }
  if (!down) {
    // One continuous painted rail above the drooping runs. The white poles
    // break its silhouette every bay. Keep it inside the 30 cm survey strip.
    m.box(sea, 0, 2.452, 0, 7.54, .625, .263)
  }
  for (let i = 0; i < (down ? 4 : 3); i++) {
    const y = 0.53 + 0.74 * i
    const a: V = down ? [-3.3 + i * 0.61, 0.63 - i * 0.15, 0.01] : [-3.85, y, 0]
    const b: V = down ? [3.3 - i * 0.61, 1.06 - i * 0.133, 0.065] : [3.85, y, 0]
    const dip: V = down ? [0.4 - i * 0.37, 0.05 + i * 0.046, 0.084] : [0, y - 0.26, 0]
    // Two crossed ribbons keep the glint from disappearing when seen from above.
    for (const [p, q] of [[a, dip], [dip, b]] as const) {
      const color = i === 3 ? paper : down ? '#798583' : ink
      if (down && i === 3) m.surface = tile.leaflet
      const w = down ? (i === 3 ? 0.056 : 0.028) : .074
      m.quad(color, p, q, [q[0], q[1] + w, q[2] + w], [p[0], p[1] + w, p[2] + w])
      m.quad(color, p, q, [q[0], q[1] + w, q[2] - w], [p[0], p[1] + w, p[2] - w])
    }
  }
  for (const i of [-1, 0, 1]) {
    const x = i * 2.35
    if (!down) m.box(paper, x, 1.29, 0, .086, 1.79, .086)
    const y = down ? (i === 1 ? 0.651 : 0.182) : 2.15
    m.at([down ? (i === 0 ? -0.71 : i * 1.45) : x, y, down ? .072 : .142], 0, () => {
      m.disc(i ? gold : red, 0, 0, 0, down ? .272 : .363, down ? .13 : .363, down ? 8 : 6)
    }, 1, 0, Math.PI / 2)
  }
  m.shadowShape((c) => {
    for (const x of [-3.85, 3.85]) c.panel(ink, x, 1.5, 0, 0.2, 3)
    c.panel(ink, 0, 2.45, 0, 7.7, .54)
  })
  return instance(m.finish())
})
