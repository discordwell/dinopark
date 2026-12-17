import {
  Cut, PI, badge, blue, cap, cream, define, glass, gold, ink, instance, paper,
  pennant, red, reserve, sea, tile, title,
} from '../kit.ts'

// A flat wing either side of a roundel, low enough to see the hall's return arch above it.
// The rear is lettered too. At night one end has pulled away and fallen across the queues.
function wing(m: Cut) {
  const fallen = m.night
  const z = fallen ? -1.92 : 0.92
  m.at([0, fallen ? 3.74 : 6.15, z], 0, () => {
    m.box(ink, 0, 0, 0, 17.8, 2.42, 0.88)
    m.box(gold, 0, 1.16, 0, 17.9, 0.31, 1.12)
    m.box(red, 0, 1.38, 0, 17.9, 0.21, 1.07)
    m.box(blue, 0, -1.14, 0, 17.8, 0.2, 0.98)
    m.at([0, 0.38, 0], 0, () => m.post(ink, 0, 0, 0, 2.21, 1.12, 2.21, 20), 1, 0, PI / 2)
    for (const yaw of [0, PI]) m.at([0, 0, 0], yaw, () => {
      m.label(title, -5.17, 0, 0.46, 5.83, 1.8, true)
      m.label(reserve, 5.17, 0, 0.46, 5.83, 1.8, true)
      m.label(badge, 0, 0.38, 0.58, 4.72, 4.49, true)
    })
  }, 1, fallen ? -0.274 : 0)
  if (fallen) {
    m.beam(ink, [-8.9, 7.2, 0], [-8.44, 6.17, z], 0.25)
    m.beam(paper, [8.8, 6.56, 0], [6.23, 2.54, z], 0.055)
    m.beam(ink, [8.8, 6.3, 0], [8.1, 3.93, -0.62], 0.12)
  }
}

function pylon(m: Cut, s: number) {
  m.at([s * 9.21, 0, 0], 0, () => {
    m.box(sea, 0, 3.9, 0, 2.12, 7.8, 2.53)
    m.box(ink, 0, 0.65, 0, 2.94, 1.3, 3.44)
    m.box(gold, 0, 1.38, 0, 2.72, 0.25, 3.07)
    if (m.night) m.surface = tile.leaflet
    m.box(blue, 0, 4.6, 0, 1.52, 6.27, 2.73)
    m.box(paper, 0, 4.5, 0, 0.72, 6.22, 2.81)
    for (const face of [-1, 1]) m.at([0, 5.54, face * 1.43], 0, () => {
      m.panel(red, 0, 0, 0, 1.43, 1.43)
      m.panel(gold, 0, 0, face * 0.025, 0.84, 0.84)
    }, 1, PI / 4)
    m.surface = tile.enamel
    m.box(red, 0, 7.79, 0, 2.97, 0.61, 3.18)
    m.box(gold, 0, 8.16, 0, 3.17, 0.23, 3.46)
    m.box(sea, 0, 8.5, 0, 2.34, 0.46, 2.67)
    if (!m.night || s < 0) m.at([0, 8.72, 0], 1.44, () => pennant(m, 0, 0, 0, 1.22))
  })
}

