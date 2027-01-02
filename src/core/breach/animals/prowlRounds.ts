/**
 * Unit `breach-animals`. R231 (2026-12-22): the rounds of the one night's pairs (src/contract/prowl.ts), laid once from the
 * level as it stands, whatever built it. A pen's own pair walks inside its fence. Where a place was laid by hand (the houses)
 * its rounds come with it as stops (`GivenRound`), walked by the nearest free pairs. The rest are laid by rule: each pair's places
 * are what the ground near its post has (a bridge, a ramp's head, a drinking place, a kiosk, a pen's front, a bend), joined by
 * the ways a body of its build walks over the net (src/core/ground/ways.ts), over a bridge, up a stream or through a door, so
 * a round passes where a player wants to pass and can be learnt by watching it once. Nothing is drawn at random.
 */
import type { Actor } from '../../../contract/breach.ts'
import type { PackId, SiteCell } from '../../../contract/ids.ts'
import type { BreachLevel, LevelPack } from '../../../contract/level.ts'
import type { GivenRound, Habit, PairMind, ProwlLevel, ProwlPlace, ProwlRound } from '../../../contract/prowl.ts'
import type { ParkState } from '../../../contract/park.ts'
import { HEIGHTS } from '../../data/ground.ts'
import { LEG_GATE } from '../../data/journey.ts'
import { PROWLERS } from '../../data/prowl.ts'
import { PEN_WAYS } from '../../data/room.ts'
import { SITE } from '../../data/scale.ts'
import { cellCentreWorld, cellX, cellY } from '../../ids.ts'
import { shapeBounds } from '../../geom/shapes.ts'
import { add, distance, forward, scale, sub, type Spot, type Vec2 } from '../../geom/vec2.ts'
import * as exact from '../../geom/exactMath.ts'
import { fitOf, HUNTER, openNear, PERSON, reached, wayBetween, type Gait, type Way } from '../../ground/ways.ts'
import { groundAt } from '../../ground/world.ts'
import { alongWay, boxesOf, offBox } from '../../land/ground.ts'
import { penSquare } from '../roomPlace.ts'
import { huntsBySight } from '../sight.ts'
import { doorRelaysOf } from '../power.ts'
import { inArea } from '../../../level/built.ts'

/** The round of `pack`, if it prowls (R231); asked of a pair's mind, the one it is on now (R431). */
export function roundOf(level: Pick<BreachLevel, 'prowl'>, of: PackId | null | Pick<PairMind, 'pack' | 'on'>): ProwlRound | undefined {
  if (of === null) return undefined
  const id = typeof of === 'object' ? of.on ?? of.pack : of
  return level.prowl?.rounds.find((r) => r.pack === id) ?? level.prowl?.open?.find((r) => r.pack === id)
}

/** The yaw that faces from `a` to `b` (as Actor.facing; `+ 0`: no -0 in the state). */
export const yawOf = (a: Vec2, b: Vec2): number => (a.x === b.x && a.z === b.z ? 0 : exact.atan2(-(b.x - a.x), -(b.z - a.z)) + 0)

/** How a pair walks its round: as wide and tall as it is, by the ways, down a ramp and not off an edge. */
const strolls = (pack: Pick<LevelPack, 'species'>): Gait => ({ fit: fitOf(pack.species), bounds: false, ways: true })

export const wayMetres = (way: readonly Vec2[]): number => way.reduce((t, p, i) => (i === 0 ? 0 : t + distance(way[i - 1]!, p)), 0)

/** The length of a closed ring. */
const ringMetres = (ring: readonly Vec2[]): number => ring.reduce((t, p, i) => t + distance(p, ring[(i + 1) % ring.length]!), 0)

/** The metres along a closed ring of its point nearest `p`, a floor's height off counted four times over. */
export function nearestAlong(ring: readonly Spot[], p: Spot): number {
  let best = 0
  let bestD = Infinity
  let walked = 0
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!
    const b = ring[(i + 1) % ring.length]!
    const ab = sub(b, a)
    const l2 = ab.x * ab.x + ab.z * ab.z
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * ab.x + (p.z - a.z) * ab.z) / l2))
    const d = distance(p, add(a, scale(ab, t))) + 4 * Math.abs(a.y + (b.y - a.y) * t - p.y)
    if (d < bestD) [best, bestD] = [walked + Math.sqrt(l2) * t, d]
    walked += Math.sqrt(l2)
  }
  return best
}

