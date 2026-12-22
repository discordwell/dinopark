/**
 * How much of a night's ground hides you (docs/design/10-release-quality.md section 6, "The world"):
 *
 *   node tools/night-cover.ts [--world none|levels] [--json out.json]
 *
 * The measure is home/world-enclosure's tools/night-cover.ts (STEP, RANGE, REACH, DIRECTIONS, AREA and the ways are its),
 * asked of a night with floors: from standing places on ground a player can reach (every STEP metres, on every floor), a
 * hunter is put RANGE metres off in DIRECTIONS directions, wherever one can stand, and the rules' own sight says whether
 * it is hidden from you, on your feet and crouched. And along each way through, the longest stretch on which a crouching
 * player seen by a hunter 18 m off has nowhere within REACH metres to be out of its sight: the stretch without cover.
 *
 * Marks (10 section 6): from 4 of 5 standing places a hunter 30 m off is hidden in half the directions or more; no
 * crossing over 12 m without cover on the way chosen.
 */
import { writeFileSync } from 'node:fs'
import { nightOf } from '../src/core/frontback/night.ts'
import { referencePark } from '../src/core/testing/referenceParks.ts'
import { atTheDoor } from '../src/core/testing/cut.ts'
import { withWay } from '../src/core/breach/mapNight.ts'
import { withRoom } from '../src/core/breach/room.ts'
import { withLevels } from '../src/core/breach/levels.ts'
import { LEVELS } from '../src/core/data/levels/tuning.ts'
import { H } from '../src/core/data/levels/build.ts'
import { fieldTo, wayCells, navCellCentre } from '../src/core/breach/way.ts'
import { levelColliders, levelNav } from '../src/level/geometry.ts'
import { builtNav, clearSight, fitsAt, placesReached, wayBetween, worldOf } from '../src/level/built.ts'
import { collidersIn } from '../src/core/geom/colliders.ts'
import { signedDistance } from '../src/core/geom/shapes.ts'
import { lineOfSight } from '../src/core/geom/ray.ts'
import { distance, lerp, type Bounds, type Vec2 } from '../src/core/geom/vec2.ts'
import type { BreachLevel } from '../src/contract/level.ts'

const args = process.argv.slice(2)
const opt = (name: string): string | undefined => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const kind = opt('--world') ?? 'levels'

const STEP = 3
const RANGE = 30
const REACH = 3
const DIRECTIONS = 16
const AREA: Bounds = { min: { x: 24, z: 88 }, max: { x: 268, z: 434 } }

/** A place with its floor: metres over the ground. */
interface Place { readonly at: Vec2; readonly feet: number }
type Way = { readonly name: string; readonly places: readonly Place[] }

/** What the measure asks of a night: where a player can stand, whether a hunter can stand at a spot, whether it sees you there. */
interface Night {
  readonly places: readonly Place[]
  stands(p: Vec2): boolean
  hidden(hunter: Vec2, you: Place, crouched: boolean): boolean
  near(p: Place): readonly Place[]
  readonly ways: readonly Way[]
}

const inside = (p: Vec2): boolean => p.x >= AREA.min.x && p.x <= AREA.max.x && p.z >= AREA.min.z && p.z <= AREA.max.z
const round = (p: Place, metres: number): Vec2[] => Array.from({ length: 8 }, (_, k) => ({ x: p.at.x + metres * Math.sin((k * Math.PI) / 4), z: p.at.z + metres * Math.cos((k * Math.PI) / 4) }))

