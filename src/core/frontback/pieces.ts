/**
 * The player's own scenery as things that stand (R299): the spots of six metres, sixteen to a cell, each piece's ground,
 * where one may stand, and what of it is solid. What it does for guests is scenery.ts's.
 *
 * A piece never stands on what guests or keepers walk on, nor between a platform and its pen, so nothing it does can shut
 * a way: a path or a pen laid over it takes it up and pays for it (`settled`).
 */
import type { SpeciesId } from '../../contract/park.ts'
import { isFolkThing } from '../data/folk.ts'
import type { Genes } from '../data/genes.ts'
import { GIVEN, SCENERY, SCENERY_SELLS, SHED, SPOT, forLooks, type SceneryKind } from '../data/scenery.ts'
import { inGlassWay } from './tunnel.ts'
import {
  H, KIND, TURNS, W, cellOf, doorOf, inParcel, isLane, isPath, linesHere, penEnds, sideOf, xOf, yOf, type Cast, type Draft, type FbPark, type FbPen, type FbPiece, type Moment, type Turn,
} from './park.ts'

/** Spots across the site and down it. */
export const SW = W * SPOT.aCell
export const SH = H * SPOT.aCell

export const spotAt = (x: number, y: number): number => (x < 0 || y < 0 || x >= SW || y >= SH ? -1 : y * SW + x)
export const sxOf = (spot: number): number => spot % SW
export const syOf = (spot: number): number => (spot / SW) | 0
/** The cell a spot lies in. */
export const cellOfSpot = (spot: number): number => cellOf((sxOf(spot) / SPOT.aCell) | 0, (syOf(spot) / SPOT.aCell) | 0)
/** The spot under a point of the ground, in metres; -1 off the site. */
export const spotUnder = (x: number, z: number): number => spotAt(Math.floor(x / SPOT.metres), Math.floor(z / SPOT.metres))
export const cornerSpot = (cell: number): number => spotAt(xOf(cell) * SPOT.aCell, yOf(cell) * SPOT.aCell)

/** A piece by what it is and where, laid or still in hand. */
export type Placed = Pick<FbPiece, 'kind' | 'spot' | 'turn'>

const lengthwise = (turn: Turn): boolean => turn === 'east' || turn === 'west'
/** Spots a piece covers from west to east and from north to south, as it is turned. */
/** Whether a kind is there to be laid (R309): in the zoo some come one a morning; everywhere else all of them are. What a zoo has from its beginning one that was begun before has as well (R439). */
/** What is built for one with something of his own to do is there once he has built the first (data/folk.ts). */
export const hasCome = (park: Pick<FbPark, 'shed' | 'asked'>, kind: SceneryKind): boolean => isFolkThing(kind) ? park.asked?.includes(kind) === true : !GIVEN.has(kind) && (!park.shed || park.shed.includes(kind) || (SHED.first as readonly SceneryKind[]).includes(kind))

export const spanOf = (kind: SceneryKind, turn: Turn): readonly [number, number] => {
  const [w, d] = SCENERY[kind].spots
  return lengthwise(turn) ? [d, w] : [w, d]
}
/** The spots a piece covers, or null when some are off the site. */
export function spotsOf(p: Placed): number[] | null {
  const [w, d] = spanOf(p.kind, p.turn), x0 = sxOf(p.spot), y0 = syOf(p.spot)
  if (p.spot < 0 || x0 + w > SW || y0 + d > SH) return null
  const out: number[] = []
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) out.push(spotAt(x0 + i, y0 + j))
  return out
}
const plantedKept = new WeakMap<readonly FbPiece[], ReadonlySet<number>>()
const BARE: ReadonlySet<number> = new Set()
/** The squares on which something of the player's own stands, which a post or a house laid there would take up (`settled`). */
export function plantedOn({ decor }: Pick<FbPark, 'decor'>): ReadonlySet<number> {
  if (!decor?.length) return BARE
  let on = plantedKept.get(decor)
  if (!on) plantedKept.set(decor, (on = new Set(decor.flatMap((p) => (spotsOf(p) ?? []).map(cellOfSpot)))))
  return on
}
/** The middle of a piece on the ground, in metres of the walked world. */
export function middleOf(p: Placed): { readonly x: number; readonly z: number } {
  const [w, d] = spanOf(p.kind, p.turn)
  return { x: (sxOf(p.spot) + w / 2) * SPOT.metres, z: (syOf(p.spot) + d / 2) * SPOT.metres }
}