/** The point `s` metres along a closed ring (any `s`, either way round). */
function alongRing(ring: readonly Spot[], total: number, s: number): Spot {
  let left = total === 0 ? 0 : ((s % total) + total) % total
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!
    const b = ring[(i + 1) % ring.length]!
    const d = distance(a, b)
    if (left <= d) {
      const t = d === 0 ? 0 : left / d
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t }
    }
    left -= d
  }
  return ring[0]!
}

/** Where the `i`-th of a pair walks when the first is `along` metres down its round. */
export const slotOf = (round: ProwlRound, along: number, i: number): Spot => alongRing(round.ring, round.metres, along - i * PROWLERS.round.gapMetres)

/** Its pace on its round. */
export const paceOf = (round: ProwlRound): number => round.pace ?? PROWLERS.round.pace

type Why = ProwlPlace['why']
interface Place {
  readonly at: Spot
  readonly why: Why
  /** What it stops at there, when it is a thing with a middle; or the way it looks from there, where the place says. */
  readonly of?: Vec2
  readonly faces?: number
}

/** Whole things that stand on the ground (every piece of one id before its `#`), by their outer box, no smaller than a crate nor larger than a hut. */
function thingsOf(level: BreachLevel): readonly { readonly mid: Vec2; readonly half: number }[] {
  const boxes = new Map<string, { min: { x: number; z: number }; max: { x: number; z: number } }>()
  for (const c of level.geometry.colliders) {
    if (!c.blocksMove || !(c.blocksSight || c.band !== undefined) || /^(site|water|fence|groundFence|gate|trunk|glass|body:trunk|body:post|body:pole)/.test(c.id)) continue
    const key = c.id.split('#')[0] as string
    const b = shapeBounds(c.shape)
    const was = boxes.get(key)
    boxes.set(key, was === undefined ? { min: { ...b.min }, max: { ...b.max } } : { min: { x: Math.min(was.min.x, b.min.x), z: Math.min(was.min.z, b.min.z) }, max: { x: Math.max(was.max.x, b.max.x), z: Math.max(was.max.z, b.max.z) } })
  }
  return [...boxes.values()].map((b) => ({ mid: { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 }, half: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 })).filter((t) => t.half >= 0.9 && t.half <= 9)
}

/** Every place on the level a round may stop at, where it is on the plan and the height of the ground there; none on ground laid by hand, whose rounds come with it. */
function placesOf(level: BreachLevel, park: Pick<ParkState, 'views'>): Place[] {
  const m = level.cellWorldMetres
  const out: Place[] = []
  const put = (at: Vec2, why: Why, more: Pick<Place, 'of' | 'faces'> = {}, y = groundAt(level, at)): void => {
    if (!inArea(level, at)) out.push({ at: { ...at, y }, why, ...more })
  }
  for (const t of thingsOf(level)) for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) put({ x: t.mid.x + dx * (t.half + 2.2), z: t.mid.z + dz * (t.half + 2.2) }, 'thing', { of: t.mid })
  for (const v of park.views) {
    const cell = v.cells[0]
    const pen = level.animals.find((a) => a.pen === v.pen)
    if (cell === undefined || pen === undefined) continue
    const at = cellCentreWorld(cell, m)
    const near = [...pen.cells].map((c) => cellCentreWorld(c, m)).sort((a, b) => distance(a, at) - distance(b, at))[0]
    put(at, 'pen', near === undefined ? {} : { of: near })
  }
  // A pen's corners and the middles of its sides, a few metres off its fence.
  for (const a of level.animals) {
    if (a.cells.length === 0) continue
    const { min, max } = penSquare(a.cells, m)
    const mid = { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }
    for (const x of [min.x - 3.5, mid.x, max.x + 3.5]) for (const z of [min.z - 3.5, mid.z, max.z + 3.5]) if (x !== mid.x || z !== mid.z) put({ x, z }, 'fence', { of: mid })
  }
  if (level.land === undefined) {
    for (const c of level.geometry.colliders) {
      if (!c.id.startsWith('water:') || c.shape.kind !== 'box') continue
      const { min, max } = c.shape
      for (let x = min.x + m / 2; x < max.x; x += m) for (const z of [min.z - 2.4, max.z + 2.4]) put({ x, z }, 'water', { of: { x, z: (min.z + max.z) / 2 } })
      for (const x of [min.x - 2.4, max.x + 2.4]) put({ x, z: (min.z + max.z) / 2 }, 'water', { of: { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 } })
    }
    const paved = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < SITE.width && y < SITE.height && level.grid[y * SITE.width + x] === 'path'
    level.grid.forEach((kind, i) => {
      if (kind !== 'path') return
      const [x, y] = [cellX(i as SiteCell), cellY(i as SiteCell)]
      const [w, e, n, s] = [paved(x - 1, y), paved(x + 1, y), paved(x, y - 1), paved(x, y + 1)]
      // A bend, a fork or an end: anything but the middle of a straight stretch or of a paved field.
      if ((w && e && !n && !s) || (n && s && !w && !e) || (w && e && n && s)) return
      put(cellCentreWorld(i as SiteCell, m), 'bend')
    })
  } else onTheLand(level.land, put)
  for (const id of doorRelaysOf(level)) {
    const r = level.relays.find((x) => x.id === id)
    if (r === undefined) continue
    const f = r.facing ?? 0
    // In front of the box, where the hand that works it stands, a few metres off; a keeper room's mast from beside its foot.
    put({ x: r.box.x + exact.sin(f) * 5.5, z: r.box.z + exact.cos(f) * 5.5 }, 'sensor', { of: r.box })
  }
  return out
}

