/**
 * What the player's own scenery does (R300): what is worth seeing on the walk to each pen, where a walk has something to
 * sit on, which walks are lit, and what brings an animal to its rail. All of it is read from where the pieces stand, by
 * real lines of sight and metres; a kind counts once for a walk. Hedges and walls do their work in hides.ts.
 */
import { isFolkThing } from '../data/folk.ts'
import { FURNITURE, PLATES, SCENERY, SCENERY_DOES, type SceneryKind, type Worth } from '../data/scenery.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { gardenOf, hides, type Hider } from './hides.ts'
import { KIND, N, cellOf, cheb, isPath, penEnds, xOf, yOf, type FbPark, type FbPen, type FbPiece } from './park.ts'
import { furnitureIn, middleOf, penAround } from './pieces.ts'
import { nextCell } from './ways.ts'

const M = CELL_WORLD_METRES
/** How high somebody who walks looks from. */
const WALKER = 1.7

/** What the scenery gives each stretch of walk. */
export interface Along {
  /** What is worth seeing from it, a bit each in the order of SCENERY_DOES.worth. */
  readonly worth: Uint8Array
  /** Something to sit down on, somebody to buy from, a lamp: within reach of it. */
  readonly rest: Uint8Array
  readonly stall: Uint8Array
  readonly lamp: Uint8Array
  /** The pieces that give a stretch each of these, for whoever counts what they are used for: worked out when somebody does. */
  readonly by: ReadonlyMap<number, Beside>
}
export interface Beside {
  readonly rest: number[]
  readonly stall: number[]
  readonly worth: { readonly what: Worth; readonly id: number }[]
  /** What was built for one with something of his own to do (data/folk.ts): others stop at it, and it draws nobody and rests no legs. As a bench each had brought $590K a day on the island (looked at, 2026-12-28), and it is to pay little. */
  readonly tries: number[]
}
const NO_CELLS = new Uint8Array(N)
const BARE: Along = { worth: NO_CELLS, rest: NO_CELLS, stall: NO_CELLS, lamp: NO_CELLS, by: new Map() }
const alongKept = new WeakMap<readonly FbPiece[], { readonly kind: Uint8Array; readonly along: Along }>()

const isWorth = (k: SceneryKind): k is SceneryKind & Worth => (SCENERY_DOES.worth as readonly string[]).includes(k)
const bitOf = (w: Worth): number => 1 << SCENERY_DOES.worth.indexOf(w)
/** How high the middle of a thing worth seeing stands. */
const middleHeight = (k: SceneryKind): number => (k === 'fountain' ? 2.5 : k === 'arch' ? 4 : (SCENERY[k].body?.to ?? 4) * 0.6)

