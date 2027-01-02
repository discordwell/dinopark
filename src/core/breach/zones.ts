/**
 * Unit `breach-core`, home/rooms, 2026-12-22 (R234, R235; notes/design/round-11/rooms.md): the park's pens in zones, each with a keeper
 * room under its middle, a tunnel to each of its pens' hatches and the all-clear inside; and what spends the night in
 * each pen. Laid once, inside `withWay(act, 'map', { rooms: true })` (mapNight.ts), after the map's night's own things and before its
 * approaches, lamps and bodies, so all of those are made for the zones. Pure: the same park and seed give the same zones.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { PackId, PenId, RelayId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, LevelAnimal, LevelPack, LevelRelay } from '../../contract/level.ts'
import type { DayHouse, LaidByDay, PackSpecies, PenDoor, PenState, SpeciesId, TunnelSquare } from '../../contract/park.ts'
import type { HallWay, PenHold, PenKept, PenNight, ZoneRoom } from '../../contract/room.ts'
import type { WayLevel } from '../../contract/way.ts'
import type { HeartGate, HeartStall } from '../../contract/houses.ts'
import { HEART_ZONE, KEEPER_GATE, PEN_WAYS, ROOM, ZONES } from '../data/room.ts'
import { PACKS, SPECIES } from '../data/species.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { LEG_GATE, WORSE } from '../data/journey.ts'
import { RIDE, type Kind } from '../data/areas.ts'
import { BASIN, hallOf, type HallPlan } from '../data/halls.ts'
import type { Dress } from '../data/dresses.ts'
import { LATER, type LaterId } from '../data/laterHalls.ts'
import { WAY_LAID, WAY_OF, wayBelowOf } from '../data/waysIn.ts'
import { LIFT } from '../data/chair.ts'
import type { Silence } from '../data/silences.ts'
import { TOWN_GATE } from '../data/mapNight.ts'
import { createRng } from '../rng.ts'
import { add, distance, forward, scale, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'
import { shapeBounds, signedDistance, type Collider } from '../geom/shapes.ts'
import type { NavGrid } from '../geom/nav.ts'
import { cellAt, cellCentreWorld, cellOfWorld, cellX, cellY } from '../ids.ts'
import { LAND } from '../data/land.ts'
import * as exact from '../geom/exactMath.ts'
import { rampOf } from '../land/place/below.ts'
import { builtColliders } from '../../level/built.ts'
import { gateInside, levelColliders, levelNav } from '../../level/geometry.ts'
import { relayBox } from '../../level/pads.ts'
import { regionAt } from './bodies.ts'
import { gateFrame } from './gateWay.ts'
import { penSquare, ringLength } from './roomPlace.ts'
import { leverOf, mainGate, yawTo, zoneFences } from './room.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import { dayHouseBodies } from './dayBodies.ts'
import { townSide, townWall } from './townWall.ts'
import { besideGlass, ringBeside } from './tunnels.ts'
import { HEIGHTS } from '../data/ground.ts'
import { GLASS_STANDS } from '../data/ownNight.ts'
import { shutBy } from '../land/place/site.ts'

const middleOf = (b: Bounds): Vec2 => ({ x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 })
const clampTo = (p: Vec2, b: Bounds): Vec2 => ({ x: Math.min(b.max.x, Math.max(b.min.x, p.x)), z: Math.min(b.max.z, Math.max(b.min.z, p.z)) })
const shrink = (b: Bounds, by: number): Bounds => ({ min: { x: b.min.x + by, z: b.min.z + by }, max: { x: b.max.x - by, z: b.max.z - by } })
const meanOf = (ps: readonly Vec2[]): Vec2 => ({ x: ps.reduce((s, p) => s + p.x, 0) / ps.length, z: ps.reduce((s, p) => s + p.z, 0) / ps.length })

// ---------------------------------------------------------------- which pens make a zone

/** How many zones a park of `pens` pens has (ZONES). */
export function zonesFor(pens: number): number {
  if (pens === 0) return 0
  return Math.max(1, Math.min(Math.floor(pens / ZONES.leastPens), Math.max(ZONES.least, Math.min(ZONES.most, Math.round(pens / ZONES.pensPerZone)))))
}

/**
 * The points in `k` groups, each of ZONES.leastPens to mostPens where there are enough, near together: from each point in turn as
 * the first middle, the farthest from those chosen as the next, every point to its nearest middle, then one point moved
 * or two changed over while that brings the groups closer; the closest of all of those. Indices, group by group.
 */
export function groupsOf(points: readonly Vec2[], k: number): number[][] {
  const n = points.length
  if (k <= 1) return n === 0 ? [] : [points.map((_, i) => i)]
  const spread = (of: readonly number[]): number => {
    let total = 0
    for (let g = 0; g < k; g++) {
      const mine = points.filter((_, i) => of[i] === g)
      const over = Math.max(0, mine.length - ZONES.mostPens) + Math.max(0, ZONES.leastPens - mine.length)
      total += over * 1e7
      if (mine.length === 0) continue
      const c = meanOf(mine)
      for (const p of mine) total += (p.x - c.x) * (p.x - c.x) + (p.z - c.z) * (p.z - c.z)
    }
    return total
  }
  let best: { of: number[]; cost: number } | null = null
  for (let first = 0; first < n; first++) {
    const seeds = [first]
    while (seeds.length < k) {
      const gap = (i: number): number => Math.min(...seeds.map((s) => distance(points[i]!, points[s]!)))
      seeds.push(points.reduce((far, _, i) => (gap(i) > gap(far) ? i : far), 0))
    }
    let of = points.map((p) => seeds.reduce((near, s, g) => (distance(p, points[s]!) < distance(p, points[seeds[near]!]!) ? g : near), 0))
    let cost = spread(of)
    for (let better = true; better; ) {
      better = false
      const tries: number[][] = []
      for (let i = 0; i < n; i++) {
        for (let g = 0; g < k; g++) if (g !== of[i]) tries.push(of.map((x, j) => (j === i ? g : x)))
        for (let j = i + 1; j < n; j++) if (of[i] !== of[j]) tries.push(of.map((x, l) => (l === i ? of[j]! : l === j ? of[i]! : x)))
      }
      for (const t of tries) {
        const c = spread(t)
        if (c < cost - 1e-6) [of, cost, better] = [t, c, true]
      }
    }
    if (best === null || cost < best.cost - 1e-6) best = { of, cost }
  }
  return Array.from({ length: k }, (_, g) => points.flatMap((_, i) => (best!.of[i] === g ? [i] : []))).filter((g) => g.length > 0)
}

/** The straight way from `from` through every point, each next the nearest, to `to`, metres. */
export function tourOf(from: Vec2, points: readonly Vec2[], to: Vec2): number {
  let left = [...points]
  let at = from
  let metres = 0
  while (left.length > 0) {
    const next = left.reduce((a, b) => (distance(at, b) < distance(at, a) ? b : a))
    metres += distance(at, next)
    at = next
    left = left.filter((p) => p !== next)
  }
  return metres + distance(at, to)
}

// ---------------------------------------------------------------- what spends the night in each pen

/** A pen as its night is chosen: its species, what may be done with it, and why. */
interface PenChoice {
  readonly animal: LevelAnimal
  readonly pen: PenState
  /** Its own hunters' packs, the nearest its middle first. */
  readonly own: readonly LevelPack[]
  /** A pack of the park's grounds that may come in, the nearest first. */
  readonly near: readonly LevelPack[]
  readonly big: boolean
  readonly given?: PenHold
  /** His tunnel goes through it. */
  readonly glass?: true
  /** The pair that broke in and feeds there came with the cut. */
  readonly breaker?: true
}

const isHunter = (s: string): boolean => s === 'velociraptor' || s === 'dilophosaurus'
/** A pen anyone can walk into: nothing in it, or nothing that minds you. */
const open = (h: PenHold): boolean => h === 'out' || h === 'kept'

/** The nights a pen can have, given its animal and what today's night did to it. */
function nightsOf(p: PenChoice): readonly PenHold[] {
  const { animal } = p
  // Laid by hand, its night came with the place.
  if (p.given !== undefined) return [p.given]
  // R351: what came up to his glass by day is there when he comes through it, if it is in its pen at all.
  if (p.glass === true) { const { glass: _g, ...rest } = p, all = nightsOf(rest), home = all.filter((h) => h !== 'out' && h !== 'feeding'); return home.length > 0 ? home : all }
  const role = SPECIES[animal.species].breach.role.kind
  if (p.big) return ['out']
  // 07's den: its own animal lies dead in it, the pair that broke in feeding over it, or gone from it.
  if (animal.night === 'den') return ['feeding', 'out']
  if (isHunter(animal.species)) {
    // The headline's animal is the one that broke in on you: it is not in its pen.
    if (animal.state === 'headline') return p.near.length > 0 ? ['out', 'feeding'] : ['out']
    const kept: PenHold[] = p.own.length > 0 || animal.state === 'held' ? ['held', 'asleep'] : []
    return [...kept, ...(animal.state === 'held' ? [] : ['out' as const]), ...(p.near.length > 0 && p.own.length === 0 ? ['feeding' as const] : [])]
  }
  if (role === 'gentle') return ['kept', 'held', 'asleep']
  if (role === 'flock') return p.near.length > 0 ? ['kept', 'feeding'] : ['kept']
  // A large animal that got out broke its fence, and roams; one held today cannot be out.
  return animal.state === 'held' ? ['held', 'asleep'] : ['held', 'asleep', 'out']
}

