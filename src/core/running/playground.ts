/**
 * Children at what he set for them to play on (R439; day-6, 2026-12-27, by a road at night: "I built resorts for families by the hundred beds and never thought of one child").
 * Whoever comes past with a child stops there: the children run over the grass to it, wait for their turn, have it and come back, and whoever came with them sits
 * down on a bench near it. It earns nothing and nobody says a word of it: he finds it by looking (R443). The rules keep only which piece, which places and until when; where everybody is meanwhile follows from that, for whoever draws it.
 */
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { RUN_GUESTS } from '../data/running.ts'
import { PLAY, isPlay, type PlayKind } from '../data/scenery.ts'
import { hypot2 } from '../geom/exactMath.ts'
import { N, isPath, xOf, yOf, type FbPark, type FbPiece } from '../frontback/park.ts'
import { middleOf } from '../frontback/pieces.ts'
import { openTo } from './stroll.ts'
import type { Party, Run } from './state.ts'

/** A family's turn at one piece: the ticks it set out over the grass, its children got on, and they were off again; and the places they have on it, one a child. */
export interface Play { readonly out: number; readonly from: number; readonly to: number; readonly places: readonly number[] }

/** Metres anybody walks in a tick: as on the walks. */
const PACE = M / RUN_GUESTS.ticksACell

/** How many of a party are children who play. */
export const childrenOf = (size: number): number => Math.max(0, Math.min(PLAY.children, size - PLAY.grown))

const middle = (cell: number): { readonly x: number; readonly z: number } => ({ x: (xOf(cell) + 0.5) * M, z: (yOf(cell) + 0.5) * M })
type PlayPiece = FbPiece & { readonly kind: PlayKind }
interface Near { readonly piece: PlayPiece; readonly metres: number }
const kept = new WeakMap<readonly FbPiece[], { readonly kind: Uint8Array; readonly by: ReadonlyMap<number, readonly Near[]> }>()
const NONE: ReadonlyMap<number, readonly Near[]> = new Map()
/** For each stretch of walk what a child sees from it to play on, over open grass, the nearest first. */
export function playsBy(park: FbPark): ReadonlyMap<number, readonly Near[]> {
  const { decor, kind } = park
  if (!decor?.some((p) => isPlay(p.kind))) return NONE
  const had = kept.get(decor)
  if (had?.kind === kind) return had.by
  const by = new Map<number, Near[]>()
  for (const piece of decor) {
    if (!isPlay(piece.kind)) continue
    const at = middleOf(piece)
    for (let c = 0; c < N; c++) {
      if (!isPath(kind[c]!)) continue
      const from = middle(c), metres = hypot2(from.x - at.x, from.z - at.z)
      if (metres > PLAY.reachM || !openTo(park, from, at)) continue
      const all = by.get(c) ?? []
      by.set(c, all)
      all.push({ piece: piece as PlayPiece, metres })
    }
  }
  for (const all of by.values()) all.sort((a, b) => a.metres - b.metres || a.piece.id - b.piece.id)
  kept.set(decor, { kind, by })
  return by
}
/** The stretches of walk from which children go to a piece. */
export const playedFrom = (park: FbPark, id: number): number[] => [...playsBy(park)].flatMap(([c, all]) => (all.some((n) => n.piece.id === id) ? [c] : []))

/** The tick from which each place of a piece is free: now, or once those on it and those who wait before are off. */
export function freeFrom(run: Pick<Run, 'parties' | 'tick'>, piece: Pick<PlayPiece, 'id' | 'kind'>): number[] {
  const free = Array<number>(PLAY.places[piece.kind]).fill(run.tick)
  for (const q of run.parties) if (q.play && q.seat === piece.id) for (const k of q.play.places) free[k] = Math.max(free[k]!, q.play.to)
  return free
}
/** Which of a piece's places the children of families have at a tick. */
export function placesTaken(run: Pick<Run, 'parties'>, id: number, now: number): readonly boolean[] {
  const out: boolean[] = []
  for (const q of run.parties) if (q.doing === 'rest' && q.play && q.seat === id && now >= q.play.from && now < q.play.to) for (const k of q.play.places) out[k] = true
  return out
}
/** Somebody sits alone on this see-saw, or will. */
const alone = (run: Pick<Run, 'parties'>, id: number): boolean => run.parties.reduce((n, q) => n + (q.play && q.seat === id ? q.play.places.length : 0), 0) === 1

