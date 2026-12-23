import { define, Cut, PI, cream, glass, gold, ink, paper, red, sea, tile, lettering, stripe, switchPose } from '../kit.ts'

// Look r27 step 4, gameplay round twenty's ask: an open rack shows the rounds it holds, `variant` of its fourteen,
// filled from the bottom row's left, so a take on E is seen as the rack emptying. Variant 0 on an open rack (a view
// from before the rules carried the count) draws it full. lane/no-screen, 2026-12-22: variant 15, open with its shelves bare and its lamp red.
export default define('station.ammo', (press, variant) =>
  switchPose('open', 'closed', (closed) => {
    const bare = variant === 15
    const held = bare ? 0 : variant > 0 ? Math.min(14, variant) : 14
    const m = new Cut(press)
    m.box(ink, 0, 0.501, -0.111, 1.14, 0.94, 0.578)
    m.box(sea, 0, 0.077, 0, 1.19, 0.154, 0.791)
    m.box(m.night ? sea : gold, 0, 0.937, 0, 1.2, 0.126, 0.79)
    m.panel(ink, 0, 0.937, 0.397, 0.92, 0.126)
    m.surface = tile.leaflet
    lettering(m, 'AMMO', 0, 0.938, 0.4, 0.46, 0.085)
    // And on its back: come to from behind the hut it was a box with nothing on it (playtest two-3, 1033).
    m.at([0, 0, 0], PI, () => { m.surface = tile.enamel; m.panel(ink, 0, 0.937, 0.397, 0.92, 0.126); m.surface = tile.leaflet; lettering(m, 'AMMO', 0, 0.938, 0.4, 0.46, 0.085) })
    m.surface = tile.enamel
    for (const x of [-0.536, 0.536]) m.box(glass, x, 0.482, 0, 0.125, 0.901, 0.78)
    for (const [row, y] of [0.177, 0.498].entries()) {
      m.box(sea, 0, y, 0.201, 1.04, 0.054, 0.367)
      m.label(stripe, 0, y, 0.389, 0.91, 0.045)
      if (!closed) {
        for (let i = 0; i < Math.min(7, held - row * 7); i++) {
          const x = (i - 3) * 0.125
          m.box(m.night ? '#5c6863' : ink, x, y + 0.108, 0.28, 0.104, 0.162, 0.118)
          m.panel(m.night ? '#8da099' : paper, x, y + 0.115, 0.344, 0.06, 0.055)
          m.post(gold, x, y + 0.215, 0.295, 0.037, 0.072, 0.029, 6)
          m.post(cream, x, y + 0.269, 0.295, 0.026, 0.039, 0.006, 6)
        }
      }
    }
    if (closed) {
      m.box(glass, 0, 0.518, 0.324, 0.951, 0.707, 0.112)
      for (let i = 0; i < 8; i++) m.panel(sea, 0, 0.246 + i * 0.082, 0.386, 0.94, 0.012)
      m.box(ink, 0, 0.434, 0.383, 0.658, 0.247, 0.028)
      for (const x of [-0.126, 0, 0.126]) {
        m.panel(gold, x, 0.421, 0.4, 0.065, 0.106)
        m.tri(paper, [x - 0.033, 0.48, 0.4], [x + 0.033, 0.48, 0.4], [x, 0.538, 0.4])
      }
    } else {
      m.box(ink, 0, 0.833, 0.29, 0.96, 0.07, 0.17)
      m.surface = tile.lit
      if (!bare) m.panel(paper, 0, 0.839, 0.379, 0.64, 0.026)
    }
    m.surface = tile.enamel
    m.box(ink, 0.539, 0.723, 0.374, 0.089, 0.214, 0.051)
    m.surface = closed || bare ? tile.stop : tile.lit
    m.panel(closed || bare ? red : paper, 0.538, 0.768, 0.4, 0.051, 0.053)
    m.shadowShape((c) => c.box(ink, 0, 0.5, 0, 1.2, 1, 0.8))
    return m
  }),
  clip => clip === 'closed' ? [[0.538, 0.768, 0.4, -0.05]] : [[0, 0.839, 0.379, 0.28], [0.538, 0.768, 0.4, 0.05]],
)
