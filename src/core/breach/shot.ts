/**
 * The feel lane, round two. R135 (1) (the coordinator's ruling of 2026-12-18, reversible; not the owner's words): "A shot goes where the sight points, up and
 * down as well as across ... it hits an animal only if the line passes its body, with the same width up and down as
 * across." The round flies from the eye along the sight, yaw and pitch, and stops at the first wall, the ground or
 * the rifle's range. An animal's body is a spine standing at its place, and the round meets it when it passes
 * within the animal's SHOT_RADIUS of that spine: across, that is the width the shot always had; up and down, the
 * spine runs from SHOT_RADIUS above the ground to SHOT_RADIUS under the top of the animal as it is drawn (its
 * asset's height), so the round meets the drawn animal from its feet to its back, and not the sky above it.
 */
import type { Actor, PlayerState } from '../../contract/breach.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { PLAYER, SHOT_BODY, SHOT_LONG, SHOT_RADIUS } from '../data/breach.ts'
import { eyeHeightOf } from '../ground/sight.ts'
import { PACKS, SPECIES } from '../data/species.ts'
import { forward, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'

/** The body's spine, metres above the ground, and the shot's width round it. */
export interface Spine {
  readonly low: number
  readonly high: number
  readonly radius: number
}

const heightOf = (kind: Actor['kind']): number => assetSpec((kind in SPECIES ? SPECIES[kind as keyof typeof SPECIES] : PACKS[kind as keyof typeof PACKS]).asset).size[1]

/** The spine a round must pass within `radius` of: from the ground to SHOT_BODY.overMetres over the drawn top (R135 (3)), lifted while it leaps. */
export function spineOf(a: Actor): Spine {
  const height = heightOf(a.kind)
  const radius = SHOT_RADIUS[a.kind]
  const lift = a.mode === 'leap' ? SHOT_BODY.leapLiftShare * height : 0
  return { low: Math.min(radius, height / 2), high: Math.max(height + SHOT_BODY.overMetres - radius, height / 2) + lift, radius }
}

/** Where the sight's line is, metres above the ground, `metres` out along the ground from the eye. */
export const sightHeight = (pitch: number, metres: number): number => PLAYER.eyeHeight + exact.tan(pitch) * metres

/** How far along the ground the sight's line runs before it meets the ground; Infinity looking level or up. */
export const groundAhead = (pitch: number, eye: number = PLAYER.eyeHeight): number => (pitch < 0 ? eye / -exact.tan(pitch) : Infinity)

/**
 * The metres along the ground at which a round fired from `player` (its place, yaw and pitch) first meets the
 * body of `a` standing `at`, or null when it passes it within `reach` metres along the ground. `lift`: how much higher than
 * yours its feet stand (src/core/ground/world.ts).
 */
export function shotMeets(player: PlayerState, a: Actor, at: Vec2, reach: number, lift = 0): number | null {
  const spine = spineOf(a)
  const level = forward(player.yaw)
  const cos = exact.cos(player.pitch)
  const u = { x: level.x * cos, y: exact.sin(player.pitch), z: level.z * cos }
  const length = reach / cos
  if (!(length > 0)) return null
  // The nearest points of the round's path (eye + s u, s in [0, length]) and the spine ((at, y), y in [low, high]).
  const w = { x: player.at.x - at.x, y: eyeHeightOf(player) - spine.low - lift, z: player.at.z - at.z }
  const tall = spine.high - spine.low
  const c = u.x * w.x + u.y * w.y + u.z * w.z
  const clamp = (v: number, hi: number): number => Math.max(0, Math.min(hi, v))
  let s: number
  let t: number
  if (tall <= 1e-9) {
    s = clamp(-c, length)
    t = 0
  } else {
    const b = u.y * tall
    const f = tall * w.y
    const e = tall * tall
    const denom = e - b * b
    s = denom > 1e-12 ? clamp((b * f - c * e) / denom, length) : 0
    t = (b * s + f) / e
    if (t < 0) {
      t = 0
      s = clamp(-c, length)
    } else if (t > 1) {
      t = 1
      s = clamp(b - c, length)
    }
  }
  const gap = exact.hypot(w.x + u.x * s, w.y + u.y * s - tall * t, w.z + u.z * s)
  if (gap > spine.radius) return null
  return Math.max(0, s - Math.sqrt(spine.radius * spine.radius - gap * gap)) * cos
}

/** The same on the one night: the body as long as it is drawn (SHOT_LONG), its trunk and its neck and head each a rounded bar along the way it faces. */
export function bodyMeets(player: PlayerState, a: Actor, at: Vec2, reach: number, lift = 0): number | null {
  const [wide, high, long] = assetSpec((a.kind in SPECIES ? SPECIES[a.kind as keyof typeof SPECIES] : PACKS[a.kind as keyof typeof PACKS]).asset).size
  const ahead = forward(a.facing), level = forward(player.yaw), cos = exact.cos(player.pitch)
  const up = lift - eyeHeightOf(player) + (a.mode === 'leap' ? SHOT_BODY.leapLiftShare * high : 0)
  const u = { x: level.x * cos, y: exact.sin(player.pitch), z: level.z * cos }
  const from = (end: readonly number[]) => ({ x: at.x - player.at.x + ahead.x * end[0]! * long, y: up + end[1]! * high, z: at.z - player.at.z + ahead.z * end[0]! * long })
  let best: number | null = null
  for (const bar of [SHOT_LONG.trunk, SHOT_LONG.head]) {
    const p = from(bar.from), q = from(bar.to), radius = bar.wide * wide + SHOT_LONG.slack
    // The nearest points of the round's path (s u) and the bar (p + t (q - p)).
    const d = { x: q.x - p.x, y: q.y - p.y, z: q.z - p.z }
    const [uu, dd, ud, up2, dp] = [1, d.x * d.x + d.y * d.y + d.z * d.z, u.x * d.x + u.y * d.y + u.z * d.z, u.x * p.x + u.y * p.y + u.z * p.z, d.x * p.x + d.y * p.y + d.z * p.z]
    const near = uu * dd - ud * ud
    const t = Math.max(0, Math.min(1, near > 1e-9 ? (ud * up2 - dp) / near : 0))
    const s = Math.max(0, Math.min(reach / cos, up2 + t * ud))
    const gap = exact.hypot(p.x + d.x * t - u.x * s, p.y + d.y * t - u.y * s, p.z + d.z * t - u.z * s)
    if (gap > radius) continue
    const met = Math.max(0, s - Math.sqrt(radius * radius - gap * gap)) * cos
    if (best === null || met < best) best = met
  }
  return best
}

/**
 * 05 rule 2's sure shot, read up and down as R135 (1) asks: the sight is within `degrees` of the body's middle as it
 * stands `metres` off, above or below, as the rule reads across from its middle by the yaw.
 */
export function sightOnMiddle(player: PlayerState, a: Actor, metres: number, degrees: number, lift = 0): boolean {
  const spine = spineOf(a)
  const middle = exact.atan2((spine.low + spine.high) / 2 + lift - eyeHeightOf(player), metres)
  return Math.abs(player.pitch - middle) <= (degrees * Math.PI) / 180
}
