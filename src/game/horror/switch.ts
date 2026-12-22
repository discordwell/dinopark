/**
 * `&look=horror` on the map's night, and nowhere else (R242): read once from the address, so the plain page, every other
 * night and every test draw as before. `&hand=a` or `&hand=b` picks a direction while two stand.
 */
import type { MakeHorror } from './look.ts'
import { makeA } from './a/index.ts'
import { makeB } from './b/index.ts'

const HANDS: Readonly<Record<string, MakeHorror>> = { a: makeA, b: makeB }
const KEPT = 'b'

export function horrorHand(search: string = typeof location === 'undefined' ? '' : location.search): MakeHorror | null {
  const params = new URLSearchParams(search)
  if (params.get('look') !== 'horror') return null
  return HANDS[params.get('hand') ?? KEPT] ?? HANDS[KEPT]!
}
