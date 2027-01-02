/**
 * How a jeep goes where he steers (R396). Three of three who drove went by their first turning and could not get back to it: "back and forth twice like a driving test", 51 seconds of it the second time with
 * a raptor at the door (playtest far-8, 1588 to 1652), "20 s of reversing like my dad on holiday" (day-4, 4086 to 4107). It was a rail with a car's wheel on it: past the fork no key led to the other arm.
 *
 * Without his hand it still keeps to the road by itself, whichever way along it its nose points; a push of the wheel puts it to that side. Coming to a fork the key says which way (`to`, and the arrow with
 * it), as early as its pace asks for, and may be held. His hand held over on the open road, it slows, comes round within the road and its banks in one go, and goes back the way it came. Past a fork, a
 * little late, the same hand takes it over to that arm all the same. Backing, the wheel does what a car's does: over to the right the nose swings left; so all three pressed it (S and D, then W and A, for a
 * turning on their left). One tick at a time, pure; what stands before it, its end and its window are jeep.ts and jeepWindow.ts.
 */
import type { FirstPersonInput } from '../../contract/breach.ts'
import type { JeepNight, JeepWay, RoadLevel } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { wrapAngle } from '../breach/player.ts'
import { JEEP as J } from '../data/journey.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { collidersIn } from '../geom/colliders.ts'
import * as exact from '../geom/exactMath.ts'
import { signedDistance } from '../geom/shapes.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { inTheWay, topAt, worldOf } from '../ground/world.ts'
import { asideRoom } from './jeepRoom.ts'
import { metresOf, offLine, pointAlong, yawAlong } from './roadLine.ts'

type OnRoad = NonNullable<JeepNight['road']>
const T = J.turns
const ahead = (yaw: number): Vec2 => ({ x: -exact.sin(yaw), z: -exact.cos(yaw) })
const right = (d: Vec2): Vec2 => ({ x: -d.z, z: d.x })
/** To the right of a road's line at a place along it, a metre long: over some metres of the line, for that is made of straight pieces, and one who drives aside of it was thrown a third of a metre over at every joint (2026-12-28). */
const asideOf = (line: readonly Vec2[], along: number): Vec2 => { const [a, b] = [pointAlong(line, along - 2).at, pointAlong(line, along + 2).at], d = distance(a, b); return d > 0 ? right(scale(sub(b, a), 1 / d)) : right(pointAlong(line, along).along) }
const signOf = (back: true | undefined): 1 | -1 => (back === true ? -1 : 1)
const same = (a: JeepWay, b: JeepWay): boolean => a.arm === b.arm && a.back === b.back
const way = (arm: number, back?: true): JeepWay => (back === true ? { arm, back } : { arm })
/** Metres of the way from the gate to where it parts; no fork, no end to it. */
export const forkOf = (road: RoadLevel): number => (road.fork === null ? Infinity : offLine(road.lines[0]!, road.fork).along)
/** Where its nose points, going that way at a place of its line. */
const yawOn = (road: RoadLevel, w: JeepWay, along: number): number => wrapAngle(yawAlong(pointAlong(road.lines[w.arm]!, along).along) + (w.back === true ? Math.PI : 0))
const yawTo = (a: Vec2, b: Vec2): number => yawAlong(sub(b, a))

/** The ways on from the fork for one that comes to it going `back` or not on an arm, from left to right. */
export function waysAt(road: RoadLevel, arm: number, back: true | undefined): readonly JeepWay[] {
  if (road.fork === null) return [way(arm, back)]
  const fork = forkOf(road), come = yawOn(road, way(arm, back), back === true ? fork + 8 : fork - 8), turns = (w: JeepWay): number => wrapAngle(yawTo(road.fork!, pointAlong(road.lines[w.arm]!, w.back === true ? fork - 14 : fork + 26).at) - come)
  const all = back === true ? [...road.lines.flatMap((_, k) => (k === arm ? [] : [way(k)])), way(arm, true)] : road.lines.map((_, k) => way(k))
  // A yaw grows to the left.
  return all.sort((a, b) => turns(b) - turns(a) || a.arm - b.arm)
}

/** Metres to the fork it comes to, and how far before it he is asked which way: as far as it goes in some seconds. */
const toFork = (road: RoadLevel, r: OnRoad): number => (road.fork === null ? Infinity : signOf(r.back) * (forkOf(road) - r.along))
const asks = (r: Pick<OnRoad, 'pace'>): number => Math.max(J.fork.metres + 6, Math.abs(r.pace) * T.arrowSeconds)

