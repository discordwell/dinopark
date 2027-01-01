import { Cut, PI, clamp, define, ease, instance, paper, tile, type V } from '../kit.ts'
import { LAND } from '../../../../core/data/land.ts'

// The leaf of a round door in a pen (R465): steel, the keepers' paw on both its faces, the brightest of it, in a rim one finds in the dark, hung at its right: at its left his tunnel climbs to it beside the stair, and till 2027-01-01 the open leaf hung down into that. The ring it shuts in is the ground's (game/scene/below.ts).
const R = LAND.tunnel.high / 2 + 0.02
const [STEEL, RIM] = ['#404d53', '#8f8f80']
export default define('gate.round', (press) => {
  const root = new Cut(press).finish()
  const m = new Cut(press), n = 16
  const rim = (k: number, r: number, z: number): V => [R + Math.cos((2 * PI * k) / n) * r, R + Math.sin((2 * PI * k) / n) * r, z]
  for (const s of [1, -1] as const) {
    m.surface = tile.armour
    for (let k = 0; k < n; k++) {
      const [a, b] = s === 1 ? [k, k + 1] : [k + 1, k]
      m.tri(STEEL, [R, R, 0.06 * s], rim(a, R - 0.1, 0.06 * s), rim(b, R - 0.1, 0.06 * s))
      m.quad(RIM, rim(a, R - 0.1, 0.06 * s), rim(a, R, 0.05 * s), rim(b, R, 0.05 * s), rim(b, R - 0.1, 0.06 * s))
    }
    m.surface = tile.enamel
    m.box(paper, R, R - 0.14, 0.085 * s, 0.42, 0.32, 0.03)
    for (const [x, y] of [[-0.3, 0.14], [-0.1, 0.27], [0.1, 0.27], [0.3, 0.14]] as const) m.box(paper, R + x, R + y, 0.085 * s, 0.13, 0.17, 0.03)
    m.box('#e4b04c', R + 0.74, R - 0.05, 0.11 * s, 0.09, 0.42, 0.1)
  }
  const leaf = m.finish(false)
  root.add(leaf)
  const a = instance(root, { closed: 1, open: 0.6, bent: 1 }, (clip, t) => {
    leaf.position.set(R, 0, 0)
    // Shut it gives a little in its ring; it opens into the pen; and where the animal is out it stands wide.
    leaf.rotation.y = PI - (clip === 'open' ? 1.75 * ease(clamp(t / 0.6)) : clip === 'bent' ? 2.1 : t)
  })
  a.setPose('closed', 0)
  if (press.night) root.traverse((o) => { o.frustumCulled = false })
  return a
})
