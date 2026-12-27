/**
 * Unit `breach-core`. The front seat of his own coaster by night (R438): over the low gate into the front car while its train stands at the platform, the bar shut over his knees, once round his own track, and home. The brake's lever is out
 * of reach from there, and has a bell before it lets go (train.ts `rings`): the train goes when he has thrown that and got in, and not before the bar is shut. He is carried as in a cabin (ride.ts): what the train goes is no step of
 * his. Nothing hurts him while he is held in it: it is his.
 */
import type { BreachState, FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { CoasterEvent, CoasterWay, InSeat } from '../../contract/ownPark.ts'
import { PLAYER } from '../data/breach.ts'
import { COASTER_STANDS as K } from '../data/ownNight.ts'
import { SEAT_NIGHT as S } from '../data/seat.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import type { Spot, Vec2 } from '../geom/vec2.ts'
import { onPlan, onRails } from './coasters.ts'
import { wrapAngle } from './player.ts'
import { coastersOf, trainFronts } from './train.ts'
import type { Usable } from './usable.ts'

/** A car on the rails: the top of them under its middle, the way they run on the plan, how steeply they climb and how far they lean, radians. */
export interface CarPose { readonly at: Spot; readonly way: Vec2; readonly climbs: number; readonly lean: number }
export function carPose(c: CoasterWay, m: number): CarPose {
  const p = onRails(c, m)
  return { at: { x: p.x, z: p.z, y: p.y }, way: p.way, climbs: exact.atan(p.climbs), lean: p.lean }
}
/** A place of a car's own frame in the world: to its right, up from the rails, and ahead. */
export function inCar({ at, way, climbs, lean }: CarPose, right: number, up: number, ahead: number): Spot {
  const [s, k] = [exact.sin(climbs), exact.cos(climbs)], [sl, kl] = [exact.sin(lean), exact.cos(lean)]
  // Its up and its right, leant over into the curve.
  const u = right * -sl + up * kl, r = right * kl + up * sl
  return { x: at.x - way.z * r - way.x * s * u + way.x * k * ahead, y: at.y + k * u + s * ahead, z: at.z + way.x * r - way.z * s * u + way.z * k * ahead }
}
/** The way a car goes, as an entity's facing, and as a yaw. */
export const facingOfCar = (p: CarPose): number => exact.atan2(p.way.x, p.way.z)
const yawOfCar = (p: CarPose): number => exact.atan2(-p.way.x, -p.way.z)

/** Where his feet are for the eye to be where he sits. */
const satAt = (p: CarPose): Spot => { const eye = inCar(p, 0, S.eye.up, -S.eye.back); return { ...eye, y: eye.y - PLAYER.eyeHeight } }
/** Where he comes to stand on the platform beside the front car. */
export const besideCar = (c: CoasterWay): Spot => { const s = c.station; return { ...onPlan(s, K.front, S.lands), y: s.deck } }
/** The side of the front car his hand goes to from the platform. */
export const gunwaleOf = (c: CoasterWay): Spot => { const s = c.station; return { ...onPlan(s, K.front, K.platform.from - 0.35), y: s.rail + 0.95 } }

export const seatOf = (b: Pick<BreachState, 'player'>): InSeat | null => (b.player.up?.on === 'seat' ? b.player.up : null)
/** The front car he sits in now. */
export const hisCar = (level: BreachLevel, b: Pick<BreachState, 'coasters' | 'tick'>, up: Pick<InSeat, 'coaster'>): CarPose => { const c = coastersOf(level)[up.coaster]!, n = b.coasters![up.coaster]!; return carPose(c, trainFronts(c, n, b.tick)[n.first]!) }
/** Whether he is held in it: nothing gets at him, and he does not get at it. */
export const ridesIt = (b: Pick<BreachState, 'player' | 'coasters'>): boolean => { const up = seatOf(b); return up?.does === 'barred' && b.coasters![up.coaster]!.his === true }

const since = (b: Pick<BreachState, 'tick'>, from: number): number => ((b.tick as number) - from) / TICK_HZ
/** How far the bar over the front seat is down, 0 up to 1 shut. */
export function barDown(b: Pick<BreachState, 'player' | 'coasters' | 'tick'>, coaster: number): number {
  const up = seatOf(b), n = b.coasters![coaster]!, share = (t: number): number => Math.max(0, Math.min(1, t))
  if (up?.coaster === coaster) return up.does === 'barred' ? share(since(b, up.since as number) / S.bar) : up.does === 'in' ? 0 : 1 - share(since(b, up.since as number) / S.bar)
  // Empty it goes with its bar down, and stands with it up: that seat is free.
  return n.phase === 'rings' ? share((since(b, n.since as number) - S.rings + 1.2) / S.bar) : n.phase === 'runs' ? 1 : n.phase === 'fills' ? 1 - share((since(b, n.since as number) - S.opens) / S.bar) : 0
}
/** A place on that bar, `side` metres to the right of its middle, so far `down`. */
export function barAt(car: CarPose, down: number, side: number): Spot {
  const { y, z, up } = S.barAt
  return inCar(car, side, up.y + (y - up.y) * down, up.z + (z - up.z) * down)
}
/** Whether the brake may let go for him who has a hand in it: null, he has nothing to do with this train. */
export function readyToGo(b: Pick<BreachState, 'player' | 'tick'>, coaster: number): boolean | null {
  const up = seatOf(b)
  return up === null || up.coaster !== coaster ? null : up.does === 'barred' && since(b, up.since as number) >= S.bar + S.leaves
}

const smooth = (t: number): number => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x) }
/** Whether he may stand up of his own will: the train at the platform, and nothing about to let it go. */
export const mayStand = (b: Pick<BreachState, 'player' | 'coasters' | 'tick'>): boolean => {
  const up = seatOf(b)
  return up !== null && (up.does === 'open' || (up.does === 'barred' && b.coasters![up.coaster]!.phase === 'stands' && since(b, up.since as number) > S.bar + 0.25))
}

