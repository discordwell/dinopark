/**
 * The coordinating session's ruling S (2026-12-21, R212): in the night, nothing that looks solid can be walked through.
 * A cold check walked into a kiosk the night drew and stood inside it; the walk's stalls, parasols' tables, flags,
 * Pip signposts, the stations, the lamp and banner posts, the verge's palms and the signs at stations and decks were
 * drawn with no body. Each now has one where it is drawn (NIGHT_BODIES' shapes), read from the night's own scenery
 * (breachScenery, its `life`) and the level's walk lamps, so the body is what the screen shows (the stations' walls and
 * the signs at stations and decks stand from the park itself, in src/level/geometry.ts's buildGeometry). Their ids
 * start `body:<kind>:` (geometry.ts BLOCKERS), then the drawn thing's key; a thing of several pieces numbers them after a `#`. Laid at the cut (testing/cut.ts, acts/ipo.ts, held.ts) and laid again when a
 * night's things change what stands (withWay, withRoom, withFight). Undo: NIGHT_BODIES.on false.
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { ParkState, RiskRecord } from '../../contract/park.ts'
import type { EntityView } from '../../contract/view.ts'
import type { NavGrid } from '../geom/nav.ts'
import { signedDistance, type Collider, type Shape } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { NIGHT_BODIES } from '../data/level.ts'
import { breachScenery, walkLampPosts } from '../view/firstPersonView.ts'
import { cellCentreWorld } from '../ids.ts'
import { levelNav } from '../../level/geometry.ts'
import { rackPoint } from './power.ts'
import { penCentre } from './animals/spawn.ts'
import * as exact from '../geom/exactMath.ts'

const B = NIGHT_BODIES

/** A point of a drawn thing's own frame in the world: local (x, z) turned by its facing as three.js turns it. */
function inWorld(e: Pick<EntityView, 'at' | 'facing'>, x: number, z: number, scale = 1): Vec2 {
  const [c, s] = [exact.cos(e.facing), exact.sin(e.facing)]
  return { x: e.at.x + (x * c + z * s) * scale, z: e.at.z + (-x * s + z * c) * scale }
}

const body = (id: string, shape: Shape, blocksSight: boolean): Collider => ({ id, shape, blocksMove: true, blocksSight })
const circle = (id: string, center: Vec2, radius: number): Collider => body(id, { kind: 'circle', center, radius }, false)
/** A wall along local X from -half to half, `depth` deep: a capsule whose ends reach the board's ends (the Pip signpost). */
const board = (id: string, e: EntityView, half: number, depth: number): Collider =>
  body(id, { kind: 'wall', a: inWorld(e, -half + depth / 2, 0), b: inWorld(e, half - depth / 2, 0), thickness: depth }, false)

/** The four walls whose outer faces are a rectangle of the thing's own frame (a turned box). */
function outline(id: string, e: EntityView, x0: number, x1: number, z0: number, z1: number, thickness: number, blocksSight: boolean): Collider[] {
  const h = thickness / 2
  const [l, r, n, f] = [x0 + h, x1 - h, z0 + h, z1 - h]
  const corners: readonly (readonly [number, number])[] = [[l, n], [r, n], [r, f], [l, f]]
  return corners.map(([ax, az], i) => {
    const [bx, bz] = corners[(i + 1) % 4]!
    return body(`${id}#${i}`, { kind: 'wall', a: inWorld(e, ax, az), b: inWorld(e, bx, bz), thickness }, blocksSight)
  })
}

/** The bodies of one piece of the walk's life as the night leaves it (SceneryView.life), by what it is. */
function lifeBodies(e: EntityView): Collider[] {
  switch (e.asset) {
    case 'prop.ices': {
      const s = B.stall
      return outline(`body:stall:${e.key}`, e, s.x0, s.x1, s.z0, s.z1, s.thickness, true)
    }
    case 'prop.parasol':
      return [circle(`body:table:${e.key}`, inWorld(e, 0, 0), B.table.radius)]
    case 'prop.flags':
      return [-1, 1].map((s) => circle(`body:pole:${e.key}#${s < 0 ? 'a' : 'b'}`, inWorld(e, s * B.flags.x, 0), B.flags.radius))
    case 'prop.sign.pip':
      return [board(`body:signpost:${e.key}`, e, B.pip.half, B.pip.depth)]
    default:
      return []
  }
}

/**
 * R212: the bodies of what the night draws on `level` (whatever bodies it has already are not read), in a fixed order:
 * the walk's life, the banner posts, the verge's and the meadow's palms, the walk lamps. None while NIGHT_BODIES.on is
 * false.
 */
export function nightBodies(level: BreachLevel, park: ParkState, risk?: RiskRecord): Collider[] {
  if (!B.on) return []
  const bare = withoutBodies(level)
  const scenery = breachScenery(bare, park, risk)
  const down = new Set(scenery.life?.down ?? [])
  const out: Collider[] = []
  for (const e of scenery.life?.laid ?? []) out.push(...lifeBodies(e))
  for (const e of scenery.entities) {
    if (e.asset === 'prop.lamp' && e.key.startsWith('banner:') && !down.has(e.key)) out.push(circle(`body:post:${e.key}`, e.at, B.post))
    else if (e.asset === 'plant.areca' && (e.key.startsWith('palm:') || e.key.startsWith('clump:'))) out.push(circle(`body:trunk:${e.key}`, e.at, B.palm * e.scale))
  }
  for (const p of walkLampPosts(bare, park)) out.push(circle(`body:post:${p.key}`, p.at, B.post))
  return out
}