/** Which way it will take where no key has said so: by the side it keeps to; back up an arm, the straightest. */
function byItself(road: RoadLevel, r: OnRoad, ways: readonly JeepWay[]): number {
  const last = ways.length - 1, off = signOf(r.back) * r.off, most = last > 2 ? J.fork.far : J.fork.lean
  if (r.back === true) {
    const fork = forkOf(road), come = yawOn(road, way(r.arm, true), fork + 8), turn = (w: JeepWay): number => Math.abs(wrapAngle(yawTo(road.fork!, pointAlong(road.lines[w.arm]!, w.back === true ? fork - 14 : fork + 26).at) - come))
    return ways.reduce((best, w, k) => (turn(w) < turn(ways[best]!) - 1e-9 ? k : best), 0)
  }
  return off <= -most ? 0 : off >= most ? last : off <= -J.fork.lean ? Math.min(1, last) : off >= J.fork.lean ? Math.max(last - 1, 0) : Math.floor(last / 2)
}

/** R369, R396: which lamp of its dashboard blinks: the way it will go at the fork ahead, or comes round to now. -1 left, 1 right, 0 straight on; null: no fork near, or well past it. */
export function signals(road: RoadLevel, n: JeepNight): -1 | 0 | 1 | null {
  const r = n.road
  if (r === undefined || !n.runs) return null
  // Not where its nose only comes round to the way it is on already, as where the arms part.
  if (r.goes !== undefined && (r.goes.by !== undefined || !same(r.goes, way(r.arm, r.back)))) return r.goes.hand
  const to = toFork(road, r)
  if (road.fork === null || to > asks(r) || to < -10) return null
  const ways = waysAt(road, r.arm, r.back), k = to < 0 ? ways.findIndex((w) => w.arm === r.arm) : r.to === undefined ? byItself(road, r, ways) : ways.findIndex((w) => same(w, r.to!))
  return k <= 0 ? -1 : k === ways.length - 1 ? 1 : 0
}

/** The points of its own body a thing beside the road is kept off by, metres ahead of its middle, and how far from each. */
const BODY = [-1.25, 0, 1.25] as const, FLANK = J.half.wide - 0.05

/** Where it stands who would go to `to` with its nose at `yaw`: on the road or its banks, on level ground by a fork, and in nothing that stands there. */
function keptTo(level: BreachLevel, road: RoadLevel, from: Vec2, to: Vec2, yaw: number): { readonly at: Vec2; readonly push: Vec2 } {
  let at = to, against = { x: 0, z: 0 }
  const nearFork = road.fork !== null && distance(at, road.fork) < T.late && topAt(level, at) - topAt(level, road.fork) < T.bank
  if (!nearFork) {
    // Its nose across the road its middle keeps nearer to the road's own.
    const all = road.lines.map((l) => { const o = offLine(l, at), turned = Math.abs(exact.sin(wrapAngle(yaw - yawAlong(pointAlong(l, o.along).along)))); return { l, o, most: J.aside.most + (T.edge - J.half.long - J.aside.most) * turned } })
    const by = all.reduce((a, c) => (c.o.d - c.most < a.o.d - a.most ? c : a))
    if (by.o.d > by.most) { const q = pointAlong(by.l, by.o.along); at = add(q.at, scale(right(q.along), by.o.hand * Math.max(by.most, Math.min(by.o.d, offLine(by.l, from).d - T.slides * TICK_SECONDS)))) }
  }
  const { set } = worldOf(level), nose = ahead(yaw)
  for (let k = 0; k < 3; k++) {
    let push = { x: 0, z: 0 }, deep = 0
    for (const s of BODY) {
      const p = add(at, scale(nose, s)), y = topAt(level, at)
      for (const c of collidersIn(set, { min: { x: p.x - FLANK, z: p.z - FLANK }, max: { x: p.x + FLANK, z: p.z + FLANK } }, (q) => inTheWay(q, y, J.aside.tall))) {
        const d = signedDistance(c.shape, p), over = FLANK - d.distance
        if (over > deep) { deep = over; push = scale(d.normal, over) }
      }
    }
    if (deep < 1e-3) break
    at = add(at, push)
    against = add(against, push)
  }
  return { at, push: against }
}
/** The same, and round what stands right before its nose, by the side it is nearer to: a post is no wall. */
function goneTo(level: BreachLevel, road: RoadLevel, from: Vec2, yaw: number, step: number): Vec2 {
  const nose = scale(ahead(yaw), Math.sign(step)), first = keptTo(level, road, from, add(from, scale(ahead(yaw), step)), yaw), d = exact.hypot2(first.push.x, first.push.z)
  if (d < 1e-3 || distance(first.at, from) > Math.abs(step) * 0.5) return first.at
  const by = right(scale(first.push, 1 / d)), side = nose.x * by.x + nose.z * by.z >= 0 ? by : scale(by, -1)
  return keptTo(level, road, from, add(from, scale(side, Math.abs(step) * 0.8)), yaw).at
}