// ---------------------------------------------------------------- the ground beside a way

const SIDES: Readonly<Record<Turn, readonly [number, number]>> = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }
const beside = (cell: number, side: Turn): number => cellOf(xOf(cell) + SIDES[side][0], yOf(cell) + SIDES[side][1])
const bit = (i: number, j: number): number => 1 << (j * 4 + i)
const MIDDLE = bit(1, 1) | bit(2, 1) | bit(1, 2) | bit(2, 2)
/** The two spots at the middle of a cell's edge, where a way goes over it. */
const ARM: Readonly<Record<Turn, number>> = { north: bit(1, 0) | bit(2, 0), east: bit(3, 1) | bit(3, 2), south: bit(1, 3) | bit(2, 3), west: bit(0, 1) | bit(0, 2) }
const WHOLE_SIDE: Readonly<Record<Turn, number>> = {
  north: bit(0, 0) | bit(1, 0) | bit(2, 0) | bit(3, 0), south: bit(0, 3) | bit(1, 3) | bit(2, 3) | bit(3, 3),
  west: bit(0, 0) | bit(0, 1) | bit(0, 2) | bit(0, 3), east: bit(3, 0) | bit(3, 1) | bit(3, 2) | bit(3, 3),
}
const ALL = 0xffff
export const across = (turn: Turn): Turn => TURNS[(TURNS.indexOf(turn) + 2) % 4]!

interface Ways {
  readonly known: Uint8Array
  /** Spots of each cell taken by its paving, its lane, a platform or a gate, a bit each. */
  readonly taken: Uint16Array
  /** Spots of each cell that are a walk's own paving, clear of platforms and lanes: what an arch goes over. */
  readonly walk: Uint16Array
}
type Paved = Pick<FbPark, 'kind' | 'pens' | 'buildings' | 'herd' | 'grounds' | 'lines' | 'farLines' | 'coasters'>
/** The spots of a cell ways run over that are theirs: a pen tried in a garden asks it of the few squares beside it, and not of the whole site (D217). */
function waysOn(park: Paved, c: number): { readonly taken: number; readonly walk: number } {
  const { kind } = park, k = kind[c]!
  let path = 0, lane = 0
  if (isPath(k) || isLane(k)) {
    if (isPath(k)) path = MIDDLE
    if (isLane(k)) lane = MIDDLE
    for (const side of TURNS) {
      const n = beside(c, side)
      if (n < 0) continue
      if (isPath(k) && isPath(kind[n]!)) path |= ARM[side]
      if (isLane(k) && isLane(kind[n]!)) lane |= ARM[side]
    }
    // Of two doors on one square, the last one's.
    const door = park.buildings.findLast((b) => doorOf(b) === c)
    if (door) { if (door === park.buildings.find((b) => b.kind === 'visitorCenter')) path |= ARM[across(door.turn)]; else lane |= ARM[across(door.turn)] }
    for (const l of linesHere(park)) for (const p of l.posts) if (p.what === 'station' && p.door === c) path |= ARM[across(p.turn)]
    for (const { station } of park.coasters ?? []) if (station.door === c) path |= ARM[across(station.turn)]
  }
  let taken = path | lane, walk = isLane(k) ? 0 : path
  // A platform lies right across its cell; behind it is what people look at, and the gates have their own ground.
  const gate = (front: number, back: number, turn: Turn | null): void => {
    if (front === c) { taken |= turn ? ALL & ~WHOLE_SIDE[turn] : ALL; walk = 0 }
    if (back === c) taken |= turn ? ALL & ~WHOLE_SIDE[across(turn)] : ALL
  }
  // Whoever is fed from below has no gate at its back: free grass there was "too close to the path" (player d, 2026-12-30).
  for (const p of park.pens) { const { front, back } = penEnds(p); gate(front, p.tunnel ? -1 : back, p.turn) }
  if (park.herd) gate(park.herd.front, park.herd.back, null)
  for (const g of park.grounds) gate(g.front, g.back, g.empty?.pen.turn ?? null)
  return { taken, walk }
}
const waysKept = new WeakMap<Uint8Array, Ways>()
/** All of them, square by square as they are asked for, for as long as the ground stays as it is. */
function waysOf(park: Paved): Ways {
  let out = waysKept.get(park.kind)
  if (!out) waysKept.set(park.kind, (out = { known: new Uint8Array(W * H), taken: new Uint16Array(W * H), walk: new Uint16Array(W * H) }))
  return out
}
function waysAt(park: Paved, c: number): Ways {
  const ways = waysOf(park)
  if (!ways.known[c]) { const { taken, walk } = waysOn(park, c); ways.known[c] = 1; ways.taken[c] = taken; ways.walk[c] = walk }
  return ways
}
const spotBit = (spot: number): number => bit(sxOf(spot) % SPOT.aCell, syOf(spot) % SPOT.aCell)

