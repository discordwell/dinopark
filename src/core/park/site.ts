/** Unit `park`. Rule 2: the map seed draws the site. */
import type { Terrain } from '../../contract/park.ts'
import { todo } from '../todo.ts'

/**
 * r2: SITE.width x SITE.height cells; one river, two ridges and four forest patches, drawn from
 * `createRng(mapSeed)`. The south row stays dry so the visitor center always fits.
 */
export function generateTerrain(mapSeed: number): Terrain[] {
  return todo(`park: generateTerrain(${mapSeed})`)
}
