/**
 * 04 3.2: the guest path and the keeper lane lay themselves. Each is the cheapest route, in money,
 * from the set it joins to the cell that needs it: "a path is never wrong, only long". The price is
 * known before the click because the hand runs the same function on a copy.
 */
import { DIG, FB_SPECIES, LAY } from '../data/frontBack.ts'
import { WIDEST, joinMask, laneMask, meetsOf } from './bridge.ts'
import { cellOfSpot, laidOn } from './pieces.ts'
import { H, KIND, N, TURNS, W, cellOf, doorOf, doorSquare, inParcel, isLane, isPath, isSolid, keepersAt, linesHere, maxXOf, onSquares, penEnds, ringOf, sideOf, sideSquares, xOf, yOf, type Draft, type FbBuilding, type FbPark, type FbPen, type FbPiece, type ParcelOf } from './park.ts'

/** What lays itself: the guests' path, the keepers' lane over a back area, and their tunnel, which goes under whatever stands. */
export type Mode = 'path' | 'lane' | 'tunnel'

export interface Field {
  /** $M to lay a route from the set to each cell (0 on the set, Infinity where none can go). */
  readonly dist: Float64Array
  /** The cell each cell's cheapest route comes from, -1 on the set: the one beside it, or, straight over a way of the other kind, the one before that (`between`). */
  readonly prev: Int32Array
}

// A square is come to from beside it on four sides, and from as many straight over what lies there.
const heapD = new Float64Array(N * 8)
const heapI = new Int32Array(N * 8)

/** Whether a tunnel can be dug through a square: not through water or rock. What stands there does not matter. */
const digs = ({ terrain, about }: Dug, c: number): boolean => c >= 0 && (about?.undug ? !about.undug.has(c) : terrain[c] !== 'water' && terrain[c] !== 'ridge')
type Dug = Pick<FbPark, 'terrain' | 'buildings' | 'laneParent' | 'below' | 'about'>
/** Whether a tunnel can lie under a square: not through water, rock or the gorge. */
export const isDug = (park: Dug, c: number): boolean => digs(park, c)
/** Whether a tunnel lies under a square. */
export const isBelow = (park: Pick<FbPark, 'below'>, c: number): boolean => c >= 0 && park.below !== undefined && park.below[c] !== -2
/** The houses whose keepers go down with their cart: the yards, of which the laboratory is the first. */
export const hasMouth = (b: Pick<FbBuilding, 'kind'>): boolean => b.kind === 'lab' || b.kind === 'yard'
/** Where they go down: the squares before those doors. */
export const mouthsOf = (park: Pick<FbPark, 'buildings'>): number[] => park.buildings.flatMap((b) => { const door = hasMouth(b) ? doorOf(b) : -1; return door >= 0 ? [door] : [] })

/** The squares of tunnel from which one comes out at a yard's door, and those doors, a 1 each. (A yard that was moved leaves tunnels that lead nowhere until they are joined again.) */
export const ledBelow = (park: Dug): Uint8Array => led(park.below, mouthsOf(park).filter((m) => digs(park, m)))
/** The squares of a network from which one comes to one of these roots. */
function led(parent: Int16Array | undefined, roots: Iterable<number>): Uint8Array {
  const out = new Uint8Array(N)
  for (const r of roots) out[r] = 1
  if (!parent) return out
  const over = new Uint8Array(N), way: number[] = []
  for (let from = 0; from < N; from++) {
    way.length = 0
    let c = from
    while (c >= 0 && !out[c] && !over[c] && parent[c] !== -2) { over[c] = 1; way.push(c); c = parent[c]! }
    if (c >= 0 && out[c]) for (const w of way) out[w] = 1
  }
  return out
}

/** The squares a new way of `mode` may start from where that is not every square of its own kind; null where it is. */
function startsOf(park: Laying, mode: Mode): Uint8Array | null {
  if (mode === 'tunnel') return ledBelow(park)
  if (mode === 'path') return null
  // The square before a station's door is a bit of back area that leads nowhere, where the station is joined from below; and what hung on a yard that was moved may lead nowhere.
  if (!park.buildings.some((b) => b.tunnel)) return null
  const alone = new Set(park.buildings.flatMap((b) => (b.tunnel && !hasMouth(b) ? [doorOf(b)] : [])))
  return led(park.laneParent, Array.from({ length: N }, (_, c) => c).filter((c) => park.laneParent[c] === -1 && !alone.has(c)))
}