/** Whether a bridge's rails or what lies on both sides leave it no room to come round. */
const tight = (level: BreachLevel, road: RoadLevel, r: OnRoad): boolean => { const [l, m] = asideRoom(level, road, r.arm, r.along, r.back); return m - l < T.room }

/** Where it aims at that goes so: on its line, some metres on from where it is, and past the fork on another arm. */
function aimOf(road: RoadLevel, w: JeepWay, at: Vec2): Vec2 {
  const line = road.lines[w.arm]!, o = offLine(line, at), fork = forkOf(road), near = road.fork !== null && distance(at, road.fork) < T.late + 4
  // Over the open ground by the fork to that arm, and not through what stands beyond it.
  if (near && o.d > T.lands + 1 && o.along > fork - 4) return pointAlong(line, w.back === true ? fork - 4 : fork + Math.max(4, Math.min(T.late - 3, o.along - fork + 2))).at
  return pointAlong(line, w.back === true ? Math.max(0, (near ? Math.min(o.along, fork) : o.along) - T.aims) : Math.min(metresOf(line), (near ? Math.max(o.along, fork) : o.along) + T.aims)).at
}

/** The ways it can go from where it stands: along its road and back, and by a fork every arm of it. */
function waysHere(road: RoadLevel, r: OnRoad, at: Vec2): readonly JeepWay[] {
  if (road.fork === null) return [way(r.arm), way(r.arm, true)]
  if (distance(at, road.fork) > T.late) { const off = road.lines.map((l) => offLine(l, at).d), least = Math.min(...off); return road.lines.flatMap((_, k) => (off[k]! > least + 1 ? [] : [way(k), way(k, true)])) }
  return [...road.lines.map((_, k) => way(k)), way(r.arm, true)]
}
/** How far its nose has to come round to a hand (1: the right) to point there, 0 to a whole turn. */
const round = (yaw: number, to: number, hand: 1 | -1): number => { const a = wrapAngle(to - yaw) * -hand; return a < 0 ? a + 2 * Math.PI : a }

/** How far its nose lies across its road, radians. */
const across = (road: RoadLevel, n: JeepNight): number => { const r = n.road!; return Math.abs(wrapAngle(n.yaw - yawOn(road, way(r.arm, r.back), offLine(road.lines[r.arm]!, n.at).along))) }

/** The first way it comes to that turns to that hand; not the one it all but goes already. */
function wayBy(road: RoadLevel, r: OnRoad, at: Vec2, yaw: number, hand: 1 | -1): JeepWay {
  const all = waysHere(road, r, at).map((w) => ({ w, a: round(yaw, yawTo(at, aimOf(road, w, at)), hand) })), own = way(r.arm, r.back)
  return all.filter((x) => x.a > (x.w.arm === own.arm ? T.next : T.settles)).sort((a, b) => a.a - b.a || a.w.arm - b.w.arm)[0]?.w ?? way(r.arm, r.back === true ? undefined : true)
}
/** The way its nose points to most. */
function wayAhead(road: RoadLevel, r: OnRoad, at: Vec2, yaw: number): JeepWay {
  return waysHere(road, r, at).map((w) => ({ w, a: Math.abs(wrapAngle(yawTo(at, aimOf(road, w, at)) - yaw)) + (w.arm === r.arm ? 0 : 0.1) + 0.04 * offLine(road.lines[w.arm]!, at).d })).sort((a, b) => a.a - b.a || a.w.arm - b.w.arm)[0]!.w
}

/** No more than so far round in a tick, radians: on to the third arm of a fork its nose sprang 0.22 (2027-01-01). */
const NOSE = 0.1
export interface Rolled { readonly at: Vec2; readonly yaw: number; readonly turn: number; readonly road: OnRoad }

/**
 * One tick of its wheels: `pace` is what the feet have made of it (jeep.ts), `lean` how far the wheel is over, `drawn` the hand the night's first draws to by itself. `held` in the road is what his hand
 * does over the ticks.
 */
