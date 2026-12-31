/** The guests' bridges over staff paths, and the boards their walk goes on over water, as the day draws them (core/frontback/meadow.ts says where; looks/brochure/bridge.ts has the piece); and how whoever walks there goes over one, and under it. */
import { BRIDGE, boardsAt, bridgeVariant, type BridgeShape } from '../../assets/looks/brochure/index.ts'
import type { EntityView } from '../../contract/view.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { boardwalks, bridgesOf } from '../../core/frontback/meadow.ts'
import { W, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'

const kept = new WeakMap<FbPark, ReadonlyMap<number, BridgeShape>>()
/** Every square of his walk that lies on boards, and how. */
export function boardsOf(park: FbPark): ReadonlyMap<number, BridgeShape> {
  let out = kept.get(park)
  if (!out) kept.set(park, (out = new Map<number, BridgeShape>([...bridgesOf(park), ...[...boardwalks(park)].map(([c, of]) => [c, { ...of, lane: 0, low: true }] as const)])))
  return out
}
/** What stands there. Its shape is in its key, by which it is drawn again. */
export const bridgeEntity = (c: number, shape: BridgeShape): EntityView => {
  const variant = bridgeVariant(shape)
  return { key: `bridge:${c}:${variant}`, asset: 'walk.bridge', at: { x: (xOf(c) + 0.5) * M, y: 0, z: (yOf(c) + 0.5) * M }, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none', variant }
}
/** Those of them that lie on some squares, as the hand shows what it would lay. */
export const bridgesIn = (park: FbPark, cells: readonly number[]): EntityView[] => cells.flatMap((c) => { const shape = boardsOf(park).get(c); return shape ? [{ ...bridgeEntity(c, shape), tint: 'ghostOk' as const }] : [] })

const cellAt = (x: number, z: number): number => Math.floor(z / M) * W + Math.floor(x / M)
/** Each side of a square: its bit, and the way to it. */
const SIDES = [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]] as const
/** So far from its rail people keep. */
const RAIL = 0.7
/** Whoever stands on the ground, up on the boards where he comes over some: between their rails, for people drawn large go by one another wider than a bridge is. */
export function onBoards<T extends { readonly x: number; readonly y: number; readonly z: number }>(park: FbPark, at: T): T {
  const c = at.y === 0 ? cellAt(at.x, at.z) : -1, shape = boardsOf(park).get(c)
  if (!shape) return at
  const cx = (xOf(c) + 0.5) * M, cz = (yOf(c) + 0.5) * M, dx = at.x - cx, dz = at.z - cz, half = BRIDGE.half - RAIL
  let best = { off: Infinity, x: 0, z: 0, y: 0 }
  for (const [bit, x, z] of SIDES) {
    if ((shape.walk & bit) === 0) continue
    const on = Math.max(0, dx * x + dz * z), by = Math.max(-half, Math.min(half, dz * x - dx * z)), to = { x: x * on - z * by, z: z * on + x * by }, off = Math.hypot(to.x - dx, to.z - dz)
    if (off < best.off - 1e-9) best = { off, ...to, y: boardsAt(shape, bit, on) }
  }
  return best.off === Infinity ? at : { ...at, x: cx + best.x, z: cz + best.z, y: best.y }
}
/** Under the boards of a bridge whoever goes by the staff path is no taller than there is room, however large people are drawn (`size`, times life): the share of that he is; nothing anywhere else. */
export function headroom(park: FbPark, x: number, z: number, size: number): { readonly size?: number } {
  const c = cellAt(x, z), shape = boardsOf(park).get(c), room = (BRIDGE.high - BRIDGE.thick) / TALL
  if (!shape || shape.low || size <= room) return {}
  return SIDES.some(([bit, i, j]) => (shape.walk & bit) !== 0 && Math.abs((x - (xOf(c) + 0.5) * M) * j - (z - (yOf(c) + 0.5) * M) * i) < BRIDGE.half + 1.5) ? { size: room / size } : {}
}
/** A keeper with his hat, metres. */
const TALL = 1.9
