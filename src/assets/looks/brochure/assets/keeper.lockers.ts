import { Cut, define, instance, tile } from '../kit.ts'
import { K, streak } from '../keeper.ts'

// Five steel lockers, dented where they have been kicked shut, helmets on top. Which stands open and on what is the variant's (roomDress.ts):
// 0 a waterproof, boots and a photograph; 1 all but one open and empty, a boot on the floor; 2 a rubber apron and long gauntlets; 3 none open, a
// towel over a door; 4 a clean white coat and shoes set side by side. Origin on the wall, front +Z.
export default define('keeper.lockers', (press, variant) => {
  const kit = Math.max(0, variant % 5)
  const opens = [[2], [0, 1, 3, 4], [4], [], [1]][kit]!
  const m = new Cut(press)
  const doors = ['#4f7566', '#4f7566', '#587d6d', '#4f7566', '#6d7a5a']
  const D = 0.55
  for (let i = 0; i < 5; i++) {
    const x = -1.26 + i * 0.63
    if (opens.includes(i)) {
      // The open one.
      m.box(K.soot, x, 1.05, 0.02, 0.6, 2.02, 0.03)
      for (const s of [-1, 1]) m.box('#3f5f52', x + s * 0.3, 1.05, D / 2, 0.025, 2.02, D)
      m.box('#3f5f52', x, 1.72, D / 2, 0.58, 0.03, D)
      m.box('#3f5f52', x, 0.1, D / 2, 0.6, 0.12, D)
      if (kit === 1) {
        if (i === 3) m.at([x - 0.05, 1.45, 0.3], 0, () => m.beam(K.steel, [-0.16, 0, 0], [0.16, 0, 0], 0.02), 1, 0.9)
      } else {
        // What hangs in it: canvas, black rubber, white cotton; and what stands under it.
        const [cloth, dark, shoe] = kit === 2 ? ['#39443f', '#2a3431', '#6e5a38'] : kit === 4 ? ['#e6e9dd', '#c3cabc', '#e6e9dd'] : ['#c9a33a', '#a7842b', K.soot]
        const long = kit === 0 ? 0.86 : 1.02
        m.box(cloth, x, 1.58 - long / 2, 0.3, 0.42, long, 0.16)
        for (const s of [-1, 1]) m.beam(cloth, [x + s * 0.21, 1.5, 0.3], [x + s * 0.24, 0.92, 0.34], 0.12)
        m.box(dark, x, 1.6, 0.31, 0.2, 0.12, 0.14)
        if (kit === 2) for (const s of [-1, 1]) m.box('#8a4630', x + s * 0.24, 0.8, 0.37, 0.1, 0.3, 0.05)
        for (const s of [-1, 1]) {
          if (kit !== 4) m.box(shoe, x + s * 0.12, 0.33, 0.32, 0.13, 0.34, 0.16)
          m.box(shoe, x + s * 0.12, 0.2, 0.38, 0.13, 0.1, 0.28)
        }
        m.box(K.bone, x + 0.05, 1.83, 0.4, 0.16, 0.18, 0.02)
      }
      m.at([x - 0.3, 1.05, D], kit === 1 ? [-1.95, -0.9, 0, -2.3, -1.5][i]! : -1.95, () => {
        m.box('#587d6d', 0.3, 0, 0, 0.6, 1.98, 0.03)
        if (kit === 1) return
        m.box(K.bone, 0.32, 0.42, 0.02, 0.22, 0.28, 0.01)
        m.box(['#51707c', '', '#7a5a3a', '', '#4c7363'][kit]!, 0.32, 0.45, 0.028, 0.16, 0.14, 0.01)
      })
      continue
    }
    m.box(doors[i]!, x, 1.05, D / 2, 0.6, 2.02, D)
    m.box(K.soot, x - 0.305, 1.05, D + 0.004, 0.025, 2.0, 0.01)
    for (let k = 0; k < 4; k++) m.box(K.soot, x, 1.86 - k * 0.07, D + 0.004, 0.34, 0.025, 0.01)
    m.box(K.bone, x, 1.48, D + 0.006, 0.22, 0.09, 0.01)
    m.box(K.bright, x + 0.21, 1.1, D + 0.02, 0.05, 0.2, 0.04)
    if (i % 2) m.box(K.ochre, x + 0.21, 0.96, D + 0.04, 0.08, 0.09, 0.05)
    streak(m, x - 0.12, 0.6, D + 0.008, 0.14, 0.5)
  }
  m.box(K.iron, 0, 0.03, D / 2, 3.18, 0.08, D + 0.04)
  m.box('#3f5f52', 0, 2.08, D / 2, 3.18, 0.05, D + 0.04)
  if (kit === 1) m.at([-0.4, 0.07, 1.0], 1.1, () => { m.box(K.soot, 0, 0, 0, 0.36, 0.13, 0.16); m.box(K.soot, 0.13, 0, 0.15, 0.1, 0.13, 0.18) })
  if (kit === 3) m.box('#c9d8cf', 0.62, 1.74, D + 0.03, 0.34, 0.6, 0.03)
  const hats = [[[-1.1, K.ochre], [-0.62, K.bone], [0.72, K.ochre]], [[1.2, K.bone]], [[-0.2, K.ochre], [0.3, K.ochre]], [[-1.2, K.bone], [-0.8, K.bone], [-0.4, K.bone], [0, K.bone]], [[1.0, K.bone]]] as const
  for (const [x, col] of hats[kit]!) {
    m.lathe(col, [[2.11, 0.2, 0.24, x, 0.3], [2.17, 0.19, 0.22, x, 0.3], [2.32, 0.1, 0.12, x, 0.3], [2.34, 0.02, 0.02, x, 0.3]], 9)
    m.box(col, x, 2.115, 0.52, 0.3, 0.02, 0.12)
  }
  m.surface = tile.pond
  m.disc(K.water, -0.05, 0.012, 0.95, 0.5, 0.28, 9, 0.15)
  m.surface = tile.enamel
  return instance(m.finish(false))
})