/** What the land has to stop at: what its placer named, the middle of each bridge, the head of each ramp and stair out of a cut, the streams, and where one way meets another. */
function onTheLand(land: NonNullable<BreachLevel['land']>, put: (at: Vec2, why: Why, more?: Pick<Place, 'of' | 'faces'>, y?: number) => void): void {
  for (const s of land.stops) put(s.at, s.why, s.faces === undefined ? {} : { faces: s.faces })
  for (const c of land.crossings) put({ x: (c.a.x + c.b.x) / 2, z: (c.a.z + c.b.z) / 2 }, 'bridge', {}, c.upper)
  const flat = land.ways.filter((w) => w.kind === 'walk' || w.kind === 'track'), boxes = boxesOf(flat)
  for (const w of land.ways) {
    const ends = [w.at[0]!, w.at[w.at.length - 1]!]
    if (w.kind === 'road' || w.kind === 'steps') for (const [x, z, y] of ends) if (y > -0.5) put({ x, z }, 'ramp')
    if (w.kind === 'stream') w.at.forEach(([x, z, y], i) => i % 2 === 1 && put({ x, z }, 'water', {}, y))
    if ((w.kind === 'walk' && w.arm !== true) || w.kind === 'track') for (const [x, z] of ends) if (flat.some((o, i) => o !== w && !offBox(boxes, i, x, z, o.half + 1) && alongWay(o, x, z).d < o.half + 1)) put({ x, z }, 'bend')
  }
}

