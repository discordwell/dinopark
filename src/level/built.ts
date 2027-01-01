/**
 * The houses (src/contract/houses.ts): what they are made of as the rules meet it. A plan's parts become colliders with an
 * underside and a top (`Collider.band`) and surfaces to stand on. What is asked of them (a floor, a sight, a shot, a step, a
 * way) is asked in src/core/ground with the land's.
 */
import type { House, Opening, Part, Plan } from '../contract/houses.ts'
import type { BreachLevel } from '../contract/level.ts'
import { HEIGHTS } from '../core/data/ground.ts'
import { PROPS } from '../core/data/houses/props.ts'
import { PLANS } from '../core/data/houses/plans.ts'
import type { Collider, Shape } from '../core/geom/shapes.ts'
import { add, distance, scale, sub, type Bounds, type Vec2 } from '../core/geom/vec2.ts'
import * as exact from '../core/geom/exactMath.ts'

// ---------------------------------------------------------------- frames

/** A point of a house's plan in the world: quarter turns clockwise seen from above (x east, z south). */
export function placed(h: Pick<House, 'at' | 'turn'>, p: Vec2): Vec2 {
  const [x, z] = h.turn === 0 ? [p.x, p.z] : h.turn === 1 ? [-p.z, p.x] : h.turn === 2 ? [-p.x, -p.z] : [p.z, -p.x]
  return { x: h.at.x + x, z: h.at.z + z }
}
/** The entity facing (radians about +Y) that lays a plan's frame as `placed` does. */
export const turnOf = (h: Pick<House, 'turn'>): number => (h.turn === 0 ? 0 : (-h.turn * Math.PI) / 2)

const boundsOf = (a: Vec2, b: Vec2): Bounds => ({ min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) } })
const within = (p: Vec2, b: Bounds): boolean => p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z

export function planOf(h: Pick<House, 'plan'>): Plan {
  const plan = PLANS[h.plan]
  if (plan === undefined) throw new Error(`built: no plan named ${h.plan}`)
  return plan
}

// ---------------------------------------------------------------- solids

/** The metres of a stair's run one block of it covers. */
const TREAD = 0.4

interface Solid {
  readonly shape: Shape
  readonly from: number
  readonly to: number
  readonly move: boolean
  readonly sight: boolean
  /** The wall under an opening he can get over, and one that ends at his chest (HEIGHTS.sill). */
  readonly sill?: true
}

/** The solid pieces of a wall round its openings, as stretches of its length each with a height band; a filled opening's own piece with them. */
export function wallPieces(length: number, from: number, to: number, open: readonly Opening[] = []): { readonly a: number; readonly b: number; readonly from: number; readonly to: number; readonly fill: 'wall' | Opening['fill']; readonly sill?: true }[] {
  const out: { a: number; b: number; from: number; to: number; fill: 'wall' | Opening['fill']; sill?: true }[] = []
  let at = 0
  for (const o of [...open].sort((p, q) => p.at - q.at)) {
    const a = Math.max(0, o.at - o.width / 2)
    const b = Math.min(length, o.at + o.width / 2)
    if (a > at) out.push({ a: at, b: a, from, to, fill: 'wall' })
    if (o.from > 0) out.push({ a, b, from, to: from + o.from, fill: 'wall', ...((o.fill === 'open' || o.fill === 'broken') && o.to - o.from >= HEIGHTS.sill.low && b - a >= HEIGHTS.sill.wide ? { sill: true as const } : {}) })
    if (from + o.to < to) out.push({ a, b, from: from + o.to, to, fill: 'wall' })
    if (o.fill !== 'open') out.push({ a, b, from: from + o.from, to: Math.min(to, from + o.to), fill: o.fill })
    at = Math.max(at, b)
  }
  if (at < length) out.push({ a: at, b: length, from, to, fill: 'wall' })
  return out
}

/** A rock's body: how wide it is at each height, as shares of its block, and three blocks that make its round. */
const ROCK = { levels: [{ from: 0, to: 0.5, wide: 0.95 }, { from: 0.5, to: 1, wide: 0.7 }], round: [[1, 0.45], [0.75, 0.75], [0.45, 1]] } as const
/** In so many steps a roof's body goes up to its ridge, each as high as the roof is at its middle. */
const SLOPES = 5
const box = (min: Vec2, max: Vec2): Shape => ({ kind: 'box', min, max })

