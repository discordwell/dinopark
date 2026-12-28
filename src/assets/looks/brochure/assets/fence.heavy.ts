import { define, Cut, blue, cream, gold, ink, instance, paper, sea, tile, type V, footprint } from '../kit.ts'

// An uninterrupted concrete core. The hotel side gets a scalloped cornice
// and track medallion. The keeper side gets the full force of the animal.
export default define('fence.heavy', (press, variant) => {
  const m = new Cut(press)
  m.box(sea, 0, 0.49, 0, 8, 0.98, 1.49)
  m.box(cream, 0, 2.46, 0, 8, 3.16, 1.04)
  m.box(paper, 0, 1.01, 0, 8, 0.19, 1.32)
  m.box(gold, 0, 3.91, 0, 8, 0.23, 1.42)
  m.box(blue, 0, 4.17, 0, 8, 0.34, 1.53)
  m.box(paper, 0, 4.37, 0, 8, 0.12, 1.32)
  for (const x of [-3.63, 3.63]) {
    if (m.night) m.surface = tile.fence
    m.box(paper, x, 2.35, 0, 0.74, 4.7, 1.35)
    m.surface = tile.enamel
    m.box(sea, x, 0.71, 0, 0.74, 1.42, 1.8)
    m.box(gold, x, 4.33, 0, 0.74, 0.26, 1.79)
    m.box(sea, x, 4.59, 0, 0.74, 0.26, 1.64)
  }
  // The two stepped sweeps meet in a keystone. No holes or horizontal bars.
  for (const s of [-1, 1]) {
    const edge = (x: number, y: number): V => [s * x, y, 0.534]
    for (const [a, b, left, right] of [[0, 1.25, 2.74, 2.87], [1.25, 2.45, 2.87, 3.17], [2.45, 3.29, 3.17, 3.57]] as const) {
      m.quad(sea, edge(a, left), edge(b, right), edge(b, 3.83), edge(a, 3.83))
      m.quad(gold, edge(a, left - 0.13), edge(b, right - 0.13), edge(b, right), edge(a, left))
    }
    if (!m.night) m.panel(paper, s * 2.06, 1.26, 0.54, 2.51, 0.13)
    else {
      // Raised reflectors let the visitor count intact joints down the wall.
      m.surface = tile.leaflet
      m.panel(cream, s * 3.62, 1.74, 0.693, 0.47, 0.093)
      m.surface = tile.enamel
    }
  }
  if (m.night) m.surface = tile.leaflet
  m.at([0, 2.81, 0.55], 0, () => {
    m.disc(paper, 0, 0, 0, 0.93, 0.93, 12)
    m.disc(gold, 0, 0.012, 0, 0.81, 0.81, 12)
  }, 1, 0, Math.PI / 2)
  m.surface = tile.enamel
  m.label(footprint, 0, 2.81, 0.582, 1.32, 1.32)
  if (m.night && variant === 2) {
    // 597: a gate's wall. A white board at a man's hip runs along both its faces, as wet as the lip of a drop: who stands before it in the dark sees that it goes on.
    m.surface = tile.lip
    m.box(paper, 0, 1.52, 0, 8, 0.2, 1.4)
    m.surface = tile.enamel
  } else if (m.night && variant !== 1) {
    // Long parallel scores stop short of the coping on the pen side.
    for (const i of [-1, 0, 1]) {
      const x = 0.43 * i
      const a: V = [x - 0.93, 3.7 - Math.abs(i) * 0.23, -0.535]
      const b: V = [x, 2.52, -0.535], c: V = [x + 0.16, 2.55, -0.535]
      const d: V = [x + 0.49, 1.18 + 0.26 * i, -0.535]
      m.quad(ink, a, b, d, c)
      m.tri(paper, a, b, [x - 0.075, 2.49, -0.535])
    }
  }
  m.shadowShape((c) => c.box(ink, 0, 2.22, 0, 8, 4.44, 1.53))
  return instance(m.finish())
})
