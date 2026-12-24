/** The walk of a corner (R350): one square of it, stone by stone, each its own pen's; where two corners meet they lie among each other. The night's land lays the same stones by the metre (`stoneInk`). */
import { readPaving, stoneAt, type Paving } from '../../../../core/data/corners.ts'
import { paper, random, tile, type Cut } from '../ink.ts'
import { stonesOfCode, type CornerHand, type Stones } from './seam.ts'

const known = new Map<number, Stones>()
const stonesFor = (code: number): Stones => { let s = known.get(code); if (!s) known.set(code, (s = stonesOfCode(code))); return s }

/** `ground.path` where a corner's stones lie: the same walk, 7 metres of stones and its edges, open on the sides that join. */
export function cornerWalk(m: Cut, variant: number, hand: Pick<CornerHand, 'stone' | 'verge'>): void {
  const p = readPaving(variant)!, joins = variant & 15, roll = random(Math.floor(variant / 32) * 7 + joins + 3)
  const at = (x: number, z: number): number => stoneAt(p, joins, x, z, roll())
  /** A place `x, z` of the arm toward side `i`, in the square's own metres. */
  const arm = (i: number, x: number, z: number): [number, number] => ([[x, z], [-z, x], [-x, -z], [z, -x]] as [number, number][])[i]!
  const lay = (x: number, z: number, w: number, l: number, code: number): void => {
    if (code) { m.surface = tile.enamel; hand.stone(m, stonesFor(code), x, z, w, l, roll()); return }
    m.surface = tile.walk
    m.quad(paper, [x - w / 2, 0, z + l / 2], [x + w / 2, 0, z + l / 2], [x + w / 2, 0, z - l / 2], [x - w / 2, 0, z - l / 2])
  }
  const edge = (x: number, z: number, w: number, d: number, code: number, bright: boolean): void => {
    m.surface = tile.enamel
    m.quad(stonesFor(code).edge[bright ? 1 : 0], [x - w, 0.002, z + d], [x + w, 0.002, z + d], [x + w, 0.002, z - d], [x - w, 0.002, z - d])
  }
  const w = 7 / 6
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = -3.5 + (i + 0.5) * w, z = -3.5 + (j + 0.5) * w; lay(x, z, w, w, at(x, z)) }
  for (let i = 0; i < 4; i++) {
    const open = (joins & (1 << i)) !== 0, code = (x: number, z: number): number => at(...arm(i, x, z))
    m.at([0, 0, 0], (-i * Math.PI) / 2, () => {
      if (open) for (let a = 0; a < 6; a++) for (let b = 0; b < 7; b++) { const x = -3.5 + (a + 0.5) * w, l = 8.5 / 7, z = -3.5 - (b + 0.5) * l; lay(x, z, w, l, code(x, z)) }
      else for (let a = 0; a < 7; a++) edge(-3 + a, -3.75, 0.5, 0.25, code(-3 + a, -3.75), a % 4 === 0)
      for (const s of [-1, 1]) {
        if (s === 1) edge(3.75, -3.75, 0.25, 0.25, code(3.75, -3.75), true)
        if (open) for (let j = 0; j < 8; j++) edge(s * 3.75, -4.5 - j, 0.25, 0.5, code(s * 3.75, -4.5 - j), j % 4 === 0)
      }
      const beside = open ? p.own : code(0, -5)
      if (!open && beside) m.at([0, 0, 0], Math.PI / 2, () => hand.verge(m, stonesFor(beside), true, roll))
      if (open && p.own) for (const s of [-1, 1] as const) m.at([0, 0, 0], 0, () => hand.verge(m, stonesFor(p.own), false, roll), [s, 1, 1])
    })
  }
  m.surface = tile.enamel
}

/** The ink of the stone at a metre of the walk, for the night's land; null: as walks come. */
export function stoneInk(p: Paving, joins: number, x: number, z: number, roll: number, shade: number): string | null {
  const code = stoneAt(p, joins, x, z, roll)
  return code ? stonesFor(code).inks[shade < 0.42 ? 0 : shade < 0.78 ? 1 : 2] : null
}
