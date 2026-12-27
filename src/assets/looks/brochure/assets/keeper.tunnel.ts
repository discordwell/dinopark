import { Cut, define, instance, PI, tile } from '../kit.ts'
import { K, SECTION, penSign, pipe, rib, shell, streak } from '../keeper.ts'

const S = SECTION
/** On both walls alike, each as seen from the walk. */
const both = (m: Cut, draw: () => void): void => { for (const turn of [0, PI]) m.at([0, 0, 0], turn, draw) }
/** 463 (playtest far-10: "COPY-PASTE WALL", "the same in yellow instead of green"): what a long way goes through between its two ends, four metres of each. */
const LINED: readonly ((m: Cut) => void)[] = [
  // The old works: brick in courses between broad piers, a cast main low along one side, soot under the crown.
  (m) => {
    const wall = -S.wall
    shell(m, -2, 2, false, { wall: '#8a5644', dado: '#5f3a30', ceiling: '#4a3029', silt: '#3a2a26', crust: '#a98a6c', bare: true })
    both(m, () => {
      for (let i = 0; i < 6; i++) m.panel('#5a362b', 0, S.dado + 0.13 + i * 0.22, wall + 0.012, 4, 0.03)
      for (let i = 0; i < 15; i++) m.panel(i % 3 ? '#9c6650' : '#6e4335', -1.86 + ((i * 1.37) % 3.7), S.dado + 0.24 + (i % 5) * 0.22, wall + 0.014, 0.3, 0.17)
      m.box('#73473a', -1.72, S.turn / 2, wall + 0.09, 0.56, S.turn, 0.18)
      m.beam('#73473a', [-1.72, S.turn - 0.06, wall + 0.1], [-1.72, S.ceiling - 0.03, -S.flat + 0.04], 0.56, 0.16)
      m.box(K.bone, -1.72, 1.36, wall + 0.186, 0.3, 0.05, 0.01)
    })
    m.box('#5a362b', -1.72, S.ceiling - 0.05, 0, 0.56, 0.1, S.flat * 2)
    pipe(m, K.iron, -2, 2, 0.52, -1.26, 0.2)
    for (const x of [-0.9, 1.1]) pipe(m, K.rust, x - 0.06, x + 0.06, 0.52, -1.26, 0.25)
  },
  // Glazed: pale tiles with a dark blue foot and an ochre line, two thin rails for a hose, no rib at all; a strip of the ceiling is glass brick, black.
  (m) => {
    const wall = -S.wall
    shell(m, -2, 2, false, { wall: '#c4c9b4', dado: '#2c4f63', ceiling: '#9aa394', silt: '#22384a', crust: '#8fa6a4', bare: true })
    both(m, () => {
      m.panel(K.ochre, 0, S.dado + 0.11, wall + 0.012, 4, 0.1)
      for (let i = 0; i < 4; i++) m.panel('#98a08c', 0, S.dado + 0.38 + i * 0.27, wall + 0.012, 4, 0.02)
      for (let i = 0; i < 10; i++) m.panel('#98a08c', -1.8 + i * 0.4, (S.dado + S.turn) / 2 + 0.06, wall + 0.011, 0.02, S.turn - S.dado - 0.14)
      // Here and there one has dropped out.
      for (const [x, y] of [[-1.2, 1.67], [0.4, 2.21], [0.8, 1.4]] as const) m.panel(K.joint, x, y, wall + 0.013, 0.38, 0.25)
      m.box(K.steel, 0, 2.38, wall + 0.12, 4, 0.05, 0.05)
    })
    for (let i = 0; i < 6; i++) m.box(K.soot, -1.67 + i * 0.667, S.ceiling - 0.015, 0, 0.55, 0.03, 0.9)
  },
  // Plated: iron plates lapped like a ship's side, a row of rivets down each lap, red lead where the paint has gone; the cables hang in loops from hooks.
  (m) => {
    const wall = -S.wall
    shell(m, -2, 2, false, { wall: '#566a72', dado: '#3a474c', ceiling: '#333d40', silt: '#5e3a26', crust: '#8c5a35' })
    both(m, () => {
      for (const x of [-1.5, 0.5]) {
        m.box('#475a62', x, S.turn / 2, wall + 0.03, 0.34, S.turn, 0.06)
        for (let i = 0; i < 7; i++) for (const s of [-0.11, 0.11]) m.panel(K.bright, x + s, 0.25 + i * 0.34, wall + 0.066, 0.045, 0.045)
      }
      m.panel('#8a4a2c', -0.5, 1.62, wall + 0.012, 0.9, 0.5)
      m.panel('#7b5130', 1.4, 2.02, wall + 0.012, 0.6, 0.62)
    })
    for (let i = 0; i < 4; i++) for (const [a, b, u, v] of [[0, 0.5, 2.62, 2.34], [0.5, 1, 2.34, 2.62]] as const) m.beam(i % 2 ? K.soot : '#6b2f2a', [-2 + i + a, u, 1.12], [-2 + i + b, v, 1.12], 0.07)
    m.box(K.iron, 0, S.ceiling - 0.05, 0, 0.3, 0.1, S.flat * 2)
  },
]