/** Which way a walk runs under a spot of its paving, for an arch over it: the side one leaves by, or null at a bend or a crossing. */
export function walkRuns(park: Paved, cell: number): 'north' | 'east' | null {
  const w = waysAt(park, cell).walk[cell]!
  if (!w) return null
  const ns = (w & (ARM.north | ARM.south)) !== 0, ew = (w & (ARM.east | ARM.west)) !== 0
  return ns === ew ? null : ns ? 'north' : 'east'
}

// ---------------------------------------------------------------- where one may stand

/** Why a piece cannot stand somewhere. */
export type Unfit =
  | { readonly code: 'off-site' }
  | { readonly code: 'parcel-closed'; readonly cell: number }
  | { readonly code: 'ground'; readonly cell: number }
  | { readonly code: 'occupied'; readonly cell: number }
  /** People or keepers walk here, or look over it. */
  | { readonly code: 'way'; readonly cell: number }
  /** It stands only over a walk, over the works, or inside a pen. */
  | { readonly code: 'wants'; readonly what: 'walk' | 'works' | 'pen' }

type Ground = Pick<FbPark, 'kind' | 'owner' | 'terrain' | 'pens' | 'buildings' | 'herd' | 'grounds' | 'lines' | 'farLines' | 'coasters' | 'round' | 'bridged' | 'late' | 'bought'>

/** The pen a piece of furniture stands in, one that stands empty too (R331), or undefined. */
export const penAround = (park: Pick<FbPark, 'kind' | 'owner' | 'pens' | 'grounds'>, spot: number): FbPen | undefined => {
  const cell = cellOfSpot(spot), id = cell >= 0 && park.kind[cell] === KIND.pen ? park.owner[cell] : -1
  return id === -1 ? undefined : park.pens.find((p) => p.id === id) ?? park.grounds.find((g) => g.id === id)?.empty?.pen
}

