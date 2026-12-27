import { Cut, PI, random, tile, type Press } from '../ink.ts'
import { K } from '../keeper.ts'
import { egg } from '../halls/a-hatchery.ts'
import type { Corner, Third } from './seam.ts'

const duck = '#477d77', pale = '#6d9f95', straw = '#cb913e', cotton = '#fee3b3'
/** The cabinet: its middle, its width, its back and its front; and the heights its shelves stand at. The third is before his eyes. */
const C = { x: -0.99, w: 1.1, back: -0.68, front: -0.02 } as const, SHELVES = [0.42, 0.86, 1.3, 1.74] as const
/** The one that moves: on the third shelf, on the side that is his. */
const MOVES = { x: C.x + 0.24, z: -0.17, y: SHELVES[2] + 0.13, size: 0.52 } as const

function lit(m: Cut, draw: () => void): void { const s = m.surface; m.surface = tile.interlock; draw(); m.surface = s }

function cabinet(m: Cut, wrong: Third): void {
  const deep = C.front - C.back, z = (C.front + C.back) / 2, half = C.w / 2, rand = random(41 + wrong)
  // An oven's body in the green of the hatchery, its corners worn; a door of glass from the knee to over his head.
  m.box(K.soot, C.x, 0.05, z, C.w - 0.04, 0.1, deep - 0.04)
  m.box(duck, C.x, 0.22, z, C.w, 0.26, deep)
  m.box(duck, C.x, 2.12, z, C.w, 0.26, deep)
  m.box(duck, C.x, 1.17, C.back + 0.03, C.w, 1.66, 0.06)
  for (const s of [-1, 1]) {
    m.box(duck, C.x + s * (half - 0.03), 1.17, z, 0.06, 1.66, deep)
    m.box(K.bright, C.x + s * (half - 0.012), 1.17, C.front + 0.004, 0.022, 1.7, 0.01)
  }
  lit(m, () => m.panel('#3a2413', C.x, 1.17, C.back + 0.064, C.w - 0.12, 1.64))
  SHELVES.forEach((y, k) => {
    const cold = wrong === 1 && k === 1
    m.box(K.steel, C.x, y - 0.02, z, C.w - 0.12, 0.03, deep - 0.1)
    m.box('#9b6b36', C.x, y + 0.012, z, C.w - 0.14, 0.04, deep - 0.14)
    for (let i = 0; i < 16; i++) m.at([C.x - 0.44 + rand() * 0.88, y + 0.034, z - 0.2 + rand() * 0.42], rand() * 3, () => m.tri(i % 3 ? '#ffce65' : straw, [-0.09, 0, -0.02], [0.08, 0.004, -0.04], [0.05, 0.05 + rand() * 0.05, 0.03]))
    for (let i = 0; i < 4; i++) {
      const x = C.x - 0.38 + i * 0.25, zz = z + (i % 2 ? 0.1 : 0.17)
      if (k === 2 && i === 2) continue
      if (wrong === 0 && k === 2 && i === 1) { m.disc('#241612', x, y + 0.04, zz, 0.085, 0.085, 9); continue }
      if (cold) { m.lathe((_, j) => ['#4f5450', '#7b817b', '#8b918a', '#9aa097'][j]!, [[y + 0.03, 0.055, 0.055, x, zz], [y + 0.09, 0.115, 0.115, x, zz], [y + 0.18, 0.118, 0.118, x, zz], [y + 0.29, 0.04, 0.04, x, zz]], 8); continue }
      egg(m, x, zz, (i % 2 ? -0.2 : 0.16) + 0.1 * (rand() - 0.5), 0.5 + 0.07 * rand(), y + 0.13)
      if (i % 2 === 0) egg(m, x + 0.12, zz - 0.2, 0.2, 0.46, y + 0.12)
    }
    // A tube under the shelf over them.
    if (!cold) lit(m, () => m.box('#ffb95a', C.x, y + 0.385, z + 0.12, C.w - 0.22, 0.026, 0.05))
    m.box(K.iron, C.x, y + 0.405, z + 0.12, C.w - 0.18, 0.02, 0.09)
    for (let i = 0; i < 4; i++) m.box(K.bone, C.x - 0.38 + i * 0.25, y - 0.012, C.front - 0.045, 0.1, 0.05, 0.006)
  })
  // The door: its frame, and three bars of it before the glass. Ajar, it stands out into the room toward the wall's side.
  const door = (): void => {
    for (const s of [0, 1]) m.box(pale, s * (C.w - 0.05) + 0.025, 0.83, 0.02, 0.06, 1.7, 0.04)
    for (const y of [0.01, 0.42, 0.86, 1.3, 1.66]) m.box(pale, C.w / 2, y, 0.02, C.w - 0.04, y === 0.01 || y === 1.66 ? 0.07 : 0.026, 0.04)
    m.box(K.bright, C.w - 0.1, 0.82, 0.07, 0.03, 0.3, 0.03)
    if (wrong === 2) for (let i = 0; i < 3; i++) lit(m, () => m.beam('#ffe2ac', [C.w - 0.52 + i * 0.075, 1.2 + i * 0.02, 0.002], [C.w - 0.4 + i * 0.085, 0.9 + i * 0.015, 0.002], 0.009, 0.003))
  }
  m.at([C.x - half, 0.34, C.front], wrong === 0 ? -0.5 : 0, door)
  // On its head a dial, whose needle has a green to stand in, and a cage over a lamp.
  m.at([C.x + 0.3, 2.12, C.front + 0.01], 0, () => {
    m.at([0, 0, 0], 0, () => { m.disc(K.soot, 0, 0.004, 0, 0.1, 0.1, 14); m.disc(K.bone, 0, 0.01, 0, 0.082, 0.082, 14) }, 1, 0, PI / 2)
    m.quad('#4f8a4e', [-0.03, 0.04, 0.014], [0.03, 0.04, 0.014], [0.042, 0.066, 0.014], [-0.042, 0.066, 0.014])
    m.beam(K.rust, [0, -0.01, 0.016], wrong === 1 ? [-0.055, 0.01, 0.016] : [0.012, 0.062, 0.016], 0.009, 0.004)
  })
  m.box(K.bone, C.x - 0.18, 2.12, C.front + 0.006, 0.42, 0.1, 0.008)
  if (wrong === 1) {
    m.quad('#4a5648', [C.x - 0.5, 1.12, C.front + 0.05], [C.x + 0.1, 1.05, C.front + 0.05], [C.x + 0.12, 1.4, C.front + 0.045], [C.x - 0.52, 1.4, C.front + 0.045])
    m.quad('#3a4639', [C.x - 0.4, 0.8, C.front + 0.06], [C.x - 0.05, 0.86, C.front + 0.06], [C.x + 0.1, 1.05, C.front + 0.05], [C.x - 0.5, 1.12, C.front + 0.05])
  }
  if (wrong === 0) for (let i = 0; i < 7; i++) m.at([C.x + 0.1 + rand() * 0.5, 0.012, C.front + 0.06 + rand() * 0.26], rand() * 6, () => m.tri(i % 2 ? '#ffce65' : straw, [-0.1, 0, -0.02], [0.1, 0.002, -0.03], [0.04, 0.03, 0.03]))
  void cotton
}

export const breeding: Corner = {
  still: (m, _plan, wrong) => cabinet(m, wrong),
  moves(press: Press, _plan, _wrong) {
    const m = new Cut(press)
    egg(m, 0, 0, 0, MOVES.size, 0.1)
    const root = m.finish(false)
    root.position.set(MOVES.x, MOVES.y - 0.1, MOVES.z)
    return {
      root,
      // Still for a while, then it rocks in its hollow, twice, and is still.
      pose(t) { const k = t % 4.7, on = k < 1.5 ? Math.sin((PI * k) / 1.5) : k > 2.1 && k < 2.9 ? 0.5 * Math.sin((PI * (k - 2.1)) / 0.8) : 0; root.rotation.set(0.05 * on * Math.sin(k * 15), 0, -0.16 + 0.2 * on * Math.sin(k * 17)) },
    }
  },
  lamps: () => [[C.x + 0.1, 1.55, 0.22, 2.1, undefined, 'brood']],
}
