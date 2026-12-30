/**
 * lane/room, 2026-12-20: a hand for the keeper rooms (src/contract/room.ts), for the checks each step of them ends in
 * (src/core/breach/rooms.test.ts) and for bringing a night to a moment (tools/rooms). It knows the level: it finds its way
 * to a point above ground, straight below ground, holds and presses E, waits, and shoots what it is told to. It is
 * an instrument, not a player's model: it reads no map and never gets lost.
 */
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { ActorId } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { wrapAngle } from '../breach/player.ts'
import { archAt, casingAt, gateAt, gateOf, stairAt, terminalAt, wayAt } from '../breach/roomPlace.ts'
import { onward } from './feet.ts'
import { AIM } from '../data/ownHands.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { nextOpeningInput } from './breachBot.ts'
import * as exact from '../geom/exactMath.ts'

/** A night being played: the act now, every event so far, and how it ended if it did. */
export interface Played {
  readonly act: BreachAct
  readonly events: readonly GameEvent[]
  /** The act the night ended into (the ending), or null while it goes on. */
  readonly ended: BreachAct | null | 'ended'
}

const yawTo = (from: Vec2, to: Vec2): number => exact.atan2(-(to.x - from.x), -(to.z - from.z))

/** One tick of `input`. */
export function tick(p: Played, input: FirstPersonInput): Played {
  if (p.ended !== null) return p
  const next = advanceBreach(p.act, input)
  if (!next.ok) throw new Error('refused')
  const events = [...p.events, ...next.events]
  if (next.state.act !== 'breach') return { act: p.act, events, ended: 'ended' }
  return { act: next.state, events, ended: null }
}

/** The night from its checkpoint: the opening and the checkpoint's scene played through, control yours. */
export function fromCheckpoint(act: BreachAct): Played {
  let p: Played = { act, events: [], ended: null }
  for (let i = 0; p.act.breach.opening !== null; i++) {
    if (i > 60 * TICK_HZ) throw new Error('the opening did not end')
    p = tick(p, nextOpeningInput(p.act))
  }
  return p
}

/** The input that turns to face `to` and walks (or sprints) toward it. */
export function toward(p: Played, to: Vec2, more: Partial<FirstPersonInput> = {}): FirstPersonInput {
  const player = p.act.breach.player
  return { ...IDLE_INPUT, yawDelta: wrapAngle(yawTo(player.at, to) - player.yaw), moveZ: 1, ...more }
}

/**
 * Walks to `goal` until within `within` metres, at most `seconds`; above ground by the nav grid's way, below ground (or
 * when `straight`) in a straight line. `until`, when given, stops the walk early when it holds.
 */
export function walkTo(p: Played, goal: Vec2, opts: { readonly within?: number; readonly seconds?: number; readonly straight?: boolean; readonly sprint?: boolean; readonly crouch?: boolean; readonly until?: (p: Played) => boolean } = {}): Played {
  const within = opts.within ?? 0.6
  let s = p
  for (let i = 0; i < (opts.seconds ?? 300) * TICK_HZ; i++) {
    if (s.ended !== null || distance(s.act.breach.player.at, goal) <= within || opts.until?.(s)) return s
    const b = s.act.breach
    const aim = b.player.underground !== null || opts.straight === true ? { at: goal, low: false } : onward(s.act.level, b, goal, 1)
    s = tick(s, toward(s, aim.at, { sprint: opts.sprint === true && !aim.low, crouch: opts.crouch === true || aim.low }))
  }
  return s
}

/** E held, turned to the thing of a room within reach, for the free hand goes only to what one looks at (usable.ts). */
export function using({ act: { level, breach: b } }: Played): FirstPersonInput {
  const zone = terminalAt(level, b)
  const way = wayAt(level, b.player)?.w, gate = gateAt(level, b.player), arch = archAt(level, b.player)
  const thing = way !== undefined ? (b.player.underground === null ? way.door.at : stairAt(way)) : gate !== null ? gateOf(gate).at : arch === null ? undefined : level.land!.below!.mouths[arch]!.at
  const yaw = zone !== null ? yawTo(b.player.at, casingAt(level.rooms![zone]!)) : thing === undefined || distance(b.player.at, thing) < 0.1 ? b.player.yaw : yawTo(b.player.at, thing)
  return { ...IDLE_INPUT, use: true, yawDelta: wrapAngle(yaw - b.player.yaw) }
}

/** `seconds` of `input` (idle when absent). */
export function hold(p: Played, seconds: number, input: Partial<FirstPersonInput> = {}): Played {
  let s = p
  for (let i = 0; i < Math.round(seconds * TICK_HZ); i++) s = tick(s, { ...(input.use === true ? using(s) : IDLE_INPUT), ...input })
  return s
}

/** E pressed once: one tick held, one let go. */
export function press(p: Played): Played {
  return tick(tick(p, using(p)), IDLE_INPUT)
}

/** Waits (standing, idle) until `ready` holds, at most `seconds`. */
export function waitUntil(p: Played, ready: (p: Played) => boolean, seconds: number): Played {
  let s = p
  for (let i = 0; i < seconds * TICK_HZ && s.ended === null && !ready(s); i++) s = tick(s, IDLE_INPUT)
  return s
}

/** Turns to `actor`, the gun at the eye, and fires once it stands within `metres`, at most `seconds`; a round each press, the rate allowing. */
export function shoot(p: Played, actor: ActorId, metres: number, seconds: number): Played {
  let s = p
  for (let i = 0; i < seconds * TICK_HZ && s.ended === null; i++) {
    const a = s.act.breach.actors[actor]
    if (a === undefined || a.mode === 'dead') return s
    const b = s.act.breach
    const yaw = yawTo(b.player.at, a.at)
    const near = distance(b.player.at, a.at) <= metres
    s = tick(s, { ...IDLE_INPUT, yawDelta: wrapAngle(yaw - b.player.yaw), pitchDelta: -b.player.pitch, aim: true, fire: near && b.player.cooldown === 0 && Math.abs(wrapAngle(yaw - b.player.yaw)) < 0.01 && (b.hands === undefined || (b.hands.raised >= AIM.atEye && b.hands.pull === undefined)) })
  }
  return s
}

/** The night's events of `kind` since `from` events. */
export const eventsOf = <K extends GameEvent['kind']>(p: Played, kind: K, from = 0): Extract<GameEvent, { kind: K }>[] =>
  p.events.slice(from).filter((e): e is Extract<GameEvent, { kind: K }> => e.kind === kind)
