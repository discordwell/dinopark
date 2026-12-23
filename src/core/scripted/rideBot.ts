/**
 * Unit `scripted`. A player who takes his own gondola (R294): up the stair, both hands on the lever, into the cabin that comes, down behind its side,
 * and off at the next deck. For the tests of the ride (src/core/breach/ride.test.ts) and for measuring nights with one ride in them
 * (tools/play/one-night.ts). It reads the whole state, as every scripted player does.
 */
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { CableStation, Cableway } from '../../contract/ownPark.ts'
import { cabinSpot } from '../breach/cableways.ts'
import { wrapAngle } from '../breach/player.ts'
import { linesOf } from '../breach/ride.ts'
import { CABLE } from '../data/ownNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Spot, type Vec2 } from '../geom/vec2.ts'
import { onwardTo } from '../ground/ways.ts'
import { feetOf, groundAt } from '../ground/world.ts'

/** The ride it is on: which line, the station it goes from, and once it has been aboard the one it got to. */
export interface Ride {
  readonly line: number
  readonly from: number
  readonly aboard?: true
  readonly to?: number
}
export interface RideStep {
  readonly input: FirstPersonInput
  /** Null: over, on the ground again or given up. */
  readonly ride: Ride | null
}

const yawTo = (from: Vec2, to: Vec2): number => exact.atan2(-(to.x - from.x), -(to.z - from.z))
const turned = (b: BreachState, to: Vec2): number => (distance(b.player.at, to) < 0.15 ? 0 : wrapAngle(yawTo(b.player.at, to) - b.player.yaw))
/** Before a station's lever, where both hands reach it. */
export const leverFront = (s: CableStation): Spot => ({ x: s.lever.at.x + exact.sin(s.lever.facing) * 1.3, z: s.lever.at.z + exact.cos(s.lever.facing) * 1.3, y: s.deck })
export const onDeck = (level: BreachLevel, b: BreachState, s: CableStation): boolean => Math.abs(feetOf(level, b.player) - s.deck) < 0.7 && distance(b.player.at, s.at) < CABLE.deck.half * 1.5

/** The station the cable takes one on to from `from`: the next along it. */
export function nextFrom(c: Cableway, from: number): number {
  const at = c.stations[from]!.stops[0]!
  let best = { station: from, metres: Infinity }
  c.stations.forEach((s, station) => { for (const x of s.stops) { const d = (((x - at) % c.long) + c.long) % c.long; if (d > 1 && d < best.metres) best = { station, metres: d } } })
  return best.station
}

/** One tick of it. `low`: it goes down behind the cabin's side for the way over. */
export function rideStep(level: BreachLevel, b: BreachState, ride: Ride, low: boolean): RideStep {
  const c = linesOf(level)[ride.line]!, n = b.cables![ride.line]!, { player } = b, up = player.up
  const go = (to: Vec2, more: Partial<FirstPersonInput> = {}): FirstPersonInput => ({ ...IDLE_INPUT, moveZ: 1, yawDelta: turned(b, to), ...more })
  const walk = (to: Spot): FirstPersonInput => go(distance(player.at, to) < 1.5 ? to : (onwardTo(level, { ...player.at, y: feetOf(level, player) }, to)?.aim ?? to))
  if (up?.on === 'cabin') {
    const aboard: Ride = { ...ride, aboard: true }, at = cabinSpot(c, n.run, up.cabin)
    if (n.phase !== 'waits') return { input: { ...IDLE_INPUT, crouch: low }, ride: aboard }
    if (n.came !== true) return { input: distance(player.at, at) > 0.35 ? go(at, { crouch: low }) : { ...IDLE_INPUT, crouch: low }, ride: aboard }
    return { input: go({ x: at.x + exact.cos(at.facing) * 3, z: at.z - exact.sin(at.facing) * 3 }), ride: { ...aboard, to: n.station } }
  }
  if (ride.aboard === true) {
    // Off it: down the stair, and it is over.
    const s = c.stations[ride.to ?? n.station]!, foot = { ...s.stair.foot, y: groundAt(level, s.stair.foot) }
    // Something waits at the foot of it: he keeps down on the deck until that has gone, a minute at most.
    const waits = b.prowl?.some((m) => m.follows?.line === ride.line && m.follows.waits !== undefined) === true || b.actors.some((a) => a.mode !== 'dead' && a.pack !== null && distance(a.at, foot) < 17)
    if (waits && onDeck(level, b, s) && (b.tick as number) - (n.since as number) < 70 * TICK_HZ) return { input: { ...IDLE_INPUT, crouch: true }, ride }
    return distance(player.at, foot) < 1.2 || !onDeck(level, b, s) && feetOf(level, player) < s.y + 1 ? { input: IDLE_INPUT, ride: null } : { input: walk(foot), ride }
  }
  const s = c.stations[ride.from]!, front = leverFront(s)
  if (!onDeck(level, b, s)) return { input: walk(front), ride }
  if (n.phase === 'still') return distance(player.at, front) > 0.45 && n.pull === undefined ? { input: walk(front), ride } : { input: { ...IDLE_INPUT, use: true, yawDelta: turned(b, s.lever.at) }, ride }
  if (n.phase === 'waits' && n.station === ride.from) {
    const at = cabinSpot(c, n.run, n.cabin), door = { x: at.x + exact.cos(at.facing) * 1.7, z: at.z - exact.sin(at.facing) * 1.7 }
    return { input: go(distance(player.at, door) > 0.5 && distance(player.at, at) > 1.75 ? door : at), ride }
  }
  return n.phase === 'horn' || n.phase === 'comes' ? { input: { ...IDLE_INPUT, crouch: true }, ride } : { input: IDLE_INPUT, ride: null }
}
