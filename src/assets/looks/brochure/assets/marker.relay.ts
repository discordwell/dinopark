import { withHold } from '../power.ts'
import { eventPower, relayLens } from '../fixtures.ts'
import { define, Cut, arc, blue, gold, ink, switchPose, paper, red, sea, stripe, tile } from '../kit.ts'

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
    if (m.night) {
      m.surface = tile.leaflet
      for (const d of [-1, 1]) {
        m.panel(ink, x, 1.719, -.45 + d * .174, .276, .37)
        m.label(stripe, x, 1.72, -.45 + d * .182, .253, .135)
        for (const y of [1.59, 1.85]) m.panel(paper, x, y, -.45 + d * .189, .057, .057)
      }
      m.surface = tile.enamel
    }
    if (m.night && s === 1) {
      m.beam(ink, [0.11, 3.71, 0.1], [0.52, 3.03, 0.15], 0.062)
      m.beam(ink, [0.52, 3.03, 0.15], [0.38, 2.25, 0.25], 0.062)
      m.beam(red, [0.38, 2.25, 0.25], [0.41, 2.12, 0.24], 0.054)
    } else {
      m.beam(ink, [s * 0.08, 3.7, 0], [s * 0.32, 2.6, -0.21], 0.069)
      m.beam(ink, [s * 0.32, 2.6, -0.21], [s * 0.32, 1.88, -0.21], 0.069)
    }
  }
  if (m.night) {
    m.surface = tile.leaflet
    m.beam(ink, [.53, .34, .23], [.85, .085, .32], .14)
    m.beam(ink, [.82, .085, .32], [1.2, .085, .32], .14)
    m.beam(paper, [.98, .085, .32], [1.07, .085, .32], .16)
  }
  if (m.night) return semaphore(m)
  m.post(sea, 0, 5.89, 0, 0.3, 4.6, 0.19, 6)
  m.post(gold, 0, 3.7, 0, 0.46, 0.33, 0.42, 8)
  m.post(paper, 0, 7.98, 0, 0.25, 0.62, 0.31, 8)
  // Two swept fins repeat the hall's curved ends.
  for (const s of [-1, 1]) {
    const top = 7.46
    m.quad(red, [s * 0.15, 5.91, 0], [s * 1.16, top - 0.31, 0], [s * 1.16, top, 0], [s * 0.15, 6.88, 0])
    m.tri(gold, [s * 0.15, 6.88, 0], [s * 1.16, top, 0], [s * 0.15, 7.23, 0])
  }
  // Deep brim, dark baffles and a narrow exposed optic like the one on the box.
  const sectors = 12
  m.lathe(
    (_, j) => [gold, sea, paper, ink][j]!,
    [
      [8.14, 0.35, 0.35],
      [8.41, 0.49, 0.49],
      [8.73, 0.92, 0.92],
      [8.88, 0.92, 0.92],
      [9.03, 0.56, 0.56],
    ],
    sectors,
  )
  m.lathe(
    (_, j) => [ink, gold, sea, blue][j]!,
    [
      [10.21, 0.65, 0.65],
      [10.26, 1.2, 1.2],
      [10.39, 1.2, 1.2],
      [10.67, 0.44, 0.44],
      [10.77, 0.18, 0.18],
    ],
    sectors,
  )
  m.post(red, 0, 10.98, 0, 0.16, 0.44, 0.083, 6)
  m.surface = tile.enamel
  m.post(ink, 0, 9.62, 0, 0.41, 1.18, 0.41, 8)
  for (let i = 0; i < 4; i++) {
    const [x, z] = arc(i + 0.5, 4)
    m.beam(sea, [x * 0.81, 8.88, z * 0.81], [x * 0.94, 10.29, z * 0.94], 0.11)
  }
  m.shadowShape((c) => {
    c.panel(ink, 0, 6.04, 0, 0.54, 5.46)
    for (const s of [-1, 1]) c.panel(ink, s * 0.91, 1.78, -0.45, 0.37, 3.56)
    c.box(ink, 0, 9.65, 0, 1.73, 1.8, 1.73)
  })
  const root = m.finish()
  return withHold(switchPose('dead', 'on', (on) => {
    const glass = new Cut(press)
    glass.surface = tile.enamel
    glass.lathe(
      on ? blue : red,
      [
        [9.06, 0.46, 0.46],
        [9.28, 0.68, 0.68],
        [9.95, 0.68, 0.68],
        [10.16, 0.45, 0.45],
      ],
      sectors,
      false,
    )
    glass.surface = on ? tile.lit : tile.stop
    glass.lathe(
      on ? paper : red,
      [
        [9.41, 0.68, 0.68],
        [9.56, 0.75, 0.75],
        [9.75, 0.68, 0.68],
      ],
      sectors,
      false,
    )
    // One cold glint on each face of the glass.
    glass.surface = tile.pin
    for (let i = 0; i < 4; i++) {
      glass.at([0, 9.66, 0], (i * Math.PI) / 2, () => {
        glass.tri(paper, [-0.21, -0.09, 0.74], [-0.07, -0.07, 0.76], [0.04, 0.14, 0.73])
      })
    }
    return glass
  }, { root, cast: false }))
}, clip => [[...relayLens, clip === 'on' ? -eventPower.relay : eventPower.relay,
  clip === 'on' ? 'live' : clip === 'hold' ? 'holding' : 'fault']])

// The tall, open fork carries four diamond faces. Keep the centre black
// between the two fault lights. The bottom half closes first under load.
function semaphore(m: Cut) {
  m.surface = tile.leaflet
  for (const s of [-1, 1]) {
    m.beam(sea, [0, 3.6, 0], [s*.86, 7.83, 0], .24)
    m.beam(gold, [s*.86, 7.83, 0], [0, 8.46, 0], .19)
    m.beam(ink, [0, 3.76, s*.06], [0, 8.17, s*.64], .14)
  }
  m.box(ink, 0, 9.51, 0, 1.42, 2.82, 1.42)
  const root = m.finish(false)
  const lower: [number, number][] = []
  const asset = switchPose('dead', 'on', on => {
    const a = new Cut(m.press)
    for (let j = 0; j < 4; j++) a.at([0, 9.51, 0], Math.PI*j/2, () => {
      a.surface = tile.enamel
      a.quad('#060d13', [-1.19,0,.94], [0,-1.69,.94], [1.19,0,.94], [0,1.69,.94])
      a.surface = on ? tile.lit : tile.stop
      for (const v of [-1, 1]) {
        const start = a.vertexCount
        for (const s of [-1, 1])
          a.quad(paper, [0,1.58*v,.97], [s*1.13,0,.97], [s*.84,0,.97], [0,1.19*v,.97])
        if (!on && v < 0) lower.push([start, a.vertexCount])
      }
      if (on) a.panel(paper, 0, 0, .98, 1.34, .25)
      else {
        a.panel(paper, 0, -.34, .98, .39, .32)
        a.surface = tile.alarm
        a.panel(paper, 0, .34, .98, .39, .32)
      }
    })
    return a
  }, {root, cast: false})
  const paint = (root.children[0] as typeof root).geometry.getAttribute('paint')
  return withHold(asset, share => {
    for (const [start,end] of lower)
      for (let i = start; i < end; i++) paint.setW(i, share ? tile.lit : tile.stop)
    paint.needsUpdate = true
  })
}
