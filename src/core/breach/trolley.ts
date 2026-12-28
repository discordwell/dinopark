/**
 * R384: the keepers' trolley (src/core/data/trolley.ts has every number and what it is for). It stands in each long tunnel by the end he first comes in at, is ridden either way, and
 * stays where he leaves it for the rest of the night. It belongs to a tunnel by its pen; where it is, it is by its metres along that tunnel from the hall's door, the way
 * everything below is counted (rails.ts). What is over him is the area's own animals, by their own minds: they hear it as they hear a thing that fell (animals/prowl.ts goesAlong).
 */
import type { Actor, BreachState, FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { TrolleyNight, ZoneHatch, ZoneRoom } from '../../contract/room.ts'
import { PLAYER } from '../data/breach.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { TROLLEY as T, TROLLEY_BODY as BODY, type RideHappens } from '../data/trolley.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { tickOf } from '../ids.ts'
import { createRng } from '../rng.ts'
import { bringsNear, goesAlong } from './animals/prowl.ts'
import { stride, wrapAngle } from './player.ts'
import { cornerOf, railAt, railed, railEnds, railSide as side, ridden, trolleyAt, trolleyOf, wayFrom } from './rails.ts'
import { hatchOfPen, zoneBelow } from './roomPlace.ts'
import { waitAt } from './rooms.ts'
import { inTunnel, tunnelMetres } from './tunnelHappens.ts'

const P = T.pace
const ago = (b: Pick<BreachState, 'tick'>, t: Tick): number => (b.tick - t) / TICK_HZ
/** Where his boots are on its board, metres along the tunnel; and where he stands who has stepped off behind it. */
const onBoard = (t: TrolleyNight): number => t.metres + t.way * BODY.board.x
const behind = (t: TrolleyNight): number => t.metres - t.way * (BODY.long / 2 + PLAYER.radius + 0.12)

/** What may still happen on a ride tonight, in the night's own order. */
function deck(level: BreachLevel, b: BreachState, room: ZoneRoom): RideHappens[] {
  const z = level.rooms!.indexOf(room)
  // R377: with the last sensor out it is quiet above, and all of them go over him once.
  if (room.silence === 'nobody' && b.rooms!.zones[z]?.thrownAt !== undefined) return []
  const rng = createRng(level.seed).fork('ride'), rest: RideHappens[] = ['ahead', 'dark', 'sacks', 'small', 'steam', 'heavy', 'phone'], out: RideHappens[] = []
  while (rest.length > 0) out.push(rest.splice(rng.int(rest.length), 1)[0]!)
  const rode = b.rooms!.below?.rode ?? [], met = b.rooms!.below?.met ?? []
  // A burst pipe or a ringing telephone he has met on foot is no news.
  return out.filter((w) => !rode.includes(w) && !((w === 'steam' || w === 'phone') && met.includes(w)))
}

/** What will happen on the ride that begins at `t`, and where along the tunnel. */
function dealt(level: BreachLevel, b: BreachState, room: ZoneRoom, h: ZoneHatch, t: TrolleyNight): TrolleyNight['happens'] {
  const ends = railEnds(h), left = t.way > 0 ? ends[1] - t.metres : t.metres - ends[0], corner = cornerOf(h)
  if (left < T.ride * 2.5) return undefined
  for (const what of deck(level, b, room)) {
    if (what === 'ahead' && b.prowl === undefined) continue
    const of = T.happens[what], stands = 'at' in of, shares = stands ? of.at : [of.from, ...T.runs.shares]
    // Not in the corner, where he goes slowly anyhow; and what stands somewhere, where he sees it from far enough.
    const at = (s: number): number => t.metres + t.way * left * s, off = (m: number): number => (corner === null ? Infinity : (corner.metres - m) * t.way)
    const clear = (m: number): boolean => (stands ? Math.abs(off(m)) > 18 : off(m) < -6 || off(m) > T.runs.metres)
    const metres = shares.filter((s) => stands || (1 - s) * left > T.runs.metres * 0.8).map(at).find(clear) ?? (stands ? undefined : at(shares[0]!))
    if (metres !== undefined) return { what, metres }
  }
  return undefined
}

/** One stands in each long tunnel by the end he comes in at, from the moment he can see down it (after stepTunnels, which knows). */
export function layTrolley(level: BreachLevel, b: BreachState): BreachState {
  const room = zoneBelow(level, b.player), at = b.rooms?.below?.at, seen = at === undefined ? undefined : room?.hatches[at]
  if (room === undefined || seen === undefined || !railed(room, seen) || trolleyOf(b, seen.pen) !== undefined) return b
  const here = inTunnel(room, b.player.at), ends = railEnds(seen), byDoor = here === null || here.metres < tunnelMetres(seen) / 2
  return { ...b, rooms: { ...b.rooms!, trolleys: [...(b.rooms!.trolleys ?? []), { pen: seen.pen, metres: byDoor ? ends[0] + 0.5 : ends[1] - 0.5, pace: 0, way: byDoor ? 1 : -1, rolled: 0 }] } }
}

/** One tick of all of them, before he moves. `pressed`: E went down on this tick at one of them. */
export function stepTrolleys(level: BreachLevel, given: BreachState, input: FirstPersonInput, pressed: boolean, events: GameEvent[]): BreachState {
  const room = zoneBelow(level, given.player)
  if (given.rooms?.trolleys === undefined || room === undefined) return given
  let b = pressed ? handAt(level, given, room, events) : given
  for (const t of b.rooms!.trolleys!) if (t.pace > 0 || b.rooms!.ride?.pen === t.pen) b = rolls(level, b, t, input, events)
  return b
}

const put = (b: BreachState, t: TrolleyNight): BreachState => ({ ...b, rooms: { ...b.rooms!, trolleys: b.rooms!.trolleys!.map((x) => (x.pen === t.pen ? t : x)) } })
const say = (events: GameEvent[], h: ZoneHatch, t: TrolleyNight, what: Extract<GameEvent, { kind: 'trolley' }>['what'], hard = 0): void => void events.push({ kind: 'trolley', what, at: railAt(h, t.metres).at, hard })

/** E at one: he takes the bar, swinging it over to him where it stands at the other end; or he steps off, or jumps. */
function handAt(level: BreachLevel, b: BreachState, room: ZoneRoom, events: GameEvent[]): BreachState {
  const u = trolleyAt(level, b), h = u === null ? undefined : room.hatches.find((x) => x.pen === u.pen), t = u === null ? undefined : trolleyOf(b, u.pen)
  if (u === null || h === undefined || t === undefined) return b
  if (u.does === 'leaves') {
    // 619: a second press, before he has seen that the first had him on it.
    if (ago(b, b.rooms!.ride!.since) < T.holds) return b
    say(events, h, t, t.pace > T.jumps ? 'jumps' : 'leaves')
    return offIt(b, h, t, t.pace > T.jumps)
  }
  const here = inTunnel(room, b.player.at)!, way = wayFrom(t, here.metres), swings = way !== t.way
  const set: TrolleyNight = { ...t, way, pace: 0, ...(swings ? { swings: b.tick } : {}), ...(t.rolled === 0 && (b.rooms!.below?.rode?.length ?? 0) > 0 ? { again: true as const } : {}) }, { happens: _was, ...plain } = set
  // What lies on the rails lies there until it is out of the way, whoever rides.
  const happens = set.happens?.what === 'sacks' && set.happens.over === undefined ? set.happens : dealt(level, b, room, h, set)
  const next: TrolleyNight = happens === undefined ? plain : { ...plain, happens }
  say(events, h, next, swings ? 'swings' : 'takes')
  const by = roundTo(h, next, b.player.at, here.metres), walks = by.reduce((m, p, i) => (i === 0 ? 0 : m + distance(by[i - 1]!, p)), 0) / T.round
  const since = tickOf(b.tick + Math.round(Math.max(swings ? T.swingSeconds : 0, walks) * TICK_HZ))
  return { ...put(b, next), rooms: { ...put(b, next).rooms!, ride: { pen: t.pen, since, from: t.metres, ...(by.length === 0 ? {} : { round: { at: b.tick, by } }) } } }
}

/** 619: the places he goes by to its board from `you`, `metres` along the tunnel, round it by the side it leaves open; none: he is as good as there. */
function roundTo(h: ZoneHatch, t: TrolleyNight, you: Vec2, metres: number): readonly Vec2[] {
  const board = railAt(h, onBoard(t)).at, off = -(BODY.wide / 2 + PLAYER.radius)
  const beside = (m: number): Vec2 => { const { at, dir } = railAt(h, m); return add(at, scale(side(dir), off)) }
  // So far past its board, the way it goes, he is still beside it or before it.
  const over = (metres - onBoard(t)) * t.way
  if (over <= 0.2) return distance(you, board) < 0.6 ? [] : [you, board]
  return [you, beside(Math.min(Math.max(metres, t.metres - BODY.long / 2), t.metres + BODY.long / 2)), beside(onBoard(t)), board]
}
/** Where he is on that way at `tick`. */
function goingRound({ at, by }: { readonly at: Tick; readonly by: readonly Vec2[] }, tick: Tick): Vec2 {
  let left = (tick - at) * TICK_SECONDS * T.round
  for (let i = 1; i < by.length; i++) { const d = distance(by[i - 1]!, by[i]!); if (left <= d) return add(by[i - 1]!, scale(sub(by[i]!, by[i - 1]!), d < 1e-6 ? 1 : left / d)); left -= d }
  return by.at(-1)!
}

/** He is off it, behind it, on his feet or on a knee. */
function offIt(b: BreachState, h: ZoneHatch, t: TrolleyNight, jumped: boolean): BreachState {
  const { ride: _ride, ...rooms } = b.rooms!, at = railAt(h, behind(t)).at
  return { ...b, rooms, player: { ...b.player, at, ...(jumped ? { landed: { at: b.tick, metres: 1.3 } } : {}) } }
}

/** How loud and how hard it goes, 0 to 1: as at nine metres a second, which was its full speed, and no more over that. */
export const ofFull = (pace: number): number => Math.min(1, pace / P.middle.meets)

/** Its paces on this ride: the night's first, or one after it. */
const pacesOf = (t: TrolleyNight): { readonly top: number; readonly most: number; readonly eases: number; readonly meets: number; readonly gathers: number } => (t.again === true ? P.again : { ...P.middle, top: P.top, gathers: P.gathers })
/** 463: how fast it runs at most where it is: falling away in the middle, and eased by the first board, a corner, and what happens on this ride. */
function runsAt(b: BreachState, h: ZoneHatch, t: TrolleyNight): number {
  const M = pacesOf(t), [first, last] = railEnds(h), corner = cornerOf(h), w = t.happens, to = (m: number): number => (m - t.metres) * t.way
  const eased = (at: number, metres: number): number => Math.min(M.most, Math.sqrt(at * at + 2 * M.eases * Math.max(0, metres)))
  const turns = corner === null || to(corner.metres) < 0 ? Infinity : to(corner.metres) - corner.radius - P.corner.metres
  let most = Math.min(eased(M.top, to(t.way > 0 ? last : first) - T.counts[0]), eased(M.top, turns))
  if (w !== undefined) {
    const lasts = 'seconds' in T.happens[w.what] && w.what !== 'steam' ? (T.happens[w.what] as { readonly seconds: number }).seconds : w.what === 'heavy' ? 4 : w.what === 'ahead' ? 4.5 : null
    const before = beginsBefore(w.what), over = lasts === null ? w.over !== undefined || to(w.metres) < -4 : w.since !== undefined && ago(b, w.since) > lasts
    if (!over) most = Math.min(most, eased(M.meets, to(w.metres) - before))
  }
  return most
}
/** So far before its place what happens on a ride begins. */
const beginsBefore = (what: RideHappens): number => (what === 'sacks' ? 26 : what === 'steam' || what === 'phone' ? T.happens[what].before : 0)

/** One that rolls, with him on it or without him. */
function rolls(level: BreachLevel, given: BreachState, t: TrolleyNight, input: FirstPersonInput, events: GameEvent[]): BreachState {
  const h = hatchOfPen(level, t.pen)!.at, ride = given.rooms!.ride?.pen === t.pen ? given.rooms!.ride : undefined, dt = TICK_SECONDS, on = ride !== undefined && ago(given, ride.since) >= T.onSeconds
  if (ride !== undefined && !on) return given
  let b = given, pace = t.pace
  const most = runsAt(given, h, t), { gathers, eases } = pacesOf(t)
  if (on && input.moveZ > 0) pace += gathers * (1 - 0.55 * (pace / most)) * dt
  else pace = Math.max(0, pace - (on && input.moveZ < 0 ? P.brakes : P.runsDown) * dt)
  // Where the way before him is less than it was a tick ago (a ride's thing dealt anew), it still eases, and is not caught.
  pace = Math.min(pace, Math.max(most, t.pace - eases * 1.2 * dt))
  const braked = on && input.moveZ < 0 && t.pace > 1.2
  // The corner bites, whoever leans on what.
  const corner = cornerOf(h), nears = corner === null ? Infinity : (corner.metres - t.metres) * t.way
  const bites = corner !== null && nears < corner.radius + P.corner.metres && nears > -corner.radius - 0.4 && pace > P.corner.most
  if (bites) pace = Math.max(P.corner.most, pace - P.corner.bites * dt)
  if (pace < P.stands && !(on && input.moveZ > 0)) pace = 0
  const shrieks = braked || bites
  if (shrieks && t.shrieks !== true) say(events, h, t, bites ? 'corner' : 'brakes', ofFull(pace))
  const { shrieks: _s, swings: _w, ...rest } = t
  let next: TrolleyNight = { ...rest, pace, metres: t.metres + t.way * pace * dt, rolled: t.rolled + pace * dt, ...(shrieks ? { shrieks: true as const } : {}) }
  let hard = 0, sacked = false
  // What lies across the rails.
  const lies = next.happens?.what === 'sacks' && next.happens.over === undefined ? next.happens : undefined
  if (lies !== undefined && (lies.metres - next.metres) * t.way < BODY.long / 2 + T.happens.sacks.half && (lies.metres - t.metres) * t.way > 0) {
    sacked = true
    const slow = pace <= T.happens.sacks.aside
    if (!slow) hard = pace
    next = { ...next, metres: slow ? next.metres : t.metres, pace: slow ? pace * T.happens.sacks.keeps : 0, happens: { ...lies, since: lies.since ?? b.tick, over: b.tick } }
    say(events, h, next, slow ? 'aside' : 'strikes', ofFull(pace))
  }
  // The stops.
  const [first, last] = railEnds(h)
  if (next.metres <= first || next.metres >= last) {
    const metres = Math.min(last, Math.max(first, next.metres))
    if (next.pace > T.hits.bump) { hard = Math.max(hard, next.pace); say(events, h, { ...next, metres }, 'bangs', ofFull(next.pace)) }
    next = { ...next, metres, pace: 0 }
  }
  b = put(b, next)
  if (on && hard > T.hits.throws) b = { ...b, player: { ...b.player, landed: { at: b.tick, metres: 1.6 }, sprintLeft: 0, winded: true } }
  if (on) b = happensOn(level, b, h, next, events)
  // He has found out how it goes, or has been told long enough.
  if (ride !== undefined && b.rooms!.below?.pushes !== true && (next.pace > 4 || ago(b, ride.since) > 14)) b = { ...b, rooms: { ...b.rooms!, below: { ...(b.rooms!.below ?? { met: [], stood: [], things: [] }), pushes: true } } }
  // Over the ground it is heard; what stands by the hatch hears it run against the stop there as it hears a gate.
  if (hard > T.hits.bump && !sacked && next.way > 0) b = { ...b, rooms: { ...b.rooms!, acts: [...(b.rooms!.acts ?? []), { what: 'gate', at: h.at }] } }
  const H = T.heard, beat = Math.round(H.everySeconds * TICK_HZ), loud = hard > T.hits.bump ? H.slow + (H.bang - H.slow) * Math.min(1, hard / T.hits.throws) : shrieks && t.shrieks !== true ? H.shrieks : next.pace > 1 && b.tick % beat === 0 ? H.slow + (H.loud - H.slow) * ofFull(next.pace) : 0
  if (loud === 0 || b.prowl === undefined) return b
  const to = railAt(h, Math.min(last, Math.max(first, next.metres + next.way * next.pace * H.aheadSeconds))).at
  const prowl = goesAlong(level, b, to, loud)
  return prowl === null ? b : { ...b, prowl }
}

/** The one thing of this ride: it begins as he comes to its place at a pace that makes something of it. */
function happensOn(level: BreachLevel, b: BreachState, h: ZoneHatch, t: TrolleyNight, events: GameEvent[]): BreachState {
  const w = t.happens
  const before = w === undefined ? 0 : beginsBefore(w.what)
  if (w === undefined || w.since !== undefined || (t.metres - w.metres) * t.way < -before || t.pace < 2.5) return b
  const below = b.rooms!.below ?? { met: [], stood: [], things: [] }
  const begun = put({ ...b, rooms: { ...b.rooms!, below: { ...below, rode: [...(below.rode ?? []), w.what], ...(w.what === 'steam' || w.what === 'phone' ? { met: [...below.met, w.what] } : {}) } } }, { ...t, happens: { ...w, since: b.tick } })
  events.push({ kind: 'trolley', what: 'happens', of: w.what, at: railAt(h, t.metres).at, hard: 0 })
  // 392: a telephone he drives by rings on, on the wall as on foot, till he comes back and answers it.
  if (w.what === 'phone') { const zone = hatchOfPen(level, h.pen)!.zone, now = begun.rooms!.below!; return { ...begun, rooms: { ...begun.rooms!, below: { ...now, things: [...now.things, { hatch: level.rooms![zone]!.hatches.findIndex((x) => x.pen === h.pen), what: 'phone', metres: w.metres, out: true, since: b.tick }] } } } }
  return w.what === 'ahead' ? sentAhead(level, begun, h, t) : begun
}

/** A pair runs over him to the hatch he goes to, and waits there: the nearest that is about nothing; where none is near, one of the area's is set down so far off, unseen, for he is under the ground. */
function sentAhead(level: BreachLevel, b: BreachState, h: ZoneHatch, t: TrolleyNight): BreachState {
  // Going to the hall's door it has no hatch to be at: it goes over him and on.
  if (t.way < 0) return b
  const A = T.happens.ahead, came = bringsNear(level, b, { ...h.at, y: groundAt(level, h.at) }, A.within, A.brought)
  if (came === null) return b
  const x = hatchOfPen(level, h.pen)!, who = came.state.actors.filter((a: Actor) => a.pack === came.pack && a.mode !== 'dead')
  return waitAt(level, came.state, { zone: x.zone, hatch: x.hatch, h: x.at }, who, tickOf(b.tick + Math.round((A.waits + (Math.abs(tunnelMetres(h) - t.metres) / P.top) * 1.3) * TICK_HZ)))
}

/** He is carried: where the board is, his look his own but turned with it round the corner. Null: he rides nothing. */
export function trolleyStep(level: BreachLevel, b: BreachState, input: FirstPersonInput, dt: number): { readonly player: PlayerState; readonly walkedCells: number } | null {
  const t = ridden(b)
  if (t === undefined) return null
  const h = hatchOfPen(level, t.pen)!.at, m = onBoard(t), now = railAt(h, m), was = railAt(h, m - t.way * t.pace * dt), ride = b.rooms!.ride!
  const { yaw, pitch, sprintLeft } = stride(b.player, { ...input, moveX: 0, moveZ: 0, sprint: false }, dt)
  const turn = wrapAngle(exact.atan2(-now.dir.x, -now.dir.z) - exact.atan2(-was.dir.x, -was.dir.z))
  // As he gets on he comes round to look along it; from then on his look is his own.
  const along = exact.atan2(-now.dir.x * t.way, -now.dir.z * t.way), gets = ago(b, ride.since) < T.onSeconds, k = gets ? 0.12 : 0
  const walks = ride.round !== undefined && b.tick < ride.since, at = walks ? goingRound(ride.round!, b.tick) : gets ? add(b.player.at, scale(sub(now.at, b.player.at), 0.16)) : now.at
  const { fell: _f, ...rest } = b.player
  return { player: { ...rest, at, walkedMetres: b.player.walkedMetres + (walks ? distance(at, b.player.at) : 0), yaw: wrapAngle(yaw + turn + wrapAngle(along - yaw) * k), pitch, sprintLeft: Math.max(sprintLeft, b.player.sprintLeft), stance: input.crouch ? 'crouch' : 'walk', inside: null }, walkedCells: 0 }
}

/** On foot he goes round one, by the side it leaves open. `was`: where he stood. */
export function roundTrolley(level: BreachLevel, b: Pick<BreachState, 'rooms'>, was: Vec2, player: PlayerState): PlayerState {
  const room = zoneBelow(level, player)
  if (b.rooms?.trolleys === undefined || b.rooms.ride !== undefined || room === undefined) return player
  const here = inTunnel(room, player.at), h = here === null ? undefined : room.hatches[here.hatch], t = h === undefined ? undefined : trolleyOf(b, h.pen)
  if (h === undefined || t === undefined) return player
  const { at, dir } = railAt(h, t.metres), out = side(dir), r = PLAYER.radius
  const off = (p: Vec2): readonly [number, number] => { const d = sub(p, at); return [Math.abs(d.x * dir.x + d.z * dir.z), d.x * out.x + d.z * out.z] }
  const into = (p: Vec2): boolean => { const [a, s] = off(p); return a < BODY.long / 2 + r && Math.abs(s) < BODY.wide / 2 + r - 0.05 }
  if (!into(player.at) || into(was)) return player
  // Against its end, to the open side, as far as he would have gone, and then by it; against its side, on along it, and near its end round that.
  const step = distance(was, player.at), d = sub(was, at), along = d.x * dir.x + d.z * dir.z, goes = (player.at.x - was.x) * dir.x + (player.at.z - was.z) * dir.z
  const bySide = Math.abs(d.x * out.x + d.z * out.z) >= BODY.wide / 2 + r - 0.05 - 1e-6
  const way = Math.abs(goes) > step * 0.3 ? goes : BODY.long / 2 - Math.abs(along) < 0.6 ? Math.sign(along) * step : 0
  const aside = bySide ? add(was, scale(dir, way)) : add(was, scale(out, -step))
  return { ...player, at: into(aside) ? was : aside }
}