/** The turn of a party that comes by, with so many ticks to spare; null: there is no child with it, nothing to play on, no time, or too many wait. */
export function playFor(run: Pick<Run, 'park' | 'parties' | 'tick'>, p: Pick<Party, 'id' | 'size' | 'at'>, spare: number): { readonly piece: number; readonly play: Play; readonly until: number } | null {
  const n = childrenOf(p.size), near = n > 0 ? playsBy(run.park).get(p.at) : undefined
  if (!near) return null
  let best: { readonly piece: number; readonly play: Play; readonly until: number; readonly cost: number } | null = null
  for (let i = 0; i < near.length; i++) {
    // Each family begins with another of them, or all would stand at the nearest.
    const { piece, metres } = near[(i + p.id) % near.length]!, walks = Math.ceil(metres / PACE), there = run.tick + walks
    const free = freeFrom(run, piece), places = free.map((_, k) => k).sort((a, b) => free[a]! - free[b]! || a - b).slice(0, n)
    const from = Math.max(there, ...places.map((k) => free[k]!)), to = from + PLAY.ticks, until = to + walks
    if (from - there > PLAY.waits || until - run.tick > spare) continue
    // One child by itself goes to a see-saw where another sits alone before anything else, and to an empty one last.
    const cost = from - there + (piece.kind === 'seesaw' && n === 1 ? (alone(run, piece.id) ? -1 : PLAY.waits) : piece.kind === 'swing' ? 0 : PLAY.swingFirst)
    if (!best || cost < best.cost) best = { piece: piece.id, play: { out: run.tick, from, to, places }, until, cost }
  }
  return best && { piece: best.piece, play: best.play, until: best.until }
}

/** Where a family is in its turn: on its way there or back, how far (0 on the walk, 1 there); waiting for its turn; or on it. */
export function playStage(play: Play, walks: number, now: number): { readonly is: 'goes' | 'waits' | 'plays' | 'back'; readonly far: number } {
  if (now >= play.to) return { is: 'back', far: 1 - Math.min(1, (now - play.to) / Math.max(1, walks)) }
  if (now >= play.from) return { is: 'plays', far: 1 }
  const far = (now - play.out) / Math.max(1, walks)
  return far >= 1 ? { is: 'waits', far: 1 } : { is: 'goes', far: Math.max(0, far) }
}
/** Ticks from a stretch of walk to a piece. */
export const walkTo = (cell: number, piece: FbPiece): number => { const a = middle(cell), b = middleOf(piece); return Math.ceil(hypot2(a.x - b.x, a.z - b.z) / PACE) }

/** The bench whoever came with a child sits down on, near what it plays on; undefined: there is none, and they stand by it. */
const benches = new WeakMap<readonly FbPiece[], Map<number, FbPiece | undefined>>()
export function benchBy(park: Pick<FbPark, 'decor'>, piece: FbPiece): FbPiece | undefined {
  const { decor = [] } = park
  let of = benches.get(decor)
  if (!of) benches.set(decor, (of = new Map()))
  if (!of.has(piece.id)) {
    const at = middleOf(piece), far = (b: FbPiece): number => { const m = middleOf(b); return hypot2(m.x - at.x, m.z - at.z) }
    of.set(piece.id, decor.filter((b) => b.kind === 'bench' && far(b) <= PLAY.benchM).sort((a, b) => far(a) - far(b) || a.id - b.id)[0])
  }
  return of.get(piece.id)
}
