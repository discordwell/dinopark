import { portrait } from './wildlife.ts'
import { type Cut, tile } from './ink.ts'
import { digit } from './plates.ts'

/** The unnumbered variant (zero) is the founding pen, 07. */
export const penNumber = (variant: number) => Math.abs(variant || 7) % 100

export function numberPlate(m: Cut, variant: number, width: number, height: number) {
  const id = penNumber(variant)
  const before = m.surface
  m.surface = variant >= 100 ? tile.number : tile.print
  if (m.night) {
    m.label(portrait(variant, true), 0, 0, 0, width, height)
    m.surface = before
    return
  }
  m.label(digit(Math.floor(id / 10)), -width / 4, 0, 0, width / 2, height)
  m.label(digit(id % 10), width / 4, 0, 0, width / 2, height)
  m.surface = before
}
