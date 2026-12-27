/** R434, 650: the stables' saddle (island/facilities.ts `saddle`, which is cut for a triceratops 3.9 m tall and sits as high on another as its back is), as it hangs once nobody is in it. */
import { type Cut, tile, type V } from '../ink.ts'

/** Which of his the grooms can saddle, and how the saddle sits on each: how large, how far up, and how far it has slipped round the body (radians, over to its left) about the line `axis` high. */
export const SADDLED = [
  { species: 'triceratops', times: 1, up: 0, axis: 2.05, round: 0.62, reach: 1.24 },
  { species: 'stegosaurus', times: 0.94, up: -0.12, axis: 1.95, round: 0.7, reach: 1.12 },
  { species: 'diplodocus', times: 1.35, up: 0.7, axis: 3.4, round: 0.5, reach: 1.75 },
] as const

export function slipped(m: Cut, on: (typeof SADDLED)[number]): void {
  const k = on.times, a = on.axis
  m.surface = tile.enamel
  m.at([0, a, -0.44], 0, () => {
    const y = (h: number): number => h * k + on.up - a
    m.box('#8e3a2c', 0, y(2.96), 0, 2.3 * k, 0.2, 1.5 * k)
    m.box('#9c4928', 0, y(3.14), 0, 1.5 * k, 0.3, 1.2 * k)
    for (const s of [-1, 1]) m.box('#c9952f', 0, y(3.36), s * 0.58 * k, 1.42 * k, 0.42, 0.2)
    for (const s of [-1, 1]) { m.box('#8e3a2c', s * on.reach, y(2.55), 0, 0.14, 0.95 * k, 1.35 * k); m.box('#29322f', s * (on.reach + 0.09), y(2), 0.1, 0.1, 1.2 * k, 0.16); m.box('#a4b4ad', s * (on.reach + 0.1), y(1.4), 0.1, 0.3, 0.1, 0.4) }
  }, 1, on.round)
  // The rein, from the pommel forward and down into the grass.
  const pts: V[] = [[0.7 * k, on.axis + 1.05 * k, 0.4], [1.2 * k, on.axis + 0.2, 1.5 * k], [1.35 * k, 0.6, 2.4 * k], [1.5 * k, 0.05, 3 * k], [1.2 * k, 0.04, 4 * k]]
  for (let i = 0; i + 1 < pts.length; i++) m.beam('#5b4630', pts[i]!, pts[i + 1]!, 0.07)
}
