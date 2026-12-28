/**
 * R438: the front seat of his own coaster by night, by plain inputs on the rules alone, for the tools that look at it and the tests that ride it: from the platform beside the brake, the lever home, over the gate, round, and out again.
 */
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct, GameEvent } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { onPlan } from '../../src/core/breach/coasters.ts'
import { besideCar, gunwaleOf } from '../../src/core/breach/seat.ts'
import { coastersOf } from '../../src/core/breach/train.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'

const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
export const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

/** The night with him on the platform of a coaster, at its brake and looking to it, both hands free. */
export function atBrake(act: BreachAct, coaster = 0): BreachAct {
  const c = coastersOf(act.level)[coaster]!, s = c.station, b = act.breach, { up: _u, jeep: _j, ...you } = b.player, side = s.brake.at, at = onPlan(s, 6.4, 3.35)
  return { ...act, breach: { ...b, opening: null, phase: 'crossing', armed: true, useHeld: false, player: { ...you, at, yaw: yawTo(at, side), pitch: -0.15, feet: s.deck, inside: null, underground: null, stance: 'walk', stoop: 0 } } }
}

export interface Rode {
  /** The night as it was at each tick from the first on. */
  readonly now: BreachAct
  /** Ticks since the first. */
  readonly n: number
  readonly events: readonly GameEvent[]
}
/** What he does: `lever`, he pulls it first; `seat`, he gets in; `up`: he stands up as soon as he may. */
export interface RidesHow { readonly coaster?: number; readonly lever?: boolean; readonly seat?: boolean; readonly up?: boolean; /** Turns his head, radians a tick. */ readonly look?: (now: BreachAct) => { readonly yaw: number; readonly pitch: number } | null; readonly most?: number }

/** Goes the whole way, a tick at a time, telling `each`; ends when that says so, when he stands on the platform again, or after `most` seconds. */
export function ride(from: BreachAct, how: RidesHow, each: (r: Rode) => boolean | void): BreachAct {
  const { coaster = 0, lever = true, seat = true, up = true, most = 420 } = how, c = coastersOf(from.level)[coaster]!
  let now = from, sat = false, pressed = false
  for (let n = 1; n <= most * TICK_HZ; n++) {
    const b = now.breach, p = b.player, k = b.coasters![coaster]!, u = p.up?.on === 'seat' ? p.up : null
    let input: FirstPersonInput = IDLE_INPUT
    const turns = (to: number): number => Math.max(-0.12, Math.min(0.12, wrap(to - p.yaw)))
    if (u === null && !sat) {
      if (lever && k.phase === 'stands') { const by = turns(yawTo(p.at, c.station.brake.at)); input = { ...IDLE_INPUT, yawDelta: by, use: Math.abs(by) < 0.1 } }
      else if (seat) {
        const to = besideCar(c), off = distance(p.at, to), car = gunwaleOf(c)
        if (off > 0.35) { const by = turns(yawTo(p.at, to)); input = { ...IDLE_INPUT, yawDelta: by, moveZ: Math.abs(by) < 0.12 ? 1 : 0 } }
        else { const by = turns(yawTo(p.at, car)); input = { ...IDLE_INPUT, yawDelta: by, use: Math.abs(by) < 0.1 && !pressed } }
      }
    } else if (u !== null) {
      sat = true
      const to = how.look?.(now) ?? null
      input = { ...IDLE_INPUT, ...(to === null ? {} : { yawDelta: to.yaw, pitchDelta: to.pitch }), use: up && u.does === 'open' && !pressed }
    }
    pressed = input.use
    const next = advanceBreach(now, input)
    if (!next.ok || next.state.act !== 'breach') throw new Error('the night is over')
    now = next.state
    if (each({ now, n, events: next.events }) === true) break
    if (sat && now.breach.player.up === undefined) break
  }
  return now
}
