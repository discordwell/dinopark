/**
 * What children play on (R439), each on one spot of six metres with its front to +Z: a swing for two under a bar with a stegosaurus's plates along it, a see-saw, and a sandpit with a
 * long-necked beast of boards in it to climb on. What moves is drawn by itself round its own pivot, at [0, 0, 0]: whoever lays the garden hangs it there (game/builder/playParts.ts).
 */
import { type Cut, gold, ink as dark, paper, PI, sea, tau } from '../ink.ts'

const WOOD = '#a4562f', BOARD = '#cf7c3e', PALE = '#e8a765', SAND = '#ecc98a', TROD = '#d3a868', ROPE = '#f3dfb0'

/** Where what moves hangs, and where children sit on each: metres of the piece's own frame; the see-saw's farthest way down, radians; and on the sandpit's places how each looks. */
export const PLAY_SHAPE = {
  swing: { bar: 3.3, rope: 2.62, seats: [-1.18, 1.18] },
  seesaw: { axle: 0.82, sits: 1.92, above: 0.1, tilt: 0.27 },
  sandpit: { sits: [{ x: 0.1, y: 1.62, z: -0.55, facing: PI / 2 }, { x: -1.25, y: 0.3, z: 1.2, facing: 2.4 }, { x: 1.15, y: 0.3, z: 1.3, facing: -2.5 }] },
} as const

/** A trim that is seen beside the colour he chose. */
const trimOf = (col: string): string => (col === gold ? sea : gold)

export function swing(m: Cut, col: string): void {
  const { bar, seats } = PLAY_SHAPE.swing, trim = trimOf(col)
  m.disc(SAND, 0, 0.03, 0, 2.75, 2.3, 14)
  for (const x of seats) m.disc(TROD, x, 0.05, 0, 0.55, 1.35, 10)
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) m.beam(col, [s * 2.66, 0, z * 1.3], [s * 2.42, bar, z * 0.09], 0.2)
    m.box(paper, s * 2.58, 1.2, 0, 0.13, 0.16, 1.66)
    m.box(trim, s * 2.42, bar, 0, 0.34, 0.4, 0.44)
  }
  m.box(WOOD, 0, bar, 0, 4.9, 0.22, 0.24)
  // The plates along its back, the largest in the middle.
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.62, h = 0.62 - Math.abs(i - 3) * 0.1, w = 0.27, y = bar + 0.1, c = i % 2 ? trim : col
    m.tri(c, [x - w, y, 0.05], [x + w, y, 0.05], [x, y + h, 0.05])
    m.tri(c, [x + w, y, -0.05], [x - w, y, -0.05], [x, y + h, -0.05])
  }
  for (const x of seats) for (const s of [-1, 1]) m.box(dark, x + s * 0.31, bar - 0.14, 0, 0.1, 0.14, 0.32)
  m.shadowShape((c) => {
    c.box(dark, 0, bar, 0, 4.9, 0.3, 0.3)
    for (const s of [-1, 1]) for (const z of [-1, 1]) c.beam(dark, [s * 2.66, 0, z * 1.3], [s * 2.42, bar, 0], 0.22)
  })
}
/** One seat on its two ropes, hung from the bar. */
export function swingSeat(m: Cut, col: string): void {
  const { rope } = PLAY_SHAPE.swing
  for (const s of [-1, 1]) m.box(ROPE, s * 0.31, -rope / 2, 0, 0.065, rope, 0.065)
  m.box(col, 0, -rope, 0, 0.84, 0.1, 0.36)
  for (const s of [-1, 1]) m.box(WOOD, s * 0.31, -rope + 0.01, 0, 0.12, 0.16, 0.4)
}

export function seesaw(m: Cut, col: string): void {
  const { axle } = PLAY_SHAPE.seesaw, trim = trimOf(col)
  m.disc(SAND, 0, 0.03, 0, 2.8, 1.35, 14)
  for (const s of [-1, 1]) {
    // A tyre half in the ground, for each end to come down on.
    m.at([s * 2.15, 0.02, 0], 0, () => m.lathe(dark, [[-0.13, 0.27, 0.27], [0.13, 0.27, 0.27]], 10), 1, 0, PI / 2)
    m.beam(col, [s * 0.52, 0, 0.42], [s * 0.05, axle - 0.05, 0.34], 0.16)
    m.beam(col, [s * 0.52, 0, -0.42], [s * 0.05, axle - 0.05, -0.34], 0.16)
  }
  m.box(trim, 0, axle - 0.08, 0, 0.2, 0.2, 0.92)
  m.shadowShape((c) => c.box(dark, 0, axle / 2, 0, 0.7, axle, 0.8))
}
/** The plank on its axle: a seat, a bar to hold and a beast's snout at either end. */
export function seesawPlank(m: Cut, col: string): void {
  const { sits, above } = PLAY_SHAPE.seesaw, trim = trimOf(col)
  m.box(BOARD, 0, 0, 0, 4.5, 0.13, 0.4)
  for (const s of [-1, 1]) {
    m.box(col, s * sits, above, 0, 0.62, 0.1, 0.48)
    m.box(dark, s * 1.36, 0.3, 0, 0.07, 0.56, 0.07)
    m.box(trim, s * 1.36, 0.58, 0, 0.09, 0.09, 0.62)
    // Its snout, with a horn.
    m.box(col, s * 2.42, 0.1, 0, 0.36, 0.34, 0.36)
    m.lathe(paper, [[0.26, 0.09, 0.09, s * 2.48], [0.52, 0.015, 0.015, s * 2.56]], 5)
    for (const z of [-1, 1]) m.box(dark, s * 2.44, 0.16, z * 0.185, 0.08, 0.08, 0.02)
  }
  m.shadowShape((c) => c.box(dark, 0, 0, 0, 4.9, 0.2, 0.42))
}

