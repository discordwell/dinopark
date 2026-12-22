/**
 * How much of a night's ground hides you (docs/design/10-release-quality.md section 6, "The world"):
 *
 *   node tools/night-cover.ts [--world none|enclosure|...] [--park compact] [--json out.json] [--map]
 *
 * From standing places on walkable ground (every `STEP` metres of the ground a player can reach inside the area), a hunter
 * is put `RANGE` metres off in `DIRECTIONS` directions, wherever such a place can be stood on by a hunter, and the rules'
 * own sight says whether it is hidden from you, on your feet and crouched. And along each way through (the shortest walk
 * between two places, on the walking grid), the longest stretch on which a crouching player has nowhere within `REACH`
 * metres to be out of the sight of a hunter `RANGE` metres ahead: the stretch without cover.
 *
 * Marks (10 section 6): from 4 of 5 standing places a hunter 30 m off is hidden from in half the directions or more; no
 * crossing over 12 m without cover on the way chosen.
 *
 * It reads the level alone, so it measures any night: another builder's world by its own switch, today's by none.
 */
import { writeFileSync } from 'node:fs'
import { nightOf } from '../src/core/frontback/night.ts'
import { referencePark, type ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { atTheDoor } from '../src/core/testing/cut.ts'
import { withWay } from '../src/core/breach/mapNight.ts'
import { withRoom } from '../src/core/breach/room.ts'
import { withWorld } from '../src/core/breach/world.ts'
import { hunterSees } from '../src/core/breach/sight.ts'
import { fieldTo, wayCells, navCellCentre } from '../src/core/breach/way.ts'
import { levelNav, walkerColliders } from '../src/level/geometry.ts'
import { collidersIn } from '../src/core/geom/colliders.ts'
import { signedDistance } from '../src/core/geom/shapes.ts'
import type { BreachLevel } from '../src/contract/level.ts'
import type { WorldKind } from '../src/contract/world.ts'
import type { Bounds, Vec2 } from '../src/core/geom/vec2.ts'

const args = process.argv.slice(2)
const opt = (name: string): string | undefined => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const park = (opt('--park') ?? 'compact') as ReferenceParkName
const kind = opt('--world') ?? 'none'

/** Metres between standing places, off to the hunter, and to the nearest cover that counts; directions looked in. */
const STEP = 3
const RANGE = 30
const REACH = 3
const DIRECTIONS = 16

/** From the guard post to the town's gate, today's zone and any world laid over it: the box the prototype's night is played in. */
const AREA: Bounds = { min: { x: 24, z: 88 }, max: { x: 268, z: 434 } }
/** The ways through: by name, from place to place on the walking grid. */
const WAYS: readonly (readonly [string, Vec2, Vec2])[] = [
  ['post to pen 2’s gate', { x: 196, z: 108 }, { x: 132, z: 338 }],
  ['post to pen 18’s broken front', { x: 196, z: 108 }, { x: 218, z: 305 }],
  ['post to pen 6’s gate', { x: 196, z: 108 }, { x: 89, z: 381 }],
  ['pen 2’s gate to the town’s gate', { x: 132, z: 338 }, { x: 108, z: 417 }],
]

function levelOf(world: string): BreachLevel {
  const found = referencePark(park)
  const roomed = withRoom(withWay(atTheDoor(nightOf(found.park, found.seed as never).act), 'map'))
  return withWorld(roomed, world === 'none' ? undefined : (world as WorldKind)).level
}

const pct = (n: number, of: number): string => `${Math.round((100 * n) / Math.max(1, of))}%`

/** Whether a person's body stands clear at `p`. */
function standsClear(level: BreachLevel, p: Vec2): boolean {
  const r = 0.35
  return collidersIn(walkerColliders(level, false), { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, (c) => c.blocksMove).every((c) => signedDistance(c.shape, p).distance >= r)
}

/** The places a person can get to from `from`, on a grid of `metres`, squeezing through slips and (crouched) chutes. */
export function reachable(level: BreachLevel, from: Vec2, metres = 0.5): { readonly has: (p: Vec2) => boolean; readonly places: Vec2[] } {
  const { min, max } = level.geometry.bounds
  const cols = Math.floor((max.x - min.x) / metres)
  const rows = Math.floor((max.z - min.z) / metres)
  const set = walkerColliders(level, true)
  const r = 0.35
  const clear = (i: number, j: number): boolean => {
    const p = { x: min.x + (i + 0.5) * metres, z: min.z + (j + 0.5) * metres }
    return collidersIn(set, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, (c) => c.blocksMove).every((c) => signedDistance(c.shape, p).distance >= r)
  }
  const seen = new Uint8Array(cols * rows)
  const start = [Math.floor((from.x - min.x) / metres), Math.floor((from.z - min.z) / metres)] as const
  const queue = [start[1] * cols + start[0]]
  seen[queue[0]!] = 1
  const places: Vec2[] = []
  for (let head = 0; head < queue.length; head++) {
    const k = queue[head]!
    const [i, j] = [k % cols, Math.floor(k / cols)]
    places.push({ x: min.x + (i + 0.5) * metres, z: min.z + (j + 0.5) * metres })
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const [a, b] = [i + di, j + dj]
      if (a < 0 || b < 0 || a >= cols || b >= rows || seen[b * cols + a]) continue
      if (!clear(a, b)) continue
      seen[b * cols + a] = 1
      queue.push(b * cols + a)
    }
  }
  return { has: (p) => seen[Math.floor((p.z - min.z) / metres) * cols + Math.floor((p.x - min.x) / metres)] === 1, places }
}

export interface Cover {
  readonly places: number
  /** The share of directions a hunter RANGE off is hidden in, place by place, sorted. */
  readonly upright: readonly number[]
  readonly crouched: readonly number[]
  readonly ways: readonly { readonly name: string; readonly metres: number; readonly longestOpen: number; readonly from: Vec2; /** Every stretch with no cover over 6 m: where it ends and how long it is. */ readonly open: readonly { readonly end: Vec2; readonly metres: number }[] }[]
  readonly at: readonly { readonly p: Vec2; readonly up: number; readonly down: number }[]
}

export function coverOf(level: BreachLevel, area: Bounds = AREA): Cover {
  const post = { x: 196, z: 108 }
  const reach = reachable(level, post)
  const nav = levelNav(level)
  const inArea = (p: Vec2): boolean => p.x >= area.min.x && p.x <= area.max.x && p.z >= area.min.z && p.z <= area.max.z
  const places: Vec2[] = []
  for (let z = area.min.z + STEP / 2; z < area.max.z; z += STEP) for (let x = area.min.x + STEP / 2; x < area.max.x; x += STEP) if (reach.has({ x, z }) && standsClear(level, { x, z })) places.push({ x, z })
  const stands = (p: Vec2): boolean => {
    const i = Math.floor((p.x - nav.origin.x) / nav.cellSize)
    const j = Math.floor((p.z - nav.origin.z) / nav.cellSize)
    return i >= 0 && j >= 0 && i < nav.cols && j < nav.rows && !nav.blocked[j * nav.cols + i]
  }
  const at = places.map((p) => {
    let [n, up, down] = [0, 0, 0]
    for (let k = 0; k < DIRECTIONS; k++) {
      const a = (2 * Math.PI * k) / DIRECTIONS
      const h = { x: p.x + RANGE * Math.sin(a), z: p.z + RANGE * Math.cos(a) }
      if (!stands(h)) continue
      n++
      if (!hunterSees(level, h, { at: p, stance: 'walk' })) up++
      if (!hunterSees(level, h, { at: p, stance: 'crouch' })) down++
    }
    return { p, n, up: n === 0 ? 1 : up / n, down: n === 0 ? 1 : down / n }
  }).filter((x) => x.n > 0)
  const ways = WAYS.map(([name, from, to]) => {
    const cells = wayCells(level, fieldTo(level, to, 1), from).map((k) => navCellCentre(level, k))
    // Along the way, is there a place within REACH of here out of the sight of a hunter RANGE off, ahead, behind or at the sides?
    const covered = cells.map((p) => {
      const near: Vec2[] = [p]
      for (let k = 0; k < 8; k++) for (const r of [REACH / 2, REACH]) near.push({ x: p.x + r * Math.sin((k * Math.PI) / 4), z: p.z + r * Math.cos((k * Math.PI) / 4) })
      const open = near.filter((q) => reach.has(q))
      const eyes = Array.from({ length: 8 }, (_, k) => ({ x: p.x + 18 * Math.sin((k * Math.PI) / 4), z: p.z + 18 * Math.cos((k * Math.PI) / 4) })).filter((h) => stands(h) && hunterSees(level, h, { at: p, stance: 'walk' }))
      return eyes.every((h) => open.some((q) => !hunterSees(level, h, { at: q, stance: 'crouch' })))
    })
    let [metres, run, longest, where] = [0, 0, 0, from]
    const open: { end: Vec2; metres: number }[] = []
    for (let i = 1; i < cells.length; i++) {
      const d = Math.hypot(cells[i]!.x - cells[i - 1]!.x, cells[i]!.z - cells[i - 1]!.z)
      metres += d
      if (covered[i] && run > 6) open.push({ end: cells[i]!, metres: run })
      run = covered[i] ? 0 : run + d
      if (run > longest) [longest, where] = [run, cells[i]!]
    }
    return { name, metres, longestOpen: longest, from: where, open }
  })
  return { places: at.length, upright: at.map((x) => x.up).sort((a, b) => a - b), crouched: at.map((x) => x.down).sort((a, b) => a - b), ways, at }
}

if (import.meta.main) {
  const level = levelOf(kind)
  const c = coverOf(level)
  const mean = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length)
  console.log(`${park}, world ${kind}: ${c.places} standing places every ${STEP} m; a hunter ${RANGE} m off in ${DIRECTIONS} directions, where one can stand`)
  for (const [name, xs] of [['on your feet', c.upright], ['crouched', c.crouched]] as const)
    console.log(`  ${name}: hidden in ${pct(mean(xs), 1)} of directions on average; hidden in half or more from ${pct(xs.filter((x) => x >= 0.5).length, xs.length)} of places`)
  for (const w of c.ways) console.log(`  ${w.name}: ${Math.round(w.metres)} m, longest stretch without cover ${w.longestOpen.toFixed(1)} m (to ${Math.round(w.from.x)}, ${Math.round(w.from.z)})${w.open.length > 1 ? `; over 6 m: ${w.open.map((o) => `${o.metres.toFixed(0)} m to ${Math.round(o.end.x)},${Math.round(o.end.z)}`).join('; ')}` : ''}`)
  const file = opt('--json')
  if (file !== undefined) writeFileSync(file, JSON.stringify({ colliders: level.geometry.colliders, world: level.world, room: level.room, at: c.at, ways: WAYS.map(([, from, to]) => wayCells(level, fieldTo(level, to, 1), from).map((k) => navCellCentre(level, k))) }))
}
