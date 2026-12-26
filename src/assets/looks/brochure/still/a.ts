import type { StillKind } from '../../../../contract/journey.ts'
import { type Cut, tile } from '../ink.ts'
import type { StillHand } from './seam.ts'
import { bicycle, wheel } from './a-bicycle.ts'
import { kettle, lid, tap, water } from './a-water.ts'
import { swing, plank, stand, raincoat, peg, kite } from './a-children.ts'
import { telephone, receiver, gramophone, record, tripod, telescope } from './a-field.ts'
import { easel, sheet } from './a-easel.ts'

type Piece = [stands: (m: Cut, over: boolean) => void, moves: (m: Cut) => void]

const pieces: Record<StillKind, Piece> = {
  bicycle: [bicycle, wheel],
  kettle: [kettle, lid],
  swing: [swing, plank],
  telephone: [telephone, receiver],
  raincoat: [stand, raincoat],
  telescope: [tripod, telescope],
  easel: [easel, sheet],
  gramophone: [gramophone, record],
  tap: [tap, water],
  kite: [peg, kite],
}

export const handA: StillHand = {
  stands(m, kind, over) {
    m.surface = tile.enamel
    pieces[kind][0](m, over)
  },
  moves(m, kind) {
    m.surface = tile.enamel
    pieces[kind][1](m)
  },
}
