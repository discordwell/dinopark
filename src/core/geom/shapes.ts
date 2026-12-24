import * as exact from './exactMath.ts'
import { add, dot, length, scale, sub, type Bounds, type Vec2 } from './vec2.ts'

/**
 * A collider's outline on the ground plane. A wall is the segment `a`-`b` grown by half its
 * thickness on every side, so its ends are round and walls that share an end join without a seam.
 */
export type Shape =
  | { readonly kind: 'wall'; readonly a: Vec2; readonly b: Vec2; readonly thickness: number }
  | { readonly kind: 'box'; readonly min: Vec2; readonly max: Vec2 }
  | { readonly kind: 'circle'; readonly center: Vec2; readonly radius: number }

/** A fence blocks movement and not sight; a hedge might block sight and not movement. */
export interface Collider {
  readonly id: string
  readonly shape: Shape
  readonly blocksMove: boolean
  readonly blocksSight: boolean
  /**
   * How high it stands, world metres (0: the guests' ground), from its underside (`from`) to its top (`to`): what is lower
   * is stepped over or seen over, what is higher walked under. Absent: from the ground up without end. Read on a night whose
   * things have heights (`BreachLevel.heights`, src/core/ground).
   */
  readonly band?: { readonly from: number; readonly to: number }
  /** How high what it was laid for truly is, world metres, where that is lower than `band` says or there is no band: what a walker gets over (breach/pastThings.ts), and nothing else. */
  readonly top?: number
  /** It blocks sight only from farther off than this, metres: leaves one creeps into, seen through from close by. */
  readonly soft?: number
  /**
   * Whom it does not stop. `person`: posts a person goes between and a hunter does not. `animal`: bent steel a person goes round and
   * whatever tore it goes over or through.
   */
  readonly lets?: 'person' | 'animal'
}

export function shapeBounds(shape: Shape): Bounds {
  switch (shape.kind) {
    case 'wall': {
      const r = shape.thickness / 2
      return {
        min: { x: Math.min(shape.a.x, shape.b.x) - r, z: Math.min(shape.a.z, shape.b.z) - r },
        max: { x: Math.max(shape.a.x, shape.b.x) + r, z: Math.max(shape.a.z, shape.b.z) + r },
      }
    }
    case 'box':
      return { min: shape.min, max: shape.max }
    case 'circle': {
      const { center: c, radius: r } = shape
      return { min: { x: c.x - r, z: c.z - r }, max: { x: c.x + r, z: c.z + r } }
    }
  }
}

/** How far `p` is outside a shape (negative inside), and the way out from its nearest surface point. */
export interface SurfaceDistance {
  readonly distance: number
  readonly normal: Vec2
}

export function signedDistance(shape: Shape, p: Vec2): SurfaceDistance {
  switch (shape.kind) {
    case 'circle':
      return awayFrom(p, shape.center, shape.radius, { x: 1, z: 0 })
    case 'wall': {
      const ab = sub(shape.b, shape.a)
      const l = length(ab)
      const across = l === 0 ? { x: 1, z: 0 } : { x: -ab.z / l, z: ab.x / l }
      return awayFrom(p, closestOnSegment(shape.a, shape.b, p), shape.thickness / 2, across)
    }
    case 'box': {
      const { min, max } = shape
      const inside = { x: clamp(p.x, min.x, max.x), z: clamp(p.z, min.z, max.z) }
      if (inside.x !== p.x || inside.z !== p.z) return awayFrom(p, inside, 0, { x: 1, z: 0 })
      const exits = [
        { depth: p.x - min.x, normal: { x: -1, z: 0 } },
        { depth: max.x - p.x, normal: { x: 1, z: 0 } },
        { depth: p.z - min.z, normal: { x: 0, z: -1 } },
        { depth: max.z - p.z, normal: { x: 0, z: 1 } },
      ]
      const nearest = exits.reduce((best, exit) => (exit.depth < best.depth ? exit : best))
      return { distance: -nearest.depth, normal: nearest.normal }
    }
  }
}

/** `signedDistance` and nothing else of it, to the last bit, for what asks it of every half metre of a park. */
export function gapTo(shape: Shape, x: number, z: number): number {
  if (shape.kind === 'circle') return exact.hypot2(x - shape.center.x, z - shape.center.z) - shape.radius
  if (shape.kind === 'wall') {
    const { a, b } = shape, ux = b.x - a.x, uz = b.z - a.z, ll = ux * ux + uz * uz
    const t = ll === 0 ? 0 : clamp(((x - a.x) * ux + (z - a.z) * uz) / ll, 0, 1)
    return (ll === 0 ? exact.hypot2(x - a.x, z - a.z) : exact.hypot2(x - (a.x + ux * t), z - (a.z + uz * t))) - shape.thickness / 2
  }
  const { min, max } = shape, qx = clamp(x, min.x, max.x), qz = clamp(z, min.z, max.z)
  if (qx !== x || qz !== z) return exact.hypot2(x - qx, z - qz)
  return -Math.min(x - min.x, max.x - x, z - min.z, max.z - z)
}

/**
 * The smallest t in [0, maxT] at which `o + t * d` is on or inside the shape, or null. A ray that
 * starts inside hits at 0. `d` need not have length 1.
 */
