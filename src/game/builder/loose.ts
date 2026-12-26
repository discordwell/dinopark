/**
 * The animal out of its pen as the plan draws it: under a key of its own, so nothing walks it back inside its fence, and
 * still the same animal: its size on the plan and the coat the player gave it are its pen's own (whole-3 painted
 * Marigold yellow, and the one the siren showed outside was "teal again and tiny"; whole-4: "as small as an umbrella").
 */
import type { EntityView } from '../../contract/view.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { penById, penEnds, sideOf, squareCells, type FbPark } from '../../core/frontback/park.ts'
import { cellCentre } from './fbScene.ts'

const OF_PEN = /^pen:(\d+):(?:animal|loose|walk)$/
/** One that goes round on the town's last day (running/walkShow.ts): its size, its place and its step are the walk's. */
export const inWalk = (key: string): boolean => key.endsWith(':walk')

/** The animal of pen `pen` out at a place, walking off. */
export const looseAnimal = (e: EntityView, pen: number, at: { readonly x: number; readonly z: number; readonly facing: number }): EntityView =>
  ({ ...e, key: `pen:${pen}:loose`, at: { x: at.x, y: e.at.y, z: at.z }, facing: at.facing, clip: 'walk' })

/** The key an animal has in its pen, whether it is in it or out: what its coat and its size go by. Any other key as it is. */
export function animalKey(key: string): string {
  const m = OF_PEN.exec(key)
  return m ? `pen:${m[1]}:animal` : key
}

/**
 * While a siren sounds, its pen's animal stands outside its back gate, walking off: the breakout the
 * card asks about (round twelve's frames: in its pen, a stranger took the siren for a false alarm).
 */
export function looseAt(park: FbPark, penId: number): { x: number; z: number; facing: number } | null {
  const pen = penById(park, penId)
  if (!pen) return null
  const ends = penEnds(pen)
  const gate = ends.back >= 0 ? ends.back : ends.front
  if (gate < 0) return null
  const middle = squareCells(pen.corner, sideOf(pen)) ?? []
  const c = middle.reduce((a, x) => ({ x: a.x + cellCentre(x).x / middle.length, z: a.z + cellCentre(x).z / middle.length }), { x: 0, z: 0 })
  const g = cellCentre(gate)
  const len = Math.hypot(g.x - c.x, g.z - c.z) || 1
  return { x: g.x + ((g.x - c.x) / len) * FB_VIEW.looseMetres, z: g.z + ((g.z - c.z) / len) * FB_VIEW.looseMetres, facing: Math.atan2(g.x - c.x, g.z - c.z) }
}
export function withLoose(entities: readonly EntityView[], park: FbPark, penId: number): readonly EntityView[] {
  const out = looseAt(park, penId)
  if (!out) return entities
  const key = `pen:${penId}:animal`
  return entities.map((e) => (e.key === key ? looseAnimal(e, penId, out) : e))
}
