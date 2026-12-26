// His own body, put on a place and asked to get somewhere: what finish.ts and noWayOut.ts ask where the net's half metres have said no, or have not been asked.
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { walksOf, type ShutOff } from '../../src/core/breach/wayThrough.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt, spotOf } from '../../src/core/ground/world.ts'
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