/** What entering each cell costs a route of `mode`, Infinity where it cannot go. */
export function enterCosts(park: Pick<FbPark, 'kind'> & Dug & ParcelOf, mode: Mode): Float64Array {
  if (mode === 'tunnel') {
    const maxX = maxXOf(park)
    return Float64Array.from({ length: N }, (_, c) => (xOf(c) > maxX || !onSquares(park, c) || !digs(park, c) ? Infinity : isBelow(park, c) ? 0 : DIG.squareM))
  }
  const enterM = new Float64Array(N), { kind, terrain } = park, maxX = maxXOf(park), prices = LAY[mode], own = mode === 'path' ? KIND.path : KIND.lane
  for (let c = 0, x = 0; c < N; c++, x = x === W - 1 ? 0 : x + 1) {
    const k = kind[c]!, t = terrain[c]
    enterM[c] = x > maxX || t === 'ridge' || isSolid(k) ? Infinity
      : k === own || k === KIND.under ? 0
      : k !== KIND.free ? LAY.underpass
      : t === 'water' ? prices.water : t === 'forest' ? prices.forest : prices.open
  }
  return enterM
}

/**
 * What a way goes round rather than through a square where the player laid scenery: as if it cost so much more, though it
 * does not; five or six squares of either. (The lab's own lanes went through the middle of a flower bed laid the day before, by
 * nobody's click; the walk to a new pen cut a hedge in two, 2026-12-24.)
 */
const GOES_ROUND_M = { path: 1, lane: 0.6, tunnel: 0 } as const
const gardens = new WeakMap<readonly FbPiece[], Uint8Array>()
/** The squares he has something of his on, a 1 each; null: none. */
export function gardened(decor: FbPark['decor']): Uint8Array | null {
  if (!decor?.length) return null
  let out = gardens.get(decor)
  if (!out) {
    out = new Uint8Array(N)
    for (const spot of laidOn(decor).keys()) out[cellOfSpot(spot)] = 1
    gardens.set(decor, out)
  }
  return out
}

/**
 * A walk goes over a staff path straight, on a bridge, and a staff path so under a walk (bridge.ts), as the path does that he pulls himself (pulledWay.ts). Where it would lie along the other, or turn on it, or cross where no bridge has room, it
 * counts as so much dearer a square, though it is not: it goes round, and where there is no way round it is laid all the same. (2026-12-31: of 79 squares of both on ten islands 51 were flat walk along the staff path, a gate "STAFF ONLY" at its end.)
 */
