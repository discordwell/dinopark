/**
 * Unit `breach-animals`. R231 (2026-12-22): the rounds of the map's night's pairs (src/contract/prowl.ts), laid once from the
 * level as it stands, whatever built it: each pair's places are what the ground near its home has (a kiosk or a jeep, a pen's
 * front, the water's edge, a path's bend, a sensor), joined by the shortest ways over the walking grid, so a round passes
 * where a player wants to pass and can be learnt by watching it once. The level draws nothing at random.
 */
import type { Actor } from '../../../contract/breach.ts'
import type { PackId, SiteCell } from '../../../contract/ids.ts'
import type { BreachLevel, LevelPack } from '../../../contract/level.ts'
import type { Habit, ProwlLevel, ProwlPlace, ProwlRound } from '../../../contract/prowl.ts'
import type { ParkState } from '../../../contract/park.ts'
import { levelNav } from '../../../level/geometry.ts'
import { PROWLERS } from '../../data/prowl.ts'
import { SITE } from '../../data/scale.ts'
import { cellCentreWorld, cellX, cellY } from '../../ids.ts'
import { findPath, type NavGrid } from '../../geom/nav.ts'
import { shapeBounds } from '../../geom/shapes.ts'
import { add, distance, scale, sub, type Vec2 } from '../../geom/vec2.ts'
import * as exact from '../../geom/exactMath.ts'
import { canHide } from '../hiding.ts'
import { alongRing, holderOf, penSquare, ringLength } from '../roomPlace.ts'
import { huntsBySight } from '../sight.ts'
import { doorRelaysOf } from '../power.ts'
import { openNear } from '../way.ts'

/** The round of `pack`, if it prowls (R231). */
export const roundOf = (level: Pick<BreachLevel, 'prowl'>, pack: PackId | null): ProwlRound | undefined =>
  pack === null ? undefined : level.prowl?.rounds.find((r) => r.pack === pack)

/** The yaw that faces from `a` to `b` (as Actor.facing; `+ 0`: no -0 in the state). */
export const yawOf = (a: Vec2, b: Vec2): number => (a.x === b.x && a.z === b.z ? 0 : exact.atan2(-(b.x - a.x), -(b.z - a.z)) + 0)

/** The way from `from` to `to` over the walking grid, looked for in the square about the two and then over the whole; null where none joins them. */
export function wayBetween(level: BreachLevel, from: Vec2, to: Vec2, margin = 24): Vec2[] | null {
  const nav = levelNav(level)
  return findPath(windowOf(nav, from, to, margin), from, to) ?? findPath(nav, from, to)
}

/** The walking grid's square about two points, `margin` metres past them: the same cells, so a way found in it is a way. */
function windowOf(nav: NavGrid, a: Vec2, b: Vec2, margin: number): NavGrid {
  const s = nav.cellSize
  const i0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - margin - nav.origin.x) / s))
  const j0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - margin - nav.origin.z) / s))
  const i1 = Math.min(nav.cols - 1, Math.floor((Math.max(a.x, b.x) + margin - nav.origin.x) / s))
  const j1 = Math.min(nav.rows - 1, Math.floor((Math.max(a.z, b.z) + margin - nav.origin.z) / s))
  const cols = Math.max(1, i1 - i0 + 1)
  const rows = Math.max(1, j1 - j0 + 1)
  const blocked = new Uint8Array(cols * rows)
  const region = new Int32Array(cols * rows)
  for (let j = 0; j < rows; j++) {
    const from = (j0 + j) * nav.cols + i0
    blocked.set(nav.blocked.subarray(from, from + cols), j * cols)
    region.set(nav.region.subarray(from, from + cols), j * cols)
  }
  return { origin: { x: nav.origin.x + i0 * s, z: nav.origin.z + j0 * s }, cellSize: s, cols, rows, blocked, region }
}

export const wayMetres = (way: readonly Vec2[]): number => way.reduce((t, p, i) => (i === 0 ? 0 : t + distance(way[i - 1]!, p)), 0)

/** The metres along a closed ring of its point nearest `p`. */
export function nearestAlong(ring: readonly Vec2[], p: Vec2): number {
  let best = 0
  let bestD = Infinity
  let walked = 0
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!
    const b = ring[(i + 1) % ring.length]!
    const ab = sub(b, a)
    const l2 = ab.x * ab.x + ab.z * ab.z
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * ab.x + (p.z - a.z) * ab.z) / l2))
    const d = distance(p, add(a, scale(ab, t)))
    if (d < bestD) [best, bestD] = [walked + Math.sqrt(l2) * t, d]
    walked += Math.sqrt(l2)
  }
  return best
}

