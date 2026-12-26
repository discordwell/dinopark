/** The builder's plain version of each, so that the game runs before the design model has drawn them. */
import { type Cut, tile } from '../ink.ts'
import type { StillKind } from '../../../../contract/journey.ts'
import type { StillHand } from './seam.ts'

const IRON = '#425357', WOOD = '#8a6440', RED = '#c24a35', CREAM = '#efe3bd', YELLOW = '#e8b43c'
const STANDS: Readonly<Record<StillKind, (m: Cut, over: boolean) => void>> = {
  bicycle: (m) => { m.beam(RED, [-0.5, 0.8, 0], [0.5, 0.8, 0], 0.05); m.beam(RED, [-0.1, 0.35, 0], [0.5, 0.8, 0], 0.05); m.beam(RED, [-0.5, 0.8, 0], [-0.1, 0.35, 0], 0.05); m.box(IRON, -0.1, 0.15, 0, 0.26, 0.3, 0.14) },
  kettle: (m, over) => { m.box(WOOD, 0, 0.2, 0, 0.7, 0.4, 0.5); m.post(IRON, 0, 0.5, 0, 0.12, 0.2); m.post('#a4b4ad', 0, 0.62, 0, 0.16, 0.2, 0.12); if (!over) { m.surface = tile.interlock; m.post('#7fb4ff', 0, 0.45, 0, 0.09, 0.06) } },
  swing: (m) => { for (const x of [-0.7, 0.7]) for (const z of [-0.6, 0.6]) m.beam(WOOD, [x, 0, z], [x, 2.1, 0], 0.09); m.beam(WOOD, [-0.8, 2.1, 0], [0.8, 2.1, 0], 0.1) },
  telephone: (m) => { m.beam(WOOD, [0, 0, 0], [0, 1.05, 0], 0.12); m.box(IRON, 0, 0.95, 0.1, 0.34, 0.26, 0.2) },
  raincoat: (m) => { m.beam(IRON, [0, 0, 0], [0, 1.62, 0], 0.05); for (const x of [-0.12, 0.12]) m.box('#2f6d74', x, 0.12, 0.3, 0.12, 0.24, 0.24) },
  telescope: (m) => { for (const a of [0, 2.1, 4.2]) m.beam(IRON, [0, 1.25, 0], [Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5], 0.06) },
  easel: (m) => { for (const [x, z] of [[-0.4, 0.2], [0.4, 0.2], [0, -0.5]] as const) m.beam(WOOD, [0, 1.6, 0], [x, 0, z], 0.05); m.box(WOOD, 0, 0.78, 0.18, 0.8, 0.05, 0.08) },
  gramophone: (m) => { m.box(WOOD, 0, 0.27, 0, 0.6, 0.54, 0.5) },
  tap: (m, over) => { m.beam(IRON, [0, 0, 0], [0, 0.9, 0], 0.08); m.beam(IRON, [0, 0.85, 0], [0.12, 0.8, 0.16], 0.06); m.post('#a4b4ad', 0.12, 0.17, 0.16, 0.16, 0.34, 0.2); void over },
  kite: (m) => { m.beam(WOOD, [0, -0.1, 0], [0.05, 0.3, 0], 0.07) },
}
const MOVES: Readonly<Record<StillKind, (m: Cut) => void>> = {
  bicycle: (m) => { for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, b = a + Math.PI / 4; m.beam(IRON, [Math.sin(a) * 0.33, Math.cos(a) * 0.33, 0], [Math.sin(b) * 0.33, Math.cos(b) * 0.33, 0], 0.045); if (i % 2 === 0) m.beam('#a4b4ad', [0, 0, 0], [Math.sin(a) * 0.33, Math.cos(a) * 0.33, 0], 0.015) } },
  kettle: (m) => m.post('#a4b4ad', 0, 0.02, 0, 0.12, 0.04, 0.03),
  swing: (m) => { for (const x of [-0.28, 0.28]) m.beam(CREAM, [x, 0, 0], [x, -1.55, 0], 0.03); m.box(RED, 0, -1.57, 0, 0.7, 0.05, 0.24) },
  telephone: (m) => { m.beam(IRON, [0, 0, 0], [0, -0.36, 0], 0.02); m.box(IRON, 0, -0.45, 0, 0.07, 0.24, 0.07) },
  raincoat: (m) => { m.box(YELLOW, 0, -0.36, 0, 0.42, 0.7, 0.16); for (const x of [-0.26, 0.26]) m.box(YELLOW, x, -0.28, 0, 0.12, 0.5, 0.14) },
  telescope: (m) => m.beam('#c9952f', [0, 0, -0.45], [0, 0.12, 0.55], 0.12),
  easel: (m) => m.box(CREAM, 0, -0.36, 0, 0.74, 0.66, 0.02),
  gramophone: (m) => { m.disc('#1c2426', 0, 0, 0, 0.2, 0.2, 12); m.disc(RED, 0, 0.004, 0, 0.06, 0.06, 8) },
  tap: (m) => m.beam('#9fc4c8', [0, 0, 0], [0, -0.46, 0], 0.03),
  kite: (m) => { m.surface = tile.wicket; m.beam('#29322f', [0, 0, 0], [3.4, 8.2, 0], 0.03); m.surface = tile.enamel; m.quad(RED, [3.4, 7.7, 0], [3.9, 8.3, 0], [3.4, 9.1, 0], [2.9, 8.3, 0]) },
}

export const plain: StillHand = {
  stands: (m, kind, over) => { m.surface = tile.enamel; STANDS[kind](m, over) },
  moves: (m, kind) => { m.surface = tile.enamel; MOVES[kind](m) },
}
