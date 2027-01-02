/**
 * Unit `breach-core`. The player's coasters as they stand at night (R326; notes/design/round-13/coaster-night.md): each from the track he laid by day
 * (`ParkState.coasters`): its rails, its station, the stair beside its first climb, what holds it up, and what of it is solid and what is
 * stood on. How its train runs is train.ts's. Nothing of it moves: a train is a number in the night's state, and never a solid; its gates keep him from it.
 *
 * Laid twice, as the gondolas are (cableways.ts): its footprints before the land, which goes round them, and the whole of it on the land that lies.
 */
import { onFoot } from './roomPlace.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { LandLevel } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Aloft, Bent, CoasterStop, CoasterWay, OwnCoaster, OwnFloor, OwnLevel, OwnTunnel, RailPlace } from '../../contract/ownPark.ts'
import type { ParkState } from '../../contract/park.ts'
import { COASTER_RUN, feetApart } from '../data/coaster.ts'
import { COASTER_RUNS, COASTER_STANDS as K, GLASS_STANDS } from '../data/ownNight.ts'
import { TUNNEL } from '../data/tunnel.ts'
import { collidersIn } from '../geom/colliders.ts'
import * as exact from '../geom/exactMath.ts'
import { signedDistance, type Collider, type Shape } from '../geom/shapes.ts'
import { add, distance, dot, normalize, scale, sub, type Bounds, type Spot, type Vec2 } from '../geom/vec2.ts'
import { groundAt, worldOf } from '../ground/world.ts'
import { groundOf, surfaceAt } from '../land/ground.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import { STRIP_LAPS } from '../../level/built.ts'
import { OUT, stairSolids } from './cableways.ts'

type Coasters = Pick<ParkState, 'coasters' | 'terrain' | 'own'>
const coastersIn = (level: Pick<BreachLevel, 'own'>, park: Coasters): readonly OwnCoaster[] => (level.own === undefined ? [] : (park.coasters ?? []))
/** A step to the right of one that goes along `d`. */
const rightOf = (d: Vec2): Vec2 => ({ x: -d.z, z: d.x })
const facingOf = (v: Vec2): number => exact.atan2(v.x, v.z)

// ---------------------------------------------------------------- the rails

/** How near a place is to the way of one of his tunnels, or before a gateway of it, metres off that. */
function offGlass(glass: readonly OwnTunnel[], p: Vec2): number {
  return Math.min(Infinity, ...glass.map(({ path }) => Math.min(...path.slice(1).map((b, i) => {
    const a = path[i]!, d = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / Math.max(1e-9, dot(d, d))))
    return distance(p, add(a, scale(d, t)))
  }))))
}
/** By each place of the rails how far they are down on the floor of his glass (R351): 1 in it, falling to nothing over `before` metres of rail outside. */
function down(path: OwnCoaster['path'], long: number, glass: readonly OwnTunnel[]): readonly number[] {
  if (glass.length === 0) return path.map(() => 0)
  const inside = path.filter((p) => offGlass(glass, p) < 0.5).map((p) => p.m)
  return path.map((p) => { const off = Math.min(Infinity, ...inside.map((m) => { const d = Math.abs(m - p.m); return Math.min(d, long - d) })), t = Math.max(0, 1 - off / GLASS_STANDS.rails.before); return t * t * (3 - 2 * t) })
}

/** The rails as they lie at night, closed: no point twice, their heights and speeds a night's, leaning into their curves as by day (coasterScene.ts spotsOf). */
function railsOf(of: OwnCoaster, glass: readonly OwnTunnel[]): RailPlace[] {
  const path = of.path.filter((p) => p.m < of.long - 1e-3), n = path.length
  const v = path.map((p) => (p.v ?? COASTER_RUN.chain) * COASTER_RUNS.pace)
  const lean = path.map((p, i) => {
    const a = path[(i + n - 1) % n]!, b = path[(i + 1) % n]!, [u, w, l] = [sub(p, a), sub(b, p), sub(b, a)]
    const lens = distance(p, a) * distance(b, p) * distance(b, a), bend = lens > 1e-9 ? (2 * (u.x * w.z - u.z * w.x)) / lens : 0
    return l.x === 0 && l.z === 0 ? 0 : Math.max(-0.95, Math.min(0.95, exact.atan2(v[i]! * v[i]! * bend, COASTER_RUN.g) * 0.75))
  })
  const low = down(path, of.long, glass)
  return path.map((p, i): RailPlace => {
    let sum = 0
    for (let k = -4; k <= 4; k++) sum += lean[(i + k + n) % n]! * (5 - Math.abs(k))
    return { x: p.x, z: p.z, y: (K.high * p.y + K.over) * (1 - low[i]!) + (GLASS_STANDS.rails.low + GLASS_STANDS.rails.climbs * Math.max(0, p.y - TUNNEL.floorM)) * low[i]!, m: p.m, v: v[i]!, lean: sum / 25 }
  })
}

