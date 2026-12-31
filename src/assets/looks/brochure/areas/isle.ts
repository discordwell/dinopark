// The island by day (R449): one shore round its squares, one ground over all of it (fields.ts isleFields, the same the zones are printed on), and on the squares nobody owns what the seed laid
// there: woods, pools, streams, rocks, the lake. So he sees what a square has before he buys it. And what a zone is known by from above: its fence, and an arch where a path of his crosses into
// the next. Everything in island metres. The town's houses are game/areas/ourTown.ts.
import type { AssetInstance } from '../../../../contract/assets.ts'
import { Group } from 'three'
import { NO_TREE } from '../../../../core/data/landmarks.ts'
import { GRID, SQUARES, SQUARE_CELLS, colOf, rowOf, squareAt, squareIs } from '../../../../core/data/squares.ts'
import type { IsleGround } from '../../../../core/squares/ground.ts'
import { lookStock } from '../press.ts'
import { Cut, cream, ink, instance, paper, random, tau, tile, type V } from '../ink.ts'
import { lettering } from '../lettering.ts'
import { flat } from '../terrain.ts'
import { fullQuadrants, joins, waterSquare } from '../water.ts'
import { palm, patch, type Terrain } from '../island/land.ts'
import { broadleaf } from '../foliage.ts'
import { ribbon, type Line } from './land.ts'

type P = { readonly x: number; readonly z: number }
export interface IslandPlan {
  readonly ground: IsleGround
  /** The squares that are his, whose ground and growth his own stages draw. */
  readonly his: ReadonlySet<number>
  readonly town: P
  readonly roads: readonly Line[]
  /** Places by the roads that stay clear of trees. */
  readonly sits: readonly P[]
  /** The lowest that anything of his passes over a place, within so many metres of it: the cabins of his gondolas over nobody's land. Infinity where nothing does. */
  readonly room?: (x: number, z: number, within: number) => number
}
/** Metres a patch of growth is high and wide at its own size, at the most (measured, 2026-12-29): the rocks of the high land are three times as high as a cable's rules take a ridge for. */
const TALL: Readonly<Record<Terrain | 'palm', readonly [high: number, wide: number]>> = { high: [28, 20], forest: [30, 17], scrub: [11, 17], grass: [21, 20], beach: [29, 18], palm: [29, 18] }
/** The least of its size at which something still grows under a cabin. */
const LEAST = 0.16
/** How large it can be there without a cabin going through it; null where nothing has room. */
export function growsTo(room: IslandPlan['room'], what: keyof typeof TALL, x: number, z: number, size: number): number | null {
  const [high, wide] = TALL[what]
  for (let s = size; s >= LEAST; s *= 0.86) if (!room || high * s <= room(x, z, wide * s)) return s
  return null
}

const CELL = 24, SQ = CELL * SQUARE_CELLS, WIDE = GRID.w * SQUARE_CELLS, DEEP = GRID.h * SQUARE_CELLS
const toRoad = (x: number, z: number, roads: readonly Line[]): number => {
  let least = Infinity
  for (const line of roads) for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1]!, [bx, bz] = line[i]!
    const dx = bx - ax, dz = bz - az
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
    least = Math.min(least, Math.hypot(x - ax - t * dx, z - az - t * dz))
  }
  return least
}

