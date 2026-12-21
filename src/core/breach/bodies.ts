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
import type { Collider, Shape } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { NIGHT_BODIES } from '../data/level.ts'
import { breachScenery, walkLampPosts } from '../view/firstPersonView.ts'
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
    case 'prop.parasol': {
      const t = B.table
      const own = `body:table:${e.key}`
      const stools = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, z], i) => circle(`${own}#stool${i}`, inWorld(e, x! * t.stools, z! * t.stools), t.stoolRadius))
      return [circle(`${own}#top`, inWorld(e, 0, 0), t.radius), ...stools]
    }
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

const isBody = (c: Collider): boolean => c.id.startsWith('body:')

/** The level without R212's bodies laid here. */
export function withoutBodies(level: BreachLevel): BreachLevel {
  return level.geometry.colliders.some(isBody) ? { ...level, geometry: { ...level.geometry, colliders: level.geometry.colliders.filter((c) => !isBody(c)) } } : level
}

/** Every body R212 lays: here (`body:`), and with the park's buildings (`stationBody:`, `signBoard:`, geometry.ts). */
export const isNightBody = (c: Collider): boolean => isBody(c) || c.id.startsWith('stationBody:') || c.id.startsWith('signBoard:')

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
  return { ...bare, geometry: { ...bare.geometry, colliders: [...bare.geometry.colliders, ...bodies] } }
}
