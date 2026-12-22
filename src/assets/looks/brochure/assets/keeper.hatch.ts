import { Cut, PI, arc, clamp, define, instance, tile, type V } from '../kit.ts'
import { K } from '../keeper.ts'
import { downGlass, hatchSight, porthole } from '../porthole.ts'

// The keepers' hatch in a pen: a steel drum cut on the slope, standing in a low concrete block that generations have
// kerbed their barrows on. A bayonet ring with eight lugs holds the lid. The wheel draws the ring round until every lug
// stands in its gap; then the lid is only weight. Two hoops of tube to climb out by show its place over the grass.
const N = 20
const slope = hatchSight.slope
const [sin, cos] = [Math.sin(slope), Math.cos(slope)]
const EIGHTH = PI / 4
export default define('keeper.hatch', (press, variant) => {
  const under = variant >= 1 && variant <= 4
  const bed = new Cut(press)
  // The block: low, broad, its top edge worn pale, mud up its foot, the old warning paint nearly gone.
  const block = (r: number, y: number): V[] => [[-r, y, -r + 0.35], [-r + 0.4, y, -r], [r - 0.4, y, -r], [r, y, -r + 0.35], [r, y, r - 0.4], [r - 0.4, y, r], [-r + 0.4, y, r], [-r, y, r - 0.4]]
  const [low, mud, high, top] = [block(1.62, 0), block(1.6, 0.13), block(1.56, 0.42), block(1.46, 0.5)]
  for (let i = 0; i < 8; i++) {
    const k = (i + 1) % 8
    bed.quad('#4b4a35', low[i]!, low[k]!, mud[k]!, mud[i]!)
    bed.quad(i % 3 === 1 ? K.shade : K.concrete, mud[i]!, mud[k]!, high[k]!, high[i]!)
    bed.quad(K.bone, high[i]!, high[k]!, top[k]!, top[i]!)
    // Its top, open over the well.
    const inner = (j: number): V => {
      const [x, , z] = top[j]!
      const r = 1.03 / Math.hypot(x, z)
      return [x * r, 0.5, z * r]
    }
    bed.quad(K.shade, inner(i), inner(k), top[k]!, top[i]!)
  }
  for (let i = 0; i < 6; i++) {
    const x = -1 + i * 0.36
    if (i === 3) continue
    bed.quad(K.ochre, [x, 0.17, 1.592], [x + 0.18, 0.17, 1.592], [x + 0.26, 0.39, 1.57], [x + 0.08, 0.39, 1.57])
  }
  // The drum up to the slope, its flange and the eight fixed lugs under which the ring turns.
  const at = (i: number, r: number, y: number): V => {
    const [x, z] = arc(i, N)
    return [x * r, 0.8 - sin * z * r + cos * y, cos * z * r + sin * y]
  }
  for (let i = 0; i < N; i++) {
    const [a, b] = [at(i, 1.06, -0.05), at(i + 1, 1.06, -0.05)]
    bed.surface = tile.enamel
    bed.quad(i % 5 === 1 ? '#5d5a45' : '#67766f', [a[0], 0.2, a[2]], [b[0], 0.2, b[2]], b, a)
    bed.surface = tile.armour
    bed.quad(K.bright, at(i, 1.12, -0.05), at(i + 1, 1.12, -0.05), at(i + 1, 1.12, 0.03), at(i, 1.12, 0.03))
    bed.quad(K.bright, at(i, 1.12, 0.03), at(i + 1, 1.12, 0.03), at(i + 1, 0.94, 0.03), at(i, 0.94, 0.03))
    bed.quad(K.iron, at(i, 0.94, 0.03), at(i + 1, 0.94, 0.03), at(i + 1, 0.94, -0.12), at(i, 0.94, -0.12))
  }
  bed.surface = tile.enamel
  // Hinge posts, their pin, and the hoops.
  for (const s of [-1, 1]) {
    bed.box(K.shade, s * 0.62, 0.95, -1.16, 0.34, 1.5, 0.5)
    bed.box(K.bone, s * 0.62, 1.72, -1.16, 0.36, 0.05, 0.52)
    const hoop: V[] = [[s * 1.32, 0.45, -0.95], [s * 1.32, 1.75, -0.95], [s * 1.32, 1.98, -0.72], [s * 1.32, 1.98, 0.02], [s * 1.32, 1.75, 0.25], [s * 1.32, 0.45, 0.42]]
    for (let i = 1; i < hoop.length; i++) bed.beam(i % 2 ? K.ochre : K.soot, hoop[i - 1]!, hoop[i]!, 0.1)
  }
  bed.beam(K.iron, [-0.95, 1.42, -0.94], [0.95, 1.42, -0.94], 0.17)
  // Warm light round the seat, seen when the lid lifts; and the way down, when it stands up.
  bed.at([0, 0.8, 0], 0, () => {
    bed.surface = tile.interlock
    bed.lathe(K.amber, [[-0.11, 0.935, 0.935], [0.026, 0.935, 0.935]], N, false)
    if (!under) {
      bed.disc('#2c2412', 0, -0.13, 0, 0.94, 0.94, N)
      bed.disc('#6b5427', 0, -0.126, 0.1, 0.6, 0.66, 12)
      bed.surface = tile.enamel
      for (const x of [-0.3, 0.3]) bed.beam(K.bright, [x, -0.09, 0.8], [x * 0.7, -0.09, -0.55], 0.055)
      for (const z of [0.62, 0.33, 0.07, -0.16, -0.36]) bed.box(K.bright, 0, -0.08, z, 0.52 + 0.17 * z, 0.035, 0.05)
    }
    bed.surface = tile.enamel
  }, 1, 0, slope)
  const root = bed.finish(false)

  // The lid, domed, hinged on the high side: its frame's origin on the pin, its middle a metre down the slope.
  const lid = new Cut(press)
  lid.surface = tile.armour
  lid.lathe((i, j) => ['#5f726e', K.steel, i % 5 === 2 ? '#6d7d77' : K.steel, '#8a9a92', K.bright][j]!, [
    [0.0, 0.93, 0.93, 0, 1], [0.07, 0.93, 0.93, 0, 1], [0.12, 0.86, 0.86, 0, 1], [0.165, 0.6, 0.6, 0, 1.03], [0.18, 0.2, 0.2, 0, 1.2], [0.18, 0.02, 0.02, 0, 1.2],
  ], N, false)
  lid.lathe(K.iron, [[0.0, 0.93, 0.93, 0, 1], [0.0, 0.345, 0.345, 0, 0.6]], N, false)
  // The window: a deep collar on the dome with four clamps, light in it from below.
  lid.lathe((_, j) => [K.iron, K.bright, K.soot][j]!, [[0.08, 0.45, 0.45, 0, 0.6], [0.222, 0.425, 0.425, 0, 0.6], [0.222, 0.36, 0.36, 0, 0.6], [0.2, 0.345, 0.345, 0, 0.6]], 16, false)
  for (let i = 0; i < 4; i++) {
    const [x, z] = arc(i + 0.5, 4)
    lid.box(K.ochre, x * 0.42, 0.23, 0.6 + z * 0.42, 0.1, 0.04, 0.1)
  }
  lid.at([0, 0.206, 0.6], 0, () => downGlass(lid), 0.35, 0, -PI / 2)
  if (under) lid.at([0, 0.003, 0.6], 0, () => porthole(lid, variant > 1 ? variant : 0), [-0.34, 0.34, 0.34], 0, -PI / 2)
  else lid.disc(K.steel, 0, 0.011, 0.6, 0.345, 0.345, N)
  lid.surface = tile.armour
  lid.lathe((_, j) => [K.iron, K.bright, K.soot][j]!, [[-0.004, 0.46, 0.46, 0, 0.6], [-0.045, 0.418, 0.418, 0, 0.6], [-0.045, 0.344, 0.344, 0, 0.6], [-0.002, 0.338, 0.338, 0, 0.6]], N, false)
  // Its hinge arms, and the boss the wheel turns on.
  for (const s of [-1, 1]) lid.box('#5f726e', s * 0.42, 0.13, 0.24, 0.16, 0.12, 0.62)
  lid.post(K.iron, 0, 0.27, 1.36, 0.15, 0.16, 0.11, 10)
  const hinge = lid.finish(false)
  hinge.position.set(0, 0.8 + sin, -cos)
  root.add(hinge)

  // The locking ring: eight ochre lugs that stand under the flange's own at rest and in their gaps when it is free.
  const ring = new Cut(press)
  ring.surface = tile.armour
  ring.lathe((_, j) => [K.iron, '#55665f', K.iron][j]!, [[0.06, 1.0, 1.0], [0.1, 1.0, 1.0], [0.1, 0.9, 0.9], [0.06, 0.9, 0.9]], N, false)
  for (let i = 0; i < 8; i++) ring.at([0, 0.085, 0], i * EIGHTH, () => {
    ring.box(K.ochre, 0, 0, 1.03, 0.3, 0.07, 0.16)
    ring.box(K.iron, 0, 0.04, 1.03, 0.09, 0.02, 0.09)
  })
  const lock = ring.finish(false)
  lock.position.set(0, 0, 1)
  hinge.add(lock)

  const wheel = new Cut(press)
  wheel.surface = tile.armour
  wheel.lathe((i, j) => [K.iron, i % 4 === 0 ? K.iron : '#c9952f', i % 4 === 0 ? K.iron : '#f0bd52', '#8b5a1f', K.iron][j]!, [
    [-0.035, 0.34, 0.34], [-0.03, 0.43, 0.43], [0.025, 0.44, 0.44], [0.055, 0.395, 0.395], [0.025, 0.34, 0.34], [-0.035, 0.34, 0.34],
  ], N, false)
  for (let i = 0; i < 5; i++) wheel.at([0, 0, 0], (i * 2 * PI) / 5, () => wheel.beam('#b98a34', [0, 0.03, 0.05], [0, 0, 0.37], 0.06))
  wheel.post(K.iron, 0, 0.02, 0, 0.1, 0.12, 0.08, 8)
  // One spoke ends in a spinner, so every share of the turn stands at its own angle.
  wheel.post(K.soot, 0, 0.1, 0.39, 0.04, 0.14)
  wheel.post(K.bone, 0, 0.18, 0.39, 0.06, 0.09)
  const handle = wheel.finish(false)
  handle.position.set(0, 0.37, 1.36)
  hinge.add(handle)
  const a = instance(root, { turn: 1, open: 1 }, (clip, t) => {
    const turned = clip === 'open' ? 1 : clamp(t)
    handle.rotation.y = -PI * 1.5 * turned
    lock.rotation.y = -(EIGHTH / 2) * turned
    hinge.rotation.x = slope - (clip === 'open' ? 1.91 * clamp(t) : 0)
  })
  a.setPose('turn', 0)
  return a
})