/** Today's night: one floor, a body that is seen or not whatever its height. */
function flat(level: BreachLevel): Night {
  const set = levelColliders(level)
  const nav = levelNav(level)
  const r = 0.35
  const clear = (p: Vec2): boolean => collidersIn(set, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, (c) => c.blocksMove).every((c) => signedDistance(c.shape, p).distance >= r)
  const cellAt = (p: Vec2): number => {
    const [i, j] = [Math.floor((p.x - nav.origin.x) / nav.cellSize), Math.floor((p.z - nav.origin.z) / nav.cellSize)]
    return i < 0 || j < 0 || i >= nav.cols || j >= nav.rows ? -1 : j * nav.cols + i
  }
  const from = nav.region[cellAt({ x: 196, z: 108 })]
  const reached = (p: Vec2): boolean => cellAt(p) >= 0 && !nav.blocked[cellAt(p)] && nav.region[cellAt(p)] === from
  const places: Place[] = []
  for (let z = AREA.min.z + STEP / 2; z < AREA.max.z; z += STEP) for (let x = AREA.min.x + STEP / 2; x < AREA.max.x; x += STEP) if (reached({ x, z }) && clear({ x, z })) places.push({ at: { x, z }, feet: 0 })
  const way = (name: string, a: Vec2, b: Vec2): Way => ({ name, places: wayCells(level, fieldTo(level, b, 1), a).map((k) => ({ at: navCellCentre(level, k), feet: 0 })) })
  return {
    places,
    stands: (p) => cellAt(p) >= 0 && !nav.blocked[cellAt(p)],
    hidden: (h, you) => !lineOfSight(set, h, you.at),
    near: (p) => [p.at, ...round(p, REACH / 2), ...round(p, REACH)].filter((q) => inside(q) && clear(q)).map((at) => ({ at, feet: 0 })),
    ways: [
      way('the post to pen 2\'s gate', { x: 196, z: 108 }, { x: 132, z: 338 }),
      way('the post to pen 6\'s gate', { x: 196, z: 108 }, { x: 89, z: 381 }),
      way('pen 2\'s gate to the town\'s gate', { x: 132, z: 338 }, { x: 108, z: 417 }),
    ],
  }
}

/** The built world: every floor, a sight from a raptor's eyes to yours. */
function built(level: BreachLevel): Night {
  const w = worldOf(level)
  const nav = builtNav(level, 'small')
  const post = { at: { x: 196, z: 107 }, feet: 0 }
  const reached = placesReached(builtNav(level, 'person'), post)
  const places: Place[] = []
  const heights = [0, 0.3, H.low, H.floor]
  for (let z = AREA.min.z + STEP / 2; z < AREA.max.z; z += STEP) for (let x = AREA.min.x + STEP / 2; x < AREA.max.x; x += STEP) for (const feet of heights) if (reached({ x, z }, feet) && fitsAt(w, { x, z }, feet, 0.35, LEVELS.standing)) places.push({ at: { x, z }, feet })
  const S = LEVELS.fits.small
  const route = (name: string, ...stops: readonly (readonly [number, number, number?])[]): Way => {
    const out: Place[] = []
    for (let i = 0; i + 1 < stops.length; i++) {
      const [a, b] = [stops[i]!, stops[i + 1]!]
      const r = wayBetween(nav, { at: { x: a[0], z: a[1] }, feet: a[2] ?? 0 }, { at: { x: b[0], z: b[1] }, feet: b[2] ?? 0 })
      if (r.metres === Infinity) throw new Error(`${name}: no way from ${a} to ${b}`)
      for (let k = 0; k + 1 < r.way.length; k++) {
        const [p, q] = [r.way[k]!, r.way[k + 1]!]
        const n = Math.max(1, Math.round(distance(p.at, q.at)))
        for (let s = 0; s < n; s++) out.push({ at: lerp(p.at, q.at, s / n), feet: p.feet + ((q.feet - p.feet) * s) / n })
      }
    }
    return { name, places: out }
  }
  return {
    places,
    stands: (p) => reached(p, 0),
    hidden: (h, you, crouched) => !clearSight(w, { x: h.x, y: S.eye, z: h.z }, { x: you.at.x, y: you.feet + (crouched ? LEVELS.crouchedEye : 1.65), z: you.at.z }),
    near: (p) => [p.at, ...round(p, REACH / 2), ...round(p, REACH)].filter((q) => inside(q) && fitsAt(w, q, p.feet, 0.35, LEVELS.crouched) && reached(q, p.feet)).map((at) => ({ at, feet: p.feet })),
    ways: [
      route('straight on: the river house, the walk, the street, the back lane, under the deck', [196, 107], [217, 116], [209.4, 134], [217, 152], [178, 166], [172, 215], [176, 268], [178, 330], [186, 355], [191, 355.5]),
      route('over: the terrace, the overwalk, the great house\'s upper room, the deck', [196, 107], [217, 116], [205, 131], [204.8, 156], [170, 200], [162, 187, H.floor], [159.5, 250, H.floor], [181.5, 298, H.floor], [181, 312], [176, 336], [161.6, 381], [157, 363.4, H.floor], [186, 362, H.floor]),
      route('by the staff\'s side: the river\'s boards, the long-neck\'s fence, the keepers\' corridor', [196, 107], [217, 116], [205, 131], [204.8, 156], [184.4, 172], [184.4, 262], [170.8, 266], [170.6, 284.5], [170, 300]),
      route('from the lever\'s hatch in pen 18 to the town\'s gate, through the great house and the shop', [191, 355.5], [165, 378], [130.5, 386], [131.6, 396], [122.5, 404], [108, 417]),
    ],
  }
}