function solidsOf(part: Part): Solid[] {
  switch (part.k) {
    case 'wall': {
      const len = distance(part.a, part.b)
      if (len === 0) return []
      const u = scale(sub(part.b, part.a), 1 / len)
      const along = Math.abs(u.x) > 1 - 1e-9 || Math.abs(u.z) > 1 - 1e-9
      const h = part.thick / 2
      return wallPieces(len, part.from, part.to, part.open).flatMap((p): Solid[] => {
        // A broken pane is a hole; a glass one, bars and a shut door stop you, and only the shut door is not seen through.
        if (p.fill === 'broken') return []
        const a = add(part.a, scale(u, p.a))
        const b = add(part.a, scale(u, p.b))
        // Along an axis a piece is a box, square at its ends, so a doorway is as wide as it is drawn.
        const shape: Shape = along ? box({ x: Math.min(a.x, b.x) - (u.x === 0 ? h : 0), z: Math.min(a.z, b.z) - (u.z === 0 ? h : 0) }, { x: Math.max(a.x, b.x) + (u.x === 0 ? h : 0), z: Math.max(a.z, b.z) + (u.z === 0 ? h : 0) }) : { kind: 'wall', a, b, thickness: part.thick }
        return [{ shape, from: p.from, to: p.to, move: true, sight: p.fill === 'wall' || p.fill === 'shut' || p.fill === 'leaf', ...(p.sill === true || (part.to - part.from <= HEIGHTS.past.over && part.skin !== 'skirt') ? { sill: true as const } : {}) }]
      })
    }
    case 'slab':
      // A floor at the ground is drawn only.
      return part.top - part.thick <= 0 && part.top < HEIGHTS.step && !part.walk ? [] : [{ shape: box(part.min, part.max), from: part.top - part.thick, to: part.top, move: true, sight: true }]
    case 'box':
      // A rock is round and goes in as it goes up (assets/looks/brochure/built/boxes.ts): as a block it held him, and ended his rounds, a metre and more off its corners (2027-01-01).
      if (part.skin === 'rock') {
        const [cx, cz, hx, hz] = [(part.min.x + part.max.x) / 2, (part.min.z + part.max.z) / 2, (part.max.x - part.min.x) / 2, (part.max.z - part.min.z) / 2], h = part.to - part.from
        return ROCK.levels.flatMap(({ from, to, wide }) => ROCK.round.map(([x, z]): Solid => ({ shape: box({ x: cx - hx * wide * x, z: cz - hz * wide * z }, { x: cx + hx * wide * x, z: cz + hz * wide * z }), from: part.from + h * from, to: part.from + h * to, move: part.move !== false, sight: part.sight !== false })))
      }
      return [{ shape: box(part.min, part.max), from: part.from, to: part.to, move: part.move !== false, sight: part.sight !== false }]
    case 'post':
      return [{ shape: { kind: 'circle', center: part.at, radius: part.r }, from: part.from, to: part.to, move: true, sight: true }]
    case 'rail':
      return [{ shape: { kind: 'wall', a: part.a, b: part.b, thickness: 0.12 }, from: part.base, to: part.base + 1.1, move: true, sight: false }]
    case 'gable':
      // As high at each breadth of it as its slope is there: one block up to its ridge, it ended the rounds he fired over it from its gutter at the eaves (2027-01-01).
      return Array.from({ length: 2 * SLOPES }, (_, i): Solid => {
        const across = part.ridge === 'x' ? 'z' : 'x', wide = part.max[across] - part.min[across], lo = part.min[across] + (wide * i) / (2 * SLOPES), hi = part.min[across] + (wide * (i + 1)) / (2 * SLOPES)
        return { shape: box({ ...part.min, [across]: lo }, { ...part.max, [across]: hi }), from: part.eaves, to: part.eaves + ((part.top - part.eaves) * (i < SLOPES ? i + 0.5 : 2 * SLOPES - i - 0.5)) / SLOPES, move: true, sight: part.skin !== 'glasshouse' }
      })
    case 'stair': {
      const alongX = part.up === 'e' || part.up === 'w'
      const [lo, hi] = alongX ? [part.min.x, part.max.x] : [part.min.z, part.max.z]
      const n = Math.max(1, Math.ceil((hi - lo) / TREAD))
      const out: Solid[] = []
      const rises = part.up === 'e' || part.up === 's'
      for (let i = 0; i < n; i++) {
        const a = lo + ((hi - lo) * i) / n
        const b = lo + ((hi - lo) * (i + 1)) / n
        const share = rises ? (i + 1) / n : (n - i) / n
        const top = part.from + (part.to - part.from) * share
        const [min, max] = alongX ? [{ x: a, z: part.min.z }, { x: b, z: part.max.z }] : [{ x: part.min.x, z: a }, { x: part.max.x, z: b }]
        out.push({ shape: box(min, max), from: part.from, to: top - 0.02, move: true, sight: true })
        // Its two side rails, seen through, over the tread.
        const rails: [Vec2, Vec2][] = alongX ? [[{ x: a, z: part.min.z }, { x: b, z: part.min.z }], [{ x: a, z: part.max.z }, { x: b, z: part.max.z }]] : [[{ x: part.min.x, z: a }, { x: part.min.x, z: b }], [{ x: part.max.x, z: a }, { x: part.max.x, z: b }]]
        // Low on the first tread, so one steps on from the side of the foot too.
        if (top - part.from > HEIGHTS.step) for (const [ra, rb] of rails) out.push({ shape: { kind: 'wall', a: ra, b: rb, thickness: 0.1 }, from: part.from, to: top + 1, move: true, sight: false })
      }
      return out
    }
    case 'prop': {
      const c = exact.cos(part.turn)
      const s = exact.sin(part.turn)
      const base = part.base ?? 0
      const at = (x: number, z: number): Vec2 => ({ x: part.at.x + x * c + z * s, z: part.at.z - x * s + z * c })
      return PROPS[part.what].map((p): Solid => ({
        shape: 'disc' in p ? { kind: 'circle', center: at(p.disc[0], p.disc[1]), radius: p.disc[2] } : { kind: 'wall', a: at(p.bar[0], p.bar[1]), b: at(p.bar[2], p.bar[3]), thickness: p.bar[4] },
        from: base + p.from, to: base + p.to, move: true, sight: p.sight,
      }))
    }
    case 'dress':
      return []
  }
}

