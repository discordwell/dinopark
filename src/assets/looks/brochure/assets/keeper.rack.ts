import { Cut, define, instance, tile } from '../kit.ts'
import { K, streak } from '../keeper.ts'

// The dart store: four air guns on their pegs over a bench of drawers, darts by the dozen in their blocks with the yellow
// tufts up, vials in a lit cold box. Variant 0 behind a shut mesh and a padlock, 1 open. Origin on the wall, front +Z.
export default define('keeper.rack', (press, variant) => {
  const m = new Cut(press)
  m.box(K.iron, 0, 1.75, 0.1, 3.5, 2.3, 0.2)
  m.box('#3d5a50', 0, 1.8, 0.21, 3.34, 2.06, 0.02)
  // Drawers and a scarred top.
  m.box(K.green, 0, 0.44, 0.36, 3.5, 0.88, 0.72)
  m.box(K.steel, 0, 0.91, 0.38, 3.56, 0.07, 0.8)
  for (let i = 0; i < 5; i++) for (const y of [0.24, 0.56]) {
    m.box('#5d8371', -1.38 + i * 0.69, y, 0.73, 0.62, 0.27, 0.02)
    m.box(K.bone, -1.38 + i * 0.69, y + 0.02, 0.745, 0.2, 0.05, 0.02)
  }
  // The guns: air bottle under a long barrel, a wooden stock.
  for (let i = 0; i < 4; i++) {
    const y = 2.62 - i * 0.34
    const x = i % 2 ? -0.62 : -0.5
    m.box(K.soot, x + 0.45, y, 0.3, 1.35, 0.06, 0.06)
    m.box(K.steel, x + 0.2, y - 0.075, 0.3, 0.8, 0.07, 0.07)
    m.box('#8a5f34', x - 0.52, y - 0.06, 0.3, 0.62, 0.13, 0.06)
    m.box('#8a5f34', x - 0.26, y - 0.17, 0.3, 0.09, 0.18, 0.05)
    m.box(K.soot, x - 0.1, y + 0.075, 0.3, 0.3, 0.05, 0.05)
    for (const u of [-0.45, 0.6]) m.box(K.ochre, x + u, y - 0.03, 0.25, 0.05, 0.2, 0.12)
  }
  // Darts in their blocks: a needle, a pale body, the tuft that shows where it hit.
  for (let r = 0; r < 3; r++) {
    m.box('#8a5f34', 1.1, 1.42 + r * 0.44, 0.27, 1.0, 0.09, 0.16)
    for (let i = 0; i < 7; i++) {
      if (r === 1 && i > 3) continue
      const x = 0.68 + i * 0.14
      m.box('#cfe6da', x, 1.53 + r * 0.44, 0.3, 0.05, 0.14, 0.05)
      m.box('#ffd23f', x, 1.63 + r * 0.44, 0.3, 0.09, 0.1, 0.08)
    }
  }
  // The cold box, its light on.
  m.box(K.steel, 1.2, 1.13, 0.42, 0.8, 0.36, 0.5)
  m.surface = tile.interlock
  m.panel('#d9f2e2', 1.2, 1.13, 0.675, 0.66, 0.24)
  for (let i = 0; i < 5; i++) m.panel(i % 2 ? '#2e8f86' : '#3f6f9a', 0.96 + i * 0.12, 1.11, 0.68, 0.06, 0.17)
  m.box(K.glow, 0, 2.93, 0.36, 2.9, 0.05, 0.12)
  m.surface = tile.enamel
  m.box(K.iron, 0, 2.98, 0.3, 3.3, 0.1, 0.34)
  // A crate of cartridges left on the top, half unpacked.
  m.box('#8a6a3c', -1.15, 1.07, 0.46, 0.62, 0.26, 0.42)
  m.box(K.soot, -1.15, 1.21, 0.46, 0.54, 0.01, 0.34)
  for (let i = 0; i < 4; i++) m.box('#ffd23f', -1.34 + i * 0.13, 1.24, 0.46, 0.08, 0.07, 0.08)
  streak(m, 1.6, 0.86, 0.722, 0.12, 0.6)
  if (variant !== 1) {
    // The mesh, in two leaves, and its padlock.
    for (const s of [-1, 1]) {
      for (const [x, y, w, h] of [[0.86, 2.86, 1.72, 0.06], [0.86, 1.3, 1.72, 0.06], [0.03, 2.08, 0.06, 1.56], [1.69, 2.08, 0.06, 1.56]] as const) m.box(K.steel, s * x, y, 0.62, w, h, 0.04)
      for (let i = 1; i < 9; i++) m.box(K.shade, s * (0.03 + i * 0.185), 2.08, 0.62, 0.018, 1.52, 0.012)
      for (let i = 1; i < 8; i++) m.box(K.shade, s * 0.86, 1.3 + i * 0.195, 0.62, 1.66, 0.018, 0.012)
    }
    m.box(K.ochre, 0, 1.94, 0.68, 0.18, 0.2, 0.08)
    m.box(K.bright, 0, 2.08, 0.68, 0.12, 0.1, 0.03)
  }
  return instance(m.finish(false))
}, () => [[0, 2.7, 0.9, 1.6]])