type Rails = Pick<CoasterWay, 'path' | 'long'>
const wrap = (m: number, long: number): number => ((m % long) + long) % long
/** The place in the rails' list at or before `m` metres along, any `m`. */
function indexAt({ path, long }: Rails, m: number): number {
  const w = wrap(m, long)
  let [lo, hi] = [0, path.length - 1]
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (path[mid]!.m <= w) lo = mid; else hi = mid - 1 }
  return lo
}
/** The rails `m` metres along, any `m`: the place, and the way they run there on the plan (a unit step) and how they climb, metres a metre. */
export function onRails(c: Rails, m: number): RailPlace & { readonly way: Vec2; readonly climbs: number } {
  const { path, long } = c, w = wrap(m, long), i = indexAt(c, m), a = path[i]!, b = path[(i + 1) % path.length]!
  const len = (i + 1 < path.length ? b.m : long) - a.m, t = len <= 0 ? 0 : (w - a.m) / len, mix = (p: number, q: number): number => p + (q - p) * t
  // Its way turns evenly from the middle of one length to the middle of the next, so nothing that runs on it jerks.
  const before = path[(i + path.length - 1) % path.length]!, after = path[(i + 2) % path.length]!
  const at = normalize(sub(b, before)), next = normalize(sub(after, a)), flat = (p: Vec2, q: Vec2): number => Math.max(1e-6, distance(p, q))
  const climb = mix((b.y - before.y) / flat(before, b), (after.y - a.y) / flat(a, after))
  return { x: mix(a.x, b.x), z: mix(a.z, b.z), y: mix(a.y, b.y), m: w, v: mix(a.v, b.v), lean: mix(a.lean, b.lean), way: normalize(add(scale(at, 1 - t), scale(next, t))), climbs: climb }
}
/** The metres along the rails nearest a place on the plan. */
export function alongRails({ path }: Rails, p: Vec2, from = 0, to = Infinity): number {
  let best = { m: from, d: Infinity }
  path.forEach((a, i) => {
    const b = path[i + 1]
    if (b === undefined || b.m < from || a.m > to) return
    const d = sub(b, a), l2 = Math.max(1e-9, dot(d, d)), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / l2)), off = distance(add(a, scale(d, t)), p)
    if (off < best.d) best = { m: a.m + (b.m - a.m) * t, d: off }
  })
  return best.m
}

// ---------------------------------------------------------------- the plan of one: all but the ground it stands on

interface Plan extends Rails {
  readonly of: OwnCoaster
  readonly at: Vec2
  readonly out: Vec2
  readonly front: Vec2
  readonly side: 1 | -1
  readonly deck: number
  readonly stairRun: number
  readonly walk: CoasterWay['walk']
  readonly top: CoasterWay['top']
  /** Those he set; and for each that may stand between them the ways it can, the best first, of which the night leaves room for one or none. */
  readonly main: readonly Omit<Bent, 'ground'>[]
  readonly between: readonly (readonly Omit<Bent, 'ground'>[])[]
  readonly down: { readonly foot: Vec2; readonly top: Spot } | null
  readonly back: { readonly foot: Vec2; readonly top: Spot }
}

/** The metres along the rails at which the first climb is over: at its first crest, where the flat of that begins. */
function crestOf({ path }: Rails): number {
  let hi = 0
  for (let i = 1; i < path.length; i++) {
    if (path[i]!.y > path[hi]!.y + 1e-6) hi = i
    else if (path[hi]!.y - path[0]!.y >= K.crest.climbs && path[i]!.y < path[hi]!.y - K.crest.falls) break
  }
  const top = path[hi]!.y
  return path.find((p) => p.y >= top - 0.12)!.m
}

/** Whether a place is ground nobody by day walked, drove or was kept on, and dry, as far as its own square says. */
function isFree(level: BreachLevel, park: Coasters, pens: ReadonlySet<number>, p: Vec2): boolean {
  const c = cellOfWorld(p, level.cellWorldMetres)
  return c !== null && (level.grid[c] === 'open' || level.grid[c] === 'forest') && park.terrain[c] !== 'water' && !pens.has(c)
}
/** The same, or a ridge of the site's own: where the land may be laid low under the rails. */
const mayLieLow = (level: BreachLevel, park: Coasters, pens: ReadonlySet<number>, p: Vec2): boolean => { const c = cellOfWorld(p, level.cellWorldMetres); return isFree(level, park, pens, p) || (c !== null && park.terrain[c] === 'ridge' && !pens.has(c)) }

/** How far on or back from its even place one of those between may stand, in shares of the way from one to the next. */
const SHIFTS = [0, 0.17, -0.17, 0.34, -0.34, 0.5, -0.5] as const
const lying = new WeakMap<OwnCoaster, Rails['path']>()
/** The rails of one of them at the heights they have tonight, down in its glass too. */
function liesTonight(park: Coasters, o: OwnCoaster): Rails['path'] {
  let path = lying.get(o)
  if (path === undefined) lying.set(o, (path = railsOf(o, (park.own?.tunnels ?? []).filter((t) => t.ride === o.id))))
  return path
}
/** R438: how high the track (`mine`, as it lies tonight), or another of his, passes by `p` lower than the rails `m` metres along, `y` high; -Infinity: none does. */
const railsUnder = (park: Coasters, of: OwnCoaster, mine: Rails['path'], m: number, y: number, p: Vec2): number => (park.coasters ?? []).reduce((most, o) => (o === of ? mine : liesTonight(park, o)).reduce((high, a, i, path) => {
  const b = path[i + 1], off = Math.abs(a.m - m)
  if (b === undefined || Math.min(a.y, b.y) > y - 0.3 || (o === of && Math.min(off, of.long - off) < 7)) return high
  const d = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / Math.max(1e-9, dot(d, d))))
  return distance(p, add(a, scale(d, t))) < K.car.wide / 2 + LEG_OFF ? Math.max(high, a.y, b.y) : high
}, most), -Infinity)
/** Whether a leg that goes up at `p` to those rails stands in the way of a train that passes lower. */
const inTheWay = (park: Coasters, of: OwnCoaster, mine: Rails['path'], m: number, y: number, p: Vec2): boolean => railsUnder(park, of, mine, m, y, p) > -Infinity
/** And one that leans, from its foot at `p` to those rails at `r`: at the height it has where it comes over the lower track. */
const leansIn = (park: Coasters, of: OwnCoaster, mine: Rails['path'], m: number, r: Vec2 & { readonly y: number }, p: Vec2): boolean => Array.from({ length: 13 }, (_, k) => k / 12).some((t) => {
  const low = railsUnder(park, of, mine, m, r.y, add(p, scale(sub(r, p), t))), high = r.y * t
  return low > -Infinity && high > low + K.rider.from - 0.6 && high < low + K.rider.to + 0.6
})
/** Metres a leg keeps from the side of a car. */
const LEG_OFF = 0.7

