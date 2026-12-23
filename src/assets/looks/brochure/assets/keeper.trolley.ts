import { Cut, PI, define, instance } from '../kit.ts'
import { K } from '../keeper.ts'

// The keepers' feed barrow, left where it was dropped: two big wheels, a bale cut open, a bucket of meat for the ones that
// eat it, a fork standing in the straw. Origin on the wall, front +Z.
export default define('keeper.trolley', (press) => {
  const m = new Cut(press)
  m.at([0, 0, 0.55], 0.08, () => {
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
  })
  return instance(m.finish(false))
})
