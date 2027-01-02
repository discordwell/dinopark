/** The throat of a good mother (notes/design/11 section 4, brood): a loose fold of skin under the jaw, small and pink for one copy, a hanging red bag for two. */
import type { SpeciesId } from '../../../../contract/park.ts'
import type { Look as Traits } from '../../../../core/data/genes.ts'
import { tile, type Cut, type V } from '../ink.ts'

/** A throat from under the jaw to the chest: height, and along. */
export interface Line { readonly line: readonly (readonly [y: number, z: number])[]; readonly deep: number; readonly wide: number }
/** Each kind's, in the space of the piece its neck is part of. */
const LINES: Record<SpeciesId, Line> = {
  gallimimus: { line: [[1.06, 0.55], [0.86, 0.43], [0.66, 0.46], [0.46, 0.49], [0.24, 0.44]], deep: 0.2, wide: 0.085 },
  stegosaurus: { line: [[-0.5, 1.5], [-0.56, 1.14], [-0.56, 0.78], [-0.55, 0.42], [-0.53, 0.02]], deep: 0.44, wide: 0.2 },
  triceratops: { line: [[-0.5, 1.14], [-0.6, 0.86], [-0.64, 0.56], [-0.7, 0.24], [-0.74, -0.1]], deep: 0.62, wide: 0.32 },
  diplodocus: { line: [[-0.33, 9.3], [-0.33, 8.4], [-0.36, 7.4], [-0.4, 6.5], [-0.44, 5.6]], deep: 0.95, wide: 0.2 },
  dilophosaurus: { line: [[0.19, 1.05], [0.16, 0.94], [0.09, 0.82], [0.0, 0.72], [-0.13, 0.62]], deep: 0.17, wide: 0.075 },
  velociraptor: { line: [[0.25, 1.05], [0.23, 0.94], [0.14, 0.81], [0.02, 0.71], [-0.12, 0.59]], deep: 0.17, wide: 0.07 },
  tyrannosaurus: { line: [[4.0, 3.3], [3.8, 2.94], [3.5, 2.62], [3.14, 2.3], [2.74, 1.92]], deep: 0.78, wide: 0.36 },
}
const INKS = { 1: { skin: '#f58a80', fold: '#cf5a62', shine: '#ffb8a2' }, 2: { skin: '#e8352c', fold: '#a81d2c', shine: '#ff7a52' } } as const
export const throatInk = (n: 1 | 2): string => INKS[n].skin

export function throat(m: Cut, t: Traits | undefined, kind: SpeciesId): void {
  if (t?.throat) pouch(m, LINES[kind], t.throat)
}
export function pouch(m: Cut, { line, deep, wide }: Line, n: 1 | 2): void {
  const was = m.surface, { skin, fold, shine } = INKS[n]
  // Bone's own number: no coat is painted over it.
  m.surface = tile.tooth
  const last = line.length - 1, d = deep * (n === 2 ? 1 : 0.42)
  // Away from the neck, square to its own line.
  const [y0, z0] = line[0]!, [y1, z1] = line[last]!, l = Math.hypot(y1 - y0, z1 - z0), out = [(z1 - z0) / l, -(y1 - y0) / l] as const
  const rows = line.map(([y, z], i) => {
    const u = i / last, sag = d * Math.sin(Math.PI * Math.min(1, (u + 0.12) / 1.12)) ** 0.8 * (1 - 0.25 * u), w = wide * (n === 2 ? 1 : 0.72) * Math.sin(Math.PI * (0.2 + 0.6 * u))
    const at = (x: number, o: number): V => [x, y + out[0] * o, z + out[1] * o]
    return { top: [at(-w * 1.25, -0.12 * d), at(w * 1.25, -0.12 * d)] as const, mid: [at(-w, sag * 0.58), at(w, sag * 0.58)] as const, low: at(0, sag) }
  })
  for (let i = 0; i < last; i++) {
    const [a, b] = [rows[i]!, rows[i + 1]!]
    for (const s of [0, 1] as const) {
      const q = (c: string, p: V, r: V, u: V, v: V): void => (s ? m.quad(c, p, r, u, v) : m.quad(c, v, u, r, p))
      q(i % 2 ? skin : fold, a.top[s], a.mid[s], b.mid[s], b.top[s])
      q(i % 2 ? shine : skin, a.mid[s], a.low, b.low, b.mid[s])
    }
  }
  m.surface = was
}