/** The wild land lies this far under an area's own ground, so the two never fight for the picture. */
const LOW = -1.4
const RAYS = 240
let shore: { readonly x: number; readonly z: number; readonly reach: readonly number[] } | null = null
/** The shore: how far the land runs from the island's middle along each of RAYS bearings, every square that is not sea well inside. */
export function shoreOf(): { readonly x: number; readonly z: number; readonly reach: readonly number[] } {
  if (shore !== null) return shore
  const boxes = SQUARES.filter((q) => squareIs(q) !== 'sea').map((q) => ({ x: colOf(q) * SQ, z: rowOf(q) * SQ }))
  const cx = (GRID.w * SQ) / 2, cz = (GRID.h * SQ) / 2
  const raw = Array.from({ length: RAYS }, (_, i) => {
    const s = Math.sin((tau * i) / RAYS), c = Math.cos((tau * i) / RAYS)
    let far = 0
    for (let r = 0; r < 2600; r += 12) {
      const x = cx + r * s, z = cz + r * c
      if (boxes.some((b) => Math.hypot(Math.max(b.x - x, 0, x - b.x - SQ), Math.max(b.z - z, 0, z - b.z - SQ)) < 60)) far = r
    }
    return far
  })
  // The highest within a few bearings, then their mean: the shore rounds the squares' corners and never cuts one.
  const high = raw.map((_, i) => Math.max(...[-3, -2, -1, 0, 1, 2, 3].map((k) => raw[(i + k + RAYS) % RAYS]!)))
  const reach = high.map((_, i) => {
    let sum = 0
    for (let k = -4; k <= 4; k++) sum += high[(i + k + RAYS) % RAYS]!
    const t = (tau * i) / RAYS
    return sum / 9 + 26 + 18 * Math.sin(7 * t + 1.1) + 13 * Math.cos(13 * t) + 8 * Math.sin(29 * t)
  })
  return (shore = { x: cx, z: cz, reach })
}
/** Metres from a place to the shore, along its bearing: below nothing at sea. */
function inland(x: number, z: number): number {
  const s = shoreOf(), i = Math.floor((((Math.atan2(x - s.x, z - s.z) / tau) % 1) + 1) * RAYS) % RAYS
  return s.reach[i]! - Math.hypot(x - s.x, z - s.z)
}

/** The sea, the shore and the ground, flat: one mesh that casts nothing, and the same for every island. */
export function islandBase(): AssetInstance {
  const m = new Cut(lookStock('builder'))
  const { x: cx, z: cz, reach } = shoreOf()
  flat(m, '#20b9cc', cx, -8, cz, 14000, 14000)
  const r = random(826)
  for (let i = 0; i < 1500; i++) {
    const a = r() * tau, k = 1 + r() * 1.5
    const d = reach[Math.floor((a / tau) * RAYS) % RAYS]! * k + 300 + r() * 500
    m.at([cx + d * Math.sin(a), -4, cz + d * Math.cos(a)], Math.PI / 4, () => {
      m.disc(i % 4 ? '#37c4d3' : '#88e9e6', 0, 0, 0, 8 + r() * 26, 3.4, 6)
      if (i % 5 === 0) m.disc('#a4efea', -12, 0, 6, 10, 1.8, 5)
    })
  }
  const at = (i: number, d: number, y: number): V => {
    const t = (tau * (i % RAYS)) / RAYS
    return [cx + d * Math.sin(t), y, cz + d * Math.cos(t)]
  }
  const bands: readonly (readonly [number, string])[] = [[-34, '#ffe3a2'], [-6, '#ffdc90'], [6, paper], [14, '#a2f4de'], [44, '#4de5cd'], [92, '#27d8d0'], [150, '#26cbd0'], [240, '#20b9cc']]
  for (let i = 0; i < RAYS; i++) {
    const wob = (k: number, b: number): number => reach[k % RAYS]! + b + (b > 30 ? 16 * Math.sin((11 * tau * (k % RAYS)) / RAYS) : 0)
    for (let j = 1; j < bands.length; j++) {
      const [b0] = bands[j - 1]!, [b1, c1] = bands[j]!
      const c0 = bands[j - 1]![1]
      const y = LOW - (b1 > 10 ? 0.6 : 0.2)
      m.wash(c0, j <= 3 ? c0 : c1, at(i, wob(i, b0), y), at(i + 1, wob(i + 1, b0), y), at(i + 1, wob(i + 1, b1), y), at(i, wob(i, b1), y))
    }
  }
  // The land out to the sand, in the ground's own print.
  m.surface = tile.lawn
  for (let i = 0; i < RAYS; i++) m.tri(paper, at(i, 0, LOW), at(i, reach[i]! - 30, LOW), at(i + 1, reach[(i + 1) % RAYS]! - 30, LOW))
  m.surface = tile.enamel
  return instance(m.finish(false))
}