/** The way it stands at `at`: on along the way it came, or, where that looks into the thing it stopped at, its back to that. */
function facesFrom(at: Vec2, came: Vec2, of: Vec2 | undefined, said: number | undefined): number {
  if (said !== undefined) return said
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
function chosen(spots: readonly Place[], home: Vec2): readonly (readonly Place[])[] {
  const [least, most] = PROWLERS.round.legMetres as [number, number]
  // The rarer kinds first, so a bend of the walk does not stand in for the sensor or the pen beside it.
  const rank: readonly Why[] = ['sensor', 'bridge', 'ramp', 'look', 'yard', 'pen', 'water', 'thing', 'bend', 'fence', 'way', 'home']
  const near: Place[] = []
  for (const s of [...spots].sort((a, b) => rank.indexOf(a.why) - rank.indexOf(b.why) || distance(a.at, home) - distance(b.at, home))) {
    if (near.filter((x) => x.why === s.why).length < 8 && !near.some((x) => distance(x.at, s.at) < 8)) near.push(s)
  }
  const out: { readonly places: readonly Place[]; readonly score: number }[] = []
  const fits = (a: Place, b: Place): boolean => {
    const d = distance(a.at, b.at)
    return d >= least && d <= most
  }
  const score = (places: readonly Place[]): number => {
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
function byAngle(spots: readonly Place[]): readonly Place[] {
  const mid = scale(spots.reduce((t, s) => add(t, s.at), { x: 0, z: 0 }), 1 / spots.length)
  return [...spots].sort((a, b) => exact.atan2(a.at.z - mid.z, a.at.x - mid.x) - exact.atan2(b.at.z - mid.z, b.at.x - mid.x))
}

/** How much longer than the straight line a leg may be: on the plan the way round is a detour, over the land every way winds. */
const winds = (level: BreachLevel): readonly [number, number] => (level.land === undefined ? [1.45, 3] : [1.8, 6])

/** Seconds at a place, fixed by whose it is. */
const standsFor = (pack: PackId, i: number): number => {
  const [least, most] = PROWLERS.round.standSeconds as [number, number]
  return Math.round((least + (most - least) * share((pack as number) * 7 + i)) * 2) / 2
}

/** The ways found between two places of a level, by the gait: the rounds that are tried for a pair have most of their legs in common. */
const legs = new WeakMap<BreachLevel, Map<string, Map<Spot, Map<Spot, Way | null>>>>()
function legOf(level: BreachLevel, g: Gait, a: Spot, b: Spot): Way | null {
  const under = <K extends object | string, V>(m: Map<K, V>, k: K, make: () => V): V => { let v = m.get(k); if (v === undefined) m.set(k, (v = make())); return v }
  let of = legs.get(level)
  if (of === undefined) legs.set(level, (of = new Map()))
  const from = under(under(of, `${g.fit}${g.bounds}${g.drops}${g.ways}`, () => new Map<Spot, Map<Spot, Way | null>>()), a, () => new Map<Spot, Way | null>())
  if (!from.has(b)) from.set(b, wayBetween(level, g, a, b, 40000))
  return from.get(b)!
}

/** The ring through `at`, in order and closed, by the ways between; null where a leg cannot be walked. */
function joined(level: BreachLevel, g: Gait, at: readonly Spot[], fits: (way: readonly Spot[], a: Spot, b: Spot) => boolean = () => true): { readonly ring: readonly Spot[]; readonly along: readonly number[]; readonly came: readonly Spot[] } | null {
  const ring: Spot[] = []
  const along: number[] = []
  const lasts: Spot[] = []
  let metres = 0
  for (let i = 0; i < at.length; i++) {
    const [a, b] = [at[i]!, at[(i + 1) % at.length]!]
    const way = legOf(level, g, a, b)
    if (way === null || !way.there || way.at.length < 2 || !fits(way.at, a, b)) return null
    along.push(metres)
    // The way it comes to the next place from: the last turn before it.
    lasts.push(way.at[way.at.length - 2]!)
    ring.push(...way.at.slice(0, -1))
    metres += way.metres
  }
  return { ring, along, came: at.map((_, i) => lasts[(i + lasts.length - 1) % lasts.length]!) }
}

/** The round through `places` over the net, or null where a leg goes a long way round or by the door. */
function laid(level: BreachLevel, pack: LevelPack, home: Spot, places: readonly Place[], keepOff: (p: Vec2) => boolean): ProwlRound | null {
  const [times, more] = winds(level)
  const way = joined(level, strolls(pack), places.map((p) => p.at), (w, a, b) => wayMetres(w) <= distance(a, b) * times + more && !w.some(keepOff))
  if (way === null) return null
  return {
    pack: pack.id, habit: 'rounds', home, ring: way.ring, metres: ringMetres(way.ring),
    places: places.map((p, i): ProwlPlace => ({ at: p.at, faces: facesFrom(p.at, way.came[i]!, p.of, p.faces), seconds: standsFor(pack.id, i), along: way.along[i]!, why: p.why })),
  }
}

/** A round laid by hand, for the pair that walks it; null where what stands on his ground bars it: then that pair has a round by rule like any other (2026-12-28: a night over his stables that could not be laid at all). */
function given(level: BreachLevel, pack: LevelPack, r: GivenRound): ProwlRound | null {
  const way = joined(level, { fit: fitOf(pack.species), bounds: false }, r.stops.map((s) => s.at))
  if (way === null) return null
  return {
    pack: pack.id, habit: 'rounds', home: r.stops[0]!.at, ring: way.ring, metres: ringMetres(way.ring),
    places: r.stops.flatMap((s, i): ProwlPlace[] => (s.wait === 0 ? [] : [{ at: s.at, faces: s.looks[0] ?? yawOf(way.came[i]!, s.at), ...(s.looks.length > 0 ? { looks: s.looks } : {}), seconds: s.wait, along: way.along[i]!, why: 'house' }])),
  }
}

/**
 * A round laid through houses, for a pair too big for their doors: before each of its stops, on open ground, as near as such a one gets, looking in at it; null
 * where that leaves no round to walk.
 */
function outside(level: BreachLevel, pack: LevelPack, r: GivenRound, among: Uint8Array, keepOff: (p: Vec2) => boolean): ProwlRound | null {
  const spots: Place[] = []
  for (const s of r.stops) {
    const at = openNear(level, fitOf(pack.species), { x: s.at.x, z: s.at.z, y: groundAt(level, s.at) }, PROWLERS.round.outsideMetres, among)
    if (at === null || keepOff(at) || spots.some((p) => distance(p.at, at) < 10)) continue
    spots.push({ at, why: 'house', ...(distance(at, s.at) > 1 ? { of: s.at } : s.looks.length > 0 ? { faces: s.looks[0]! } : {}) })
  }
  if (spots.length < 2) return null
  const places = byAngle(spots), way = joined(level, { fit: fitOf(pack.species), bounds: false }, places.map((p) => p.at))
  if (way === null || way.ring.some(keepOff)) return null
  return {
    pack: pack.id, habit: 'rounds', home: places[0]!.at, ring: way.ring, metres: ringMetres(way.ring),
    places: places.map((p, i): ProwlPlace => ({ at: p.at, faces: facesFrom(p.at, way.came[i]!, p.of, p.faces), seconds: standsFor(pack.id, i), along: way.along[i]!, why: p.why })),
  }
}

/** The pairs that spend the night in a pen: round inside its fence with a stop at each corner; or asleep, or at a kill, until something wakes them. */
function penned(level: BreachLevel): ProwlRound[] {
  return (level.rooms ?? []).flatMap((r, zone) => r.pens.flatMap((h, hatch): ProwlRound[] => {
    const keeps = h.keeps
    if (keeps === undefined || keeps.pack === null) return []
    // Round what stands in the pen: its own hatch lies on the line between two corners as often as not, and held a pair a minute at a time.
    const kind = level.packs.find((p) => p.id === keeps.pack)!.species
    const corners = keeps.ring.map((p, k): Spot => (keeps.over?.includes(k) === true ? null : openNear(level, fitOf(kind), { ...p, y: groundAt(level, p) }, 4)) ?? { ...p, y: groundAt(level, p) })
    const way = joined(level, HUNTER(kind), corners)
    const ring = way?.ring ?? corners
    let straight = 0
    // It stops at its corners, and not on a grate.
    const places = corners.flatMap((at, k): ProwlPlace[] => {
      const place: ProwlPlace = { at, faces: yawOf(way?.came[k] ?? corners[(k + corners.length - 1) % corners.length]!, at), seconds: PEN_WAYS.pair.stopSeconds, along: way?.along[k] ?? straight, why: 'fence' }
      straight += distance(at, corners[(k + 1) % corners.length]!)
      return keeps.over?.includes(k) === true ? [] : [place]
    })
    return [{
      pack: keeps.pack, habit: h.hold === 'asleep' ? 'sleeps' : h.hold === 'feeding' ? 'feeds' : 'rounds', home: { ...keeps.at, y: groundAt(level, keeps.at) },
      ring, metres: ringMetres(ring), places, pace: PEN_WAYS.pair.pace, pen: { zone, n: hatch },
    }]
  }))
}

/**
 * The ways this night walks: from where it begins to each place the map rings, and on between them (the airfield, the town's
 * gate, the keeper rooms), as a person walks them. A round is laid where it matters to whoever has to get by.
 */
function nightWays(level: BreachLevel): readonly (readonly Spot[])[] {
  const way = level.way
  if (way === undefined) return []
  const on = (p: Vec2): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) })
  const from = on(way.checkpoint.back?.at ?? way.checkpoint.desk)
  const jobs = doorRelaysOf(level).flatMap((id) => level.relays.filter((r) => r.id === id).map((r) => on(r.box)))
  const rung = [on(way.airfield.radio), on(way.town.at)]
  const legs: (readonly [Spot, Spot])[] = [[from, rung[0]!], [from, rung[1]!], [rung[0]!, rung[1]!]]
  // Each job from the nearest other places: how a player who has found one goes on to the next.
  for (const s of jobs) for (const to of [...jobs, ...rung].filter((p) => p !== s).sort((x, y) => distance(x, s) - distance(y, s)).slice(0, 2)) legs.push([s, to])
  return legs.flatMap(([a, b]) => {
    const found = wayBetween(level, { ...PERSON, ways: true }, a, b)
    return found === null || !found.there ? [] : [found.at]
  })
}

