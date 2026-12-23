/**
 * How much of a night's ground hides you (docs/design/10-release-quality.md section 6, "The world"), and whether it lets you
 * go where the night sends you and out again:
 *
 *   node tools/night-cover.ts [--parks compact,sprawling,exposed,landing,stables,safari] [--built 40] [--islands] [--no-heart] [--ways] [--json out.json]
 *
 * on the one night (`&way=map&night=one`). `--no-heart`: the land alone, no houses laid by hand on it.
 * An area's heart is read by itself too: its ground, and its floors over that.
 *
 * From standing places every STEP metres of the ground a person can reach from the guard's post, a hunter is put RANGE
 * metres off in DIRECTIONS directions wherever a hunter can stand, and the rules' own sight says whether it is hidden from
 * you, on your feet and crouched. Along each way the land lays across a zone (LandZone.ways; `--ways` prints each), the
 * longest stretch on which a crouching player has nowhere within REACH metres to be out of the sight of a hunter 18 m off
 * that sees him on his feet: the stretch without cover. And from src/core/testing/landReach.ts: every goal reached, and no
 * place one gets into and not out of.
 *
 * Marks (10 section 6): from 4 of 5 standing places a hunter 30 m off is hidden in half the directions or more; no crossing
 * over 12 m without cover on the way chosen.
 */
import { writeFileSync } from 'node:fs'
import type { BreachAct } from '../src/contract/game.ts'
import type { Seed } from '../src/contract/ids.ts'
import type { BreachLevel } from '../src/contract/level.ts'
import { withOneNight } from '../src/core/breach/oneNight.ts'
import { PROWLERS } from '../src/core/data/prowl.ts'
import type { Spot, Vec2 } from '../src/core/geom/vec2.ts'
import { clear, eyeOver } from '../src/core/ground/sight.ts'
import { floorAt, groundAt, worldOf } from '../src/core/ground/world.ts'
import { openNear } from '../src/core/ground/ways.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import { zoneAt } from '../src/core/land/place/dress.ts'
import { atTheDoor } from '../src/core/testing/cut.ts'
import { reachOf, unreached, type Reach } from '../src/core/testing/landReach.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../src/core/testing/referenceParks.ts'
import { wayParks } from '../src/core/testing/wayParks.ts'
import { nightAtTheDoor } from './play/night.ts'
import { inArea } from '../src/level/built.ts'

const args = process.argv.slice(2)
const opt = (name: string): string | undefined => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)

const STEP = 4
const RANGE = 30
const REACH = 3
const DIRECTIONS = 16

type Stance = 'walk' | 'crouch'

const pct = (share: number): string => `${Math.round(100 * share)}%`
const mean = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length)
const half = (xs: readonly number[]): number => xs.filter((x) => x >= 0.5).length / Math.max(1, xs.length)

interface Read {
  readonly name: string
  readonly up: number
  readonly down: number
  readonly zones: readonly { readonly character: string; readonly up: number; readonly ways: readonly { readonly kind: string; readonly metres: number; readonly bare: number; readonly at: Vec2 }[] }[]
  readonly unreached: readonly string[]
  readonly held: number
  readonly heart: { readonly ground: readonly [number, number]; readonly floors: readonly [number, number] } | null
  readonly places: readonly { readonly p: Spot; readonly up: number; readonly down: number }[]
}

