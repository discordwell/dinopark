/**
 * Unit `breach-core`. The glass tunnels of his rides as they stand at night (R351; notes/design/round-15/tunnel.md): each where he laid it by day
 * (`ParkState.own.tunnels`), at half the size the plan draws it, which is a person's: 6 m wide, a gateway in the fence at either end, and panes between
 * its ribs that stop a body and no eye. It is a straight way through a pen that is otherwise a way round, and what lives there sees him in it.
 *
 * Laid twice, as his gondolas and coasters are: its footprint before the land, which keeps its ground level and free, and the whole of it on the land
 * that lies. What a pane has taken is the night's state (`BreachState.glass`), and never a solid's: the walking net would be made anew with every one
 * that goes. He goes by one that is gone (`letsBy`, player.ts), and an animal by a step of its own (animals/atPanes.ts).
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { GlassBlow, GlassNight, GlassWay, OwnLevel, OwnTunnel } from '../../contract/ownPark.ts'
import type { ActorId, PenId } from '../../contract/ids.ts'
import type { ParkState } from '../../contract/park.ts'
import { GLASS_NIGHT as G, GLASS_STANDS as S } from '../data/ownNight.ts'
import { HEIGHTS } from '../data/ground.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import type { Collider } from '../geom/shapes.ts'
import { add, distance, dot, normalize, scale, sub, type Spot, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'

const tunnelsIn = (level: Pick<BreachLevel, 'own'>, park: Pick<ParkState, 'own'>): readonly OwnTunnel[] => (level.own === undefined ? [] : (park.own?.tunnels ?? []))
/** The pens one goes through: they lie level with the ground outside, so that he walks in. */
export const glassPens = (park: Pick<ParkState, 'own'>): readonly PenId[] => (park.own?.tunnels ?? []).map((t) => t.pen)

/** Its ribs, as evenly as its length allows; the first and the last stand in the fence. */
function ribsOf(path: readonly Vec2[], y: (p: Vec2) => number = () => 0): Pick<GlassWay, 'ribs' | 'long'> {
  const m = [0]
  for (let i = 1; i < path.length; i++) m.push(m[i - 1]! + distance(path[i - 1]!, path[i]!))
  const long = m.at(-1)!, n = Math.max(2, Math.round(long / S.rib))
  const at = (x: number): Vec2 => {
    let i = 1
    while (i < path.length - 1 && m[i]! < x) i++
    const t = Math.min(1, Math.max(0, (x - m[i - 1]!) / Math.max(1e-6, m[i]! - m[i - 1]!)))
    return add(path[i - 1]!, scale(sub(path[i]!, path[i - 1]!), t))
  }
  return {
    long,
    ribs: Array.from({ length: n + 1 }, (_, k) => {
      const x = (long * k) / n, ahead = normalize(sub(at(Math.min(long, x + 0.6)), at(Math.max(0, x - 0.6))))
      return { at: at(x), y: y(at(x)), rise: 0, ahead, right: { x: -ahead.z, z: ahead.x }, m: x }
    }),
  }
}
type Ribs = Pick<GlassWay, 'ribs'>
/** The number of panes of one, and one of them: the ribs it stands between and its side. */
export const panesOf = (g: Ribs): number => (g.ribs.length - 1) * 2
export const paneOf = (pane: number): { readonly i: number; readonly side: 1 | -1 } => ({ i: pane >> 1, side: pane % 2 === 0 ? 1 : -1 })
/** The two ends of a pane at its foot, `out` metres off the middle of the way. */
function footOf(g: Ribs, pane: number, out: number = S.half): readonly [Vec2, Vec2] {
  const { i, side } = paneOf(pane), at = (k: number): Vec2 => add(g.ribs[k]!.at, scale(g.ribs[k]!.right, side * out))
  return [at(i), at(i + 1)]
}
/** The middle of a pane, `out` metres off the middle of the way. */
export const beforePane = (g: Ribs, pane: number, out: number): Vec2 => { const [a, b] = footOf(g, pane, out); return scale(add(a, b), 0.5) }