/** Where the `i`-th of a pair walks when the first is `along` metres down its round. */
export const slotOf = (round: ProwlRound, along: number, i: number): Vec2 => alongRing(round.ring, along - i * PROWLERS.round.gapMetres)

type Why = ProwlPlace['why']
interface Spot {
  readonly at: Vec2
  readonly why: Why
  /** What it stops at there, when it is a thing with a middle. */
  readonly of?: Vec2
}

/** Whole things that stand on the ground (every piece of one id before its `#`), by their outer box, no smaller than a crate nor larger than a hut. */
function thingsOf(level: BreachLevel): readonly { readonly mid: Vec2; readonly half: number }[] {
  const boxes = new Map<string, { min: { x: number; z: number }; max: { x: number; z: number } }>()
  for (const c of level.geometry.colliders) {
    if (!c.blocksMove || !canHide(c) || /^(site|water|fence|groundFence|gate|trunk|glass|body:trunk|body:post|body:pole)/.test(c.id)) continue
    const key = c.id.split('#')[0] as string
    const b = shapeBounds(c.shape)
    const was = boxes.get(key)
    boxes.set(key, was === undefined ? { min: { ...b.min }, max: { ...b.max } } : { min: { x: Math.min(was.min.x, b.min.x), z: Math.min(was.min.z, b.min.z) }, max: { x: Math.max(was.max.x, b.max.x), z: Math.max(was.max.z, b.max.z) } })
  }
  return [...boxes.values()].map((b) => ({ mid: { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 }, half: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 })).filter((t) => t.half >= 0.9 && t.half <= 9)
}

/** Every place on the level a round may stop at. */
function spotsOf(level: BreachLevel, park: Pick<ParkState, 'views'>): Spot[] {
  const m = level.cellWorldMetres
  const out: Spot[] = []
  for (const t of thingsOf(level)) for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) out.push({ at: { x: t.mid.x + dx * (t.half + 2.2), z: t.mid.z + dz * (t.half + 2.2) }, why: 'thing', of: t.mid })
  for (const v of park.views) {
    const cell = v.cells[0]
    const pen = level.animals.find((a) => a.pen === v.pen)
    if (cell === undefined || pen === undefined) continue
    const at = cellCentreWorld(cell, m)
    const near = [...pen.cells].map((c) => cellCentreWorld(c, m)).sort((a, b) => distance(a, at) - distance(b, at))[0]
    out.push({ at, why: 'pen', ...(near === undefined ? {} : { of: near }) })
  }
  // A pen's corners and the middles of its sides, a few metres off its fence.
  for (const a of level.animals) {
    if (a.cells.length === 0) continue
    const { min, max } = penSquare(a.cells, m)
    const mid = { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }
    for (const x of [min.x - 3.5, mid.x, max.x + 3.5]) for (const z of [min.z - 3.5, mid.z, max.z + 3.5]) if (x !== mid.x || z !== mid.z) out.push({ at: { x, z }, why: 'fence', of: mid })
  }
  for (const c of level.geometry.colliders) {
    if (!c.id.startsWith('water:') || c.shape.kind !== 'box') continue
    const { min, max } = c.shape
    for (let x = min.x + m / 2; x < max.x; x += m) for (const z of [min.z - 2.4, max.z + 2.4]) out.push({ at: { x, z }, why: 'water', of: { x, z: (min.z + max.z) / 2 } })
    for (const x of [min.x - 2.4, max.x + 2.4]) out.push({ at: { x, z: (min.z + max.z) / 2 }, why: 'water', of: { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 } })
  }
  const paved = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < SITE.width && y < SITE.height && level.grid[y * SITE.width + x] === 'path'
  level.grid.forEach((kind, i) => {
    if (kind !== 'path') return
    const [x, y] = [cellX(i as SiteCell), cellY(i as SiteCell)]
    const [w, e, n, s] = [paved(x - 1, y), paved(x + 1, y), paved(x, y - 1), paved(x, y + 1)]
    // A bend, a fork or an end: anything but the middle of a straight stretch or of a paved field.
    if ((w && e && !n && !s) || (n && s && !w && !e) || (w && e && n && s)) return
    out.push({ at: cellCentreWorld(i as SiteCell, m), why: 'bend' })
  })
  for (const id of doorRelaysOf(level)) {
    const r = level.relays.find((x) => x.id === id)
    if (r === undefined) continue
    const f = r.facing ?? 0
    // In front of the box, where the hand that works it stands, a few metres off.
    out.push({ at: { x: r.box.x + exact.sin(f) * 5.5, z: r.box.z + exact.cos(f) * 5.5 }, why: 'sensor', of: r.box })
  }
  return out
}

