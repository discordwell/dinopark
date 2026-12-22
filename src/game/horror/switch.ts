/**
 * `&look=horror` on the map's night, and nowhere else (R242): read once from the address, so the plain page, every other
 * night and every test draw as before.
 */
import type { MakeHorror } from './look.ts'
import { makeHorror } from './index.ts'

export function horrorLook(search: string = typeof location === 'undefined' ? '' : location.search): MakeHorror | null {
  return new URLSearchParams(search).get('look') === 'horror' ? makeHorror : null
}