const paneId = (glass: number, pane: number): string => `glass:${glass}:pane:${pane}`
const isGlass = (c: Pick<Collider, 'id'>): boolean => c.id.startsWith('glass:')

// ---------------------------------------------------------------- before the land

/** The whole of its floor, solid, for what the night lays before the land: no hatch comes up in it and no way goes over it. */
export const flatTunnels = (park: Pick<ParkState, 'own'>): Collider[] => (park.own?.tunnels ?? []).flatMap((t, k): Collider[] => {
  const g = ribsOf(t.path)
  return g.ribs.slice(1).map((r, i): Collider => ({ id: `glass:${k}:floor:${i}`, shape: { kind: 'wall', a: g.ribs[i]!.at, b: r.at, thickness: S.half * 2 + 0.6 }, blocksMove: true, blocksSight: false }))
})
/** Ground kept level along it and before its gateways, and nothing dug or grown there. */
export const tunnelSpots = (level: Pick<BreachLevel, 'own'>, park: ParkState): { readonly at: Vec2; readonly radius: number; readonly keep: number }[] => tunnelsIn(level, park).flatMap((t) => {
  const { ribs } = ribsOf(t.path), first = ribs[0]!, last = ribs.at(-1)!
  return [...ribs.map((r) => ({ at: r.at, radius: S.level, keep: S.half + 1 })), ...[[first, -1], [last, 1]].map(([r, k]) => { const q = r as (typeof ribs)[number]; return { at: add(q.at, scale(q.ahead, (k as number) * S.before)), radius: S.level, keep: S.half } })]
})

/** And level it is laid (the land's pads), all the way through and out of its gateways: the rails lie on its floor. */
export const tunnelPads = (level: Pick<BreachLevel, 'own'>, park: ParkState): { readonly box: { readonly min: Vec2; readonly max: Vec2 }; readonly round: number }[] =>
  tunnelSpots(level, park).map(({ at }) => ({ round: 2, box: { min: { x: at.x - S.half, z: at.z - S.half }, max: { x: at.x + S.half, z: at.z + S.half } } }))

// ---------------------------------------------------------------- on the land

/** Whether a place on the ground lies where one of them goes, or before a gateway of it. */
function onItsWay(g: GlassWay, p: Vec2): boolean {
  if (Math.abs(alongGlass(g, p).off) < S.gate) return true
  return ([[g.ribs[0]!, -1], [g.ribs.at(-1)!, 1]] as const).some(([r, k]) => { const d = sub(p, r.at), on = dot(d, r.ahead) * k; return on >= 0 && on < 3 && Math.abs(dot(d, r.right)) < S.gate })
}
/** Whether a place is in any of his glass, or so near it that what stands there would stand through a pane. */
export const inHisWay = (level: Pick<BreachLevel, 'own'>, p: Vec2): boolean => inWays(level.own?.glass ?? [], p)
const inWays = (ways: readonly GlassWay[], p: Vec2): boolean => ways.some((g) => { const { m, off } = alongGlass(g, p); return Math.abs(off) < S.half + 0.9 && (m > 0 && m < g.long || onItsWay(g, p)) })
/** Of a fence's wall what is left beside the gateways: the glass goes through where it lay, and at a corner of the pen through both. */
function cutWall(c: Collider, ways: readonly GlassWay[]): Collider[] {
  if (c.shape.kind !== 'wall') return [c]
  const { a, b } = c.shape, shape = c.shape, long = distance(a, b), n = Math.max(1, Math.ceil(long / 0.1)), at = (k: number): Vec2 => add(a, scale(sub(b, a), k / n))
  const left: [number, number][] = []
  for (let k = 0; k <= n; k++) {
    if (ways.some((g) => onItsWay(g, at(k)))) continue
    const last = left.at(-1)
    if (last !== undefined && last[1] === k - 1) last[1] = k
    else left.push([k, k])
  }
  if (left.length === 1 && left[0]![0] === 0 && left[0]![1] === n) return [c]
  // 597's class (tools/play/gates.ts on day-6's night, 2026-12-27): where the glass meets the fence aslant the cut is wider than the gateway, and one walked out of a pen that stood whole between its pier and the fence's end.
  // The fence goes on from there to the pier.
  const piers = ways.flatMap((g) => [g.ribs[0]!, g.ribs.at(-1)!].flatMap((r) => [1, -1].map((s) => add(r.at, scale(r.right, s * S.pier.off)))))
  const toPier = (from: Vec2, i: string): Collider[] => { const pier = piers.reduce((p, q) => (distance(q, from) < distance(p, from) ? q : p)), gap = distance(pier, from); return gap < 0.4 || gap > PIER_MOST ? [] : [{ ...c, id: `${c.id}:pier${i}`, shape: { ...shape, a: from, b: pier } }] }
  return left.filter(([p, q]) => ((q - p) * long) / n > 0.3).flatMap(([p, q], i) => [
    { ...c, id: `${c.id}:glass${i}`, shape: { ...shape, a: at(p), b: at(q) } },
    ...(p > 0 ? toPier(at(p), `${i}a`) : []), ...(q < n ? toPier(at(q), `${i}b`) : []),
  ])
}
/** No fence goes on to a pier farther off than this, metres: that end is another gateway's. */
const PIER_MOST = 7