function read(name: string, level: BreachLevel): Read {
  const reach = reachOf(level)
  const eye = eyeOver('velociraptor')
  /** The ground a raptor could stand on there, or null. */
  const stands = (p: Vec2): Spot | null => openNear(level, 'small', { ...p, y: groundAt(level, p) }, 1)
  const sees = (h: Spot, p: Spot, stance: Stance): boolean => clear(level, { ...h, y: h.y + eye }, { x: p.x, z: p.z, y: p.y + PROWLERS.eyes.you[stance === 'crouch' ? 'crouch' : 'stand'] })
  const { min, max } = level.geometry.bounds
  const places: { p: Spot; up: number; down: number }[] = []
  const floors: { p: Spot; up: number; down: number }[] = []
  const look = (p: Spot | null, x: number, z: number, into: { p: Spot; up: number; down: number }[]): void => {
    if (p === null) return
    let [n, up, down] = [0, 0, 0]
    for (let k = 0; k < DIRECTIONS; k++) {
      const a = (2 * Math.PI * k) / DIRECTIONS
      const h = stands({ x: x + RANGE * Math.sin(a), z: z + RANGE * Math.cos(a) })
      if (h === null) continue
      n++
      if (!sees(h, p, 'walk')) up++
      if (!sees(h, p, 'crouch')) down++
    }
    if (n > 0) into.push({ p, up: up / n, down: down / n })
  }
  const { surfaces } = worldOf(level)
  for (let z = min.z + STEP / 2; z < max.z; z += STEP) for (let x = min.x + STEP / 2; x < max.x; x += STEP) {
    look(reach.at({ x, z }), x, z, places)
    if (!inArea(level, { x, z })) continue
    for (const s of surfaces) if (s.axis === null && s.y0 > 1 && x > s.box.min.x && x < s.box.max.x && z > s.box.min.z && z < s.box.max.z) look(reach.on({ x, z, y: s.y0 }), x, z, floors)
  }
  const share = (of: typeof places): readonly [number, number] => [half(of.map((x) => x.up)), half(of.map((x) => x.down))]
  const heart = level.houses === undefined ? null : { ground: share(places.filter((x) => inArea(level, x.p))), floors: share(floors) }
  const zones = (level.land?.zones ?? []).map((zone, i) => {
    const mine = places.filter((x) => x.p.x > zone.box.min.x - 20 && x.p.x < zone.box.max.x + 20 && x.p.z > zone.box.min.z - 20 && x.p.z < zone.box.max.z + 20 && zoneAt(level.land!.zones, x.p) === i)
    return { character: zone.character, up: half(mine.map((x) => x.up)), ways: zone.ways.map((w) => ({ kind: w.kind, ...bareOf(level, reach, sees, stands, w.at) })) }
  })
  return { name, up: half(places.map((x) => x.up)), down: half(places.map((x) => x.down)), zones, unreached: unreached(level, reach), held: reach.held.length / 4, heart, places }
}

/** A way's length and its longest stretch without cover, and where that ends. */
function bareOf(level: BreachLevel, reach: Reach, sees: (h: Spot, p: Spot, s: Stance) => boolean, stands: (p: Vec2) => Spot | null, at: readonly Vec2[]): { metres: number; bare: number; at: Vec2 } {
  const w = worldOf(level)
  const points: Spot[] = []
  let y = groundAt(level, at[0]!)
  for (let i = 0; i + 1 < at.length; i++) {
    const [a, b] = [at[i]!, at[i + 1]!]
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z)))
    for (let k = 0; k < n; k++) {
      const p = { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }
      y = floorAt(w, p, y)
      points.push({ ...p, y })
    }
  }
  let [metres, run, bare, where] = [0, 0, 0, points[0]!]
  for (let i = 1; i < points.length; i++) {
    const p = points[i]!
    const d = Math.hypot(p.x - points[i - 1]!.x, p.z - points[i - 1]!.z)
    metres += d
    const eyes = Array.from({ length: 8 }, (_, k) => stands({ x: p.x + 18 * Math.sin((k * Math.PI) / 4), z: p.z + 18 * Math.cos((k * Math.PI) / 4) })).filter((h) => h !== null && sees(h, p, 'walk')) as Spot[]
    const near = [p]
    for (let k = 0; k < 8; k++) for (const r of [REACH / 2, REACH]) {
      const q = reach.at({ x: p.x + r * Math.sin((k * Math.PI) / 4), z: p.z + r * Math.cos((k * Math.PI) / 4) })
      if (q !== null && Math.abs(q.y - p.y) < 3) near.push(q)
    }
    const covered = eyes.every((h) => near.some((q) => !sees(h, q, 'crouch')))
    run = covered ? 0 : run + d
    if (run > bare) [bare, where] = [run, p]
  }
  return { metres, bare, at: where }
}