const FLAT_M = 1
type Laying = FbPark
/** Squares a route goes round as if each cost `m` more (laneOff.ts). */
export interface Shy { readonly cells: Uint8Array; readonly m: number }
/** Cheapest routes from every cell of the set `mode` to every cell (Dijkstra, four neighbours). `byPrice`: the least each costs whatever it goes through and along, which no way that is laid comes under. */
export function fieldOf(park: Laying, mode: Mode, byPrice = false): Field {
  const field = { dist: new Float64Array(N), prev: new Int32Array(N) }
  search(park, mode, null, -1, field, new Float64Array(N), undefined, byPrice)
  return field
}
const scratch = { dist: new Float64Array(N), prev: new Int32Array(N) }, scratchRank = new Float64Array(N)
/** The cheapest route to one cell: the one `fieldOf` has there, looked for no further than that. `costs`: `enterCosts` of the same ground, for who asks more than once. */
export function wayTo(park: Laying, mode: Mode, target: number, shy: Shy | null = null, costs?: Float64Array): Way | null {
  if (target < 0) return null
  search(park, mode, shy, target, scratch, scratchRank, costs)
  return routeTo(scratch, target)
}
/** Fills a field; with `only`, as far as that one cell. */
function search(park: Laying, mode: Mode, shy: Shy | null, only: number, { dist, prev }: Field, ranks: Float64Array, costs = enterCosts(park, mode), byPrice = false): void {
  dist.fill(Infinity)
  prev.fill(-1)
  // What a route is chosen by: its price, and what it would tear up. The same as `dist` where nothing is laid.
  const garden = mode === 'tunnel' || byPrice ? null : gardened(park.decor), other = mode === 'tunnel' || byPrice ? -1 : mode === 'path' ? KIND.lane : KIND.path, meets = other >= 0 && park.kind.includes(other) ? meetsOf(park, mode as 'path' | 'lane') : null
  const rank = garden || shy || meets ? ranks.fill(Infinity) : dist
  const roundM = GOES_ROUND_M[mode], shyCells = shy?.cells, shyM = shy?.m ?? 0
  // The nearest first, in a heap. Of two as near the heap says which comes first, and so by which of two ways as cheap a route goes: it is written out here, for the
  // assistant looks for hundreds of ways for one word (D217), and is not to be put in another order.
  let n = 0
  const own = mode === 'path' ? KIND.path : KIND.lane, { kind } = park, starts = startsOf(park, mode)
  for (let i = 0; i < N; i++) if (starts ? starts[i] === 1 : kind[i] === own || kind[i] === KIND.under) { rank[i] = dist[i] = 0; heapD[n] = 0; heapI[n++] = i }
  while (n > 0) {
    const d = heapD[0]!, i = heapI[0]!
    n--
    // The last one goes to the top, and down past what is nearer.
    const lastD = heapD[n]!, lastI = heapI[n]!
    let k = 0
    for (let c = 1; c < n; c = 2 * k + 1) {
      if (c + 1 < n && heapD[c + 1]! < heapD[c]!) c++
      const nearer = heapD[c]!
      if (lastD <= nearer) break
      heapD[k] = nearer; heapI[k] = heapI[c]!
      k = c
    }
    heapD[k] = lastD; heapI[k] = lastI
    if (d > rank[i]!) continue
    // Nothing further off changes the way to a cell that has been come to.
    if (i === only) break
    const far = dist[i]!, on = kind[i] === other
    for (let side = 0; side < 4; side++) {
      let j = BESIDE[4 * i + side]!, from = d, m = far
      // On over what lies across its way, one square after the other, to the first beyond it.
      for (let over = 0; j >= 0; over++) {
        const cost = costs[j]!
        let nd = from + cost
        if (garden !== null && garden[j] !== 0) nd += roundM
        if (shyCells !== undefined && shyCells[j] !== 0) nd += shyM
        const across = meets !== null && kind[j] === other
        // What lies across is come to from beside it alone, as the end of a way: of the squares farther on over it that is asked again from beside each.
        if (over === 0 || !across) reach(j, over === 0 && on ? nd + FLAT_M : nd, m + cost, i)
        if (!across || on || over === WIDEST || !meets.bridges(j, side)) break
        from = nd; m += cost
        j = BESIDE[4 * j + side]!
      }
    }
  }
  function reach(j: number, nd: number, m: number, from: number): void {
    if (!(nd < rank[j]! - 1e-9)) return
    rank[j] = nd; dist[j] = m; prev[j] = from
    let q = n++
    while (q > 0) {
      const up = (q - 1) >> 1, upD = heapD[up]!
      if (upD <= nd) break
      heapD[q] = upD; heapI[q] = heapI[up]!
      q = up
    }
    heapD[q] = nd; heapI[q] = j
  }
}
/** The cells beside each: to the east, the west, the south and the north, -1 where the site ends. */
export const BESIDE = Int16Array.from({ length: 4 * N }, (_, s) => {
  const x = xOf(s >> 2), y = yOf(s >> 2), side = s & 3
  return side === 0 ? (x + 1 < W ? (s >> 2) + 1 : -1) : side === 1 ? (x > 0 ? (s >> 2) - 1 : -1) : side === 2 ? (y + 1 < H ? (s >> 2) + W : -1) : y > 0 ? (s >> 2) - W : -1
})

/** Squares from the nearest yard's door to each square as a tunnel dug straight there would go, through all it may go through; -1 where none can. */
export function stepsDug(park: Dug & ParcelOf): Int16Array {
  const costs = enterCosts({ ...park, kind: NO_KIND }, 'tunnel')
  return stepsOver(mouthsOf(park).filter((m) => digs(park, m)), (c) => costs[c]! < Infinity)
}
const NO_KIND = new Uint8Array(N)
/**
 * The tunnel to a square: the cheapest, on from those there are; and where keepers would have further to go by that than `most` squares, though they need not, the shortest from a yard's door. Below
 * nothing is in the way, so whoever is near enough to a yard is fed. Null where none can come there.
 */