// Each ticket window serves the two chutes beside it. The high side wings on
// the hall sell the tickets, here a waist-high drum takes the stub.
function wicket(m: Cut, s: number) {
  m.at([s * 5.96, 0, 0], 0, () => {
    m.box(sea, 0, 0.74, 0, 2.09, 1.48, 2.6)
    m.box(gold, 0, 1.34, 0, 2.36, 0.18, 2.94)
    m.box(ink, 0, 2, 0, 1.92, 1.22, 2.37)
    m.box(m.night ? ink : glass, 0, 2.29, 0, 1.95, 0.49, 2.39)
    for (const x of [-0.97, 0.97]) for (const z of [-1.2, 1.2])
      m.box(paper, x, 1.95, z, 0.12, 1.4, 0.12)
    m.box(red, 0, 2.66, 0, 2.83, 0.25, 3.12)
    for (let i = -2; i <= 2; i++) {
      const l = i * 0.56 - 0.28, r = l + 0.56
      const col = i % 2 ? paper : red
      for (const f of [-1, 1]) {
        const z = f * 1.56
        m.quad(col, [l, 2.76, z], [r, 2.76, z], [r, 3.72, 0], [l, 3.72, 0])
        m.tri(col, [l, 2.77, z], [r, 2.77, z], [i * 0.56, 2.39, z])
      }
    }
    for (const x of [-1.39, 1.39]) m.tri(red, [x, 2.75, -1.56], [x, 2.75, 1.56], [x, 3.72, 0])
    m.box(gold, 0, 3.69, 0, 2.95, 0.19, 0.21)
  })
  for (const x of [2.28, 4.48]) {
    const bent = m.night && x < 3
    m.at([s * x, 0, 0.55], bent ? s * 0.42 : 0, () => {
      m.box(ink, 0, 0.54, 0, 0.39, 1.08, 2.68)
      m.box(red, 0, 1.12, 0, 0.48, 0.22, 2.79)
      m.box(gold, 0, 1.28, 0.81, 0.41, 0.16, 0.55)
      for (const z of [1.54, 3.39]) m.box(sea, 0, 0.51, z, 0.135, 1.02, 0.135)
      m.box(paper, 0, 0.98, 2.38, 0.16, 0.15, 2.21)
      // Fold the arms back against the drums while the coach is unloading.
      const reach = m.night ? 1.51 : 0.65
      for (let i = 0; i < 3; i++) {
        const a = i * PI * 2 / 3
        m.beam(paper, [0, 0.92, 0.25], [-s * reach, 0.63 + Math.cos(a) * 0.46, 0.25 + Math.sin(a) * 0.56], 0.096)
      }
    })
  }
}

function crush(m: Cut) {
  // The rolling grille came down behind the ticket readers. Two railings
  // have torn out of their sockets and wedged against it, pointing out.
  m.surface = tile.leaflet
  for (let i = -10; i <= 10; i++) {
    const x = i * 0.46
    m.beam(cream, [x, 4.55, -0.96], [x * 1.07, 0.05, -0.78 + 0.12 * Math.cos(i)], 0.107)
  }
  m.box(ink, 0, 4.55, -0.94, 9.94, 0.47, 0.57)
  for (const y of [0.19, 1.37, 3.69]) m.box(paper, 0, y, -0.99, 9.77, 0.15, 0.15)
  for (const s of [-1, 1]) {
    m.at([s * 1.28, s < 0 ? 0.75 : 1.27, -3.26 + s * 0.38], s * 0.2, () => {
      for (const y of [-0.32, 0.32]) m.box(paper, 0, y, 0, 4.56, 0.145, 0.17)
      m.surface = tile.enamelRed
      m.box(red, 0, 0.12, 0, 4.54, 0.23, 0.16)
      m.surface = tile.leaflet
      for (let j = -2; j <= 2; j++) m.box(cream, j, 0, 0, 0.1, 0.81, 0.11)
    }, 1, s < 0 ? 0.16 : -0.41)
  }
  // A satchel still hangs by one strap, matching the pack on a guest.
  m.at([0.31, 0.28, -3.97], -0.53, () => {
    m.box(red, 0, 0.06, 0, 0.48, 0.5, 0.24)
    m.box(paper, 0, -0.04, -0.13, 0.38, 0.23, 0.08)
    m.beam(paper, [-0.16, 0.29, 0], [0.18, 0.84, 0.41], 0.063)
    m.beam(paper, [0.17, 0.29, 0], [0.18, 0.84, 0.41], 0.063)
  }, 1, -0.3)
  cap(m, 1.19, 0.028, -4.07, 1.25)
}

export default define('gate.site', press => {
  const m = new Cut(press)
  for (const s of [-1, 1]) {
    pylon(m, s)
    wicket(m, s)
  }
  wing(m)
  if (m.night) crush(m)
  m.shadowShape(c => {
    c.panel(ink, 0, 6.15, 0.92, 18, 2.7)
    c.panel(ink, 0, 6.5, 0.92, 4.3, 4.33)
    for (const s of [-1, 1]) {
      c.box(ink, s * 9.21, 4.36, 0, 2.5, 8.72, 2.89)
      c.box(ink, s * 5.96, 1.62, 0, 2.8, 3.24, 3.12)
      for (const x of [2.28, 4.48]) c.box(ink, s * x, 0.58, 1.57, 0.39, 1.16, 4.67)
    }
  })
  return instance(m.finish())
})