export function rolls(level: BreachLevel, road: RoadLevel, n: JeepNight, input: Pick<FirstPersonInput, 'moveX' | 'moveZ'>, pace: number, lean: number, drawn: number, stopsAt: number): Rolled {
  const r = n.road!
  const curve = pace === 0 ? 0 : Math.min(1 / T.radius, T.grip / (pace * pace)) * pace * TICK_SECONDS
  // ---- coming round, or over to another arm
  if (r.goes !== undefined && pace >= 0) {
    const g = r.goes, to = yawTo(n.at, aimOf(road, g, n.at)), left = round(n.yaw, to, g.hand), over = left > 2 * Math.PI - 1.2, off = over ? left - 2 * Math.PI : left
    const yaw = wrapAngle(n.yaw - g.hand * Math.max(-curve, Math.min(curve, off))), at = goneTo(level, road, n.at, yaw, pace * TICK_SECONDS)
    const o = offLine(road.lines[g.arm]!, at), on = o.d <= T.lands && Math.abs(wrapAngle(yaw - yawOn(road, g, o.along))) < T.settles
    // Caught between two things it gives that up after a moment, and goes back to the road by itself.
    const stands = pace > 1 && distance(at, n.at) < pace * TICK_SECONDS * 0.3 && Math.abs(wrapAngle(yaw - n.yaw)) < 0.01, caught = stands ? (r.caught ?? 0) + TICK_SECONDS : 0, { caught: _c, ...free } = r
    if (caught > T.caught) { const w = wayAhead(road, r, at, yaw), { goes: _g, back: _b, to: _t, ...rest } = free; return { at, yaw, turn: wrapAngle(yaw - n.yaw), road: { ...rest, ...where(road, w, at), arm: w.arm, ...(w.back === true ? { back: true as const } : {}), done: true, comes: true, pace } } }
    const next: OnRoad = { ...free, ...(stands ? { caught } : {}), ...(on ? { arm: g.arm } : {}), ...where(road, on ? g : way(r.arm, r.back), at), pace }
    return { at, yaw, turn: wrapAngle(yaw - n.yaw), road: on ? landed(next, g) : next }
  }
  // ---- backing with the wheel over, as any car does: its nose goes the other way
  if (pace < 0 && (Math.abs(lean) > 0.2 || r.goes !== undefined || across(road, n) > T.next || Math.abs(r.off) > T.lands + 0.4)) {
    const yaw = wrapAngle(n.yaw - lean * curve), at = goneTo(level, road, n.at, yaw, pace * TICK_SECONDS)
    const w = wayAhead(road, r, at, yaw), { goes: _g, back: _b, to: _t, ...rest } = r
    return { at, yaw, turn: wrapAngle(yaw - n.yaw), road: { ...rest, ...where(road, w, at), arm: w.arm, ...(w.back === true ? { back: true as const } : {}), pace } }
  }
  // ---- along its road by itself
  const s = signOf(r.back), line = road.lines[r.arm]!, along = Math.max(6, Math.min(s * pace > 0 ? Math.max(stopsAt, r.along) : Infinity, r.along + s * pace * TICK_SECONDS))
  // Aside as he turns it, no farther than there is room; from farther off, where it stood by the road or where the room ends ahead, it comes back by itself.
  const [l, m] = asideRoom(level, road, r.arm, along, r.back), rolling = Math.min(1, Math.abs(pace) / 3.5) * TICK_SECONDS, backs = J.aside.pace * rolling, goes = (input.moveX * J.aside.pace + drawn * J.draws.pace) * s
  const off = r.off > m ? Math.max(m, r.off - backs) : r.off < l ? Math.min(l, r.off + backs) : Math.max(l, Math.min(m, r.off + goes * rolling))
  const at = add(pointAlong(line, along).at, scale(asideOf(line, along), off)), { comes: byItself_, ...still } = r
  // Its nose goes round with the road, not at a step, and to the side it is turned to, as far as the wheel is over.
  const want = yawOn(road, way(r.arm, r.back), Math.max(0, Math.min(metresOf(line), along + 3 * s))) - lean * J.aside.nose * Math.min(1, Math.abs(pace) / 4)
  const turn = Math.max(-NOSE, Math.min(NOSE, wrapAngle(want - n.yaw) * Math.min(1, (Math.abs(pace) / 3.2) * TICK_SECONDS * J.aside.comes))), { goes: _g, ...rest } = still
  return { at, yaw: wrapAngle(n.yaw + turn), turn, road: { ...rest, ...(byItself_ === true && (off > m || off < l) ? { comes: true as const } : {}), along, off, pace } }
}
/** Where a place lies on the way it goes. */
function where(road: RoadLevel, w: JeepWay, at: Vec2): { readonly along: number; readonly off: number } { const o = offLine(road.lines[w.arm]!, at); return { along: o.along, off: o.d * o.hand } }
/** It has come round: the hand that brought it there does no more till he lets go of the wheel. */
function landed(r: OnRoad, w: JeepWay): OnRoad { const { goes: g, back: _b, to: _t, ...rest } = r; return { ...rest, arm: w.arm, ...(w.back === true ? { back: true as const } : { to: way(w.arm) }), ...(g?.by === undefined ? {} : { done: true as const }) } }

