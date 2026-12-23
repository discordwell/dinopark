/** The garden by the design model. Every piece is still a plain box of its size: replace each. */
import type { Cut } from '../../ink.ts'
import type { GardenHand } from '../seam.ts'

const box = (m: Cut, w: number, h: number, d: number): void => { m.box('#b9c4c9', 0, h / 2, 0, w, h, d); m.shadowShape((c) => c.box('#123849', 0, h / 2, 0, w, h, d)) }

export const garden: GardenHand = {
  leaves: ['#0f5b47', '#1f8a4d', '#63b63e', '#b0de45'],
  hedge: (m) => box(m, 6, 2.8, 2.4), wall: (m) => box(m, 6, 4.6, 0.8), roof: (m) => m.box('#b9c4c9', 0, 6.1, 0, 24, 1, 24), flowers: (m) => box(m, 5.6, 0.6, 5.6), trees: (m) => box(m, 5.4, 9, 5.4),
  bench: (m) => box(m, 3.5, 1, 1), lamp: (m) => box(m, 0.4, 6, 0.4), lampGlass: (m) => m.box('#fff0b8', 0, 6.5, 0, 1, 1, 1), stall: (m) => box(m, 5, 4.6, 4), fountain: (m) => box(m, 10, 1, 10),
  arch: (m) => { for (const s of [-1, 1]) m.box('#b9c4c9', s * 5.2, 3, 0, 1, 6, 1); m.box('#b9c4c9', 0, 7, 0, 11.4, 1.5, 1) },
  tub: (m) => m.box('#b9c4c9', 0, 0.4, 0, 5, 0.8, 5), plinth: (m) => m.box('#b9c4c9', 0, 1.2, 0, 5, 2.4, 5),
  rack: (m) => box(m, 5, 2, 2), pool: (m) => m.disc('#2ec4c7', 0, 0.1, 0, 5.5, 5.5), shade: (m) => box(m, 9, 11, 9), post: (m) => box(m, 1.4, 4, 1.4),
}
