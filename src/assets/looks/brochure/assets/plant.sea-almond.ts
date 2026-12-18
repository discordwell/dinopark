import { almond, limeTree, flame } from '../foliage.ts'
import { define, arc, Cut, instance } from '../kit.ts'

export default define('plant.sea-almond', (press, variant) => {
  const m = new Cut(press)
  const form = Math.abs(variant % 3)
  const colors = [
    ['#0f6450', '#128263', '#23975e', '#48b849', '#77cf50'],
    ['#236742', '#468f33', '#71b635', '#99d337', '#c4e84b'],
    ['#914134', '#c54a28', '#f46b24', '#ff9030', '#ffc33f'],
  ][form]!
  // A tiered canopy, a tall spire and the low, copper flush of new leaves.
  const h = [4.78, 4.25, 4.16][form]!
  const drawn = !m.night && variant >= 3 && variant <= 5
  const fork = drawn ? 3.2 : h
  m.post('#8a4530', 0, fork / 2, 0, 0.39, fork, 0.18, 6)
  if (drawn) {
    // Keep the trunk and forks three-dimensional so they sit among the
    // guests and cast in the same direction as the rest of the park.
    for (let i = 0; i < 4; i++) {
      const [x, z] = arc(i, 4)
      m.beam('#9c5634', [0, 1.6 + i * 0.2, 0], [0.91 * x, 3.03, 0.91 * z], 0.21)
    }
    const y = form === 1 ? 2.24 : 2.05
    const w = [7.96, 7.3, 8.26][form]!
    m.card([almond, limeTree, flame][form]!, 0, y, 0, w, [5.37, 5.26, 4.74][form]!)
    m.shadowShape((c) => {
      c.post(colors[0]!, 0, h / 2, 0, 0.33, h, 0.16, 4)
      c.disc(colors[0]!, 0, h + 0.5, 0, w * 0.41, 3, 14, 0.12)
    })
    return instance(m.finish())
  }
  for (let i = 0; i < 6; i++) {
    const [a, b] = arc(i, 5)
    const top = i === 5
    const x = top ? 0 : a * 1.48,
      z = top ? 0 : b * 1.48
    const y = h + (top ? (form === 1 ? 1.33 : 0.96) : 0.33 * Math.sin(4 * i))
    const w = top ? 2.04 : 1.59 + 0.19 * Math.cos(i * 3)
    if (!top) m.beam('#a56035', [0, 1.7 + i * 0.13, 0], [x, y, z], 0.22)
    const depth = form === 1 ? 1.16 : 0.86
    m.lathe(
      (_, j) => colors[j + (top ? 1 : 0)]!,
      [
        [y - depth, w * 0.54, w * 0.53, x, z],
        [y, w, w * 0.93, x, z],
        [y + depth * 0.85, w * 0.84, w * 0.75, x - 0.12, z],
        [y + depth * 1.45, w * 0.46, w * 0.42, x - 0.26, z],
        [y + depth * 1.51, w * 0.27, w * 0.24, x - 0.31, z],
      ],
      7,
    )
  }
  m.shadowShape((c) => {
    c.post(colors[0]!, 0, h / 2, 0, 0.33, h, 0.16, 4)
    c.disc(colors[0]!, 0, h + 0.5, 0, 3.16, 3.05, 14, 0.09)
  })
  // Paired new leaves on the sunward branches.
  if (!m.night) {
    for (let i = 0; i < 3; i++) {
      const [a, b] = arc(i + 2, 7)
      const y = h + (form === 1 ? 1.33 : 0.96) + (form === 1 ? 1.65 : 1.21)
      m.at([a * 1.12 - 0.27, y, b * 1.12], i, () => {
        const tint = form === 2 ? '#ffda55' : '#b6e75c'
        m.tri(tint, [0, 0, 0], [0.35, 0.18, 0.17], [0.48, 0.24, -0.11])
        m.tri(tint, [0, 0, 0], [-0.33, 0.14, 0.14], [-0.41, 0.24, -0.16])
      })
    }
  }
  return instance(m.finish())
})
