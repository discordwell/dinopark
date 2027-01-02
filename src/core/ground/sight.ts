/**
 * Unit `ground`. What can be seen from one height to another: the one question hunters, lamps, rounds, the big animal and
 * hiding ask (`BreachLevel.heights`; notes/design/round-13/night-rules.md). A straight line from an eye to a point is broken by
 * the ground it runs into, by a bridge's planks and a culvert's earth, and by whatever blocks sight and stands across it
 * between its underside and its top. Nothing else hides, whatever it is. R233 (2026-12-22): of a person three lines are drawn,
 * so a lamp post hides none of you and a kiosk's corner hides half.
 */
import type { Actor, PlayerState, RoundIn } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { PLAYER } from '../data/breach.ts'
import { PROWLERS } from '../data/prowl.ts'
import { PACKS, SPECIES } from '../data/species.ts'
import { collidersIn } from '../geom/colliders.ts'
import { lineOfSight } from '../geom/ray.ts'
import { raySpan, type Collider } from '../geom/shapes.ts'
import type { Bounds, Spot, Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { onCrossing, sampleAt, surfaceKind, type Ground } from '../land/ground.ts'
import { tunnelAt } from '../land/place/below.ts'
import { levelColliders } from '../../level/geometry.ts'
import { throughOpening } from './throughGrate.ts'
import { feetOf, groundAt, worldOf, type World } from './world.ts'
import { overTheSide } from '../breach/cabin.ts'

// ---------------------------------------------------------------- eyes

/** How high your eye stands over your feet: R233, lower as you crouch (PlayerState.stoop); PLAYER.eyeHeight without. */
export const eyeHeightOf = (player: Pick<PlayerState, 'stoop'>): number => PLAYER.eyeHeight - (player.stoop ?? 0) * (PLAYER.eyeHeight - PROWLERS.stoop.eyeHeight)

/** Your eye. */
export const yourEye = (level: BreachLevel, p: Pick<PlayerState, 'at' | 'feet' | 'stoop'>): Spot => ({ x: p.at.x, z: p.at.z, y: feetOf(level, p) + eyeHeightOf(p) })

/** The top of you, which is what an eye finds first and what a lamp lights. */
export const topOfYou = (level: BreachLevel, p: Pick<PlayerState, 'at' | 'feet' | 'stance'>): Spot => ({ x: p.at.x, z: p.at.z, y: feetOf(level, p) + PROWLERS.eyes.you[p.stance === 'crouch' ? 'crouch' : 'stand'] })

const drawnHeight = (kind: Actor['kind']): number => assetSpec((kind in SPECIES ? SPECIES[kind as keyof typeof SPECIES] : PACKS[kind as keyof typeof PACKS]).asset).size[1]

/** How high an animal's eyes stand over its feet: a hunter's as measured, any other's near its drawn top. */
export const eyeOver = (kind: Actor['kind']): number => PROWLERS.eyes.height[kind] ?? Math.max(0.6, drawnHeight(kind) * 0.7)

export const eyeOf = (level: BreachLevel, a: Pick<Actor, 'at' | 'feet' | 'kind'>): Spot => ({ x: a.at.x, z: a.at.z, y: feetOf(level, a) + eyeOver(a.kind) })

// ---------------------------------------------------------------- lines

const areaOf = (a: Vec2, b: Vec2): Bounds => ({ min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) } })

/** Metres between two looks along the line over the ground. */
const STEP = 0.4

/**
 * The share of the way from `a` to `b`, 0 to 1, a straight line over the land goes before the ground or a crossing stops it; 1 when nothing does.
 * Flat ground stops only what goes under it.
 */
function overGround(land: Ground | null, a: Spot, b: Spot, flat: number): number {
  if (land === null) return b.y < 0 && a.y > 0 ? a.y / (a.y - b.y) : 1
  const n = Math.max(1, Math.ceil(flat / STEP))
  const crossings = land.land.crossings.filter((c) => {
    const box = areaOf(c.a, c.b)
    const by = c.half + STEP
    return !(Math.max(a.x, b.x) < box.min.x - by || Math.min(a.x, b.x) > box.max.x + by || Math.max(a.z, b.z) < box.min.z - by || Math.min(a.z, b.z) > box.max.z + by)
  })
  let was = a.y, within = tunnelAt(land.land.below, a.x, a.z, a.y) !== null
  const hole = land.land.below === undefined ? null : throughOpening(land.land.below, a, b)
  for (let k = 1; k <= n; k++) {
    const t = k / n
    const [x, z, y] = [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, a.y + (b.y - a.y) * t]
    // In a tunnel nothing of the ground is in the way; into one and out of it a look goes by its ends and by an iron grate, and not through its ceiling.
    if (land.land.below !== undefined) {
      const here = tunnelAt(land.land.below, x, z, y), left = here === null && within ? tunnelAt(land.land.below, x, z, was) : null
      const open = hole !== null && t >= hole[0] - 1 / n && t <= hole[1] + 1 / n
      if (!open && ((here !== null && !within && was >= here.roof) || (left !== null && y >= left.roof))) return (k - 0.5) / n
      within = here !== null
      if (within || open) { was = y; continue }
    }
    if (k === n) break
    const s = sampleAt(land, x, z)
    let under = s.out < 0 ? s.floor : s.top
    for (const c of crossings) {
      if (onCrossing(c, x, z) === null) continue
      if ((was - c.upper) * (y - c.upper) < 0) return t
    }
    if (y < under) return t
    was = y
  }
  return 1
}