/**
 * R235: what each pen of a zone holds: of every way its pens can stand, the one with two ways in that differ, no more than one pen
 * open to anyone (and that only where this night's draw says the zone has one), something on its round, and the fewest
 * packs brought in from outside; what is left equal, the seed decides. On the journey (R339) `gaps` is how far each lies from the area's gate, and of the pens that
 * stand open one is among the nearest: the only one that did was 565 m off, and the area took a quarter of an hour. `pairs`: how many may still be brought in to feed.
 */
function holdsOf(pens: readonly PenChoice[], seed: number, zone: number, late: number, gaps: readonly number[], pairs: number): readonly PenHold[] {
  const rng = createRng(seed).fork(`rooms:${zone}`)
  const wantsOpen = rng.fork('open').next() < PEN_WAYS.openShare
  const taste = pens.map((p) => new Map(nightsOf(p).map((h) => [h, rng.fork(`${p.animal.pen}:${h}`).next() * 6] as const)))
  const cost = (holds: readonly PenHold[]): number => {
    const kinds = new Set(holds)
    const opens = holds.filter(open).length
    const held = holds.filter((h) => h === 'held').length
    // Two pens each reckoned on the one pair there was, and the night could not be laid (2026-12-28: six of 48 safaris, visited with the hunters out).
    if (holds.filter((h, i) => h === 'feeding' && pens[i]!.breaker !== true).length > pairs) return Infinity
    const walk = late === 0 || opens === 0 ? 0 : (Math.min(...gaps.filter((_, i) => open(holds[i]!))) - Math.min(...gaps)) / WORSE.walk
    return (
      walk +
      (kinds.size < 2 && held === 0 ? 200 : 0) + (opens === holds.length ? 120 : 0) + Math.max(0, opens - WORSE.ways[late]!) * 60 +
      (late > 0 ? Math.max(0, WORSE.ways[late]! - opens) * 25 : wantsOpen ? (opens === 0 ? 10 : 0) : opens * 40) + (held === 0 ? 15 : (held - 1) * 8) - kinds.size * 6 +
      holds.reduce((s, h, i) => s + (h === 'feeding' ? 8 : 0) + taste[i]!.get(h)!, 0)
    )
  }
  let best: { holds: PenHold[]; cost: number } | null = null
  const walk = (holds: PenHold[]): void => {
    if (holds.length === pens.length) {
      const c = cost(holds)
      if (best === null || c < best.cost) best = { holds, cost: c }
      return
    }
    for (const h of nightsOf(pens[holds.length]!)) walk([...holds, h])
  }
  walk([])
  return best!.holds
}

// ---------------------------------------------------------------- where the gate and the hall stand

/** Whether the walking grid passes at `p` itself, in the region of the night's door. */
function walkable(nav: NavGrid, door: number, p: Vec2): boolean {
  const i = Math.floor((p.x - nav.origin.x) / nav.cellSize)
  const j = Math.floor((p.z - nav.origin.z) / nav.cellSize)
  if (i < 0 || j < 0 || i >= nav.cols || j >= nav.rows) return false
  const k = j * nav.cols + i
  return !nav.blocked[k] && nav.region[k] === door
}

/** The small door in the leaf of a pen's big gate, beside the chain of that, on the one side or the other. Null where something stands before both (the wall of an area's great gate, island 1's town road). `free`: nothing solid is there but the pen's own fence. */
const ASIDE = 1.5
function smallDoor({ at: middle, out }: { readonly at: Vec2; readonly out: Vec2 }, free: (p: Vec2) => boolean): PenNight['gate'] | null {
  return [ASIDE, -ASIDE].map((by): PenNight['gate'] => { const at = add(middle, { x: -out.z * by, z: out.x * by }); return { at, facing: yawTo(at, add(at, out)), inside: add(at, scale(out, -KEEPER_GATE.stepMetres)), outside: add(at, scale(out, KEEPER_GATE.stepMetres)) } }).find((g) => [g.at, g.inside, g.outside].every(free)) ?? null
}
/** The round door his tunnel comes up at in a pen (contract/park.ts PenDoor), as its gate: one goes through it from the stair behind it. */
const roundDoor = ({ at, out }: PenDoor): PenNight['gate'] => ({ at, facing: yawTo(at, sub(at, out)), inside: add(at, scale(out, KEEPER_GATE.stepMetres)), outside: add(at, scale(out, -KEEPER_GATE.stepMetres)) })

/**
 * A pen's keepers' gate in its fence: where his back area comes to that pen by day (R445). Where none does, or something bars it there: the place along its fence nearest the hall whose outside the night's door is
 * walked to from, clear of the big gate and of anything solid. `struck`: where it stood and was barred by what was laid after it (opened.ts).
 */
function fenceGate(level: BreachLevel, nav: NavGrid, door: number, sq: Bounds, said: HeartGate | undefined, big: { readonly at: Vec2; readonly out: Vec2 }, room: Bounds, journey: boolean, lane: SiteCell | undefined, struck: readonly Vec2[] = []): PenNight['gate'] {
  if (said !== undefined) return { at: said.gate, facing: yawTo(said.gate, add(said.gate, said.out)), inside: add(said.gate, scale(said.out, -KEEPER_GATE.stepMetres)), outside: add(said.gate, scale(said.out, KEEPER_GATE.stepMetres)) }
  const m = level.cellWorldMetres
  const toward = middleOf(room)
  const box = shrink(sq, -4)
  const things = level.geometry.colliders.filter((c) => {
    if (!c.blocksMove || c.id.startsWith('fence:') || c.id.startsWith('gate:')) return false
    const b = shapeBounds(c.shape)
    return b.max.x > box.min.x && b.min.x < box.max.x && b.max.z > box.min.z && b.min.z < box.max.z
  })
  // R371 (far-5, 162): he looked for the gate at Marrow under the landing and the stairs of a viewing deck beside it and never found it: on the journey it keeps well off one, for some metres more of tunnel.
  const decks = journey ? level.geometry.colliders.filter((c) => /^view:\d+:(leg|stairs):/.test(c.id)) : []
  const hidden = (p: Vec2): boolean => decks.some((c) => signedDistance(c.shape, p).distance < KEEPER_GATE.clearOfDeckMetres)
  const clearOf = (p: Vec2, metres: number): boolean => things.every((c) => signedDistance(c.shape, p).distance > metres)
  const sides = [
    { out: { x: 0, z: -1 }, a: sq.min, b: { x: sq.max.x, z: sq.min.z } },
    { out: { x: 0, z: 1 }, a: { x: sq.min.x, z: sq.max.z }, b: sq.max },
    { out: { x: -1, z: 0 }, a: sq.min, b: { x: sq.min.x, z: sq.max.z } },
    { out: { x: 1, z: 0 }, a: { x: sq.max.x, z: sq.min.z }, b: sq.max },
  ]
  interface Place { readonly at: Vec2; readonly out: Vec2; /** What bars one there: none, it is as good as any. */ readonly bars: number }
  /** The gate at a place of one side; null in the bay the big gate hangs in, which is laid as that gate's (zoneFences) with no gap for this one. */
  const hung = (out: Vec2, at: Vec2): Place | null => {
    if (big.out.x === out.x && big.out.z === out.z && distance(at, big.at) < Math.max(KEEPER_GATE.clearOfGateMetres, (m + KEEPER_GATE.widthMetres) / 2)) return null
    const hatch = clampTo(add(at, scale(out, -ROOM.hatchInsetMetres)), shrink(sq, ROOM.hatchInsetMetres))
    const before = add(at, scale(out, KEEPER_GATE.stepMetres + 1)), reached = walkable(nav, door, before) && !townSide(level, before)
    return { at, out, bars: (struck.some((p) => distance(p, at) < m) ? 2000 : 0) + (reached ? 0 : 1000) + (clearOf(hatch, 2) && clearOf(add(at, scale(out, -KEEPER_GATE.stepMetres)), 0.8) ? 0 : 300) + (clearOf(add(at, scale(out, KEEPER_GATE.stepMetres)), 0.8) ? 0 : 300) }
  }
  // R445: where his lane comes to it by day, in the middle of that square's edge, as the day has it.
  const from = lane === undefined ? null : cellCentreWorld(lane, m), by = from === null ? undefined : sides.find(({ out }) => { const p = add(from, scale(out, -m)); return p.x > sq.min.x && p.x < sq.max.x && p.z > sq.min.z && p.z < sq.max.z })
  let best: { place: Place; cost: number } | null = null
  const his = by === undefined ? null : hung(by.out, add(from!, scale(by.out, -m / 2)))
  if (his !== null && his.bars === 0) best = { place: his, cost: 0 }
  else for (const s of sides) {
    const long = distance(s.a, s.b)
    const u = scale(sub(s.b, s.a), 1 / long)
    for (let d = ROOM.hatchInsetMetres; d <= long - ROOM.hatchInsetMetres; d += ZONES.gateStepMetres) {
      // The whole gate in one cell's edge of the fence, so one edge holds its gap (zoneFences).
      const k = Math.floor(d / m)
      const along = Math.min((k + 1) * m - KEEPER_GATE.widthMetres, Math.max(k * m + KEEPER_GATE.widthMetres, d))
      const place = hung(s.out, add(s.a, scale(u, along)))
      if (place === null) continue
      const cost = distance(place.at, toward) + place.bars + (hidden(add(place.at, scale(s.out, KEEPER_GATE.stepMetres + 1.5))) ? 45 : 0)
      if (best === null || cost < best.cost) best = { place, cost }
    }
  }
  const { at, out } = best!.place
  return { at, facing: yawTo(at, add(at, out)), inside: add(at, scale(out, -KEEPER_GATE.stepMetres)), outside: add(at, scale(out, KEEPER_GATE.stepMetres)) }
}

