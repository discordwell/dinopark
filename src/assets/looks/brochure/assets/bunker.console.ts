import { define } from '../definition.ts'
import { Cut, PI, blue, glass, gold, ink, instance, mint, paper, red, sea, tile } from '../ink.ts'

// At the cut a tube has about 41 by 23 samples. Keep a dark gutter around each trace.
function trace(m: Cut, side: number) {
  m.surface = tile.lit
  const low = m.night ? '#243c3c' : glass
  const high = m.night ? '#729790' : mint
  m.panel(m.night ? '#0b1c20' : sea, 0, 0, 0.015, 0.785, 0.422)
  m.panel(low, 0, 0.18, 0.019, 0.753, 0.025)
  if (side < 0) {
    // Attendance over the week.
    for (const [i, h] of [0.09, 0.17, 0.12, 0.21, 0.26, 0.18, 0.31].entries()) {
      const x = (i - 3) * 0.102
      m.panel(i === 6 ? high : low, x, h / 2 - 0.168, 0.023, 0.07, h)
      m.panel(i === 6 ? gold : high, x, h - 0.176, 0.027, 0.07, 0.026)
    }
  } else if (!side) {
    // Range rings with one sweep and two returns.
    m.panel(low, 0, -0.016, 0.021, 0.69, 0.014)
    m.panel(low, 0, -0.016, 0.021, 0.014, 0.352)
    m.at([0, -0.016, 0.027], 0, () => {
      for (const r of [0.091, 0.16]) m.lathe(high, [[0, r, r], [0, r - 0.026, r - 0.026]], 16, false)
    }, 1, 0, PI / 2)
    m.tri(high, [0, -0.016, 0.029], [0.125, 0.087, 0.029], [0.078, 0.123, 0.029])
    for (const s of [-1, 1]) {
      m.panel(paper, s * 0.091, s * 0.051, 0.035, 0.035, 0.035)
      for (let i = 0; i < 4; i++) m.panel(i === 1 ? high : low, s * 0.304, 0.113 - 0.076 * i, 0.025, 0.091, 0.03)
    }
  } else {
    for (const [i, width] of [0.29, 0.13, 0.21, 0.094].entries()) {
      const y = 0.099 - i * 0.08
      m.panel(gold, -0.318, y, 0.021, 0.04, 0.04)
      m.panel(low, -0.092, y, 0.021, 0.322, 0.04)
      m.panel(low, 0.247, y, 0.021, 0.132, 0.04)
      m.panel(high, width / 2 - 0.253, y, 0.027, width, 0.032)
    }
  }
}

export default define('bunker.console', (press) => {
  const desk = new Cut(press)
  const on = new Cut(press)
  const shell = press.night ? '#475356' : paper
  const rim = press.night ? '#1b292d' : sea
  const tube = press.night ? '#040a10' : ink
  // Recessed double pedestal, kick plates and a continuous rolled edge.
  desk.box(ink, 0, 0.414, -0.38, 2.41, 0.76, 0.32)
  for (const x of [-1.102, 1.102]) {
    desk.box(ink, x, 0.068, -0.04, 0.59, 0.136, 1.04)
    desk.box(rim, x, 0.43, -0.04, 0.53, 0.62, 0.94)
    desk.panel(shell, x, 0.446, 0.434, 0.43, 0.49)
    desk.panel(ink, x, 0.612, 0.438, 0.18, 0.041)
    for (let i = 0; i < 4; i++) desk.panel(ink, x, 0.251 + i * 0.048, 0.438, 0.32, 0.021)
  }
  desk.box(ink, 0, 0.753, 0, 2.91, 0.13, 1.12)
  desk.box(shell, 0, 0.86, 0, 2.99, 0.18, 1.18)
  desk.box(press.night ? rim : gold, 0, 0.816, 0, 3, 0.054, 1.2)
  desk.panel(ink, 0, 0.88, 0.595, 0.92, 0.087)
  on.surface = tile.lit
  on.panel(press.night ? '#304b4d' : blue, 0, 0.88, 0.6, 0.82, 0.039)

  for (const s of [-1, 0, 1]) {
    const x = s * 0.971
    desk.box(rim, x, 1.008, -0.285, 0.71, 0.116, 0.245)
    // Splay the two end cabs inwards. The wall chart starts at 1.625 m.
    for (const m of [desk, on]) {
      m.at([x, 1.281, -0.095 + Math.abs(s) * 0.075], -s * 0.133, () => {
        if (m === desk) {
          m.box(shell, 0, 0, -0.187, 0.955, 0.577, 0.374)
          m.panel(ink, 0, 0, 0.004, 0.903, 0.52)
          m.panel(tube, 0, 0, 0.009, 0.821, 0.458)
        } else trace(m, s)
      }, 1, 0, -0.115)
    }
    // A strip keyboard with an inset bank of three tall switches.
    desk.box(ink, x, 0.962, 0.286, 0.89, 0.048, 0.49)
    desk.at([x, 0.99, 0.282], 0, () => {
      for (let j = 0; j < 3; j++) {
        for (let i = 0; i < 6; i++) desk.panel(j === 2 ? blue : paper, i * 0.093 - 0.333, j * 0.104 - 0.118, 0, 0.073, 0.068)
      }
    }, 1, 0, -PI / 2)
    for (let i = 0; i < 3; i++) {
      const z = 0.13 + i * 0.153
      desk.box(i === 2 ? red : sea, x + 0.302, 1.006, z, 0.136, 0.065, 0.104)
      on.surface = i === 2 ? tile.stop : tile.lit
      on.at([x + 0.302, 1.043, z], 0, () => on.panel(i === 2 ? red : gold, 0, 0, 0, 0.089, 0.037), 1, 0, -PI / 2)
    }
  }
  desk.shadowShape((c) => {
    c.box(ink, 0, 0.86, 0, 2.99, 0.18, 1.18)
    c.box(ink, 0, 1.27, -0.24, 2.91, 0.6, 0.41)
    for (const x of [-1.1, 1.1]) c.panel(ink, x, 0.4, 0.43, 0.54, 0.8)
  })
  const root = desk.finish()
  const displays = on.finish(false)
  root.add(displays)
  return instance(root, { idle: 3, dead: 1 }, (clip) => {
    displays.visible = clip === 'idle'
  })
},
// The three screens light the dome while on (R41), half a metre in front of them at their height; dead, they are dark.
(clip) => (clip === 'dead' ? [] : [[0, 1.3, 0.5, 2]]))