/** A place every `metres` down the ways themselves: open ground a round may turn at where there is nothing to stop at. */
function alongWays(level: BreachLevel, ways: readonly (readonly Spot[])[], metres: number): Place[] {
  const out: Place[] = []
  for (const way of ways) {
    let left = metres
    for (let i = 1; i < way.length; i++) {
      const [a, b] = [way[i - 1]!, way[i]!]
      const d = distance(a, b)
      let at = left
      for (; at <= d; at += metres) {
        const p = add(a, scale(sub(b, a), at / d))
        if (!inArea(level, p)) out.push({ at: { ...p, y: a.y + ((b.y - a.y) * at) / d }, why: 'way' })
      }
      left = at - d
    }
  }
  return out
}

/** Where on the night's ways a pair ought to be: a spot every so many metres of each, none near the start, one another or on ground laid by hand. */
function posts(level: BreachLevel, ways: readonly (readonly Spot[])[], quiet: readonly Vec2[]): readonly Spot[] {
  const P = PROWLERS.round
  const out: Spot[] = []
  const take = (p: Spot): void => {
    if (!inArea(level, p) && quiet.every((q) => distance(p, q) >= P.firstMetres) && out.every((o) => distance(p, o) >= P.everyMetres * 0.72)) out.push(p)
  }
  // The jobs first: each is a place someone has to come to.
  for (const id of doorRelaysOf(level)) for (const r of level.relays) if (r.id === id) take({ ...r.box, y: groundAt(level, r.box) })
  for (const way of ways) {
    let walked = 0
    let next = P.firstMetres
    for (let i = 1; i < way.length; i++) {
      const [a, b] = [way[i - 1]!, way[i]!]
      const d = distance(a, b)
      while (d > 0 && walked + d >= next) {
        const t = (next - walked) / d
        take({ ...add(a, scale(sub(b, a), t)), y: a.y + (b.y - a.y) * t })
        next += 12
      }
      walked += d
    }
  }
  return out
}