export function tunnelTo(park: Laying, target: number, most = Infinity): Way | null {
  const way = wayTo(park, 'tunnel', target)
  if (!way || most === Infinity) return way
  const had = stepsBelow(park, mouthsOf(park)), root = Math.max(0, had[way.root]!)
  if (root + way.cells.length <= most) return way
  const straight = stepsDug(park)
  if (straight[target]! < 0 || straight[target]! > most) return way
  const costs = enterCosts(park, 'tunnel'), cells: number[] = []
  let c = target, priceM = 0
  // Of two squares as near to a door the one that is dug already.
  while (straight[c]! > 0) {
    cells.push(c)
    priceM += costs[c]!
    let next = -1
    for (let s = 4 * c; s < 4 * c + 4; s++) { const n = BESIDE[s]!; if (n >= 0 && straight[n] === straight[c]! - 1 && (next < 0 || costs[n]! < costs[next]!)) next = n }
    c = next
  }
  return { cells, root: c, priceM }
}

/**
 * The squares round a pen that guests can come to along its fence from its front, in the order one walks them: not water or rock, not off his land, and nothing solid on them. A riding trail is walked over, and a staff path that comes
 * across. Where one runs along the fence the walk leaves that, and those squares are not among these: it comes back to the fence behind them; but where too little of the fence would be left for guests to go round, it lies along on top of the
 * staff path all the same. A walk on all of them goes all the way round.
 */
export function roundWay(park: Pick<FbPark, 'kind' | 'terrain' | 'about' | 'pens'> & ParcelOf, pen: FbPen): readonly number[] {
  const n = sideOf(pen) + 1, x = xOf(pen.corner) - 1, y = yOf(pen.corner) - 1, side = Array.from({ length: n }, (_, i) => i)
  const all = [...side.map((i) => cellOf(x + i, y)), ...side.map((i) => cellOf(x + n, y + i)), ...side.map((i) => cellOf(x + n - i, y + n)), ...side.map((i) => cellOf(x, y + n - i))]
  // What is lent as rock is a gate that nothing may shut.
  const can = (c: number): boolean => c >= 0 && inParcel(park, c) && !isSolid(park.kind[c]!) && park.terrain[c] !== 'ridge' && (park.about?.undug ? !park.about.undug.has(c) : park.terrain[c] !== 'water')
  const from = all.indexOf(penEnds(pen).front)
  if (from < 0 || !can(all[from]!)) return []
  const at = (i: number): number => all[(((from + i) % all.length) + all.length) % all.length]!
  const across = (i: number): boolean => (laneMask(park, at(i)) & ~joinMask(at(i), (c) => c === at(i - 1) || c === at(i + 1))) !== 0
  /** The staff paths along the fence, as they are left out. */
  const left: (readonly number[])[] = []
  /** The squares one way round until something stands there; over the top of the staff path on the squares of `on` alone. */
  const goes = (by: 1 | -1, on: readonly number[]): { readonly cells: readonly number[]; readonly whole: boolean } => {
    const cells: number[] = []
    let k = 1
    while (k < all.length && can(at(by * k))) {
      // A staff path as wide as it lies there: gone over where it comes across, and round where it runs along.
      let wide = 0
      while (k + wide < all.length && park.kind[at(by * (k + wide))] === KIND.lane && can(at(by * (k + wide)))) wide++
      const run = Array.from({ length: Math.max(1, wide) }, (_, i) => by * (k + i)), squares = run.map(at)
      if (wide < 2 || (wide <= WIDEST && run.every(across)) || on.includes(squares[0]!)) cells.push(...squares)
      else left.push(squares)
      k += run.length
    }
    return { cells, whole: k >= all.length }
  }
  const ring = (over: readonly number[]): readonly number[] => { const on = goes(1, over); return on.whole ? [all[from]!, ...on.cells] : [...[...goes(-1, over).cells].reverse(), all[from]!, ...on.cells] }
  const beside = ring([])
  if (isRound(pen, beside) || !left.length) return beside
  // Along the shortest of them that is enough; else along all.
  const paths = [...left].sort((p, q) => p.length - q.length)
  for (const over of [...paths, paths.flat()]) { const way = ring(over); if (isRound(pen, way)) return way }
  return beside
}
/** On how many of its sides guests stand along at least half of the fence. */
const sidesOn = (pen: FbPen, way: readonly number[]): number => { const on = new Set(way); return TURNS.filter((t) => { const cells = sideSquares(pen, t); return 2 * cells.filter((c) => on.has(c)).length >= cells.length }).length }
/** Whether that is enough of the fence to go all the way round: three of its sides. */
const isRound = (pen: FbPen, way: readonly number[]): boolean => sidesOn(pen, way) >= 3
/** How far a walk goes that counts as all the way round: 'all' where nothing is in its way, else on so many sides. A house stood against the fourth, and "Walk all round $10.1M" was ticked (a newcomer, 2026-12-31). */
export type RoundSides = 'all' | number
export function roundSides(park: Parameters<typeof roundWay>[0], pen: FbPen): RoundSides {
  const way = roundWay(park, pen)
  return way.length === 4 * (sideOf(pen) + 1) ? 'all' : sidesOn(pen, way)
}

