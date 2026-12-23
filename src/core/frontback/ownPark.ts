/** What the player built for pleasure, written for the night (src/contract/ownPark.ts), where he put it to the metre. */
import type { SiteCell } from '../../contract/ids.ts'
import type { OwnLine, OwnPark, OwnPiece } from '../../contract/ownPark.ts'
import { SCENERY } from '../data/scenery.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { LINE } from '../data/gondola.ts'
import { penId } from '../ids.ts'
import { postAt } from './line.ts'
import { squareCells, type FbPark } from './park.ts'
import { cellOfSpot, joinsOf, kindOn, middleOf, penAround, spotsOf, statueOf } from './pieces.ts'

/** His scenery and his gondolas; undefined for a park with neither. */
export function ownParkOf(park: FbPark): OwnPark | undefined {
  const pieces = (park.decor ?? []).map((p): OwnPiece => {
    const spec = SCENERY[p.kind], of = statueOf(park, p), pen = spec.place === 'pen' ? penAround(park, p.spot) : undefined
    return {
      id: p.id, kind: p.kind, ...middleOf(p), turn: p.turn, joins: spec.run ? joinsOf(p, kindOn(park.decor, spec.place === 'works')) : 0, look: p.look, ink: p.ink,
      ...(of === null ? {} : { of: { species: of.species, name: of.name, ...(of.coat ? { coat: of.coat } : {}), ...(of.genes ? { genes: of.genes } : {}) } }), ...(pen === undefined ? {} : { pen: penId(pen.id) }),
    }
  })
  const lines = (park.lines ?? []).map((l): OwnLine => ({
    id: l.id, name: l.name, ring: l.ring, cabin: l.cabin, cabins: l.cabins, ink: l.ink,
    posts: l.posts.map((p) => { const at = postAt(p), here = { x: at.x * M, z: at.y * M }; return p.what === 'station' ? { what: 'station', ...here, turn: p.turn } : { what: p.high ? 'high' : 'low', ...here } }),
  }))
  return pieces.length === 0 && lines.length === 0 ? undefined : { pieces, ...(lines.length === 0 ? {} : { lines }), cells: [...ownCells(park)].sort((a, b) => a - b) as SiteCell[] }
}

/** The cells his gondolas and his largest things (a statue, a fountain, an arch) stand on: what the night adds to a park goes elsewhere. A hedge gives way to it (ownScenery.ts `ownStands`). */
export const ownCells = (park: FbPark): Set<number> => new Set([
  ...(park.decor ?? []).flatMap((p) => (Math.max(...SCENERY[p.kind].spots) > 1 ? (spotsOf(p) ?? []).map(cellOfSpot) : [])),
  ...(park.lines ?? []).flatMap((l) => l.posts.flatMap((p) => (p.what === 'station' ? squareCells(p.corner, LINE.side)! : [p.cell]))),
])
