// His own body, put on a place and asked to get somewhere: what finish.ts and noWayOut.ts ask where the net's half metres have said no, or have not been asked.
import { onFoot, sillOf } from '../../src/core/breach/roomPlace.ts'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { BreachLevel } from '../../src/contract/level.ts'
import type { PenNight } from '../../src/contract/room.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { walksOf, type ShutOff } from '../../src/core/breach/wayThrough.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { add, distance, forward, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { floorAt, groundAt, spotOf, topAt, worldOf } from '../../src/core/ground/world.ts'
import { netOf, nodeNear, onwardTo } from '../../src/core/ground/ways.ts'

/** The night with him at a place on the ground and no animal alive. */
export function stoodAt(act: BreachAct, at: Vec2, yaw = 0, y = groundAt(act.level, at)): BreachAct {
  const { feet: _f, up: _u, fell: _g, landed: _l, jeep: _j, stoppedMetres: _s, ...you } = act.breach.player
  return { ...act, breach: { ...act.breach, opening: null, armed: true, phase: 'crossing', doorSince: null, holding: null, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), headline: { ...act.breach.headline, phase: 'away' }, player: { ...you, at: { x: at.x, z: at.z }, feet: y, yaw, pitch: 0, stance: 'walk', underground: null, inside: null } } }
}

/** The night so many ticks on, his hands and feet by `how`; the last of it that was still a night on this ground, and whether it went on to something else (a gate gone through, an end). */
export function goesOn(act: BreachAct, ticks: number, how: (act: BreachAct, t: number) => Partial<FirstPersonInput> | null): { readonly act: BreachAct; readonly over: boolean } {
  for (let t = 0; t < ticks; t++) {
    const input = how(act, t)
    if (input === null) return { act, over: false }
    const next = advanceBreach(act, { ...IDLE_INPUT, ...input })
    if (!next.ok || next.state.act !== 'breach') return { act, over: true }
    act = next.state
    if (act.journey?.through !== undefined || act.breach.leaving !== undefined) return { act, over: true }
  }
  return { act, over: false }
}

export const turnTo = (from: Vec2, yaw: number, to: Vec2): number => { const d = Math.atan2(-(to.x - from.x), -(to.z - from.z)) - yaw; return Math.atan2(Math.sin(d), Math.cos(d)) }

/** The night with every hall sounded and the gates open. */
export const allClear = (act: BreachAct): BreachAct => {
  const tick = Math.max(act.breach.tick as number, 60 * TICK_HZ) as BreachState['tick'], long = (tick - 30 * TICK_HZ) as BreachState['tick']
  return { ...act, breach: { ...act.breach, tick, relaysOn: act.breach.relaysOn.map(() => true), mapNight: { ...act.breach.mapNight!, gateFound: long, gateUnlocked: long, gateOpens: long } as BreachState['mapNight'] & object } }
}

/** The great gates one leaves a leg by. */
export const gatesOut = ({ road, way }: BreachLevel): readonly { readonly to: string; readonly at: Vec2; readonly yaw: number }[] => road?.ends.slice(1).map((e) => ({ to: String(e.to), at: e.at, yaw: e.yaw })) ?? [{ to: 'the road', ...way!.town.gate }]

/**
 * Whether he gets through an open gate, going straight at it from eight metres before it and so far to the side of its middle; where he stopped, if not. Null: one does not come to where he would begin.
 * He begins on what one comes up to there, a footbridge's planks before the bed under them: put down in the bed he stood under the planks, and the gate was told as barred (island 1031, 672).
 */
