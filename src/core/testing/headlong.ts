/**
 * The coordinating session's ruling R213 (2026-12-21; notes/play/night-step-41 and -43: two of three players ended their
 * night pressed against a ground's fence they could not see, 77 m and 41 m from the last sensor): the headlong walker.
 * The scripted players of tools/play find their path, so they are never held; a person walks at what the map shows and
 * slides along what stops them. This walker heads for a place by its bearing, with the game's own walk (movePlayer: the
 * slide along a face, round a post, round a corner). Where it stops making way it walks along the face that stopped it,
 * as a person turns along what they bump into, a hand on it: first toward the side the place leans to, then the other,
 * each time further (WALKER.leg metres, doubled each time it comes back to the same spot). Where the face ends beside it
 * (a gap, a fence's end, a building's corner) it steps through where the face was (WALKER.through) and heads for the
 * place again; it heads for it too where something stands across its way (an inside corner: it does not turn away from
 * what it was walking along), at the leg's end, or where it has come
 * WALKER.leaveMetres nearer the place than where it pressed and nothing stands before it that way. It knows nothing of
 * the level's gates: it finds one only by walking along the fence it presses.
 *
 * `held` is the measure: the longest time the walker went without coming WALKER.nearer metres nearer the place than it had
 * ever been, the spot where it had been nearest (where it pressed), and what stood there between it and the place.
 */
