/**
 * Who of the ten with something of their own to do is about, and where (13 "People", R443; data/folk.ts). A function of the grounds as they stand and the turn, for the zoo and for all of the island's areas
 * together: nothing of it is kept, and no rule of the park hangs on it. For whom he has built something is at it; whoever has nothing yet stands on the grass by a walk of his, where the view sees him, and
 * stays there whatever is built elsewhere.
 */
import { FOLK, FOLK_ABOUT, FOLK_WANTS, type Folk } from '../data/folk.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { growthOf } from '../frontback/growth.ts'
import { KIND, N, cellOf, inParcel, isPath, xOf, yOf, type FbPark, type FbPiece } from '../frontback/park.ts'
import { middleOf, pieceAt, spotUnder } from '../frontback/pieces.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { hash } from '../land/ground.ts'
import { seenCells } from '../frontback/rules.ts'
import type { Run } from './state.ts'

/** A ground they may be on: the zoo, or an area of the island; and the squares guests come to on foot. */
export interface FolkGround { readonly on: string; readonly site: FbPark; readonly reached: (cell: number) => boolean; /** The squares of an area's riding loop: she looked for the moon on its sand. */ readonly ride?: readonly number[] | null }
export interface FolkOut {
  readonly who: Folk
  readonly on: string
  /** The thing of his that he is at; null: he has none, and stands on the grass at `at`. */
  readonly piece: FbPiece | null
  /** Metres of that ground. */
  readonly at: Vec2
  /** How many times he has been about before. */
  readonly nth: number
}

/** The ten in the order they come, another for each park. */
export function folkOrder(seed: number): readonly Folk[] {
  return FOLK.map((who, i) => ({ who, at: hash(seed, 40 + i) })).sort((a, b) => a.at - b.at).map((x) => x.who)
}
/** Those whose turn it is, each with how often he has been about before: three at once, each of the three changing on another turn. */
export function folkTurns(seed: number, turn: number): readonly { readonly who: Folk; readonly nth: number }[] {
  const order = folkOrder(seed), { most, stays } = FOLK_ABOUT
  return Array.from({ length: most }, (_, c) => { const i = Math.floor((turn + c) / stays) * most + c; return { who: order[i % order.length]!, nth: Math.floor(i / order.length) } })
}

const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const
/** Metres from the middle of the walk he stands by, and how far along it either way. */
const OFF = 15, ALONG = 6
/** How far round him nothing may stand, metres. */
const ROOM = 3
/** What stands on these squares, toward whoever looks, would hide him: nearer ones and farther. */
const BEFORE = [[1, 1], [1, 0], [0, 1], [2, 2]] as const

/** Where on a ground one may stand with what is his: for each open square by a walk, a place on its grass. */
function places({ site, reached, ride }: FolkGround): readonly { readonly cell: number; readonly at: Vec2 }[] {
  const grown = new Set([...growthOf(site, ride ?? []).map((g) => g.cell), ...(ride ?? [])]), laid = pieceAt(site.decor), out: { cell: number; at: Vec2 }[] = []
  const free = (c: number): boolean => c >= 0 && site.kind[c] === KIND.free && site.terrain[c] === 'open' && inParcel(site, c) && !grown.has(c)
  const hides = (c: number): boolean => c >= 0 && (site.kind[c] === KIND.building || site.kind[c] === KIND.plot || (site.kind[c] === KIND.free && site.terrain[c] === 'forest'))
  for (let c = 0; c < N; c++) {
    if (!free(c)) continue
    const x = xOf(c), y = yOf(c)
    if (BEFORE.some(([dx, dy]) => hides(cellOf(x + dx, y + dy)))) continue
    const by = SIDES.find(([dx, dy]) => { const n = cellOf(x + dx, y + dy); return n >= 0 && isPath(site.kind[n]!) && reached(n) })
    if (!by) continue
    const [dx, dy] = by, along = (2 * hash(site.mapSeed + 7, c) - 1) * ALONG, mid = { x: (x + 0.5 + dx) * M, z: (y + 0.5 + dy) * M }
    const at = { x: mid.x - dx * OFF + dy * along, z: mid.z - dy * OFF + dx * along }
    if ([-ROOM, 0, ROOM].some((u) => [-ROOM, 0, ROOM].some((v) => laid(spotUnder(at.x + u, at.z + v))))) continue
    out.push({ cell: c, at })
  }
  return out
}
const known = new WeakMap<FbPark, { readonly ride: FolkGround['ride']; readonly at: ReturnType<typeof places> }>()
const placesOn = (g: FolkGround): ReturnType<typeof places> => { let had = known.get(g.site); if (had?.ride !== g.ride || !had) known.set(g.site, (had = { ride: g.ride, at: places(g) })); return had.at }

const nameNumber = (on: string): number => { let h = 0; for (let i = 0; i < on.length; i++) h = Math.imul(h, 31) + on.charCodeAt(i) | 0; return h }

/** Those who are about this turn, and where. `turn`: `park.day`. */
export function folkOut(grounds: readonly FolkGround[], seed: number, turn: number): readonly FolkOut[] {
  const out: FolkOut[] = []
  for (const { who, nth } of folkTurns(seed, turn)) {
    // Of all places the one with the highest throw for this time of his: what is built or taken away elsewhere leaves him where he is.
    const salt = seed + 977 * (FOLK.indexOf(who) + 1) + 131 * nth, wants = FOLK_WANTS[who]
    let best: { readonly throw_: number; readonly is: FolkOut } | null = null
    for (const { on, site } of grounds) for (const piece of site.decor ?? []) {
      if (piece.kind !== wants) continue
      const throw_ = hash(salt + nameNumber(on), piece.id)
      if (!best || throw_ > best.throw_) best = { throw_, is: { who, on, piece, at: middleOf(piece), nth } }
    }
    if (!best) for (const g of grounds) for (const { cell, at } of placesOn(g)) {
      const throw_ = hash(salt + nameNumber(g.on), cell)
      if ((!best || throw_ > best.throw_) && out.every((o) => o.on !== g.on || o.at.x !== at.x || o.at.z !== at.z)) best = { throw_, is: { who, on: g.on, piece: null, at, nth } }
    }
    if (best) out.push(best.is)
  }
  return out
}

const seen = new WeakMap<FbPark, { readonly turn: number; readonly out: readonly FolkOut[] }>()
/** Those about in the zoo now: from its first animal on, for before that nobody comes. */
export function folkHere({ park, seed }: Pick<Run, 'park' | 'seed'>): readonly FolkOut[] {
  if (!park.pens.length) return []
  let had = seen.get(park)
  if (had?.turn !== park.day) { const home = seenCells(park); seen.set(park, (had = { turn: park.day, out: folkOut([{ on: 'zoo', site: park, reached: (c) => home[c]! >= 0 }], seed, park.day) })) }
  return had.out
}
