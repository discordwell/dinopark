/**
 * A scripted player's way with a keepers' trolley (R384): where one stands before him in the tunnel he goes down, and there is far enough to go, he takes its bar, pushes, and brakes so
 * that it stands before its stop; then he steps off. Null: nothing of it is his business now, and he goes on as he was going.
 */
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { TROLLEY as T } from '../data/trolley.ts'
import * as exact from '../geom/exactMath.ts'
import { forward } from '../geom/vec2.ts'
import { wrapAngle } from '../breach/player.ts'
import { hatchOfPen } from '../breach/roomPlace.ts'
import { railAt, railEnds, ridden, trolleyAt, trolleyOf } from '../breach/rails.ts'

/** Not for less than this, metres; and he brakes so much sooner than he would have to. */
const WORTH = 50, SPARE = 1.6

export function ridesTrolley({ level, breach: b }: BreachAct): FirstPersonInput | null {
  const t = ridden(b), press = !b.useHeld
  if (b.player.underground === null || b.rooms?.move !== undefined || b.rooms?.peek !== undefined) return null
  if (t !== undefined) {
    const [first, last] = railEnds(hatchOfPen(level, t.pen)!.at), left = t.way > 0 ? last - t.metres : t.metres - first, stops = (t.pace * t.pace) / (2 * T.pace.brakes) + SPARE
    // What lies on the rails he sees by his lantern, and brakes for it.
    const lies = t.happens?.what === 'sacks' && t.happens.over === undefined ? (t.happens.metres - t.metres) * t.way : Infinity
    if (left < SPARE + 0.4 && t.pace < T.jumps) return { ...IDLE_INPUT, use: press }
    if (lies > 0 && lies < 16) return { ...IDLE_INPUT, moveZ: t.pace > 1.8 ? -1 : 1 }
    return { ...IDLE_INPUT, moveZ: left < stops ? -1 : 1 }
  }
  const u = trolleyAt(level, b)
  if (u === null || u.does !== 'takes') return null
  const x = trolleyOf(b, u.pen)!, h = hatchOfPen(level, u.pen)!.at, [first, last] = railEnds(h), { dir } = railAt(h, x.metres), ahead = forward(b.player.yaw), way = ahead.x * dir.x + ahead.z * dir.z > 0 ? 1 : -1
  // Only one that stands before him on his way, with way enough beyond it.
  const to = { x: u.at.x - b.player.at.x, z: u.at.z - b.player.at.z }
  if ((way > 0 ? last - x.metres : x.metres - first) < WORTH || (to.x * dir.x + to.z * dir.z) * way < -0.3) return null
  const off = wrapAngle(exact.atan2(-to.x, -to.z) - b.player.yaw)
  return { ...IDLE_INPUT, yawDelta: Math.max(-0.2, Math.min(0.2, off)), use: press && Math.abs(off) < 0.3 }
}
