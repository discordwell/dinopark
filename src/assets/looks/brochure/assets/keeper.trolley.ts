import { Cut, PI, define, instance } from '../kit.ts'
import { K } from '../keeper.ts'

// What was being wheeled about, left where it was dropped, by the variant (roomDress.ts): 0 the feed barrow with a bale cut open, a bucket of meat and a
// fork; 1 the same up-ended, its bale burst on the floor and the bucket run out; 2 and 4 a steel trolley of instruments, a kidney dish, a lamp on a stalk; 3 a
// crate on wheels, its lid off, straw and a blanket in it. Origin on the wall, front +Z.
export default define('keeper.trolley', (press, variant) => {
  const kit = Math.max(0, variant % 5)
  const m = new Cut(press)
  if (kit >= 2) wheeled(m, kit)
  else m.at(kit === 1 ? [0.75, 0.8, 0.5] : [0, 0, 0.55], 0.08, () => {
    m.box(K.ochre, 0, 0.52, 0, 1.5, 0.08, 0.8)
    for (const z of [-0.4, 0.4]) m.box(K.ochre, 0, 0.66, z, 1.5, 0.22, 0.05)
    m.box(K.ochre, -0.75, 0.66, 0, 0.05, 0.22, 0.8)
    for (const z of [-0.46, 0.46]) m.at([0.15, 0.3, z], 0, () => {
      m.lathe((_, j) => (j === 1 ? K.soot : K.iron), [[-0.04, 0.3, 0.3], [0.04, 0.3, 0.3], [0.04, 0.22, 0.22], [-0.04, 0.22, 0.22], [-0.04, 0.3, 0.3]], 12, false)
      for (const r of [0, PI / 2]) m.at([0, 0, 0], r, () => m.box(K.steel, 0, 0, 0, 0.5, 0.05, 0.05))
    }, 1, 0, PI / 2)
    m.box(K.iron, -0.6, 0.24, 0, 0.06, 0.48, 0.6)
    for (const z of [-0.3, 0.3]) m.beam(K.steel, [0.7, 0.62, z], [1.02, 1.0, z], 0.05)
    m.box(K.steel, 1.02, 1.0, 0, 0.06, 0.06, 0.66)
    if (kit === 1) return
    // Straw.
    m.box('#b99a4c', -0.32, 0.86, 0.02, 0.72, 0.5, 0.64)
    m.box('#d2b768', -0.32, 1.12, 0.02, 0.66, 0.04, 0.58)
    for (const x of [-0.5, -0.14]) m.box(K.rust, x, 0.87, 0.02, 0.03, 0.52, 0.66)
    m.box('#d2b768', 0.0, 0.6, 0.2, 0.5, 0.08, 0.5)
    m.beam('#8c6a41', [-0.4, 1.0, -0.1], [-0.62, 2.05, -0.36], 0.045)
    m.box(K.iron, -0.41, 1.08, -0.1, 0.26, 0.05, 0.04)
    // The bucket.
    m.lathe((i, j) => (j === 1 ? '#6e2a22' : i % 2 ? K.steel : K.shade), [[0.56, 0.15, 0.15, 0.42, 0.02], [0.9, 0.2, 0.2, 0.42, 0.02], [0.86, 0.17, 0.17, 0.42, 0.02]], 9)
    m.box('#83372b', 0.44, 0.94, 0.05, 0.18, 0.12, 0.16)
    m.box(K.bone, 0.38, 0.99, -0.04, 0.05, 0.05, 0.24)
  }, 1, kit === 1 ? 1.45 : 0)
  if (kit === 1) {
    m.at([-0.45, 0.24, 0.5], 0.5, () => m.box('#b99a4c', 0, 0, 0, 0.72, 0.48, 0.6))
    m.disc('#d2b768', -0.3, 0.014, 0.75, 0.62, 0.42, 11, 0.25)
    m.at([0.3, 0.17, 0.95], 0.6, () => m.lathe((i) => (i % 2 ? K.steel : K.shade), [[-0.17, 0.15, 0.15], [0.17, 0.2, 0.2]], 9, false), 1, 0, 1.45)
    m.disc('#6e2a22', 0.62, 0.02, 0.92, 0.36, 0.2, 9, 0.2)
  }
  return instance(m.finish(false))
})