const plans = new WeakMap<OwnCoaster, { readonly grid: BreachLevel['grid']; readonly plan: Plan }>()
function planOf(of: OwnCoaster, level: BreachLevel, park: Coasters): Plan {
  const had = plans.get(of)
  if (had?.grid === level.grid) return had.plan
  const glass = (park.own?.tunnels ?? []).filter((t) => t.ride === of.id), byGlass = (r: Vec2): boolean => offGlass(glass, r) < GLASS_STANDS.rails.near
  const rails: Rails = { path: railsOf(of, glass), long: of.long }, { path } = rails, first = path[0]!
  const pens = new Set<number>(level.animals.flatMap((a) => a.cells)), free = (p: Vec2): boolean => isFree(level, park, pens, p)
  const out = normalize(sub(path[1]!, first)), front = OUT[of.station.turn], side = dot(front, rightOf(out)) > 0 ? 1 : -1
  const P = K.platform, W = K.walk, deck = first.y + P.overRail

  // ---- the stair beside the climb: from the platform's end along the rails, and the wider place where it is over
  const crest = Math.max(P.half + 6, crestOf(rails)), aside = (m: number, by: number, y?: number): Spot => { const r = onRails(rails, m), n = scale(rightOf(r.way), side); return { ...add(r, scale(n, by)), y: y ?? r.y + W.overRail } }
  const steps = Math.max(2, Math.round((crest - P.half) / W.every))
  const walk = Array.from({ length: steps + 1 }, (_, i) => aside(P.half + ((crest - P.half) * i) / steps, W.out, i === 0 ? deck : undefined))
  const end = onRails(rails, crest), n = scale(rightOf(end.way), side), a = add(end, scale(n, W.out + K.top.half - W.half)), b = add(a, scale(end.way, K.top.long)), headY = end.y + W.overRail
  const top = { at: { ...add(a, scale(end.way, K.top.long / 2)), y: headY }, a, b, half: K.top.half }

  // ---- what holds it up
  const feetAt = (m: number, may: (p: Vec2) => boolean): Vec2[] => {
    const r = onRails(rails, m), stands = (p: Vec2): boolean => may(p) && !inTheWay(park, of, path, m, r.y, p)
    if (glass.length > 0 && byGlass(r)) return []
    const by = feetApart(of.look, r.y / K.art) * K.art, across = rightOf(r.way)
    const two = by === 0 ? [] : [add(r, scale(across, by)), add(r, scale(across, -by))]
    // Nor may a train go between its two feet: there are braces from one to the other at every height (day-6's SORRY, DIMPLE went through a cross of them at 1148 m, a man's face first).
    const astride = two.length === 2 && [0.2, 0.4, 0.6, 0.8].some((t) => inTheWay(park, of, path, m, r.y, add(two[0]!, scale(sub(two[1]!, two[0]!), t))))
    return two.length === 2 && !astride && two.every(stands) ? two : [{ x: r.x, z: r.z }].filter(stands)
  }
  // Those he set stand where he set them, on whatever that square is.
  const squareOf = (p: Vec2): number | null => cellOfWorld(p, level.cellWorldMetres)
  const main = of.posts.flatMap((p) => { const m = alongRails(rails, p), feet = feetAt(m, (q) => squareOf(q) === squareOf(p) || free(q)); return feet.length === 0 ? [] : [{ m, feet, main: true as const }] }).sort((x, y) => x.m - y.m)
  // 634 (2026-12-27, seen from a cabin of his gondola by lightning: "a stretch of his coaster's track hangs in the sky"): where one may stand between them, there or a few steps on or back, on two feet or, where there is no room for
  // two, on one, under the rails or to a side of them. It was tried at one place only, and a tree or a bank by that left 70 m with nothing under them.
  const every = K.between[of.look], between: (readonly Omit<Bent, 'ground'>[])[] = []
  for (let m = P.half + 5; m < of.long - P.half - 5; m += every) {
    if (main.some((q) => Math.abs(q.m - m) < every * 0.6)) continue
    const places = SHIFTS.map((by) => m + by * every).filter((at) => at > P.half + 4 && at < of.long - P.half - 4).map((at) => ({ m: at, feet: feetAt(at, free) }))
    const aside = places.flatMap(({ m: at }) => { const r = onRails(rails, at), n = rightOf(r.way); return glass.length > 0 && byGlass(r) ? [] : [0, 1.6, -1.6].map((v) => ({ m: at, feet: [add(r, scale(n, v))] })).filter((q) => free(q.feet[0]!) && !inTheWay(park, of, path, at, r.y, q.feet[0]!) && !leansIn(park, of, path, at, r, q.feet[0]!)) })
    const may = [...places.filter((q) => q.feet.length === 2), ...aside]
    if (may.length > 0) between.push(may)
  }

  // ---- the keepers' ladder off the walk: at its very head, or as near that as there is ground under its outer side
  const off = 0.45, spots = [{ foot: add(b, scale(end.way, off)), top: { ...add(b, scale(end.way, -0.7)), y: headY } }]
  for (let i = walk.length - 1; i > 0; i--) {
    const m = P.half + ((crest - P.half) * i) / steps - W.every / 2, r = onRails(rails, m), o = scale(rightOf(r.way), side)
    if (r.y > K.over + K.high * 14) spots.push({ foot: add(r, scale(o, W.out + W.half + off)), top: { ...add(r, scale(o, W.out + W.half - 0.55)), y: r.y + W.overRail } })
  }
  const room = (p: Vec2): boolean => free(p) && [[2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]].every(([x, z]) => free({ x: p.x + x!, z: p.z + z! })) && main.every((q) => q.feet.every((f) => distance(f, p) > K.foot.radius + 1.1))
  const atBack = add(first, add(scale(out, -P.half), scale(front, P.to - 2)))
  const plan: Plan = {
    ...rails, of, at: { x: first.x, z: first.z }, out, front, side, deck, stairRun: deck / K.stair.slope, walk: { at: walk, half: W.half, side }, top, main, between,
    // R438: nor where whoever rides below would have it before his face.
    down: spots.find((s) => room(s.foot) && !inTheWay(park, of, path, crest, s.top.y, s.foot)) ?? null, back: { foot: add(atBack, scale(out, -off)), top: { ...add(atBack, scale(out, 0.7)), y: deck } },
  }
  plans.set(of, { grid: level.grid, plan })
  return plan
}

