/** What the player built for pleasure, written for the night (src/contract/ownPark.ts), where he put it to the metre. */
import type { OwnPark, OwnPiece } from '../../contract/ownPark.ts'
import { SCENERY } from '../data/scenery.ts'
import { penId } from '../ids.ts'
import type { FbPark } from './park.ts'
import { cellOfSpot, joinsOf, kindOn, middleOf, penAround, spotsOf, statueOf } from './pieces.ts'

/** His scenery; undefined for a park with none. */
export function ownParkOf(park: FbPark): OwnPark | undefined {
  const pieces = (park.decor ?? []).map((p): OwnPiece => {
    const spec = SCENERY[p.kind], of = statueOf(park, p), pen = spec.place === 'pen' ? penAround(park, p.spot) : undefined
    return {
      id: p.id, kind: p.kind, ...middleOf(p), turn: p.turn, joins: spec.run ? joinsOf(p, kindOn(park.decor, spec.place === 'works')) : 0, look: p.look, ink: p.ink,
      ...(of === null ? {} : { of: { species: of.species, name: of.name, ...(of.coat ? { coat: of.coat } : {}) } }), ...(pen === undefined ? {} : { pen: penId(pen.id) }),
    }
  })
  return pieces.length === 0 ? undefined : { pieces }
}

/** The cells something of his stands on: what the night adds to a park goes elsewhere. */
export const ownCells = (park: FbPark): Set<number> => new Set((park.decor ?? []).flatMap((p) => (spotsOf(p) ?? []).map(cellOfSpot)))