export function sandpit(m: Cut, col: string): void {
  const trim = trimOf(col), r = 2.68
  m.disc(SAND, 0, 0.24, 0, r, r, 16)
  for (const [x, z, w] of [[-1.7, 0.4, 0.6], [1.9, 0.2, 0.5], [0, 1.9, 0.55]] as const) m.lathe('#f6dba4', [[0.22, w, w * 0.8, x, z], [0.46, w * 0.2, w * 0.16, x, z]], 7)
  // Its rim: short round posts in two colours, side by side.
  for (let i = 0; i < 20; i++) { const a = (i * tau) / 20; m.post(i % 2 ? col : paper, Math.sin(a) * r, 0.24, Math.cos(a) * r, 0.33, i % 4 === 1 ? 0.62 : 0.48, 0.3, 6) }
  // The beast: planks round a barrel, four stout legs, a neck to hold on by and a tail to come down.
  m.at([-0.05, 0, -0.55], 0, () => {
    for (const x of [-0.72, 0.72]) for (const z of [-0.34, 0.34]) m.post(WOOD, x, 0.5, z, 0.17, 1, 0.15, 6)
    m.at([0, 1.12, 0], 0, () => m.lathe((_, k) => (k % 2 ? BOARD : PALE), [[-1.2, 0.2, 0.2], [-0.8, 0.42, 0.4], [-0.3, 0.5, 0.48], [0.3, 0.5, 0.48], [0.8, 0.4, 0.38], [1.2, 0.18, 0.18]], 8), 1, PI / 2)
    m.box(col, 0.1, 1.38, 0, 0.74, 0.46, 1.04)
    m.beam(BOARD, [0.95, 1.2, 0], [1.72, 2.36, 0], 0.32)
    m.beam(PALE, [1.66, 2.26, 0], [1.98, 2.7, 0], 0.26)
    m.box(BOARD, 2.16, 2.74, 0, 0.62, 0.28, 0.32)
    m.box(trim, 1.64, 2.12, 0, 0.32, 0.16, 0.44)
    for (const s of [-1, 1]) m.box(dark, 2.2, 2.81, s * 0.165, 0.09, 0.09, 0.02)
    m.beam(BOARD, [-1, 1.16, 0], [-1.86, 0.68, 0], 0.32)
    m.beam(PALE, [-1.8, 0.7, 0], [-2.44, 0.36, 0], 0.22)
    for (let i = 0; i < 3; i++) m.box(trim, -0.32, 0.5 + i * 0.32, 0.5, 0.5, 0.09, 0.14)
  })
  // Somebody's bucket and spade.
  m.post(trim, -0.35, 0.4, 1.5, 0.17, 0.32, 0.22, 7)
  m.beam(col, [0.1, 0.26, 1.7], [0.52, 0.36, 1.45], 0.08)
  m.box(trim, 0.6, 0.36, 1.4, 0.2, 0.05, 0.18)
  m.shadowShape((c) => { c.box(dark, 0, 1.1, -0.55, 2.4, 1, 0.9); c.beam(dark, [0.9, 1.2, -0.55], [1.9, 2.7, -0.55], 0.3); c.post(dark, 0, 0.24, 0, r, 0.45, r, 12) })
}

/** The children's coats, thrown over the back of a bench: a red one and a yellow one, their sleeves hanging. Its top is where the bench's is. */
export function coats(m: Cut): void {
  for (const [x, col, deep, lining] of [[-0.24, '#ed4034', '#b92a22', '#ffd9a8'], [0.26, '#ffcf3f', '#d99a1c', '#fff5d5']] as const) {
    m.box(col, x, 0.05, 0, 0.44, 0.12, 0.26)
    m.box(col, x, -0.2, 0.14, 0.44, 0.46, 0.07)
    m.box(deep, x, -0.17, -0.14, 0.42, 0.4, 0.06)
    m.box(lining, x, 0.12, 0.03, 0.2, 0.05, 0.16)
    for (const s of [-1, 1]) m.beam(deep, [x + s * 0.19, 0.02, 0.17], [x + s * 0.25, -0.42, 0.2], 0.1)
    for (let i = 0; i < 3; i++) m.box(lining, x, -0.06 - i * 0.13, 0.18, 0.05, 0.05, 0.02)
  }
}