/** R231: every prowling pair's round, or where it eats or sleeps. The truce's pair keeps its own rules. */
export function prowlLevelOf(level: BreachLevel, park: Pick<ParkState, 'views'>): { readonly prowl: ProwlLevel; readonly packs: readonly LevelPack[] } {
  const P = PROWLERS.round
  const m = level.cellWorldMetres
  const door = cellCentreWorld(level.door, m)
  const quiet = [door, ...(level.way === undefined ? [] : [level.way.checkpoint.desk, ...(level.way.checkpoint.back ? [level.way.checkpoint.back.at] : [])])]
  const stations = level.stations.map((s) => cellCentreWorld(s.cell, m))
  const homeOf = (p: LevelPack): Spot => {
    const at = p.at ?? cellCentreWorld(p.cell, m)
    return { ...at, y: groundAt(level, at) }
  }
  const kept = penned(level)
  const inPens = new Set(kept.map((r) => r.pack))
  const pairs = level.packs.filter((p) => huntsBySight(p.species) && !inPens.has(p.id) && p.truce !== true)
  const byDoor = (p: Vec2): boolean => quiet.some((q) => distance(p, q) < P.doorMetres - 8)
  const free = new Set(pairs)
  const nearestFree = (at: Vec2, metres: number, fits: (p: LevelPack) => boolean = () => true): LevelPack | undefined =>
    [...free].filter((p) => fits(p) && distance(homeOf(p), at) <= metres).sort((a, b) => distance(homeOf(a), at) - distance(homeOf(b), at) || a.id - b.id)[0]
  const rounds: ProwlRound[] = [...kept]
  const moved = new Map<PackId, LevelPack>()
  const taken: Vec2[] = []
  const settle = (pack: LevelPack, habit: Habit, at: Spot): void => {
    if (distance(at, homeOf(pack)) > 0.01) moved.set(pack.id, { ...pack, at: { x: at.x, z: at.z } })
    taken.push(at)
    rounds.push({ pack: pack.id, habit, home: at, ring: [], metres: 0, places: [] })
  }
  // ---- the rounds that came with ground laid by hand, each to the nearest free pair of its build
  const parted: LevelPack[] = [], unwalked: GivenRound[] = [], through: LevelPack[] = []
  for (const r of level.houses?.rounds ?? []) {
    // One laid in the open for what is too big for a door is walked by any pair where the park has none so big.
    const at = r.stops[0]!.at
    const pack = nearestFree(at, Infinity, (p) => fitOf(p.species) === r.fit) ?? (r.fit === 'big' ? nearestFree(at, Infinity) : undefined)
    if (pack === undefined) { unwalked.push(r); continue }
    const round = given(level, pack, r)
    if (round === null) continue
    free.delete(pack)
    through.push(pack)
    rounds.push(round)
  }
  // R369: where one pair walks a place it is empty for a minute at a time, and where none fits its doors, all night (a player of dilophosaurs alone: his barns and his
  // nest houses). Such a round is walked outside the walls it was laid in, by the nearest pair that has none, which looks in where the others would have stood.
  // In an area he comes to by road that is a few steps inside its gate, and not the middle of the square that has the gate: that lay behind the wall the gate stands in as often as not, and 81 of 517 pairs on 24 islands ate and slept in the
  // walled yard, where neither he nor they got to the other (newcomers B and C, 2027-01-02; from 2026-12-27, when the gate had its wall).
  const gate = level.byRoad === true ? level.way?.town.gate : undefined, comesIn = gate === undefined ? door : add(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres)), start: Spot = { ...comesIn, y: groundAt(level, comesIn) }
  // What each size gets to from there, the big one's only where there is a big one: a flood of the whole site.
  const floods = new Map<'small' | 'big', Uint8Array>()
  const from = (fit: 'small' | 'big'): Uint8Array => {
    let flood = floods.get(fit)
    if (flood === undefined) floods.set(fit, (flood = reached(level, { fit, bounds: true }, start)))
    return flood
  }
  for (const r of [...unwalked]) {
    if (through.length >= P.through.enough || (through.length >= P.through.least && free.size <= P.through.leaves)) break
    const pack = nearestFree(r.stops[0]!.at, Infinity), round = pack === undefined ? null : outside(level, pack, r, from(fitOf(pack.species) as 'small' | 'big'), byDoor)
    if (pack === undefined || round === null) continue
    unwalked.splice(unwalked.indexOf(r), 1)
    free.delete(pack)
    through.push(pack)
    taken.push(...round.places.map((p) => p.at))
    rounds.push(round)
  }
  // Where there are not two pairs for it, a pair goes about singly, each of the two on a round of its own; where there is none, one of a pair that is kept in a pen has
  // got out of it.
  const whole = (p: LevelPack): boolean => p.count > 1 && !parted.some((q) => q.id === p.id)
  while (through.length < P.through.least && unwalked.length > 0) {
    const penOf = level.packs.filter((p) => inPens.has(p.id) && huntsBySight(p.species))
    const found = [...through, ...penOf].filter(whole).flatMap((p) => { const r = unwalked.find((x) => x.fit === fitOf(p.species)); return r === undefined ? [] : [{ p, r }] })[0]
    if (found === undefined) break
    const { p, r } = found, { den: _den, at: _at, ...own } = p, stop = r.stops[0]!.at
    const who = (from: number, to: number): Pick<LevelPack, 'who'> => (p.who === undefined ? {} : { who: p.who.slice(from, to) })
    const one: LevelPack = { ...own, ...who(p.count - 1, p.count), id: (Math.max(...level.packs.map((x) => x.id as number), ...parted.map((x) => x.id as number)) + 1) as PackId, count: 1, at: { x: stop.x, z: stop.z } }
    unwalked.splice(unwalked.indexOf(r), 1)
    const round = given(level, one, r)
    if (round === null) continue
    parted.push({ ...p, count: p.count - 1, ...who(0, p.count - 1) }, one)
    through.push(one)
    rounds.push(round)
  }
  for (const at of level.houses?.feeds ?? []) {
    const pack = nearestFree(at, Infinity, (p) => fitOf(p.species) === 'small' && p.count > 0)
    if (pack === undefined) continue
    free.delete(pack)
    settle(pack, 'feeds', at)
  }
  // ---- the rest by rule
  const ways = nightWays(level)
  const all = [...placesOf(level, park), ...alongWays(level, ways, 14)]
  const openTo = (fit: 'small' | 'big'): Place[] => all.flatMap((s): Place[] => {
    const at = openNear(level, fit, s.at, 3, from(fit))
    return at === null || quiet.some((q) => distance(at, q) < P.doorMetres) || stations.some((q) => distance(at, q) < P.stationMetres) ? [] : [{ ...s, at }]
  })
  const opens = new Map<'small' | 'big', Place[]>()
  // Each post on the night's ways is held by the pair that lives nearest it; the others stay where they live.
  const held: { readonly pack: LevelPack; readonly home: Spot; readonly on: boolean }[] = []
  for (const post of posts(level, ways, quiet)) {
    const pack = nearestFree(post, P.postMetres)
    if (pack === undefined) continue
    free.delete(pack)
    held.push({ pack, home: post, on: true })
  }
  for (const pack of [...free].sort((a, b) => a.id - b.id)) held.push({ pack, home: homeOf(pack), on: false })
  held.forEach(({ pack, home, on }, n) => {
    const fit = fitOf(pack.species) as 'small' | 'big'
    const open = opens.get(fit) ?? openTo(fit)
    opens.set(fit, open)
    /** Eating or asleep near `home`, a few metres off the way, out of sight of where the night begins. */
    const still = (habit: Habit): void => {
      const near = quiet.some((q) => distance(home, q) < P.doorMetres)
      const off = openNear(level, fit, home, 2, from(fit)) === null || inArea(level, home)
      const spots = on || near || off ? open.filter((s) => (near || off || distance(s.at, home) >= 5) && taken.every((t) => distance(t, s.at) >= P.apartMetres)) : []
      settle(pack, habit, [...spots].sort((a, b) => distance(a.at, home) - distance(b.at, home))[0]?.at ?? home)
    }
    // R431: nobody eats or sleeps where nobody is yet: whoever comes there walks its round.
    const turn = pack.count === 0 ? -1 : n % PROWLERS.habits.of
    if (PROWLERS.habits.eats.includes(turn) || quiet.some((q) => distance(home, q) < P.doorMetres)) return still('feeds')
    if (PROWLERS.habits.sleeps.includes(turn)) return still('sleeps')
    const spots = [...open, { at: openNear(level, fit, home, 3, from(fit)) ?? home, why: 'home' as const }].filter((s) => distance(s.at, home) <= P.reachMetres && taken.every((t) => distance(t, s.at) >= P.apartMetres))
    for (const places of chosen(spots, home)) {
      const round = laid(level, pack, home, places, byDoor)
      if (round === null) continue
      rounds.push(round)
      taken.push(...round.places.map((p) => p.at))
      return
    }
    still('feeds')
  })
  const nobody = new Map(level.packs.flatMap((p) => (p.count === 0 ? [[p.id, fitOf(p.species) as 'small' | 'big'] as const] : []))), all_ = rounds.sort((a, b) => a.pack - b.pack)
  const open = all_.flatMap((r) => { const fit = nobody.get(r.pack); return fit === undefined || r.habit !== 'rounds' || r.pen !== undefined ? [] : [{ ...r, fit }] })
  return { prowl: { rounds: all_.filter((r) => !nobody.has(r.pack)), ...(nobody.size === 0 ? {} : { open }) }, packs: [...level.packs.filter((p) => p.count > 0).map((p) => { const part = parted.find((x) => x.id === p.id), now = moved.get(p.id) ?? p; return part === undefined ? now : { ...now, count: part.count, ...(part.who === undefined ? {} : { who: part.who }) } }), ...parted.filter((p) => !level.packs.some((x) => x.id === p.id))] }
}

