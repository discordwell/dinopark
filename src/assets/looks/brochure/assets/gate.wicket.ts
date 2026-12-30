import { Cut, PI, clamp, define, ease, ink, instance, numberPlate, paper, sea, sides, tile } from '../kit.ts'
import { keepersLantern } from '../built/lantern.ts'

// A rubbed pair of pale uprights and a stepped sill, visible even
// edge-on. The two push bars turn with the leaf. No warning fixture.
export default define('gate.wicket', (press, variant) => {
  const m = new Cut(press)
  const zinc = '#b9c8bb',
    tread = '#9c9a7b',
    rubber = '#192b2b'
  m.surface = tile.armour
  m.box(tread, 0, 0.052, 0.24, 2, 0.104, 1.07)
  // The sill and the worn ground before it lie outside: into a sunk pen the ground goes down from the frame, and they hung in the air over that (2026-12-30).
  m.disc('#a29f75', 0, 0.014, 0.98, 1.06, 1.76, 15, 0.078)
  for (const s of sides) {
    if (s === 1) for (let j = 0; j < 3; j++) m.box(ink, 0, 0.107, 0.49 + 0.104 * j, 1.66, 0.012, 0.044)
    m.surface = tile.enamel
    m.box(sea, 3.76 * s, 1.5, 0, 0.48, 3, 0.31)
    m.surface = tile.wicket
    m.box('#21404a', 2.44 * s, 2.43, 0, 2.97, 0.6, 0.23)
    for (const y of [0.53, 1.27, 2.01]) m.box('#4e6465', 2.4 * s, y, 0, 2.89, 0.065, 0.055)
    m.box(paper, 1.016 * s, 1.54, 0, 0.33, 3.08, 0.52)
    m.box(rubber, 1.016 * s, 0.33, 0, 0.38, 0.66, 0.54)
    for (const y of [2.06, 2.36]) m.box(sea, 1.016 * s, y, 0, 0.35, 0.13, 0.54)
    m.at([0, 2.94, 0.31 * s], s === 1 ? 0 : PI, () => numberPlate(m, variant % 1000, 0.93, 0.93))
    m.surface = tile.armour
  }
  m.surface = tile.wicket
  m.box('#e4b04c', 0, 2.657, 0, 2.44, 0.29, 0.56)
  m.box(ink, 0, 2.94, 0, 1, 1, 0.56)
  m.shadowShape((c) => c.panel(ink, 0, 2.57, 0, 8, 0.47))
  // R369: from outside, the keepers' lantern on its post: behind this gate is a way down, and behind the animals' great one is none.
  m.surface = tile.enamel
  // R402: from 1000 on it is out, and off its post.
  if (variant < 1000) m.at([-1.02, 1.42, 0.27], 0, () => keepersLantern(m), 0.8)
  const root = m.finish()
  const leaf = new Cut(press)
  leaf.surface = tile.wicket
  for (const x of [0.065, 0.47, 0.87, 1.25, 1.606]) leaf.box(zinc, x, 1.36, 0, 0.074, 2.19, 0.079)
  for (const y of [0.34, 1.21, 2.4]) leaf.box(ink, 0.83, y, 0, 1.66, 0.15, 0.102)
  leaf.beam(zinc, [0.06, 0.36, 0], [1.6, 2.4, 0], 0.09)
  leaf.box('#375358', 0.83, 0.5, 0, 1.63, 0.56, 0.12)
  for (const s of sides) {
    leaf.box(rubber, 1.45, 1.21, s * 0.081, 0.27, 0.35, 0.14)
    leaf.box('#ffbc45', 1.15, 1.21, s * 0.18, 0.88, 0.092, 0.085)
  }
  const door = leaf.finish(false)
  root.add(door)
  const bent = new Cut(press)
  bent.surface = tile.wicket
  for (const y of [0.33, 1.21, 2.38]) {
    bent.beam(zinc, [-0.84, y, 0], [-0.27, y * 0.83, 0.72], 0.124)
    bent.beam(zinc, [-0.27, y * 0.83, 0.72], [-1.89, y * 0.66, 1.92], 0.124)
  }
  for (const [x, y, z] of [
    [-0.8, 2.35, 0.14],
    [-0.27, 2, 0.7],
    [-0.94, 1.78, 1.21],
    [-1.86, 1.59, 1.9],
  ] as const)
    bent.beam(sea, [x, 0.16, z], [x, y, z], 0.081)
  bent.beam('#edb444', [-1.86, 0.81, 1.95], [-0.76, 0.42, 1.61], 0.1)
  bent.surface = tile.interlock
  for (let i = 0; i < 4; i++) {
    const x = 0.33 * (i % 2 ? 1 : -1),
      z = 0.9 + i * 0.53
    bent.disc(rubber, x, 0.022, z, 0.142, 0.19, 6)
    for (const d of [-1, 0, 1])
      bent.tri(
        rubber,
        [x - 0.062, 0.022, z],
        [x + 0.062, 0.022, z],
        [x + d * 0.29, 0.022, z + 0.4 - 0.12 * Math.abs(d)],
      )
  }
  const fold = bent.finish(false)
  root.add(fold)
  const a = instance(root, { closed: 1, open: 0.6, bent: 1 }, (clip, t) => {
    fold.visible = clip === 'bent'
    door.visible = !fold.visible
    door.position.set(-0.83, 0, 0)
    const swing = root.userData.swing === -1 ? -1 : 1
    // 541: shut, it gives in its frame as far as its latch lets it, `t` radians.
    door.rotation.y = -swing * (clip === 'open' ? 1.68 * ease(clamp(t / 0.6)) : clip === 'closed' ? t : 0)
  })
  a.setPose('closed', 0)
  if (press.night)
    root.traverse((o) => {
      o.frustumCulled = false
    })
  return a
})
