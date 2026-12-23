import { Cut, PI, clamp, define, instance, tile, type V } from '../kit.ts'
import { K, plateOf, stencil, streak } from '../keeper.ts'

// The pressure door between a tunnel and the room, +Z to the room: a steel bulkhead with a round-cornered way through,
// its coaming, the leaf behind it with its six dogs and a wheel, which goes up into the wall over the way (till 2026-12-23 it swung back along the tunnel, into you). Over it, on the room's wall, the pen it
// leads to: the animal's plate and the pen's number. `open` 0 shut, 1 up.
const WIDE = 1.16
const HIGH = 2.36
const CUT = 0.34
/** The way through, from its foot on the left round to its foot on the right; `by` grows it. */
const way = (by: number, z: number): V[] => {
  const [w, h, c] = [WIDE + by, HIGH + by, CUT + by * 0.4]
  return [[-w, 0, z], [-w, h - c, z], [-w + c, h, z], [w - c, h, z], [w, h - c, z], [w, 0, z]]
}
export default define('keeper.door', (press, variant) => {
  const plate = Math.floor(variant / 10) % 10
  const pen = Math.floor(variant / 100)
  const m = new Cut(press)
  const inner = way(0, -0.2)
  const outer: V[] = [[-1.62, 0, -0.2], [-1.62, 2.3, -0.2], [-1.0, 3.02, -0.2], [1.0, 3.02, -0.2], [1.62, 2.3, -0.2], [1.62, 0, -0.2]]
  for (let i = 1; i < 6; i++) {
    m.quad(K.green, inner[i - 1]!, inner[i]!, outer[i]!, outer[i - 1]!)
    // The coaming, proud of the plate both ways, worn bright where shoulders go.
    const [a, b] = [way(0, 0.02), way(0, -0.42)]
    m.quad(i === 1 || i === 5 ? K.bright : K.steel, a[i - 1]!, a[i]!, b[i]!, b[i - 1]!)
    const [c, d] = [way(0, 0.02), way(0.14, 0.02)]
    m.quad(K.ochre, c[i - 1]!, c[i]!, d[i]!, d[i - 1]!)
    const e = way(0.14, -0.2)
    m.quad(K.iron, d[i - 1]!, d[i]!, e[i]!, e[i - 1]!)
  }
  m.box(K.steel, 0, 0.035, -0.2, 2.4, 0.07, 0.46)
  m.box(K.ochre, 0, 0.073, -0.02, 2.3, 0.006, 0.08)
  // The wall over the bulkhead up to the room's ceiling, and the corners the bulkhead's plate leaves.
  m.surface = tile.cladding
  m.quad(K.concrete, [-1.62, 2.98, -0.02], [1.62, 2.98, -0.02], [1.62, 5, -0.02], [-1.62, 5, -0.02])
  for (const s of [-1, 1]) m.quad(K.concrete, [s * 1.62, 2.2, -0.02], [s * 1.62, 3.0, -0.02], [s * 0.9, 3.0, -0.02], [s * 1.62, 2.2, -0.02])
  m.surface = tile.enamel
  m.box(K.iron, 0, 2.98, 0.02, 3.24, 0.12, 0.1)
  for (const s of [-1, 1]) m.box(K.iron, s * 1.56, 1.5, -0.04, 0.12, 3, 0.2)
  // The pen's board, its own lamp over it.
  m.box(K.soot, 0, 3.78, 0.06, 2.5, 1.16, 0.1)
  m.box(K.green, 0, 3.78, 0.085, 2.4, 1.06, 0.07)
  plateOf(m, plate, -0.6, 3.78, 0.14, 0.9)
  m.surface = tile.kerb
  stencil(m, String(pen), 0.56, 3.78, 0.126, 0.52 * String(pen).length, 0.72, 0.14)
  m.surface = tile.enamel
  m.box(K.iron, 0, 4.5, 0.2, 1.7, 0.09, 0.3)
  m.surface = tile.interlock
  m.box(K.amber, 0, 4.44, 0.24, 1.5, 0.04, 0.14)
  m.surface = tile.enamel
  streak(m, 1.2, 3.2, -0.014, 0.2, 0.9)
  const root = m.finish(false)

  const l = new Cut(press)
  l.surface = tile.armour
  // The leaf in its own frame: its hinge edge at X 0, its face to the room at +Z.
  const slab = way(-0.02, 0).map(([x, y]): [number, number] => [x + WIDE, y + 0.08])
  for (let i = 1; i < 5; i++) {
    l.tri(K.steel, [slab[0]![0], slab[0]![1], 0.06], [slab[i]![0], slab[i]![1], 0.06], [slab[i + 1]![0], slab[i + 1]![1], 0.06])
    l.tri('#5f726e', [slab[0]![0], slab[0]![1], -0.06], [slab[i]![0], slab[i]![1], -0.06], [slab[i + 1]![0], slab[i + 1]![1], -0.06])
  }
  for (let i = 0; i < 6; i++) {
    const [a, b] = [slab[i]!, slab[(i + 1) % 6]!]
    l.quad(K.bright, [a[0], a[1], -0.06], [b[0], b[1], -0.06], [b[0], b[1], 0.06], [a[0], a[1], 0.06])
  }
  l.surface = tile.enamel
  for (const z of [0.085, -0.085]) {
    for (const y of [0.62, 1.86]) l.box(K.iron, 1.1, y, z, 2.0, 0.1, 0.05)
    for (const [x, y] of [[0.24, 1.24], [2.06, 1.24], [2.06, 0.4], [2.06, 2.0], [0.24, 0.4], [0.24, 2.0]] as const) l.box(K.ochre, x, y, z * 1.25, 0.24, 0.09, 0.06)
    const side = z > 0 ? PI / 2 : -PI / 2
    l.at([1.16, 1.24, z * 1.9], 0, () => {
      l.lathe('#d9a441', [[-0.02, 0.3, 0.3], [0.03, 0.3, 0.3], [0.03, 0.22, 0.22], [-0.02, 0.22, 0.22], [-0.02, 0.3, 0.3]], 12, false)
      for (const r of [0, PI / 3, (2 * PI) / 3]) l.at([0, 0, 0], r, () => l.box('#b98a34', 0, 0, 0, 0.48, 0.04, 0.05))
      l.post(K.iron, 0, -0.05, 0, 0.07, 0.18)
    }, 1, 0, side)
  }
  const leaf = l.finish(false)
  leaf.position.set(-WIDE, 0, -0.34)
  root.add(leaf)
  const a = instance(root, { open: 1 }, (_, t) => {
    // Slow off its sill, then up, and a hand's breadth of it stays in sight under the lintel.
    const k = clamp(t)
    leaf.position.y = (HIGH - 0.1) * k * k * (3 - 2 * k)
  })
  a.setPose('open', 0)
  return a
}, () => [[0, 4.2, 0.9, 3, undefined, 'sodium']])
