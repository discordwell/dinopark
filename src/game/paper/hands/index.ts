/** The two printed maps that were drawn of the same survey, side by side (R240): `a` this lane's, `b` the design model's. Both are kept. */
import type { PaperHandId } from '../../../contract/paper.ts'
import type { PaperHand } from '../sheet.ts'
import { handA } from './a.ts'
import { handB } from './b.ts'

export const HANDS: Readonly<Record<PaperHandId, PaperHand>> = { a: handA, b: handB }
