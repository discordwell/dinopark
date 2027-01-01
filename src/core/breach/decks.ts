/**
 * 348 (playtest far-8, 552 to 575, the worst of its sitting: "I wanted to climb it and look over the pens: the rail pushed me along and under it instead, three tries"): the feeding deck by every pen is what it is drawn
 * as: its stair is climbed, one walks about on it, and from up there one sees over the fence. Its planks, treads, rails and legs are the art's own (platform.deck), measured in its own frame: +Z looks to the pen.
 * Until 2026-12-26 its stair was a box and its floor a roof.
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { OwnFloor } from '../../contract/ownPark.ts'
import type { ParkState } from '../../contract/park.ts'
import { shapeBounds, type Collider } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { groundAt } from '../ground/world.ts'
import { YARD } from '../data/yard.ts'
import { HEIGHTS } from '../data/ground.ts'
import type { EntityView } from '../../contract/view.ts'
import { onRectangle } from '../land/bodies.ts'
import { breachScenery } from '../view/firstPersonView.ts'

type At = readonly [x: number, z: number]
export const DECK = {
  /** Its planks' top over its foot, and how thick it is with its beams. */
  high: 2.69, thick: 0.45,
  /** Its planks: pieces from one end of their middle line to the other, so wide to each side. */
  planks: [{ a: [-5.42, 0], b: [1.08, 0], half: 2.73 }, { a: [1.06, 1.12], b: [5.42, 1.12], half: 1.61 }] as readonly { readonly a: At; readonly b: At; readonly half: number }[],
  stair: { foot: [5.97, -1.56] as At, head: [1.06, -1.56] as At, half: 0.97, /** The body under it, in so many lengths. */ lengths: 7 },
  /** Its rails, from end to end; the one before the pen hangs down between its two ends, and there one stands at the open edge. */
  rails: [[[-5.26, -2.57], [-5.26, 2.57]], [[5.26, -0.3], [5.26, 2.57]], [[-5.25, -2.54], [-0.07, -2.54]], [[-5.29, 2.56], [-3.01, 2.56]], [[3.2, 2.56], [5.29, 2.56]]] as readonly (readonly [At, At])[],
  rail: 1.08,
  /** And those of the stair, at both its sides. */
  stairRails: [-2.5, -0.61],
  /** The ground at the stair's foot no farther than this under or over the deck's own foot: its lowest tread meets it. */
  meets: 1.3,
} as const

interface Deck { readonly key: string; readonly y: number; readonly to: (p: At) => Vec2; /** And back. */ readonly own: (p: Vec2) => At; /** A piece of it, square in its own frame, as shapes on the ground. */ readonly square: (r: readonly [x0: number, x1: number, z0: number, z1: number]) => readonly Collider['shape'][] }
/** A thing of the night in its own frame, as large as it stands. */
function framed(level: BreachLevel, e: EntityView): Deck {
  const c = exact.cos(e.facing) * e.scale, s = exact.sin(e.facing) * e.scale
  return { key: e.key, y: groundAt(level, e.at), to: ([x, z]) => ({ x: e.at.x + x * c + z * s, z: e.at.z - x * s + z * c }), own: (p) => { const [dx, dz, k] = [p.x - e.at.x, p.z - e.at.z, e.scale * e.scale]; return [(dx * c - dz * s) / k, (dx * s + dz * c) / k] }, square: (r) => onRectangle(r, e.at, e.facing, e.scale) }
}
const decksOf = (level: BreachLevel, drawn: readonly EntityView[]): readonly Deck[] => drawn.filter((e) => e.asset === 'platform.deck').map((e) => framed(level, e))

const strip = (a: Vec2, b: Vec2, half: number, y0: number, y1: number): OwnFloor => {
  const by = half + 0.3
  return { box: { min: { x: Math.min(a.x, b.x) - by, z: Math.min(a.z, b.z) - by }, max: { x: Math.max(a.x, b.x) + by, z: Math.max(a.z, b.z) + by } }, axis: null, y0, y1, strip: { a, b, half } }
}

