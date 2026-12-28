/** The stairs of an area that people go up by (R444): two to a viewing platform and to a tower, one to a station; where each begins on the ground and ends on its deck. */
import { COASTER_ART } from '../../assets/looks/brochure/coaster/index.ts'
import { GONDOLA } from '../../assets/looks/brochure/gondola/index.ts'
import type { EntityView } from '../../contract/view.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { stationPost } from '../../core/frontback/coasterAct.ts'
import { xOf, yOf, type FbPark } from '../../core/frontback/park.ts'

interface Spot { readonly x: number; readonly z: number }
export interface Stairs {
  readonly foot: Spot
  readonly top: Spot
  /** On the deck, clear of the stairs. */
  readonly on: Spot
  /** The deck, metres over the ground. */
  readonly high: number
  /** Of a station: whose, and its middle. */
  readonly of?: { readonly ride: number; readonly x: number; readonly z: number }
}
/** In a platform's own metres (looks/brochure/assets/platform.viewing.ts): thirteen steps at either end, turned to the back. */
const PLATFORM = { side: 7.04, foot: -2.75, top: 1.4, on: 5.1, high: 2.83 } as const
/** In a station's (coaster/station.ts, gondola/pieces.ts): down its middle to the front. */
const TRAIN = { foot: 24.4, top: 11.5, on: 9.5 } as const, CABIN = { foot: 23.6, top: 12, on: 9.5 } as const
const YAW = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 } as const

/** `entities`: the area's, as they are drawn. */
export function stairsIn(entities: readonly EntityView[], site: Pick<FbPark, 'coasters' | 'lines'>): readonly Stairs[] {
  const out: Stairs[] = []
  const at = (x: number, z: number, yaw: number, by: number) => (u: number, v: number): Spot => ({ x: x + (Math.cos(yaw) * u + Math.sin(yaw) * v) * by, z: z + (Math.cos(yaw) * v - Math.sin(yaw) * u) * by })
  for (const e of entities) if (e.asset === 'platform.viewing') {
    const p = at(e.at.x, e.at.z, e.facing, e.scale)
    for (const s of [-1, 1]) out.push({ foot: p(s * PLATFORM.side, PLATFORM.foot), top: p(s * PLATFORM.side, PLATFORM.top), on: p(s * PLATFORM.on, PLATFORM.top), high: PLATFORM.high * e.scale })
  }
  const station = (post: { readonly corner: number; readonly turn: keyof typeof YAW }, of: { readonly foot: number; readonly top: number; readonly on: number }, high: number, ride: number): void => {
    const x = (xOf(post.corner) + 1) * M, z = (yOf(post.corner) + 1) * M, p = at(x, z, YAW[post.turn], 1)
    out.push({ foot: p(0, of.foot), top: p(0, of.top), on: p(0, of.on), high, of: { ride, x, z } })
  }
  for (const c of site.coasters ?? []) station(stationPost(c.station), TRAIN, COASTER_ART.station.deckM, c.id)
  for (const l of site.lines ?? []) for (const p of l.posts) if (p.what === 'station') station(p, CABIN, GONDOLA.station.deckM, l.id)
  return out
}
