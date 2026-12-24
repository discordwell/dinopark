import { portrait } from '../wildlife.ts'
import { Cut, blue, define, footprint, gold, ink, instance, paper, red, sea, tau, tile, type V } from '../kit.ts'
import { wornDress } from '../corner/index.ts'

// The two banners swing on the brass crossbar. The catenary below is fixed.
export default define('prop.flags', (press, variant) => {
  const m = new Cut(press), cloth = new Cut(press), worn = wornDress(variant), face = worn ? 0 : variant
  for (const s of [-1, 1]) {
    const x = s * 2.24
    m.box(worn?.frame ?? sea, x, 2.64, 0, .177, 5.28, .18)
    m.box(ink, x, .26, 0, .5, .52, .5)
    m.box(gold, x, .57, 0, .36, .14, .36)
    m.post(gold, x, 5.31, 0, .194, .32, .093, 6)
    const a = s * 1.18, col = worn ? worn.board[0] : s < 0 ? red : gold
    cloth.surface = m.night ? tile.leaflet : tile.enamel
    cloth.panel(col, a, -.885, 0, 1.746, 1.77)
    cloth.panel(paper, a, -1.635, .009, 1.746, .124)
    for (const d of [-1, 1])
      cloth.tri(col, [a, -1.77, 0], [a + d * .873, -1.77, 0], [a + d * .873, -2.34, 0])
    for (const z of [-.017, .017]) cloth.label(m.night ? portrait(face, true) : footprint, a, -.884, z, 1.24, 1.218)
  }
  m.box(gold, 0, 5.096, 0, 4.94, .128, .147)
  const cord = (i: number): V => [i * .56, 2.355 + .025 * i * i, .02]
  for (let i = -4; i < 4; i++) {
    const a = cord(i), b = cord(i + 1)
    m.beam(paper, a, b, .045)
    m.tri((worn ? [...worn.cloth, ...worn.board] : [blue, red, paper, gold])[(i + 4) % 4]!, a, b, [a[0] + .28, a[1] - .89, .129])
  }
  m.shadowShape(c => {
    for (const x of [-2.24, 2.24]) c.panel(ink, x, 2.6, 0, .17, 5.2)
    c.panel(ink, 0, 4.11, 0, 4, 2)
  })
  const root = m.finish(), flags = cloth.finish(false)
  flags.position.y = 5.1
  root.add(flags)
  return instance(root, { flutter: 2 }, (_, seconds) => {
    const t = tau * seconds / 2
    flags.rotation.x = m.night ? 0 : -.105 - .17 * Math.sin(t) - .079 * Math.sin(3 * t + 1)
  })
})
