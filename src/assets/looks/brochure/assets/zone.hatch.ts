import { Cut, PI, arc, clamp, define, ink, instance, paper, sides, tile, type V } from '../kit.ts'
import { downGlass, porthole, hatchSight } from '../porthole.ts'

// The raised back of the manhole gives the porthole a solid angle even
// at fence height. Pivot on the high tangent. The wheel rides the leaf.
/** Seen from its pen with the shaft itself under it (keeper.shaft): no picture of a lit well. */
const OPEN = 5
export default define(
  'zone.hatch',
  (press, variant) => {
    const slope = hatchSight.slope,
      c = Math.cos(slope),
      s = Math.sin(slope)
    const steel = '#667b79',
      lip = '#b2c1aa',
      iron = '#364e54',
      pitch = '#0b1d26'
    const bed = new Cut(press)
    bed.box('#727f79', 0, 0.71, -1.45, 4, 1.42, 0.69)
    bed.box('#b1b198', 0, 1.47, -1.45, 4, 0.1, 0.7)
    for (const sign of sides) {
      bed.box(iron, 1.65 * sign, 0.72, -1.09, 0.042, 1.44, 0.045)
      for (const y of [0.31, 1.16]) bed.box(ink, sign * 1.33, y, -1.093, 0.06, 0.06, 0.04)
    }
    const top = (i: number, r: number, y: number): V => {
      const [x, z] = arc(i, 14)
      return [x * r, 0.8 - s * z * r + c * y, c * z * r + s * y]
    }
    for (let i = 0; i < 14; i++) {
      const a = top(i, 1.08, -0.04),
        b = top(i + 1, 1.08, -0.04)
      bed.quad(i % 4 ? '#657370' : steel, [a[0], 0, a[2]], [b[0], 0, b[2]], b, a)
      bed.surface = tile.armour
      bed.quad(lip, a, b, top(i + 1, 0.92, -0.04), top(i, 0.92, -0.04))
      bed.surface = tile.enamel
    }
    // Branch home/room-art: from below, the well's last ring up to the seat, so no dark gap stands under it.
    if (variant >= 1 && variant <= OPEN) for (let i = 0; i < 14; i++) {
      const foot = (k: number): V => [arc(k, 14)[0] * 1.05, -0.1, arc(k, 14)[1] * 1.05]
      bed.quad(i % 4 === 2 ? '#6c7166' : '#8f9184', foot(i), foot(i + 1), top(i + 1, 1.06, -0.05), top(i, 1.06, -0.05))
    }
    bed.at(
      [0, 0.8, 0],
      0,
      () => {
        if (variant < 1 || variant > OPEN) {
          // Branch home/room-art: the lid up, the well below is lit: the one warm light on the ground, ring under ring.
          bed.surface = tile.interlock
          for (const [r, y, z, col] of [[0.93, -0.06, 0, '#4a3b1b'], [0.8, -0.057, 0.04, '#5f4c22'], [0.65, -0.054, 0.09, '#7a612b'], [0.48, -0.051, 0.14, '#987a37'], [0.31, -0.048, 0.18, '#c9a355']] as const) bed.disc(col, 0, y, z, r, r, 16)
          bed.surface = tile.enamel
          for (const x of [-0.35, 0.35]) bed.beam(steel, [x, -0.039, 0.78], [x * 0.68, -0.039, -0.5], 0.05)
          for (const z of [0.62, 0.33, 0.09, -0.13, -0.31]) bed.box(lip, 0, -0.032, z, 0.57 + 0.19 * z, 0.035, 0.043)
        }
        for (const x of [-0.32, 0.32]) bed.box(iron, x, 0, -0.96, 0.24, 0.21, 0.38)
        bed.beam(steel, [-0.53, 0.02, -1], [0.53, 0.02, -1], 0.16)
      },
      1,
      0,
      slope,
    )
    // When the heavy lip lifts, a line of warm light clears the reveal.
    bed.at(
      [0, 0.8, 0],
      0,
      () => {
        bed.surface = tile.interlock
        bed.lathe(
          '#ffecaf',
          [
            [-0.045, 0.922, 0.922],
            [-0.007, 0.922, 0.922],
          ],
          16,
          false,
        )
      },
      1,
      0,
      slope,
    )
    const root = bed.finish(false)
    const lid = new Cut(press)
    lid.surface = tile.armour
    // Leave the actual circular opening off centre. Two separate images
    // face away from each other inside a deep steel collar.
    lid.lathe(
      (i, j) => [iron, steel, iron, lip, i % 6 === 3 ? '#657877' : steel, iron][j]!,
      [
        [0, 0.342, 0.342, 0, 0.6],
        [0, 1, 1, 0, 1],
        [0.055, 1, 1, 0, 1],
        [0.096, 0.95, 0.95, 0, 1],
        [0.096, 0.88, 0.88, 0, 1],
        [0.096, 0.355, 0.355, 0, 0.6],
        [0.01, 0.34, 0.34, 0, 0.6],
      ],
      16,
      false,
    )
    for (let i = 0; i < 12; i++) {
      const [x, z] = arc(i, 12)
      lid.disc(iron, x * 0.824, 0.099, 1 + z * 0.824, 0.045, 0.045, 6)
    }
    lid.at([0, 0.09, 0.6], 0, () => downGlass(lid), 0.34, 0, -PI / 2)
    if (variant >= 1 && variant <= 4)
      lid.at([0, 0.003, 0.6], 0, () => porthole(lid, variant > 1 ? variant : 0), [-0.34, 0.34, 0.34], 0, -PI / 2)
    else {
      lid.disc('#547876', 0, 0.011, 0.6, 0.345, 0.345, 16)
      // A small warm inspection pane sits low in the pale pressure ring. It
      // gives the outside eye a destination before the wheel resolves close.
      lid.surface = tile.interlock
      lid.disc('#ffe4a2', 0, 0.14, 1.08, 0.18, 0.18, 12)
      lid.surface = tile.armour
    }
    lid.surface = tile.armour
    lid.lathe(
      (_, j) => [pitch, iron, lip, pitch][j]!,
      [
        [0.095, 0.419, 0.419, 0, 0.6],
        [0.119, 0.409, 0.409, 0, 0.6],
        [0.141, 0.38, 0.38, 0, 0.6],
        [0.141, 0.348, 0.348, 0, 0.6],
        [0.092, 0.336, 0.336, 0, 0.6],
      ],
      16,
      false,
    )
    lid.lathe(
      (_, j) => [iron, lip, pitch][j]!,
      [
        [-0.004, 0.46, 0.46, 0, 0.6],
        [-0.045, 0.418, 0.418, 0, 0.6],
        [-0.045, 0.344, 0.344, 0, 0.6],
        [-0.002, 0.338, 0.338, 0, 0.6],
      ],
      16,
      false,
    )
    for (let i = 0; i < 8; i++) {
      const [x, z] = arc(i, 8)
      lid.disc(iron, x * 0.386, -0.046, 0.6 + z * 0.386, 0.019, 0.019, 5)
    }
    lid.post(pitch, 0, 0.145, 1.38, 0.19, 0.09, 0.17, 10)
    lid.post(lip, 0, 0.204, 1.38, 0.1, 0.15, 0.076)
    const hinge = lid.finish(false)
    hinge.position.set(0, 0.8 + s, -c)
    root.add(hinge)
    const wheel = new Cut(press)
    wheel.surface = tile.armour
    wheel.lathe(
      (_, i) => [iron, '#c18224', '#ffca51', '#814916', iron][i]!,
      [
        [-0.037, 0.31, 0.31],
        [-0.033, 0.39, 0.39],
        [0.018, 0.4, 0.4],
        [0.052, 0.363, 0.363],
        [0.024, 0.31, 0.31],
        [-0.037, 0.31, 0.31],
      ],
      16,
      false,
    )
    for (let i = 0; i < 3; i++)
      wheel.at([0, 0, 0], (i * 2 * PI) / 3, () => wheel.box('#efae31', 0, 0, 0.19, 0.066, 0.052, 0.32))
    wheel.post(iron, 0, 0.01, 0, 0.11, 0.09, 0.09, 8)
    wheel.post(lip, 0, 0.069, 0, 0.055, 0.036, 0.055, 6)
    wheel.post(ink, 0, 0.087, 0.354, 0.048, 0.12)
    wheel.post(paper, 0, 0.155, 0.354, 0.057, 0.057)
    const handle = wheel.finish(false)
    handle.position.set(0, 0.28, 1.38)
    hinge.add(handle)
    const a = instance(root, { turn: 1, open: 1 }, (clip, t) => {
      handle.rotation.y = -PI * 1.5 * (clip === 'open' ? 1 : clamp(t))
      hinge.rotation.x = slope - (clip === 'open' ? 1.91 * clamp(t) : 0)
    })
    a.setPose('turn', 0)
    return a
  },
  () => [[0, 1.24, 0.37, 0.66]],
)
