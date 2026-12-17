import { type Cut, PI, paper, ink } from './ink.ts'

// A narrow shoulder to catch the sky and an inset steel hub on the outside.
export function tyre(m: Cut, side: number, x: number, z: number, radius: number) {
  m.at([side * x, radius, z], 0, () => {
    m.lathe('#1c2633', [[-0.28, 1, 1], [0.19, 1, 1], [0.3, 0.83, 0.83]], 12)
    m.post(paper, 0, 0.32, 0, 0.58, 0.06, 0.51, 8)
    m.disc(ink, 0, 0.36, 0, 0.27, 0.27, 8)
  }, radius, -side * PI / 2)
}