/** The mast's foot over a zone's room: a clear corner of the open cell nearest its pens' middle that the night's door is walked to from, and that cell; the `many` nearest, the nearest first. */
function mastsOf(level: BreachLevel & { readonly way: WayLevel }, nav: NavGrid, door: number, middle: Vec2, pens: ReadonlySet<SiteCell>, taken: ReadonlySet<SiteCell>, many = 1): readonly { readonly at: Vec2; readonly cell: SiteCell }[] {
  const m = level.cellWorldMetres
  const found = level.grid
    .map((kind, c) => ({ kind, cell: c as SiteCell, at: cellCentreWorld(c as SiteCell, m) }))
    .filter(({ kind, cell, at }) => (kind === 'open' || kind === 'path') && !pens.has(cell) && !taken.has(cell) && cell !== level.door && cell !== level.strongpointStep &&
      Math.abs(gateFrame(level.way, at).out) > TOWN_GATE.way.out && regionAt(nav, at) === door)
    .sort((a, b) => distance(a.at, middle) - distance(b.at, middle) || a.cell - b.cell).slice(0, many)
  return found.map((f) => ({ cell: f.cell, at: relayBox(levelColliders(level), level.grid, f.cell, null, m) }))
}

/** R402: over a hall that a cabin of the cable is let down into the wheel stands on its middle, and its sensor's mast some way off, on open ground; where there is none, where it was. */
function mastAside(level: BreachLevel, nav: NavGrid, door: number, mast: { readonly at: Vec2; readonly cell: SiteCell }): { readonly at: Vec2; readonly cell: SiteCell } {
  const free = (p: Vec2): boolean => [0, 1, 2, 3, 4].every((k) => { const q = k === 0 ? p : add(p, scale(forward((k * Math.PI) / 2), 1.6)); return regionAt(nav, q) === door && !level.geometry.colliders.some((c) => c.blocksMove && signedDistance(c.shape, q).distance < 0.6) })
  for (const metres of LIFT.mastAside) for (let k = 0; k < 12; k++) {
    const at = add(mast.at, scale(forward((k * Math.PI) / 6 + Math.PI / 12), metres)), cell = cellOfWorld(at, level.cellWorldMetres), kind = cell === null ? undefined : level.grid[cell]
    if (cell !== null && (kind === 'open' || kind === 'path') && free(at)) return { at, cell }
  }
  return mast
}

/** Where a door down to a hall can be, and the unit step one goes in by it. */
interface DoorPlace { readonly at: Vec2; readonly into: Vec2; readonly before: Vec2 }
const TO = [{ x: 0, z: -1 }, { x: 1, z: 0 }, { x: 0, z: 1 }, { x: -1, z: 0 }] as const
/** In the wall of a square of his tunnels: on a side it neither goes on by nor has its ramp on, toward `want` if it can; else in the wall of the way it goes on by. */
function inTunnel(laid: LaidByDay, s: TunnelSquare, m: number, want: Vec2, shut: (p: Vec2) => boolean): DoorPlace {
  const mid = cellCentreWorld(s.cell, m), ramp = s.mouth === true ? rampOf(laid, s, shut) : null, half = LAND.tunnel.half, toward = (o: Vec2): number => (want.x - mid.x) * o.x + (want.z - mid.z) * o.z
  const free = TO.filter((o, i) => (s.joins & (1 << i)) === 0 && !(ramp !== null && ramp.out.x === o.x && ramp.out.z === o.z)).sort((a, b) => toward(b) - toward(a))[0]
  if (free !== undefined) return { at: add(mid, scale(free, half)), into: free, before: add(mid, scale(free, half - 1.1)) }
  // Where a ramp goes off from one of its ways, on the way across from that: clear of it.
  const on = ramp?.on ? { x: 0 - ramp.on.x, z: 0 - ramp.on.z } : TO.find((_, i) => (s.joins & (1 << i)) !== 0)!, aside = [{ x: -on.z, z: on.x }, { x: on.z, z: -on.x }].sort((a, b) => toward(b) - toward(a))[0]!, by = add(mid, scale(on, m / 4))
  return { at: add(by, scale(aside, half)), into: aside, before: add(by, scale(aside, half - 1.1)) }
}
/** His tunnels by what hangs together: each pen's is dug to its nearest yard, and a zone with several has several nets of them. */
function netsOf(tunnels: readonly TunnelSquare[]): readonly (readonly TunnelSquare[])[] {
  const by = new Map(tunnels.map((s) => [s.cell as number, s])), seen = new Set<number>(), out: TunnelSquare[][] = []
  for (const s of tunnels) {
    if (seen.has(s.cell)) continue
    const net: TunnelSquare[] = [], left = [s]
    seen.add(s.cell)
    while (left.length > 0) {
      const at = left.pop()!
      net.push(at)
      TO.forEach((o, i) => { const n = cellAt(cellX(at.cell) + o.x, cellY(at.cell) + o.z), next = n === null ? undefined : by.get(n); if ((at.joins & (1 << i)) !== 0 && next !== undefined && !seen.has(n!)) { seen.add(n!); left.push(next) } })
    }
    out.push(net)
  }
  return out
}
/** In the wall of a yard's own house, on its front, before the square his back area comes to it by; null where nothing of it stands there, or he does not come to it (`comes`). */
function inYard(level: BreachLevel, laid: LaidByDay, yard: DayHouse, m: number, comes: (d: DoorPlace) => boolean): DoorPlace | null {
  const front = { x: Math.round(exact.sin(yard.facing)), z: Math.round(exact.cos(yard.facing)) }, into = { x: 0 - front.x, z: 0 - front.z }, his = new Set<number>([...laid.doors, ...laid.lane])
  const before = yard.cells.flatMap((c) => { const n = cellAt(cellX(c) + front.x, cellY(c) + front.z); return n === null || yard.cells.includes(n) ? [] : [n] }).sort((a, b) => Number(his.has(b)) - Number(his.has(a)) || a - b)
  for (const c of before) {
    // Its own wall, and not the first thing on the way there: a door stood in a lamp post's place, seven metres before the house, in nothing (2027-01-02). What else there is leaves whoever comes to it his room.
    const mid = cellCentreWorld(c, m), blocks = level.geometry.colliders.filter((q) => q.blocksMove), nearer = (p: Vec2, by: number, its: boolean): boolean => blocks.some((q) => q.id.startsWith(`day:${yard.key}:`) === its && signedDistance(q.shape, p).distance < by)
    const hit = Array.from({ length: Math.ceil((1.5 * m) / 0.25) }, (_, i) => add(mid, scale(into, i * 0.25))).find((p) => nearer(p, 0.45, true))
    const d: DoorPlace | null = hit === undefined || distance(hit, mid) <= 1 || nearer(add(hit, scale(into, -0.6)), 0.8, false) ? null : { at: add(hit, scale(into, 0.35)), into, before: add(hit, scale(into, -0.6)) }
    if (d !== null && comes(d)) return d
  }
  return null
}
/** At the foot of a mast: a low house of concrete over a stair. */
const atMast = (mast: Vec2, into: Vec2): DoorPlace => ({ at: add(mast, scale(into, -0.9)), into, before: add(mast, scale(into, -2)) })
/** From a door to the foot of its stair, and from there to its hall, metres. */
const STAIR = 3.2, PASSAGE = 6
/** From a yard's house farther than this from a hall that lies under its cable nobody goes down to it: it has its door beside it. */
const YARD_NEAR = 60
/** Two halls of one night have not the same yard's house to go down by: nearer than this he would be let down to the first of them alone. */
const DOORS_APART = 6
/** The foot of a door's stair. */
const foot = (d: DoorPlace): Vec2 => add(d.at, scale(d.into, STAIR))
/** The hall behind a door, straight on from it: its middle, for one that is so large. */
const behindDoor = (d: DoorPlace, half: Vec2): Vec2 => add(d.at, scale(d.into, STAIR + PASSAGE + Math.abs(d.into.x) * half.x + Math.abs(d.into.z) * half.z))
const wayBy = (id: PenId, d: DoorPlace, legs: Way): HallWay => ({ id, door: { at: d.at, facing: yawTo(d.before, d.at), before: d.before }, at: add(d.at, scale(d.into, STAIR)), ...legs })

/** How near two tunnels' middles may pass: their walls (ROOM_LOOK's 3.2 m) apart. */
const TUNNELS_APART = 4

/** The least distance between two axis-aligned segments. */
function gapBetween(a: readonly [Vec2, Vec2], b: readonly [Vec2, Vec2]): number {
  const span = (s: readonly [Vec2, Vec2], k: 'x' | 'z'): readonly [number, number] => [Math.min(s[0][k], s[1][k]), Math.max(s[0][k], s[1][k])]
  const apart = (p: readonly [number, number], q: readonly [number, number]): number => Math.max(0, p[0] - q[1], q[0] - p[1])
  const dx = apart(span(a, 'x'), span(b, 'x'))
  const dz = apart(span(a, 'z'), span(b, 'z'))
  return Math.max(dx, dz)
}

/**
 * The tunnels from a room's walls to its hatches: each leaves a wall square, turns once at most and ends under its hatch; of the
 * places it can leave by, the shortest whose way keeps clear of the room, of the other tunnels and of their mouths.
 */