/** The stretches of walk a piece is seen from. */
export function seenFrom(park: FbPark, p: Pick<FbPiece, 'kind' | 'spot' | 'turn'>): number[] {
  const at = middleOf(p), to = { x: at.x, y: middleHeight(p.kind), z: at.z }
  const x0 = Math.floor(at.x / M), y0 = Math.floor(at.z / M), r = SCENERY_DOES.seenCells, out: number[] = []
  for (let y = y0 - r; y <= y0 + r; y++) for (let x = x0 - r; x <= x0 + r; x++) {
    const c = cellOf(x, y)
    if (c >= 0 && isPath(park.kind[c]!) && !hides(park, { x: (x + 0.5) * M, y: WALKER, z: (y + 0.5) * M }, to)) out.push(c)
  }
  return out
}
/** What stands between a piece and the walks near enough to see it, where nobody sees it for that: a wood's trees, a house, rock, or something of the player's; null where no walk is that near. */
export function hiddenBy(park: FbPark, p: Pick<FbPiece, 'kind' | 'spot' | 'turn'>): Hider['what'] | null {
  const at = middleOf(p), to = { x: at.x, y: middleHeight(p.kind), z: at.z }
  const x0 = Math.floor(at.x / M), y0 = Math.floor(at.z / M), r = SCENERY_DOES.seenCells
  let near: { d: number; what: Hider['what'] } | null = null
  for (let y = y0 - r; y <= y0 + r; y++) for (let x = x0 - r; x <= x0 + r; x++) {
    const c = cellOf(x, y), by = c >= 0 && isPath(park.kind[c]!) ? hides(park, { x: (x + 0.5) * M, y: WALKER, z: (y + 0.5) * M }, to) : null
    const dx = (x + 0.5) * M - at.x, dz = (y + 0.5) * M - at.z, d = dx * dx + dz * dz
    if (by && (!near || d < near.d)) near = { d, what: by.what }
  }
  return near && near.what
}
/** The stretches of walk within reach of a point of the ground. */
export function reaches(park: Pick<FbPark, 'kind'>, at: { readonly x: number; readonly z: number }): number[] {
  const x0 = Math.floor(at.x / M), y0 = Math.floor(at.z / M), out: number[] = []
  for (let y = y0 - 1; y <= y0 + 1; y++) for (let x = x0 - 1; x <= x0 + 1; x++) {
    const c = cellOf(x, y), dx = (x + 0.5) * M - at.x, dz = (y + 0.5) * M - at.z
    if (c >= 0 && isPath(park.kind[c]!) && dx * dx + dz * dz <= SCENERY_DOES.reachM * SCENERY_DOES.reachM) out.push(c)
  }
  return out
}

type AtHand = FbPiece & { readonly kind: 'bench' | 'stall' | 'lamp' | 'flowers' }
const isAtHand = (p: FbPiece): p is AtHand => p.kind === 'bench' || p.kind === 'stall' || p.kind === 'lamp' || p.kind === 'flowers'
const byWalks = new WeakMap<FbPiece, readonly number[]>()
/** The stretches a piece is within reach of, were they all walk. */
function reachable(p: FbPiece): readonly number[] {
  let out = byWalks.get(p)
  if (!out) byWalks.set(p, (out = reaches({ kind: ALL_WALK }, middleOf(p))))
  return out
}
const ALL_WALK = new Uint8Array(N).fill(KIND.path)

/** From where each thing worth seeing is seen, as somebody asked first in a garden: in a park with something else somewhere it is so but for what stands near to that (D217). */
interface Views { readonly of: Pick<FbPark, 'kind' | 'owner' | 'terrain' | 'mapSeed'>; readonly trimmed: ReadonlyMap<number, { readonly mark: number }>; readonly seen: Map<FbPiece, readonly number[]> }
const viewsKept = new WeakMap<readonly FbPiece[], Views>()
function viewsIn(park: FbPark): (p: FbPiece) => readonly number[] {
  const { whole, trimmed } = gardenOf(park), same = (v: Views): boolean => v.of.terrain === park.terrain && v.of.mapSeed === park.mapSeed
  let views = viewsKept.get(whole!)
  const changed: number[] = []
  if (views && same(views)) {
    const { kind, owner } = park, { kind: hadKind, owner: hadOwner } = views.of
    for (let c = 0; c < N; c++) if (kind[c] !== hadKind[c] || owner[c] !== hadOwner[c]) changed.push(c)
    for (const [a, b] of [[trimmed, views.trimmed], [views.trimmed, trimmed]] as const) for (const [c, { mark }] of a) if (b.get(c)?.mark !== mark) changed.push(c)
  }
  if (!views || !same(views) || changed.length > 80) { viewsKept.set(whole!, (views = { of: { kind: park.kind.slice(), owner: park.owner.slice(), terrain: park.terrain, mapSeed: park.mapSeed }, trimmed, seen: new Map() })); changed.length = 0 }
  const { seen } = views
  return (p) => {
    const at = middleOf(p), middle = cellOf(Math.floor(at.x / M), Math.floor(at.z / M))
    if (middle < 0 || changed.some((c) => cheb(c, middle) <= SCENERY_DOES.seenCells)) return seenFrom(park, p)
    let out = seen.get(p)
    if (!out) seen.set(p, (out = seenFrom(park, p)))
    return out
  }
}

