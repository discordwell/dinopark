import { Cut, PI, define, instance, tile } from '../kit.ts'
import { K } from '../keeper.ts'

// Where they sat: a workbench, a lamp left on over what somebody was at, a clock. What is out is the variant's, for no two rooms of a park are
// one room (roomDress.ts): 0 a kettle on its ring, mugs, a book, a jacket on the chair; 1 a chair on its back and everything swept to one end;
// 2 a lit plate of a long bone, plaster, a cast half done; 3 scales, a stopped feeding bottle, a chart of weights; 4 a microscope, slides, a
// sheet of paper with one line on it. Origin on the wall, front +Z.

/** When each room's clock stopped: its hour and minute. */
const STOPPED = [[4, 0], [9, 20], [1, 48], [11, 35], [6, 12]] as const

export default define('keeper.bench', (press, variant) => {
  const kit = Math.max(0, variant % 5)
  const m = new Cut(press)
  const wood = '#8c6a41'
  m.box(wood, 0, 0.86, 0.42, 3, 0.08, 0.8)
  m.box('#6e5232', 0, 0.8, 0.8, 3, 0.05, 0.03)
  for (const x of [-1.4, 1.4]) for (const z of [0.12, 0.74]) m.box(K.iron, x, 0.41, z, 0.09, 0.82, 0.09)
  m.box(K.green, 0.95, 0.44, 0.42, 0.8, 0.7, 0.68)
  for (const y of [0.26, 0.5, 0.7]) m.box(K.bone, 0.95, y, 0.765, 0.24, 0.04, 0.02)
  // A shelf: tins, a row of files, a clock stopped at the hour it went dark.
  m.box(wood, -0.3, 1.86, 0.16, 2.2, 0.05, 0.3)
  for (const [i, col] of [K.rust, K.mint, K.ochre, K.bone, K.green, K.rust, K.bone].entries()) m.box(col, -1.2 + i * 0.13, 2.05, 0.15, 0.1, 0.34, 0.24)
  for (const [i, col] of [K.ochre, K.steel, K.bone].entries()) m.post(col, 0.05 + i * 0.24, 1.98, 0.17, 0.08, 0.2, 0.08, 7)
  m.at([1.1, 2.24, 0.05], 0, () => {
    m.disc(K.iron, 0, 0, 0, 0.3, 0.3, 12)
    m.disc(K.bone, 0, 0.012, 0, 0.25, 0.25, 12)
    // Laid flat and stood up on the wall: twelve is its own -Z, three its +X.
    const [hour, minute] = STOPPED[kit]!
    for (const [turn, long, thick] of [[minute / 60, 0.2, 0.03], [(hour + minute / 60) / 12, 0.13, 0.042]] as const) m.beam(K.soot, [0, 0.02, 0], [Math.sin(turn * 2 * PI) * long, 0.02, -Math.cos(turn * 2 * PI) * long], thick, 0.01)
    for (let i = 0; i < 4; i++) m.box(K.soot, Math.sin((i * PI) / 2) * 0.215, 0.016, -Math.cos((i * PI) / 2) * 0.215, i % 2 ? 0.05 : 0.02, 0.006, i % 2 ? 0.02 : 0.05)
  }, 1, 0, PI / 2)
  // Papers pinned over the bench, curling.
  for (const [x, y, w, h, r] of [[-1.2, 1.42, 0.3, 0.4, 0.06], [-0.82, 1.38, 0.34, 0.26, -0.05], [0.72, 1.36, 0.28, 0.38, 0.04]] as const) m.at([x, y, 0.03], 0, () => {
    m.panel(K.bone, 0, 0, 0, w, h)
    for (let i = 0; i < 3; i++) m.panel(K.joint, 0, h * (0.26 - i * 0.2), 0.004, w * 0.72, 0.022)
  }, 1, r)
  if (kit === 0) {
    // The kettle on its ring, still warm: its ring glows.
    m.box(K.soot, -1.05, 0.93, 0.42, 0.46, 0.07, 0.42)
    m.surface = tile.interlock
    m.at([-1.05, 0.972, 0.42], 0, () => m.disc('#e0682c', 0, 0, 0, 0.17, 0.17, 10))
    m.surface = tile.armour
    m.lathe((_, j) => ['#5f726e', K.steel, K.steel, K.bright][j]!, [[0.985, 0.17, 0.17, -1.05, 0.42], [1.05, 0.19, 0.19, -1.05, 0.42], [1.2, 0.15, 0.15, -1.05, 0.42], [1.25, 0.06, 0.06, -1.05, 0.42], [1.27, 0.03, 0.03, -1.05, 0.42]], 10)
    m.surface = tile.enamel
    m.beam(K.steel, [-0.92, 1.08, 0.42], [-0.76, 1.22, 0.42], 0.055)
    m.beam(K.soot, [-1.2, 1.2, 0.42], [-1.05, 1.42, 0.42], 0.04)
    m.beam(K.soot, [-1.05, 1.42, 0.42], [-0.9, 1.2, 0.42], 0.04)
    for (const [x, z, col] of [[-0.55, 0.6, K.bone], [-0.38, 0.4, K.mint], [0.2, 0.66, K.bone]] as const) m.post(col, x, 0.96, z, 0.05, 0.12, 0.055, 7)
  }
  // The lamp, its arm bent over what somebody was at.
  m.post(K.iron, 0.62, 0.92, 0.24, 0.12, 0.05, 0.1, 8)
  m.beam(K.iron, [0.62, 0.92, 0.24], [0.7, 1.34, 0.2], 0.04)
  m.beam(K.iron, [0.7, 1.34, 0.2], [0.42, 1.5, 0.42], 0.04)
  m.at([0.36, 1.44, 0.46], 0, () => m.lathe(K.green, [[0, 0.17, 0.17], [0.14, 0.07, 0.07]], 8, false), 1, 0.3)
  m.surface = tile.interlock
  m.at([0.36, 1.445, 0.46], 0, () => m.disc(K.glow, 0, 0, 0, 0.15, 0.15, 8), 1, 0.3)
  m.surface = tile.enamel
  if (kit === 0 || kit === 3) {
    m.box(K.bone, 0.24, 0.915, 0.5, 0.2, 0.02, 0.28)
    m.box(K.bone, 0.45, 0.915, 0.5, 0.2, 0.02, 0.28)
    m.box(K.joint, 0.345, 0.93, 0.5, 0.015, 0.01, 0.28)
  }
  // The wireless; in one room it is on the floor.
  if (kit !== 1) {
    m.box('#6b4527', 1.15, 1.08, 0.34, 0.56, 0.36, 0.26)
    m.box(K.ochre, 1.02, 1.08, 0.475, 0.24, 0.24, 0.01)
    m.box(K.soot, 1.3, 1.12, 0.475, 0.16, 0.1, 0.01)
    m.beam(K.steel, [1.36, 1.26, 0.3], [1.5, 1.8, 0.2], 0.02)
  } else m.at([1.0, 0.18, 1.06], 0.7, () => {
    m.box('#6b4527', 0, 0, 0, 0.56, 0.36, 0.26)
    m.box(K.ochre, -0.13, 0, 0.135, 0.24, 0.24, 0.01)
  }, 1, 0.5)
  if (kit === 1) {
    // Swept along it by an arm: mugs, tins, a drawer's worth of papers on the floor.
    for (const [x, z, t] of [[-1.28, 0.6, 0.5], [-1.12, 0.36, 1.7], [-1.34, 0.28, 2.6]] as const) m.at([x, 0.95, z], t, () => m.post(K.mint, 0, 0, 0, 0.05, 0.12, 0.055, 7), 1, 0, PI / 2)
    for (const [x, z, t] of [[-0.9, 1.1, 0.4], [-0.5, 1.35, 1.2], [0.1, 1.05, 2.0], [0.45, 1.4, 0.2], [-1.2, 1.4, 2.7]] as const) m.at([x, 0.012, z], t, () => m.box(K.bone, 0, 0, 0, 0.22, 0.008, 0.3))
    m.box('#5e2119', 0.1, 0.905, 0.62, 0.5, 0.006, 0.16)
  }
  if (kit === 2) {
    // The plate of a long bone against the light, broken across; plaster, a cast half cut.
    m.box(K.soot, -0.75, 1.4, 0.1, 1.3, 0.78, 0.08)
    m.surface = tile.interlock
    m.panel('#8fc4d6', -0.75, 1.4, 0.144, 1.2, 0.68)
    for (const [x0, y0, x1, y1, w] of [[-1.24, 1.28, -0.86, 1.36, 0.11], [-0.79, 1.44, -0.3, 1.5, 0.11]] as const) m.beam('#e9fbff', [x0, y0, 0.15], [x1, y1, 0.15], w, 0.006)
    for (const [x, y] of [[-1.26, 1.27], [-0.28, 1.5]] as const) m.box('#e9fbff', x, y, 0.15, 0.1, 0.2, 0.006)
    m.surface = tile.enamel
    m.lathe('#e8e6da', [[0.9, 0.2, 0.2, -0.9, 0.52], [1.02, 0.24, 0.24, -0.9, 0.52], [1.0, 0.2, 0.2, -0.9, 0.52]], 10)
    m.at([-0.15, 1.02, 0.5], 0.3, () => m.beam('#f1efe4', [-0.32, 0, 0], [0.32, 0, 0], 0.22))
    m.beam(K.steel, [0.0, 0.93, 0.72], [0.34, 0.93, 0.66], 0.03)
  }
  if (kit === 3) {
    // Scales with a towel in the pan, a bottle, a curve of weights that stops.
    m.box(K.steel, -0.95, 1.0, 0.42, 0.5, 0.2, 0.4)
    m.disc(K.bone, -0.95, 1.13, 0.42, 0.34, 0.24, 12)
    m.box('#c9d8cf', -0.95, 1.16, 0.42, 0.4, 0.06, 0.28)
    m.panel(K.bone, -0.95, 1.0, 0.63, 0.26, 0.12)
    m.post('#eef4ea', -0.42, 1.05, 0.5, 0.06, 0.28, 0.055, 8)
    m.panel(K.bone, -0.55, 1.42, 0.035, 0.7, 0.44)
    ;([[-0.86, 1.28], [-0.74, 1.33], [-0.62, 1.4], [-0.5, 1.5], [-0.42, 1.44]] as const).forEach((q, i, all) => { if (i > 0) m.beam('#c8372a', [all[i - 1]![0], all[i - 1]![1], 0.045], [q[0], q[1], 0.045], 0.018, 0.004) })
  }
  if (kit === 4) {
    // The microscope and its slides; a sheet of paper with one line on it, a pen across it.
    m.box(K.soot, -0.8, 0.93, 0.46, 0.3, 0.06, 0.36)
    m.beam(K.soot, [-0.8, 0.95, 0.32], [-0.8, 1.3, 0.34], 0.07)
    m.beam(K.bone, [-0.8, 1.06, 0.52], [-0.8, 1.42, 0.4], 0.08)
    m.beam(K.soot, [-0.8, 1.42, 0.4], [-0.8, 1.52, 0.42], 0.06)
    m.box(K.steel, -0.8, 1.04, 0.5, 0.22, 0.02, 0.2)
    for (let i = 0; i < 5; i++) m.box('#bfe3ee', -0.42 + i * 0.09, 0.912, 0.5 + (i % 2) * 0.05, 0.06, 0.012, 0.16)
    m.box(K.bone, 0.36, 0.91, 0.52, 0.24, 0.008, 0.34)
    m.box(K.soot, 0.35, 0.916, 0.42, 0.16, 0.004, 0.012)
    m.beam(K.soot, [0.3, 0.925, 0.6], [0.46, 0.925, 0.54], 0.018)
  }
  // The chair turned out from it, where somebody left in his own time a jacket on it; in one room it lies where it fell.
  const fell = kit === 1
  m.at(fell ? [0.1, 0.22, 1.2] : [[-0.15, 0, 1.0], [0, 0, 0], [0.5, 0, 0.98], [-0.6, 0, 1.0], [-0.1, 0, 0.92]][kit] as [number, number, number], fell ? 2.2 : 0.5 - kit * 0.4, () => {
    for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) m.box(K.iron, x, 0.22, z, 0.045, 0.44, 0.045)
    m.box(wood, 0, 0.46, 0, 0.48, 0.05, 0.48)
    for (const x of [-0.2, 0.2]) m.box(K.iron, x, 0.72, 0.21, 0.045, 0.5, 0.045)
    m.box(wood, 0, 0.88, 0.21, 0.48, 0.18, 0.04)
    if (kit !== 0) return
    // Ochre canvas, a pale band, one sleeve to the floor.
    const coat = '#b8792d'
    m.box(coat, 0, 0.96, 0.22, 0.56, 0.07, 0.16)
    m.box(coat, 0, 0.68, 0.3, 0.52, 0.56, 0.05)
    m.box('#d9d4b0', 0, 0.62, 0.33, 0.53, 0.08, 0.01)
    m.beam(coat, [-0.27, 0.94, 0.26], [-0.34, 0.3, 0.3], 0.13, 0.08)
    m.beam(coat, [0.27, 0.94, 0.26], [0.31, 0.46, 0.31], 0.13, 0.08)
    m.box('#d9d4b0', -0.33, 0.42, 0.3, 0.14, 0.07, 0.09)
  }, 1, 0, fell ? PI / 2 : 0)
  return instance(m.finish(false))
}, () => [[0.36, 1.35, 0.6, 1.4, undefined, 'sodium']])