const built = Number(opt('--built') ?? 0)
const names = (opt('--parks') ?? REFERENCE_PARK_NAMES.join(',')).split(',').filter(Boolean)
const laid = (act: BreachAct): BreachAct => (args.includes('--no-heart') ? withOneNight(act, { heart: null }) : withOneNight(act))
const nights: { name: string; act: () => BreachAct }[] = names.map((name) => ({ name, act: () => {
  if (!(REFERENCE_PARK_NAMES as readonly string[]).includes(name)) return laid(nightAtTheDoor(name).act)
  const found = referencePark(name as (typeof REFERENCE_PARK_NAMES)[number])
  return laid(atTheDoor(nightOf(found.park, found.seed as Seed).act))
} }))
if (args.includes('--islands')) for (const name of ['thin', 'rich', 'fenced']) nights.push({ name, act: () => laid(nightAtTheDoor(name).act) })
if (built > 0) for (const p of wayParks(built).slice(REFERENCE_PARK_NAMES.length)) nights.push({ name: p.name, act: () => laid(p.today) })
const all: Read[] = []
console.log(`places every ${STEP} m; a hunter ${RANGE} m off in ${DIRECTIONS} directions, where one can stand. The share of places hidden from it in half of them or more, on your feet (crouched)`)
for (const n of nights) {
  const r = read(n.name, n.act().level)
  all.push(r)
  const worst = r.zones.flatMap((z, i) => z.ways.map((w) => ({ ...w, zone: i }))).sort((a, b) => b.bare - a.bare)[0]
  console.log(`${r.name}: ${pct(r.up)} (${pct(r.down)});${r.heart === null ? '' : ` its heart ${pct(r.heart.ground[0])} (${pct(r.heart.ground[1])}) on the ground, ${pct(r.heart.floors[0])} (${pct(r.heart.floors[1])}) on its floors;`} zones ${r.zones.map((z) => `${z.character} ${pct(z.up)}`).join(', ')}; longest bare stretch ${worst === undefined ? 'none' : `${worst.bare.toFixed(0)} m, ${worst.kind} in zone ${worst.zone} at ${Math.round(worst.at.x)},${Math.round(worst.at.z)}`}; not reached: ${r.unreached.join(', ') || 'none'}; no way back from ${r.held.toFixed(0)} m²`)
  if (args.includes('--ways')) r.zones.forEach((z, i) => z.ways.forEach((w) => console.log(`    zone ${i} ${z.character}, ${w.kind}: ${Math.round(w.metres)} m, longest bare ${w.bare.toFixed(0)} m at ${Math.round(w.at.x)},${Math.round(w.at.z)}`)))
}
if (all.length > 1) {
  const ways = all.flatMap((r) => r.zones.flatMap((z) => z.ways))
  const kinds = [...new Set(ways.map((w) => w.kind))]
  console.log(`${all.length} nights: ${all.filter((r) => r.up >= 0.8).length} at the mark on your feet, ${all.filter((r) => r.down >= 0.8).length} crouched; mean ${pct(mean(all.map((r) => r.up)))} (${pct(mean(all.map((r) => r.down)))})`)
  for (const k of kinds) {
    const of = ways.filter((w) => w.kind === k)
    console.log(`  ${k}: ${of.length} ways, ${of.filter((w) => w.bare <= 12).length} with no bare stretch over 12 m, the longest ${Math.max(...of.map((w) => w.bare)).toFixed(0)} m`)
  }
  console.log(`  ${all.filter((r) => r.unreached.length > 0).length} nights with a place not reached, ${all.filter((r) => r.held >= 1).length} with a square metre or more there is no way back from; zones with three ways ${all.flatMap((r) => r.zones).filter((z) => z.ways.length >= 3).length} of ${all.flatMap((r) => r.zones).length}`)
}
const file = opt('--json')
if (file !== undefined) writeFileSync(file, JSON.stringify(all))