/** One with its vault as high as its coaster's rails need it. */
function raised(level: BreachLevel, g: GlassWay): GlassWay {
  const path = level.own?.coasters?.find((c) => c.of.id === g.of.ride)?.path
  if (path === undefined) return g
  // As high as they come to it from where they are highest within its own thickness: a gateway stood level with the eyes of whoever came down to it in the train.
  const top = (at: Vec2, low: number, y: number): number => path.reduce((most, a, i) => {
    const b = path[(i + 1) % path.length]!, d = sub(b, a), long = Math.max(1e-6, distance(a, b)), on = dot(sub(at, a), d) / (long * long)
    return [on - S.rails.thick / long, on + S.rails.thick / long].reduce((m, t) => { const k = Math.max(0, Math.min(1, t)), q = a.y + (b.y - a.y) * k; return q < low && distance(add(a, scale(d, k)), at) < S.rails.thick + 0.3 ? Math.max(m, q) : m }, most)
  }, y)
  // R438: of the rails that pass a rib those that go through it, and not the same track where it goes over its own tunnel: the vault had been raised to that.
  return { ...g, ribs: g.ribs.map((r) => { const low = Math.min(...path.filter((q) => distance(q, r.at) < 4).map((q) => q.y)) + 2.6, p = path.reduce((a, b) => (b.y < low && (a.y >= low || distance(b, r.at) < distance(a, r.at)) ? b : a)); return { ...r, rise: distance(p, r.at) > 4 ? 0 : Math.max(0, top(r.at, low, p.y) - r.y - S.rails.over) } }) }
}
/** Where a coaster's rails come down through it at the height of a body, or of its legs: he goes by them, along the glass. */
function railsAt(level: BreachLevel, g: GlassWay, k: number): Collider[] {
  const R = S.rails, c = level.own?.coasters?.find((x) => x.of.id === g.of.ride)
  return c === undefined ? [] : c.path.flatMap((p, i): Collider[] => {
    const q = c.path[(i + 1) % c.path.length]!, { m, off } = alongGlass(g, p)
    if (Math.abs(off) > 1 || (m <= 0 && dot(sub(p, g.ribs[0]!.at), g.ribs[0]!.ahead) < -4) || (m >= g.long && dot(sub(p, g.ribs.at(-1)!.at), g.ribs.at(-1)!.ahead) > 4)) return []
    const ground = groundAt(level, p), [from, to] = [Math.min(p.y, q.y) - R.under, Math.max(p.y, q.y) + 0.1]
    return to - ground < HEIGHTS.step || from - ground > HEIGHTS.you.stand + 0.1 ? [] : [{ id: `glass:${k}:rails:${i}`, shape: { kind: 'wall', a: { x: p.x, z: p.z }, b: { x: q.x, z: q.z }, thickness: R.wide }, blocksMove: true, blocksSight: false, band: { from, to } }]
  })
}
/** How high it comes, over its box: what a cabin has to clear. */
export const tunnelTops = (level: BreachLevel, park: ParkState): { readonly box: { readonly min: Vec2; readonly max: Vec2 }; readonly top: number }[] => tunnelsIn(level, park).flatMap((t) => t.path.filter((_, i) => i % 3 === 0).map((p) => ({ box: { min: { x: p.x - S.half, z: p.z - S.half }, max: { x: p.x + S.half, z: p.z + S.half } }, top: groundAt(level, p) + S.high })))

