/**
 * A large one of the road's that stands in a jeep's way. Until 2027-01-01 the jeep knew of none but the one that steps out before the night's first (jeep.ts `crossing`) and went through every other: a player drove right through a living
 * triceratops. It is met as that one is: the jeep slows for it by itself and stops short; it looks into the lamps for a while, not for long once the horn has sounded, and goes off the road. So none holds anybody for good; and who steers
 * round one that leaves room for it need not wait. Pure.
 */
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { ActorId } from '../../contract/ids.ts'
import type { JeepNight, RoadLevel } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { packOf } from '../breach/animals/spawn.ts'
import { bodyOf, wrapAngle } from '../breach/player.ts'
import { JEEP as J } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, scale, sub, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { topAt } from '../ground/world.ts'
import { offLine, pointAlong, yawAlong } from './roadLine.ts'

const X = J.across, W = J.inTheWay
const right = (d: Vec2): Vec2 => ({ x: -d.z, z: d.x })
const nose = (a: Pick<Actor, 'facing'>): Vec2 => ({ x: -exact.sin(a.facing), z: -exact.cos(a.facing) })
/** Those that are in anybody's way: alive, of no pair, with a body of their own, and not at him now. The one that steps out by itself has its own place and time, and so has the one at whose meal a road ends (carScenes.ts). */
const large = (b: Pick<BreachState, 'actors'>, n: Pick<JeepNight, 'met' | 'feeds'>): readonly Actor[] =>
  b.actors.filter((a) => packOf(a) === null && a.mode !== 'dead' && a.mode !== 'charge' && bodyOf(a.kind) !== null && !(n.met !== undefined && n.met.gone !== true && n.met.actor === a.id) && !(n.feeds !== undefined && n.feeds.free !== true && n.feeds.actor === a.id))

/** The next of them in its way as it goes along an arm (`back`: toward the gate), and how far along that it has to stop. Null: the way is free, or there is room beside it. */
export function inTheWay(b: Pick<BreachState, 'actors'>, road: RoadLevel, n: Pick<JeepNight, 'met' | 'feeds'>, { arm, along, off, back }: NonNullable<JeepNight['road']>): { readonly actor: Actor; readonly stop: number } | null {
  const line = road.lines[arm]!, way = back === true ? -1 : 1
  return large(b, n).flatMap((actor) => {
    const o = offLine(line, actor.at), ahead = (o.along - along) * way
    if (o.d > W.beside || ahead < 0 || ahead > W.ahead) return []
    const body = bodyOf(actor.kind)!, t = pointAlong(line, o.along).along, f = nose(actor), long = body.half * Math.abs(f.x * t.x + f.z * t.z) + body.wide, aside = body.half * Math.abs(f.x * t.z - f.z * t.x) + body.wide
    return Math.abs(o.d * o.hand - off) >= aside + J.half.wide + W.room ? [] : [{ actor, stop: o.along - way * (long + J.half.long + W.short), ahead }]
  }).sort((p, q) => p.ahead - q.ahead)[0] ?? null
}

/** How deep a jeep that stands so is in one of them; 0 or less: clear of it. */
function depth(a: Actor, at: Vec2, yaw: number): number {
  const { wide, half } = bodyOf(a.kind)!, f = nose(a), [s, c] = [exact.sin(yaw), exact.cos(yaw)]
  return Math.max(...[-1, -0.5, 0, 0.5, 1].map((k) => { const d = sub(add(a.at, scale(f, half * k)), at); return Math.min(J.half.long + wide - Math.abs(-s * d.x - c * d.z), J.half.wide + wide - Math.abs(c * d.x - s * d.z)) }))
}
/** Whether it would be driven into one of them from where it is: so it is not, whichever way it rolls. */
export const drivesInto = (b: Pick<BreachState, 'actors'>, n: Pick<JeepNight, 'met' | 'feeds' | 'at' | 'yaw'>, at: Vec2, yaw: number): boolean => large(b, n).some((a) => { const d = depth(a, at, yaw); return d > 0 && d > depth(a, n.at, n.yaw) + 1e-6 })

/** The one it stands before, as the jeep comes to a stop there. */
export function standsBefore(b: Pick<BreachState, 'tick'>, road: RoadLevel, arm: number, actor: Actor): NonNullable<JeepNight['before']> {
  const o = offLine(road.lines[arm]!, actor.at)
  return { actor: actor.id, at: b.tick, from: actor.at, faced: actor.facing, hand: o.d < 0.3 ? (((b.tick as number) & 1) === 0 ? 1 : -1) : o.hand }
}