/** A shape of a house's plan in the world. */
function placedShape(h: House, s: Shape): Shape {
  switch (s.kind) {
    case 'circle': return { ...s, center: placed(h, s.center) }
    case 'wall': return { ...s, a: placed(h, s.a), b: placed(h, s.b) }
    case 'box': return { kind: 'box', ...boundsOf(placed(h, s.min), placed(h, s.max)) }
  }
}

/** The colliders of the houses, each with its underside and top: ids `built:<house>:<part's kind>:<n>`, the wall under a window without glass and a wall to one's chest a `sill`. */
export function builtColliders(houses: readonly House[]): Collider[] {
  return houses.flatMap((h) => planOf(h).parts.flatMap((part, i) => solidsOf(part).map((s, j): Collider => ({
    id: `built:${h.key}:${part.k === 'prop' ? part.what : s.sill ? 'sill' : part.k}:${i}.${j}`,
    shape: placedShape(h, s.shape),
    blocksMove: s.move,
    blocksSight: s.sight,
    band: { from: s.from, to: s.to },
  }))))
}

// ---------------------------------------------------------------- surfaces

/** What is stood on over the ground: flat at `y0`, or rising from `y0` at its low x or z to `y1` at its high. */
export interface Surface {
  readonly box: Bounds
  readonly axis: 'x' | 'z' | null
  readonly y0: number
  readonly y1: number
  /** Of the box only the strip from `a` (at `y0`) to `b` (at `y1`), so wide to each side. */
  readonly strip?: { readonly a: Vec2; readonly b: Vec2; readonly half: number }
}

export function surfacesOf(houses: readonly House[]): Surface[] {
  return houses.flatMap((h) => planOf(h).parts.flatMap((part): Surface[] => {
    if (part.k === 'slab' && part.walk) return [{ box: boundsOf(placed(h, part.min), placed(h, part.max)), axis: null, y0: part.top, y1: part.top }]
    if (part.k !== 'stair') return []
    const b = boundsOf(placed(h, part.min), placed(h, part.max))
    // Where its head is, in the world.
    const mid = { x: (part.min.x + part.max.x) / 2, z: (part.min.z + part.max.z) / 2 }
    const step = part.up === 'n' ? { x: 0, z: -1 } : part.up === 's' ? { x: 0, z: 1 } : part.up === 'e' ? { x: 1, z: 0 } : { x: -1, z: 0 }
    const up = sub(placed(h, add(mid, step)), placed(h, mid))
    const axis = Math.abs(up.x) > 0.5 ? 'x' : 'z'
    const high = (axis === 'x' ? up.x : up.z) > 0
    return [{ box: b, axis, y0: high ? part.from : part.to, y1: high ? part.to : part.from }]
  }))
}

/** The height of a surface at a point of its box; beside its strip there is nothing to stand on (-Infinity). */
export const heightOn = (s: Surface, p: Vec2): number => {
  if (s.strip !== undefined) {
    const { a, b, half } = s.strip, d = sub(b, a), l2 = d.x * d.x + d.z * d.z
    const t = ((p.x - a.x) * d.x + (p.z - a.z) * d.z) / l2, aside = ((p.x - a.x) * d.z - (p.z - a.z) * d.x) / Math.sqrt(l2)
    // A hand's breadth past each end, so that where two strips meet at an angle no wedge is open between them.
    const past = STRIP_LAPS / Math.sqrt(l2)
    return aside > half || aside < -half || t < -past || t > 1 + past ? -Infinity : s.y0 + (s.y1 - s.y0) * Math.min(1, Math.max(0, t))
  }
  if (s.axis === null) return s.y0
  const [lo, hi, at] = s.axis === 'x' ? [s.box.min.x, s.box.max.x, p.x] : [s.box.min.z, s.box.max.z, p.z]
  return s.y0 + (s.y1 - s.y0) * Math.min(1, Math.max(0, (at - lo) / (hi - lo)))
}

/** Metres a strip goes on past its ends. */
export const STRIP_LAPS = 0.25

/** Whether a place stands on the ground the houses take. */
export const inArea = (level: Pick<BreachLevel, 'houses'>, p: Vec2): boolean => level.houses?.area.some((b) => within(p, b)) ?? false