/** The level with his rides' glass standing on its ground, in place of its footprint, and its gateways cut in the fences. */
export function withTunnels(level: BreachLevel, park: ParkState): BreachLevel {
  const own = tunnelsIn(level, park)
  if (own.length === 0) return level
  const glass = own.map((of): GlassWay => raised(level, { of, ...ribsOf(of.path, (p) => groundAt(level, p)) })), pens = new Set<number>(own.map((t) => t.pen))
  const kept = level.geometry.colliders.filter((c) => !isGlass(c)).flatMap((c) => { const pen = /^(?:fence|gate):(\d+):/.exec(c.id)?.[1]; return pen !== undefined && pens.has(Number(pen)) ? cutWall(c, glass.filter((g) => (g.of.pen as number) === Number(pen))) : c.id.startsWith('bollard:') && c.shape.kind === 'circle' && inWays(glass, c.shape.center) ? [] : [c] })
  const stands = glass.flatMap((g, k): Collider[] => {
    const band = (i: number, j: number, over = -0.6): { readonly from: number; readonly to: number } => { const ys = [g.ribs[i]!.y, g.ribs[j]!.y]; return { from: Math.min(...ys) + over, to: Math.max(...ys) + S.high + Math.max(g.ribs[i]!.rise, g.ribs[j]!.rise) } }
    const panes = Array.from({ length: panesOf(g) }, (_, p): Collider => { const [a, b] = footOf(g, p); return { id: paneId(k, p), shape: { kind: 'wall', a, b, thickness: 0.14 }, blocksMove: true, blocksSight: false, band: band(p >> 1, (p >> 1) + 1) } })
    const piers = [g.ribs[0]!, g.ribs.at(-1)!].flatMap((r, e) => [1, -1].map((s): Collider => ({ id: `glass:${k}:pier:${e}${s > 0 ? 'a' : 'b'}`, shape: { kind: 'circle', center: add(r.at, scale(r.right, s * S.pier.off)), radius: S.pier.radius }, blocksMove: true, blocksSight: true, band: band(e * (g.ribs.length - 1), e * (g.ribs.length - 1)) })))
    // Over a gateway hangs what no large one gets under.
    const over = [g.ribs[0]!, g.ribs.at(-1)!].map((r, e): Collider => ({ id: `glass:${k}:lintel:${e}`, shape: { kind: 'wall', a: add(r.at, scale(r.right, -S.pier.off)), b: add(r.at, scale(r.right, S.pier.off)), thickness: 0.3 }, blocksMove: true, blocksSight: false, band: band(e * (g.ribs.length - 1), e * (g.ribs.length - 1), S.lintel) }))
    return [...panes, ...piers, ...over, ...railsAt(level, g, k)]
  })
  const on: OwnLevel = { ...level.own!, glass }
  return { ...level, own: on, geometry: { ...level.geometry, colliders: [...kept, ...stands] } }
}
/** A piece of a pen's fence as it is drawn, less what a gateway takes: from `a` to `b`, for whoever draws it from its own ends. */
export function besideGates(level: Pick<BreachLevel, 'own'>, pen: PenId, a: Vec2, b: Vec2): readonly (readonly [Vec2, Vec2])[] {
  const ways = level.own?.glass?.filter((g) => g.of.pen === pen) ?? []
  if (ways.length === 0) return [[a, b]]
  return cutWall({ id: '', shape: { kind: 'wall', a, b, thickness: 0.1 }, blocksMove: true, blocksSight: false }, ways).map((c) => (c.shape.kind === 'wall' ? [c.shape.a, c.shape.b] as const : [a, b] as const))
}