// ---------------------------------------------------------------- before the land

const isCoasters = (c: Pick<Collider, 'id'>): boolean => c.id.startsWith('coaster:')
const boxOf = (p: Vec2, q: Vec2): Bounds => ({ min: { x: Math.min(p.x, q.x), z: Math.min(p.z, q.z) }, max: { x: Math.max(p.x, q.x), z: Math.max(p.z, q.z) } })
const box = (p: Vec2, q: Vec2): Shape => ({ kind: 'box', ...boxOf(p, q) })
/** The ground a station's platform and its stair stand on, in its own frame: along the rails, and out from them. */
export const onPlan = (s: Pick<Plan, 'at' | 'out' | 'front'>, along: number, out: number): Vec2 => add(s.at, add(scale(s.out, along), scale(s.front, out)))

/** The flat footprints of his coasters, station, stair, feet and ladders, for what the night lays before the land. */
export const flatCoasters = (level: BreachLevel, park: ParkState): Collider[] => (park.coasters ?? []).flatMap((of): Collider[] => {
  const s = planOf(of, level, park), P = K.platform
  const solid = (part: string, shape: Shape): Collider => ({ id: `coaster:${of.id}:${part}`, shape, blocksMove: true, blocksSight: false }), round = (p: Vec2, radius: number): Shape => ({ kind: 'circle', center: p, radius })
  return [
    solid('deck', box(onPlan(s, -P.half - 1, -2.4), onPlan(s, P.half + 1, P.to + 0.4))),
    solid('stair', box(onPlan(s, -K.stair.half - 1.2, P.to), onPlan(s, K.stair.half + 1.2, P.to + s.stairRun + 2))),
    ...s.main.flatMap((q, i) => q.feet.map((f, k) => solid(`foot${i}#${k}`, round(f, K.foot.radius + 0.6)))),
    ...(s.down === null ? [] : [solid('ladder', round(s.down.foot, 0.8))]),
  ]
})
/** Ground kept level under a station and its stair (the land's pads). */
export const coasterPads = (level: BreachLevel, park: ParkState): { readonly box: Bounds; readonly round: number }[] => coastersIn(level, park).map((of) => {
  const s = planOf(of, level, park), P = K.platform
  return { round: 2, box: boxOf(onPlan(s, -P.half - 2, -4), onPlan(s, P.half + 2, P.to + s.stairRun + 2.5)) }
})
/** And about each foot and a ladder's; and no bank under rails that run low, though what is dug may pass there. */
export const coasterSpots = (level: BreachLevel, park: ParkState): { readonly at: Vec2; readonly radius: number; readonly keep: number }[] => coastersIn(level, park).flatMap((of) => {
  const s = planOf(of, level, park), pens = new Set<number>(level.animals.flatMap((a) => a.cells)), L = K.level
  let last = -Infinity
  return [
    ...s.main.flatMap((q) => q.feet.map((at) => ({ at, radius: L.foot, keep: L.keep }))),
    ...(s.down === null ? [] : [{ at: s.down.foot, radius: 3.2, keep: 1.8 }]),
    ...s.path.flatMap((p) => { if (p.y > L.low || p.m - last < L.under || !mayLieLow(level, park, pens, p)) return []; last = p.m; return [{ at: { x: p.x, z: p.z }, radius: L.under, keep: -60 }] }),
  ]
})
/** The lengths of rail no tree of the land's may grow into. */
export const lowRails = (level: BreachLevel, park: ParkState): (readonly [Vec2, Vec2])[] => coastersIn(level, park).flatMap((of) => {
  const { path } = planOf(of, level, park)
  return path.flatMap((p, i) => { const q = path[(i + 1) % path.length]!; return Math.min(p.y, q.y) < K.treesTo ? [[p, q] as const] : [] })
})
/** Whether something of his that comes `tall` metres up over a place, so wide to each side, stands in the way of a train or of whoever climbs beside it. */
export const underRails = (level: BreachLevel, park: ParkState, at: Vec2, wide: number, tall: number): boolean => coastersIn(level, park).some((of) => {
  const s = planOf(of, level, park), near = wide + K.car.wide / 2 + 0.3
  return s.path.some((p) => p.y - 0.6 < tall && Math.abs(p.x - at.x) < near + 1.5 && Math.abs(p.z - at.z) < near + 1.5) || s.walk.at.some((p) => p.y - 0.6 < tall && Math.abs(p.x - at.x) < wide + 2 && Math.abs(p.z - at.z) < wide + 2)
})

/** R438: whether the rails of one of them pass within `by` metres of a place, lower than `under` over the ground: nothing the night puts up by itself stands there, for he may sit in the train. */
export const railsNear = (level: BreachLevel, park: ParkState, at: Vec2, by: number, under: number): boolean => (park.coasters ?? []).some((of) => {
  const { path } = planOf(of, level, park)
  return path.some((p, i) => { const q = path[(i + 1) % path.length]!, d = sub(q, p), t = Math.max(0, Math.min(1, dot(sub(at, p), d) / Math.max(1e-9, dot(d, d)))); return Math.min(p.y, q.y) < under && distance(at, add(p, scale(d, t))) < by })
})

