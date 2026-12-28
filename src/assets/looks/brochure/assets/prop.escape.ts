/** What people let go of as the animals came out (core/land/place/escape.ts, R452): 0 a feed cart run off its lane, over on its side with its load spilt; 1 the stores' crates, burst. */
import { Cut, cream, define, instance, PI, red, sea, tile } from '../kit.ts'

const wood = '#a8753f', pale = '#d9ad6c', hay = '#c9a64a', straw = '#e6cd7c', iron = '#4d5a5e'

function wheel(m: Cut, r: number): void {
  m.lathe(iron, [[-0.05, r, r], [0.05, r, r]], 12)
  m.lathe(pale, [[-0.06, r * 0.72, r * 0.72], [0.06, r * 0.72, r * 0.72]], 12)
  for (const a of [0, PI / 2]) m.box(wood, 0, 0.07, 0, a === 0 ? r * 1.9 : 0.09, 0.03, a === 0 ? 0.09 : r * 1.9)
}

function cart(m: Cut): void {
  // Its bed stands on edge, the load slid out before it; one wheel under it, one in the air.
  m.at([0, 0.78, -0.25], 0, () => {
    m.box(wood, 0, 0, 0, 2.5, 1.3, 0.12)
    for (const x of [-1.19, 1.19]) m.box(pale, x, 0, 0.33, 0.1, 1.3, 0.62)
    for (const y of [-0.6, 0.6]) m.box(pale, 0, y, 0.33, 2.4, 0.1, 0.62)
    for (let i = -2; i < 3; i++) m.box(iron, i * 0.48, 0, -0.08, 0.05, 1.28, 0.03)
    m.at([0.45, 0.66, -0.34], 0, () => wheel(m, 0.46))
    m.beam(iron, [0.45, -0.5, -0.34], [0.45, 0.62, -0.34], 0.07)
  }, 1, 0, 0.16)
  m.at([0.45, 0.12, -0.62], 0, () => wheel(m, 0.46))
  for (const z of [-0.36, 0.34]) m.beam(wood, [1.2, 0.5, z * 0.6 - 0.1], [2.75, 0.12, z], 0.1)
  m.surface = tile.enamel
  for (const [x, z, r, h] of [[-0.2, 0.75, 1.05, 0.62], [-1.1, 1.1, 0.7, 0.36], [0.8, 1.25, 0.62, 0.32]] as const) m.lathe((i, j) => (j === 1 ? straw : i % 2 ? hay : '#a8873a'), [[0, r, r * 0.85], [h * 0.6, r * 0.62, r * 0.55], [h, r * 0.16, r * 0.14]].map(([y, a, b]) => [y!, a!, b!, x, z]) as never, 8)
  for (const [x, z, a] of [[1.6, 1.0, 0.5], [-1.9, 0.4, 1.1]] as const) m.at([x, 0.27, z], a, () => { m.box(hay, 0, 0, 0, 0.95, 0.5, 0.52); for (const s of [-0.24, 0.24]) m.box(red, s, 0, 0, 0.05, 0.52, 0.54) })
}

function crates(m: Cut): void {
  const box = (w: number, h: number, d: number, open: boolean): void => {
    for (const s of [-1, 1]) { m.box(wood, (s * w) / 2, h / 2, 0, 0.07, h, d); m.box(pale, 0, h / 2, (s * d) / 2, w, h, 0.07) }
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.box(iron, (x * w) / 2, h / 2, (z * d) / 2, 0.13, h + 0.04, 0.13)
    if (!open) m.box(pale, 0, h, 0, w + 0.08, 0.08, d + 0.08)
    else m.box('#5d4527', 0, h * 0.35, 0, w - 0.1, 0.06, d - 0.1)
  }
  m.at([-1.0, 0, -0.2], 0.2, () => box(1.4, 1.35, 1.25, true))
  m.at([-0.95, 1.36, -0.25], 0.5, () => box(1.1, 0.75, 1.0, false))
  // The next is over on its side, stove in, and what was in it before it.
  m.at([0.85, 0.62, 0.1], -0.35, () => box(1.25, 1.2, 1.2, true), 1, 0, 1.35)
  m.at([1.75, 0.05, 0.95], 0.8, () => m.box(pale, 0, 0, 0, 1.2, 0.07, 1.1))
  for (const [x, z, a] of [[0.4, 1.5, 0.3], [1.1, 1.9, 1.4], [-0.3, 1.35, 2.2], [2.2, 0.1, 0.9]] as const) m.at([x, 0.09, z], a, () => m.lathe((_, j) => (j === 1 ? cream : sea), [[-0.14, 0.12, 0.12], [0, 0.125, 0.125], [0.14, 0.12, 0.12]], 8), 1, PI / 2)
  for (const [x, z, a] of [[-0.6, 1.25, 0.4], [0.9, -1.1, 1.9], [2.0, 1.6, 2.6]] as const) m.at([x, 0.04, z], a, () => m.box(wood, 0, 0, 0, 0.9, 0.06, 0.16))
}

export default define('prop.escape', (press, variant) => {
  const m = new Cut(press)
  ;(variant === 1 ? crates : cart)(m)
  return instance(m.finish())
})