// ---------------------------------------------------------------- tonight

export const glassOf = (level: Pick<BreachLevel, 'own'>): readonly GlassWay[] => level.own?.glass ?? []
/** All of it whole. */
export const startGlass = (level: Pick<BreachLevel, 'own'>): readonly GlassNight[] | undefined => (glassOf(level).length === 0 ? undefined : glassOf(level).map((g) => ({ hurt: Array.from({ length: panesOf(g) }, () => 0) })))
/** How broken a pane is by what it has taken. */
export const brokenBy = (hurt: number): 0 | 1 | 2 | 3 => (hurt >= G.holds ? 3 : hurt >= G.webs ? 2 : hurt >= G.stars ? 1 : 0)
/** Of all of them, the ids of those that are gone. */
const goneKept = new WeakMap<readonly GlassNight[], ReadonlySet<string>>()
export function goneOf(glass: readonly GlassNight[] | undefined): ReadonlySet<string> {
  if (glass === undefined) return NONE
  let out = goneKept.get(glass)
  if (out === undefined) goneKept.set(glass, (out = new Set(glass.flatMap((g, k) => g.hurt.flatMap((h, p) => (h >= G.holds ? [paneId(k, p)] : []))))))
  return out
}
const NONE: ReadonlySet<string> = new Set()
/** The animals whose bodies he can walk into: not one that stands with its nose at a pane that is whole. */
export const thisSide = (actors: readonly Actor[], glass: readonly GlassNight[]): readonly Actor[] => actors.filter((a) => a.atPane === undefined || (glass[a.atPane.glass]?.hurt[a.atPane.pane] ?? G.holds) >= G.holds)

/** Where a place on the ground is by one of them: metres along it, and off its middle, to the right more than nothing. */
export function alongGlass(g: GlassWay, p: Vec2): { readonly m: number; readonly off: number } {
  let best = { m: 0, off: Infinity }
  for (let i = 1; i < g.ribs.length; i++) {
    const a = g.ribs[i - 1]!, b = g.ribs[i]!, d = sub(b.at, a.at), l2 = Math.max(1e-9, dot(d, d)), t = Math.max(0, Math.min(1, dot(sub(p, a.at), d) / l2)), q = add(a.at, scale(d, t)), off = sub(p, q), metres = distance(p, q)
    if (metres < Math.abs(best.off)) best = { m: a.m + (b.m - a.m) * t, off: dot(off, { x: -d.z, z: d.x }) >= 0 ? metres : -metres }
  }
  return best
}
/** The one he is in, on its floor and between its gateways; null when he is in none. */
export function glassAt(level: BreachLevel, you: { readonly at: Vec2; readonly feet?: number; readonly underground?: unknown }): number | null {
  if (you.underground != null) return null
  const all = glassOf(level)
  for (let k = 0; k < all.length; k++) {
    const g = all[k]!, { m, off } = alongGlass(g, you.at)
    if (Math.abs(off) < S.half - 0.05 && m > 0.05 && m < g.long - 0.05 && (you.feet === undefined || Math.abs(you.feet - g.ribs[Math.min(g.ribs.length - 1, Math.round((m / g.long) * (g.ribs.length - 1)))]!.y) < 2)) return k
  }
  return null
}
/** The pane beside a place along one, on a side. */
export const paneAt = (g: GlassWay, m: number, side: 1 | -1): number => {
  let i = 0
  while (i < g.ribs.length - 2 && g.ribs[i + 1]!.m < m) i++
  return i * 2 + (side > 0 ? 0 : 1)
}