import type { BlockerKind, FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { PLAYER } from '../data/breach.ts'
import { movePlayer, wrapAngle } from '../breach/player.ts'
import { blockerKindOf, levelColliders } from '../../level/geometry.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import { raycast } from '../geom/ray.ts'
import { add, distance, dot, scale, sub, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'

export const WALKER = {
  /** Seconds a tick of the walk (the game's is 1/30; a tenth keeps a step at 0.3 m, under the walker's radius). */
  dt: 0.1,
  /** It has stopped making way when it moved less than `stallMetres` in `stallSeconds`. */
  stallSeconds: 1.5,
  stallMetres: 0.75,
  /** The first leg along a face, metres; each later one at the same spot (within `spotMetres`) twice as long. */
  leg: 10,
  legMost: 320,
  spotMetres: 8,
  /** It has come to the place within this many metres (PLAYER.useRangeMetres, and the gate's 4 m). */
  reach: 3.5,
  /** `held` counts until it comes this many metres nearer the place than it had ever been. */
  nearer: 3,
  /** How far beside it a face must stand to be the one it walks along (its skin out to this). */
  touch: 0.3,
  /** It leaves a face for the place once this many metres nearer the place than where it pressed, the way to it open. */
  leaveMetres: 1,
  /** Where the face it walks along ends beside it, it steps this far through where the face was. */
  through: 1.5,
} as const

export interface HeldAt {
  readonly seconds: number
  /** Where it had been nearest the place when the time began. */
  readonly at: Vec2
  /** What it pressed there: the collider's kind and id (null where nothing stood within reach of its skin). */
  readonly kind: BlockerKind | null
  readonly id: string | null
}

export interface Walked {
  readonly from: Vec2
  readonly to: Vec2
  readonly reached: boolean
  readonly seconds: number
  readonly held: HeldAt
  /** Where it was every second, for a reader. */
  readonly path: readonly Vec2[]
}

const yawToward = (d: Vec2): number => exact.atan2(-d.x, -d.z)
const unit = (v: Vec2): Vec2 => {
  const l = exact.hypot2(v.x, v.z)
  return l < 1e-9 ? { x: 0, z: 0 } : { x: v.x / l, z: v.z / l }
}

/**
 * The faces within WALKER.touch of the walker's skin: each collider's gap and the normal of its face toward the walker,
 * a wall's square to its line (also at its end), a box's square to its nearer side, a post's from its middle.
 */
function touching(level: BreachLevel, at: Vec2): { c: Collider; normal: Vec2; gap: number }[] {
  const r = PLAYER.radius + WALKER.touch
  const near = collidersIn(levelColliders(level), { min: { x: at.x - r, z: at.z - r }, max: { x: at.x + r, z: at.z + r } }, (c) => c.blocksMove)
  return near.flatMap((c) => {
    const s = signedDistance(c.shape, at)
    if (s.distance - PLAYER.radius > WALKER.touch) return []
    const n = unit(s.normal)
    const shape = c.shape
    const normal =
      shape.kind === 'wall'
        ? ((w: Vec2) => (dot(w, n) >= 0 ? w : scale(w, -1)))(unit({ x: -(shape.b.z - shape.a.z), z: shape.b.x - shape.a.x }))
        : shape.kind === 'box'
          ? Math.abs(n.x) >= Math.abs(n.z) ? { x: Math.sign(n.x), z: 0 } : { x: 0, z: Math.sign(n.z) }
          : n
    return [{ c, normal, gap: s.distance - PLAYER.radius }]
  })
}

/** Whether something that stops a walk stands within `metres` of `from` along `dir`. */
const stopsWithin = (level: BreachLevel, from: Vec2, dir: Vec2, metres: number): boolean => raycast(levelColliders(level), from, dir, metres, (c) => c.blocksMove) !== null

const still = (at: Vec2): PlayerState => ({ at, yaw: 0, pitch: 0, stance: 'walk', sprintLeft: PLAYER.sprintSeconds, underground: null, inside: null, walkedMetres: 0, cooldown: 0 })
const walking = (yawDelta: number): FirstPersonInput => ({ moveX: 0, moveZ: 1, yawDelta, pitchDelta: 0, sprint: false, crouch: false, use: false, fire: false, choose: null })

/** One walk from `from` toward `to`, for at most `seconds`. */
export function headlong(level: BreachLevel, from: Vec2, to: Vec2, seconds: number): Walked {
  const dt = WALKER.dt
  let p = still(from)
  const path: Vec2[] = [from]
  const trail: Vec2[] = [from]
  const stallTicks = Math.round(WALKER.stallSeconds / dt)
  const spots: { at: Vec2; tries: number; leg: number }[] = []
  let leg: { along: Vec2; wall: Vec2; left: number; hit: number; through: boolean } | null = null
  let best = distance(from, to)
  let bestAt = from
  let bestKind: HeldAt['kind'] = null
  let bestId: string | null = null
  let since = 0
  let held: HeldAt = { seconds: 0, at: from, kind: null, id: null }
  let t = 0
  const ticks = Math.round(seconds / dt)
  for (let i = 1; i <= ticks; i++) {
    t = i * dt
    const toGoal = sub(to, p.at)
    if (exact.hypot2(toGoal.x, toGoal.z) <= WALKER.reach) {
      return { from, to, reached: true, seconds: t - dt, held, path }
    }
    const goal = unit(toGoal)
    // Walking along a face, a hand on it: leave it at the leg's end, where something stands across the way, or once nearer
    // the place than where it pressed with the way to it open; where it ends beside the walker, step through.
    if (leg !== null) {
      const open = !stopsWithin(level, p.at, goal, PLAYER.radius + 0.6)
      const ended = !leg.through && !stopsWithin(level, p.at, leg.wall, PLAYER.radius + 0.35)
      if (leg.left <= 0 || stopsWithin(level, p.at, leg.along, PLAYER.radius + 0.2) || (!leg.through && open && distance(p.at, to) <= leg.hit - WALKER.leaveMetres)) leg = null
      // The face ends beside it: it steps through where the face was, then heads for the place.
      else if (ended) leg = { along: leg.wall, wall: leg.wall, left: WALKER.through, hit: leg.hit, through: true }
    }
    const heading = leg?.along ?? goal
    const before = p.at
    p = movePlayer(level, p, walking(wrapAngle(yawToward(heading) - p.yaw)), dt).player
    if (leg !== null) leg = { ...leg, left: leg.left - distance(before, p.at) }
    trail.push(p.at)
    if (trail.length > stallTicks + 1) trail.shift()
    if (i % Math.round(1 / dt) === 0) path.push(p.at)
    // The measure: time since it was last WALKER.nearer metres nearer than ever.
    const d = distance(p.at, to)
    if (d <= best - WALKER.nearer) {
      best = d
      bestAt = p.at
      since = 0
      const face = touching(level, p.at).sort((a, b) => a.gap - b.gap)[0]
      bestKind = face === undefined ? null : (blockerKindOf(face.c)?.kind ?? null)
      bestId = face?.c.id ?? null
    } else {
      since += dt
      if (since > held.seconds) held = { seconds: since, at: bestAt, kind: bestKind, id: bestId }
    }
    if (d < best) {
      // Nearer, though by less than the measure's step: where it presses now is what holds it.
      const face = touching(level, p.at).sort((a, b) => a.gap - b.gap)[0]
      if (face !== undefined && since > 0) {
        bestKind = blockerKindOf(face.c)?.kind ?? null
        bestId = face.c.id
      }
    }
    // Stopped making way while heading for the place: turn along the face that stopped it.
    if (leg === null && trail.length > stallTicks && distance(trail[0]!, p.at) < WALKER.stallMetres) {
      const faces = touching(level, p.at)
      if (faces.length === 0) continue
      // The face most squarely between it and the place.
      const face = faces.reduce((a, b) => (dot(goal, b.normal) < dot(goal, a.normal) ? b : a))
      const tangent = { x: -face.normal.z, z: face.normal.x }
      const spot = spots.find((s) => distance(s.at, p.at) <= WALKER.spotMetres) ?? spots[spots.push({ at: p.at, tries: 0, leg: WALKER.leg }) - 1]!
      const towardPlace = dot(goal, tangent) >= 0 ? tangent : scale(tangent, -1)
      const along = spot.tries % 2 === 0 ? towardPlace : scale(towardPlace, -1)
      leg = { along, wall: scale(face.normal, -1), left: spot.leg, hit: distance(p.at, to), through: false }
      spot.tries += 1
      spot.leg = Math.min(WALKER.legMost, spot.leg * 2)
      trail.length = 0
      trail.push(p.at)
    }
  }
  return { from, to, reached: false, seconds: t, held, path }
}