/** Whether the wheel is over at one that runs at his window (jeepWindow.ts), and for no turning. */
const answersOne = (n: JeepNight, pace: number, held: number): boolean => n.sill !== undefined && pace > T.free && held < T.busy

/** What his hand on the wheel asks for this tick (`answered`: held since before the fork, it has said which way there and does no more), before it rolls: which way at the fork ahead, to come round, or over to another arm. */
export function steers(level: BreachLevel, road: RoadLevel, n: JeepNight, input: Pick<FirstPersonInput, 'moveX' | 'moveZ'>): OnRoad {
  const { hand: was, held: _h, slow: slowly, done, answered, to: asked, ...rest } = n.road!, r = n.road!, hand = input.moveX > 0.5 ? 1 as const : input.moveX < -0.5 ? -1 as const : undefined
  const press = hand !== undefined && hand !== was, held = hand === undefined ? 0 : press ? TICK_SECONDS : (r.held ?? 0) + TICK_SECONDS, slow = press ? Math.abs(r.pace) < T.standing : slowly === true
  const to = toFork(road, r), comes = to > 0 && to <= asks(r) && r.goes === undefined
  // ---- which way at the fork: each press one farther to that hand, and held to the last of them
  let next: JeepWay | undefined = comes ? asked : undefined
  const answers = comes && hand !== undefined && n.sill === undefined && done !== true
  if (answers) {
    const ways = waysAt(road, r.arm, r.back), k = asked === undefined ? byItself(road, r, ways) : Math.max(0, ways.findIndex((w) => same(w, asked)))
    if (press) next = ways[Math.max(0, Math.min(ways.length - 1, k + hand))]!
    // Held, to the last on that hand.
    else if (held >= T.lastSeconds && ways.length > 2 && r.back !== true) next = ways[hand < 0 ? 0 : ways.length - 1]!
  }
  const kept: OnRoad = { ...rest, ...(hand === undefined ? {} : { hand, held, ...(slow ? { slow: true as const } : {}), ...(done === true && !press ? { done: true as const } : {}), ...(answers || (answered === true && !press) ? { answered: true as const } : {}) }), ...(next === undefined ? {} : { to: next }) }
  if (r.goes !== undefined) {
    // Carried past the open ground by the fork after all, it comes round in the road.
    if (r.goes.arm !== r.arm && road.fork !== null && to <= 0 && distance(n.at, road.fork) > T.late && offLine(road.lines[r.goes.arm]!, n.at).d > T.lands + 1) return { ...kept, goes: { ...way(r.arm, r.back === true ? undefined : true), hand: r.goes.hand, ...(r.goes.by === undefined ? {} : { by: r.goes.by }) } }
    // He lets go: from there it goes where its nose points. Held the other way, it comes round to that hand.
    if (input.moveZ < 0 || r.pace < -0.05) { const { goes: _g, ...off } = kept; return off }
    if (hand === r.goes.by || (hand !== undefined && held >= T.lastSeconds && hand === r.goes.hand)) return kept
    // In a turn he began himself the other hand has the wheel at once (2027-01-02: it went on round the old way for 0.7 s more, 45 degrees, with two raptors coming). A touch is a correction still: let go of, it goes where its nose then points, and not all the way round again.
    // Where it comes out of the verge or back to the road by itself he leans against that, and it does not turn round for him until he holds it there; nor by the hand that has said which way at the fork and is there still: it came right round and drove back with whoever held the key on (2027-01-01).
    if (hand !== undefined && hand !== r.goes.hand && kept.answered !== true && (r.goes.by !== undefined || r.goes.his === true || held >= T.lastSeconds)) return { ...kept, goes: { ...wayBy(road, r, n.at, n.yaw, hand), hand, by: hand } }
    // Most of the way round in the road it goes on to where he turned it; else, and by a fork, to where its nose points now.
    if (r.goes.by !== undefined) return { ...kept, goes: { ...towards(road, r, n, (road.fork === null || distance(n.at, road.fork) > T.late) && round(n.yaw, yawTo(n.at, aimOf(road, r.goes, n.at)), r.goes.hand) < T.most ? way(r.goes.arm, r.goes.back) : wayAhead(road, r, n.at, n.yaw)), his: true } }
    return kept
  }
  if (input.moveZ < 0 || (input.moveZ === 0 && r.pace <= 0.2)) return kept
  // At the fork itself, back up an arm and on to another one: no rail goes round that.
  if (r.back === true && to > 0 && to < T.cuts && next === undefined && comes) next = waysAt(road, r.arm, true)[byItself(road, r, waysAt(road, r.arm, true))]!
  if (r.back === true && next !== undefined && to < T.cuts) {
    // With his hand over it goes round to that side for as long as he holds it there, and then on where its nose points: so he has the arm he means, of two on that hand.
    const ways = waysAt(road, r.arm, true), last = ways[hand === 1 ? ways.length - 1 : 0]!
    if (hand !== undefined && last.back !== true && n.sill === undefined) return { ...kept, goes: { ...last, hand, by: hand } }
    if (next.back !== true) return { ...kept, goes: towards(road, r, n, next) }
  }
  // Past the fork, a little late: over to the arm on that hand. On the open road, held: round. By a fork that is still ahead the hand has said which way, and does no more.
  if (hand !== undefined && r.pace >= 0 && done !== true && kept.answered !== true && !answersOne(n, r.pace, held)) {
    // Over to an arm: from where it will be once it goes slowly enough for that.
    const to_ = wayBy(road, r, n.at, n.yaw, hand), slows = Math.max(0, r.pace * r.pace - T.pace * T.pace) / (2 * J.pace.brakes), over = road.fork !== null && to <= 0 && distance(n.at, road.fork) + slows < T.late && to_.arm !== r.arm
    if (over ? held >= T.lateSeconds : Math.abs(r.pace) <= T.free && held >= (slow ? T.holds : T.slows) && !tight(level, road, r)) return { ...kept, goes: { ...to_, hand, by: hand } }
  }
  // Its nose across the road, from backing: he presses ahead, and it comes round to where it points.
  if (r.pace >= 0 && r.comes !== true && (across(road, n) > T.next || Math.abs(r.off) > T.lands + 0.4)) return { ...kept, goes: towards(road, r, n, comes && next !== undefined && next.back === r.back ? next : wayAhead(road, r, n.at, n.yaw)) }
  return kept
}
const towards = (road: RoadLevel, r: OnRoad, n: Pick<JeepNight, 'at' | 'yaw'>, w: JeepWay): NonNullable<OnRoad['goes']> => { void r; return { ...w, hand: wrapAngle(yawTo(n.at, aimOf(road, w, n.at)) - n.yaw) > 0 ? -1 : 1 } }