// Four metres of the keepers' way, local +X toward the pen. Kind 0 plain, 1 a valve and a fuse box, 2 the pen's sign, 3 a leak; 4 to 6 plain, of other makings (LINED).
export default define('keeper.tunnel', (press, variant) => {
  const kind = variant % 10
  const plate = Math.floor(variant / 10) % 10
  const m = new Cut(press)
  if (kind >= 4) {
    LINED[kind - 4]!(m)
    return instance(m.finish(false))
  }
  shell(m, -2, 2)
  rib(m, -1.9, 0.2)
  rib(m, 0)
  // The mains: a lagged heating pipe on one side, its bands and clamps, and a cold one under it.
  pipe(m, K.lagging, -2, 2, 2.42, -1.22, 0.17)
  for (const x of [-1.35, 0.65]) pipe(m, K.shade, x - 0.07, x + 0.07, 2.42, -1.22, 0.19)
  pipe(m, K.mint, -2, 2, 2.2, -1.4, 0.055, 6)
  // The cable tray on the other: four runs, sagging between the ribs.
  m.box(K.iron, 0, 2.27, 1.24, 4, 0.03, 0.4)
  m.box(K.steel, 0, 2.31, 1.05, 4, 0.1, 0.025)
  for (const [i, col] of [K.soot, K.ochre, K.soot, K.mint].entries()) {
    const z = 1.12 + i * 0.09
    for (const [a, b, u, v] of [[-2, -1, 2.36, 2.3], [-1, 0, 2.3, 2.36], [0, 1, 2.36, 2.3], [1, 2, 2.3, 2.36]] as const) m.beam(col, [a, u, z], [b, v, z], 0.06)
  }
  const left = (f: () => void) => m.at([0, 0, 0], 0, f)
  const right = (f: () => void) => m.at([0, 0, 0], PI, f)
  const face = -SECTION.wall + 0.02
  if (kind === 1) {
    left(() => {
      // A stop valve on a branch down into the floor.
      m.post(K.mint, -1, 1.1, face + 0.1, 0.06, 2.2, 0.06, 6)
      m.at([-1, 1.32, face + 0.24], 0, () => {
        m.lathe(K.ochre, [[-0.02, 0.2, 0.2], [0.02, 0.2, 0.2], [0.02, 0.15, 0.15], [-0.02, 0.15, 0.15], [-0.02, 0.2, 0.2]], 10, false)
        for (const r of [0, PI / 2]) m.at([0, 0, 0], r, () => m.box(K.ochre, 0, 0, 0, 0.34, 0.03, 0.05))
        m.post(K.iron, 0, -0.06, 0, 0.04, 0.16)
      }, 1, 0, PI / 2)
      streak(m, -1.03, 1.18, face, 0.22, 0.9)
    })
    right(() => {
      m.box(K.steel, 0.9, 1.55, face + 0.09, 0.62, 0.78, 0.2)
      m.box(K.iron, 0.9, 1.55, face + 0.2, 0.5, 0.66, 0.02)
      m.box(K.ochre, 0.9, 1.66, face + 0.215, 0.2, 0.17, 0.01)
      m.box(K.iron, 0.75, 2.1, face + 0.06, 0.06, 0.4, 0.06)
      m.box(K.iron, 1.04, 2.1, face + 0.06, 0.06, 0.4, 0.06)
    })
  }
  if (kind === 2) {
    left(() => penSign(m, plate, 1.66, face, 1))
    right(() => penSign(m, plate, 1.66, face, -1))
  }
  if (kind === 3) {
    left(() => {
      streak(m, 0.68, 2.3, face, 0.5, 2.1)
      streak(m, 0.5, 2.3, face + 0.002, 0.16, 1.5, K.joint)
      streak(m, -0.5, 1.13, face, 0.12, 0.6)
    })
    // The bucket that has stood under the joint for years.
    m.lathe((i, j) => (j === 2 ? K.water : i % 2 ? K.steel : K.shade), [[0.01, 0.13, 0.13, 0.65, -1.3], [0.34, 0.18, 0.18, 0.65, -1.3], [0.34, 0.16, 0.16, 0.65, -1.3], [0.28, 0.15, 0.15, 0.65, -1.3]], 8)
    m.surface = tile.pond
    m.disc(K.water, 0.4, 0.066, -0.3, 0.7, 0.34, 9, 0.14)
    m.surface = tile.enamel
  }
  return instance(m.finish(false))
})
