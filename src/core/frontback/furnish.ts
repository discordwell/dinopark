/**
 * Shade, a post, a rack and a pool at a pen's rail in one act (R376). Set by hand they are the player's to find out: he brings his animal to
 * the people. In the fourth pen it was "a chore, no longer a choice" (day-3, 2026-12-25). So whoever has done it at two rails gets it at the
 * next for one price: each where the animal uses it before its guests, looking as he had the last one look. They are pieces like any other,
 * to be moved, coloured and taken up one by one.
 */
import { FURNITURE, FURNITURE_WHERE, INK_COMES, SPOT } from '../data/scenery.ts'
import type { Action, Put } from './actions.ts'
import { penById, penEnds, sideOf, xOf, yOf, type FbPark, type FbPen } from './park.ts'
import { hasCome, middleOf, refusedAt, spotAt } from './pieces.ts'
import { closeKinds, nearRail, railOf } from './scenery.ts'

type Piece = (typeof FURNITURE)[number]

/** How many pens of a park have all four at their rail. */
export const furnished = (park: FbPark): number => (park.decor?.length ? park.pens.filter((p) => closeKinds(park, p).length === FURNITURE.length).length : 0)

/** What is not yet at a pen's rail, of all four or of these alone, set there; null where nothing is missing or none of it finds room. */
export function atItsRail(park: FbPark, id: number, of: readonly Piece[] = FURNITURE): Extract<Action, { readonly type: 'decor' }> | null {
  const pen = penById(park, id)
  if (!pen || penEnds(pen).front < 0) return null
  const has = closeKinds(park, pen), put: Put[] = []
  let on = park
  for (const kind of Object.keys(FURNITURE_WHERE) as Piece[]) {
    if (!of.includes(kind) || has.includes(kind) || !hasCome(park, kind)) continue
    const spot = nearest(on, pen, kind), like = park.decor?.findLast((p) => p.kind === kind)
    if (spot < 0) continue
    const p: Put = { kind, spot, turn: pen.turn, look: like?.look ?? 0, ink: like?.ink ?? INK_COMES[kind] ?? 0 }
    put.push(p)
    on = { ...on, decor: [...(on.decor ?? []), { id: -put.length, kind, spot, turn: p.turn, look: p.look, ink: p.ink, day: park.day }] }
  }
  return put.length ? { type: 'decor', put, take: [] } : null
}

/** The free spot by the rail nearest to where a thing is best seen used, or -1. */
function nearest(park: FbPark, pen: FbPen, kind: Piece): number {
  const rail = railOf(pen), { along, inward } = FURNITURE_WHERE[kind], into = pen.turn === 'north' || pen.turn === 'west' ? inward : -inward
  const to = pen.turn === 'north' || pen.turn === 'south' ? { x: rail.x + along, z: rail.z + into } : { x: rail.x + into, z: rail.z + along }
  const x0 = xOf(pen.corner) * SPOT.aCell, y0 = yOf(pen.corner) * SPOT.aCell, side = sideOf(pen) * SPOT.aCell
  let best = { spot: -1, far: Infinity }
  for (let y = y0; y < y0 + side; y++) for (let x = x0; x < x0 + side; x++) {
    const p = { kind, spot: spotAt(x, y), turn: pen.turn }, at = middleOf(p), dx = at.x - to.x, dz = at.z - to.z, far = dx * dx + dz * dz
    if (far < best.far && nearRail(pen, at) && !refusedAt(park, p)) best = { spot: p.spot, far }
  }
  return best.spot
}