/**
 * Whether guests can walk all the way round a pen: a walk on every square beside it that they could come to along its fence, on at least three of its sides. With a staff path at its back they never
 * can. (The coordinating session, 2026-12-29, for the owner's "letting people walk all the way round is (usually) worth the cost!") `walked`: the walks joined to the entrance.
 */
export function goesRound(park: Parameters<typeof roundWay>[0], pen: FbPen, walked: Int16Array): boolean {
  if (!pen.tunnel) return false
  const way = roundWay(park, pen)
  return way.every((c) => walked[c]! >= 0) && isRound(pen, way)
}

/** The squares a way goes straight over from one to the other, neither with them; none where the two lie side by side. */
const between = (from: number, to: number): readonly number[] => {
  const by = to - from, step = by % W === 0 ? Math.sign(by) * W : Math.sign(by), out: number[] = []
  for (let c = from + step; c !== to; c += step) out.push(c)
  return out
}
/** The new cells a route would lay, its target first; the cell of the set it comes from, and the price. */
export interface Way { readonly cells: number[]; readonly root: number; readonly priceM: number }
/** The route to `target`; null when none can reach it. */
export function routeTo({ dist, prev }: Field, target: number): Way | null {
  if (target < 0 || dist[target] === Infinity) return null
  const cells: number[] = []
  let c = target
  for (; prev[c]! >= 0; c = prev[c]!) cells.push(c, ...between(c, prev[c]!))
  return { cells, root: c, priceM: dist[target]! }
}

/** Lays a route on the draft: each new cell joins the set with the cell it came from as its parent. */
export function layRoute(draft: Draft, mode: Mode, { cells, root }: Pick<Way, 'cells' | 'root'>): void {
  if (mode === 'tunnel') {
    const below = (draft.below ??= new Int16Array(N).fill(-2))
    cells.forEach((c, i) => { below[c] = cells[i + 1] ?? root })
    if (root < 0) return
    // A mouth that hung on what is dug on from it now is an end of its own: the two had pointed at each other, and led nowhere (2026-12-30).
    let at = root
    for (let n = 0; at >= 0 && n < N && !cells.includes(at); n++) at = below[at]!
    if (below[root] === -2 || at >= 0) below[root] = -1
    return
  }
  const parent = mode === 'path' ? draft.pathParent : draft.laneParent
  cells.forEach((c, i) => {
    const k = draft.kind[c]!
    // One of its own kind stays what it is: the bit of staff path before a yard joined from below lies by itself, and guests had walked on it (2026-12-30).
    if (!(mode === 'path' ? isPath(k) : isLane(k))) draft.kind[c] = k === KIND.free ? (mode === 'path' ? KIND.path : KIND.lane) : KIND.under
    parent[c] = cells[i + 1] ?? root
  })
}

/**
 * After a move or a sale: drops every laid cell nothing still stands at the end of. What a cell
 * keeps is its chain of parents from a pen's front or back, a building's door, a walk laid for itself, or a root.
 * Of the tunnels a mouth stays no longer than something hangs on it.
 *
 * What is in use stays as well, whoever it was laid for: the squares somebody is fed over who by his own way alone would be too far from a yard, and the walk that closes the way round a pen. A click in one
 * corner of a zone had taken both from an animal in another, without a word (2026-12-30: "Walk all round" for a stegosaurus, and a tyrannosaur went hungry).
 */