/** How fast it goes at most as he steers it: slowly by a fork, round a bend and with the wheel held over on the open road. */
export function paceFor(road: RoadLevel, r: OnRoad, n: JeepNight, sprint: boolean): number {
  if (r.goes !== undefined) return T.pace
  const to = toFork(road, r), comes = to > 0 && to <= asks(r)
  if ((to >= 0 && to < J.fork.metres) || (to < 0 && -to < J.fork.past)) return J.pace.fork
  if (r.hand !== undefined && (r.held ?? 0) >= T.slows && !comes && r.done !== true && !answersOne(n, r.pace, r.held ?? 0)) return T.pace
  return sprint ? J.pace.hurries : J.pace.drives
}

/** The arm it goes on by, from just before the fork: as the key said, or its side. The arms part a little before that: from where it is, and not a metre and a half beside it at a stroke. */
export function byArm(road: RoadLevel, r: OnRoad, at: Vec2): OnRoad {
  const fork = forkOf(road)
  if (road.fork === null || r.goes !== undefined || r.back === true || r.along > fork || r.along <= fork - J.fork.choose) return r
  const ways = waysAt(road, r.arm, undefined)
  // Said once: where the arms part his side is another on each of them.
  const to = r.to ?? ways[byItself(road, r, ways)]!
  return { ...r, to, arm: to.arm, ...(to.arm === r.arm ? {} : where(road, way(to.arm), at)) }
}