function levelFor(world: string): { readonly night: Night; readonly level: BreachLevel } {
  const found = referencePark('compact')
  const act = withWay(atTheDoor(nightOf(found.park, found.seed as never).act), 'map')
  if (world === 'levels') {
    const level = withLevels(act).level
    return { night: built(level), level }
  }
  const level = withRoom(act).level
  return { night: flat(level), level }
}

const pct = (x: number): string => `${Math.round(100 * x)}%`
const mean = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length)

const { night } = levelFor(kind)
const at = night.places.flatMap((p) => {
  let [n, up, down] = [0, 0, 0]
  for (let k = 0; k < DIRECTIONS; k++) {
    const a = (2 * Math.PI * k) / DIRECTIONS
    const h = { x: p.at.x + RANGE * Math.sin(a), z: p.at.z + RANGE * Math.cos(a) }
    if (!night.stands(h)) continue
    n++
    if (night.hidden(h, p, false)) up++
    if (night.hidden(h, p, true)) down++
  }
  return n === 0 ? [] : [{ ...p, up: up / n, down: down / n }]
})
console.log(`compact, world ${kind}: ${at.length} standing places every ${STEP} m; a hunter ${RANGE} m off in ${DIRECTIONS} directions, where one can stand`)
for (const [name, xs] of [['on your feet', at.map((x) => x.up)], ['crouched', at.map((x) => x.down)]] as const)
  console.log(`  ${name}: hidden in ${pct(mean(xs))} of directions on average; hidden in half or more from ${pct(xs.filter((x) => x >= 0.5).length / xs.length)} of places`)
if (kind === 'levels') {
  const pen = (p: Vec2): boolean => p.x > 192 && p.z > 312 && p.z < 384
  for (const [name, xs] of [['on the ground, the pen left out', at.filter((x) => x.feet < 1 && !pen(x.at))], ['on a deck or an upper floor', at.filter((x) => x.feet >= 1)], ['in the open pen', at.filter((x) => x.feet < 1 && pen(x.at))]] as const)
    console.log(`    ${name} (${xs.length}): hidden in half or more, on your feet ${pct(xs.filter((x) => x.up >= 0.5).length / xs.length)}, crouched ${pct(xs.filter((x) => x.down >= 0.5).length / xs.length)}`)
}
for (const w of night.ways) {
  const covered = w.places.map((p) => {
    const eyes = round(p, 18).filter((h) => night.stands(h) && !night.hidden(h, p, false))
    const near = night.near(p)
    return eyes.every((h) => near.some((q) => night.hidden(h, q, true)))
  })
  let [metres, run, longest, end] = [0, 0, 0, w.places[0]!]
  const open: string[] = []
  w.places.forEach((p, i) => {
    if (i === 0) return
    const d = distance(p.at, w.places[i - 1]!.at)
    metres += d
    if (covered[i] && run > 8) open.push(`${run.toFixed(0)} m to ${Math.round(p.at.x)},${Math.round(p.at.z)}`)
    run = covered[i] ? 0 : run + d
    if (run > longest) [longest, end] = [run, p]
  })
  console.log(`  ${w.name}: ${Math.round(metres)} m, longest stretch without cover ${longest.toFixed(1)} m (to ${Math.round(end.at.x)}, ${Math.round(end.at.z)})${open.length > 0 ? `; over 8 m: ${open.join('; ')}` : ''}`)
}
const file = opt('--json')
if (file !== undefined) writeFileSync(file, JSON.stringify({ at }))
