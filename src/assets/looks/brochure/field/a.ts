import type { FieldKind } from '../../../../contract/journey.ts'
import { type Cut, tile } from '../ink.ts'
import type { FieldHand } from './seam.ts'
import { scarecrow, coat, vane, cock } from './a-cross.ts'
import { gate, leaf } from './a-gate.ts'
import { hives, trough, skiff, bench } from './a-low.ts'
import { washing, fenceEnd, posts, linen, balloon, hat, umbrella } from './a-wind.ts'
import { rick, corner, poles, wire, doves } from './a-tall.ts'

import { plain } from './plain.ts'

type Draw = (m: Cut) => void
const fixed: Record<FieldKind, Draw> = {
  hives, scarecrow, washing, trough, skiff, gate, balloon: fenceEnd, hat: posts,
  vane, rick, poles, doves, umbrella: () => {}, bench,
  cart: (m) => plain.stands(m, 'cart'), whirls: (m) => plain.stands(m, 'whirls'), cage: (m) => plain.stands(m, 'cage'),
}
const moving: Partial<Record<FieldKind, Draw>> = {
  scarecrow: coat, washing: linen, gate: leaf, balloon, hat, vane: cock, rick: corner, poles: wire, umbrella,
  cart: (m) => plain.moves(m, 'cart'), whirls: (m) => plain.moves(m, 'whirls'), cage: (m) => plain.moves(m, 'cage'),
}

export const handA: FieldHand = {
  stands(m, kind) {
    m.surface = tile.enamel
    fixed[kind](m)
  },
  moves(m, kind) {
    m.surface = tile.enamel
    moving[kind]?.(m)
  },
}