/** The way it stands at `at`: on along the way it came, or, where that looks into the thing it stopped at, its back to that. */
function facesFrom(at: Vec2, came: Vec2, of: Vec2 | undefined): number {
  const on = yawOf(came, at)
  if (of === undefined || distance(at, of) < 0.5) return on
  const into = yawOf(at, of)
  const off = exact.atan2(exact.sin(on - into), exact.cos(on - into))
  if (Math.abs(off) >= (80 * Math.PI) / 180) return on
  const away = into + (off < 0 ? -1 : 1) * ((100 * Math.PI) / 180)
  return exact.atan2(exact.sin(away), exact.cos(away)) + 0
}

/** A number in [0, 1) fixed by `n` (a hash, not the dice). */
const share = (n: number): number => (Math.imul(n + 1, 0x9e3779b1) >>> 0) / 4294967296

/** Three or four of `spots` that make a round about `home`: legs neither too short nor too long, places of different kinds, a sensor if there is one. */
function chosen(spots: readonly Spot[], home: Vec2): readonly (readonly Spot[])[] {
  const [least, most] = PROWLERS.round.legMetres as [number, number]
  // The rarer kinds first, so a bend of the walk does not stand in for the sensor or the pen beside it.
  const rank: readonly Why[] = ['sensor', 'pen', 'water', 'thing', 'bend', 'fence', 'way', 'home']
  const near: Spot[] = []
  for (const s of [...spots].sort((a, b) => rank.indexOf(a.why) - rank.indexOf(b.why) || distance(a.at, home) - distance(b.at, home))) {
    if (near.filter((x) => x.why === s.why).length < 8 && !near.some((x) => distance(x.at, s.at) < 8)) near.push(s)
  }
  const out: { readonly places: readonly Spot[]; readonly score: number }[] = []
  const fits = (a: Spot, b: Spot): boolean => {
    const d = distance(a.at, b.at)
    return d >= least && d <= most
  }
  const score = (places: readonly Spot[]): number => {
    const kinds = new Set(places.map((p) => p.why)).size
    const round = places.reduce((t, p, i) => t + distance(p.at, places[(i + 1) % places.length]!.at), 0)
    const away = places.reduce((t, p) => t + distance(p.at, home), 0) / places.length
    return kinds * 14 + (places.some((p) => p.why === 'sensor') ? 22 : 0) + (places.length === 4 ? 8 : 0) - Math.abs(round - 100) * 0.35 - away * 0.3
  }
  for (let i = 0; i < near.length; i++) {
    for (let j = i + 1; j < near.length; j++) {
      const [a, b] = [near[i]!, near[j]!]
      if (!fits(a, b)) continue
      for (let k = j + 1; k < near.length; k++) {
        const c = near[k]!
        if (!fits(b, c) || !fits(c, a)) continue
        // Not three in a line: the way back is another way.
        const area = Math.abs((b.at.x - a.at.x) * (c.at.z - a.at.z) - (b.at.z - a.at.z) * (c.at.x - a.at.x)) / 2
        if (area < 70) continue
        out.push({ places: [a, b, c], score: score([a, b, c]) })
        for (let l = k + 1; l < near.length; l++) {
          const d = near[l]!
          const ring = byAngle([a, b, c, d])
          if (ring.every((p, x) => fits(p, ring[(x + 1) % 4]!))) out.push({ places: ring, score: score(ring) })
        }
      }
    }
  }
  return out.sort((x, y) => y.score - x.score).slice(0, 60).map((x) => x.places)
}

/** Spots in their order round their middle. */
function byAngle(spots: readonly Spot[]): readonly Spot[] {
  const mid = scale(spots.reduce((t, s) => add(t, s.at), { x: 0, z: 0 }), 1 / spots.length)
  return [...spots].sort((a, b) => exact.atan2(a.at.z - mid.z, a.at.x - mid.x) - exact.atan2(b.at.z - mid.z, b.at.x - mid.x))
}

