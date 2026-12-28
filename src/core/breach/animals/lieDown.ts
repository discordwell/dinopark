/**
 * Where a hunter that is shot dead comes to lie (`Actor.rests`). The owner, 2026-12-27: "Fix clipping." It fell where it stood, thrown back along the shot, and as it faced; nothing asked whether there was room there for
 * the six feet of it and its tail: of three hours of nights the dead were seen for 36 seconds an hour lying through wire, a gate, a bank or in the ground (tools/play/clips.ts). A fallen one covers a strip of ground to its
 * right (FALLEN). Of the places it may slide to and the ways it may turn as it falls, it takes the least where all of that strip lies on one slope and nothing stands in it.
 */
import type { Actor, BreachState } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { FALLEN } from '../../data/animals.ts'
import { collidersIn } from '../../geom/colliders.ts'
import * as exact from '../../geom/exactMath.ts'
import { raycast } from '../../geom/ray.ts'
import { signedDistance, type Collider } from '../../geom/shapes.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import { floorAt, isBore, worldOf } from '../../ground/world.ts'
import { inAJeep } from '../../journey/jeep.ts'

export type Rests = NonNullable<Actor['rests']>
type Kind = keyof typeof FALLEN.strip
export const lies = (kind: Actor['kind']): kind is Kind => kind in FALLEN.strip

/** The places of its strip, `by` metres apart: ahead of where it lies and to its right. */
const places = new Map<Kind, readonly { readonly ahead: number; readonly right: number }[]>()
function stripOf(kind: Kind): readonly { readonly ahead: number; readonly right: number }[] {
  let of = places.get(kind)
  if (of === undefined) {
    const { ahead, back, right } = FALLEN.strip[kind], [n, m] = [Math.ceil((ahead + back) / FALLEN.by), Math.ceil(right / FALLEN.by)]
    places.set(kind, (of = Array.from({ length: (n + 1) * (m + 1) }, (_, i) => ({ ahead: -back + ((ahead + back) * (i % (n + 1))) / n, right: (right * Math.floor(i / (n + 1))) / m }))))
  }
  return of
}
/** Where a place of its strip is on the ground, for one that lies at `at`, turned to `facing`. */
export function onStrip(at: Vec2, facing: number, p: { readonly ahead: number; readonly right: number }): Vec2 {
  const [s, c] = [exact.sin(facing), exact.cos(facing)]
  return { x: at.x - s * p.ahead + c * p.right, z: at.z - c * p.ahead - s * p.right }
}

interface Round { readonly level: BreachLevel; readonly kind: Kind; readonly feet: number; readonly jeeps: BreachState['jeeps']; readonly you: Vec2; readonly others: readonly Vec2[] }

/** How it lies there: on what slope, and how many places of its strip are in something, or off that slope; none past `most` is counted. */
function layOut({ level, kind, feet, jeeps, you, others }: Round, at: Vec2, facing: number, most: number): { readonly rests: Rests; readonly bad: number } {
  const w = worldOf(level), strip = FALLEN.strip[kind], high = (p: Vec2): number => floorAt(w, p, feet)
  const mid = onStrip(at, facing, { ahead: (strip.ahead - strip.back) / 2, right: strip.right / 2 }), h = 0.8, g = high(mid)
  const rise = (a: number, b: number): number => Math.max(-FALLEN.steep, Math.min(FALLEN.steep, (a - b) / (2 * h)))
  const rises = { x: rise(high({ x: mid.x + h, z: mid.z }), high({ x: mid.x - h, z: mid.z })), z: rise(high({ x: mid.x, z: mid.z + h }), high({ x: mid.x, z: mid.z - h })) }
  const plane = (p: Vec2): number => g + rises.x * (p.x - mid.x) + rises.z * (p.z - mid.z), reach = FALLEN.clear
  let bad = 0
  for (const place of stripOf(kind)) {
    if (bad > most) break
    const p = onStrip(at, facing, place), y = plane(p)
    const stands = (c: Collider): boolean => c.blocksMove && !isBore(c) && (c.band === undefined || (c.band.from < y + FALLEN.tall && c.band.to > y + 0.12)) && signedDistance(c.shape, p).distance < reach
    if (Math.abs(high(p) - y) > FALLEN.level || distance(p, you) < FALLEN.fromYou || others.some((o) => distance(o, p) < 0.35) || jeeps?.some((n) => inAJeep(n, p) > 0) === true
      || collidersIn(w.set, { min: { x: p.x - reach, z: p.z - reach }, max: { x: p.x + reach, z: p.z + reach } }, stands).length > 0) bad++
  }
  return { rests: { at, feet: plane(at), facing, rises }, bad }
}

