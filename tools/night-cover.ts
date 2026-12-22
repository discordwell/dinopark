/**
 * How much of a night's ground hides you (docs/design/10-release-quality.md section 6, "The world"):
 *
 *   node tools/night-cover.ts [--world none|land] [--json out.json]
 *
 * Taken from home/world-enclosure's tool of the same name, with its measures and its marks, so the worlds compare: from
 * standing places every STEP metres of the ground a player can reach from the guard post inside AREA, a hunter is put RANGE
 * metres off in DIRECTIONS directions wherever a hunter can stand, and the rules' own sight says whether it is hidden from
 * you, on your feet and crouched. And along each way through, the longest stretch on which a crouching player has nowhere
 * within REACH metres to be out of the sight of a hunter 18 m off that sees him on his feet: the stretch without cover.
 * The land's ways are walked over its heights (src/core/testing/landWays.ts); today's are the shortest on the walking grid.
 *
 * Marks (10 section 6): from 4 of 5 standing places a hunter 30 m off is hidden from in half the directions or more; no
 * crossing over 12 m without cover on the way chosen.
 */
import { writeFileSync } from 'node:fs'
import type { BreachLevel } from '../src/contract/level.ts'
import { fieldTo, navCellCentre, wayCells } from '../src/core/breach/way.ts'
import { PLAYER } from '../src/core/data/breach.ts'
import { LAND } from '../src/core/data/land.ts'
import { collidersIn, type ColliderSet } from '../src/core/geom/colliders.ts'
import { lineOfSight } from '../src/core/geom/ray.ts'
import { signedDistance, type Collider } from '../src/core/geom/shapes.ts'
import type { Bounds, Vec2 } from '../src/core/geom/vec2.ts'
import { crossingAt, footingAt, groundOf, placedAt } from '../src/core/land/ground.ts'
import { clearOver } from '../src/core/land/sight.ts'
import { landWalls, stopsFor } from '../src/core/land/walk.ts'
import { flatNight, landNight } from '../src/core/testing/landNight.ts'
import { BY_THE_STREAM, BY_THE_TRACK, BY_THE_WALK, OUT_BY_THE_RAMP, OVER_THE_WALL } from '../src/core/testing/landWays.ts'
import { levelColliders, levelNav } from '../src/level/geometry.ts'

const args = process.argv.slice(2)
const opt = (name: string): string | undefined => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)

/** Metres between standing places, off to the hunter, and to the nearest cover that counts; directions looked in. */
const STEP = 3
const RANGE = 30
const REACH = 3
const DIRECTIONS = 16
/** From the guard post to the town's gate: the box the prototype's night is played in. */
const AREA: Bounds = { min: { x: 24, z: 88 }, max: { x: 268, z: 434 } }
const POST = { x: 196, z: 108 }

/** A place a foot can stand: with the height it stands at (0 on the flat night). */
interface Place extends Vec2 {
  readonly y: number
}
type Stance = 'walk' | 'crouch'

/** A night's ground as the measures ask of it. */
interface World {
  readonly level: BreachLevel
  readonly walls: ColliderSet
  readonly blocks: (p: Place) => (c: Collider) => boolean
  readonly foot: (p: Vec2, y: number) => number
  /** Which of two ways one over the other a place is on. */
  readonly layer: (p: Place) => number
  readonly sees: (hunter: Vec2, at: Place, stance: Stance) => boolean
  readonly ways: readonly (readonly [string, readonly Place[]])[]
}