/** Why the ground does not take this piece, whatever else is laid there; null when it does. */
export function unfit(park: Ground, p: Placed): Unfit | null {
  const spots = spotsOf(p)
  if (!spots) return { code: 'off-site' }
  const { place } = SCENERY[p.kind]
  if (place === 'pen') {
    const pen = penAround(park, p.spot)
    if (!pen || spots.some((s) => park.owner[cellOfSpot(s)] !== pen.id || park.kind[cellOfSpot(s)] !== KIND.pen)) return { code: 'wants', what: 'pen' }
    // Inside each gate the ground is kept: people look in over it, and the keepers come in with the feed.
    const { front, back } = penEnds(pen), side = sideOf(pen)
    const inX = (s: number): number => sxOf(s) - xOf(pen.corner) * 4, inY = (s: number): number => syOf(s) - yOf(pen.corner) * 4
    for (const [end, out] of [[front, pen.turn], [back, across(pen.turn)]] as const) {
      if (end < 0) continue
      const gx = (xOf(end) - xOf(pen.corner)) * 4 + 1, gy = (yOf(end) - yOf(pen.corner)) * 4 + 1, last = side * 4 - 1
      const at = (s: number): boolean => out === 'north' || out === 'south'
        ? inY(s) === (out === 'north' ? 0 : last) && (inX(s) === gx || inX(s) === gx + 1)
        : inX(s) === (out === 'west' ? 0 : last) && (inY(s) === gy || inY(s) === gy + 1)
      const hit = spots.find(at)
      if (hit !== undefined) return { code: 'way', cell: cellOfSpot(hit) }
    }
    // Nor in the glass of a ride that goes through (R351).
    if (park.lines?.length || park.coasters?.length) { const at = middleOf(p); if (inGlassWay(park as FbPark, at.x, at.z, (Math.min(...spanOf(p.kind, p.turn)) * SPOT.metres) / 2)) return { code: 'way', cell: cellOfSpot(p.spot) } }
    return null
  }
  for (const s of spots) {
    const cell = cellOfSpot(s), k = park.kind[cell]!, t = park.terrain[cell]
    if (!inParcel(park, cell)) return { code: 'parcel-closed', cell }
    if (place === 'works') {
      const b = k === KIND.building ? park.buildings.find((x) => x.id === park.owner[cell]) : undefined
      // The lab is not roofed over, nor what is taller than a yard.
      if (k !== KIND.lane && b?.kind !== 'yard') return { code: 'wants', what: 'works' }
      continue
    }
    if (place === 'walk') {
      if (!(waysAt(park, cell).walk[cell]! & spotBit(s)) || (walkRuns(park, cell) === 'north') !== !lengthwise(p.turn) || walkRuns(park, cell) === null) return { code: 'wants', what: 'walk' }
      continue
    }
    if (t === 'water' || t === 'ridge') return { code: 'ground', cell }
    // A gondola's tower has the middle of its square; what is laid round its foot stays there.
    if (k === KIND.building && !(spotBit(s) & MIDDLE) && linesHere(park).some((l) => l.posts.some((q) => q.what === 'mast' && q.cell === cell))) continue
    if (k === KIND.pen || k === KIND.building || k === KIND.plot) return { code: 'occupied', cell }
    if (waysAt(park, cell).taken[cell]! & spotBit(s)) return { code: 'way', cell }
  }
  return null
}

const roofs = (kind: SceneryKind): boolean => SCENERY[kind].place === 'works'
/** What is laid on each spot, by id; the roofs over the works apart, for a hedge may stand under one's edge. */
export function laidOn(decor: readonly FbPiece[] | undefined, over = false): ReadonlyMap<number, FbPiece> {
  if (!decor?.length) return EMPTY
  let kept = laidKept.get(decor)
  if (!kept) laidKept.set(decor, (kept = {}))
  const which = over ? 'over' : 'under'
  let out = kept[which]
  if (!out) {
    out = new Map()
    for (const p of decor) if (roofs(p.kind) === over) for (const s of spotsOf(p) ?? []) out.set(s, p)
    kept[which] = out
  }
  return out
}
const EMPTY: ReadonlyMap<number, FbPiece> = new Map()
const laidKept = new WeakMap<readonly FbPiece[], { over?: Map<number, FbPiece>; under?: Map<number, FbPiece> }>()

/** Why this piece cannot stand here now: the ground, or another piece already on it (`but` ids aside). */
export function refusedAt(park: Ground & Pick<FbPark, 'decor'>, p: Placed, but: ReadonlySet<number> = NOBODY): Unfit | null {
  const why = unfit(park, p)
  if (why) return why
  const laid = laidOn(park.decor, roofs(p.kind))
  const hit = spotsOf(p)!.find((s) => laid.has(s) && !but.has(laid.get(s)!.id))
  return hit === undefined ? null : { code: 'occupied', cell: cellOfSpot(hit) }
}
const NOBODY: ReadonlySet<number> = new Set()

/** It came over from the zoo, in its animal's crate or out of the garden there. */
export const costNothing = (p: Pick<FbPiece, 'came' | 'from'>): boolean => p.came === true || p.from !== undefined
/** What taking a piece up brings back, $M. */
export const worthM = (park: Pick<FbPark, 'day' | 'about'>, p: FbPiece): number => (costNothing(p) || forLooks(park, p.kind) ? 0 : SCENERY[p.kind].priceM * (p.day === park.day ? 1 : SCENERY_SELLS))

/** What is never lost: a statue, whatever has his own words on it, and what was given to him. */
export const isKept = (p: Pick<FbPiece, 'kind' | 'plate'>): boolean => p.kind === 'statue' || GIVEN.has(p.kind) || p.plate !== undefined
/** What there is only one of: his own words are on it, a moment is cut in it, or it was given to him. Taken up, it waits in a crate, where any other is sold (day-3, D75: "He only wanted a ride"). */
export const isDear = (p: Pick<FbPiece, 'kind' | 'plate' | 'of'>): boolean => GIVEN.has(p.kind) || p.plate !== undefined || p.of?.moment !== undefined