/** What stands along the park's walks. */
export function alongOf(park: FbPark): Along {
  const { decor, kind } = park
  if (!decor?.length) return BARE
  const kept = alongKept.get(decor)
  if (kept?.kind === kind) return kept.along
  const worth = new Uint8Array(N), rest = new Uint8Array(N), stall = new Uint8Array(N), lamp = new Uint8Array(N), beds = new Uint16Array(N)
  const from = viewsIn(park), walk = (p: FbPiece): readonly number[] => reachable(p).filter((c) => isPath(kind[c]!))
  for (const p of decor) {
    if (isWorth(p.kind)) for (const c of from(p)) worth[c]! |= bitOf(p.kind)
    if (isAtHand(p)) for (const c of reachable(p)) {
      if (!isPath(kind[c]!)) continue
      if (p.kind === 'lamp') lamp[c] = 1
      else if (p.kind === 'flowers') beds[c]!++
      else { rest[c] = 1; if (p.kind === 'stall') stall[c] = 1 }
    }
  }
  for (let c = 0; c < N; c++) if (beds[c]! >= SCENERY_DOES.gardenBeds) { worth[c]! |= bitOf('garden'); rest[c] = 1 }
  let by: ReadonlyMap<number, Beside> | null = null
  const along: Along = { worth, rest, stall, lamp, get by() { return (by ??= besides(decor, from, walk)) } }
  alongKept.set(decor, { kind, along })
  return along
}
function besides(decor: readonly FbPiece[], from: (p: FbPiece) => readonly number[], walk: (p: FbPiece) => readonly number[]): ReadonlyMap<number, Beside> {
  const beds = new Map<number, number[]>(), by = new Map<number, Beside>()
  const at = (c: number): Beside => { let b = by.get(c); if (!b) by.set(c, (b = { rest: [], stall: [], worth: [], tries: [] })); return b }
  for (const p of decor) {
    if (isWorth(p.kind)) for (const c of from(p)) at(c).worth.push({ what: p.kind, id: p.id })
    if (isFolkThing(p.kind)) for (const c of walk(p)) at(c).tries.push(p.id)
    if (isAtHand(p)) for (const c of walk(p)) {
      if (p.kind === 'flowers') beds.set(c, [...(beds.get(c) ?? []), p.id])
      else if (p.kind !== 'lamp') {
        at(c).rest.push(p.id)
        if (p.kind === 'stall') at(c).stall.push(p.id)
      }
    }
  }
  for (const [c, ids] of beds) {
    if (ids.length < SCENERY_DOES.gardenBeds) continue
    at(c).worth.push({ what: 'garden', id: ids[0]! })
    at(c).rest.push(ids[0]!)
  }
  return by
}

/** The walk to a pen, as the scenery leaves it. */
export interface Walk {
  readonly worth: readonly Worth[]
  /** How often those who come sit down before they are there. */
  readonly rests: number
  readonly lit: boolean
}
export const BARE_WALK: Walk = { worth: [], rests: 0, lit: false }