export function prune(draft: Draft): void {
  const { keepPath, keepLane, keepBelow } = heldIn(draft), { below } = draft
  if (below) for (let c = 0; c < N; c++) if (!keepBelow[c]) below[c] = -2
  for (let c = 0; c < N; c++) {
    const k = draft.kind[c]!
    const p = isPath(k) && !keepPath[c], l = isLane(k) && !keepLane[c]
    if (!p && !l) continue
    if (p) draft.pathParent[c] = -2
    if (l) draft.laneParent[c] = -2
    const path = isPath(k) && !p, lane = isLane(k) && !l
    draft.kind[c] = path && lane ? KIND.under : path ? KIND.path : lane ? KIND.lane : KIND.free
  }
}
/** The squares of walk that nothing hangs on: the next `prune` takes them up. */
export function looseWalk(draft: Draft): readonly number[] {
  const { keepPath } = heldIn(draft)
  return Array.from(draft.kind.keys()).filter((c) => isPath(draft.kind[c]!) && !keepPath[c])
}
function heldIn(draft: Draft): { readonly keepPath: Uint8Array; readonly keepLane: Uint8Array; readonly keepBelow: Uint8Array } {
  const keepPath = new Uint8Array(N), keepLane = new Uint8Array(N), keepBelow = new Uint8Array(N), below = draft.below
  const dig = (from: number): void => { if (below) climb(keepBelow, below, from) }
  const climb = (keep: Uint8Array, parent: Int16Array, from: number): void => {
    for (let c = from; c >= 0 && !keep[c] && parent[c] !== -2; c = parent[c]!) keep[c] = 1
  }
  for (let c = 0; c < N; c++) {
    if (draft.pathParent[c] === -1) keepPath[c] = 1
    if (draft.laneParent[c] === -1) keepLane[c] = 1
  }
  for (const p of draft.pens) {
    const { front, back } = penEnds(p)
    if (front >= 0) climb(keepPath, draft.pathParent, front)
    if (p.tunnel) dig(doorSquare(p))
    else if (back >= 0) climb(keepLane, draft.laneParent, back)
  }
  for (const c of draft.walks ?? []) climb(keepPath, draft.pathParent, c)
  for (const c of draft.byHand?.walk ?? []) climb(keepPath, draft.pathParent, c)
  for (const c of draft.byHand?.tunnel ?? []) dig(c)
  for (const g of [...(draft.herd ? [draft.herd] : []), ...draft.grounds]) {
    if (g.front >= 0) climb(keepPath, draft.pathParent, g.front)
    if ('empty' in g && g.empty?.pen.tunnel) dig(doorSquare(g.empty.pen))
    else if (g.back >= 0) climb(keepLane, draft.laneParent, g.back)
  }
  // A gondola's station keeps the path at its door, and a coaster's.
  for (const l of linesHere(draft)) for (const p of l.posts) if (p.what === 'station') climb(keepPath, draft.pathParent, p.door)
  for (const c of draft.coasters ?? []) climb(keepPath, draft.pathParent, c.station.door)
  for (const b of draft.buildings) {
    const door = doorOf(b)
    if (door < 0) continue
    if (b.kind === 'visitorCenter') climb(keepPath, draft.pathParent, door)
    else { climb(keepLane, draft.laneParent, door); if (b.tunnel) dig(door) }
  }
  const doors = mouthsOf(draft)
  const feeds = (tunnel: boolean, keep: Uint8Array, parent: Int16Array, on: (c: number) => boolean): void => {
    const pens = draft.pens.filter((p) => (p.tunnel === true) === tunnel)
    if (!pens.length || !draft.kind.some((_, c) => on(c) && !keep[c])) return
    const now = stepsOver(doors, on), then = stepsOver(doors, (c) => on(c) && keep[c] === 1), near = (steps: Int16Array, p: FbPen): boolean => { const n = steps[keepersAt(p)] ?? -1; return n >= 0 && n <= FB_SPECIES[p.species].reach + (tunnel ? 1 : 0) }
    for (const p of pens) if (near(now, p) && !near(then, p)) for (let c = keepersAt(p); c >= 0; c = nextCell(now, c, 0)) climb(keep, parent, c)
  }
  feeds(false, keepLane, draft.laneParent, (c) => isLane(draft.kind[c]!))
  if (below) feeds(true, keepBelow, below, (c) => isBelow(draft, c))
  // Only those are asked about beside which something is about to go.
  const loses = draft.pens.filter((p) => p.tunnel && ringOf(p.corner, sideOf(p)).some((c) => isPath(draft.kind[c]!) && !keepPath[c])), center = loses.length ? draft.buildings.find((b) => b.kind === 'visitorCenter') : undefined
  if (center) {
    const walked = stepsFrom(draft, [doorOf(center)], isPath)
    for (const p of loses) if (goesRound(draft, p, walked)) for (const c of roundWay(draft, p)) climb(keepPath, draft.pathParent, c)
  }
  return { keepPath, keepLane, keepBelow }
}

