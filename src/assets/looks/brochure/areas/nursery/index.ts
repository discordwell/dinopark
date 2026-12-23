/** The nursery a player builds in any area (R291), front to +Z on 72 by 72 metres. Two hands drew it; `by` is the one drawn. */
import type { Cut } from '../../ink.ts'
import { lampHouse as a } from './a.ts'
import { lampHouse as b } from './b.ts'

export { LAMP_TABLES } from './seam.ts'
export const drawn: { by: 'a' | 'b' } = { by: 'b' }
export const lampHouse = (m: Cut): void => (drawn.by === 'a' ? a : b)(m)
