/**
 * Unit `scripted`. The player who sneaks (sneakBot.ts) and, on a road of the journey, takes the jeep that runs (R340), for measuring what one is
 * worth (tools/play/journey.ts, `--policy=driver`): he goes to what it wants and to its door, turns the key, drives to where the road stops it,
 * gets down, and is off the road and down before anything comes to it.
 */
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { wrapAngle } from '../breach/player.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { armsByHand, jeepUses, onJeep, wantOf } from '../journey/jeep.ts'
import { JEEP } from '../data/journey.ts'
import { onward, openAhead } from './feet.ts'
import { armFor } from './mapReader.ts'
import { FRESH_SNEAK, nextSneakStep, type SneakMind } from './sneakBot.ts'

export const DRIVER = {
  /** Not at the wheel after so long, he lets it be; how far off the road he hides, and for how long, seconds and metres. */
  tries: 240, hides: 24, hidden: 26,
} as const

export interface DriverMind {
  readonly sneak: SneakMind
  /** The tick he first wanted this road's jeep, and since when he has been down from it. */
  readonly since?: number
  readonly down?: { readonly at: number; readonly to: Vec2 }
  readonly over?: true
}
export const FRESH_DRIVER: DriverMind = { sneak: FRESH_SNEAK }

const yawTo = (a: Vec2, b: Vec2): number => exact.atan2(a.x - b.x, a.z - b.z)

/** The step toward `to`, the look on it. */
function walks(level: BreachLevel, act: BreachAct, to: Vec2): FirstPersonInput {
  const { breach: b } = act, on = onward(level, b, to, 1)
  return { ...IDLE_INPUT, moveZ: 1, crouch: on.low, yawDelta: wrapAngle(yawTo(b.player.at, distance(b.player.at, to) < 2 ? to : on.at) - b.player.yaw) }
}

export function nextDriverStep(act: BreachAct, skill: number, mind: DriverMind): { readonly input: FirstPersonInput; readonly mind: DriverMind } {
  const { level, breach: b } = act, { road } = level, tick = b.tick as number
  const sneaks = (m: DriverMind, way?: FirstPersonInput): { input: FirstPersonInput; mind: DriverMind } => { const s = nextSneakStep(act, skill, m.sneak, way); return { input: s.input, mind: { ...m, sneak: s.mind } } }
  if (road === undefined || b.jeeps === undefined || b.jeeps.length === 0 || mind.over === true) return sneaks(mind)
  const n = b.jeeps[0]!, sits = b.player.jeep, over: DriverMind = { sneak: mind.sneak, over: true }
  if (sits !== undefined) {
    if (sits.leaves !== undefined) return { input: IDLE_INPUT, mind }
    if (n.dead !== undefined) return { input: { ...IDLE_INPUT, use: tick % 2 === 0 }, mind }
    if (!n.runs) return { input: { ...IDLE_INPUT, use: true }, mind }
    const hands = armsByHand(road), k = hands.indexOf(armFor(road, n.at)), side = hands.length === 1 ? 0 : k === 0 ? -1.2 : k === hands.length - 1 ? 1.2 : 0
    const off = n.road?.off ?? 0
    return { input: { ...IDLE_INPUT, moveZ: 1, moveX: Math.abs(side - off) < 0.15 ? 0 : side > off ? 1 : -1 }, mind }
  }
  if (n.dead !== undefined) {
    // Down from it: off the road by the shortest open way that is out of its lamps, and flat till they have been.
    if (mind.down === undefined) {
      const all = [1, -1].flatMap((hand) => [0, 0.5, 1].map((back) => onJeep(n, { ahead: -back * DRIVER.hides, right: hand * DRIVER.hides })))
      const to = all.find((p) => openAhead(level, b, p)) ?? all[0]!
      return sneaks({ ...mind, down: { at: tick, to } }, walks(level, act, to))
    }
    const there = distance(b.player.at, mind.down.to) < 3
    if (tick - mind.down.at > DRIVER.hidden * TICK_HZ) return sneaks(over)
    return sneaks(mind, there ? { ...IDLE_INPUT, crouch: true } : walks(level, act, mind.down.to))
  }
  const since = mind.since ?? tick
  if (tick - since > DRIVER.tries * TICK_HZ) return sneaks(over)
  const want = wantOf(road, n, 0), spec = road.jeeps[0]!
  const to = want !== null && b.part === undefined ? spec.wants!.at : want !== null && want !== 'key' ? onJeep(n, { ahead: JEEP.half.long + 0.9, right: 0 }) : onJeep(n, JEEP.door)
  const use = jeepUses(level, b)[0], can = use !== undefined && !(use.does === 'in' && want !== null && (b.part === undefined || want !== 'key'))
  if (can) {
    const off = wrapAngle(yawTo(b.player.at, use.at) - b.player.yaw)
    return sneaks({ ...mind, since }, { ...IDLE_INPUT, yawDelta: off, use: Math.abs(off) < 0.2 && b.useHeld !== true })
  }
  return sneaks({ ...mind, since }, walks(level, act, to))
}
