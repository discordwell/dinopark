import type { AssetInstance } from '../../../../contract/assets.ts'
import { Cut, PI, gold, ink, instance, paper, red, sea, tile, type Press } from '../ink.ts'

/**
 * Three small things for the plan (R428): where a pen's hatch, its keepers' gate and its animal's bed stand by night, as the day would draw them. Each stands on a paper
 * plate with an inked rim, but the gate, which hangs in the fence; its front is +Z. As large as the plan draws its animals, and no larger than leaves room between the three.
 */
export type HatchMark = 'hatch' | 'gate' | 'bed'

const STEEL = { side: '#6f8f8f', top: '#bcd3cb', rim: '#e6efdf' } as const
const STRAW = ['#f3c451', '#e2a93a', '#ffdf83'] as const
const plate = (m: Cut): void => { m.disc(ink, 0, 0.1, 0, 3.6, 3.6, 24); m.disc(paper, 0, 0.16, 0, 3.15, 3.15, 24) }

const draws: Readonly<Record<HatchMark, (m: Cut) => void>> = {
  // The lid with its wheel, as on the printed map: a ring and three spokes.
  hatch(m) {
    plate(m)
    m.lathe((_, j) => [ink, STEEL.side, STEEL.rim][j] ?? STEEL.rim, [[0.16, 2.35, 2.35], [0.3, 2.35, 2.35], [0.95, 2.2, 2.2], [1.05, 1.95, 1.95]], 18, false)
    m.disc(STEEL.top, 0, 1.06, 0, 1.96, 1.96, 18)
    m.lathe(gold, [[1.3, 1.1, 1.1], [1.55, 1.4, 1.4], [1.3, 1.62, 1.62], [1.2, 1.36, 1.36], [1.3, 1.1, 1.1]], 16, false)
    for (let k = 0; k < 3; k++) m.at([0, 0, 0], (k * 2 * PI) / 3, () => m.beam(gold, [0, 1.4, 0], [0, 1.4, 1.3], 0.34))
    m.post(ink, 0, 1.2, 0, 0.42, 0.4, 0.36, 8)
  },
  // Two striped posts and a leaf of bars, a step before the fence it hangs in.
  gate(m) {
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) m.box(k % 2 ? ink : gold, s * 2.7, 0.55 + k * 1.02, 0, 0.8, 1.02, 0.8)
    m.box(ink, 0, 5.35, 0, 6.2, 0.4, 0.95)
    m.box(paper, 0, 5.75, 0, 5.8, 0.42, 0.8)
    for (const y of [0.7, 4.1]) m.box(sea, 0, y, 0, 4.6, 0.4, 0.35)
    for (let k = -2; k <= 2; k++) m.box(sea, k * 0.98, 2.4, 0, 0.3, 3.4, 0.3)
  },
  // Its straw, under a lamp on an arm.
  bed(m) {
    plate(m)
    m.lathe((i) => STRAW[i % 3]!, [[0.16, 2.6, 2.6], [0.62, 2.35, 2.35], [0.95, 1.5, 1.5], [0.86, 0.02, 0.02]], 11, false)
    for (let k = 0; k < 7; k++) m.at([0, 0, 0], k * 0.9 + 0.3, () => m.beam(STRAW[k % 3]!, [0, 0.5, 1.7], [0.3, 0.75, 2.9], 0.16))
    m.beam(ink, [0, 0.1, -2.7], [0, 5, -2.7], 0.34)
    m.beam(ink, [0, 4.9, -2.75], [0, 4.9, -0.4], 0.3)
    m.lathe(red, [[4.75, 0.25, 0.25, 0, -0.4], [3.75, 1.15, 1.15, 0, -0.4]], 10, false)
    m.disc('#fff3b4', 0, 3.8, -0.4, 1, 1, 10)
  },
}
export function hatchMark(press: Press, what: HatchMark): AssetInstance {
  const m = new Cut(press)
  m.surface = tile.lit
  draws[what](m)
  return instance(m.finish(false))
}
