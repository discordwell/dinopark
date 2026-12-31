import { Cut, define, instance, tile } from '../kit.ts'
import { TOP } from '../caveIn.ts'

// The leg of a heavy one that goes in through the grate it stands on, down to the knee, and is drawn out again: 0 a stegosaurus', 1 a triceratops', 2 a diplodocus', as pillars with blunt nails; 3 a tyrannosaur's, three toes and their claws. Its foot at 0 when it is drawn out as far as the ground over the tunnel.
// `on`: seconds since it came down; it is in for BREAKS_IN.foot of them.
const HIDE = [['#5d6a4c', '#4e5a41'], ['#6e6152', '#5d5246'], ['#66706f', '#566060'], ['#5a4638', '#4b3a2f']] as const
export default define('grate.foot', (press, variant) => {
  const m = new Cut(press), kind = Math.min(3, Math.max(0, variant)), [light, dark] = HIDE[kind]!, ink = (i: number): string => (i % 3 === 0 ? dark : light)
  m.surface = tile.hide
  if (kind < 3) {
    const r = [0.36, 0.38, 0.46][kind]!
    m.lathe(ink, [[0, r * 1.06, r * 1.16, 0, 0.05], [0.16, r * 1.1, r * 1.2, 0, 0.05], [0.42, r * 0.82, r * 0.86], [1.15, r * 0.86, r * 0.9, 0, -0.03], [1.7, r * 1.12, r * 1.2, 0, 0.08], [2.7, r * 1.35, r * 1.5, 0, 0.14]], 9)
    m.surface = tile.tooth
    for (const a of [-0.75, -0.25, 0.25, 0.75]) m.at([Math.sin(a) * r * 1.02, 0.09, 0.05 + Math.cos(a) * r * 1.12], a, () => m.box('#b8ab8c', 0, 0, 0, 0.15, 0.17, 0.12))
  } else {
    m.lathe(ink, [[0.05, 0.2, 0.24], [0.3, 0.2, 0.22, 0, -0.04], [1.05, 0.17, 0.2, 0, -0.34], [1.45, 0.3, 0.36, 0, -0.22], [2.7, 0.52, 0.66, 0, 0.12]], 8)
    for (const a of [-0.55, 0, 0.55]) { m.surface = tile.hide; m.beam(light, [Math.sin(a) * 0.1, 0.12, Math.cos(a) * 0.1], [Math.sin(a) * 0.74, 0.08, Math.cos(a) * 0.74], 0.19, 0.17); m.surface = tile.tooth; m.beam('#c9bd9d', [Math.sin(a) * 0.74, 0.1, Math.cos(a) * 0.74], [Math.sin(a) * 0.98, 0.0, Math.cos(a) * 0.98], 0.08) }
    m.surface = tile.hide
    m.beam(dark, [0, 0.12, -0.08], [0, 0.1, -0.42], 0.13)
  }
  const leg = m.finish(false), root = new Cut(press).finish()
  root.add(leg)
  return instance(root, { on: 1e9 }, (_clip, t) => {
    const into = Math.min(1, t / 0.13) ** 0.6, out = Math.max(0, Math.min(1, (t - 0.55) / 0.45)), y = TOP - 1.95 * (into - out * out)
    leg.visible = t < 1.05
    leg.position.set(0.05 * Math.sin(t * 17) * (1 - out), y, 0)
    leg.rotation.set(0.06 * Math.sin(t * 9), 0, 0.05 * Math.sin(t * 13))
  })
})
