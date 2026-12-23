/**
 * Unit `scripted`. The player who sneaks (sneakBot.ts) and once in his night lets the train of his own coaster off (R326), for measuring what that is worth
 * (tools/play/one-night.ts, `--policy=sender`): the first time its station is near enough he goes up its stair, draws the brake down, and is off down the stair again and on his
 * way while the train is out, before what followed it comes back with it. `climbs`: he goes up beside the climb first and looks about him.
 */
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { CoasterWay } from '../../contract/ownPark.ts'
import { coastersOf } from '../breach/train.ts'
import { wrapAngle } from '../breach/player.ts'
import { COASTER_STANDS } from '../data/ownNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, dot, scale, sub, type Spot, type Vec2 } from '../geom/vec2.ts'
import { onwardTo } from '../ground/ways.ts'
import { feetOf, groundAt } from '../ground/world.ts'
import { costTo } from './feet.ts'
import { FRESH_SNEAK, nextSneakStep, type SneakMind } from './sneakBot.ts'

export const SENDER = {
  /** He goes this far to a station, metres of walking; and lets it be when he is not at its brake after so many seconds. */
  near: 150,
  tries: 200,
  /** Up on the climb he looks about him so long. */
  looks: 12,
} as const

export interface Send {
  readonly coaster: number
  readonly climbs?: true
  /** He has been to the head of the climb, since then. */
  readonly up?: number
}
export interface SenderMind {
  readonly sneak: SneakMind
  readonly send: Send | null
  readonly since: number
  /** He has let it off, or tried to. */
  readonly over?: true
}
export const FRESH_SENDER: SenderMind = { sneak: FRESH_SNEAK, send: null, since: 0 }

const yawTo = (from: Vec2, to: Vec2): number => exact.atan2(-(to.x - from.x), -(to.z - from.z))
/** Before the brake, where both hands reach it. */
export const brakeFront = (c: CoasterWay): Spot => ({ ...add(c.station.brake.at, scale(c.station.front, 1.2)), y: c.station.deck })
/** Whether he stands on its platform, or anywhere up beside its climb. */
export const onPlatform = (level: BreachLevel, b: BreachState, c: CoasterWay): boolean => {
  const d = sub(b.player.at, c.station.at), out = dot(d, c.station.front)
  return Math.abs(feetOf(level, b.player) - c.station.deck) < 0.7 && Math.abs(dot(d, c.station.out)) < COASTER_STANDS.platform.half + 1 && out > 0 && out < COASTER_STANDS.platform.to + 1
}

/** One tick of it; `send` null: over, on the ground again. */
export function sendStep(level: BreachLevel, b: BreachState, send: Send): { readonly input: FirstPersonInput; readonly send: Send | null } {
  const c = coastersOf(level)[send.coaster]!, n = b.coasters![send.coaster]!, { player } = b, front = brakeFront(c), tick = b.tick as number
  const turned = (to: Vec2): number => (distance(player.at, to) < 0.15 ? 0 : wrapAngle(yawTo(player.at, to) - player.yaw))
  const walk = (to: Spot): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, yawDelta: turned(distance(player.at, to) < 1.5 && Math.abs(feetOf(level, player) - to.y) < 1 ? to : (onwardTo(level, { ...player.at, y: feetOf(level, player) }, to)?.aim ?? to)) })
  if (n.phase !== 'stands') {
    const foot = { ...c.station.stair.foot, y: groundAt(level, c.station.stair.foot) }
    return feetOf(level, player) < c.station.y + 1 || distance(player.at, foot) < 1.2 ? { input: IDLE_INPUT, send: null } : { input: walk(foot), send }
  }
  if (send.climbs === true && (send.up === undefined || tick - send.up < SENDER.looks * TICK_HZ)) {
    const there = distance(player.at, c.top.at) < 0.8 && Math.abs(feetOf(level, player) - c.top.at.y) < 1
    return there ? { input: { ...IDLE_INPUT, yawDelta: 0.02 }, send: { ...send, up: send.up ?? tick } } : { input: walk(c.top.at), send }
  }
  if (!onPlatform(level, b, c) || (distance(player.at, front) > 0.4 && n.pull === undefined)) return { input: walk(front), send }
  return { input: { ...IDLE_INPUT, use: true, yawDelta: turned(c.station.brake.at) }, send }
}

export function nextSenderStep(act: BreachAct, skill: number, given: SenderMind, climbs = false): { readonly input: FirstPersonInput; readonly mind: SenderMind } {
  const { level, breach: b } = act, tick = b.tick as number
  let mind = given
  const out = b.opening === null && b.player.inside === null && b.player.underground === null && b.coasters !== undefined && b.phase === 'crossing'
  const come = b.prowl?.some((m) => m.knows === 'coming' && b.actors.some((a) => a.pack === m.pack && a.mode !== 'dead' && distance(a.at, b.player.at) < 45)) === true
  if (out && mind.send === null && mind.over !== true && !come && tick % TICK_HZ === 0) {
    const coaster = coastersOf(level).findIndex((c, i) => b.coasters![i]!.phase === 'stands' && distance(c.station.stair.foot, b.player.at) < SENDER.near && costTo(level, b, b.player.at, c.station.stair.foot, 1) < SENDER.near * 1.3)
    if (coaster >= 0) mind = { ...mind, send: { coaster, ...(climbs ? { climbs: true as const } : {}) }, since: tick }
  }
  const { send } = mind
  const sneaks = (way?: FirstPersonInput): { input: FirstPersonInput; mind: SenderMind } => { const s = nextSneakStep(act, skill, mind.sneak, way); return { input: s.input, mind: { ...mind, sneak: s.mind } } }
  if (!out || send === null) return sneaks()
  const step = sendStep(level, b, send)
  mind = step.send === null || (b.coasters![send.coaster]!.phase === 'stands' && tick - mind.since > SENDER.tries * TICK_HZ) ? { ...mind, send: null, over: true } : { ...mind, send: step.send }
  if (mind.send === null) return sneaks()
  // Up there with nothing coming for him his hands are the brake's; on the ground he sneaks to it as anywhere.
  return !come && feetOf(level, b.player) > coastersOf(level)[send.coaster]!.station.y + 1 ? { input: step.input, mind } : sneaks(step.input)
}
