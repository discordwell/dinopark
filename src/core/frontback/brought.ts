/**
 * What he set in the zoo's garden with his own hand goes with him (R420): what stands as one thing in a crate, turned and coloured as it was, and of what
 * grows as many cuttings as he had squares of it. "What I had made for its own sake: hedges, blossoms, bridge" stayed behind, one day after the bridge (day-7,
 * 2026-12-27), and it was the nearest that player came to stopping. Statues, whatever has his words on it and what stands in a pen go another way (packing.ts).
 */
import { SCENERY, type SceneryKind } from '../data/scenery.ts'
import type { Brought, FbPark, FbPiece, Turn } from './park.ts'
import { isKept } from './pieces.ts'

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

/** The first of what is still there that is just like this. */
export const likeIt = <B extends Brought>(stock: readonly B[] | undefined, p: Pick<FbPiece, 'kind' | 'look' | 'ink'>): B | undefined => stock?.find((b) => b.n > 0 && b.kind === p.kind && b.look === p.look && b.ink === p.ink)
