/** R433: who cries in the hatchery's hall by night: the youngest of the player's own yard that is not grown, of the kinds that hall can show. The night asks it (journey/yard.ts) and the morning after (bigOne.ts), of the same island. Pure. */
import { YOUNG_OF } from '../data/halls.ts'
import { isGrown } from './hatchery.ts'
import type { Brood, Young } from './state.ts'

export const cryingOne = (brood: Pick<Brood, 'young'> | undefined): Young | undefined =>
  (brood?.young ?? []).filter((y) => !isGrown(y) && YOUNG_OF[y.species] !== undefined).reduce<Young | undefined>((a, y) => (a === undefined || y.key > a.key ? y : a), undefined)
