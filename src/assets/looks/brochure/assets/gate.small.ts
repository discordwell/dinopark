import { Cut, clamp, define, ease, ink, instance, paper, sides, tile } from '../kit.ts'
import { keepersLantern } from '../built/lantern.ts'

// The small door in the leaf of a pen's big gate (R465): a man's height and width in a pale frame, with the keepers' lantern beside it on the outside, so that he sees it before he stands at it. Positive Z outside.
const [WIDE, HIGH] = [1.06, 2.08]
export default define('gate.small', (press) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  for (const s of sides) m.box(paper, (s * (WIDE + 0.14)) / 2, HIGH / 2 + 0.07, 0, 0.14, HIGH + 0.14, 0.62)
  m.box(paper, 0, HIGH + 0.14, 0, WIDE + 0.28, 0.14, 0.62)
  m.box('#e4b04c', 0, 0.035, 0, WIDE, 0.07, 0.66)
  m.at([-(WIDE / 2 + 0.36), 1.42, 0.34], 0, () => keepersLantern(m), 0.8)
  const root = m.finish()
  const leaf = new Cut(press)
  leaf.surface = tile.armour
  leaf.box('#4d6166', WIDE / 2, HIGH / 2 + 0.07, 0, WIDE - 0.03, HIGH - 0.02, 0.09)
  leaf.surface = tile.enamel
  for (const y of [0.42, 1.72]) for (const s of sides) leaf.box(ink, WIDE / 2, y, s * 0.06, WIDE - 0.12, 0.09, 0.04)
  for (const s of sides) leaf.box('#ffbc45', WIDE - 0.16, 1.08, s * 0.11, 0.07, 0.3, 0.09)
  const door = leaf.finish(false)
  root.add(door)
  // Open, it is dark behind it, and not the leaf of the big gate.
  const behind = new Cut(press)
  behind.surface = tile.outcrop
  for (const z of [0.28, -0.52]) behind.box('#0b1013', 0, HIGH / 2 + 0.07, z, WIDE, HIGH, 0.02)
  const dark = behind.finish(false)
  root.add(dark)
  const a = instance(root, { closed: 1, open: 0.6 }, (clip, t) => {
    dark.visible = clip === 'open' && t > 0.02
    door.position.set(-WIDE / 2, 0, 0)
    const swing = root.userData.swing === -1 ? -1 : 1
    door.rotation.y = -swing * (clip === 'open' ? 1.6 * ease(clamp(t / 0.6)) : t)
  })
  a.setPose('closed', 0)
  if (press.night) root.traverse((o) => { o.frustumCulled = false })
  return a
})