/** R438: the same of a night whose coasters are laid: whether something `wide` metres round its middle and `tall` over the ground there would be in the room of whoever sits in a train. */
export function inTheTrainsRoom(level: BreachLevel, at: Vec2, wide: number, tall: number): boolean {
  const own = level.own?.coasters ?? [], by = wide + K.rider.wide
  if (own.length === 0) return false
  const y = groundAt(level, at)
  return own.some(({ path }) => path.some((p, i) => {
    const q = path[(i + 1) % path.length]!, d = sub(q, p)
    if (Math.min(p.y, q.y) + K.rider.from > y + tall || Math.max(p.y, q.y) + K.rider.to < y) return false
    return distance(at, add(p, scale(d, Math.max(0, Math.min(1, dot(sub(at, p), d) / Math.max(1e-9, dot(d, d))))))) < by
  }))
}
/**
 * R438: a night's cut less each rock his rails would go through. By day a rock is six metres high and a track goes over it (LINE.ridgeM); by night the same rock is half as high again (houses/props.ts `crag`), and the track lies lower.
 */
export function withoutRocks(act: BreachAct): BreachAct {
  const { level, park } = act, through = (park.stands ?? []).filter((s) => s.what === 'crag' && s.cells.some((c) => railsNear(level, park, cellCentreWorld(c as SiteCell, level.cellWorldMetres), ROCK.wide, ROCK.high)))
  if (through.length === 0) return act
  const gone = new Set(through.map((s) => `stand:${s.key}`))
  return { ...act, park: { ...park, stands: park.stands!.filter((s) => !through.includes(s)) }, level: { ...level, geometry: { ...level.geometry, colliders: level.geometry.colliders.filter((c) => !gone.has(c.id)) } } }
}
/** As far as such a rock reaches from the middle of its square, with an arm's length more; and its top, on whatever rise it stands. */
const ROCK = { wide: 10.3, high: 14 } as const

/**
 * R438: the land with nothing of its own left where a train of his comes through: a lamp, a sign, a sunshade, a bush, a boulder that by day stood under rails higher than tonight's. Whoever sits in the train has an arm's length free about him.
 */
export function clearOfTrains(level: BreachLevel, park: ParkState, land: LandLevel): LandLevel {
  if (level.own === undefined || (park.coasters ?? []).length === 0) return land
  const g = groundOf(land), rails = (park.coasters ?? []).flatMap((of) => { const { path } = planOf(of, level, park); return path.map((p, i) => [p, path[(i + 1) % path.length]!] as const) }), R = K.rider
  const struck = (at: Vec2, wide: number, tall: number): boolean => {
    const ground = surfaceAt(g, at.x, at.z)
    return rails.some(([p, q]) => {
      if (Math.min(p.y, q.y) + R.from > ground + tall || Math.max(p.y, q.y) + R.to < ground || Math.abs(p.x - at.x) > wide + 8 || Math.abs(p.z - at.z) > wide + 8) return false
      const d = sub(q, p), t = Math.max(0, Math.min(1, dot(sub(at, p), d) / Math.max(1e-9, dot(d, d))))
      return distance(at, add(p, scale(d, t))) < wide + R.wide
    })
  }
  const along = (at: Vec2, half: number, yaw: number): Vec2[] => (half === 0 ? [at] : [-1, -0.5, 0, 0.5, 1].map((k) => ({ x: at.x + exact.cos(yaw) * half * k, z: at.z - exact.sin(yaw) * half * k })))
  // A bush's leaves and a lamp's head are drawn somewhat over what they are measured by.
  const stands = land.stands.filter((s) => s.kind === 'mark' || s.kind === 'place' || !along(s.at, s.half ?? 0, s.yaw).some((p) => struck(p, s.radius + 0.2, s.top + 0.5)))
  const things = land.things.filter((t) => { const [w, h, d] = assetSpec(t.asset).size; return !struck(t.at, Math.max(w, d) / 2, h + 0.6) }), lamps = land.lamps.filter((l) => l.own !== undefined || !struck(l.at, 1, assetSpec('prop.lamp').size[1] + 1))
  return stands.length === land.stands.length && things.length === land.things.length && lamps.length === land.lamps.length ? land : { ...land, stands, things, lamps }
}

// ---------------------------------------------------------------- on the land

type Run = { readonly a: Vec2; readonly b: Vec2 }
/** A run of rail with an opening half `half` wide about `gap`; what is left of it on either side. */
function parted({ a, b }: Run, gap: Vec2, half: number): Run[] {
  const d = sub(b, a), long = distance(a, b), u = scale(d, 1 / long), t = dot(sub(gap, a), u)
  if (distance(add(a, scale(u, Math.max(0, Math.min(long, t)))), gap) > 1.2) return [{ a, b }]
  return [[0, t - half], [t + half, long]].flatMap(([from, to]) => (to! - Math.max(0, from!) < 0.12 || from! > long ? [] : [{ a: add(a, scale(u, Math.max(0, from!))), b: add(a, scale(u, Math.min(long, to!))) }]))
}

function stopOf(s: Plan, ground: number): CoasterStop {
  const P = K.platform, W = K.walk, at = (along: number, out: number): Vec2 => onPlan(s, along, out)
  const edge = 0.08, gate = { a: at(-P.half, P.from + edge), b: at(P.half, P.from + edge), gate: true as const }
  const ends = [1, -1].flatMap((k): Run[] => (k > 0 ? [{ a: at(P.half - edge, W.out + W.half + 0.05), b: at(P.half - edge, P.to) }] : parted({ a: at(-P.half + edge, P.from), b: at(-P.half + edge, P.to) }, s.back.foot, 0.55)))
  const brake = at(K.brake.along, K.brake.out)
  return {
    at: s.at, turn: s.of.station.turn, out: s.out, front: s.front, y: ground, rail: s.path[0]!.y, deck: s.deck,
    stair: { head: at(0, P.to), foot: at(0, P.to + s.stairRun) }, brake: { at: brake, facing: facingOf(s.front) },
    lamp: { ...at(K.lamp.along, K.lamp.out), y: s.deck + K.lamp.over },
    rails: [gate, ...ends, { a: at(-P.half, P.to - edge), b: at(-K.stair.half, P.to - edge) }, { a: at(K.stair.half, P.to - edge), b: at(P.half, P.to - edge) }],
    legs: K.legs.along.flatMap((u) => K.legs.out.map((v) => at(u, v))),
  }
}