function worldOf(name: string): World {
  if (name === 'land') {
    const { level } = landNight()
    const g = groundOf(level.land!)
    const landed = level as BreachLevel & { land: NonNullable<BreachLevel['land']> }
    const foot = (p: Vec2, y: number): number => footingAt(g, p, y)
    const along = (points: readonly Vec2[]): Place[] => {
      const out: Place[] = []
      let y = placedAt(g, points[0]!)
      for (let i = 0; i + 1 < points.length; i++) {
        const [a, b] = [points[i]!, points[i + 1]!]
        const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z)))
        for (let k = 0; k < n; k++) {
          const p = { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }
          y = foot(p, y)
          out.push({ ...p, y })
        }
      }
      return out
    }
    return {
      level,
      walls: landWalls(level),
      blocks: (p) => stopsFor(g, p, p.y),
      foot,
      layer: (p) => (crossingAt(g, p, p.y) === null ? 0 : 1),
      sees: (h, p, stance) => clearOver(landed, { ...h, y: placedAt(g, h) + LAND.hunterEye }, { x: p.x, z: p.z, y: p.y + (stance === 'crouch' ? LAND.eye.crouch : LAND.eye.stand) - LAND.headUnderEye }),
      ways: [
        ['by the walk to pen 2’s keepers’ gate', along(BY_THE_WALK)],
        ['by the track and the west to pen 2’s keepers’ gate', along(BY_THE_TRACK)],
        ['by the stream and the culvert into pen 2', along(BY_THE_STREAM)],
        ['over the wall into pen 18', along(OVER_THE_WALL)],
        ['pen 2’s gate to the town’s gate', along(OUT_BY_THE_RAMP)],
      ],
    }
  }
  const { level } = flatNight()
  const walls = levelColliders(level)
  const way = (from: Vec2, to: Vec2): Place[] => wayCells(level, fieldTo(level, to, 1), from).map((k) => ({ ...navCellCentre(level, k), y: 0 }))
  return {
    level,
    walls,
    blocks: () => (c) => c.blocksMove,
    foot: () => 0,
    layer: () => 0,
    sees: (h, p) => lineOfSight(walls, h, p),
    ways: [
      ['post to pen 2’s gate', way(POST, { x: 132, z: 338 })],
      ['post to pen 18’s broken front', way(POST, { x: 218, z: 305 })],
      ['post to pen 6’s gate', way(POST, { x: 89, z: 381 })],
      ['pen 2’s gate to the town’s gate', way({ x: 132, z: 338 }, { x: 108, z: 417 })],
    ],
  }
}

const clearAt = (w: World, from: Place, p: Vec2): boolean => {
  const r = PLAYER.radius
  return collidersIn(w.walls, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, w.blocks(from)).every((c) => signedDistance(c.shape, p).distance >= r)
}

/** The places a person can get to from the post, on a grid of half a metre, up what he can climb and down what he can drop from. */
function reachable(w: World): { readonly at: (p: Vec2) => Place | undefined } {
  const metres = 0.5
  const { min, max } = w.level.geometry.bounds
  const cols = Math.floor((max.x - min.x) / metres)
  const rows = Math.floor((max.z - min.z) / metres)
  const seen = [new Map<number, Place>(), new Map<number, Place>()]
  const middle = (i: number, j: number): Vec2 => ({ x: min.x + (i + 0.5) * metres, z: min.z + (j + 0.5) * metres })
  const start = middle(Math.floor((POST.x - min.x) / metres), Math.floor((POST.z - min.z) / metres))
  const queue: Place[] = [{ ...start, y: w.foot(start, 0) }]
  const key = (p: Vec2): number => Math.floor((p.z - min.z) / metres) * cols + Math.floor((p.x - min.x) / metres)
  seen[0]!.set(key(start), queue[0]!)
  for (let head = 0; head < queue.length; head++) {
    const p = queue[head]!
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const q = { x: p.x + di * metres, z: p.z + dj * metres }
      const [i, j] = [Math.floor((q.x - min.x) / metres), Math.floor((q.z - min.z) / metres)]
      if (i < 0 || j < 0 || i >= cols || j >= rows) continue
      const to = { ...q, y: w.foot(q, p.y) }
      const layer = seen[w.layer(to)]!
      if (layer.has(key(q)) || !clearAt(w, p, q)) continue
      layer.set(key(q), to)
      queue.push(to)
    }
  }
  return { at: (p) => seen[0]!.get(key(p)) ?? seen[1]!.get(key(p)) }
}

const pct = (share: number): string => `${Math.round(100 * share)}%`
const mean = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length)

