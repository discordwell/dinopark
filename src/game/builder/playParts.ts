/**
 * What moves of a swing and a see-saw (R439): its seats and its plank as entities of their own, hung on the piece as it is drawn, as large and in the same colour, by how far each
 * is over just now. By day whoever draws the children says that (running/children.ts), at night the wind (scene/ownGarden.ts); else a swing hangs still and a see-saw lies on one end.
 */
import { folkHand } from '../../assets/looks/brochure/folk/index.ts'
import { PLAY_SHAPE } from '../../assets/looks/brochure/garden/index.ts'
import type { AssetName } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'
import { FOLK_THINGS, type FolkThing } from '../../core/data/folk.ts'

/** Radians: of a swing how far forward each seat is; of a see-saw how far the +X end of its plank is up. */
export type Sway = readonly number[]
/** By where each piece stands (`swayKey`): those that move. */
export type Sways = ReadonlyMap<string, Sway>
/** What the children of a garden make of it just now: what moves under them, and their coats on the benches. */
export interface PlayNow { readonly sways: Sways; readonly coats: readonly EntityView[] }
export const NOBODY_PLAYS: PlayNow = { sways: new Map(), coats: [] }
export const swayKey = (at: { readonly x: number; readonly z: number }): string => `${at.x},${at.z}`

const STILL: Readonly<Partial<Record<AssetName, Sway>>> = { 'garden.swing': [0, 0], 'garden.seesaw': [-PLAY_SHAPE.seesaw.tilt] }

const FOLKS: ReadonlyMap<string, FolkThing> = new Map(FOLK_THINGS.map((t) => [`garden.${t}`, t]))
/** What hangs on this piece of the garden; nothing on most. `time`: seconds, for what goes on by itself: a telescope turns, a record (data/folk.ts). */
export function partsOf(e: EntityView, sways?: Sways, time = 0): EntityView[] {
  const thing = FOLKS.get(e.asset)
  if (thing) {
    const [x, y, z] = folkHand.motion[thing].pivot, c = Math.cos(e.facing), s = Math.sin(e.facing)
    return [{ ...e, key: `${e.key}:part`, asset: 'folk.part', variant: FOLK_THINGS.indexOf(thing) * 6 + Math.floor((e.variant ?? 0) / 16) % 6, clip: 'on', clipTime: time, at: { x: e.at.x + (x * c + z * s) * e.scale, y: e.at.y + y * e.scale, z: e.at.z + (z * c - x * s) * e.scale } }]
  }
  const still = STILL[e.asset]
  if (!still) return []
  const sway = sways?.get(swayKey(e.at)) ?? still, c = Math.cos(e.facing), s = Math.sin(e.facing)
  const hung = (part: string, asset: AssetName, x: number, y: number, more: Partial<EntityView>): EntityView => ({
    ...e, key: `${e.key}:${part}`, asset, at: { x: e.at.x + x * c * e.scale, y: e.at.y + y * e.scale, z: e.at.z - x * s * e.scale }, ...more,
  })
  if (e.asset === 'garden.seesaw') return [hung('plank', 'garden.seesawPlank', 0, PLAY_SHAPE.seesaw.axle, { roll: sway[0]! })]
  // A seat that is forward has its front raised.
  return PLAY_SHAPE.swing.seats.map((x, i) => hung(`seat${i}`, 'garden.swingSeat', x, PLAY_SHAPE.swing.bar, { tilt: sway[i]! }))
}
