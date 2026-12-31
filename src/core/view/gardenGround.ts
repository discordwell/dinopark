/**
 * Where a piece of the garden may stand, for the ground to say it before the click, all over the land and not only round the pointer (2026-12-31: the same strip along a hedge was first "too close to the path" and then "too far
 * from a path", and nothing on the ground had said either). Of what serves those who walk by it is the ground that near a walk: elsewhere it can be set down all the same, and does nothing.
 */
import { SCENERY, SCENERY_DOES, SPOT, type SceneryKind } from '../data/scenery.ts'
import type { FbPark, Turn } from '../frontback/park.ts'
import { H, KIND, W, isPath, xOf, yOf } from '../frontback/park.ts'
import { SH, SW, cornerSpot, middleOf, refusedAt, spanOf, spotAt, walkRuns } from '../frontback/pieces.ts'
import { reaches } from '../frontback/scenery.ts'

/** Of a square. */
const SPOTS = SPOT.aCell * SPOT.aCell
/** Whole squares, and of the others single spots. */
export interface GardenGround { readonly cells: readonly number[]; readonly spots: readonly number[] }
interface Kept { readonly decor: FbPark['decor']; readonly pens: FbPark['pens']; readonly of: Map<string, GardenGround> }
const kept = new WeakMap<Uint8Array, Kept>()
/** Guests sit on it, buy at it, or see by it: within reach of a walk; and what is only looked at within sight of one. */
const AT_HAND: readonly SceneryKind[] = ['bench', 'stall', 'lamp']
const isSeen = (k: SceneryKind): boolean => (SCENERY_DOES.worth as readonly string[]).includes(k)

/** `lights`: of a lamp, only where it lights one of these stretches of walk. */
export function gardenGround(park: FbPark, kind: SceneryKind, lights: readonly number[] | null = null): GardenGround {
  let now = kept.get(park.kind)
  if (!now || now.decor !== park.decor || now.pens !== park.pens) kept.set(park.kind, (now = { decor: park.decor, pens: park.pens, of: new Map() }))
  const key = `${kind}:${lights?.join() ?? ''}`
  let out = now.of.get(key)
  if (!out) now.of.set(key, (out = worked(park, kind, lights && new Set(lights))))
  return out
}
function worked(park: FbPark, kind: SceneryKind, lights: ReadonlySet<number> | null): GardenGround {
  const { place } = SCENERY[kind], open = new Uint8Array(SW * SH)
  if (place === 'walk') return { spots: [], cells: Array.from({ length: W * H }, (_, c) => c).filter((c) => { const runs = walkRuns(park, c); return runs !== null && [0, 1, 2, 3].some((k) => !refusedAt(park, { kind, spot: cornerSpot(c) + (runs === 'east' ? k + SW : 1 + k * SW), turn: runs === 'east' ? 'east' : 'south' })) }) }
  if (place === 'works') return { spots: [], cells: [] }
  const [w, d] = spanOf(kind, 'south'), turns: readonly Turn[] = w === d ? ['south'] : ['south', 'east'], walks = Array.from({ length: W * H }, (_, c) => c).filter((c) => isPath(park.kind[c]!)), near = new Uint8Array(W * H)
  if (isSeen(kind)) for (const c of walks) for (let y = Math.max(0, yOf(c) - SCENERY_DOES.seenCells); y <= Math.min(H - 1, yOf(c) + SCENERY_DOES.seenCells); y++) for (let x = Math.max(0, xOf(c) - SCENERY_DOES.seenCells); x <= Math.min(W - 1, xOf(c) + SCENERY_DOES.seenCells); x++) near[y * W + x] = 1
  for (let c = 0; c < W * H; c++) {
    const k = park.kind[c]!
    // What can take none of it, before each of its sixteen spots is asked.
    if (place === 'pen' ? k !== KIND.pen : k === KIND.pen || k === KIND.building || k === KIND.plot) continue
    if (isSeen(kind) && !near[c]) continue
    for (let i = 0; i < SPOTS; i++) for (const turn of turns) {
      const p = { kind, spot: cornerSpot(c) + (i % SPOT.aCell) + Math.floor(i / SPOT.aCell) * SW, turn }
      if (refusedAt(park, p)) continue
      if (AT_HAND.includes(kind)) { const by = reaches(park, middleOf(p)); if (!(lights ? by.some((x) => lights.has(x)) : by.length)) continue }
      const [sw, sd] = spanOf(kind, turn), x = p.spot % SW, y = Math.floor(p.spot / SW)
      for (let v = 0; v < sd; v++) for (let u = 0; u < sw; u++) { const s = spotAt(x + u, y + v); if (s >= 0) open[s] = 1 }
    }
  }
  const cells: number[] = [], spots: number[] = []
  for (let c = 0; c < W * H; c++) {
    const its = Array.from({ length: SPOTS }, (_, i) => cornerSpot(c) + (i % SPOT.aCell) + Math.floor(i / SPOT.aCell) * SW).filter((s) => open[s])
    if (its.length === SPOTS) cells.push(c)
    else spots.push(...its)
  }
  return { cells, spots }
}