/** Whether nobody finds him: home again, in the dark of his seat, as long as he sits still in it. */
export const hidesInSeat = (b: Pick<BreachState, 'player' | 'coasters'>): boolean => {
  const up = seatOf(b), n = up === null ? undefined : b.coasters![up.coaster]!
  return up !== null && n!.his === true && n!.phase === 'fills' && up.does !== 'out' && (up.stir ?? 0) < S.stir.found
}
/** Where the animals have him while the train stands in the station and he sits in it: at the edge of the platform, his side within reach of whoever stands there; the ground under his feet is six metres below him. */
export function asTheyHaveHim(level: BreachLevel, b: Pick<BreachState, 'coasters'>, player: PlayerState): PlayerState {
  const { up } = player
  if (up?.on !== 'seat' || b.coasters![up.coaster]!.phase === 'runs') return player
  const { up: _u, ...rest } = player, s = coastersOf(level)[up.coaster]!.station, at = onPlan(s, K.front, K.platform.from + 0.45)
  return { ...rest, at, feet: s.deck }
}
/** What of his keys the seat asks for. */
export type SeatInput = Pick<FirstPersonInput, 'use' | 'moveX' | 'moveZ' | 'yawDelta' | 'pitchDelta'> & Partial<Pick<FirstPersonInput, 'aim' | 'fire' | 'map'>>
/** How far he has stirred there by now; found, he stays found. */
function stirred(b: BreachState, up: InSeat, input: SeatInput): InSeat {
  if (!hidesInSeat(b)) return up
  const R = S.stir, was = up.stir ?? 0, starts = (input.aim === true && (b.hands?.raised ?? 0) === 0 ? R.starts : 0) + ((input.map === true) !== ((b.map?.raisedSeconds ?? 0) > 0) ? R.starts : 0)
  const now = input.fire === true ? R.found : Math.max(0, was + Math.abs(input.yawDelta) + Math.abs(input.pitchDelta) + starts + ((b.hands?.lamp?.on === true ? R.lamp : 0) - R.free) / TICK_HZ)
  const { stir: _s, ...rest } = up
  return now === 0 ? rest : { ...rest, stir: now }
}

