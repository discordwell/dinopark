/**
 * Unit `scripted`. The player who sneaks (sneakBot.ts) and once in his night takes his own gondola (R294), for measuring what a ride is worth
 * (tools/play/one-night.ts, `--policy=rider`): where it saves him enough of the way to what he goes for next, or (`always`) the first time a station
 * is near. It goes down behind the cabin's side, waits on the far deck while something waits below, and goes on.
 */
import type { FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { linesOf } from '../breach/ride.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { costTo } from './feet.ts'
import { wayGoal } from './mapReader.ts'
import { nextFrom, onDeck, rideStep, type Ride } from './rideBot.ts'
import { FRESH_SNEAK, nextSneakStep, type SneakMind } from './sneakBot.ts'

export const RIDER = {
  /** It goes this far out of its way to a station at most, metres of walking, and takes the ride where that and the walk after it are so much shorter than the walk. */
  toStation: 170, saves: 45,
  /** `always`: any station this near. */
  near: 140,
  /** Not aboard after so long, it lets it be, seconds. */
  tries: 240,
} as const

export interface RiderMind {
  readonly sneak: SneakMind
  readonly ride: Ride | null
  readonly since: number
  /** It has ridden, or tried to. */
  readonly over?: true
}
export const FRESH_RIDER: RiderMind = { sneak: FRESH_SNEAK, ride: null, since: 0 }

/** The ride worth taking from here, or null. */
export function rideFrom(act: BreachAct, goal: Vec2 | null, always: boolean): Ride | null {
  const { level, breach: b } = act
  let best: { ride: Ride; cost: number } | null = null
  const cost = (from: Vec2, to: Vec2): number => costTo(level, b, from, to, 1)
  const walk = goal === null ? Infinity : cost(b.player.at, goal)
  linesOf(level).forEach((c, line) => c.stations.forEach((s, from) => {
    if (b.cables![line]!.phase !== 'still' || distance(s.stair.foot, b.player.at) > (always ? RIDER.near : RIDER.toStation)) return
    const to = cost(b.player.at, s.stair.foot), after = goal === null ? 0 : cost(c.stations[nextFrom(c, from)]!.stair.foot, goal)
    const all = always ? to : to + after
    if (!Number.isFinite(to + after) || to > (always ? RIDER.near : RIDER.toStation) * 1.3 || (!always && all + RIDER.saves > walk)) return
    if (best === null || all < best.cost) best = { ride: { line, from }, cost: all }
  }))
  return (best as { ride: Ride } | null)?.ride ?? null
}

export function nextRiderStep(act: BreachAct, skill: number, given: RiderMind, always = false): { readonly input: FirstPersonInput; readonly mind: RiderMind } {
  const { level, breach: b } = act, tick = b.tick as number
  let mind = given
  const out = b.opening === null && b.player.inside === null && b.player.underground === null && b.cables !== undefined && b.phase === 'crossing'
  const come = b.prowl?.some((m) => m.knows === 'coming' && b.actors.some((a) => a.pack === m.pack && a.mode !== 'dead' && distance(a.at, b.player.at) < 45)) === true
  if (out && mind.ride === null && mind.over !== true && !come && tick % TICK_HZ === 0) {
    const ride = rideFrom(act, wayGoal(level, b, mind.sneak.bot.way)?.at ?? null, always)
    if (ride !== null) mind = { ...mind, ride, since: tick }
  }
  const { ride } = mind
  const sneaks = (way?: FirstPersonInput): { input: FirstPersonInput; mind: RiderMind } => { const s = nextSneakStep(act, skill, mind.sneak, way); return { input: s.input, mind: { ...mind, sneak: s.mind } } }
  if (!out || ride === null) return sneaks()
  const step = rideStep(level, b, ride, true)
  mind = step.ride === null || (step.ride.aboard !== true && tick - mind.since > RIDER.tries * TICK_HZ) ? { ...mind, ride: null, over: true } : { ...mind, ride: step.ride }
  if (mind.ride === null) return sneaks()
  // Aboard it, or on a deck with nothing coming for him, his hands are the ride's; on the ground he sneaks to it as anywhere.
  const c = linesOf(level)[ride.line]!
  return b.player.up !== undefined || (!come && c.stations.some((s) => onDeck(level, b, s))) ? { input: step.input, mind } : sneaks(step.input)
}