export function tunnelsOf(room: Bounds, hatches: readonly Vec2[], how: DoorWalls = {}): readonly Way[] {
  const before = (order: readonly number[]): number[] => (how.own === undefined ? [...order] : [how.own, ...order.filter((i) => i !== how.own)])
  const first = before(hatches.map((_, i) => i).sort((a, b) => distance(hatches[a]!, middleOf(room)) - distance(hatches[b]!, middleOf(room)) || a - b))
  let best = laidIn(room, hatches, first, how)
  if (how.terminal === undefined) return best
  // R354: with a wall the poorer the nearest first is not always how they fit. While two run through each other, one of them is laid before all the rest, and the best of what was tried is kept.
  const asked = new Set([first.join()])
  let bad = faults(room, hatches, best)
  for (let order = first, n = 0; n < TRIES && bad.of.length > 0; n++) {
    const next = bad.of.map((i) => before([i, ...order.filter((x) => x !== i)])).find((o) => !asked.has(o.join()))
    if (next === undefined) break
    asked.add(next.join())
    const ways = laidIn(room, hatches, next, how), now = faults(room, hatches, ways)
    if (now.cost < bad.cost - 1e-6) [best, bad] = [ways, now]
    order = next
  }
  return best
}

type Way = Pick<HallWay, 'mouth' | 'bend'>
/** Which walls of a hall have doors. `terminal`: the way out of the wall that stands against, and how far to each side of its middle no door is: all of it in an area's own hall. `corner`: no door's middle is nearer to one. */
interface DoorWalls { /** R402: this one is laid before all others, whatever they have to go round for it. */ readonly own?: number; readonly terminal?: { readonly out: Vec2; readonly clear: number }; readonly corner?: number }
/** How many orders of laying a hall's tunnels are tried. */
const TRIES = 60

const legsTo = (h: Vec2, { mouth, bend }: Way): readonly (readonly [Vec2, Vec2])[] => (bend === undefined ? [[mouth, h]] : [[mouth, bend], [bend, h]])
/** Whether two tunnels run through each other's walls, or one through the little room at the other's ladder. */
const cross = (a: Vec2, wa: Way, b: Vec2, wb: Way): boolean => legsTo(a, wa).some((p) => legsTo(b, wb).some((q) => gapBetween(p, q) < TUNNELS_APART - 0.4))

/** Of a hall's tunnels those that run through another, or back through the hall, the farthest first; and what the whole of them costs. */
export function faults(room: Bounds, hatches: readonly Vec2[], ways: readonly Way[]): { readonly of: readonly number[]; readonly cost: number } {
  const bad = ways.map((w, i) => (throughHall(room, hatches[i]!, w) ? 10 : 0) + ways.filter((o, k) => k !== i && cross(hatches[i]!, w, hatches[k]!, o)).length)
  const long = ways.map((w, i) => legsTo(hatches[i]!, w).reduce((s, [a, b]) => s + distance(a, b), 0))
  return { of: bad.map((_, i) => i).filter((i) => bad[i]! > 0).sort((a, b) => long[b]! - long[a]! || a - b), cost: bad.reduce((s, n) => s + n * 1e4, 0) + long.reduce((s, n) => s + n, 0) }
}

/** The tunnels laid one after another in that order, each the shortest way that is left to it. */
function laidIn(room: Bounds, hatches: readonly Vec2[], order: readonly number[], { terminal, corner = 3 }: DoorWalls): readonly Way[] {
  const out: Pick<HallWay, 'mouth' | 'bend'>[] = new Array(hatches.length)
  const laid: (readonly [Vec2, Vec2])[] = []
  for (const i of order) {
    const h = hatches[i]!
    let best: { way: Pick<HallWay, 'mouth' | 'bend'>; legs: (readonly [Vec2, Vec2])[]; cost: number } | null = null
    const tryIt = (mouth: Vec2, bend: Vec2 | undefined, outward: boolean): void => {
      const legs: (readonly [Vec2, Vec2])[] = bend === undefined ? [[mouth, h]] : [[mouth, bend], [bend, h]]
      const through = bend === undefined ? 0 : gapBetween([bend, h], [room.min, room.max]) < TUNNELS_APART / 2 ? 1 : 0
      const near = legs.reduce((n, l) => n + laid.filter((o) => gapBetween(l, o) < TUNNELS_APART).length, 0)
      const short = bend === undefined ? 0 : (distance(mouth, bend) < TUNNELS_APART ? 1 : 0) + (distance(bend, h) < TUNNELS_APART ? 1 : 0)
      const cost = legs.reduce((s, [a, b]) => s + distance(a, b), 0) + (outward ? 0 : 1e5) + through * 1e4 + near * 1e3 + short * 200 + (bend === undefined ? 0 : 4)
      if (best === null || cost < best.cost - 1e-9) best = { way: bend === undefined ? { mouth } : { mouth, bend }, legs, cost }
    }
    const middle = middleOf(room)
    /** Whether a door may be there, on the wall whose way out is (x, z). */
    const open = (x: number, z: number, at: Vec2): boolean => terminal === undefined || x * terminal.out.x + z * terminal.out.z < 0.5 || Math.abs((at.x - middle.x) * z) + Math.abs((at.z - middle.z) * x) >= terminal.clear
    for (const side of [room.min.x, room.max.x]) {
      const out_ = side === room.min.x ? h.x < side : h.x > side
      const from = room.min.z + corner
      const to = room.max.z - corner
      const can = (z: number): boolean => open(side === room.min.x ? -1 : 1, 0, { x: side, z })
      if (h.z >= from && h.z <= to && can(h.z)) tryIt({ x: side, z: h.z }, undefined, out_)
      for (let z = from; z <= to + 1e-9; z += 1) if (can(z)) tryIt({ x: side, z }, { x: h.x, z }, out_)
    }
    for (const side of [room.min.z, room.max.z]) {
      const out_ = side === room.min.z ? h.z < side : h.z > side
      const from = room.min.x + corner
      const to = room.max.x - corner
      const can = (x: number): boolean => open(0, side === room.min.z ? -1 : 1, { x, z: side })
      if (h.x >= from && h.x <= to && can(h.x)) tryIt({ x: h.x, z: side }, undefined, out_)
      for (let x = from; x <= to + 1e-9; x += 1) if (can(x)) tryIt({ x, z: side }, { x, z: h.z }, out_)
    }
    const chosen = best! as { way: Pick<HallWay, 'mouth' | 'bend'>; legs: (readonly [Vec2, Vec2])[] }
    out[i] = chosen.way
    laid.push(...chosen.legs)
  }
  return out
}

/** Half a hall's ground along x and z, its terminal's wall the way `faces` looks (a yaw). */
export function halfFacing(plan: HallPlan | undefined, faces: number): Vec2 {
  if (plan === undefined) return ROOM.half
  const { long, wide } = plan.half
  return Math.abs(forward(faces).x) > 0.5 ? { x: long, z: wide } : { x: wide, z: long }
}

/** Where a hall that faces so has its doors. */
export const doorsOf = (plan: HallPlan | undefined, faces: number, own?: number): DoorWalls => ({ ...(own === undefined ? {} : { own }), terminal: terminalWall(plan, faces), ...(plan === undefined ? {} : { corner: plan.corner }) })

/** Whether a tunnel to `h` runs back through the hall it comes from. */
export const throughHall = (box: Bounds, h: Vec2, { mouth, bend }: Pick<HallWay, 'mouth' | 'bend'>): boolean => {
  const inner = shrink(box, 0.5)
  return (bend === undefined ? [[mouth, h] as const] : [[mouth, bend] as const, [bend, h] as const]).some((leg) => gapBetween(leg, [inner.min, inner.max]) <= 0)
}

/** The wall a hall's terminal stands against, and how much of it is the terminal's: that, what is beside it, and half a door's frame to each side of it, or the whole of it. */
const terminalWall = (plan: HallPlan | undefined, faces: number): { readonly out: Vec2; readonly clear: number } => ({ out: forward(faces), clear: plan === undefined ? ROOM.panel.acrossMetres / 2 + ROOM_ART.tunnel.wide / 2 + 0.5 : Infinity })

/** R402: how far from `want` metres an area's own way to `mouth` comes out from a hall on `at`, by whichever way the hall faces best; its own terminal's wall has no door. */
function ownOff(plan: HallPlan | undefined, at: Vec2, mouth: Vec2, want: readonly [number, number]): number {
  return Math.min(...[0, Math.PI, Math.PI / 2, -Math.PI / 2].map((faces) => ownLongOff(plan, at, faces, mouth, want)))
}
function ownLongOff(plan: HallPlan | undefined, at: Vec2, faces: number, mouth: Vec2, [least, most]: readonly [number, number]): number {
  const half = halfFacing(plan, faces), box = { min: sub(at, half), max: add(at, half) }, way = tunnelsOf(box, [mouth], doorsOf(plan, faces))[0]!, long = legsTo(mouth, way).reduce((s, [a, b]) => s + distance(a, b), 0)
  // A turn a few steps from either end is no way to be in, but a wall before one's nose (walked on the page, 2026-12-27).
  const near = way.bend === undefined ? Infinity : Math.min(distance(way.mouth, way.bend), distance(way.bend, mouth))
  return (throughHall(box, mouth, way) ? 500 : 0) + (near < WAY_LAID.turnsFrom ? 30 : 0) + (long < least ? 2 * (least - long) : Math.max(0, long - most))
}

/** R354: which way a hall lies: with its terminal's wall where no tunnel then runs through the hall, and they are the shortest. `to`: the hatches of a hall that stands on `box`. Ties go north, south, west, east. */
export function hallFaces(plan: HallPlan | undefined, at: Vec2, hatches: (box: Bounds) => readonly Vec2[], own?: { readonly mouth: Vec2; readonly want: readonly [number, number]; /** Its place among the hatches. */ readonly nth: number }): number {
  const cost = (faces: number): number => {
    const half = halfFacing(plan, faces), box = { min: sub(at, half), max: add(at, half) }, to = hatches(box)
    return faults(box, to, tunnelsOf(box, to, doorsOf(plan, faces, own?.nth))).cost + (own === undefined ? 0 : 25 * ownLongOff(plan, at, faces, own.mouth, own.want))
  }
  return [0, Math.PI, Math.PI / 2, -Math.PI / 2].map((faces) => ({ faces, cost: cost(faces) })).reduce((a, b) => (b.cost < a.cost - 1e-6 ? b : a)).faces
}

