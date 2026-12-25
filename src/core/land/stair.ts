/**
 * The tower by the stables' road that one mounts by, as a stair one climbs (R374; far-6, 1687 to 1698: a lamp, a stair beside it, and his shoulder knocked on its first step thirteen times:
 * "looks like a way out and is not"). Two flights and two landings in the tower's own frame, as it is drawn (src/assets/looks/brochure/roadside/a-stables.ts `steps`): what stops a body, what bears
 * one, what lies at its top. Under its high side there is room to hide, as there was. Pure.
 */
import type { LandLevel, LandStand } from '../../contract/land.ts'
import type { Surface } from '../../level/built.ts'
import { cos, sin } from '../geom/exactMath.ts'
import type { Shape } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'

/** Each flight goes up `high` from its foot at `runs[0]` to its head at `runs[1]` along its own way (`way`: 1 along +X), its middle at `z`; `treads` bodies of it. A landing past its head. */
const STAIR = { flights: [{ way: 1, z: 0.82, from: 0 }, { way: -1, z: -0.82, from: 2.82 }], runs: [-3.03, 1.74], high: 2.82, half: 0.76, treads: 16, landing: { from: 1.62, to: 3.1, half: 1.62 }, rail: 1.1, head: 1.9 } as const

export const isStair = (s: Pick<LandStand, 'kind' | 'look'>): boolean => s.kind === 'mark' && s.look?.of === 'stables'

export interface StairPiece { readonly shape: Shape; readonly from: number; readonly to: number; readonly name?: 'rail' }
const line = (ax: number, az: number, bx: number, bz: number, half: number): Shape => ({ kind: 'wall', a: { x: ax, z: az }, b: { x: bx, z: bz }, thickness: 2 * half })

export function stairPieces(): readonly StairPiece[] {
  const S = STAIR, L = S.landing, out: StairPiece[] = []
  for (const { way, z, from } of S.flights) {
    const at = (share: number): number => way * (S.runs[0] + share * (S.runs[1] - S.runs[0])), up = (share: number): number => from + S.high * share, head = up(1), wide = (S.runs[1] - S.runs[0]) / S.treads / 2
    for (let k = 0; k < S.treads; k++) {
      const x = at((k + 0.5) / S.treads), to = up((k + 1) / S.treads)
      // To the ground where one would knock his head on it from below.
      out.push({ shape: line(x, z - S.half + wide, x, z + S.half - wide, wide), from: from === 0 && to < S.head ? -0.5 : to - 0.42, to })
    }
    // The upper one's foot stands on the lower landing, and one turns on to it there: no rail between.
    for (const side of [-1, 1]) for (let k = from > 0 && side > 0 ? 8 : 0; k < S.treads; k += 4) out.push({ shape: line(at(k / S.treads), z + side * S.half, at((k + 4) / S.treads), z + side * S.half, 0.05), from: up(k / S.treads), to: up((k + 4) / S.treads) + S.rail, name: 'rail' })
    const mid = (way * (L.from + L.to)) / 2, half = (L.to - L.from) / 2
    out.push({ shape: line(mid, -L.half + half, mid, L.half - half, half), from: head - 0.25, to: head })
    out.push({ shape: line(way * L.to, -L.half, way * L.to, L.half, 0.05), from: head - 0.2, to: head + S.rail, name: 'rail' })
    for (const side of [-1, 1]) out.push({ shape: line(way * L.from, side * L.half, way * L.to, side * L.half, 0.05), from: head - 0.2, to: head + S.rail, name: 'rail' })
    // At the top nothing goes on from beside the flight he came by.
    if (from > 0) out.push({ shape: line(way * L.from, 0.06, way * L.from, L.half, 0.05), from: head - 0.2, to: head + S.rail, name: 'rail' })
  }
  for (const [x, z] of [[-3, -1.5], [2, -1.5], [3.3, -1.5], [2, 1.5], [3.3, 1.5], [2.5, 0]] as const) out.push({ shape: { kind: 'circle', center: { x, z }, radius: 0.22 }, from: -0.5, to: 2.5 })
  return out
}

const placed = (s: LandStand, x: number, z: number): Vec2 => { const [c, d] = [cos(s.yaw), sin(s.yaw)]; return { x: s.at.x + x * c + z * d, z: s.at.z - x * d + z * c } }

/** What of such a tower is stood on, its foot on the `ground`. */
export function stairFloors(land: LandLevel, ground: (p: Vec2) => number): Surface[] {
  const S = STAIR, L = S.landing
  return land.stands.filter(isStair).flatMap((s) => S.flights.flatMap(({ way, z, from }): Surface[] => {
    const y = ground(s.at) + from, strip = (a: Vec2, b: Vec2, half: number, y0: number, y1: number): Surface => ({
      box: { min: { x: Math.min(a.x, b.x) - half - 0.3, z: Math.min(a.z, b.z) - half - 0.3 }, max: { x: Math.max(a.x, b.x) + half + 0.3, z: Math.max(a.z, b.z) + half + 0.3 } }, axis: null, y0, y1, strip: { a, b, half },
    })
    return [strip(placed(s, way * S.runs[0], z), placed(s, way * S.runs[1], z), S.half, y, y + S.high), // A strip goes on a hand past its ends (STRIP_LAPS): begun at the flight's own head it lay over its last step, half a metre up from the one before.
      strip(placed(s, way * (S.runs[1] + 0.25), 0), placed(s, way * L.to, 0), L.half, y + S.high, y + S.high)]
  }))
}

/** Where something lies on its upper landing, under the lamp, and how high over its foot. */
export const onStair = (s: LandStand): { readonly at: Vec2; readonly high: number } => ({ at: placed(s, -2.45, -0.55), high: 2 * STAIR.high })
/** How high over the ground it goes. */
export const STAIR_HIGH = 2 * STAIR.high