/** The roads as they run now, flat. */
export function islandRoads(roads: readonly Line[]): AssetInstance {
  const m = new Cut(lookStock('builder'))
  for (const line of roads) {
    ribbon(m, line, [-9.5, -7, 7, 9.5], ['#e9d9a6', '#7c8b93', '#e9d9a6'], 0.03)
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1]!, [bx, bz] = line[i]!, l = Math.hypot(bx - ax, bz - az)
      if (l < 40) continue
      for (let s = 14; s < l - 10; s += 26) ribbon(m, [[ax + ((bx - ax) * s) / l, az + ((bz - az) * s) / l], [ax + ((bx - ax) * (s + 12)) / l, az + ((bz - az) * (s + 12)) / l]], [-0.7, 0.7], [cream], 0.06)
    }
  }
  return instance(m.finish(false))
}

const GROWS: Readonly<Record<'shore' | 'meadow' | 'plain' | 'high' | 'forest', { readonly terrain: Terrain; readonly often: number }>> = {
  shore: { terrain: 'grass', often: 0.05 }, meadow: { terrain: 'grass', often: 0.09 }, plain: { terrain: 'scrub', often: 0.16 }, high: { terrain: 'scrub', often: 0.12 }, forest: { terrain: 'forest', often: 0.2 },
}

/** How high a palm of the beach stands, of the one that is drawn (land.ts `palm`, 26 m with its crown): beside the hotels it was one itself. */
const PALM = 0.6
/** The trees on a wooded square of 24 m, metres from its middle, and one that stands alone: the very ones the park is planted with (foliage.ts), a little higher in the wild. One tree a square, as high as a hotel, was two sorts of tree side by side wherever a zone met the wild (2026-12-31). */
const WOOD = [[-7.4, -6.2], [1.2, -8.4], [8.3, -3.6], [-3.1, 1.4], [5.6, 4.9], [-8.2, 7.7], [-0.4, 9.1]] as const, TREE = { high: 1.45, wide: 3.5 } as const
/** Plants them, by a number from 0 to 1 that is the square's own; `cast`: where each throws its shadow, by its own place there. */
function plants(m: Cut, wood: boolean, kind: number, size: number, cast: (x: number, z: number, k: number) => void): void {
  const own = (i: number): number => { const v = Math.sin((kind * 977 + i) * 78.233) * 43758.5453; return v - Math.floor(v) }
  for (const [i, [x, z]] of (wood ? WOOD : [[0, 0] as const]).entries()) {
    const k = TREE.high * size * (0.78 + 0.5 * own(i)), at = [x + 2.6 * (own(i + 9) - 0.5), z + 2.6 * (own(i + 19) - 0.5)] as const
    m.at([at[0], 0, at[1]], own(i + 29) * tau, () => broadleaf(m, own(i + 39) < 0.58 ? 0 : own(i + 49) < 0.93 ? 1 : 2, true), k)
    // Under a wood every other crown's shadow, larger, is the same shade.
    if (!wood || i % 2 === 0) cast(at[0], at[1], wood ? k * 1.35 : k)
  }
}

