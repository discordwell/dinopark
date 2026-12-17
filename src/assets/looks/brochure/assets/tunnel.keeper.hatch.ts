import { define } from '../definition.ts'
import { Cut, gold, ink, instance, paper, PI, red, sea, tile } from '../ink.ts'
import { arrow, stripe } from '../plates.ts'

export default define('tunnel.keeper.hatch', (press) => {
  const m = new Cut(press)
  // The double doors slide behind the jambs. Leave all three metres of
  // depth inside the pen, so opening never sweeps over the player.
  m.box(sea, 0, 0.059, 0, 3, 0.118, 3)
  m.box(gold, 0, 0.133, 1.38, 2.94, 0.046, 0.22)
  for (const x of [-1.36, 1.36]) {
    for (const z of [-1.36, 1.36]) {
      m.box(paper, x, 1.2, z, 0.21, 2.4, 0.21)
      m.box(ink, x, 0.38, z, 0.26, 0.76, 0.26)
      m.box(gold, x, 1.97, z, 0.26, 0.14, 0.26)
    }
  }
  for (let i = 0; i < 4; i++) {
    m.at([0, 0, 0], (i * PI) / 2, () => {
      for (let j = -5; j <= 5; j++) {
        if (!i && Math.abs(j) < 4) continue
        m.box(m.night ? '#9ba8a1' : sea, j * 0.223, 1.22, 1.36, 0.049, 2.26, 0.052)
      }
      if (i) for (const y of [0.43, 1.66]) m.box(ink, 0, y, 1.36, 2.74, 0.071, 0.12)
    })
  }
  m.box(ink, 0, 2.21, 0, 3, 0.2, 3)
  m.box(red, 0, 2.36, 0, 2.96, 0.12, 2.96)
  m.box(paper, 0, 2.46, 0, 0.49, 0.08, 1.88)
  m.box(paper, 0, 2.46, 0, 1.88, 0.079, 0.49)
  m.label(stripe, 0, 2.22, 1.505, 1.64, 0.18)
  // The ladder descends into a dark well. Its two handles catch the hood light.
  m.disc(gold, 0, 0.128, -0.29, 1.04, 1.05, 12)
  m.disc('#010407', 0, 0.138, -0.29, 0.91, 0.91, 12)
  for (const s of [-1, 1]) {
    const x = s * 0.52
    m.box(paper, x, 0.57, 0.56, 0.082, 0.97, 0.082)
    m.beam(gold, [x, 1.02, 0.56], [x, 0.91, -0.08], 0.085)
    m.box(paper, x, 0.52, -0.08, 0.078, 0.82, 0.078)
  }
  for (let j = 0; j < 5; j++) m.box('#829695', 0, 0.149, 0.44 - j * 0.11, 0.92 - j * 0.12, 0.016, 0.05)
  m.at([0, 1.56, -1.24], 0, () => {
    m.label(arrow, 0, 0, 0, 1.19, 0.58, m.night)
  }, 1, -PI / 2)
  m.surface = tile.lit
  m.box(paper, 0, 2.084, 0.82, 0.83, 0.077, 0.17)
  m.shadowShape((c) => {
    c.box(ink, 0, 2.27, 0, 3, 0.29, 3)
    c.panel(ink, 0, 1, -1.36, 2.71, 2)
  })
  const root = m.finish()
  const doors = [-1, 1].map((s) => {
    const a = new Cut(press)
    for (const x of [-0.317, -0.105, 0.105, 0.317]) a.box(sea, x, 1.13, 0, 0.064, 1.94, 0.06)
    for (const y of [0.21, 1.17, 2.04]) a.box(gold, 0, y, 0, 0.71, 0.079, 0.094)
    a.box(red, -s * 0.31, 1.13, 0, 0.083, 1.94, 0.091)
    a.shadowShape((c) => c.panel(ink, 0, 1.16, 0, 0.71, 0.16))
    const door = a.finish()
    root.add(door)
    return { door, s }
  })
  const hatch = instance(root, { open: 1, closed: 1 }, (clip) => {
    for (const { door, s } of doors) door.position.set(s * (clip === 'open' ? 1.078 : 0.355), 0, 1.24)
  })
  hatch.setPose('closed', 0)
  return hatch
})