export function throughGate(open: BreachAct, gate: { readonly at: Vec2; readonly yaw: number }, off: number): { readonly over: boolean; readonly stopped: BreachAct } | null {
  const { level } = open, w = walksOf(level), front = forward(gate.yaw), from = add(gate.at, add(scale(front, 8), scale({ x: -front.z, z: front.x }, off))), past = add(from, scale(front, -14))
  const y = [topAt(level, from), groundAt(level, from)].find((h) => { const n = nodeNear(netOf(level), 'person', { ...from, y: h }, 1); return n !== -1 && w.seen[n] === 1 })
  if (y === undefined) return null
  const went = goesOn(stoodAt(open, from, turnTo(from, 0, past), y), 20 * TICK_HZ, (a) => ({ moveZ: 1, yawDelta: turnTo(a.breach.player.at, a.breach.player.yaw, past) }))
  return { over: went.over, stopped: went.act }
}

/** Through a keepers' gate, into the pen or out of it: by E, or on his feet where its animal is out and it stands open (half of one opened on a wall of earth, and nothing here asked: island 1022, 2026-12-27). */
export function throughKeepers(act: BreachAct, h: PenNight, way: 'in' | 'out', gate = onFoot(h)): ReturnType<typeof goesOn> & { readonly from: BreachAct } {
  const [from, to] = way === 'in' ? [gate.outside, gate.inside] : [gate.inside, gate.outside], at = stoodAt(act, from, turnTo(from, 0, gate.at), gate === h.gate && h.comesUp === true ? floorAt(worldOf(act.level), from, sillOf(act.level, h)) : undefined)
  return { from: at, ...goesOn(at, 6 * TICK_HZ, (a, t) => (distance(a.breach.player.at, to) < 0.6 ? null : h.hold === 'out' ? { moveZ: 1, yawDelta: turnTo(a.breach.player.at, a.breach.player.yaw, to) } : { use: t % 45 > 3 && t % 45 < 9 })) }
}

/** Whether he gets `metres` off from where he stands: by the ways toward `goal` first, then straight on each way, upright and down. */
export function getsAway(act: BreachAct, goal: Vec2 | null, metres = 10): boolean {
  const { level } = act, from = act.breach.player.at, off = (a: BreachAct): boolean => distance(a.breach.player.at, from) >= metres
  if (goal !== null) {
    const to = { x: goal.x, z: goal.z, y: groundAt(level, goal) }
    const walked = goesOn(act, 25 * TICK_HZ, (a) => { const p = a.breach.player; if (off(a) || distance(p.at, goal) < 1.5) return null; const aim = onwardTo(level, spotOf(level, p), to)?.aim ?? goal; return { moveZ: 1, yawDelta: Math.max(-0.3, Math.min(0.3, turnTo(p.at, p.yaw, aim))) } })
    if (walked.over || off(walked.act) || distance(walked.act.breach.player.at, goal) < 1.5) return true
  }
  return [false, true].some((crouch) => Array.from({ length: 12 }, (_, k) => (k * Math.PI) / 6).some((yaw) => {
    const went = goesOn({ ...act, breach: { ...act.breach, player: { ...act.breach.player, yaw } } }, 12 * TICK_HZ, (a) => (off(a) ? null : { moveZ: 1, crouch }))
    return went.over || off(went.act)
  }))
}

/**
 * Whether his own body gets off ground the net says holds him: put on it, he pushes each way for eight seconds, down and upright, and stands in the end where a way leads home, on his feet or by a
 * keepers' gate. The net knows half metres and the bodies' rules know all of it.
 */
export function getsOff(begun: BreachAct, held: ShutOff['held'][number]): boolean {
  const { level } = begun, net = netOf(level), w = walksOf(level)
  return [true, false].some((crouch) => Array.from({ length: 16 }, (_, k) => (k * Math.PI) / 8).some((yaw) => {
    const went = goesOn(stoodAt(begun, held.at, yaw, held.at.y), 8 * TICK_HZ, () => ({ moveZ: 1, crouch }))
    if (went.over) return false
    const n = nodeNear(net, 'person', spotOf(level, went.act.breach.player), 1)
    return n !== -1 && w.home[n] === 1 && distance(went.act.breach.player.at, held.at) > 3
  }))
}
