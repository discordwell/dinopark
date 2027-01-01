/**
 * Unit `ground`. The one system of heights of the one night (`BreachLevel.heights`; docs/design/round-13/night-rules.md): what
 * stands under a foot and what stands in a body's way, over the land's one-metre grids (src/core/land/ground.ts) and the
 * houses' floors and stairs (src/level/built.ts) alike. A height is world metres, 0 the guests' ground. Pure; memoised by
 * what a level is made of, so a level that differs in its animals alone shares its world.
 */
import type { Actor, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { HEIGHTS } from '../data/ground.ts'
import { LAND } from '../data/land.ts'
import { collidersIn, createColliderSet, type ColliderSet } from '../geom/colliders.ts'
import { moveCircle, type Blocks } from '../geom/move.ts'
import { signedDistance, type Collider, type Shape } from '../geom/shapes.ts'
import { distance, type Bounds, type Spot, type Vec2 } from '../geom/vec2.ts'
import { crossingAt, footingAt, groundOf, placedAt, type Ground } from '../land/ground.ts'
import { humpsBelow, tunnelAt, type Within } from '../land/place/below.ts'
import { stairFloors } from '../land/stair.ts'
import { heightOn, surfacesOf, type Surface } from '../../level/built.ts'

export interface World {
  /** Everything solid, what the land adds with it (a cut's edges, a bridge's rails, a culvert's sides), each with its band. */
  readonly set: ColliderSet
  readonly land: Ground | null
  /** The houses' floors and stairs, a road's tower's, and the ground they lie in. */
  readonly surfaces: readonly Surface[]
  readonly over: Bounds | null
}

const memo =new WeakMap<object, { readonly land: BreachLevel['land']; readonly houses: BreachLevel['houses']; readonly world: World }>()

export function worldOf(level: BreachLevel): World {
  const key = level.geometry.colliders
  const had = memo.get(key)
  if (had !== undefined && had.land === level.land && had.houses === level.houses) return had.world
  const land = level.land === undefined ? null : groundOf(level.land)
  const surfaces = [...surfacesOf(level.houses?.houses ?? []), ...(level.own?.floors ?? []), ...(level.decks ?? []), ...(level.land?.below === undefined ? [] : humpsBelow(level.land.below)), ...(level.land === undefined || land === null ? [] : stairFloors(level.land, (p) => placedAt(land, p)))]
  const over = surfaces.length === 0 ? null : {
    min: { x: Math.min(...surfaces.map((s) => s.box.min.x)), z: Math.min(...surfaces.map((s) => s.box.min.z)) },
    max: { x: Math.max(...surfaces.map((s) => s.box.max.x)), z: Math.max(...surfaces.map((s) => s.box.max.z)) },
  }
  const world: World = { set: createColliderSet(land === null ? level.geometry.colliders : [...level.geometry.colliders, ...land.stops]), land, surfaces, over }
  memo.set(key, { land: level.land, houses: level.houses, world })
  return world
}

// ---------------------------------------------------------------- under the feet

/** How far from the middle of a person a foot is set down. */
const FOOT = 0.2

const within = (p: Vec2, b: Bounds): boolean => p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z

/** What feet at height `feet` over `p` stand on, or fall to: the ground (never under it), or the highest floor over it no more than a step up. */
export function floorAt(w: World, p: Vec2, feet: number): number {
  let best = w.land === null ? 0 : footingAt(w.land, p, feet)
  if (w.over !== null && within(p, w.over)) {
    for (const s of w.surfaces) {
      if (!within(p, s.box)) continue
      const y = heightOn(s, p)
      if (y > best && y <= feet + HEIGHTS.step + 1e-9) best = y
    }
  }
  return best
}

/** The ground at `p` for something put down there with nothing known of where it came from. */
export const groundAt = (level: BreachLevel, p: Vec2): number => (level.land === undefined ? 0 : placedAt(groundOf(level.land), p))

/** The top of what a wheel goes on at `p`: the ground, or a bridge's planks over it. */
export const topAt = (level: BreachLevel, p: Vec2): number => (level.land === undefined ? 0 : floorAt(worldOf(level), p, Infinity))

/** How high a body's feet stand: its own, or the ground where it has just been put. 0 on every night without heights. */
export const feetOf = (level: BreachLevel, body: Pick<Actor | PlayerState, 'at' | 'feet'>): number => body.feet ?? (level.heights === undefined ? 0 : groundAt(level, body.at))

/** Where a body stands, its height with it. */
export const spotOf = (level: BreachLevel, body: Pick<Actor | PlayerState, 'at' | 'feet'>): Spot => ({ x: body.at.x, z: body.at.z, y: feetOf(level, body) })

/** What holds a person up at `p`: what is under the middle of them, or, over a drop, what a foot is still on. */
export function underFoot(w: World, p: Vec2, feet: number): number {
  let best = floorAt(w, p, feet)
  if (best >= feet - HEIGHTS.step) return best
  for (const [x, z] of [[FOOT, 0], [-FOOT, 0], [0, FOOT], [0, -FOOT]] as const) {
    const y = floorAt(w, { x: p.x + x, z: p.z + z }, feet)
    if (y >= feet - HEIGHTS.step && y > best) best = y
  }
  return best
}

/** The ground one climbs from whose feet have come up to `feet` over `p`: the highest floor any foot of his is over, however far under him by now. */
export function climbedFrom(w: World, p: Vec2, feet: number): number {
  let best = underFoot(w, p, feet)
  for (const [x, z] of [[FOOT, 0], [-FOOT, 0], [0, FOOT], [0, -FOOT]] as const) { const y = floorAt(w, { x: p.x + x, z: p.z + z }, feet); if (y > best && y <= feet + 1e-6) best = y }
  return best
}

/** Feet a tick later: on what they stand on, else falling to it, or getting up on it (HEIGHTS.clamber). */
export function settled(w: World, p: Vec2, feet: number, dt: number): number {
  const floor = underFoot(w, p, feet)
  if (floor > feet + HEIGHTS.step) return Math.min(floor, feet + HEIGHTS.clamber.speed * dt)
  return floor < feet - HEIGHTS.step ? Math.max(floor, feet - HEIGHTS.fall.speed * dt) : floor
}

// ---------------------------------------------------------------- what is over him

/** The tunnel somebody at a place stands in, by how high his feet are; null: none, and what he sees over him is over the ground. This is asked here alone: whoever asks whether he is in a pen, at a gate, in the rain or in sight asks it first. */
export const below = (level: BreachLevel, at: Spot): Within | null => tunnelAt(level.land?.below, at.x, at.z, at.y)

// ---------------------------------------------------------------- in the way

export const isEdge = (c: Collider): boolean => c.id.startsWith('edge:')
/** Whether a collider lets this one by: a person, or an animal (every one of them takes an edge in a bound). */
export const goesPast = (c: Collider, animal: boolean): boolean => c.lets === (animal ? 'animal' : 'person')

/**
 * Whether a collider stands in the way of a body `tall` metres high with its feet at `feet`: over its step and under its head. As high as it truly is (`top`), where that is over what hides behind it: a bin was out of his way a hand before it bore him, and he sank back from it (2027-01-01).
 */
export const inTheWay = (c: Collider, feet: number, tall: number): boolean =>
  c.blocksMove && (c.band === undefined || (Math.max(c.band.to, c.top ?? -Infinity) > feet + HEIGHTS.step && c.band.from < feet + tall))

/**
 * What stops a body `tall` metres high whose feet are at `feet` over `p`. On a footbridge no edge of the cut it crosses. `bounds`: it takes a cut's edge in a bound (a hunter).
 * `animal`: what lets animals by lets it by, as in the net: a big one, which bounds nowhere, was held at a stair's rail its way went over.
 */
export function stopsAt(w: World, p: Vec2, feet: number, tall: number, bounds = false, animal = bounds): Blocks {
  // In a tunnel its own sides alone are about him, and what stands in it: all else is over him.
  if (w.land !== null && tunnelAt(w.land.land.below, p.x, p.z, feet) !== null) return (c) => c.id.startsWith('below:') && !goesPast(c, animal) && inTheWay(c, feet, tall)
  const onDeck = w.land !== null && crossingAt(w.land, p, feet) !== null
  /** On the ground under him, and not on his way down from an edge he has just gone over. */
  let stands: boolean | undefined
  return (c) => {
    if (isEdge(c) && (bounds || onDeck)) return false
    if (goesPast(c, animal)) return false
    const meets = inTheWay(c, feet, tall)
    if (!isEdge(c)) return meets && (animal || !goesUnder(w, c, p, feet, tall))
    // Up a slope the foot in front stands higher than you do: a lip is stepped onto from there. Down one it stands lower, and what looked like a step from where you are is a wall
    // (playtest day-3, 2026-12-26: he went six centimetres into it, was put back, and ducked and stood up at every tick of it).
    const front = floorAt(w, before(c.shape, p), feet)
    return inTheWay(c, front, tall) && (meets || (front < feet && (stands ??= floorAt(w, p, feet) >= feet - HEIGHTS.step)))
  }
}

/**
 * Whether a person goes in under what is overhead though his head is over its lower edge where he stands: the floor under that edge is lower than the one he stands on, and there he has room. 676: one who crept on the lowest step of the
 * lodge's stair, twelve centimetres up, was held by the edge of its verandah for a centimetre, and in the corner of it for an hour (island 4, 2026-12-28).
 */
function goesUnder(w: World, { band, shape }: Collider, p: Vec2, feet: number, tall: number): boolean {
  if (band === undefined || band.from <= feet + HEIGHTS.step || shape.kind !== 'box' || band.from < feet - HEIGHTS.step + tall) return false
  const edge = { x: Math.max(shape.min.x, Math.min(shape.max.x, p.x)), z: Math.max(shape.min.z, Math.min(shape.max.z, p.z)) }
  return band.from >= floorAt(w, edge, feet) + tall
}

/** On the ground in front of a cut's edge, where a body at `p` puts its foot to go over it. */
function before(edge: Shape, p: Vec2): Vec2 {
  if (edge.kind !== 'wall') return p
  const along = { x: edge.b.x - edge.a.x, z: edge.b.z - edge.a.z }
  const t = Math.max(0, Math.min(1, ((p.x - edge.a.x) * along.x + (p.z - edge.a.z) * along.z) / (along.x * along.x + along.z * along.z)))
  const foot = { x: edge.a.x + along.x * t, z: edge.a.z + along.z * t }
  const gap = distance(foot, p)
  return gap <= FOOT ? p : { x: foot.x + ((p.x - foot.x) / gap) * FOOT, z: foot.z + ((p.z - foot.z) / gap) * FOOT }
}

/** The height of what is overhead at `p` for feet at `feet`: a footbridge's planks. Infinity in the open (a house's ceilings are solids). */
export function roofAt(land: Ground | null, p: Vec2, feet: number): number {
  if (land === null || crossingAt(land, p, feet) !== null) return Infinity
  const within = tunnelAt(land.land.below, p.x, p.z, feet)
  if (within !== null) return within.roof
  const over = land.land.crossings.find((c) => c.upper > feet + HEIGHTS.step && crossingAt(land, p, c.upper) === c)
  return over === undefined ? Infinity : over.upper - LAND.deckThick
}

/** Whether a body fits at `p` as tall as it is. */
export function fitsAt(w: World, p: Vec2, feet: number, radius: number, tall: number): boolean {
  if (roofAt(w.land, p, feet) < feet + tall) return false
  const stops = stopsAt(w, p, feet, tall)
  return collidersIn(w.set, { min: { x: p.x - radius, z: p.z - radius }, max: { x: p.x + radius, z: p.z + radius } }, stops)
    .every((c) => signedDistance(c.shape, p).distance >= radius - 1e-3)
}

/** One tick of an animal's body moved by `delta`: along what it meets, up and down stairs and kerbs, off an edge or (a hunter) up one in a bound. `open`: what stood in the way and does not tonight, by its name. */
export function moveBody(w: World, at: Vec2, feet: number, delta: Vec2, radius: number, tall: number, dt: number, bounds: boolean, open?: ReadonlySet<string>): { readonly at: Vec2; readonly feet: number; readonly touched: boolean } {
  const stops = stopsAt(w, at, feet, tall, bounds, true), { position, touched } = moveCircle(w.set, at, delta, radius, open === undefined ? stops : (c) => !open.has(c.id) && stops(c))
  return { at: position, feet: landed(w, position, feet, dt), touched }
}

/** An animal's feet a tick later: a slope is walked, an edge taken at the bound's pace, and never quicker than that, to its last hand's breadth. */
export function landed(w: World, at: Vec2, feet: number, dt: number): number {
  const floor = floorAt(w, at, feet), by = HEIGHTS.bound.speed * dt
  if (Math.abs(floor - feet) <= by) return floor
  return feet + Math.max(-by, Math.min(by, floor - feet))
}