/** The metres its front car has gone by the seconds since the brake was let off, from where it stands in the station to where it comes to a stand again. */
function roundOf(s: Plan, from: number, to: number): { readonly m: number; readonly t: number }[] {
  const R = COASTER_RUNS, out = [{ m: from, t: 0 }], n = Math.ceil((to - from) / 1.5)
  let was = 0.3, t = 0
  for (let i = 1; i <= n; i++) {
    const m = from + ((to - from) * i) / n, step = (to - from) / n
    const v = Math.min(onRails(s, m).v, Math.sqrt(was * was + 2 * R.gathers * step), Math.sqrt(2 * R.brakes * Math.max(0, to - m)) + 0.4)
    t += (2 * step) / (v + was)
    was = v
    out.push({ m, t })
  }
  return out
}

/** Whether a foot may stand here with so much free ground all round it that nobody is ever shut off by it. */
function roomFor(level: BreachLevel, p: Vec2, rest: number): boolean {
  const R = K.foot.radius + K.clearM, w = worldOf(level), land = level.land
  if (collidersIn(w.set, { min: { x: p.x - R, z: p.z - R }, max: { x: p.x + R, z: p.z + R } }, (c) => c.blocksMove && (c.band === undefined || (c.band.to > rest - 0.4 && c.band.from < rest + 3))).some((c) => signedDistance(c.shape, p).distance < R)) return false
  for (let k = 0; k < 8; k++) if (Math.abs(groundAt(level, { x: p.x + exact.cos((k * Math.PI) / 4) * R, z: p.z + exact.sin((k * Math.PI) / 4) * R }) - rest) > 0.55) return false
  if (land === undefined) return true
  const inside = (b: Bounds, by: number): boolean => p.x > b.min.x - by && p.x < b.max.x + by && p.z > b.min.z - by && p.z < b.max.z + by
  if (land.pits.some((q) => inside(q.box, R))) return false
  // On no way, and in no crossing's mouth.
  return !land.ways.some((way) => way.at.some(([ax, az], i) => {
    const q = way.at[i + 1]
    if (q === undefined) return false
    const d = { x: q[0] - ax, z: q[1] - az }, l2 = Math.max(1e-9, dot(d, d)), t = Math.max(0, Math.min(1, ((p.x - ax) * d.x + (p.z - az) * d.z) / l2))
    return exact.hypot2(p.x - ax - d.x * t, p.z - az - d.z * t) < way.half + K.foot.radius + 0.5
  })) && !land.crossings.some((c) => inside(boxOf(c.a, c.b), c.half + R))
}

/** 634: the girders its rails run on where nothing stands under them for a long way; none in its station, along the glass of a tunnel, which holds them, or where they run too low for one. */
function girdersOf(s: Plan, bents: readonly Bent[], level: BreachLevel, park: ParkState): CoasterWay['girders'] {
  const G = K.girder, most = K.between[s.of.look] * G.over, glass = (park.own?.tunnels ?? []).filter((t) => t.ride === s.of.id), P = K.platform.half
  const ends = [P, ...bents.map((q) => q.m).filter((m) => m > P && m < s.long - P), s.long - P]
  return ends.slice(1).flatMap((to, i): CoasterWay['girders'][number][] => {
    const from = ends[i]!
    if (to - from <= most) return []
    const n = Math.max(2, Math.round((to - from) / G.joint)), at = Array.from({ length: n + 1 }, (_, k) => onRails(s, from + ((to - from) * k) / n))
    // Its depth at each joint: thin where the ground comes up under it. Where the rails are in a man's reach, or (R438) there is no room for the least of it over whoever goes by below in a train, or the glass has them, it is broken off.
    const deep = at.map((r, k) => {
      const share = Math.min(1, (3 * Math.min(k, n - k)) / n), up = r.y - groundAt(level, r), train = r.y - (railsUnder(park, s.of, s.path, from + ((to - from) * k) / n, r.y, r) + K.rider.to + 0.6)
      return (glass.length > 0 && offGlass(glass, r) < GLASS_STANDS.rails.near) || up < G.reach || train < G.least ? 0 : Math.max(G.thin, Math.min(up - G.room, train, G.least + (G.deep - G.least) * share))
    })
    const out: CoasterWay['girders'][number][] = []
    for (let k = 0; k <= n; k++) {
      if (deep[k]! === 0) continue
      let e = k
      while (e < n && deep[e + 1]! > 0) e++
      if (e > k) out.push({ from: from + ((to - from) * k) / n, to: from + ((to - from) * e) / n, deep: deep.slice(k, e + 1) })
      k = e
    }
    return out
  })
}

/** A coaster laid over the night's ground, its feet between those he set wherever there is room. */
export function coasterWayOf(of: OwnCoaster, level: BreachLevel, park: ParkState): CoasterWay {
  const s = planOf(of, level, park), own = level.rooms?.flatMap((r) => [r.mast.at, ...r.pens.flatMap((h) => [h.gate.inside, h.gate.inside, onFoot(h).outside])]) ?? []
  const main = s.main.map((q): Bent => ({ ...q, ground: Math.min(...q.feet.map((f) => groundAt(level, f))) }))
  const between = s.between.flatMap((ways): Bent[] => {
    for (const q of ways) {
      const ys = q.feet.map((f) => groundAt(level, f)), ground = Math.min(...ys)
      if (Math.max(...ys) - ground <= 0.8 && !q.feet.some((f, i) => own.some((p) => distance(p, f) < 5) || (s.down !== null && distance(s.down.foot, f) < 2.6) || !roomFor(level, f, ys[i]!))) return [{ ...q, ground }]
    }
    return []
  })
  // Rails that lie lower than a leg's own foot need none: it would stand beside whoever comes by in the train.
  const needed = (q: Bent): boolean => onRails(s, q.m).y + K.rider.from >= q.ground + K.foot.high + 0.2
  const n = of.trains.length, stands = of.trains.map((m, k) => (k === 0 ? K.front : m)), bents = [...main, ...between].filter(needed).sort((a, b) => a.m - b.m)
  return {
    of, path: s.path, long: s.long, station: stopOf(s, groundAt(level, s.at)), walk: s.walk, top: s.top, ladders: [s.back, ...(s.down === null ? [] : [s.down])],
    bents, girders: girdersOf(s, bents, level, park), stands, round: roundOf(s, K.front, n > 1 ? stands[n - 1]! : s.long + K.front), ride: roundOf(s, K.front, s.long + K.front), falls: largestFall(s),
  }
}