/**
 * One that has let a jeep by goes on for a while, away from the road: as it stands turned, if that leads it no nearer to any arm than it is, and else straight off the nearest or as near to that as leads over none. (Its own business may
 * have turned it back across, and by a fork what leads off one arm leads over the next.) Newcomer B, 2027-01-02: the one that had crossed before his first jeep was back on the road twelve seconds later.
 */
export function goesOnFrom(b: BreachState, road: RoadLevel, id: ActorId): BreachState {
  const offRoad = (p: Vec2): number => Math.min(...road.lines.map((l) => offLine(l, p).d))
  const off = (a: Actor): number => {
    const { line, o } = road.lines.map((l) => ({ line: l, o: offLine(l, a.at) })).sort((p, q) => p.o.d - q.o.d)[0]!, straight = yawAlong(scale(right(pointAlong(line, o.along).along), o.hand))
    const ways = [a.facing, ...[0, 30, -30, 60, -60, 90, -90].map((d) => straight + (d * Math.PI) / 180)].map((yaw) => ({ yaw, least: Math.min(...Array.from({ length: W.leads / 4 }, (_, i) => offRoad(add(a.at, scale(nose({ facing: yaw }), 4 * (i + 1)))))) }))
    return (ways.find((w) => w.least >= o.d) ?? ways.reduce((p, q) => (q.least > p.least ? q : p))).yaw
  }
  return { ...b, actors: b.actors.map((a) => (a.id === id && a.mode !== 'dead' && a.mode !== 'charge' && a.mode !== 'stunned' ? { ...a, mode: 'flee' as const, timer: W.goesOn, facing: off(a) } : a)) }
}

/** It looks into the lamps, its head to them, and then goes off the road to the side it is nearer to. */
export function goesOffTheRoad(level: BreachLevel, b: BreachState): BreachState {
  const id = b.player.jeep?.id, n = id === undefined ? undefined : b.jeeps?.[id], { before } = n ?? {}, { road } = level
  if (b.jeeps?.some((x, i) => x.before !== undefined && i !== id) === true) return goesOffTheRoad(level, { ...b, jeeps: b.jeeps.map((x, i) => { if (i === id || x.before === undefined) return x; const { before: _b, ...rest } = x; return rest }) })
  if (n === undefined || before === undefined || road === undefined || n.road === undefined) return b
  const it = b.actors.find((a) => a.id === before.actor), t = (b.tick - before.at) / TICK_HZ - (before.horn === true ? J.horn.looks : X.looks), gone = it === undefined || it.mode === 'dead' || it.mode === 'charge' || t > X.goes || n.runs !== true
  if (gone) {
    // Out of the lamps it goes on away from him, and does not turn on a jeep it has just let by.
    const on = it !== undefined && t > X.goes ? goesOnFrom(b, road, it.id) : b
    return { ...on, jeeps: b.jeeps!.map((x) => { if (x !== n) return x; const { before: _b, ...rest } = x; return rest }) }
  }
  if (it.mode === 'stunned') return b
  const line = road.lines[n.road.arm]!, v = scale(right(pointAlong(line, offLine(line, before.from).along).along), before.hand), at = t <= 0 ? before.from : add(before.from, scale(v, (X.off * t) / X.goes))
  /** From one way of standing round to another in so many seconds, no faster than it turns. */
  const round = (from: number, to: number, seconds: number): number => { const most = W.turns * seconds; return wrapAngle(from + Math.max(-most, Math.min(most, wrapAngle(to - from)))) }
  const looks = round(before.faced, yawAlong(sub(n.at, before.from)), (b.tick - before.at) / TICK_HZ), turns = t <= 0 ? looks : round(looks, yawAlong(v), t)
  // Where the jeep came to stand close by it, it does not swing its head or its tail into that.
  const deep = (yaw: number): number => depth({ ...it, at, facing: yaw }, n.at, n.yaw), facing = deep(turns) > Math.max(0, deep(it.facing)) ? it.facing : turns
  return { ...b, actors: b.actors.map((a) => (a !== it ? a : { ...a, at, feet: topAt(level, at), facing, mode: t <= 0 ? 'rest' as const : 'wander' as const, timer: 0 })) }
}
