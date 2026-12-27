/**
 * What he set in the zoo's garden with his own hand goes with him (R420): what stands as one thing in a crate, turned and coloured as it was, and of what
 * grows as many cuttings as he had squares of it. "What I had made for its own sake: hedges, blossoms, bridge" stayed behind, one day after the bridge (day-7,
 * 2026-12-27), and it was the nearest that player came to stopping. Statues, whatever has his words on it and what stands in a pen go another way (packing.ts).
 */
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { SCENERY, type SceneryKind } from '../data/scenery.ts'
import { hypot2 } from '../geom/exactMath.ts'
import { isPath, penEnds, xOf, yOf, type Brought, type FbPark, type FbPiece, type Turn } from './park.ts'
import { isKept, middleOf } from './pieces.ts'

/** What grows: it comes as cuttings, and which way it stood is nothing to it. */
const GROWS: ReadonlySet<SceneryKind> = new Set<SceneryKind>(['flowers', 'hedge', 'trees'])
export const grows = (kind: SceneryKind): boolean => GROWS.has(kind)
export const comesAlong = (p: Pick<FbPiece, 'kind' | 'plate'>): boolean => !isKept(p) && SCENERY[p.kind].place !== 'pen'

/** All of it, a line for each that looks and stands alike, the most of a kind first. */
export function gardenOf({ decor }: Pick<FbPark, 'decor'>): readonly Brought[] {
  const lines = new Map<string, { kind: SceneryKind; look: number; ink: number; turn: Turn; n: number }>()
  for (const p of decor ?? []) {
    if (!comesAlong(p)) continue
    const turn = grows(p.kind) ? 'south' : p.turn, key = `${p.kind}:${p.look}:${p.ink}:${turn}`, line = lines.get(key)
    if (line) line.n++
    else lines.set(key, { kind: p.kind, look: p.look, ink: p.ink, turn, n: 1 })
  }
  return [...lines.values()].sort((a, b) => b.n - a.n).map((line, i) => ({ key: i + 1, ...line }))
}

/** The zoo as he leaves it: what grows in his garden stands there still, of which he has cuttings, and the rest of it is in crates. */
export const leftStanding = (park: FbPark): FbPark => ({ ...park, decor: (park.decor ?? []).filter((p) => grows(p.kind) && comesAlong(p)) })
/** What of a plant is seen from above: a tree is more of a garden than a bed. */
const SEEN: Readonly<Partial<Record<SceneryKind, number>>> = { trees: 3, hedge: 1.5, flowers: 1 }
/** Metres round a plant within which others belong to the same garden, and half the height of the least and the most that is looked at. */
const TOGETHER = 40, HALF = { least: 24, most: 44, round: 12 } as const
/** Where the zoo he left is looked at, metres: the place where he planted most, and which plant that is; where he planted nothing a bridge of his, or else the rail of his first animal. */
export function lookedAt(park: FbPark): { readonly x: number; readonly z: number; readonly half: number; readonly plant: Pick<FbPiece, 'kind' | 'look' | 'ink'> | null } | null {
  const plants = (leftStanding(park).decor ?? []).map((p) => ({ p, ...middleOf(p), n: SEEN[p.kind] ?? 1 }))
  const near = (a: { readonly x: number; readonly z: number }): typeof plants => plants.filter((b) => hypot2(a.x - b.x, a.z - b.z) <= TOGETHER)
  let best: { readonly all: typeof plants; readonly n: number } | null = null
  for (const a of plants) { const all = near(a), n = all.reduce((m, b) => m + b.n, 0); if (!best || n > best.n) best = { all, n } }
  if (best) {
    const { all, n } = best, x = all.reduce((m, b) => m + b.x * b.n, 0) / n, z = all.reduce((m, b) => m + b.z * b.n, 0) / n, of = new Map<string, number>()
    const sort = (p: FbPiece): string => `${p.kind}:${p.look}`
    for (const b of all) of.set(sort(b.p), (of.get(sort(b.p)) ?? 0) + b.n)
    const most = [...of].reduce((a, b) => (b[1] > a[1] ? b : a))[0], { kind, look, ink } = all.find((b) => sort(b.p) === most)!.p
    return { x, z, half: Math.min(HALF.most, Math.max(HALF.least, Math.max(...all.map((b) => hypot2(b.x - x, b.z - z))) * 0.7 + HALF.round)), plant: { kind, look, ink } }
  }
  const bridge = park.kind.findIndex((k, c) => isPath(k) && park.terrain[c] === 'water'), at = bridge >= 0 ? bridge : park.pens[0] ? penEnds(park.pens[0]).front : -1
  return at < 0 ? null : { x: (xOf(at) + 0.5) * CELL_WORLD_METRES, z: (yOf(at) + 0.5) * CELL_WORLD_METRES, half: 34, plant: null }
}

/** The first of what is still there that is just like this. */
export const likeIt = <B extends Brought>(stock: readonly B[] | undefined, p: Pick<FbPiece, 'kind' | 'look' | 'ink'>): B | undefined => stock?.find((b) => b.n > 0 && b.kind === p.kind && b.look === p.look && b.ink === p.ink)