/** Whether a solid stands across the line between its underside and its top. `rise`: from the line's start to its end. */
function across(c: Collider, a: Spot, d: Vec2, rise: number): boolean {
  const span = raySpan(c.shape, a, d)
  if (span === null) return false
  if (c.band === undefined) return true
  const [y0, y1] = [a.y + rise * span[0], a.y + rise * span[1]]
  return !(Math.max(y0, y1) <= c.band.from || Math.min(y0, y1) >= c.band.to)
}

/** Whether both ends lie in his tunnels: what stands on the ground over those is in no such line's way. */
const wholeUnder = (land: Ground | null, a: Spot, b: Spot): boolean => land?.land.below !== undefined && tunnelAt(land.land.below, a.x, a.z, a.y) !== null && tunnelAt(land.land.below, b.x, b.z, b.y) !== null

/** Whether nothing breaks the line between two points of a world. `own`: what is looked at, by the start of its colliders' ids, which hides nothing of itself. */
export function clearIn(w: World, a: Spot, b: Spot, own?: string): boolean {
  const d = { x: b.x - a.x, z: b.z - a.z }
  const flat = exact.hypot2(d.x, d.z), under = wholeUnder(w.land, a, b)
  if (collidersIn(w.set, areaOf(a, b), (c) => c.blocksSight && (!under || c.id.startsWith('below:')) && (c.soft === undefined || flat > c.soft) && (own === undefined || !c.id.startsWith(own))).some((c) => across(c, a, d, b.y - a.y))) return false
  return overGround(w.land, a, b, flat) === 1
}

/** Whether nothing stands between two points. */
export const clear = (level: BreachLevel, a: Spot, b: Spot, own?: string): boolean => clearIn(worldOf(level), a, b, own)

/** The share of a person at `at` (`y` the top of him), twice `halfWidth` wide, that an eye has in view: 0, a third, two thirds or 1. */
export function seenShare(level: BreachLevel, eye: Spot, at: Spot, halfWidth: number): number {
  const d = exact.hypot2(at.x - eye.x, at.z - eye.z)
  if (d < 1e-6) return 1
  const w = worldOf(level)
  const side = { x: (-(at.z - eye.z) / d) * halfWidth, z: ((at.x - eye.x) / d) * halfWidth }
  let seen = 0
  for (const k of [-1, 0, 1]) if (clearIn(w, eye, { x: at.x + side.x * k, z: at.z + side.z * k, y: at.y })) seen++
  return seen / 3
}

// ---------------------------------------------------------------- who sees whom, on any night

/** Whether nothing stands between an animal's eye and you. On a night without heights, the line on the ground plan. */
export const animalSeesYou = (level: BreachLevel, a: Pick<Actor, 'at' | 'feet' | 'kind'>, player: PlayerState): boolean =>
  level.heights === undefined ? lineOfSight(levelColliders(level), a.at, player.at) : clear(level, eyeOf(level, a), topOfYou(level, player)) && (player.up?.on !== 'cabin' || overTheSide(player.up, eyeOf(level, a), topOfYou(level, player)))

/** Whether you see a place, `over` metres over what stands there (an animal's middle, a board), with nothing between. */
export const youSee = (level: BreachLevel, player: PlayerState, body: Pick<Actor, 'at' | 'feet'>, over = 1): boolean =>
  level.heights === undefined ? lineOfSight(levelColliders(level), player.at, body.at) : clear(level, yourEye(level, player), { x: body.at.x, z: body.at.z, y: feetOf(level, body) + over })

/** Whether nothing stands between two places on the ground: from a standing person's eye at one to `over` metres up at the other. */
export function openBetween(level: BreachLevel, from: Vec2, to: Vec2, over = 1, own?: string): boolean {
  if (level.heights === undefined) return lineOfSight(levelColliders(level), from, to)
  return clear(level, { x: from.x, z: from.z, y: groundAt(level, from) + PLAYER.eyeHeight }, { x: to.x, z: to.z, y: groundAt(level, to) + over }, own)
}