/** The stretches of walk from the gate to a cell, in the order they are walked. `home`: path steps from the gate to every cell. */
export function cellsTo(home: Int16Array, front: number): number[] {
  const way: number[] = []
  if (front >= 0 && home[front]! >= 0) for (let c = front; c >= 0; c = nextCell(home, c, 0)) way.push(c)
  return way.reverse()
}
/** The walk from the gate to any platform of a park: they share most of their way, and each stretch is walked once (D217). `home`: path steps from the gate to every cell. */
export function walksOver(park: FbPark, home: Int16Array): (front: number) => Walk {
  if (!park.decor?.length) return () => BARE_WALK
  const { worth, rest, lamp } = alongOf(park), known = new Uint8Array(N)
  // As one stands on each stretch, come from the gate: what was worth seeing, how often one sat down, how long since then, the lamps, and the stretches so far.
  const mask = new Uint8Array(N), rests = new Uint8Array(N), since = new Uint16Array(N), lamps = new Uint16Array(N), long = new Uint16Array(N), way: number[] = []
  return (front) => {
    if (front < 0 || home[front]! < 0) return BARE_WALK
    let c = front
    way.length = 0
    while (c >= 0 && !known[c]) { way.push(c); c = nextCell(home, c, 0) }
    for (let i = way.length - 1; i >= 0; i--) {
      const at = way[i]!, had = c >= 0, sat = rest[at] === 1 && (had ? since[c]! : 0) >= SCENERY_DOES.restEvery
      mask[at] = (had ? mask[c]! : 0) | worth[at]!
      lamps[at] = (had ? lamps[c]! : 0) + lamp[at]!
      rests[at] = (had ? rests[c]! : 0) + (sat ? 1 : 0)
      since[at] = (sat || !had ? 0 : since[c]!) + 1
      long[at] = (had ? long[c]! : 0) + 1
      known[at] = 1
      c = at
    }
    return { worth: SCENERY_DOES.worth.filter((w) => mask[front]! & bitOf(w)), rests: rests[front]!, lit: lamps[front]! >= long[front]! * SCENERY_DOES.litShare }
  }
}

/** The middle of a pen's rail, in metres. */
export function railOf(pen: FbPen): { readonly x: number; readonly z: number } {
  const { front } = penEnds(pen), half = M / 2
  const [dx, dz] = pen.turn === 'north' ? [0, half] : pen.turn === 'south' ? [0, -half] : pen.turn === 'west' ? [half, 0] : [-half, 0]
  return { x: (xOf(front) + 0.5) * M + dx, z: (yOf(front) + 0.5) * M + dz }
}
export const nearRail = (pen: FbPen, at: { readonly x: number; readonly z: number }): boolean => {
  const r = railOf(pen), dx = r.x - at.x, dz = r.z - at.z
  return dx * dx + dz * dz <= SCENERY_DOES.closeM * SCENERY_DOES.closeM
}
/** The furniture in a pen, in the order it was laid. */
/** A bench, a statue or another piece of his that could have a plate (R362), a statue first, then a bench; and what it is called. Null once he has written one. */
export function bareOfPlate(park: Pick<FbPark, 'decor'>): { readonly id: number; readonly name: string } | null {
  const all = (park.decor ?? []).filter((p) => PLATES.has(p.kind) && p.kind !== 'trees')
  if (all.some((p) => p.plate)) return null
  const p = all.find((x) => x.kind === 'statue') ?? all.find((x) => x.kind === 'bench') ?? all[0]
  return p ? { id: p.id, name: p.of ? `the statue of ${p.of.name}` : p.kind === 'topiary' ? 'the clipped hedge' : `the ${p.kind}` } : null
}
export const furnitureOf = (park: Pick<FbPark, 'decor' | 'kind' | 'owner' | 'pens' | 'grounds'>, pen: number): readonly FbPiece[] =>
  furnitureIn(park.decor).filter((p) => penAround(park, p.spot)?.id === pen)
/** The kinds of furniture that bring a pen's animal to its rail. */
export function closeKinds(park: Pick<FbPark, 'decor' | 'kind' | 'owner' | 'pens' | 'grounds'>, pen: FbPen): readonly SceneryKind[] {
  if (!park.decor?.length || penEnds(pen).front < 0) return []
  const near = furnitureOf(park, pen.id).filter((p) => nearRail(pen, middleOf(p)))
  return FURNITURE.filter((k) => near.some((p) => p.kind === k))
}

/** The share of its guests a pen draws for the scenery: 1 with none. */
export const drawShare = (walk: Walk, close: readonly SceneryKind[]): number =>
  1 + SCENERY_DOES.worthShare * walk.worth.length + (walk.lit ? SCENERY_DOES.litDraws : 0) + SCENERY_DOES.closeShare * close.length

/** Whether a pen stands on a cell. */
export const inPen = (park: Pick<FbPark, 'kind'>, cell: number): boolean => cell >= 0 && park.kind[cell] === KIND.pen
