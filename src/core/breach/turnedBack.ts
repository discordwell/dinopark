/**
 * 2027-01-01 (the night played by hand, D 1249: "I was not sure it could be crossed; I waded it"; 448 splashes, a death and three bites at a shore with the resort's name shining over it): water and rock that let nobody
 * through turn him back by themselves. In water over his waist the ground goes from under him, he gasps, and he comes round to the bank, one try of two seconds; at the rock a road's land ends at he has pushed
 * for as long, and comes round from it. His feet and his look are his own again at once after it. Pure.
 */
import type { FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { LAND } from '../data/land.ts'
import { PLAYER } from '../data/breach.ts'
import * as exact from '../geom/exactMath.ts'
import { gapTo } from '../geom/shapes.ts'
import { add, dot, scale, sub, type Vec2 } from '../geom/vec2.ts'

/** Seconds: of it all, in water and at a rock; till he comes round, and is round; how fast the water bears him to the bank, metres a second; and how long he pushes at a rock first. */
export const TURNS_BACK = { water: 2, rock: 1, from: 0.35, round: 1.5, pace: 1.7, pushes: 2 } as const

type Turned = NonNullable<PlayerState['turnedBack']>
type Wet = { readonly deep: number; readonly out: Vec2 } | null

const unit = (v: Vec2): Vec2 => { const l = exact.hypot2(v.x, v.z); return l < 1e-6 ? { x: 0, z: 0 } : scale(v, 1 / l) }
/** The rock at a land's end that he has pushed at so long, and the way from it. */
function atRock(level: Pick<BreachLevel, 'land'>, player: PlayerState, dir: Vec2): Vec2 | null {
  if ((player.stoppedMetres ?? 0) < TURNS_BACK.pushes * PLAYER.walk * LAND.pace.grass) return null
  for (const r of level.land?.runs ?? []) {
    if (r.kind !== 'crag' || gapTo({ kind: 'wall', a: r.a, b: r.b, thickness: 2 * r.half }, player.at.x, player.at.z) > PLAYER.radius + 0.5) continue
    const ab = sub(r.b, r.a), t = Math.max(0, Math.min(1, dot(sub(player.at, r.a), ab) / Math.max(1e-9, dot(ab, ab)))), away = unit(sub(player.at, add(r.a, scale(ab, t))))
    if (dot(dir, away) < -0.5) return away
  }
  return null
}

/** What of it is on this tick: begun, going on, or nothing. `dir`: the step he asks for, a unit long or less. */
export function turnsBack(level: BreachLevel, player: PlayerState, dir: Vec2, wet: Wet, dt: number): Turned | undefined {
  const was = player.turnedBack
  if (was !== undefined) return was.since + dt < TURNS_BACK[was.by] - 1e-9 ? { ...was, since: was.since + dt } : undefined
  if (wet !== null && wet.deep > LAND.wade.lifts && dot(dir, wet.out) > 0.2) return { by: 'water', since: 0, to: scale(wet.out, -1) }
  const away = level.road === undefined ? null : atRock(level, player, dir)
  return away === null ? undefined : { by: 'rock', since: 0, to: away }
}

const smooth = (x: number): number => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k) }
const wrap = (a: number): number => exact.atan2(exact.sin(a), exact.cos(a))
/** His input while it lasts: his feet are not his own, and his look comes round by so much. */
export function turnedInput(player: PlayerState, t: Turned, input: FirstPersonInput, dt: number): FirstPersonInput {
  const T = TURNS_BACK, end = Math.min(T.round, T[t.by]), share = (s: number): number => smooth((s - T.from * Math.min(1, T[t.by] / T.water)) / (end - T.from)), [a, b] = [share(t.since), share(t.since + dt)]
  const off = wrap(exact.atan2(-t.to.x, -t.to.z) - player.yaw), yawDelta = a >= 1 ? input.yawDelta : off * Math.min(1, (b - a) / Math.max(1e-6, 1 - a))
  return { ...input, moveX: 0, moveZ: 0, sprint: false, crouch: false, yawDelta, pitchDelta: a >= 1 ? input.pitchDelta : -player.pitch * 0.12 }
}
/** And the water's own hand on him, metres this tick: none as he goes under, and then to the bank; a rock has none. */
export const borneBack = (t: Turned, wet: Wet, dt: number): Vec2 =>
  t.by === 'rock' || wet === null || wet.deep < LAND.wade.knees * 0.6 ? { x: 0, z: 0 } : scale(wet.out, -TURNS_BACK.pace * dt * smooth((t.since - 0.25) / 0.5))