/** The round through `places` over the walking grid, or null where a leg goes a long way round or by the door. */
function laid(level: BreachLevel, pack: LevelPack, home: Vec2, places: readonly Spot[], keepOff: (p: Vec2) => boolean): ProwlRound | null {
  const ring: Vec2[] = []
  const stops: { along: number; spot: Spot; came: Vec2 }[] = []
  let metres = 0
  const lasts: Vec2[] = []
  for (let i = 0; i < places.length; i++) {
    const [a, b] = [places[i]!, places[(i + 1) % places.length]!]
    const way = wayBetween(level, a.at, b.at, 16)
    if (way === null || way.length < 2) return null
    const long = wayMetres(way)
    if (long > distance(a.at, b.at) * 1.45 + 3 || way.some(keepOff)) return null
    stops.push({ along: metres, spot: { ...a, at: way[0]! }, came: a.at })
    // The way it comes to the next place from: the last turn before it.
    lasts.push(way[way.length - 2]!)
    ring.push(...way.slice(0, -1))
    metres += long
  }
  stops.forEach((s, i) => (s.came = lasts[(i + lasts.length - 1) % lasts.length]!))
  const [least, most] = PROWLERS.round.standSeconds as [number, number]
  return {
    pack: pack.id, habit: 'rounds', home, ring, metres: ringLength(ring),
    places: stops.map(({ along, spot, came }, i) => ({ at: spot.at, faces: facesFrom(spot.at, came, spot.of), seconds: Math.round((least + (most - least) * share((pack.id as number) * 7 + i)) * 2) / 2, along, why: spot.why })),
  }
}

/**
 * The ways this night walks: from where it begins to each place the map rings, and on between them (the airfield, the town's
 * gate, the sensors), over the walking grid. A round is laid where it matters to whoever has to get by.
 */
function nightWays(level: BreachLevel): readonly (readonly Vec2[])[] {
  const way = level.way
  if (way === undefined) return []
  const nav = levelNav(level)
  const from = way.checkpoint.back?.at ?? way.checkpoint.desk
  const sensors = doorRelaysOf(level).flatMap((id) => level.relays.filter((r) => r.id === id).map((r) => r.box))
  const rung = [way.airfield.radio, way.town.at]
  const legs: (readonly [Vec2, Vec2])[] = [[from, rung[0]!], [from, rung[1]!], [rung[0]!, rung[1]!]]
  // Each sensor from the nearest other places: how a player who has found one goes on to the next.
  for (const s of sensors) for (const to of [...sensors, ...rung].filter((p) => p !== s).sort((x, y) => distance(x, s) - distance(y, s)).slice(0, 2)) legs.push([s, to])
  return legs.flatMap(([a, b]) => {
    const found = findPath(nav, a, b)
    return found === null ? [] : [found]
  })
}

/** A spot every `metres` down the ways themselves: open ground a round may turn at where there is nothing to stop at. */
function along(ways: readonly (readonly Vec2[])[], metres: number): Spot[] {
  const out: Spot[] = []
  for (const way of ways) {
    let left = metres
    for (let i = 1; i < way.length; i++) {
      const [a, b] = [way[i - 1]!, way[i]!]
      const d = distance(a, b)
      let at = left
      for (; at <= d; at += metres) out.push({ at: add(a, scale(sub(b, a), at / d)), why: 'way' })
      left = at - d
    }
  }
  return out
}

/** Where on the night's ways a pair ought to be: a spot every so many metres of each, none near the start or one another. */
function posts(level: BreachLevel, ways: readonly (readonly Vec2[])[], quiet: readonly Vec2[]): readonly Vec2[] {
  const P = PROWLERS.round
  const out: Vec2[] = []
  const take = (p: Vec2): void => {
    if (quiet.every((q) => distance(p, q) >= P.firstMetres) && out.every((o) => distance(p, o) >= P.everyMetres * 0.72)) out.push(p)
  }
  // The sensors first: each is a place someone has to stand.
  for (const id of doorRelaysOf(level)) for (const r of level.relays) if (r.id === id) take(r.box)
  for (const way of ways) {
    let walked = 0
    let next = P.firstMetres
    for (let i = 1; i < way.length; i++) {
      const [a, b] = [way[i - 1]!, way[i]!]
      const d = distance(a, b)
      while (d > 0 && walked + d >= next) {
        take(add(a, scale(sub(b, a), (next - walked) / d)))
        next += 12
      }
      walked += d
    }
  }
  return out
}