/** One tick of getting in and out, before the trains go. E or a step is what gets him up. */
export function stepSeat(level: BreachLevel, b: BreachState, works: Usable | null, input: SeatInput, events: GameEvent[]): BreachState {
  if (b.coasters === undefined) return b
  const { player } = b, given = seatOf(b), up = given === null ? null : stirred(b, given, input), pressed = input.use && !b.useHeld, wants = pressed || input.moveX !== 0 || input.moveZ !== 0
  if (up !== null && up !== given) b = { ...b, player: { ...player, up } }
  const say = (coaster: number, what: CoasterEvent['what']): void => { const p = hisCar(level, b, { coaster }).at; events.push({ kind: 'coaster', coaster, at: { ...p, y: p.y + 0.8 }, what }) }
  const goes = (does: InSeat['does'], seat: InSeat): BreachState => ({ ...b, player: { ...player, up: { ...seat, does, since: b.tick } } })
  if (up === null) {
    if (!pressed || works?.kind !== 'seat') return b
    const { fell: _f, ...rest } = player, from = { ...player.at, y: player.feet ?? coastersOf(level)[works.coaster]!.station.deck }
    return { ...b, player: { ...rest, inside: null, stance: 'walk', up: { on: 'seat', coaster: works.coaster, does: 'in', since: b.tick, from, facing: facingOfCar(hisCar(level, b, works)) } } }
  }
  const t = since(b, up.since as number), n = b.coasters![up.coaster]!
  switch (up.does) {
    case 'in':
      if (t < S.in) return b
      say(up.coaster, 'sits')
      return goes('barred', up)
    case 'barred':
      if (Math.round(t * TICK_HZ) === Math.round(S.bar * TICK_HZ)) say(up.coaster, 'bar')
      if (n.his === true && n.phase === 'fills' && since(b, n.since as number) >= S.opens) { say(up.coaster, 'opens'); return goes('open', up) }
      if (!wants || !mayStand(b)) return b
      say(up.coaster, 'opens')
      return goes('out', up)
    case 'open':
      return wants && t > S.bar ? goes('out', up) : b
    case 'out': {
      if (t < S.out) return b
      const { up: _u, ...rest } = player, at = besideCar(coastersOf(level)[up.coaster]!)
      return { ...b, player: { ...rest, at: { x: at.x, z: at.z }, feet: at.y } }
    }
  }
}

/** He goes with the car, after the trains have gone: his place, and his look turned with it as it turns. */
export function carried(level: BreachLevel, b: BreachState): BreachState {
  const up = seatOf(b)
  if (up === null) return b
  const car = hisCar(level, b, up), sat = satAt(car), facing = facingOfCar(car), t = since(b, up.since as number), { player } = b
  const yaw = wrapAngle(player.yaw + wrapAngle(facing - up.facing)), put = (p: Spot, look: Partial<Pick<PlayerState, 'yaw' | 'pitch'>> = {}): BreachState => ({ ...b, player: { ...player, yaw, ...look, at: { x: p.x, z: p.z }, feet: p.y, up: { ...up, facing } } })
  if (up.does !== 'in' && up.does !== 'out') return put(sat)
  const k = smooth(t / (up.does === 'in' ? S.in : S.out)), land = besideCar(coastersOf(level)[up.coaster]!), [a, z] = up.does === 'in' ? [up.from, sat] : [sat, land]
  // Over the gate: up first, and down on the other side of it.
  const p = { x: a.x + (z.x - a.x) * k, z: a.z + (z.z - a.z) * k, y: a.y + (z.y - a.y) * k + S.over * exact.sin(Math.PI * k) }
  if (up.does === 'out') return put(p)
  // Sitting down he comes to look the way the car does.
  const by = Math.min(1, 1 / Math.max(1, (S.in - t) * TICK_HZ * 0.45))
  return put(p, { yaw: wrapAngle(yaw + wrapAngle(yawOfCar(car) - yaw) * by), pitch: player.pitch + (-0.04 - player.pitch) * by })
}