/**
 * Takes squares out of a network and joins what hung on them to the rest of it, wherever it still lies beside that; the squares that lie beside nothing any more are gone with them. What did not hang on
 * them keeps its way, square for square. `parent`: as `pathParent` and `below` are. Gives back the squares that are gone.
 */
export function takeOut(parent: Int16Array, take: ReadonlySet<number>): readonly number[] {
  const hangs = new Uint8Array(N), known = new Uint8Array(N), loose: number[] = [], gone: number[] = []
  for (let c = 0; c < N; c++) if (parent[c] !== -2 && !known[c]) {
    const way: number[] = []
    let at = c
    while (at >= 0 && !known[at] && !take.has(at) && parent[at] !== -2) { way.push(at); known[at] = 1; at = parent[at]! }
    if (at >= 0 && (take.has(at) || hangs[at])) for (const w of way) hangs[w] = 1
  }
  for (const c of take) if (c >= 0 && parent[c] !== -2) { parent[c] = -2; gone.push(c) }
  for (let c = 0; c < N; c++) if (hangs[c]) loose.push(c)
  const open = loose.flatMap((c) => { for (let s = 4 * c; s < 4 * c + 4; s++) { const n = BESIDE[s]!; if (n >= 0 && parent[n] !== -2 && !hangs[n]) { parent[c] = n; return [c] } } return [] })
  for (const c of open) hangs[c] = 0
  for (let i = 0; i < open.length; i++) for (let s = 4 * open[i]!, end = s + 4; s < end; s++) { const n = BESIDE[s]!; if (n >= 0 && hangs[n]) { hangs[n] = 0; parent[n] = open[i]!; open.push(n) } }
  for (const c of loose) if (hangs[c]) { parent[c] = -2; gone.push(c) }
  return gone
}

const queue = new Int16Array(N)
/** Steps over the cells `walkable` allows from `sources` (breadth first, four neighbours); -1 unreached. */
export const stepsFrom = ({ kind }: Pick<FbPark, 'kind'>, sources: readonly number[], walkable: (k: number) => boolean): Int16Array => stepsOver(sources, (c) => walkable(kind[c]!))
/** The same through the tunnels. */
export const stepsBelow = (park: Pick<FbPark, 'below'>, sources: readonly number[]): Int16Array => stepsOver(sources, (c) => isBelow(park, c))
function stepsOver(sources: readonly number[], on: (c: number) => boolean): Int16Array {
  const steps = new Int16Array(N).fill(-1)
  let head = 0, tail = 0
  for (const s of sources) if (s >= 0 && steps[s]! < 0 && on(s)) { steps[s] = 0; queue[tail++] = s }
  while (head < tail) {
    const i = queue[head++]!, next = steps[i]! + 1
    for (let s = 4 * i, end = s + 4; s < end; s++) {
      const j = BESIDE[s]!
      if (j < 0 || steps[j]! >= 0 || !on(j)) continue
      steps[j] = next
      queue[tail++] = j
    }
  }
  return steps
}

/** The cell a walker on `at` goes to next along `field` (steps to where it goes), or -1 at its end or off it. `lean` picks between equal ways. */
export function nextCell(field: Int16Array, at: number, lean: number): number {
  const d = field[at]!
  if (d <= 0) return -1
  const x = xOf(at), y = yOf(at)
  for (let k = 0; k < 4; k++) {
    const s = (k + lean) & 3
    const nx = x + (s === 0 ? 1 : s === 2 ? -1 : 0), ny = y + (s === 1 ? 1 : s === 3 ? -1 : 0)
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue
    if (field[ny * W + nx] === d - 1) return ny * W + nx
  }
  return -1
}