/** R231: every prowling pair's round, or where it eats or sleeps. A room's held pair (lane/room) and the truce's pair keep their own rules. */
export function prowlLevelOf(level: BreachLevel, park: Pick<ParkState, 'views'>): { readonly prowl: ProwlLevel; readonly packs: readonly LevelPack[] } {
  const P = PROWLERS.round
  const m = level.cellWorldMetres
  const door = cellCentreWorld(level.door, m)
  const quiet = [door, ...(level.way === undefined ? [] : [level.way.checkpoint.desk, ...(level.way.checkpoint.back ? [level.way.checkpoint.back.at] : [])])]
  const stations = level.stations.map((s) => cellCentreWorld(s.cell, m))
  const homeOf = (p: LevelPack): Vec2 => p.at ?? cellCentreWorld(p.cell, m)
  const pairs = level.packs.filter((p) => huntsBySight(p.species) && holderOf(level, p.id) === undefined && p.truce !== true)
  const byDoor = (p: Vec2): boolean => quiet.some((q) => distance(p, q) < P.doorMetres - 8)
  const ways = nightWays(level)
  const open = [...spotsOf(level, park), ...along(ways, 14)].flatMap((s): Spot[] => {
    const at = openNear(level, s.at, 3, door)
    return at === null || quiet.some((q) => distance(at, q) < P.doorMetres) || stations.some((q) => distance(at, q) < P.stationMetres) ? [] : [{ ...s, at }]
  })
  // Each post on the night's ways is held by the pair that lives nearest it; the others stay where they live.
  const free = new Set(pairs)
  const held: { readonly pack: LevelPack; readonly home: Vec2; readonly on: boolean }[] = []
  for (const post of posts(level, ways, quiet)) {
    const pack = [...free].filter((p) => distance(homeOf(p), post) <= P.postMetres).sort((a, b) => distance(homeOf(a), post) - distance(homeOf(b), post) || a.id - b.id)[0]
    if (pack === undefined) continue
    free.delete(pack)
    held.push({ pack, home: post, on: true })
  }
  for (const pack of [...free].sort((a, b) => a.id - b.id)) held.push({ pack, home: homeOf(pack), on: false })
  const taken: Vec2[] = []
  const rounds: ProwlRound[] = []
  const moved = new Map<PackId, LevelPack>()
  held.forEach(({ pack, home, on }, n) => {
    /** Eating or asleep near `home`, a few metres off the way, out of sight of where the night begins. */
    const still = (habit: Habit): void => {
      const near = quiet.some((q) => distance(home, q) < P.doorMetres)
      const spots = on || near ? open.filter((s) => (near || distance(s.at, home) >= 5) && taken.every((t) => distance(t, s.at) >= P.apartMetres)) : []
      const at = [...spots].sort((a, b) => distance(a.at, home) - distance(b.at, home))[0]?.at ?? home
      if (distance(at, homeOf(pack)) > 0.01) moved.set(pack.id, { ...pack, at })
      taken.push(at)
      rounds.push({ pack: pack.id, habit, home: at, ring: [], metres: 0, places: [] })
    }
    const turn = n % PROWLERS.habits.of
    if (PROWLERS.habits.eats.includes(turn) || quiet.some((q) => distance(home, q) < P.doorMetres)) return still('feeds')
    if (PROWLERS.habits.sleeps.includes(turn)) return still('sleeps')
    const spots = [...open, { at: openNear(level, home, 3, door) ?? home, why: 'home' as const }].filter((s) => distance(s.at, home) <= P.reachMetres && taken.every((t) => distance(t, s.at) >= P.apartMetres))
    for (const places of chosen(spots, home)) {
      const round = laid(level, pack, home, places, byDoor)
      if (round === null) continue
      rounds.push(round)
      taken.push(...round.places.map((p) => p.at))
      return
    }
    still('feeds')
  })
  return { prowl: { rounds: rounds.sort((a, b) => a.pack - b.pack) }, packs: level.packs.map((p) => moved.get(p.id) ?? p) }
}

/** How far along its round a pair starts the night: anywhere on it, fixed by its number. */
export const startAlong = (round: ProwlRound): number => round.metres * share(round.pack as number)

/** Where the `i`-th of a prowling pair stands as the night begins, and what it is doing. */
export function prowlStart(round: ProwlRound, i: number): Pick<Actor, 'at' | 'facing'> {
  const along = startAlong(round)
  const at = slotOf(round, along, i)
  return { at, facing: yawOf(at, slotOf(round, along + 1, i)) }
}