const name = opt('--world') ?? 'none'
const w = worldOf(name)
const reach = reachable(w)
const nav = levelNav(w.level)
const stands = (p: Vec2): boolean => {
  const i = Math.floor((p.x - nav.origin.x) / nav.cellSize)
  const j = Math.floor((p.z - nav.origin.z) / nav.cellSize)
  return i >= 0 && j >= 0 && i < nav.cols && j < nav.rows && !nav.blocked[j * nav.cols + i] && (w.level.land === undefined || inRim(p))
}
/** Past the land's rim nothing stands. */
const inRim = (p: Vec2): boolean => {
  const rim = w.level.land!.rim
  let inside = false
  for (let i = 0, j = rim.length - 1; i < rim.length; j = i++) {
    const [a, b] = [rim[i]!, rim[j]!]
    if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) inside = !inside
  }
  return inside
}

const places: { readonly p: Place; readonly up: number; readonly down: number; readonly rock: number }[] = []
for (let z = AREA.min.z + STEP / 2; z < AREA.max.z; z += STEP) {
  for (let x = AREA.min.x + STEP / 2; x < AREA.max.x; x += STEP) {
    const p = reach.at({ x, z })
    if (p === undefined) continue
    let [n, up, down] = [0, 0, 0]
    for (let k = 0; k < DIRECTIONS; k++) {
      const a = (2 * Math.PI * k) / DIRECTIONS
      const h = { x: x + RANGE * Math.sin(a), z: z + RANGE * Math.cos(a) }
      if (!stands(h)) continue
      n++
      if (!w.sees(h, p, 'walk')) up++
      if (!w.sees(h, p, 'crouch')) down++
    }
    if (n > 0) places.push({ p, up: up / n, down: down / n, rock: 1 - n / DIRECTIONS })
  }
}
console.log(`compact, world ${name}: ${places.length} standing places every ${STEP} m; a hunter ${RANGE} m off in ${DIRECTIONS} directions, where one can stand (${pct(1 - mean(places.map((x) => x.rock)))} of them)`)
for (const [stance, xs] of [['on your feet', places.map((x) => x.up)], ['crouched', places.map((x) => x.down)]] as const)
  console.log(`  ${stance}: hidden in ${pct(mean(xs))} of directions on average; hidden in half or more from ${pct(xs.filter((x) => x >= 0.5).length / xs.length)} of places`)
for (const [way, points] of w.ways) {
  const covered = points.map((p) => {
    const eyes = Array.from({ length: 8 }, (_, k) => ({ x: p.x + 18 * Math.sin((k * Math.PI) / 4), z: p.z + 18 * Math.cos((k * Math.PI) / 4) })).filter((h) => stands(h) && w.sees(h, p, 'walk'))
    const near = [p]
    for (let k = 0; k < 8; k++)
      for (const r of [REACH / 2, REACH]) {
        const q = reach.at({ x: p.x + r * Math.sin((k * Math.PI) / 4), z: p.z + r * Math.cos((k * Math.PI) / 4) })
        if (q !== undefined && Math.abs(q.y - p.y) < 3) near.push(q)
      }
    return eyes.every((h) => near.some((q) => !w.sees(h, q, 'crouch')))
  })
  let [metres, run, longest, where] = [0, 0, 0, points[0]!]
  const open: string[] = []
  for (let i = 1; i < points.length; i++) {
    const d = Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.z - points[i - 1]!.z)
    metres += d
    if (covered[i] && run > 6) open.push(`${run.toFixed(0)} m to ${Math.round(points[i]!.x)},${Math.round(points[i]!.z)}`)
    run = covered[i] ? 0 : run + d
    if (run > longest) [longest, where] = [run, points[i]!]
  }
  console.log(`  ${way}: ${Math.round(metres)} m, longest stretch without cover ${longest.toFixed(1)} m (to ${Math.round(where.x)}, ${Math.round(where.z)})${open.length > 1 ? `; over 6 m: ${open.join('; ')}` : ''}`)
}
const file = opt('--json')
if (file !== undefined) writeFileSync(file, JSON.stringify({ places }))