/** The level with every feeding deck to be climbed: after its heights (heights.ts), whose bodies of it these take the place of. */
export function withDecks(level: BreachLevel, park: ParkState): BreachLevel {
  const drawn = breachScenery(level, park).entities, decks = decksOf(level, drawn), yards = drawn.filter((e) => e.asset === 'building.yard').map((e) => framed(level, e))
  if (decks.length + yards.length === 0) return level
  const D = DECK, floors: OwnFloor[] = [], bodies: Collider[] = [], stands = new Set<string>()
  for (const { key, y, to, square } of decks) {
    stands.add(key)
    const top = y + D.high, wall = (id: string, a: Vec2, b: Vec2, thickness: number, from: number, up: number): void => void bodies.push({ id: `${key}:${id}`, shape: { kind: 'wall', a, b, thickness }, blocksMove: true, blocksSight: false, band: { from, to: up } })
    const block = (id: string, r: readonly [number, number, number, number], from: number, up: number): void => square(r).forEach((shape, i) => void bodies.push({ id: `${key}:${id}${i === 0 ? '' : `:${i}`}`, shape, blocksMove: true, blocksSight: false, band: { from, to: up } }))
    const meets = groundAt(level, to(D.stair.foot)), foot = Math.max(y - D.meets, Math.min(y + D.meets, meets)), S = D.stair, on = (t: number): At => [S.foot[0] + (S.head[0] - S.foot[0]) * t, S.foot[1]]
    floors.push(...D.planks.map((p) => strip(to(p.a), to(p.b), p.half, top, top)), strip(to(S.foot), to(S.head), S.half, foot, top))
    // Under the planks one walks bent or not at all, as under any floor.
    D.planks.forEach((p, i) => block(`floor:${i}`, [p.a[0], p.b[0], p.a[1] - p.half, p.a[1] + p.half], top - D.thick, top - 0.02))
    D.rails.forEach(([a, b], i) => wall(`rail:${i}`, to(a), to(b), 0.14, top - 0.1, top + D.rail))
    for (let k = 0; k < S.lengths; k++) {
      const [t0, t1] = [k / S.lengths, (k + 1) / S.lengths], low = foot + (top - foot) * t0, high = foot + (top - foot) * t1
      // Not over the tread: whoever goes up it steps on it.
      if (low - foot > 0.4) block(`stairs:${k}`, [on(t1)[0], on(t0)[0], S.foot[1] - S.half + 0.1, S.foot[1] + S.half - 0.1], foot - 1, low - 0.05)
      D.stairRails.forEach((z, i) => wall(`rail:s${i}:${k}`, to([on(t0)[0], z]), to([on(t1)[0], z]), 0.12, low - 0.6, high + D.rail))
    }
  }
  // The dock of a keepers' yard and the steps up to it (data/yard.ts): boards one walks on, over a wall of a man's height and more.
  for (const { key, y, to, square } of yards) {
    const { dock, steps, scale: k } = YARD, top = y + dock.high * k, mid = (dock.z[0] + dock.z[1]) / 2, half = ((dock.z[1] - dock.z[0]) / 2) * k, tread = (steps.foot - dock.z[1]) / steps.treads
    const block = (id: string, r: readonly [number, number, number, number], up: number): void => square(r).forEach((shape, i) => void bodies.push({ id: `${key}:${id}${i === 0 ? '' : `:${i}`}`, shape, blocksMove: true, blocksSight: true, band: { from: y - 1, to: up } }))
    floors.push(strip(to([dock.x[0], mid]), to([dock.x[1], mid]), half, top, top), strip(to([steps.x, steps.foot]), to([steps.x, dock.z[1]]), steps.half * k, groundAt(level, to([steps.x, steps.foot])), top))
    block('dock', [...dock.x, ...dock.z], top - 0.05)
    // The lowest as high as nobody steps from beside it: under the slope he goes up there was room for him.
    for (let n = 1; n < steps.treads; n++) block(`steps:${n}`, [steps.x - steps.half, steps.x + steps.half, steps.foot - (n + 1) * tread, steps.foot - n * tread], y + Math.max(HEIGHTS.step + 0.05, ((top - y) * n) / steps.treads - 0.05))
  }
  const its = (id: string): string | undefined => /^seen:(view:\d+)(#|:over:)/.exec(id)?.[1]
  // In the place of its stair's alone: the posts under it stay (till 2027-01-01 they went with the stair, and he walked through them).
  const ofStair = (c: Collider): boolean => {
    const { min, max } = shapeBounds(c.shape), [x, z] = decks.find((d) => d.key === its(c.id))!.own({ x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }), S = D.stair
    return x > S.head[0] - 0.3 && x < S.foot[0] + 0.3 && Math.abs(z - S.foot[1]) < S.half + 0.3
  }
  const colliders = level.geometry.colliders.filter((c) => !stands.has(its(c.id) ?? '') || (!c.id.includes(':over:') && !ofStair(c))).map((c): Collider => {
    const leg = /^(view:\d+):leg:/.exec(c.id)?.[1], d = leg === undefined ? undefined : decks.find((x) => x.key === leg)
    return d === undefined ? c : { ...c, band: { from: d.y - 1, to: d.y + D.high - D.thick } }
  })
  return { ...level, decks: floors, geometry: { ...level.geometry, colliders: [...colliders, ...bodies] } }
}