/** A body withBodies lays (`body:`), not one the park's buildings stand with (`stationBody:`, `signBoard:`, geometry.ts). */
export const isLaidBody = (c: Collider): boolean => c.id.startsWith('body:')

/** The level without R212's bodies laid here. */
export function withoutBodies(level: BreachLevel): BreachLevel {
  return level.geometry.colliders.some(isLaidBody) ? { ...level, geometry: { ...level.geometry, colliders: level.geometry.colliders.filter((c) => !isLaidBody(c)) } } : level
}

/** Every body R212 lays: here (`body:`), and with the park's buildings (`stationBody:`, `signBoard:`, geometry.ts). */
export const isNightBody = (c: Collider): boolean => isLaidBody(c) || c.id.startsWith('stationBody:') || c.id.startsWith('signBoard:')

const beforeMemo = new WeakMap<BreachLevel, BreachLevel>()

/**
 * The level as it stood before R212 (no body of the ruling's), memoised per level so its walking grid is built once: for
 * a measure that walks a straight line and means by "stopped" a fence or a building in the way, which a kiosk, a post, a
 * palm or a station's walls on the line are not (one steps round them and goes on).
 */
export function beforeBodies(level: BreachLevel): BreachLevel {
  if (!level.geometry.colliders.some(isNightBody)) return level
  let bare = beforeMemo.get(level)
  if (!bare) {
    bare = { ...level, geometry: { ...level.geometry, colliders: level.geometry.colliders.filter((c) => !isNightBody(c)) } }
    beforeMemo.set(level, bare)
  }
  return bare
}

/** `level` (laid for `park`) with R212's bodies for what its night now draws, in place of any it had. */
export function withBodies(level: BreachLevel, park: ParkState, risk?: RiskRecord): BreachLevel {
  const bare = withoutBodies(level)
  const bodies = nightBodies(bare, park, risk)
  if (bodies.length === 0) return bare
  const laid = (kept: readonly Collider[]): BreachLevel => ({ ...bare, geometry: { ...bare.geometry, colliders: [...bare.geometry.colliders, ...kept] } })
  // Nothing may be cut off: where the walking grid (the grid the animals and the scripted players walk, clear by 1.1 m of
  // everything) no longer joins a place to the door, the body nearest it whose leaving out joins it again is left out
  // (as R199's walls on a place you must reach are), else every body within NIGHT_BODIES.healMetres of it. On the 63
  // way parks: one, optimiser 13's walk lamp 3 m before the town's gate, whose front stands between a deck's legs.
  let kept = bodies
  let out = laid(kept)
  for (const [, at] of cutOff(out)) {
    if (joined(out, at)) continue
    const near = kept.filter((c) => signedDistance(c.shape, at).distance < B.healMetres).sort((a, b) => signedDistance(a.shape, at).distance - signedDistance(b.shape, at).distance)
    const one = near.find((c) => joined(laid(kept.filter((d) => d !== c)), at))
    kept = kept.filter((d) => (one === undefined ? !near.includes(d) : d !== one))
    out = laid(kept)
  }
  return out
}

/** The walking grid's region at `p`, or at the nearest walkable cell within 4 cells of it (as a field's goal is found); -1 for none. */
export function regionAt(nav: NavGrid, p: Vec2): number {
  const gi = Math.floor((p.x - nav.origin.x) / nav.cellSize)
  const gj = Math.floor((p.z - nav.origin.z) / nav.cellSize)
  let best = -1
  let bestD = Infinity
  for (let j = Math.max(0, gj - 4); j <= Math.min(nav.rows - 1, gj + 4); j++) {
    for (let i = Math.max(0, gi - 4); i <= Math.min(nav.cols - 1, gi + 4); i++) {
      const k = j * nav.cols + i
      const d = exact.hypot2(i - gi, j - gj)
      if (!nav.blocked[k] && d < bestD) [best, bestD] = [k, d]
    }
  }
  return best < 0 ? -1 : (nav.region[best] as number)
}

/** The places of a night (each job's box, each station's cell and rack, the map's night's checkpoint, radio and gate) and its animals' grounds (each pen's middle, each pack's spot), by name. */
export function placesOf(level: BreachLevel): readonly (readonly [string, Vec2])[] {
  const way = level.way
  const m = level.cellWorldMetres
  return [
    ...level.relays.map((r) => [`job ${r.id}`, r.box] as const),
    ...level.stations.flatMap((s) => [[`station ${s.cell}`, cellCentreWorld(s.cell, m)] as const, [`rack ${s.cell}`, rackPoint(level, s.cell)] as const]),
    ...(way === undefined ? [] : [['checkpoint', way.checkpoint.desk] as const, ...(way.checkpoint.back ? [['checkpoint back', way.checkpoint.back.at] as const] : []), ['radio', way.airfield.radio] as const, ['town gate', way.town.at] as const]),
    ...level.animals.map((a) => [`pen ${a.pen}`, penCentre(level, a.pen)] as const),
    ...level.packs.map((p) => [`pack ${p.id}`, p.at ?? cellCentreWorld(p.cell, m)] as const),
  ]
}

/** Whether the walking grid joins `at` to the night's door. */
function joined(level: BreachLevel, at: Vec2): boolean {
  const nav = levelNav(level)
  const door = regionAt(nav, cellCentreWorld(level.door, level.cellWorldMetres))
  return door >= 0 && regionAt(nav, at) === door
}

/** The places the night's bodies cut off from the door: joined to it on the level before them (beforeBodies), not on `level`. */
export function cutOff(level: BreachLevel): readonly (readonly [string, Vec2])[] {
  const before = beforeBodies(level)
  return placesOf(level).filter(([, at]) => !joined(level, at) && joined(before, at))
}
