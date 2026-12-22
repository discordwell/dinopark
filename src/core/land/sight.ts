/**
 * Sight over the land (src/contract/land.ts): a line from an eye to a point is broken by the ground it runs into, by a
 * footbridge's planks, by the roof and walls of a culvert, by whatever stands higher than the line where it crosses it, and
 * by a thicket. The one question every rule asks, whoever looks; without `BreachLevel.land` it is the flat night's own.
 */
import type { Actor, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { LAND } from '../data/land.ts'
import { PACKS, SPECIES } from '../data/species.ts'
import { collidersIn } from '../geom/colliders.ts'
import { lineOfSight } from '../geom/ray.ts'
import { rayHit } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { levelColliders } from '../../level/geometry.ts'
import { crossingAt, footingAt, groundOf, onCrossing, placedAt, sampleAt, type Ground } from './ground.ts'

/** A point in the world, its height with it. */
export interface Point {
  readonly x: number
  readonly z: number
  readonly y: number
}

/** The player's eye on the land. */
export function eyeOf(level: BreachLevel, p: Pick<PlayerState, 'at' | 'land' | 'stance'>): Point {
  const land = p.land
  const feet = land?.y ?? (level.land === undefined ? 0 : placedAt(groundOf(level.land), p.at))
  return { x: p.at.x, z: p.at.z, y: feet + (land?.eye ?? LAND.eye.stand) }
}

/** The top of the player's head, as an animal looks for it. */
export const headOf = (level: BreachLevel, p: Pick<PlayerState, 'at' | 'land' | 'stance'>): Point => {
  const eye = eyeOf(level, p)
  return { ...eye, y: eye.y - LAND.headUnderEye }
}

const heightOf = (kind: Actor['kind']): number => assetSpec((kind in SPECIES ? SPECIES[kind as keyof typeof SPECIES] : PACKS[kind as keyof typeof PACKS]).asset).size[1]

/** Where an animal's feet stand. */
export const feetOf = (g: Ground, a: Pick<Actor, 'at' | 'foot'>): number => a.foot ?? placedAt(g, a.at)

/** An animal's own eye: a hunter's at a man's chest, a large one's near its drawn top. */
export function animalEye(g: Ground, a: Pick<Actor, 'at' | 'foot' | 'kind'>): Point {
  return { x: a.at.x, z: a.at.z, y: feetOf(g, a) + Math.max(LAND.hunterEye, heightOf(a.kind) * 0.7) }
}

/** Metres between two looks along the line. */
const STEP = 0.4

/** Whether nothing stands between two points of the land. */
export function clearOver(level: BreachLevel & { readonly land: NonNullable<BreachLevel['land']> }, a: Point, b: Point): boolean {
  const g = groundOf(level.land)
  const d = { x: b.x - a.x, z: b.z - a.z }
  const flat = Math.sqrt(d.x * d.x + d.z * d.z)
  if (flat < 1e-6) return true
  // What stands: up to its own top where it has one, else as high as the night is.
  const area = { min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) } }
  for (const c of collidersIn(levelColliders(level), area, (x) => x.blocksSight)) {
    const t = rayHit(c.shape, a, d, 1)
    if (t !== null && (c.top === undefined || a.y + (b.y - a.y) * t < c.top)) return false
  }
  for (const s of level.land.stands) {
    if (s.kind !== 'thicket') continue
    const t = rayHit({ kind: 'circle', center: s.at, radius: s.radius }, a, d, 1)
    if (t === null) continue
    // Creep into one and what is close still has you; leaves are thin at the edge, so a graze of it hides nothing.
    if (flat <= LAND.thicketMetres) continue
    const mid = Math.max(0, Math.min(1, ((s.at.x - a.x) * d.x + (s.at.z - a.z) * d.z) / (flat * flat)))
    const [ox, oz] = [a.x + d.x * mid - s.at.x, a.z + d.z * mid - s.at.z]
    if (ox * ox + oz * oz > s.radius * s.radius * 0.72) continue
    if (a.y + (b.y - a.y) * Math.max(t, mid) < sampleTop(g, s.at) + s.top) return false
  }
  // The ground itself, and the crossings over it.
  const n = Math.ceil(flat / STEP)
  let was = a.y
  for (let k = 1; k < n; k++) {
    const t = k / n
    const [x, z, y] = [a.x + d.x * t, a.z + d.z * t, a.y + (b.y - a.y) * t]
    const s = sampleAt(g, x, z)
    let under = s.out < 0 ? s.floor : s.top
    for (const c of level.land.crossings) {
      if (onCrossing(c, x, z) === null) continue
      if (c.kind === 'pipe') {
        // Inside the culvert: its bore is clear, its earth is not.
        if (y > c.lower && y < c.lower + LAND.pipeHigh) under = c.lower
      } else if ((was - c.upper) * (y - c.upper) < 0) return false
    }
    if (y < under) return false
    was = y
  }
  return true
}

const sampleTop = (g: Ground, p: Vec2): number => {
  const s = sampleAt(g, p.x, p.z)
  return s.out < 0 ? s.floor : s.top
}

/** Whether an animal at `a` could see the player with nothing between (the flat night's line of sight without the land). */
export function animalSees(level: BreachLevel, a: Pick<Actor, 'at' | 'foot' | 'kind'>, player: PlayerState): boolean {
  if (level.land === undefined) return lineOfSight(levelColliders(level), a.at, player.at)
  return clearOver(level as BreachLevel & { land: NonNullable<BreachLevel['land']> }, animalEye(groundOf(level.land), a), headOf(level, player))
}

/** Whether the player sees the place `at` (an animal's middle, a sign's foot) with nothing between. */
export function playerSees(level: BreachLevel, player: PlayerState, at: Vec2, over = 1): boolean {
  if (level.land === undefined) return lineOfSight(levelColliders(level), player.at, at)
  const g = groundOf(level.land)
  return clearOver(level as BreachLevel & { land: NonNullable<BreachLevel['land']> }, eyeOf(level, player), { x: at.x, z: at.z, y: placedAt(g, at) + over })
}

/** Whether a lamp of the land lights the player where he stands: near its foot, and nothing between him and its head. */
export function lampLights(level: BreachLevel & { readonly land: NonNullable<BreachLevel['land']> }, player: PlayerState): boolean {
  const g = groundOf(level.land)
  const head = headOf(level, player)
  return level.land.lamps.some((l) => {
    const [dx, dz] = [l.at.x - player.at.x, l.at.z - player.at.z]
    if (!l.on || dx * dx + dz * dz > LAND.lamp.metres * LAND.lamp.metres) return false
    return clearOver(level, { x: l.at.x, z: l.at.z, y: placedAt(g, l.at) + LAND.lamp.head }, head)
  })
}

export { crossingAt, footingAt, groundOf, placedAt }