/** What a pen's animals keep to: the square of their round inside its fence, the seconds of it with its stops, and where they lie or eat. */
function keptIn(sq: Bounds, hatch: Vec2, gate: Vec2, pack: PackId | null, hold: PenHold, glass?: readonly Vec2[]): PenKept {
  const W = pack === null ? PEN_WAYS.large : PEN_WAYS.pair
  const inner = shrink(sq, Math.min(W.insetMetres, (sq.max.x - sq.min.x) / 2 - 6))
  // R351: with his tunnel through it, on the hatch's side of that.
  const aside = (p: Vec2): Vec2 => (glass === undefined ? p : besideGlass(glass, hatch, p, GLASS_STANDS.off))
  const whole = [inner.min, { x: inner.max.x, z: inner.min.z }, inner.max, { x: inner.min.x, z: inner.max.z }]
  const ring = glass === undefined ? whole : ringBeside(whole, glass, hatch, shrink(sq, 5))
  // Beside the hatch along the fence, on the pen's middle's side and a little further in: seen from outside, and not in the way in.
  const off = hold === 'feeding' ? PEN_WAYS.feedsMetres : PEN_WAYS.liesMetres
  const inward = scale(sub(hatch, gate), 1 / Math.max(1e-6, distance(hatch, gate)))
  const side = { x: -inward.z, z: inward.x }
  const to = sub(middleOf(sq), hatch)
  const s = to.x * side.x + to.z * side.z >= 0 ? 1 : -1
  const far = pack === null ? off + 2 : off
  const at = clampTo(aside(clampTo(add(hatch, add(scale(side, s * far * 0.96), scale(inward, far * 0.28))), shrink(sq, 3))), shrink(sq, 3))
  return { pack, ring, roundSeconds: ringLength(ring) / W.pace + ring.length * W.stopSeconds, at }
}

/** Where a pen's animal has its straw and its lamp. */
export const bedIn = (sq: Bounds, hatch: Vec2, gate: Vec2, glass?: readonly Vec2[]): Vec2 => keptIn(sq, hatch, gate, null, 'asleep', glass).at

/** The largest part of `b` that is nowhere nearer than `clear` to `p` along one of its sides; all of it where none is left. */
function besideIt(b: Bounds, p: Vec2, clear: number): Bounds {
  const parts: readonly Bounds[] = [
    { min: { ...b.min, x: Math.max(b.min.x, p.x + clear) }, max: b.max }, { min: b.min, max: { ...b.max, x: Math.min(b.max.x, p.x - clear) } },
    { min: { ...b.min, z: Math.max(b.min.z, p.z + clear) }, max: b.max }, { min: b.min, max: { ...b.max, z: Math.min(b.max.z, p.z - clear) } },
  ]
  const room = (c: Bounds): number => Math.max(0, c.max.x - c.min.x) * Math.max(0, c.max.z - c.min.z), best = parts.reduce((m, c) => (room(c) > room(m) ? c : m))
  return room(best) > 0 ? best : b
}

/** The same in a stall of an area's heart: round inside its walls, lying where its straw is, and beside the keepers' way where that comes up in it (`mouth`). */
function keptInStall(s: HeartStall, pack: PackId | null, kind: SpeciesId | PackSpecies | undefined, mouth?: Vec2): PenKept {
  const W = pack === null ? PEN_WAYS.large : PEN_WAYS.pair, box = s.walks ?? s.box
  // As far inside its walls as its nose goes before its middle, as far as the stall is wide enough: 1.6 m for each of them, and a stegosaurus went round with its head out through the boards (2027-01-01).
  const nose = kind === undefined ? 0 : assetSpec(kind in SPECIES ? SPECIES[kind as SpeciesId].asset : PACKS[kind as PackSpecies].asset).size[2] / 2 + 0.2, room = Math.min(box.max.x - box.min.x, box.max.z - box.min.z) / 2 - 0.3
  const inside = shrink(box, Math.max(HEART_ZONE.insetMetres, Math.min(nose, room))), { min, max } = mouth === undefined || nose === 0 ? inside : besideIt(inside, mouth, nose + assetSpec('keeper.way.mouth').size[0] / 2)
  const ring = [min, { x: max.x, z: min.z }, max, { x: min.x, z: max.z }]
  return { pack, ring, roundSeconds: ringLength(ring) / W.pace + ring.length * W.stopSeconds, at: s.bed }
}

/** Whether an animal carries riders and fits a stall: a large plant-eater that neither broke in on you nor is the night's big one. */
export const sleepsIn = (a: Pick<LevelAnimal, 'species' | 'night'>): boolean => { const { role } = SPECIES[a.species].breach; return role.kind === 'large' && role.attack !== 'hunt' && a.night === undefined }
/** One that leads the night is out, but on a night with no big one, where nobody is. */
const isMount = (level: BreachLevel, a: LevelAnimal): boolean => sleepsIn(a) && (a.state !== 'headline' || level.bigOne === undefined) && level.bigOne?.pen !== a.pen

/**
 * Whose stall it is where nobody sleeps in it tonight: the nearest of the player's own that carry riders and fit one, who is out leading the night or is its big one; else of those that carry riders and
 * are kept in no stall. R370: on half the islands it stood empty and nothing said why (measured, 13 of 24).
 */
function missedFrom(level: BreachLevel, s: HeartStall, m: number): PenId | null {
  const rides = (large: boolean): LevelAnimal[] => level.animals.filter((a) => RIDE.saddles[a.species] !== undefined && (SPECIES[a.species].breach.role.kind === 'large') === large)
  const near = (a: LevelAnimal, b: LevelAnimal): number => distance(middleOf(penSquare(a.cells, m)), s.bed) - distance(middleOf(penSquare(b.cells, m)), s.bed) || a.pen - b.pen
  return (rides(true).sort(near)[0] ?? rides(false).sort(near)[0])?.pen ?? null
}

// ---------------------------------------------------------------- the level

export interface LaidZones {
  readonly level: BreachLevel & { readonly way: WayLevel; readonly rooms: readonly ZoneRoom[] }
}

/** How the zones of a night are laid; with nothing of it, those of a night on one park. */
export interface ZonesAsked {
  /** R339: one zone, its hall in the middle of the area, with a tunnel to every pen near enough (HALL) and to the heart's stalls. */
  readonly halls?: 1 | undefined
  /** How late he comes to it (R341). */
  readonly late?: number | undefined
  /** Whose hall it is (R354), and the small room in its place (ZoneRoom.plan). */
  readonly hall?: Kind | undefined
  readonly plan?: LaterId | undefined
  /** What it is dressed as, where that is known (ZoneRoom.wears). */
  readonly wears?: Dress | undefined
  /** What it does to him (R371). */
  readonly silence?: Silence | undefined
  /** Places along a pen's fence where its keepers' gate is not hung again (opened.ts). */
  readonly struck?: ReadonlyMap<PenId, readonly Vec2[]> | undefined
}

/**
 * The level with its zones: their rooms, hatches and gates, the pens' fences as each night of a pen has them, the packs and
 * animals where they spend it, and one job a zone in place of the park's sensors, whose boxes go. Null for a park with
 * no pen, or none whose middle can be walked to: the night then keeps its sensors.
 */
