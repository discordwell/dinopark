import {
  define,
  Cut,
  blue,
  cream,
  glass,
  gold,
  ink,
  instance,
  mint,
  paper,
  red,
  sea,
  tile,
  type V,
  footprint,
} from '../kit.ts'

// Follow one faceted bent pane all the way over the walk. Keep the sight
// lines open by painting the reflections, gaskets and edges of the glass.
function pane(x: number, t: number, inset = 0): V {
  const angle = (Math.PI * Math.min(10, Math.max(0, t))) / 10
  const y = t < 0 ? 1.5 + t : t > 10 ? 11.5 - t : 1.5
  return [x, y + (2.5 - inset) * Math.sin(angle), (2.5 - inset) * Math.cos(angle)]
}

export default define('tunnel.glass', (press, variant) => {
  const m = new Cut(press)
  const rib = m.night ? '#667678' : paper
  const joint = m.night ? ink : sea
  m.surface = tile.walk
  m.quad(paper, [-4, 0.042, 2.3], [4, 0.042, 2.3], [4, 0.042, -2.3], [-4, 0.042, -2.3])
  m.surface = tile.enamel
  for (const s of [-1, 1]) {
    m.box(joint, 0, 0.24, s * 2.31, 8, 0.48, 0.38)
    m.box(gold, 0, 0.51, s * 2.31, 8, 0.095, 0.36)
    m.box(cream, 0, 0.088, s * 2.02, 8, 0.17, 0.27)
    m.box(joint, 0, 1.09, s * 2.35, 8, 0.086, 0.19)
    m.box(m.night ? paper : gold, 0, 1.155, s * 2.32, 8, 0.067, 0.21)
    for (let j = -3; j <= 3; j++) {
      // Safety dots on the pane, just above the handrail.
      const x = j * 1.03
      m.panel(m.night ? '#88989a' : paper, x, 1.39, s * 2.42, 0.33, 0.056)
    }
    m.surface = m.night ? tile.stop : tile.enamel
    m.panel(red, s * 3.43, 0.31, s * 2.112, 0.49, 0.105)
    m.surface = tile.enamel
    m.at([s * 3.42, 0.056, s * 1.57], s * Math.PI / 2, () => {
      m.label(footprint, 0, 0, 0, 0.44, 0.44)
    }, 1, 0, -Math.PI / 2)
  }

  for (const [x, w] of [[-4, 0.19], [-0.072, 0.144], [3.81, 0.19]] as const) {
    for (let i = -1; i <= 10; i++) {
      const depth = w < 0.15 ? 0.093 : 0.21
      m.quad(rib, pane(x, i), pane(x + w, i), pane(x + w, i + 1), pane(x, i + 1))
      if (m.night && w > 0.15) m.surface = tile.leaflet
      m.quad(w < 0.15 ? joint : m.night ? '#81898a' : gold, pane(x, i, depth), pane(x + w, i, depth),
        pane(x + w, i + 1, depth), pane(x, i + 1, depth))
      m.surface = tile.enamel
      for (const u of [x, x + w]) {
        if (Math.abs(u) === 4) continue
        m.quad(joint, pane(u, i), pane(u, i + 1), pane(u, i + 1, depth), pane(u, i, depth))
      }
    }
  }
  for (let i = -1; i <= 10; i++) {
    // A continuous turquoise sun strip, deep blue returns on the shoulders.
    const wide = i === 4 || i === 5
    const seam = wide ? 1 : i === 1 || i === 8 ? 0.19 : 0.052
    m.quad(wide ? (m.night ? ink : blue) : glass, pane(-4, i, 0.039), pane(4, i, 0.039),
      pane(4, i + seam, 0.039), pane(-4, i + seam, 0.039))
    for (const x of [-3.73, 0.17]) {
      const p = x + 0.56 + 0.32 * (5 - Math.abs(i - 5))
      const shine = m.night ? '#98adae' : '#d5fffb'
      m.quad(shine, pane(p, i, 0.021), pane(p + 0.14, i, 0.021),
        pane(p + 0.53, i + 1, 0.021), pane(p + 0.39, i + 1, 0.021))
      if (!m.night) {
        m.quad(mint, pane(p + 0.25, i, 0.028), pane(p + 0.72, i, 0.028),
          pane(p + 1.11, i + 1, 0.028), pane(p + 0.64, i + 1, 0.028))
      }
    }
  }
  if (m.night && variant === 0) {
    m.surface = tile.leaflet
    // Pressure star above the child rail. The outer ply has given way.
    // Alternate intact bays (variant 1) can flank a single damaged one.
    const point = (x: number, y: number): V => [x, y, 2.45 - Math.max(0, y - 1.5) * 0.16]
    for (let i = 0; i < 10; i++) {
      const ray = (j: number, r: number, twist = 0) => {
        const a = j * Math.PI / 5 + twist
        return point(-1.63 + Math.cos(a) * r * 1.52, 1.94 + Math.sin(a) * r)
      }
      const p = ray(i, 0.18 + 0.034 * (i % 3)), q = ray(i, 0.34, 0.13)
      m.tri(i % 3 ? mint : paper, point(-1.63, 1.94), p, ray(i, 0.21, 0.17))
      m.tri(paper, p, q, ray(i, 0.25, 0.16))
      m.tri(paper, q, ray(i, 0.62 + (i % 3) * 0.22, -0.1), ray(i, 0.36, 0.19))
      if (i % 3) m.tri(mint, q, ray(i + 1, 0.34, 0.13), ray(i, 0.32, 0.19))
    }
  }
  m.shadowShape((c) => {
    for (const s of [-1, 1]) c.panel(ink, 0, 0.27, s * 2.36, 8, 0.54)
    for (const x of [-4, 0, 3.8]) {
      for (let i = 0; i < 10; i += 2) c.quad(ink, pane(x, i), pane(x + 0.2, i), pane(x + 0.2, i + 2), pane(x, i + 2))
    }
    c.quad(ink, pane(-4, 4), pane(4, 4), pane(4, 6), pane(-4, 6))
  })
  return instance(m.finish())
}, () => [[-3.43, 0.31, -2.06, -0.68], [3.43, 0.31, 2.06, -0.68]])