/** How many places of its strip are in something, or off its ground, where it lies as `rests` has it. For tests and tools. */
export const inThings = (level: BreachLevel, a: Pick<Actor, 'kind'>, rests: Pick<Rests, 'at' | 'feet' | 'facing'> & Partial<Rests>, you: Vec2): number =>
  lies(a.kind) ? layOut({ level, kind: a.kind, feet: rests.feet + 0.3, jeeps: undefined, you, others: [] }, rests.at, rests.facing, Infinity).bad : 0

/** How far from where it stood it may come to lie: along the shot, metres, and across that; the first is where the shot throws it. */
const SLIDES = [[1.2, 0], [0.8, 0], [1.6, 0], [0.4, 0], [1.2, 0.7], [1.2, -0.7], [0.6, 0.9], [0.6, -0.9], [0, 0], [2.1, 0], [1.6, 1.2], [1.6, -1.2], [0, 1.2], [0, -1.2], [-0.8, 0], [2.4, 0.9], [2.4, -0.9], [0.8, 1.7], [0.8, -1.7]] as const
const TURNS = Array.from({ length: 24 }, (_, i) => (i % 2 === 0 ? i / 2 : -(i + 1) / 2))
const WAYS = SLIDES.flatMap(([on, across]) => TURNS.map((k) => ({ on, across, turn: (k * Math.PI) / 12, costs: exact.hypot2(on - SLIDES[0][0], across) + Math.abs(k) / 6 }))).sort((a, b) => a.costs - b.costs)

/** Where `a`, that has just died, comes to lie, shot from `from`; `others` are the dead that lie already. */
export function restOf(level: BreachLevel, { jeeps, actors }: Pick<BreachState, 'jeeps' | 'actors'>, a: Actor, from: Vec2): Rests | null {
  if (!lies(a.kind)) return null
  const w = worldOf(level), stood = floorAt(w, a.at, a.feet ?? 0), far = distance(a.at, from), way = far > 0.01 ? { x: (a.at.x - from.x) / far, z: (a.at.z - from.z) / far } : { x: -exact.sin(a.facing), z: -exact.cos(a.facing) }
  const others = actors.flatMap((o) => (o.id !== a.id && o.mode === 'dead' && o.rests !== undefined && lies(o.kind) && distance(o.rests.at, a.at) < 9 ? stripOf(o.kind).map((p) => onStrip(o.rests!.at, o.rests!.facing, p)) : []))
  const round: Round = { level, kind: a.kind, feet: stood + 0.3, jeeps, you: from, others }, faced = a.lies ?? a.facing, open = new Map<string, Vec2 | null>()
  /** A place it can slide to: nothing solid on the way, and ground about as high. */
  const slid = (on: number, across: number): Vec2 | null => {
    const key = `${on},${across}`, known = open.get(key)
    if (known !== undefined) return known
    const by = { x: way.x * on - way.z * across, z: way.z * on + way.x * across }, long = exact.hypot2(by.x, by.z), to = { x: a.at.x + by.x, z: a.at.z + by.z }
    const meets = long > 0 && raycast(w.set, a.at, { x: by.x / long, z: by.z / long }, long + 0.1, (c) => c.blocksMove && !isBore(c) && (c.band === undefined || (c.band.from < stood + 1 && c.band.to > stood + 0.3))) !== null
    const at = meets || Math.abs(floorAt(w, to, round.feet) - stood) > 0.25 + FALLEN.steep * long * 0.6 ? null : to
    open.set(key, at)
    return at
  }
  let best: { readonly rests: Rests; readonly bad: number } | null = null
  for (const { on, across, turn } of WAYS) {
    const at = slid(on, across)
    if (at === null) continue
    const lain = layOut(round, at, faced + turn, best === null ? Infinity : best.bad - 1)
    if (best === null || lain.bad < best.bad) best = lain
    if (best.bad === 0) break
  }
  return best === null ? layOut(round, a.at, faced, Infinity).rests : best.rests
}