/** A blow on a pane, `by` whom and how hard: what it has taken then, and what of it is seen and heard. */
export function strikePane(level: BreachLevel, b: BreachState, glass: number, pane: number, hard: number, by: ActorId | 'headline' | 'you' | 'itself', events: GameEvent[]): BreachState {
  const was = b.glass?.[glass], g = glassOf(level)[glass]
  if (was === undefined || g === undefined || was.hurt[pane] === undefined || was.hurt[pane]! >= G.holds || hard <= 0) return b
  const before = was.hurt[pane]!, now = Math.min(G.holds, before + hard), at: Spot = { ...beforePane(g, pane, S.half), y: g.ribs[pane >> 1]!.y + 1.5 }, say = (what: 'struck' | 'gives' | 'gone'): void => void events.push({ kind: 'pane', glass, pane, at, what, broken: brokenBy(now), by })
  if (now >= G.holds) say('gone')
  else { if (by !== 'itself') say('struck'); if (now >= G.gives) say('gives') }
  return { ...b, glass: b.glass!.map((x, k) => (k === glass ? { ...x, hurt: x.hurt.map((h, p) => (p === pane ? now : h)) } : x)) }
}

/** The panes the straight line of a shot goes through, by what stands whole of them. */
export function shotThrough(level: BreachLevel, glass: readonly GlassNight[] | undefined, from: Vec2, to: Vec2): { readonly glass: number; readonly pane: number }[] {
  if (glass === undefined) return []
  const cross = (a: Vec2, b: Vec2, c: Vec2): number => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)
  return glassOf(level).flatMap((g, k) => Array.from({ length: panesOf(g) }, (_, pane) => pane).filter((pane) => {
    if (glass[k]!.hurt[pane]! >= G.holds) return false
    const [a, b] = footOf(g, pane)
    return cross(from, to, a) * cross(from, to, b) < 0 && cross(a, b, from) * cross(a, b, to) < 0
  }).map((pane) => ({ glass: k, pane })))
}

/** A place kept to one side of the glass that goes through a pen, and so far off it: the side `by` is on. */
export function besideGlass(path: readonly Vec2[], by: Vec2, p: Vec2, clear: number): Vec2 {
  const near = (q: Vec2): { at: Vec2; off: number } => {
    let best = { at: path[0]!, off: Infinity }
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]!, d = sub(path[i]!, a), t = Math.max(0, Math.min(1, dot(sub(q, a), d) / Math.max(1e-9, dot(d, d)))), at = { x: a.x + d.x * t, z: a.z + d.z * t }, gap = distance(q, at)
      if (gap < Math.abs(best.off)) best = { at, off: (q.x - at.x) * -d.z + (q.z - at.z) * d.x >= 0 ? gap : -gap }
    }
    return best
  }
  const k = near(by).off >= 0 ? 1 : -1, { at, off } = near(p)
  if (off * k >= clear) return p
  // Square to the way there, on its own side.
  const i = Math.max(1, path.findIndex((q, n) => n > 0 && distance(q, at) + distance(path[n - 1]!, at) < distance(q, path[n - 1]!) + 1e-3)), d = sub(path[i]!, path[i - 1]!), l = Math.max(1e-9, exact.hypot2(d.x, d.z))
  const o = scale({ x: -d.z / l, z: d.x / l }, k * clear)
  return { x: at.x + o.x, z: at.z + o.z }
}

