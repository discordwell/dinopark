import { Cut, define, instance, random, tile } from '../kit.ts'
import { K } from '../keeper.ts'

// Where a pen's animal lies: straw trodden into a ring inside a kerb of old sleepers, a heat lamp over it on a bent arm,
// left burning. Its post stands on the far side (-Z), so the light falls between it and the way in.
export default define('keeper.bed', (press) => {
  const m = new Cut(press)
  const next = random(77)
  // The kerb: eight sleepers, two shifted by something heavy lying down against them.
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8
    const out = i === 2 || i === 5 ? 2.02 : 1.86
    m.at([Math.sin(a) * out, 0.1, Math.cos(a) * out], a + (i === 2 ? 0.2 : i === 5 ? -0.16 : 0), () => m.box(i % 3 ? '#5c4a2e' : '#6e5a38', 0, 0, 0, 1.4, 0.24, 0.26))
  }
  // The straw: a flattened middle, a tussocked edge.
  m.disc('#7c6836', 0, 0.05, 0, 1.75, 1.75, 14, 0.06)
  m.disc('#9a8243', 0.1, 0.07, 0.12, 1.2, 1.05, 12, 0.12)
  m.disc('#6b5a2f', 0.14, 0.085, 0.16, 0.72, 0.55, 10, 0.1)
  for (let i = 0; i < 26; i++) {
    const a = next() * Math.PI * 2
    const r = 1.1 + next() * 0.62
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r]
    const [w, h] = [0.12 + next() * 0.16, 0.12 + next() * 0.2]
    m.tri(i % 3 ? '#b39a52' : '#8a7439', [x - w, 0.05, z], [x + w, 0.05, z + 0.05], [x + (next() - 0.5) * 0.3, 0.05 + h, z + (next() - 0.5) * 0.3])
  }
  // The post, its arm, the shade and the lamp in it.
  m.box(K.iron, 0, 1.3, -1.95, 0.14, 2.6, 0.14)
  m.beam(K.iron, [0, 2.55, -1.95], [0, 2.72, -0.6], 0.09)
  m.beam(K.iron, [0, 1.9, -1.95], [0, 2.62, -1.2], 0.06)
  m.box(K.soot, 0, 2.6, -0.5, 0.05, 0.24, 0.05)
  m.lathe((_, j) => (j ? '#7a3d22' : K.iron), [[2.5, 0.09, 0.09, 0, -0.5], [2.46, 0.14, 0.14, 0, -0.5], [2.24, 0.36, 0.36, 0, -0.5]], 9, false)
  m.surface = tile.interlock
  m.disc('#a8441c', 0, 2.27, -0.5, 0.33, 0.33, 9)
  m.disc('#ee7f33', 0, 2.255, -0.5, 0.15, 0.15, 8)
  m.surface = tile.enamel
  return instance(m.finish(false))
})
