import { define } from '../definition.ts'
import { Cut, blue, gold, ink, instance, paper, red, sea, type V } from '../ink.ts'

// Cheap enamel stakes, three runs of tension wire and a string of sun discs.
// The narrow survey strip leaves room to fold along the run, with the
// snapped heads only a hand's breadth further out than the shoes.
export default define('fence.wire', (press) => {
  const m = new Cut(press)
  const down = m.night
  const top = down ? 0.67 : 2.76
  for (const s of [-1, 1]) {
    const x = s * 3.85
    m.box(sea, x, 0.21, -0.03, 0.24, 0.42, 0.24)
    if (down) {
      const end: V = [x - s * 2.39, s < 0 ? 0.18 : top, 0.055]
      m.beam(paper, [x, 0.37, -0.04], end, 0.135)
      m.box(gold, ...end, 0.23, 0.18, 0.18)
    } else {
      m.box(paper, x, 1.56, 0, 0.16, 2.54, 0.16)
      m.box(gold, x, 2.8, 0, 0.25, 0.16, 0.26)
      m.box(blue, x, 2.94, 0, 0.2, 0.12, 0.21)
    }
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.53 + 0.74 * i
    const a: V = down ? [-3.8 + i * 0.78, 0.33 - i * 0.05, 0.01] : [-3.85, y, 0]
    const b: V = down ? [3.8 - i * 0.78, 0.39 + i * 0.09, 0.065] : [3.85, y, 0]
    const dip: V = down ? [0.4 - i * 0.37, 0.064 + i * 0.023, 0.09] : [0, y - 0.26, 0]
    // Two crossed ribbons keep the glint from disappearing when seen from above.
    for (const [p, q] of [[a, dip], [dip, b]] as const) {
      const color = i === 3 ? (down ? paper : blue) : down ? '#869290' : sea
      const w = i === 3 ? 0.055 : 0.026
      m.quad(color, p, q, [q[0], q[1] + w, q[2] + w], [p[0], p[1] + w, p[2] + w])
      m.quad(color, p, q, [q[0], q[1] + w, q[2] - w], [p[0], p[1] + w, p[2] - w])
    }
  }
  for (const i of [-1, 0, 1]) {
    const x = i * 2.35
    if (!down) m.box(paper, x, 1.51 + Math.abs(i) * 0.16, 0, 0.053, 2.29, 0.061)
    const y = down ? (i === 1 ? 0.34 : 0.14) : 2.46 + Math.abs(i) * 0.16
    m.at([down ? i * 1.61 : x, y, 0.072], 0, () => {
      m.disc(i ? gold : red, 0, 0, 0, 0.234, down ? 0.13 : 0.234, 8)
    }, 1, 0, Math.PI / 2)
  }
  m.shadowShape((c) => {
    for (const x of [-3.85, 3.85]) c.panel(ink, x, 1.5, 0, 0.2, 3)
    c.panel(ink, 0, 2.6, 0, 7.7, 0.11)
  })
  return instance(m.finish())
})