/** A closed round kept to `by`'s side of the glass, within `box`: along it where it went over, with as few corners as leave every straight between them clear of it. */
export function ringBeside(ring: readonly Vec2[], path: readonly Vec2[], by: Vec2, box: { readonly min: Vec2; readonly max: Vec2 }): readonly Vec2[] {
  const inBox = (p: Vec2): Vec2 => ({ x: Math.min(box.max.x, Math.max(box.min.x, p.x)), z: Math.min(box.max.z, Math.max(box.min.z, p.z)) }), clear = (p: Vec2): boolean => distance(besideGlass(path, by, p, S.off - 1), p) < 1e-6
  const dense = ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length]!, n = Math.max(1, Math.round(distance(p, q) / 3)); return Array.from({ length: n }, (_, k) => add(p, scale(sub(q, p), k / n))) })
  const kept = dense.map((p) => inBox(besideGlass(path, by, p, S.off))).filter(clear), n = kept.length
  if (n < 3) return ring
  const straight = (i: number, j: number): boolean => {
    const a = kept[i]!, b = kept[j % n]!, d = sub(b, a), l = Math.max(1e-9, distance(a, b))
    for (let t = 0; t <= l; t += 1.5) if (!clear(add(a, scale(d, t / l)))) return false
    for (let k = i + 1; k < j; k++) if (Math.abs((kept[k]!.x - a.x) * d.z - (kept[k]!.z - a.z) * d.x) / l > 1.5) return false
    return true
  }
  const out: Vec2[] = []
  for (let i = 0; i < n;) { out.push(kept[i]!); let j = i + 1; while (j < n && straight(i, j + 1)) j++; i = j }
  const apart = out.filter((p, i) => i === 0 || distance(p, out[i - 1]!) > 3)
  return apart.length < 3 ? [kept[0]!, kept[Math.floor(n / 3)]!, kept[Math.floor((n * 2) / 3)]!] : apart
}

/** A place in a pen brought to that side of the glass through it where its animals live: its hatch's. Any other pen's stays. */
export function onOwnSide(level: Partial<Pick<BreachLevel, 'own' | 'rooms'>>, pen: PenId, p: Vec2): Vec2 {
  const g = level.own?.glass?.find((x) => x.of.pen === pen)
  if (g === undefined) return p
  const h = level.rooms?.flatMap((r) => r.pens).find((x) => x.pen === pen)
  return besideGlass(g.of.path, h?.gate.inside ?? p, p, S.off)
}

/** What of the glass a tick changes: the animals' blows, his shot, what goes on breaking by itself; and that he has been in it. */
export function stepGlass(level: BreachLevel, given: BreachState, blows: readonly GlassBlow[], shots: readonly { readonly from: Vec2; readonly to: Vec2 }[], events: GameEvent[]): BreachState {
  if (given.glass === undefined) return given
  let b = given
  for (const w of blows) {
    b = strikePane(level, b, w.glass, w.pane, w.hard, w.by, events)
    // The cracks run on into the panes beside it, and nothing is heard of those.
    const quiet: GameEvent[] = [], most = panesOf(glassOf(level)[w.glass]!)
    for (const p of [w.pane - 2, w.pane + 2]) if (p >= 0 && p < most && b.glass![w.glass]!.hurt[p]! < G.gives - 1) b = strikePane(level, b, w.glass, p, w.hard * G.beside, w.by, quiet)
  }
  for (const s of shots) for (const x of shotThrough(level, b.glass, s.from, s.to)) b = strikePane(level, b, x.glass, x.pane, G.shot, 'you', events)
  if ((b.tick as number) % Math.round(G.creepSeconds * TICK_HZ) === 0) b.glass!.forEach((g, k) => g.hurt.forEach((h, p) => { if (h >= G.gives && h < G.holds) b = strikePane(level, b, k, p, 1, 'itself', events) }))
  const k = glassAt(level, b.player)
  return k === null || b.glass![k]!.entered === true ? b : { ...b, glass: b.glass!.map((x, i) => (i === k ? { ...x, entered: true as const } : x)) }
}