/** Where the largest fall of a track begins and how far down it goes: from a crest to the next place it climbs from again by more than a little. */
function largestFall({ path }: Rails): CoasterWay['falls'] {
  let best = { m: 0, metres: 0 }, top = path[0]!, low = path[0]!
  for (const p of path) {
    // Up again out of what was the lowest: the next crest is sought from there; over the crest it was: it was none.
    if (p.y > top.y || p.y > low.y + RISES) { top = p; low = p }
    // As long as it is all but level up there it has not begun.
    else if (low === top && p.y > top.y - 0.25) { top = { ...p, y: top.y }; low = top }
    else if (p.y < low.y) { low = p; if (top.y - low.y > best.metres) best = { m: top.m, metres: top.y - low.y } }
  }
  return best
}
const RISES = 1.5

/** Rails beside the walk and round its head, each at the height of what it runs along, open where the ladder comes up; `of`: beside which length of the walk, or round its head (the number of its places). */
export function walkRails(c: Pick<CoasterWay, 'walk' | 'top' | 'ladders'>): (Run & { readonly low: number; readonly high: number; readonly of: number })[] {
  const { at, half, side } = c.walk, by = half + 0.05, down = c.ladders[1]
  // At each place of the walk, a step out over its outer side: square to the way it runs.
  const outer = at.map((p, i) => scale(rightOf(normalize(sub(at[Math.min(at.length - 1, i + 1)]!, at[Math.max(0, i - 1)]!))), side))
  const runs = at.slice(1).flatMap((q, i) => {
    const p = at[i]!, [low, high] = [Math.min(p.y, q.y), Math.max(p.y, q.y)], along = (k: 1 | -1): Run => ({ a: add(p, scale(outer[i]!, by * k)), b: add(q, scale(outer[i + 1]!, by * k)) })
    return [along(-1), ...(down === undefined || Math.abs(down.top.y - (low + high) / 2) > (high - low) / 2 + 0.3 ? [along(1)] : parted(along(1), down.foot, 0.55))].map((r) => ({ ...r, low, high, of: i }))
  })
  const { a, b, half: H } = c.top, y = c.top.at.y, u = normalize(sub(b, a)), n = scale(rightOf(u), side), t = H + 0.05, head = at.at(-1)!
  const round: Run[] = [{ a: add(head, scale(n, by)), b: add(a, scale(n, t)) }, { a: add(a, scale(n, t)), b: add(b, scale(n, t)) }, { a: add(a, scale(n, -t)), b: add(b, scale(n, -t)) }, ...(down === undefined ? [{ a: add(b, scale(n, t)), b: add(b, scale(n, -t)) }] : parted({ a: add(b, scale(n, t)), b: add(b, scale(n, -t)) }, down.foot, 0.55))]
  return [...runs, ...round.map((r) => ({ ...r, low: y, high: y, of: at.length }))]
}

/** What of a coaster stops a body or an eye. */
export function coasterSolids(c: CoasterWay): Collider[] {
  const s = c.station, P = K.platform, id = `coaster:${c.of.id}`, at = (along: number, out: number): Vec2 => onPlan(s, along, out)
  const solid = (part: string, shape: Shape, from: number, to: number, sight = true): Collider => ({ id: `${id}:${part}`, shape, blocksMove: true, blocksSight: sight, band: { from, to } })
  const block = (along: number, out: number, x: number, z: number): Shape => box(at(along - x, out - z), at(along + x, out + z)), round = (p: Vec2, radius: number): Shape => ({ kind: 'circle', center: p, radius })
  return [
    solid('deck', box(at(-P.half, P.from), at(P.half, P.to)), s.deck - P.thick, s.deck),
    ...s.legs.map((p, i) => solid(`leg#${i}`, round(p, K.legs.radius), s.y - 0.5, s.deck - P.thick)),
    // Under it: the compressor's house, and what was left there.
    solid('engine', block(-5.4, 5, 1.7, 1.25), s.y - 0.5, s.y + 2.3),
    solid('crates', block(5.6, 4.2, 1, 0.75), s.y - 0.5, s.y + 1.2),
    solid('crates2', block(8.7, 6.9, 0.7, 0.9), s.y - 0.5, s.y + 1.15),
    ...s.rails.map((r, i) => solid(`rail#d${i}`, { kind: 'wall', a: r.a, b: r.b, thickness: 0.12 }, s.deck - 0.1, s.deck + P.rail, false)),
    ...awningPosts(s).map((p, i) => solid(`post#${i}`, round(p, 0.16), s.deck - 0.1, s.deck + 4, false)),
    solid('brake', block(K.brake.along, K.brake.out, 0.45, 0.45), s.deck - 0.1, s.deck + 1.6),
    ...stairSolids(id, s, { half: K.stair.half, run: distance(s.stair.head, s.stair.foot) }),
    ...walkRails(c).map((r, i) => solid(`rail#w${i}`, { kind: 'wall', a: r.a, b: r.b, thickness: 0.1 }, r.low - 0.3, r.high + K.walk.rail, false)),
    ...c.bents.flatMap((q, i) => q.feet.flatMap((f, k) => [
      solid(`foot${i}#${k}a`, round(f, K.foot.radius), q.ground - 0.6, q.ground + K.foot.high),
      // R438: it leans in under the rails, and ends there.
      solid(`foot${i}#${k}b`, round(f, K.foot.leg), q.ground + K.foot.high, Math.max(q.ground + K.foot.high, Math.min(q.ground + 5, onRails(c, q.m).y - 0.3))),
    ])),
  ]
}
/** What stands on the platform and holds its awning up: clear of the brake, of the walk's opening and of the ladder. */
export const awningPosts = (s: Pick<CoasterStop, 'at' | 'out' | 'front'>): Vec2[] => [[-10.5, 2.3], [-3.6, 2.3], [3.6, 2.3], [10.5, 4.6]].map(([u, v]) => onPlan(s, u!, v!))