/** What rolls on small wheels: a steel trolley laid with instruments; or a crate with its lid off. */
function wheeled(m: Cut, kit: number) {
  for (const x of [-0.6, 0.6]) for (const z of [0.3, 0.78]) {
    m.box(K.iron, x, kit === 3 ? 0.14 : 0.52, z, 0.05, kit === 3 ? 0.14 : 0.9, 0.05)
    m.at([x, 0.06, z], 0, () => m.post(K.soot, 0, 0, 0, 0.06, 0.04, 0.06, 8), 1, 0, PI / 2)
  }
  if (kit === 3) {
    m.box('#8a6a3c', 0, 0.26, 0.54, 1.4, 0.08, 0.72)
    for (const z of [0.2, 0.88]) for (const y of [0.42, 0.62]) m.box(y > 0.5 ? '#96754a' : '#7a5c34', 0, y, z, 1.4, 0.17, 0.04)
    for (const x of [-0.68, 0.68]) for (const y of [0.42, 0.62]) m.box('#7a5c34', x, y, 0.54, 0.04, 0.17, 0.68)
    m.box('#b99a4c', 0, 0.42, 0.54, 1.3, 0.24, 0.62)
    m.box('#6f8fa0', -0.2, 0.56, 0.54, 0.7, 0.07, 0.5)
    m.beam('#6f8fa0', [-0.5, 0.6, 0.8], [-0.62, 0.3, 0.96], 0.22, 0.03)
    m.at([0.55, 0.62, 0.24], 0, () => m.box('#96754a', 0, 0.3, -0.06, 1.0, 0.68, 0.04), 1, 0.35)
    return
  }
  for (const y of [0.42, 0.95]) {
    m.box(K.steel, 0, y, 0.54, 1.36, 0.04, 0.62)
    for (const z of [0.24, 0.84]) m.box(K.bright, 0, y + 0.05, z, 1.36, 0.06, 0.02)
  }
  m.box('#f2f4ea', -0.05, 0.985, 0.54, 1.0, 0.012, 0.5)
  // Laid in a row, as somebody careful lays them; the last place empty.
  for (let i = 0; i < 6; i++) if (!(kit === 2 && i === 4)) {
    m.beam(K.bright, [-0.42 + i * 0.13, 1.0, 0.38], [-0.42 + i * 0.13, 1.0, 0.62 + (i % 3) * 0.04], 0.028, 0.012)
    if (i % 2) m.box(K.bright, -0.42 + i * 0.13, 1.0, 0.36, 0.07, 0.012, 0.06)
  }
  m.lathe(K.bright, [[0.99, 0.12, 0.08, 0.48, 0.55], [1.05, 0.17, 0.11, 0.48, 0.55]], 10, false)
  m.disc(kit === 2 ? '#7a2c22' : K.bone, 0.48, 1.005, 0.55, 0.12, 0.08, 10)
  for (const [x, col] of [[-0.4, '#f3f1e4'], [-0.15, '#58a9a4'], [0.12, '#f3f1e4']] as const) m.post(col, x, 0.54, 0.54, 0.09, 0.2, 0.09, 8)
  m.beam(K.steel, [0.62, 0.95, 0.28], [0.7, 1.85, 0.24], 0.04)
  m.beam(K.steel, [0.7, 1.85, 0.24], [0.3, 1.98, 0.46], 0.035)
  m.at([0.26, 1.93, 0.5], 0, () => m.lathe(K.bone, [[0, 0.17, 0.17], [0.1, 0.06, 0.06]], 9, false), 1, 0.25)
}
