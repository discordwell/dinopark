/**
 * R402: how the cabin of the high land's own way goes (data/chair.ts has every number; breach/liftLine.ts hangs its line). It has no motor and no horn: he gets in, lets go of its brake by hand, and it runs by
 * its own weight; on a press it stands and on another it goes on. At the bottom of the long span it has lost its way and hangs, till he winds it out of the dip by hand. Over the shaft it is let down into the
 * middle of the keepers' hall, he steps off by the basin, and it goes up again without him. One tick at a time, as every line of his is stepped (ride.ts `stepCables`).
 */
import type { BreachState, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { CableEvent, CableLift, CableNight, Cableway, ChairNight, ChairPart } from '../../contract/ownPark.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import { PLAYER } from '../data/breach.ts'
import { CHAIR as C, CHAIR_HANDS as HANDS } from '../data/chair.ts'
import { BASIN } from '../data/halls.ts'
import { ROOM } from '../data/room.ts'
import { TICK_HZ, TICK_SECONDS as DT } from '../data/scale.ts'
import { distance, lerp, type Spot, type Vec2 } from '../geom/vec2.ts'
import { outOfCabin, type Pose } from './cabin.ts'
import { cabinNow, onCable } from './cableways.ts'
import { clearBelow, depthUnder, hallPoint } from './roomPlace.ts'

/** A line that is the way to the high land's hall. */
export type LiftLine = Cableway & { readonly lift: CableLift }
export const isLift = (c: Cableway): c is LiftLine => c.lift !== undefined

/** Its cabin at its first station, its door open and its lamp on, for whoever gets in. */
export const startChair = (c: LiftLine, tick: Tick): CableNight => ({ run: c.lift.starts, speed: 0, phase: 'still', since: tick, station: c.lift.station, cabin: 0, to: c.lift.ends, rides: 0, chair: { does: 'stands', since: tick, lit: true, drop: 0 } })

/** The floor of the hall under it, world y. */
const hallFloor = (level: BreachLevel, room: ZoneRoom): number => -ROOM.floorDepthMetres - depthUnder(level, room)
/** How far it is let down in all: from under its cable to where its floor hangs a little over the hall's. */
const dropIn = (level: BreachLevel, c: LiftLine): number => c.lift.shaft.floor - hallFloor(level, level.rooms![0]!) - C.over
/** Where he sets his feet as he steps off: by the basin, on the terminal's side of it, or where there is room. */
export function stepsTo(room: ZoneRoom): Vec2 {
  const off = BASIN.half + PLAYER.radius + 0.25
  return [[0, off], [off, 0], [-off, 0], [0, -off]].map(([x, z]) => hallPoint(room, { x: BASIN.x + x!, z: BASIN.z + z! })).find((p) => clearBelow(room, p)) ?? hallPoint(room, { x: 0, z: BASIN.z + off })
}

/** Where a hand finds one of the things that are worked in it, in the world, as it hangs now. */
export function handAt(pose: Pose, part: Exclude<ChairPart, 'gate'>): Spot {
  const { x, y, z } = HANDS[part], at = outOfCabin(pose, { x, z })
  return { ...at, y: pose.y + y }
}
/** Whether the cabin of the high land's way has gone from its station without him in it: it goes down once in a night. */
export const cabinGone = (b: Pick<BreachState, 'cables' | 'player'>): boolean => b.cables?.some((n, line) => n.chair !== undefined && n.chair.does !== 'stands' && !(b.player.up?.on === 'cabin' && b.player.up.line === line)) ?? false
/** What of it he can work now. */
export function chairParts(n: ChairNight): readonly Exclude<ChairPart, 'gate'>[] {
  switch (n.does) {
    case 'stands': return ['brake', 'lamp']
    case 'goes': case 'held': return ['brake', 'lamp']
    case 'hangs': return ['crank', 'lamp']
    default: return []
  }
}

/** How fast it runs at a place of its way by the slope there. */
function cruiseAt(c: LiftLine, run: number): number {
  const S = C.slope, up = (onCable(c, run + 1).y - onCable(c, run - 1).y) / 2, share = Math.min(1, Math.abs(up) / S.steep)
  return c.lift.pace * (1 + ((up < 0 ? S.down : S.up) - 1) * share)
}

export interface ChairStep { readonly n: CableNight; readonly events: readonly GameEvent[] }
/** One tick of it. `inIt`: he is in it; `works`: what of it his hand is at, held; `pressed`: only now; `low`: he winds on his knees. */
export function stepChair(level: BreachLevel, c: LiftLine, given: CableNight, line: number, tick: Tick, his: { readonly inIt: boolean; readonly works: ChairPart | null; readonly pressed: boolean; readonly low: boolean }): ChairStep {
  const { lift } = c, events: GameEvent[] = [], since = ((tick as number) - (given.chair!.since as number)) / TICK_HZ
  const { winds: _wound, ...was_ } = given.chair!
  let n = given, x: ChairNight = was_
  const say = (what: CableEvent['what']): void => { const p = cabinNow(c, n, n.cabin); events.push({ kind: 'cable', line, at: { x: p.x, z: p.z, y: p.y }, what }) }
  const does = (to: ChairNight['does'], more: Partial<ChairNight> = {}): void => { x = { ...x, ...more, does: to, since: tick } }
  const press = (part: ChairPart): boolean => his.pressed && his.works === part
  if (press('lamp')) { x = { ...x, lit: !x.lit }; say('lamp') }
  if (press('gate')) { const { head } = c.stations[lift.station]!.stair; x = { ...x, gate: { shut: x.gate?.shut !== true, since: tick } }; events.push({ kind: 'cable', line, at: { ...head, y: c.stations[lift.station]!.deck + 1 }, what: 'gate' }) }
  switch (x.does) {
    case 'stands': {
      // 629: he steps in, and it gives and swings.
      if (his.inIt) { if (x.aboard === undefined) say('aboard'); x = { ...x, aboard: (x.aboard ?? 0) + DT } } else if (x.aboard !== undefined) { const { aboard: _out, ...empty } = x; x = empty }
      if (his.works === 'brake') {
        const pull = (x.pull ?? 0) + DT
        if (pull < C.pull) { x = { ...x, pull }; break }
        const { pull: _done, ...off } = x
        x = off
        does('goes')
        say('lets')
        n = { ...n, rides: 1 }
      } else if (x.pull !== undefined) {
        const { pull, ...let_ } = x, left = pull - 2 * DT
        x = left <= 0 ? let_ : { ...x, pull: left }
      }
      break
    }
    case 'goes': {
      if (press('brake')) { does('held'); say('bites'); break }
      const past = (x.wound ?? 0) >= 1, to = past ? lift.ends : lift.dips, left = to - n.run, cruise = cruiseAt(c, n.run)
      const speed = Math.min(n.speed < cruise ? Math.min(cruise, n.speed + C.gathers * DT) : Math.max(cruise, n.speed - C.gathers * DT), Math.max(0.22, Math.sqrt(2 * C.runsOut * Math.max(0, left))))
      const go = Math.min(left, speed * DT), over = c.masts.some((m) => m.ms.some((at) => { const d = (((at - n.run) % c.long) + c.long) % c.long; return d > 0 && d <= go }))
      n = { ...n, run: left <= go ? to : n.run + go, speed: left <= go ? 0 : speed }
      if (over) say('mast')
      if (left > go) break
      if (past) { does('lowers'); say('lowers') } else { does('hangs', { wound: 0 }); say('hangs') }
      break
    }
    case 'held': {
      const speed = Math.max(0, n.speed - C.brakes * DT), to = (x.wound ?? 0) >= 1 ? lift.ends : lift.dips
      n = { ...n, speed, run: Math.min(to, n.run + speed * DT) }
      if (press('brake')) { does('goes'); say('lets') }
      break
    }
    case 'hangs': {
      if (given.chair!.does === 'hangs' && (tick as number) - (x.since as number) === Math.round(C.strap * TICK_HZ)) say('strap')
      // Not before its strap is off.
      const winds = his.works === 'crank' && since >= C.strap, was = x.wound ?? 0, now = winds ? was + (DT / C.winds) * (his.low ? C.quietly : 1) : was
      if (Math.floor(now * TEETH) > Math.floor(was * TEETH)) say('tooth')
      x = { ...x, wound: Math.min(1, now), ...(winds ? { winds: true as const } : {}) }
      if (now >= 1 || since >= C.waits) { does('goes', { wound: 1 }); say('lets') }
      break
    }
    case 'lowers': {
      const whole = dropIn(level, c), drop = Math.min(whole, x.drop + Math.min(C.lowers, 0.3 + since * 0.8, 0.25 + (whole - x.drop) * 1.4) * DT)
      x = { ...x, drop }
      if (drop >= whole - 1e-6) { does('there'); say('lands') }
      break
    }
    case 'there': {
      if (since >= C.opens + C.steps + 0.6 && !his.inIt) { does('rises', { lit: false }); say('lets') }
      break
    }
    case 'rises': {
      const drop = Math.max(0, x.drop - Math.min(C.rises, since * 1.2) * DT)
      x = { ...x, drop }
      if (drop === 0) does('gone')
      break
    }
    case 'gone': break
  }
  return { n: { ...n, chair: x }, events }
}
/** Teeth of the crank's wheel to the whole of its winding. */
const TEETH = 22

/** Him in it as it goes down the shaft, over the ground and then under it; and set down beside the basin. */
export function letDown(level: BreachLevel, c: LiftLine, n: CableNight, b: BreachState): BreachState {
  const x = n.chair!, room = level.rooms![0]!, { player } = b, up = player.up
  if (up?.on !== 'cabin' || (x.does !== 'lowers' && x.does !== 'there')) return b
  const below = player.underground ?? (up.at.y + PLAYER.eyeHeight < c.lift.shaft.y - RIM ? room.ways[0]!.id : null)
  if (x.does === 'lowers' || b.rooms === undefined) return below === player.underground ? b : { ...b, player: { ...player, underground: below, inside: null } }
  const t = (((b.tick as number) - (x.since as number)) / TICK_HZ - C.opens) / C.steps
  if (t <= 0) return b
  const to = stepsTo(room), at = lerp({ x: up.at.x, z: up.at.z }, to, Math.min(1, t))
  if (t < 1) return { ...b, player: { ...player, at } }
  const { up: _u, feet: _f, fell: _l, ...on } = player as PlayerState
  return { ...b, player: { ...on, at: to, underground: room.ways[0]!.id }, rooms: { ...b.rooms, lift: true } }
}
/** How high the floor is he stands on, let down into the hall and stepping off there, world y. */
export function liftFloor(level: BreachLevel, player: Pick<PlayerState, 'at' | 'up'>): number {
  const { up } = player
  if (up?.on !== 'cabin') return 0
  const room = level.rooms![0]!, to = stepsTo(room), gone = distance(player.at, up.at), way = Math.max(1e-6, distance(to, up.at))
  // Within the cabin he may stand off its middle; over its side he is on his way to the floor.
  const share = Math.max(0, Math.min(1, (gone / way - 0.45) / 0.55)), low = hallFloor(level, room)
  return up.at.y > low + C.over + 0.02 ? up.at.y : up.at.y + (low - up.at.y) * share
}
/** So far under the ground his eye is when the ground is over it and the hall is what there is. */
const RIM = 0.35