/** The same for a night whose last ways are paved (LandWay.rest): chosen on it as it stands without them (`bare`), so that no pair has another round for a doorstep, and set on the heights it has with them. */
export function prowlAsOn(bare: BreachLevel, level: BreachLevel, park: Pick<ParkState, 'views'>): ReturnType<typeof prowlLevelOf> {
  const { prowl, packs } = prowlLevelOf(bare, park)
  // What stands on the ground stands on it now; what is on a bridge or a floor stays there.
  const on = <T extends Spot>(p: T): T => { const was = groundAt(bare, p); return Math.abs(p.y - was) > HEIGHTS.step ? p : { ...p, y: p.y + groundAt(level, p) - was } }
  const round = <T extends ProwlRound>(r: T): T => ({ ...r, home: on(r.home), ring: r.ring.map(on), places: r.places.map((p) => ({ ...p, at: on(p.at) })) })
  return { prowl: { ...prowl, rounds: prowl.rounds.map(round), ...(prowl.open === undefined ? {} : { open: prowl.open.map(round) }) }, packs }
}

/** How far along its round a pair starts the night: anywhere on it, fixed by its number. */
export const startAlong = (round: ProwlRound): number => round.metres * share(round.pack as number)

/** Where the `i`-th of a pair on its round stands as the night begins, or with the first of them `along` it. */
export function prowlStart(round: ProwlRound, i: number, along = startAlong(round)): Pick<Actor, 'at' | 'facing' | 'feet'> {
  const at = slotOf(round, along, i)
  return { at: { x: at.x, z: at.z }, feet: at.y, facing: yawOf(at, slotOf(round, along + 1, i)) }
}
