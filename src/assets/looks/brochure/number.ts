import { type Cut, tile } from './ink.ts'
import { digit } from './plates.ts'

/** The unnumbered variant (zero) is the founding pen, 07. */
export function numberPlate(m: Cut, variant: number, width: number, height: number) {
  const id = Math.abs(variant || 7) % 100
  const before = m.surface
  m.surface = tile.number
  m.label(digit(Math.floor(id / 10)), -width / 4, 0, 0, width / 2, height)
  m.label(digit(id % 10), width / 4, 0, 0, width / 2, height)
  m.surface = before
}