/** What of a coaster is stood on over the ground: its platform and the stair to it, the walk and its head. */
export function coasterFloors(c: CoasterWay): OwnFloor[] {
  const s = c.station, P = K.platform, w = scale(s.out, K.stair.half), axis = s.front.x === 0 ? 'z' : 'x', outward = s.front.x + s.front.z > 0
  const strip = (a: Vec2, b: Vec2, half: number, y0: number, y1: number): OwnFloor => {
    const by = half + STRIP_LAPS, on = boxOf(a, b)
    return { box: { min: { x: on.min.x - by, z: on.min.z - by }, max: { x: on.max.x + by, z: on.max.z + by } }, axis: null, y0, y1, strip: { a, b, half } }
  }
  return [
    { box: boxOf(onPlan(s, -P.half, P.from), onPlan(s, P.half, P.to)), axis: null, y0: s.deck, y1: s.deck },
    { box: boxOf(add(s.stair.head, w), add(s.stair.foot, scale(w, -1))), axis, y0: outward ? s.deck : s.y, y1: outward ? s.y : s.deck },
    ...c.walk.at.slice(1).map((q, i) => { const p = c.walk.at[i]!; return strip(p, q, c.walk.half, p.y, q.y) }),
    strip(c.top.a, c.top.b, c.top.half, c.top.at.y, c.top.at.y),
  ]
}

/** How high the rails lie over a place, for a gondola's cabin to clear where it can (cableways.ts): a box about each length of them that lies low enough to be gone over. */
export const railTops = (level: BreachLevel, park: ParkState): { readonly box: Bounds; readonly top: number }[] => coastersIn(level, park).flatMap((of) => planOf(of, level, park).path.flatMap((p) => (p.y > 11 ? [] : [{ box: { min: { x: p.x - 2, z: p.z - 2 }, max: { x: p.x + 2, z: p.z + 2 } }, top: p.y + K.car.high + 0.6 }])))

/** What stands on the ground under a walk, and still says no height of its own (a post, a lamp, a deck's legs), ends under it. */
function endsUnder(level: BreachLevel, floors: readonly OwnFloor[], c: Collider): Collider {
  if (c.band !== undefined || !c.blocksMove) return c
  let to = Infinity
  for (const f of floors) {
    if (f.strip === undefined) continue
    const { a, b, half } = f.strip, d = sub(b, a), long = distance(a, b), n = Math.max(1, Math.ceil(long / 0.5))
    for (let i = 0; i <= n; i++) {
      const p = add(a, scale(d, i / n)), y = f.y0 + ((f.y1 - f.y0) * i) / n
      if (y < to && signedDistance(c.shape, p).distance < half + 1 && y - groundAt(level, p) > K.walk.clears) to = y
    }
  }
  return to === Infinity ? c : { ...c, band: { from: K.walk.deepest, to: to - 0.4 } }
}

/** The level with his coasters standing over its ground, in place of their flat footprints. */
export function withCoasters(level: BreachLevel, park: ParkState): BreachLevel {
  const own = coastersIn(level, park)
  if (own.length === 0) return level
  const bare: BreachLevel = { ...level, geometry: { ...level.geometry, colliders: level.geometry.colliders.filter((c) => !isCoasters(c)) } }
  const coasters = own.map((of) => coasterWayOf(of, bare, park)), on: OwnLevel = { ...level.own!, coasters, floors: [...(level.own!.floors ?? []), ...coasters.flatMap(coasterFloors)] }
  return { ...bare, own: on, geometry: { ...bare.geometry, colliders: [...bare.geometry.colliders, ...coasters.flatMap(coasterSolids)] } }
}

/** The night with its heights given (heights.ts): he goes over what stands under his coasters' stairs, and is not stopped in the air by it. */
export function clearWalks(level: BreachLevel): BreachLevel {
  const floors = level.own?.coasters?.flatMap(coasterFloors)
  return floors === undefined ? level : { ...level, geometry: { ...level.geometry, colliders: level.geometry.colliders.map((c) => endsUnder(level, floors, c)) } }
}

/** His feet's height over the ground while he stands on a coaster's platform, its walk or a ladder of its, or rides on it (R438); 0 anywhere else. */
export function onCoaster(level: BreachLevel, you: { readonly at: Vec2; readonly feet?: number; readonly up?: Aloft }): number {
  const { feet } = you, coasters = level.own?.coasters
  if (coasters === undefined || feet === undefined) return 0
  const over = feet - groundAt(level, you.at)
  if (over < 1) return 0
  if (you.up?.on === 'seat') return over
  const near = coasters.some((c) => {
    const s = c.station, d = sub(you.at, s.at), [u, v] = [dot(d, s.out), dot(d, s.front)]
    if (Math.abs(u) < K.platform.half + 0.8 && v > 0 && v < K.platform.to + 12) return true
    return distance(c.top.at, you.at) < 3.5 || c.walk.at.some((p) => distance(p, you.at) < 2.6 && Math.abs(p.y - feet) < 1.5) || c.ladders.some((l) => distance(l.foot, you.at) < 1.6)
  })
  return near ? over : 0
}
