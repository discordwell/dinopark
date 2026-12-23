import { Cut, define, instance, PI, random, tile } from '../kit.ts'
import { K, pipe } from '../keeper.ts'

// The room's floor and ceiling. The floor has been hosed down every night for years: a painted way worn through, a grated
// drain across it, water standing where it has sunk. Six enamel shades hang under the beams with sodium lamps in them.
const LAMPS = [-7.4, 0, 7.4].flatMap((x) => [-4.6, 4.6].map((z) => [x, z] as const))
// Which of them are out, by the room's dress (roomDress.ts): none, or some, so that no two halls of a park lie in the same light.
const OUT: readonly (readonly number[])[] = [[], [1, 4, 5], [2], [0, 3], [3, 4]]
const outIn = (variant: number): readonly number[] => OUT[Math.max(0, variant % 5)]!
export default define('keeper.hall', (press, variant) => {
  const m = new Cut(press)
  const next = random(20261222)
  m.quad('#83857a', [-12, 0, -10], [12, 0, -10], [12, 0, 10], [-12, 0, 10])
  // Pours of different years, a hand apart in shade.
  for (const [x, z, w, d, col] of [[-6, -5, 12, 10, '#7b7e73'], [8, 5.4, 8, 9.2, '#8c8c7e'], [3, -7.6, 5, 4.8, '#6f7269']] as const) m.quad(col, [x - w / 2, 0.004, z - d / 2], [x + w / 2, 0.004, z - d / 2], [x + w / 2, 0.004, z + d / 2], [x - w / 2, 0.004, z + d / 2])
  for (const x of [-8, -4, 0, 4, 8]) m.box(K.joint, x, 0.006, 0, 0.05, 0.004, 20)
  for (const z of [-5, 0, 5]) m.box(K.joint, 0, 0.006, z, 24, 0.004, 0.05)
  // The painted way round the room, broken where wheels turn.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) if (next() > 0.18) m.box(K.ochre, -8.4 + i * 2.1, 0.009, s * 7.4, 1.5 + next() * 0.5, 0.004, 0.13)
    for (let i = 0; i < 7; i++) if (next() > 0.18) m.box(K.ochre, s * 9.4, 0.009, -6.3 + i * 2.1, 0.13, 0.004, 1.5 + next() * 0.5)
  }
  // The drain.
  m.box(K.soot, 0, 0.008, 1.8, 18, 0.006, 0.46)
  for (let i = 0; i < 45; i++) m.box(i % 5 ? K.steel : K.bright, -8.8 + i * 0.4, 0.02, 1.8, 0.12, 0.02, 0.42)
  m.surface = tile.pond
  for (const [x, z, rx, rz] of [[-3.1, 2.6, 1.5, 0.7], [5.4, -1.2, 0.9, 1.4], [-8.7, -3.2, 1.1, 0.8], [1.2, 6.2, 1.2, 0.6], [9, 3.4, 0.8, 1.3]] as const) m.disc(K.water, x, 0.012, z, rx, rz, 11, 0.16)
  m.surface = tile.enamel
  // Overhead: the slab, the beams, the duct down one side with its hangers, the mains down the other.
  m.quad('#5a5f55', [-12, 5, -10], [12, 5, -10], [12, 5, 10], [-12, 5, 10])
  for (let x = -10; x <= 10; x += 4) {
    m.box(K.iron, x, 4.84, 0, 0.12, 0.32, 20)
    m.box(K.iron, x, 4.68, 0, 0.34, 0.05, 20)
  }
  m.box(K.steel, 0, 4.36, -7.6, 24, 0.5, 0.86)
  for (let x = -11; x <= 11; x += 2) m.box(K.shade, x, 4.36, -7.6, 0.08, 0.56, 0.92)
  for (const x of [-6, 2, 9]) for (let i = 0; i < 4; i++) m.box(K.soot, x, 4.26 + i * 0.07, -7.16, 0.7, 0.035, 0.01)
  pipe(m, K.lagging, -12, 12, 4.4, 7.4, 0.2, 7)
  pipe(m, K.mint, -12, 12, 4.46, 6.95, 0.07, 6)
  pipe(m, K.iron, -12, 12, 4.46, 6.72, 0.05, 6)
  for (let x = -10; x <= 10; x += 4) m.box(K.iron, x, 4.62, 7.1, 0.08, 0.5, 1.1)
  // The shades.
  for (const [i, [x, z]] of LAMPS.entries()) {
    const out = outIn(variant).includes(i)
    m.box(K.iron, x, 4.36, z, 0.05, 0.6, 0.05)
    m.lathe((_, j) => (j === 0 ? K.iron : K.green), [[4.12, 0.1, 0.1, x, z], [4.02, 0.14, 0.14, x, z], [3.8, 0.52, 0.52, x, z]], 10, false)
    if (!out) m.surface = tile.interlock
    m.at([x, 3.83, z], 0, () => m.disc(out ? K.soot : '#c98f3f', 0, 0, 0, 0.5, 0.5, 10), 1, PI)
    m.at([x, 3.8, z], 0, () => m.disc(out ? K.shade : K.glow, 0, 0, 0, 0.2, 0.2, 8), 1, PI)
    m.surface = tile.enamel
  }
  return instance(m.finish(false))
}, (_clip, _t, variant) => LAMPS.filter((_, i) => !outIn(variant).includes(i)).map(([x, z]) => [x, 3.45, z, 4, undefined, 'hall']))
