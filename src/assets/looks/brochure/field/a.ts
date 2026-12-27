import type { FieldKind } from '../../../../contract/journey.ts'
import { type Cut, tile } from '../ink.ts'
import type { FieldHand } from './seam.ts'
import { scarecrow, coat, vane, cock } from './a-cross.ts'
import { gate, leaf } from './a-gate.ts'
import { hives, trough, skiff, bench } from './a-low.ts'
import { washing, fenceEnd, posts, linen, balloon, hat, umbrella } from './a-wind.ts'
import { rick, corner, poles, wire, doves } from './a-tall.ts'
import { cart, wheel } from './a-cart.ts'
import { whirls, sails } from './a-whirls.ts'
import { cage, door } from './a-cage.ts'

type Draw = (m: Cut) => void
const fixed: Record<FieldKind, Draw> = {
  hives, scarecrow, washing, trough, skiff, gate, balloon: fenceEnd, hat: posts,
  vane, rick, poles, doves, umbrella: () => {}, bench,
  cart, whirls, cage,
}
const moving: Partial<Record<FieldKind, Draw>> = {
  scarecrow: coat, washing: linen, gate: leaf, balloon, hat, vane: cock, rick: corner, poles: wire, umbrella,
  cart: wheel, whirls: sails, cage: door,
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