/** A round goes through what one walks through (leaves, a bed of flowers) and stops at anything solid that blocks sight. */
const stopsARound = (c: Collider): boolean => c.blocksSight && c.blocksMove
/**
 * Where a round ends that goes off at `eye`, on a night where some of what stood there is gone or stands open (breach/tide.ts goneNow): three rounds rang on the leaves of the open gate (2027-01-01). Each thing is as high to it as it truly is: a bed of
 * flowers hides who is behind it up to the highest of them, and till then a round ended in the air between them.
 */
export const roundStop = (level: BreachLevel, eye: Spot, dir: Vec2, slope: number, range: number, gone: ReadonlySet<string>): Stopped =>
  lineStop(level, eye, dir, slope, range, gone.size === 0 ? stopsARound : (c) => stopsARound(c) && !gone.has(c.id), true, true)

/** Where a straight line over the ground is stopped, metres along the ground, and by what: the ground (or a bridge's planks), a solid, or nothing within its range. */
export interface Stopped { readonly metres: number; readonly by: Collider | 'ground' | null }

/** What stops a straight line from `eye` along `dir` (a unit step), rising `slope` a metre: the ground (`ground`), or what `stops` it, as high as it hides or, `truly`, as it is. */
export function lineStop(level: BreachLevel, eye: Spot, dir: Vec2, slope: number, range: number, stops: (c: Collider) => boolean = stopsARound, ground = true, truly = false): Stopped {
  const w = worldOf(level)
  const d = { x: dir.x * range, z: dir.z * range }
  const end: Spot = { x: eye.x + d.x, z: eye.z + d.z, y: eye.y + slope * range }
  const down = ground ? overGround(w.land, eye, end, range) : 1
  let best: Stopped = { metres: ground ? range * down : range, by: down < 1 ? 'ground' : null }
  // From in a tunnel what stands on the ground over it is in the way only once the line is out by a grate.
  const dug = w.land?.land.below, up = dug === undefined || tunnelAt(dug, eye.x, eye.z, eye.y) === null ? 0 : (throughOpening(dug, eye, end)?.[1] ?? Infinity)
  for (const c of collidersIn(w.set, areaOf(eye, end), stops)) {
    const span = raySpan(c.shape, eye, d)
    if (span === null || (span[0] < up && !c.id.startsWith('below:'))) continue
    let [t0, t1] = [span[0] * range, span[1] * range]
    if (c.band !== undefined) {
      const { from } = c.band, to = truly && c.top !== undefined ? Math.min(c.top, c.band.to) : c.band.to
      if (Math.abs(slope) < 1e-9) {
        if (eye.y <= from || eye.y >= to) continue
      } else {
        const [ya, yb] = [(from - eye.y) / slope, (to - eye.y) / slope]
        t0 = Math.max(t0, Math.min(ya, yb))
        t1 = Math.min(t1, Math.max(ya, yb))
        if (t0 > t1) continue
      }
    }
    if (t0 < best.metres) best = { metres: t0, by: c }
  }
  return best
}

/** How far along the ground such a line goes before anything stops it; `range` at most. */
export const lineReach = (level: BreachLevel, eye: Spot, dir: Vec2, slope: number, range: number, stops: (c: Collider) => boolean = stopsARound, ground = true): number =>
  lineStop(level, eye, dir, slope, range, stops, ground).metres

/** What a round meets that does not stop it: a stand of ferns or reeds. */
const leaves = (c: Collider): boolean => c.blocksSight && !c.blocksMove

/** What a thing gives as a round goes into it, by what it is called (src/core/land/lay.ts, src/level). */
const MADE: readonly (readonly [RegExp, RoundIn])[] = [
  [/:(tree|log|crates|shed|hedge|slip|stack)\b|deck|prop/, 'wood'], [/:(skip|tank)\b|jeep|wreck|truck|gate|lamp|cabin/, 'metal'], [/:bed\b/, 'earth'],
]
/** What a round went into where it ended, `at`: a house and whatever is not known is stone. */
export function roundIn(level: BreachLevel, stop: Stopped, at: Spot): RoundIn | null {
  if (stop.by === null) return null
  if (stop.by !== 'ground') return MADE.find(([name]) => name.test((stop.by as Collider).id))?.[1] ?? 'stone'
  const { land } = worldOf(level)
  return land !== null && surfaceKind(land, at, at.y) === 'water' ? 'water' : 'earth'
}

/** The first ferns or reeds on a round's way, nearer than `metres`; null for none. */
export function leavesOnTheWay(level: BreachLevel, eye: Spot, dir: Vec2, slope: number, metres: number): Spot | null {
  if (metres < 0.5) return null
  const stop = lineStop(level, eye, dir, slope, metres, leaves, false)
  return stop.by === null || stop.metres < 0.6 ? null : { x: eye.x + dir.x * stop.metres, z: eye.z + dir.z * stop.metres, y: eye.y + slope * stop.metres }
}
