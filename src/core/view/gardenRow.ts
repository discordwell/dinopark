/**
 * Where the pieces of a drawn row go (R299): what is drawn along a walk runs beside it, and what looks at people looks
 * toward the nearest walk. Pure; the hand that draws is src/game/running/gardenHand.ts.
 */
import { SCENERY, SPOT, type SceneryKind } from '../data/scenery.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { H, W, cellOf, isPath, type FbPark, type Turn } from '../frontback/park.ts'
import { refusedAt, spotAt, sxOf, syOf, type Placed } from '../frontback/pieces.ts'

/** Toward the nearest walk within a square of a point of the ground, or null. */
export function towardWalk(park: Pick<FbPark, 'kind'>, at: { readonly x: number; readonly z: number }): Turn | null {
  let best: { d: number; turn: Turn } | null = null
  const M = CELL_WORLD_METRES, x0 = Math.floor(at.x / M), y0 = Math.floor(at.z / M)
  for (let y = Math.max(0, y0 - 1); y <= Math.min(H - 1, y0 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(W - 1, x0 + 1); x++) {
    if (!isPath(park.kind[cellOf(x, y)]!)) continue
    const dx = (x + 0.5) * M - at.x, dz = (y + 0.5) * M - at.z, d = dx * dx + dz * dz
    if (!best || d < best.d) best = { d, turn: Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'east' : 'west') : dz > 0 ? 'south' : 'north' }
  }
  return best?.turn ?? null
}

/** The middle of a spot, in metres. */
export const middleOfSpot = (spot: number): { readonly x: number; readonly z: number } => ({ x: (sxOf(spot) + 0.5) * SPOT.metres, z: (syOf(spot) + 0.5) * SPOT.metres })

/**
 * A piece of a row that falls on the paving, at the nearest spot beside it that takes one; else where it was. `down`: the row
 * runs north to south there. `fixed`: the player turned it himself, or it joins its neighbours, so it keeps its turn.
 */
export function besideTheWay(park: FbPark, kind: SceneryKind, spot: number, turn: Turn, down: boolean, fixed: boolean): Pick<Placed, 'spot' | 'turn'> {
  if (spot < 0 || SCENERY[kind].place !== 'open' || kind === 'flowers' || refusedAt(park, { kind, spot, turn })?.code !== 'way') return { spot, turn }
  const x = sxOf(spot), y = syOf(spot)
  for (let far = 1; far <= SPOT.aCell; far++) for (const by of [-far, far]) {
    const to = down ? spotAt(x + by, y) : spotAt(x, y + by)
    if (to < 0) continue
    const looks = fixed ? turn : towardWalk(park, middleOfSpot(to)) ?? turn
    if (!refusedAt(park, { kind, spot: to, turn: looks })) return { spot: to, turn: looks }
  }
  return { spot, turn }
}