export function rayHit(shape: Shape, o: Vec2, d: Vec2, maxT: number): number | null {
  switch (shape.kind) {
    case 'circle':
      return rayCircle(o, d, shape.center, shape.radius, maxT)
    case 'box':
      return raySlab(o, d, shape.min, shape.max, maxT)
    case 'wall': {
      const { a, b } = shape
      const r = shape.thickness / 2
      const ab = sub(b, a)
      const l = length(ab)
      if (l === 0) return rayCircle(o, d, a, r, maxT)
      // The straight part is a box in the wall's own frame: u runs from a to b, v across it.
      const u = scale(ab, 1 / l)
      const toLocal = (w: Vec2): Vec2 => ({ x: dot(w, u), z: u.x * w.z - u.z * w.x })
      const hits = [
        raySlab(toLocal(sub(o, a)), toLocal(d), { x: 0, z: -r }, { x: l, z: r }, maxT),
        rayCircle(o, d, a, r, maxT),
        rayCircle(o, d, b, r, maxT),
      ].filter((t) => t !== null)
      return hits.length ? Math.min(...hits) : null
    }
  }
}

/**
 * The stretch of t in [0, 1] over which `o + t * d` is inside the shape, or null. A wall's round ends are part of it, so a
 * wall's stretch runs from its first entry to its last exit.
 */
export function raySpan(shape: Shape, o: Vec2, d: Vec2): readonly [number, number] | null {
  const cut = (s: readonly [number, number] | null): readonly [number, number] | null => {
    if (s === null) return null
    const a = Math.max(0, s[0])
    const b = Math.min(1, s[1])
    return a <= b ? [a, b] : null
  }
  switch (shape.kind) {
    case 'circle':
      return cut(spanCircle(o, d, shape.center, shape.radius))
    case 'box':
      return cut(spanBox(o, d, shape.min, shape.max))
    case 'wall': {
      const { a, b } = shape
      const r = shape.thickness / 2
      const ab = sub(b, a)
      const l = length(ab)
      if (l === 0) return cut(spanCircle(o, d, a, r))
      const u = scale(ab, 1 / l)
      const toLocal = (w: Vec2): Vec2 => ({ x: dot(w, u), z: u.x * w.z - u.z * w.x })
      const spans = [spanBox(toLocal(sub(o, a)), toLocal(d), { x: 0, z: -r }, { x: l, z: r }), spanCircle(o, d, a, r), spanCircle(o, d, b, r)].filter((s) => s !== null)
      return spans.length === 0 ? null : cut([Math.min(...spans.map((s) => s[0])), Math.max(...spans.map((s) => s[1]))])
    }
  }
}

function spanCircle(o: Vec2, d: Vec2, c: Vec2, r: number): readonly [number, number] | null {
  const m = sub(o, c)
  const k = dot(m, m) - r * r
  const a = dot(d, d)
  if (a === 0) return k <= 0 ? [-Infinity, Infinity] : null
  const b = dot(m, d)
  const disc = b * b - a * k
  if (disc < 0) return null
  const root = Math.sqrt(disc)
  return [(-b - root) / a, (-b + root) / a]
}

function spanBox(o: Vec2, d: Vec2, min: Vec2, max: Vec2): readonly [number, number] | null {
  const x = slab(o.x, d.x, min.x, max.x)
  const z = slab(o.z, d.z, min.z, max.z)
  if (!x || !z) return null
  const span = [Math.max(x[0], z[0]), Math.min(x[1], z[1])] as const
  return span[0] <= span[1] ? span : null
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v))

function closestOnSegment(a: Vec2, b: Vec2, p: Vec2): Vec2 {
  const ab = sub(b, a)
  const ll = dot(ab, ab)
  return ll === 0 ? a : add(a, scale(ab, clamp(dot(sub(p, a), ab) / ll, 0, 1)))
}

/** Distance from `p` to a disc of `radius` around `q`; `fallback` is the way out when p is exactly at q. */
function awayFrom(p: Vec2, q: Vec2, radius: number, fallback: Vec2): SurfaceDistance {
  const d = sub(p, q)
  const l = length(d)
  return l === 0 ? { distance: -radius, normal: fallback } : { distance: l - radius, normal: scale(d, 1 / l) }
}

function rayCircle(o: Vec2, d: Vec2, c: Vec2, r: number, maxT: number): number | null {
  const m = sub(o, c)
  const k = dot(m, m) - r * r
  if (k <= 0) return 0
  const a = dot(d, d)
  const b = dot(m, d)
  const disc = b * b - a * k
  if (b >= 0 || disc < 0) return null
  const t = (-b - Math.sqrt(disc)) / a
  return t <= maxT ? t : null
}

function raySlab(o: Vec2, d: Vec2, min: Vec2, max: Vec2, maxT: number): number | null {
  const x = slab(o.x, d.x, min.x, max.x)
  const z = slab(o.z, d.z, min.z, max.z)
  if (!x || !z) return null
  const t0 = Math.max(0, x[0], z[0])
  return t0 <= Math.min(maxT, x[1], z[1]) ? t0 : null
}

/** The span of t over which `o + t * d` lies in [lo, hi] on one axis. */
function slab(o: number, d: number, lo: number, hi: number): readonly [number, number] | null {
  if (d === 0) return o < lo || o > hi ? null : [-Infinity, Infinity]
  const ta = (lo - o) / d
  const tb = (hi - o) / d
  return ta < tb ? [ta, tb] : [tb, ta]
}