export function layZones(act: Pick<BreachAct, 'park'>, given: BreachLevel & { readonly way: WayLevel }, { halls, late = 0, hall, plan: later, wears, silence, struck }: ZonesAsked = {}): (BreachLevel & { readonly way: WayLevel }) | null {
  const { park } = act
  const m = given.cellWorldMetres
  if (given.animals.length === 0 && (given.houses?.stalls ?? []).length === 0) return null
  // R279: an area's heart has a zone of its own, its room under its mast: its stalls, each with a hatch, and the pens nearest it.
  // An animal brought into a stall for the night has left its pen, which is none of a zone's.
  const one = halls === 1
  const mastAt = one ? undefined : given.houses?.mast
  // R449: under the second zone of a kind lies no second hall of it, but a small room among the pens next to its gate; its house has a way down only where there are no two pens that have one.
  const small = later !== undefined, plan = small ? LATER[later] : hallOf(hall), cable = hall !== undefined && !small && WAY_OF[hall] === 'cable'
  const stalls = small && given.animals.length > 1 ? [] : given.houses?.stalls ?? []
  // R402: the area's own way down lies where its heart's hatch does.
  const ownWay = stalls.length === 0 || small ? undefined : wayBelowOf(hall)
  const brought = new Map<HeartStall, LevelAnimal>()
  for (const s of stalls) {
    if (s.who !== 'mount') continue
    const from = given.animals.filter((a) => isMount(given, a) && ![...brought.values()].includes(a) && given.houses?.gates[a.pen] === undefined)
      .sort((a, b) => distance(middleOf(penSquare(a.cells, m)), s.bed) - distance(middleOf(penSquare(b.cells, m)), s.bed) || a.pen - b.pen)[0]
    if (from !== undefined) brought.set(s, from)
  }
  const pens = given.animals.filter((a) => ![...brought.values()].includes(a)).sort((a, b) => a.pen - b.pen)
  const squares = pens.map((p) => penSquare(p.cells, m))
  const mids = squares.map(middleOf)
  const doorAt = cellCentreWorld(given.door, m)
  // The nearest pen is the heart's however far it stands: a zone has two ways in (R235), and a lodge on open range has few pens about it.
  const byHeart = mastAt === undefined ? [] : pens.map((_, i) => i).sort((a, b) => distance(mids[a]!, mastAt) - distance(mids[b]!, mastAt)).filter((i, k) => k === 0 || distance(mids[i]!, mastAt) <= HEART_ZONE.reachMetres).slice(0, HEART_ZONE.most)
  // A last pen by itself makes no zone: it is the heart's too.
  const rest = pens.map((_, i) => i).filter((i) => !byHeart.includes(i))
  if (mastAt !== undefined && rest.length < ZONES.leastPens) byHeart.push(...rest.splice(0))
  // As many as the pens make, fewer (never under ZONES.least) while the straight way from the airstrip's radio through them to the town's gate is long.
  const own = mastAt === undefined ? 0 : 1
  let count = own === 0 ? zonesFor(pens.length) : rest.length === 0 ? 0 : Math.max(1, Math.min(zonesFor(rest.length), zonesFor(pens.length) - own))
  const grouped = (k: number): number[][] => (k === 0 ? [] : groupsOf(rest.map((i) => mids[i]!), k).map((g) => g.map((j) => rest[j]!)))
  const middles = (k: number): Vec2[] => [...(mastAt === undefined ? [] : [mastAt]), ...grouped(k).map((g) => meanOf(g.map((i) => mids[i]!)))]
  while (count + own > ZONES.least && tourOf(given.way.airfield.radio, middles(count), given.way.town.at) > ZONES.tourMetres) count--
  const zonesPens = grouped(count)
    .sort((a, b) => distance(meanOf(a.map((i) => mids[i]!)), doorAt) - distance(meanOf(b.map((i) => mids[i]!)), doorAt) || a[0]! - b[0]!)
  if (mastAt !== undefined) zonesPens.unshift(byHeart.sort((a, b) => a - b))
  if (one) {
    zonesPens.splice(0, zonesPens.length, pens.map((_, i) => i))
  }

  // The sensors' boxes go, and every pen's fence stands while the places are chosen (a gate's outside, a mast's foot).
  const noBoxes = given.geometry.colliders.filter((c) => !c.id.startsWith('relay:'))
  const bare: BreachLevel = { ...given, geometry: { ...given.geometry, colliders: noBoxes } }
  const nav = levelNav(bare)
  const door = regionAt(nav, doorAt)
  // The heart's houses are stood only after the gates are chosen, so what of them is in a body's way is looked at here: a pen's keepers' gate opened into the crates at the end of the house of nests (island 1088, 2026-12-27).
  const inTheHouses = builtColliders(given.houses?.houses ?? []).filter((c) => c.band === undefined || (c.band.from < HEIGHTS.you.stand && c.band.to > HEIGHTS.step))
  // Nor do his yards, the halt and the arches have their bodies yet: a gate stood 1.2 m before a yard's wall, and nobody came in by it or got away (island 71 on squares, 2026-12-28).
  // Nor does the wall of the great gate, which is laid when all this stands: a gate whose way out it barred held whoever came up there (islands 194 and 43 on squares, 2026-12-28; oneNight.ts).
  const wall = given.heights === true ? townWall({ ...bare, geometry: { ...bare.geometry, colliders: [...noBoxes, ...inTheHouses] } }, park, silence === 'nobody') : []
  const solid: BreachLevel = { ...bare, geometry: { ...bare.geometry, colliders: [...noBoxes, ...inTheHouses, ...dayHouseBodies(park), ...wall] } }
  // So whether a gate's outside is come to is asked with all of these standing; and from inside the great gate, for in an area he comes to by road nobody comes out of the night's door, which may lie behind that wall
  // (island 3's safari, 2026-12-28: no place along any fence was come to from there, and each gate went where it was nearest to the hall).
  const { gate } = given.way.town, gateNav = levelNav(solid), gateDoor = regionAt(gateNav, wall.length === 0 ? doorAt : add(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres)))
  // The same is asked of a hall's door above the ground, a step before it: one stood ten metres outside its zone's own gate, and whoever came up by it was shut out of the zone (island 1097's stables on squares, 2026-12-31).
  // Of that ground alone: the wall and the gate's leaves stand in it, and what lies past the wall's back is come to (island 1088's stables).
  const comesTo = ({ before, into }: DoorPlace): boolean => walkable(gateNav, gateDoor, add(before, scale(into, -1)))

  // ---- what each pen holds
  const packAt = (p: LevelPack): Vec2 => p.at ?? cellCentreWorld(p.cell, m)
  const grounds = given.packs.filter((p) => isHunter(p.species) && p.truce !== true && p.den === undefined && p.cause.kind === 'ground')
  const mayTake = Math.floor(grounds.length / 2)
  const taken = new Set<PackId>()
  const choiceOf = (i: number): PenChoice => {
    const animal = pens[i]!
    const near = (a: LevelPack, b: LevelPack): number => distance(packAt(a), mids[i]!) - distance(packAt(b), mids[i]!) || a.id - b.id
    return {
      animal,
      pen: park.pens.find((x) => x.id === animal.pen)!,
      own: given.packs.filter((p) => (p.cause.kind === 'fence' || p.cause.kind === 'stun') && p.cause.pen === animal.pen).sort(near),
      near: taken.size >= mayTake ? [] : grounds.filter((p) => !taken.has(p.id)).sort(near),
      big: given.bigOne?.pen === animal.pen,
      ...(given.packs.some((p) => p.den === animal.pen) ? { breaker: true as const } : {}),
      ...(park.own?.tunnels?.some((x) => x.pen === animal.pen) === true ? { glass: true as const } : {}),
      ...(given.houses?.gates[animal.pen] === undefined ? {} : { given: given.houses.gates[animal.pen]!.hold }),
    }
  }

  const packs = new Map<PackId, LevelPack>(given.packs.map((p) => [p.id, p]))
  const animals = new Map<PenId, LevelAnimal>(given.animals.map((a) => [a.pen, a]))
  const penCellsAll = new Set(given.animals.flatMap((a) => a.cells))
  const masts = new Set<SiteCell>(), doorsTaken: Vec2[] = []
  let nextPack = Math.max(-1, ...given.packs.map((p) => p.id as number)) + 1
  let nextPen = Math.max(99, ...park.pens.map((p) => p.id as number)) + 1
  const rooms: ZoneRoom[] = []
  const moved = new Set<PackId>()

  /**
   * The night of a stall of the heart: what sleeps or eats in it, or nothing where the park has none to put there. `alone`: there is no other way out of the hall, and no pair eats in it: they stood between him and the one door,
   * and whoever had no rounds left stayed below (the lodge of a safari with no pen, 2026-12-28).
   */
  const stallNight = (s: HeartStall, alone: boolean): PenNight => {
    const mount = brought.get(s)
    const pack = s.who === 'mount' || alone ? undefined : given.packs.filter((p) => isHunter(p.species) && p.truce !== true && p.den === undefined && !taken.has(p.id) && !moved.has(p.id) && distance(packAt(p), s.bed) <= HEART_ZONE.pairMetres)
      .sort((a, b) => (a.species === 'velociraptor' ? 0 : 1) - (b.species === 'velociraptor' ? 0 : 1) || distance(packAt(a), s.bed) - distance(packAt(b), s.bed) || a.id - b.id)[0]
    // With nothing to put in it, it stands shut and empty: whoever tries its door finds straw.
    const hold: PenHold = mount === undefined && pack === undefined ? 'kept' : s.who === 'eaters' ? 'feeding' : 'asleep'
    const keeps = hold === 'kept' ? undefined : keptInStall(s, pack?.id ?? null, mount?.species ?? pack?.species, ownWay !== undefined && s === stalls[0] ? s.hatch : undefined)
    if (pack !== undefined && keeps !== undefined) {
      packs.set(pack.id, { ...pack, behaviour: 'feeding', cell: cellOfWorld(s.bed, m) ?? pack.cell, at: s.bed })
      taken.add(pack.id)
      moved.add(pack.id)
    }
    if (mount !== undefined) {
      const { patrol: _p, night: _n, ...own } = mount
      animals.set(mount.pen, { ...own, state: 'held' })
    }
    const missed = s.who === 'mount' && mount === undefined ? missedFrom(given, s, m) : null
    return {
      pen: mount?.pen ?? (nextPen++ as PenId), hold, stall: s.box, fence: 'whole', bed: s.bed,
      ...(mount !== undefined ? { whose: { pen: mount.pen, out: false } } : missed !== null ? { whose: { pen: missed, out: true } } : {}),
      gate: { at: s.gate, facing: yawTo(s.gate, add(s.gate, s.out)), inside: add(s.gate, scale(s.out, -KEEPER_GATE.stepMetres)), outside: add(s.gate, scale(s.out, KEEPER_GATE.stepMetres)) },
      ...(keeps === undefined ? {} : { keeps }),
      ...(keeps === undefined || keeps.pack === null ? {} : { holder: { pack: keeps.pack, ring: keeps.ring, roundSeconds: keeps.roundSeconds } }),
    }
  }

  /** The small door in a pen's big gate, by which one goes in to an animal whose own way in is a round door; where that has no room, a gate in its fence (`elsewhere`). */
  const frontOf = (pen: PenState, elsewhere: () => PenNight['gate']): PenNight['gate'] =>
    smallDoor(mainGate(gateInside(park, pen), m), (p) => solid.geometry.colliders.every((x) => !x.blocksMove || x.id.startsWith(`fence:${pen.id}:`) || x.id.startsWith(`gate:${pen.id}:`) || signedDistance(x.shape, p).distance > 0.4)) ?? elsewhere()

  /**
   * The pen of an animal that stands in the zone's house tonight, where a tunnel comes up in it: empty, and its round door a door like every other. The stall goes by that pen's number, and till 2027-01-01 the pen had no entry of its own: its door had no leaf and no wheel, and the ground
   * shut it all the same ("he looks out into the open and is stopped by nothing": islands 6 and 9). After the stalls, so that whoever asks for the animal by its pen's number finds it where it is.
   */
  const vacantNight = (animal: LevelAnimal): readonly PenNight[] => {
    const round = park.laid?.penDoors?.find((d) => d.pen === animal.pen && d.lies === 'in the pen'), pen = park.pens.find((p) => p.id === animal.pen)
    if (round === undefined || pen === undefined) return []
    const big = mainGate(gateInside(park, pen), m)
    return [{ pen: animal.pen, hold: 'kept', vacant: true, gate: roundDoor(round), comesUp: true, front: frontOf(pen, () => fenceGate(solid, gateNav, gateDoor, penSquare(animal.cells, m), undefined, big, { min: big.at, max: big.at }, hall !== undefined, pen.lane, struck?.get(pen.id))), fence: 'whole' }]
  }

  const { laid } = park, shut = shutBy(park), opens = new Set<number>((laid?.penDoors ?? []).flatMap((d) => (d.lies === 'in the pen' && d.on !== null ? [d.on] : [])))
  // Those that a pen's round door opens on. Into one that goes from yard to yard alone nobody comes from above, for its arches are down: a hall whose door was in that had no way in (islands 1006 and 1015, 2026-12-30).
  const nets = netsOf(laid?.tunnels ?? []).filter((net) => net.some((s) => opens.has(s.cell))), tunnels = nets.flat(), yards = (laid?.houses ?? []).filter((h) => h.what === 'yard')
  for (const group of zonesPens) {
    const z = rooms.length
    const heart = z === 0 && mastAt !== undefined
    const mean = heart ? mastAt : meanOf([...group.map((i) => mids[i]!), ...(one ? stalls.map((s) => s.bed) : [])])
    // R402: a hall with a way of its own lies as far from that as the way is to be long.
    const mouth = ownWay === undefined ? undefined : stalls[0]!.hatch, off = mouth === undefined ? 0 : distance(mean, mouth), [least, most] = ownWay === undefined ? [0, Infinity] : WAY_LAID.reach[ownWay], reach = Math.max(least, Math.min(most, off))
    const middle = mouth === undefined || off < 1 || reach === off ? mean : add(mouth, scale(sub(mean, mouth), reach / off))
    const stands = heart ? [{ at: mastAt, cell: cellOfWorld(mastAt, m)! }] : mastsOf(bare as BreachLevel & { readonly way: WayLevel }, nav, door, middle, penCellsAll, masts, mouth === undefined ? 1 : WAY_LAID.tries)
    // R402: of the places near there the one from which its own way comes out as long as it is to be, with that way laid before all others.
    const mast = mouth === undefined ? stands[0] : [...stands].map((s) => ({ s, off: ownOff(plan, s.at, mouth, WAY_LAID.long[ownWay!]) })).reduce<{ s: (typeof stands)[number]; off: number } | undefined>((a, b) => (a === undefined || b.off < a.off - 1 ? b : a), undefined)?.s
    if (mast === undefined) return null
    masts.add(mast.cell)
    // And over the high land's hall the house of its shaft is stood later (R402): four walls of bars and no gate, with a pen's keepers' gate opening into them (island 1020, 2026-12-27). Round, for which way that hall faces is not known yet.
    const standing: BreachLevel = !cable ? solid : { ...solid, geometry: { ...solid.geometry, colliders: [...solid.geometry.colliders, { id: 'line:shaft', shape: { kind: 'circle', center: mast.at, radius: Math.abs(BASIN.z) + LIFT.shaft.half * Math.SQRT2 }, blocksMove: true, blocksSight: false }] } }
    // The one door of the hall (the coordinating session, 2026-12-29): in the wall of his tunnel at the yard nearest the middle of the pens, and the hall behind it; where he has back areas alone, in that yard's own house; where he has
    // no yard, at the foot of the mast. A hall that lies by its house, or under its cable, stays there. Every net of his tunnels that its door is not in has one of its own, in the square nearest the hall, and a passage from there.
    const fixed = mouth !== undefined || cable, near = <T,>(of: readonly T[], at: (x: T) => Vec2, to: Vec2): T | undefined => [...of].sort((a, b) => distance(at(a), to) - distance(at(b), to))[0], doorSquares = new Set((laid?.penDoors ?? []).map((d) => d.on))
    const centreOf = (s: TunnelSquare): Vec2 => cellCentreWorld(s.cell, m), toPens = sub(mean, mast.at), away: Vec2 = Math.abs(toPens.x) > Math.abs(toPens.z) ? { x: toPens.x > 0 ? 1 : -1, z: 0 } : { x: 0, z: toPens.z > 0 ? 1 : -1 }
    const atYard = near(tunnels.filter((s) => s.mouth === true), centreOf, mean), houses = [...yards].sort((a, b) => distance(a.at, mean) - distance(b.at, mean))
    // Clear of a hall that lies where it lies: its stair came up in the middle of the room (island 1004's high land with back areas alone, 2026-12-30).
    const wide = Math.max(...Object.values(halfFacing(plan, 0))), apart = STAIR + PASSAGE + wide, sidesOfIt = [away, scale(away, -1), { x: away.z, z: away.x }, { x: -away.z, z: -away.x }].map((into) => atMast(add(mast.at, scale(into, -apart)), into))
    // On the site, and in no pen: beside the high land's hall it stood past the site's edge (island 54), and its next side lay in a sunk pen whose fence was down.
    const open = (p: Vec2): boolean => { const c = cellOfWorld(p, m); return c !== null && !penCellsAll.has(c) }
    const stoodAt = (d: DoorPlace): boolean => open(d.before) && [d.at, d.before].every((p) => solid.geometry.colliders.every((c) => !c.blocksMove || signedDistance(c.shape, p).distance > 1)), beside = (): DoorPlace | null => near(houses.flatMap((h) => { const d = inYard(standing, laid!, h, m, comesTo); return d === null || distance(foot(d), mast.at) < wide * Math.SQRT2 + PASSAGE / 2 || distance(d.at, mast.at) > YARD_NEAR ? [] : [d] }), (d) => d.at, mast.at) ?? sidesOfIt.find((d) => stoodAt(d) && comesTo(d)) ?? (cable ? sidesOfIt.find(stoodAt) ?? sidesOfIt[0]! : null)
    // The stables' has its own way, the feed stall, and where he has back areas alone it was the only one: whoever was met there had no other, and was hurt 2.65 times a visit against 1.76 (2026-12-30). It has a second door: at a yard near its hall, else on a side of that; none where he comes to none of them.
    // The nest under the hatchery and the nets of the aviary stay the only way there. The hall under the cable always has a door, for a night without a cable.
    const by: DoorPlace | null = fixed ? (tunnels.length > 0 || (mouth !== undefined && ownWay !== 'feed') ? null : beside()) : atYard !== undefined ? inTunnel(laid!, atYard, m, mean, shut) : houses.map((h) => inYard(standing, laid!, h, m, comesTo)).find((d) => d !== null && doorsTaken.every((p) => distance(p, d.at) > DOORS_APART)) ?? atMast(mast.at, away)
    if (by !== null) doorsTaken.push(by.at)
    const heartDoor: DoorPlace | null = mouth === undefined ? null : ((s: HeartStall): DoorPlace => { const front = s.faces ?? scale(sub(s.gate, s.hatch), 1 / Math.max(1e-6, distance(s.gate, s.hatch))); return { at: s.hatch, into: scale(front, -1), before: add(s.hatch, scale(front, 1.3)) } })(stalls[0]!)
    const others = (at: Vec2, comes: (to: Vec2) => boolean = () => true): readonly DoorPlace[] => nets.filter((net) => fixed || !net.some((s) => s === atYard)).flatMap((net) => {
      // The nearest whose stair comes down outside the hall, for one that lies by its house may lie beside his tunnel, or under it; and from which a passage `comes` to it.
      const free = net.filter((q) => !doorSquares.has(q.cell)), doors = (free.length > 0 ? free : net.slice(0, 1)).sort((a, b) => distance(centreOf(a), at) - distance(centreOf(b), at)).map((s) => inTunnel(laid!, s, m, at, shut))
      const clear = doors.filter((x) => { const to = sub(foot(x), at); return Math.max(Math.abs(to.x), Math.abs(to.z)) > wide + 2 }), d = clear.find((x) => comes(foot(x))) ?? clear[0] ?? doors[0]
      return d === undefined ? [] : [d]
    })
    const faces = hall === undefined ? undefined : fixed ? hallFaces(plan, mast.at, () => [...(mouth === undefined ? [] : [mouth]), ...(by === null ? others(mast.at) : [by]).map(foot)], mouth === undefined ? undefined : { mouth, want: WAY_LAID.long[ownWay!], nth: 0 }) : yawTo(by!.before, by!.at)
    const half = halfFacing(plan, faces ?? 0), centre = fixed ? mast.at : behindDoor(by!, half), roomBox: Bounds = { min: sub(centre, half), max: add(centre, half) }
    // Its first is its own, by its house, or the one straight on from it: whatever the rest have to go round for that.
    // One behind the wall its terminal stands against was led back through the hall (island 3's safari on its day 24, 2026-12-30).
    const walls = faces === undefined ? { own: 0 } : doorsOf(plan, faces, 0), comes = (to: Vec2): boolean => faults(roomBox, [to], tunnelsOf(roomBox, [to], walls)).of.length === 0
    const places = [...(by === null ? [] : [by]), ...(fixed && by !== null ? [] : others(centre, comes))], passages = tunnelsOf(roomBox, [...(mouth === undefined ? [] : [mouth]), ...places.map(foot)], walls)
    const ways: HallWay[] = [...(heartDoor === null ? [] : [{ ...wayBy(nextPen++ as PenId, heartDoor, passages[0]!), at: mouth!, own: ownWay! }]), ...places.map((d, i) => wayBy(nextPen++ as PenId, d, passages[i + (heartDoor === null ? 0 : 1)]!))]
    const choices = group.map(choiceOf)
    const holds = holdsOf(choices, given.seed, z, late, group.map((i) => distance(mids[i]!, given.way.town.gate.at)), mayTake - taken.size)
    const nights = group.map((i, k): PenNight => {
      const c = choices[k]!
      const hold = holds[k]!
      const sq = squares[i]!
      const { animal } = c
      const role = SPECIES[animal.species].breach.role.kind
      const round = laid?.penDoors?.find((d) => d.pen === c.pen.id && d.lies === 'in the pen'), gate = round === undefined ? fenceGate(standing, gateNav, gateDoor, sq, given.houses?.gates[c.pen.id], mainGate(gateInside(park, c.pen), m), roomBox, hall !== undefined, c.pen.lane, struck?.get(c.pen.id)) : roundDoor(round)
      // The ground just inside it, by which its animals lie and eat.
      const step = clampTo(add(gate.at, scale(sub(gate.inside, gate.at), (round === undefined ? ROOM.hatchInsetMetres : 4) / KEEPER_GATE.stepMetres)), shrink(sq, ROOM.hatchInsetMetres))
      const broken = hold === 'out' && (c.big || (role === 'large' && animal.state === 'loose'))
      const glass = park.own?.tunnels?.find((x) => x.pen === animal.pen)?.path
      // The pair that keeps it, or eats in it; a hunter held today as one exhibit is a pair as every pen of its kind is.
      let pack: LevelPack | undefined
      if (isHunter(animal.species) && (hold === 'held' || hold === 'asleep')) {
        pack = c.own[0] ?? { id: nextPack++ as PackId, cell: animal.cells[0]!, species: animal.species as PackSpecies, behaviour: 'feeding', strength: SPECIES[animal.species].breach.strength, count: 2, cause: { kind: 'fence', pen: animal.pen } }
      } else if (hold === 'feeding') {
        pack = given.packs.find((p) => p.den === animal.pen) ?? choiceOf(i).near[0]
        if (pack === undefined) throw new Error(`zones: no pair to feed in pen ${animal.pen}`)
        taken.add(pack.id)
      }
      const keeps = hold === 'held' || hold === 'asleep' || hold === 'feeding' ? keptIn(sq, step, gate.at, pack?.id ?? null, hold, glass) : undefined
      if (pack !== undefined && keeps !== undefined) {
        const { truce: _t, den: _d, ...rest } = pack
        packs.set(pack.id, { ...rest, behaviour: 'feeding', cell: cellOfWorld(keeps.at, m) ?? animal.cells[0]!, at: keeps.at, ...(hold === 'feeding' ? { den: animal.pen } : {}) })
        moved.add(pack.id)
      }
      const { patrol: _p, night: _n, ...own } = animal
      if ((role === 'large' || role === 'gentle') && (hold === 'held' || hold === 'asleep')) animals.set(animal.pen, { ...own, state: 'held' })
      else if (isHunter(animal.species) && animal.state === 'held') animals.set(animal.pen, { ...own, state: 'loose' })
      else if (hold === 'feeding' && role === 'flock') animals.set(animal.pen, { ...own, state: 'loose', night: 'den' })
      else if (hold === 'kept') animals.set(animal.pen, { ...own, state: 'loose' })
      return {
        pen: animal.pen, hold, gate, ...(round === undefined ? {} : { comesUp: true as const }), ...(round === undefined || broken ? {} : { front: frontOf(c.pen, () => fenceGate(standing, gateNav, gateDoor, sq, undefined, mainGate(gateInside(park, c.pen), m), roomBox, hall !== undefined, c.pen.lane, struck?.get(c.pen.id))) }), fence: broken ? 'broken' : 'whole',
        ...(broken ? {} : { bed: keeps?.at ?? bedIn(sq, step, gate.at, glass) }),
        ...(keeps === undefined ? {} : { keeps }),
        ...(keeps === undefined || keeps.pack === null ? {} : { holder: { pack: keeps.pack, ring: keeps.ring, roundSeconds: keeps.roundSeconds } }),
      }
    })
    if (heart || one) nights.push(...stalls.map((s) => stallNight(s, group.length + stalls.length === 1)), ...[...brought.values()].flatMap(vacantNight))
    const zoneSquares = [...group.map((i) => squares[i]!), ...(heart || one ? [...stalls.map((s) => s.box), shrink({ min: mast.at, max: mast.at }, -6)] : [])]
    const zone: Bounds = { min: { x: Math.min(...zoneSquares.map((s) => s.min.x)), z: Math.min(...zoneSquares.map((s) => s.min.z)) }, max: { x: Math.max(...zoneSquares.map((s) => s.max.x)), z: Math.max(...zoneSquares.map((s) => s.max.z)) } }
    rooms.push({
      zone, room: { at: centre, half }, mast: cable ? mastAside(bare, nav, door, mast) : mast, lever: faces === undefined ? leverOf(centre, ways.map((h) => h.mouth)) : { at: add(centre, scale(forward(faces), (Math.abs(forward(faces).x) > 0.5 ? half.x : half.z) - ROOM.leverOffWallMetres)), facing: faces },
      ways, pens: nights, job: z as RelayId, ...(hall === undefined ? {} : { hall }), ...(later === undefined ? {} : { plan: later }), ...(wears === undefined ? {} : { wears }), ...(silence === undefined ? {} : { silence }),
    })
  }

  // ---- the fences: whole pens as built with their keeper's gates; a broken one as today's night left it
  const whole = rooms.flatMap((r) => r.pens.filter((h) => h.fence === 'whole' && h.stall === undefined))
  const wholePens = new Set(whole.map((h) => h.pen as number))
  const kept = noBoxes.filter((c) => {
    const [kind, pen] = c.id.split(':')
    return !((kind === 'fence' || kind === 'gate') && wholePens.has(Number(pen)))
  })
  const stands = (id: string, center: Vec2, radius: number): Collider => ({ id, shape: { kind: 'circle', center, radius }, blocksMove: true, blocksSight: false })
  // At a mast that has a door down the low house over its stair stands round it.
  const things = rooms.flatMap((r, z) => [stands(`mast:${z}`, r.mast.at, ROOM.mastBodyMetres)])
  const colliders = [...kept, ...zoneFences({ park, level: given }, { pens: whole }), ...things]

  // ---- any other pack that fed inside a whole pen goes out of it, to the nearest open cell outside every pen
  const wholeCells = new Set(given.animals.filter((a) => wholePens.has(a.pen as number)).flatMap((a) => a.cells))
  for (const pack of given.packs) {
    if (moved.has(pack.id) || !wholeCells.has(pack.cell)) continue
    const from = packAt(pack)
    const to = given.grid
      .map((kind, c) => ({ kind, cell: c as SiteCell }))
      .filter(({ kind, cell }) => (kind === 'open' || kind === 'path' || kind === 'forest') && !penCellsAll.has(cell) && !masts.has(cell) && cell !== given.door)
      .sort((a, b) => distance(cellCentreWorld(a.cell, m), from) - distance(cellCentreWorld(b.cell, m), from) || a.cell - b.cell)[0]!.cell
    const { at: _at, den: _den, truce: _truce, ...rest } = pack
    packs.set(pack.id, { ...rest, ...(pack.truce === true && pack.den === undefined ? { truce: true as const } : {}), cell: to })
  }

  // ---- the ground of each large animal: none for one held; a gentle one its own pen; the rest never inside a whole pen
  const territories = given.territories.flatMap((t): { pen: PenId; cells: readonly SiteCell[] }[] => {
    const h = rooms.flatMap((r) => r.pens).find((x) => x.pen === t.pen)
    if (h?.keeps !== undefined) return []
    if (h?.hold === 'kept') return []
    return [{ ...t, cells: t.cells.filter((c) => !wholeCells.has(c)) }]
  })
  for (const h of rooms.flatMap((r) => r.pens)) {
    // A stall that stands empty is no pen, and has no animal.
    const a = animals.get(h.pen)
    if (a !== undefined && h.hold === 'kept' && h.vacant !== true && SPECIES[a.species].breach.role.kind === 'gentle') territories.push({ pen: h.pen, cells: a.cells })
  }

  // ---- the jobs: one a zone, its all-clear; each walk lamp a sensor lit is the nearest zone's now
  const lamps = given.relays.flatMap((r) => r.lamps)
  const nearestZone = (c: SiteCell): number => rooms.reduce((best, r, z) => (distance(cellCentreWorld(c, m), r.mast.at) < distance(cellCentreWorld(c, m), rooms[best]!.mast.at) ? z : best), 0)
  const relays = rooms.map((r, z): LevelRelay => ({ id: r.job, cell: r.mast.cell, view: null, pen: null, kind: 'moment', zone: z, box: r.mast.at, lamps: lamps.filter((c) => nearestZone(c) === z) }))
  const stations = given.stations.map((s) => {
    const { poweredBy: _p, ...rest } = s
    return rest
  })
  return {
    ...given,
    rooms,
    relays,
    doorRelays: relays.map((r) => r.id),
    stations,
    tour: { ...given.tour, waypoints: [...given.tour.waypoints.filter((w) => !('relay' in w)), ...relays.map((r) => ({ relay: r.id }))] },
    animals: given.animals.map((a) => animals.get(a.pen)!),
    packs: [...packs.values()].sort((a, b) => a.id - b.id),
    territories,
    geometry: { ...given.geometry, colliders },
  }
}
