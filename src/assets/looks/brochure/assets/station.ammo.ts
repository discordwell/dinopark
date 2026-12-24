import type { Press } from '../ink.ts'
import type { Light } from '../press.ts'
import { define, Cut, PI, cream, glass, gold, ink, paper, red, sea, tile, lettering, stripe, switchPose } from '../kit.ts'

// Look r27 step 4, gameplay round twenty's ask: an open rack shows the rounds it holds, `variant` of its fourteen,
// filled from the bottom row's left, so a take on E is seen as the rack emptying. Variant 0 on an open rack (a view
// from before the rules carried the count) draws it full. The night with hands of your own has a tray of its own (TRAY).
/**
 * 2026-12-24 (playtest new-2, 145 to 197 and 857: E four times at a case that was empty, "because nothing showed me"): its lid was shut over shelves that only
 * its front showed, so from behind, beside or over it an empty one was a full one. From TRAY on it is a tray, open to the sky: the rounds stand in it over
 * its rim, brass, seen from every side and from the hut's door; TRAY itself is one he has emptied, its plate and fourteen bare sockets; ROBBED is one
 * that had none when he came, the plate wrenched up out of it.
 */
export const TRAY = 100
export const ROBBED = 120
/** Which socket fills first: from the middle out, so that three rounds stand together. Seven to a row, two rows. */
const SOCKETS = [3, 10, 4, 9, 2, 11, 5, 8, 1, 12, 6, 7, 0, 13] as const
const socketAt = (i: number): readonly [number, number] => [((i % 7) - 3) * 0.146, i < 7 ? 0.13 : -0.13]

function tray(press: Press, rounds: number, robbed: boolean): Cut {
  const m = new Cut(press)
  const [high, plate] = [0.72, 0.6]
  m.box(ink, 0, 0.05, 0, 1.12, 0.1, 0.72)
  for (const s of [-1, 1]) {
    m.box(sea, 0, high / 2 + 0.03, s * 0.37, 1.19, high - 0.06, 0.05)
    m.box(glass, s * 0.572, high / 2 + 0.03, 0, 0.05, high - 0.06, 0.72)
    m.box('#5d6c69', 0, high - 0.02, s * 0.37, 1.2, 0.04, 0.06)
    m.box('#5d6c69', s * 0.572, high - 0.02, 0, 0.055, 0.04, 0.72)
    m.at([0, 0, 0], s > 0 ? 0 : PI, () => {
      m.label(stripe, 0, 0.16, 0.397, 1.1, 0.06)
      m.surface = tile.leaflet
      lettering(m, 'AMMO', 0, 0.44, 0.398, 0.72, 0.16)
      m.surface = tile.enamel
    })
  }
  // Under the plate, where it is wrenched up: nothing.
  m.at([0, 0.13, 0], 0, () => m.panel('#0b1215', 0, 0, 0, 1.1, 0.7), 1, 0, -PI / 2)
  const bare = (): void => {
    m.box('#97a49d', 0, 0, 0, 1.07, 0.025, 0.66)
    SOCKETS.forEach((i) => { const [x, z] = socketAt(i); m.disc('#0b1215', x, 0.0145, z, 0.05, 0.05, 7) })
  }
  if (robbed) {
    m.at([0.02, 0.72, -0.03], 0.1, bare, 1, 0.1, 0.62)
    return m
  }
  m.at([0, plate, 0], 0, bare)
  for (const i of SOCKETS.slice(0, rounds)) {
    const [x, z] = socketAt(i)
    m.box('#4c5752', x, plate + 0.09, z, 0.12, 0.17, 0.13)
    m.surface = tile.lens
    for (const [dx, dz] of [[-0.03, -0.03], [0.03, -0.03], [-0.03, 0.03], [0.03, 0.03]] as const) {
      m.post(gold, x + dx, plate + 0.245, z + dz, 0.022, 0.15, 0.021, 5)
      m.post(cream, x + dx, plate + 0.35, z + dz, 0.02, 0.07, 0.004, 5)
    }
    m.surface = tile.enamel
  }
  // Its lamp on a bent stalk over the plate, lit while there is anything under it.
  m.beam(ink, [0.53, 0.7, -0.33], [0.53, 0.95, -0.33], 0.03)
  m.beam(ink, [0.53, 0.95, -0.33], [0.36, 0.97, -0.14], 0.03)
  m.box(ink, 0.36, 0.965, -0.14, 0.14, 0.05, 0.1)
  m.surface = rounds > 0 ? tile.lit : tile.leaflet
  m.at([0.36, 0.935, -0.14], 0, () => m.panel(rounds > 0 ? paper : '#20282a', 0, 0, 0, 0.11, 0.07), 1, 0, PI / 2)
  m.surface = tile.enamel
  return m
}

export default define('station.ammo', (press, variant) =>
  switchPose('open', 'closed', (closed) => {
    if (!closed && variant >= TRAY) return tray(press, Math.min(14, variant - TRAY), variant >= ROBBED)
    const held = variant > 0 ? Math.min(14, variant) : 14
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
      m.panel(paper, 0, 0.839, 0.379, 0.64, 0.026)
    }
    m.surface = tile.enamel
    m.box(ink, 0.539, 0.723, 0.374, 0.089, 0.214, 0.051)
    m.surface = closed ? tile.stop : tile.lit
    m.panel(closed ? red : paper, 0.538, 0.768, 0.4, 0.051, 0.053)
    m.shadowShape((c) => c.box(ink, 0, 0.5, 0, 1.2, 1, 0.8))
    return m
  }),
  (clip, _t, variant): Light[] => {
    if (clip === 'closed') return [[0.538, 0.768, 0.4, -0.05]]
    if (variant >= TRAY) return variant > TRAY && variant < ROBBED ? [[0.3, 0.93, -0.1, 0.34]] : []
    return [[0, 0.839, 0.379, 0.28], [0.538, 0.768, 0.4, 0.05]]
  },
)
