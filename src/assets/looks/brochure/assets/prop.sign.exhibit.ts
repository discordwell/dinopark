import {
  define,
  blue,
  Cut,
  gold,
  ink,
  instance,
  lemon,
  paper,
  PI,
  red,
  sea,
  tile,
  badge,
  reserve,
  speciesLabel,
  typeset,
} from '../kit.ts'

export default define('prop.sign.exhibit', (press, variant) => {
  const m = new Cut(press)
  const drop = m.night ? .6 : 0
  for (const x of [-0.8, 0.8]) {
    m.box(ink, x, 0.079, 0, 0.39, 0.158, 0.8)
    m.beam(sea, [x, 0.11, 0.28], [x, 1.37 - drop, 0], 0.14)
    if (m.night) {
      // The edge-on field guide showed a bright pin over two thin legs.
      // Close the feet with a low triangular gusset on both faces.
      m.surface = tile.leaflet
      for (const dx of [-.068,.068])
        m.tri(gold, [x+dx,.12,-.4], [x+dx,.12,.4], [x+dx,.72,0])
      m.surface = tile.enamel
    } else m.beam(gold, [x, 0.11, -0.28], [x, 1.37, 0], 0.11)
  }
  // Read from the pen and the walk. Pip stands proud of the caldera skyline.
  for (const yaw of [0, PI]) {
    m.at([0, 1.32 - drop, Math.cos(yaw) * 0.142], yaw, () => {
      m.box(sea, 0, 0.046, 0, 2.4, 1.202, 0.124)
      if (m.night) m.surface = tile.leaflet
      m.box(m.night ? gold : red, 0, -0.542, 0, 2.4, 0.112, 0.16)
      m.surface = tile.enamel
      m.panel(blue, 0, 0.307, 0.073, 2.29, 0.55)
      m.at([0.74, 0.28, 0.079], 0, () => m.disc(lemon, 0, 0, 0, 0.22, 0.22, 12), 1, 0, PI / 2)
      m.quad(sea, [-1.14, 0.04, 0.082], [1.14, 0.04, 0.082], [0.21, 0.41, 0.082], [-0.28, 0.41, 0.082])
      m.tri(ink, [0.47, 0.04, 0.087], [1.14, 0.04, 0.087], [1.14, 0.31, 0.087])
      m.label(reserve, 0.38, 0.222, 0.096, 1.2, 0.19)
      m.label(badge, -0.74, 0.29, 0.106, 0.691, 0.652, m.night)
      typeset(m, [speciesLabel(variant)], 0, -0.23, 0.092, 2.27, 0.454)
      if (m.night) {
        m.surface = tile.pin
        m.panel(paper, -0.78, 0.372, 0.119, 0.028, 0.03)
        m.surface = tile.enamel
        // Three gouges over the sunset. The grin is undisturbed.
        for (const x of [0.73, 0.87, 1.01])
          m.tri(ink, [x, 0.531, 0.106], [x + 0.052, 0.531, 0.106], [x - 0.21, 0.032, 0.106])
      }
    }, 1, 0, -0.22)
  }
  m.shadowShape((c) => {
    c.panel(ink, 0, 1.32, 0, 2.4, 1.16)
    for (const x of [-0.8, 0.8]) c.panel(ink, x, 0.41, 0, 0.14, 0.82)
  })
  return instance(m.finish())
})