/** Taken up, it waits in a crate on its own ground or by its animal there, and is stood up out of that for nothing: it is moved on that ground, and not into another zone of the island. */
export const isBound = (p: Pick<FbPiece, 'kind' | 'plate' | 'came' | 'from'>): boolean => GIVEN.has(p.kind) || (isKept(p) && costNothing(p))

/** The scenery that still has its ground, and what the pieces something was built over bring back; a kept one goes into a crate and brings back nothing. */
export const settled = (park: Settling): Settled => settledBy(park, (p) => unfit(park, p) === null)
export interface Settled { readonly decor: readonly FbPiece[] | undefined; readonly crated: readonly FbPiece[] | undefined; readonly backM: number }
type Settling = Ground & Pick<FbPark, 'decor' | 'crated' | 'day'>
/**
 * The same for a park made of another in which every piece had its ground: only those are looked at again that are new, or that stand on or beside a square on which
 * something else stands now. A garden of hundreds was gone through for every place a pen was tried in (D217).
 */
export function settledSince(park: Settling, was: Ground & Pick<FbPark, 'decor'>): Settled {
  const near = new Uint8Array(W * H), there = park.decor === was.decor ? null : new Set(was.decor)
  const mark = (c: number): void => { if (c >= 0) { near[c] = 1; for (const side of TURNS) { const n = beside(c, side); if (n >= 0) near[n] = 1 } } }
  const { kind, owner } = park, { kind: hadKind, owner: hadOwner } = was
  for (let c = 0; c < W * H; c++) if (kind[c] !== hadKind[c] || owner[c] !== hadOwner[c]) mark(c)
  // A platform and a gate keep the ground round them, on ways that lay there before too; and so does a door.
  for (const [a, b] of [[park, was], [was, park]] as const) {
    for (const p of a.pens) if (!b.pens.includes(p)) { const { front, back } = penEnds(p); mark(front); mark(back) }
    for (const x of a.buildings) if (!b.buildings.includes(x)) mark(doorOf(x))
  }
  // What stands in a pen may be in the way of a ride's glass.
  const rides = !!park.lines?.length || !!park.coasters?.length
  return settledBy(park, (p) => (!(there && !there.has(p)) && !(rides && SCENERY[p.kind].place === 'pen') && !cellsUnder(p).some((c) => near[c])) || unfit(park, p) === null)
}
// ---------------------------------------------------------------- scenery with some of it gone

/**
 * The scenery that another was before something was built over some of it, and what went. Each place a pen is tried in a garden leaves another garden, and what was
 * worked out of the whole one holds for all of it but where something went (D217): hides.ts and scenery.ts look there first.
 */
export interface Trimmed { readonly of: readonly FbPiece[]; readonly gone: ReadonlySet<FbPiece> }
const trims = new WeakMap<readonly FbPiece[], Trimmed>()
const NONE_GONE: ReadonlySet<FbPiece> = new Set()
export const trimmedFrom = (decor: readonly FbPiece[]): Trimmed => trims.get(decor) ?? { of: decor, gone: NONE_GONE }
/** Whether no two of a garden lie on one spot, as no act lays them: what is under the one that goes would not be known here. */
const laidApart = new WeakMap<readonly FbPiece[], boolean>()
function trim(stay: readonly FbPiece[], decor: readonly FbPiece[], gone: readonly FbPiece[]): void {
  const was = trimmedFrom(decor)
  let apart = laidApart.get(was.of)
  if (apart === undefined) laidApart.set(was.of, (apart = laidOn(was.of).size + laidOn(was.of, true).size === was.of.reduce((n, p) => n + (spotsOf(p)?.length ?? 0), 0)))
  if (apart) trims.set(stay, { of: was.of, gone: new Set([...was.gone, ...gone]) })
}
/** The piece on a spot, or none; the roofs over the works apart. */
export function pieceAt(decor: readonly FbPiece[] | undefined, over = false): (spot: number) => FbPiece | undefined {
  if (!decor?.length) return () => undefined
  const { of, gone } = trimmedFrom(decor), laid = laidOn(of, over)
  return (spot) => { const p = laid.get(spot); return p && !gone.has(p) ? p : undefined }
}
const furnishings = new WeakMap<readonly FbPiece[], readonly FbPiece[]>()
/** What of the scenery stands in pens, in the order it was laid. */
export function furnitureIn(decor: readonly FbPiece[] | undefined): readonly FbPiece[] {
  if (!decor?.length) return []
  let out = furnishings.get(decor)
  if (!out) {
    const { of, gone } = trimmedFrom(decor)
    furnishings.set(decor, (out = gone.size ? furnitureIn(of).filter((p) => !gone.has(p)) : decor.filter((p) => SCENERY[p.kind].place === 'pen')))
  }
  return out
}