/** Squares on a side of a piece of the wild land that is drawn or left out as one. */
const PIECE = 16
/** What stands and lies on the land nobody owns, cell by cell as a zone would have it (core/squares/ground.ts). It casts the day's shadows. */
export function islandGrowth(plan: IslandPlan): AssetInstance {
  const { cells, squares } = plan.ground, r = random(4177)
  // In pieces of so many squares of 24 m on a side: of a whole island's woods only what is in the window goes to the card.
  interface Piece { readonly m: Cut; readonly casts: [number, number, number][] }
  const pieces = new Map<number, Piece>(), pieceAt = (x: number, z: number): Piece => { const k = Math.floor(z / CELL / PIECE) * 100 + Math.floor(x / CELL / PIECE); let p = pieces.get(k); if (!p) pieces.set(k, (p = { m: new Cut(lookStock('builder')), casts: [] })); return p }
  // Water is drawn square by square as a zone draws its own (water.ts): one smooth reach with one bank round it, on over the edge of a zone that has it too.
  const wetAt = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < WIDE && y < DEEP && cells[y * WIDE + x] === 'water' && squareIs(squareAt(Math.floor(x / SQUARE_CELLS), Math.floor(y / SQUARE_CELLS))) !== 'sea'
  const clear = (x: number, z: number, by: number): boolean => toRoad(x, z, plan.roads) > 20 + by && !plan.sits.some((s) => Math.hypot(x - s.x, z - s.z) < NO_TREE + by)
    && !(Math.abs(x - plan.town.x) < 185 && Math.abs(z - plan.town.z) < 130)
  for (let y = 0; y < DEEP; y++) for (let x = 0; x < WIDE; x++) {
    const q = squareAt(Math.floor(x / SQUARE_CELLS), Math.floor(y / SQUARE_CELLS)), is = squareIs(q), luck = r(), turn = r() * tau, kind = r(), dx = r() - 0.5, dz = r() - 0.5
    if (is === 'sea' || plan.his.has(q)) continue
    const lies = cells[y * WIDE + x]!, u = (x + 0.5) * CELL, v = (y + 0.5) * CELL, { m, casts } = pieceAt(u, v)
    if (lies === 'water') {
      const wet = (east: number, south: number): boolean => wetAt(x + east, y + south), was = m.surface
      m.at([u, LOW + 0.5, v], 0, () => waterSquare(m, joins(wet) + 16 * ((x * 3 + y) & 7) + 128 * fullQuadrants(wet)))
      m.surface = was
      continue
    }
    const g = squares[q] ?? 'meadow', px = u + dx * 12, pz = v + dz * 12
    if (is === 'town' || !clear(px, pz, lies === 'open' ? 6 : 0)) continue
    if (lies === 'ridge') {
      const own = 0.8 + kind * 0.3, s = growsTo(plan.room, 'high', u, v, own)
      if (s === null) continue
      m.at([u, 0, v], turn, () => patch(m, 'high', Math.floor(kind * 40), true), s)
      casts.push([u, v, (13 * s) / own])
      continue
    }
    const wood = lies === 'forest', { terrain, often } = GROWS[g]
    if (!wood && luck > often) continue
    if (!wood && g === 'shore') {
      const s = luck < 0.03 ? growsTo(plan.room, 'palm', px, pz, PALM * (0.7 + kind * 0.6)) : null
      if (s !== null) { m.at([px, 0, pz], turn, () => palm(m, true), s); casts.push([px, pz, (10 * s) / (0.7 + kind * 0.6)]) }
      continue
    }
    const s = growsTo(plan.room, wood ? 'forest' : terrain, px, pz, wood ? 0.66 + kind * 0.36 : 0.4 + kind * 0.34)
    if (s === null) continue
    if (wood || terrain === 'grass') {
      // As large as there is room for under a cabin, of what it would be.
      const full = s / (wood ? 0.66 + kind * 0.36 : 0.4 + kind * 0.34), c = Math.cos(turn), d = Math.sin(turn)
      m.at([px, 0, pz], turn, () => plants(m, wood, kind, full, (x, z, k) => casts.push([px + x * c + z * d, pz + z * c - x * d, TREE.wide * k])))
      continue
    }
    m.at([px, 0, pz], turn, () => patch(m, terrain, Math.floor(kind * 40), true), s)
    casts.push([px, pz, 7 * s])
  }
  // Palms along the beach, outside the squares.
  for (let i = 0; i < 260; i++) {
    const a = r() * tau, s = shoreOf(), d = s.reach[Math.floor((a / tau) * RAYS) % RAYS]! - 40 - r() * 46, x = s.x + d * Math.sin(a), z = s.z + d * Math.cos(a), turn = r() * tau, k = r(), q = squareAt(Math.floor(x / SQ), Math.floor(z / SQ))
    if (squareIs(q) !== 'sea' || !clear(x, z, 0) || inland(x, z) < 30) continue
    const { m, casts } = pieceAt(x, z)
    m.at([x, 0, z], turn, () => palm(m, true), PALM * (0.7 + k * 0.6))
    casts.push([x, z, 12 * PALM])
  }
  pieceAt(plan.town.x, plan.town.z).m.shadowShape((p) => { for (let j = 0; j < 4; j++) p.box(ink, plan.town.x + 16, 7, plan.town.z + j * 51 - 77, 292, 14, 26) })
  const root = new Group()
  for (const { m, casts } of pieces.values()) {
    m.shadowShape((p) => { for (const [x, z, w] of casts) p.disc(ink, x, w * 0.8, z, w, w * 0.84, 6) })
    root.add(m.finish())
  }
  return instance(root)
}