const under = new WeakMap<FbPiece, readonly number[]>()
/** The squares a piece stands on. */
function cellsUnder(p: FbPiece): readonly number[] {
  let out = under.get(p)
  if (!out) under.set(p, (out = [...new Set((spotsOf(p) ?? []).map(cellOfSpot))]))
  return out
}
function settledBy(park: Settling, stands: (p: FbPiece) => boolean): Settled {
  const { crated } = park
  if (!park.decor?.length) return { decor: park.decor, crated, backM: 0 }
  const stay: FbPiece[] = [], gone: FbPiece[] = []
  for (const p of park.decor) (stands(p) ? stay : gone).push(p)
  if (!gone.length) return { decor: park.decor, crated, backM: 0 }
  const kept = gone.filter(isKept)
  trim(stay, park.decor, gone)
  return { decor: stay, crated: kept.length ? [...(crated ?? []), ...kept] : crated, backM: gone.reduce((m, p) => m + (isKept(p) ? 0 : worthM(park, p)), 0) }
}

/** The scenery as it was before something was laid over it, set out again: what had gone into a crate for that is out of it. */
export function setOut(draft: Draft, decor: readonly FbPiece[]): void {
  draft.decor = decor
  const still = draft.crated?.filter((p) => !decor.some((q) => q.id === p.id))
  if (draft.crated) draft.crated = still?.length ? still : undefined
}

/** A pen's furniture carried along when the pen is moved from `was` to `now`, turned with it. */
export function carried(decor: readonly FbPiece[] | undefined, was: FbPen, now: Pick<FbPen, 'corner' | 'turn'>): readonly FbPiece[] | undefined {
  if (!decor?.length) return decor
  const span = sideOf(was) * SPOT.aCell, x0 = xOf(was.corner) * SPOT.aCell, y0 = yOf(was.corner) * SPOT.aCell
  const quarters = (TURNS.indexOf(now.turn) - TURNS.indexOf(was.turn) + 4) % 4
  return decor.map((p) => {
    if (SCENERY[p.kind].place !== 'pen') return p
    let x = sxOf(p.spot) - x0, y = syOf(p.spot) - y0, turn = p.turn
    if (x < 0 || y < 0 || x >= span || y >= span) return p
    for (let q = 0; q < quarters; q++) {
      const [, d] = spanOf(p.kind, turn)
      ;[x, y] = [span - y - d, x]
      turn = TURNS[(TURNS.indexOf(turn) + 1) % 4]!
    }
    return { ...p, spot: spotAt(xOf(now.corner) * SPOT.aCell + x, yOf(now.corner) * SPOT.aCell + y), turn }
  })
}

// ---------------------------------------------------------------- hedges and walls that join

export const JOIN = { north: 1, east: 2, south: 4, west: 8 } as const
/** Which sides a piece goes on at: those where another of its kind stands. A hedge or a wall alone, or at an end, goes straight through. */
export function joinsOf(p: Placed, at: (spot: number) => SceneryKind | undefined): number {
  const [w, d] = SCENERY[p.kind].spots
  let mask = 0
  for (const side of TURNS) {
    const x = sxOf(p.spot) + (side === 'west' ? -1 : side === 'east' ? w : 0), y = syOf(p.spot) + (side === 'north' ? -1 : side === 'south' ? d : 0)
    const n = spotAt(x, y)
    if (n >= 0 && at(n) === p.kind) mask |= JOIN[side]
  }
  if (SCENERY[p.kind].place === 'works' || !SCENERY[p.kind].body) return mask
  if (mask === 0) return lengthwise(p.turn) ? JOIN.north | JOIN.south : JOIN.east | JOIN.west
  if (mask === JOIN.north || mask === JOIN.south) return JOIN.north | JOIN.south
  if (mask === JOIN.east || mask === JOIN.west) return JOIN.east | JOIN.west
  return mask
}

/** A solid part of a piece, in metres. */
export interface PieceBox {
  readonly x0: number
  readonly z0: number
  readonly x1: number
  readonly z1: number
  readonly from: number
  readonly to: number
}
/** What of a piece is solid: a hedge or a wall by the sides it joins on, everything else its one box as it is turned. */
export function boxesOf(p: Placed, joins: number): PieceBox[] {
  const { body, run, place } = SCENERY[p.kind]
  if (!body) return []
  const { x, z } = middleOf(p), { from, to } = body
  if (!run || place === 'works') {
    const [w, d] = lengthwise(p.turn) ? [body.d, body.w] : [body.w, body.d]
    return [{ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, from, to }]
  }
  const h = body.d / 2, far = SPOT.metres / 2, out: PieceBox[] = []
  const ew = joins & (JOIN.east | JOIN.west), ns = joins & (JOIN.north | JOIN.south)
  if (ew) out.push({ x0: x - (joins & JOIN.west ? far : h), x1: x + (joins & JOIN.east ? far : h), z0: z - h, z1: z + h, from, to })
  if (ns) out.push({ x0: x - h, x1: x + h, z0: z - (joins & JOIN.north ? far : h), z1: z + (joins & JOIN.south ? far : h), from, to })
  return out
}

/** The kind of piece on each spot of a layer, for the joins. */
export const kindOn = (decor: readonly FbPiece[] | undefined, over = false): ((spot: number) => SceneryKind | undefined) => {
  const at = pieceAt(decor, over)
  return (spot) => at(spot)?.kind
}

/** A statue on its way in a crate, as one number: its look, and over that which of what its animal has had it shows, counted from 1 (`FbPen.had`). */
export const castOf = (pen: Pick<FbPen, 'had'>, p: Pick<FbPiece, 'look' | 'of' | 'plate'>): Cast => {
  const m = p.of?.moment, cast = p.look + SCENERY.statue.looks * (1 + (m ? (pen.had ?? []).findIndex((h) => h.what === m.what && h.when === m.when && h.ride === m.ride) : -1))
  return p.plate ? { cast, plate: p.plate } : cast
}
/** And read back; its moment without the square, which is of another ground. */
export function castIs(pen: Pick<FbPen, 'had'>, of: Cast): { readonly look: number; readonly moment?: Moment; readonly plate?: string } {
  const cast = typeof of === 'number' ? of : of.cast, plate = typeof of === 'number' ? {} : { plate: of.plate }
  const had = pen.had?.[Math.floor(cast / SCENERY.statue.looks) - 1], look = cast % SCENERY.statue.looks
  if (!had) return { look, ...plate }
  const { on: _on, at: _at, came: _came, ...moment } = had
  return { look, moment, ...plate }
}

export type StatueOf = NonNullable<FbPiece['of']>
/** The scenery once the animal of pen `id` is gone: its statues stay as it was, whoever has the pen after it, those in crates too. */
export function remembered(park: Pick<FbPark, 'pens' | 'decor' | 'crated'>, id: number): Pick<FbPark, 'decor' | 'crated'> {
  const all = (of: readonly FbPiece[]): readonly FbPiece[] => (of.some((p) => p.of?.pen === id) ? of.map((p) => (p.of?.pen === id ? { ...p, of: { ...statueOf(park, p)!, pen: -1 } } : p)) : of)
  return { ...(park.decor ? { decor: all(park.decor) } : {}), ...(park.crated ? { crated: all(park.crated) } : {}) }
}
/** The animal a statue shows: as it is now while it lives here, else as it was when it was cast. */
export function statueOf(park: Pick<FbPark, 'pens'>, p: FbPiece): StatueOf | null {
  if (!p.of) return null
  const pen = park.pens.find((x) => x.id === p.of!.pen)
  return pen ? { pen: pen.id, species: pen.species, name: pen.name, ...(pen.coat ? { coat: pen.coat } : {}), ...(pen.genes ? { genes: pen.genes } : {}), ...(p.of.moment ? { moment: p.of.moment } : {}) } : p.of
}