/** One straight side of a zone, metres of the island. */
export interface Side { readonly a: P; readonly b: P }
/** The outer sides of some squares, each a square long. */
export function sidesOf(squares: readonly number[]): readonly Side[] {
  const has = new Set(squares)
  return squares.flatMap((q) => {
    const x = colOf(q) * SQ, z = rowOf(q) * SQ, out: Side[] = [], open = (n: number): boolean => n < 0 || !has.has(n)
    if (open(squareAt(colOf(q), rowOf(q) - 1))) out.push({ a: { x, z }, b: { x: x + SQ, z } })
    if (open(squareAt(colOf(q) + 1, rowOf(q)))) out.push({ a: { x: x + SQ, z }, b: { x: x + SQ, z: z + SQ } })
    if (open(squareAt(colOf(q), rowOf(q) + 1))) out.push({ a: { x: x + SQ, z: z + SQ }, b: { x, z: z + SQ } })
    if (open(squareAt(colOf(q) - 1, rowOf(q)))) out.push({ a: { x, z: z + SQ }, b: { x, z } })
    return out
  })
}
/** An arch where a path crosses from one zone into the next: `turn`: its own front (+Z), on which stands `name`, and on its back `behind`: each the zone one walks into. */
export interface Arch { readonly at: P; readonly turn: number; readonly name: string; readonly behind: string }

/** The fence round a zone, a white rail on posts, a little inside its sides, open within `r` of each of `gaps` (its halt, its arches). */
export function zoneFence(squares: readonly number[], gaps: readonly (P & { readonly r: number })[]): AssetInstance {
  const m = new Cut(lookStock('builder')), IN = 1.6, BAY = 12
  for (const { a, b } of sidesOf(squares)) {
    const ux = (b.x - a.x) / SQ, uz = (b.z - a.z) / SQ, at = (s: number, y: number): V => [a.x + ux * s - uz * IN, y, a.z + uz * s + ux * IN]
    for (let s = 0; s < SQ; s += BAY) {
      const mid = at(s + BAY / 2, 0)
      if (gaps.some((g) => Math.hypot(g.x - mid[0], g.z - mid[2]) < g.r)) continue
      const post = at(s, 0)
      m.box(cream, post[0], 1.7, post[2], 0.9, 3.4, 0.9)
      for (const y of [1.5, 2.8]) m.beam(paper, at(s, y), at(s + BAY, y), 0.5)
    }
  }
  return instance(m.finish(false))
}
/** The same fence from so high that its rails are thinner than a dot: a line, or it falls apart into black and white ones. */
export function zoneLine(squares: readonly number[], gaps: readonly (P & { readonly r: number })[]): AssetInstance {
  const m = new Cut(lookStock('builder')), IN = 1.6, BAY = 12, HALF = 1.7
  for (const { a, b } of sidesOf(squares)) {
    const ux = (b.x - a.x) / SQ, uz = (b.z - a.z) / SQ, at = (s: number, by: number): V => [a.x + ux * s - uz * (IN + by), 1.2, a.z + uz * s + ux * (IN + by)]
    for (let s = 0; s < SQ; s += BAY) {
      const mid = at(s + BAY / 2, 0)
      if (!gaps.some((g) => Math.hypot(g.x - mid[0], g.z - mid[2]) < g.r)) m.quad(cream, at(s, -HALF), at(s + BAY, -HALF), at(s + BAY, HALF), at(s, HALF))
    }
  }
  return instance(m.finish(false))
}
/** The arches, each two posts and a board with a name on either side. */
export function zoneArches(arches: readonly Arch[]): AssetInstance {
  const m = new Cut(lookStock('builder'))
  for (const { at, turn, name, behind } of arches) m.at([at.x, 0, at.z], turn, () => {
    for (const s of [-1, 1]) { m.box('#8d5a2c', s * 11, 6.5, 0, 1.6, 13, 1.6); m.box('#b87a3f', s * 11, 13.3, 0, 2.3, 0.7, 2.3) }
    m.box('#123849', 0, 14.6, 0, 25, 4.4, 0.8)
    for (const [says, by] of [[name, 0], [behind, Math.PI]] as const) m.at([0, 0, 0], by, () => lettering(m, says.toUpperCase(), 0, 14.6, 0.5, Math.min(23, says.length * 2.4), 3))
  })
  return instance(m.finish())
}
