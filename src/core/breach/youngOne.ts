/**
 * R389, 407 (playtest far-8, "the tenderest place of the night": "a BABY GALLIMIMUS stands by it with its wet footprints on the floor and cries"; and among its worst: "it stands like a statue, no reply to anything"):
 * the young one of the hatchery's hall, before the lamp over its tub burns. It turns to whoever comes near; it is quiet while somebody is down by it, and after a little comes close; it goes some steps after him as he goes
 * away, no farther than it dares from its tub, and cries there; and where he stays down by it for a while it lies down beside him and sleeps. The lamp (hallWork.ts) is what it was: it goes in to its warmth from wherever
 * it is.
 *
 * R433: and it hears the glass of a feeding bottle, and comes, from wherever in the hall it is and out of its straw too. It stands before whoever has one and drinks (bottles.ts), pushes against his hand, wipes its head on
 * his sleeve, and then goes a step behind him, till it is sleepy or he has gone, and lies down by a warm tub. Out of the hall it does not go.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { YoungNight } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import { BOTTLES as B, DRINKS } from '../data/bottles.ts'
import { TUBS, YOUNG_COMPANY as Y, type Grown } from '../data/halls.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { drinksAt } from './bottleAt.ts'
import { hallWorkOf, youngBy, youngOnItsWay } from './hallAt.ts'
import { nextToward, openFloor } from './hallWay.ts'
import { clearBelow, hallFacing, hallPoint, hatchOfPen, inHallFrame, inTheRoom, walkBelow } from './roomPlace.ts'

/** The way it looks before anybody has come: away from the cold tub, in the hall's own frame. */
const FIRST = exact.atan2(-1, -0.35)

const wrap = (a: number): number => exact.atan2(exact.sin(a), exact.cos(a))
/** An entity's facing that looks along a step. */
const along = (v: Vec2): number => exact.atan2(v.x, v.z)
const ahead = (facing: number): Vec2 => ({ x: exact.sin(facing), z: exact.cos(facing) })
/** Turned toward `to`, no faster than `rate`. */
const turned = (facing: number, to: number, rate: number): number => facing + Math.max(-rate * TICK_SECONDS, Math.min(rate * TICK_SECONDS, wrap(to - facing)))
const homeOf = (room: ZoneRoom): Vec2 => hallPoint(room, TUBS.young.hides)
const atFirst = (room: ZoneRoom): YoungNight => ({ at: homeOf(room), facing: hallFacing(room) + FIRST, sits: 0, walks: false })

/** One tick of it. */
export function stepYoung(level: BreachLevel, b: BreachState, was: Vec2, events: GameEvent[] = []): BreachState {
  const zone = hatchOfPen(level, b.player.underground)?.zone
  if (zone === undefined || b.rooms === undefined || hallWorkOf(level, zone)?.what !== 'lamp') return b.young?.out === true ? leftAlone(level, b) : b
  const room = level.rooms![zone]!, you = b.player.at, done = b.rooms.zones[zone]!.own?.done, held = b.bottles?.held
  if (b.young?.out === true || (held !== undefined && held.empty === undefined && b.tick - held.since >= B.hears * TICK_HZ)) return onItsFeet(level, b, room, done, was, events)
  if (done !== undefined || b.young?.lies !== undefined || !inTheRoom(room, you)) return b.young?.walks === true ? { ...b, young: { ...b.young, walks: false } } : b
  const home = homeOf(room), y: YoungNight = b.young ?? atFirst(room), d = distance(y.at, you)
  if (d > Y.minds) return b.young === undefined ? b : y.walks ? { ...b, young: { ...y, walks: false } } : b
  // It looks where he is.
  const off = wrap(along(sub(you, y.at)) - y.facing), facing = turned(y.facing, y.facing + off, Y.turns)
  const down = b.player.stance === 'crouch' && d <= Y.near && distance(was, you) < Y.still * TICK_SECONDS, sits = down ? y.sits + TICK_SECONDS : d > Y.near + 0.8 ? 0 : y.sits
  if (sits >= Y.lies && d <= Y.close + 0.5) return { ...b, young: { at: y.at, facing, sits, walks: false, met: true, lies: b.tick } }
  // Up to him who is down by it; after him who goes away again.
  const met = y.met === true || d <= Y.near, keeps = down && sits > Y.dares ? Y.close : met && !down ? Y.after : Infinity, step = Math.min(d - keeps, (down ? Y.pace * 0.6 : Y.pace) * TICK_SECONDS)
  const next = step <= 1e-4 ? y.at : add(y.at, scale(sub(you, y.at), step / d)), walks = step > 1e-4 && Math.abs(off) < 1 && distance(next, home) <= Y.leash && clearBelow(room, next)
  const at = walks ? next : y.at
  return at === y.at && facing === y.facing && sits === y.sits && walks === y.walks && met === (y.met === true) && b.young !== undefined ? b : { ...b, young: { at, facing, sits, walks, ...(met ? { met: true as const } : {}) } }
}

/** Whether it cries now, `lamp` not burning: not while somebody is down by it, nor asleep, nor once it has heard the glass, nor fed. */
export const criesNow = (b: Pick<BreachState, 'young' | 'bottles'>): boolean => b.young?.fed === undefined && (b.bottles?.held === undefined || b.bottles.held.empty !== undefined) && (b.young === undefined || (b.young.lies === undefined && b.young.sits < 0.6))

// ---------------------------------------------------------------- R433: on its own feet

/** Beside a tub that is warm, on its outer side, where nobody goes by: the nearest to it; its own cold one only with the lamp on. */
function bedFor(room: ZoneRoom, warm: boolean, from: Vec2): Vec2 | null {
  const outer = Math.max(...TUBS.xs), beds = TUBS.zs.flatMap((z) => [-outer, outer].map((x) => ({ x, z }))).filter((t) => warm ? t.x === TUBS.dark.x && t.z === TUBS.dark.z : t.x !== TUBS.dark.x || t.z !== TUBS.dark.z)
  return beds.map((t) => hallPoint(room, { x: t.x + Math.sign(t.x) * B.beside, z: t.z })).filter((p) => openFloor(room, p)).sort((p, q) => distance(p, from) - distance(q, from))[0] ?? null
}

/** Nobody is in its hall any more: a fed one sleeps by its tub, a hungry one is back where it was. */
function leftAlone(level: BreachLevel, b: BreachState): BreachState {
  const z = level.rooms?.findIndex((_, i) => hallWorkOf(level, i)?.what === 'lamp') ?? -1, y = b.young!
  if (z < 0 || y.lies !== undefined) return b
  const room = level.rooms![z]!, warm = b.rooms?.zones[z]?.own?.done !== undefined
  if (y.fed === undefined && !warm) return { ...b, young: atFirst(room) }
  return { ...b, young: { ...y, at: bedFor(room, warm, y.at) ?? y.at, sits: 0, walks: false, lies: b.tick } }
}

/** Where it stands as it sets out: where it is; out of the straw of its tub, beside that on the side toward him. */
function setsOut(b: BreachState, room: ZoneRoom, done: number | undefined): YoungNight {
  const y = b.young ?? atFirst(room), { share, at } = youngOnItsWay(b.tick, done, inHallFrame(room, y.at)), on = hallPoint(room, at), { met: _m, lies: _l, ...rest } = y
  if (share === 0) return { ...rest, sits: 0, walks: false, out: true }
  const tub = hallPoint(room, TUBS.dark), to = along(sub(b.player.at, tub))
  const beside = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1].map((turn) => add(tub, scale(ahead(to + turn), B.beside))).find((p) => openFloor(room, p)) ?? on
  return { ...rest, at: beside, facing: to, sits: 0, walks: false, out: true }
}

function onItsFeet(level: BreachLevel, given: BreachState, room: ZoneRoom, done: number | undefined, was: Vec2, events: GameEvent[]): BreachState {
  const y = given.young?.out === true ? given.young : setsOut(given, room, done), b = y === given.young ? given : { ...given, young: y }
  if (y.lies !== undefined) return b
  const you = b.player.at, d = distance(y.at, you), within = inTheRoom(room, you), held = b.bottles?.held, toYou = along(sub(you, y.at))
  const stays = (facing = turned(y.facing, toYou, Y.turns), more: Partial<YoungNight> = {}): BreachState => ({ ...b, young: { ...y, facing, walks: false, ...more } })
  /** A step toward a place, round what stands between. */
  const goes = (to: Vec2, pace: number): BreachState => {
    const next = nextToward(room, y.at, to), far = next === null ? 0 : distance(y.at, next)
    if (next === null || far < 1e-6) return stays()
    // By a corner it slides, as he does.
    const way = sub(next, y.at), facing = turned(y.facing, along(way), 5), step = scale(way, Math.min(far, pace * TICK_SECONDS * Math.max(0.25, exact.cos(wrap(along(way) - facing)))) / far)
    const at = openFloor(room, y.at) ? walkBelow(room, y.at, step) : add(y.at, step)
    return inTheRoom(room, at) && distance(at, y.at) > 1e-6 ? { ...b, young: { ...y, at, facing, walks: true, sits: 0 } } : stays()
  }
  if (y.fed === undefined && held !== undefined && held.empty === undefined && within) return toTheBottle()
  if (y.fed !== undefined && b.tick - y.fed < B.wipes * TICK_HZ) return stays()
  // Warm by its own lamp, sleepy, or alone: to its bed.
  if (done !== undefined || (y.fed !== undefined && (!within || b.tick - y.fed > B.wakes * TICK_HZ))) {
    const bed = bedFor(room, done !== undefined, y.at)
    return bed === null || distance(bed, y.at) < 0.12 ? stays(y.facing, { sits: 0, lies: b.tick }) : goes(bed, B.back * 1.3)
  }
  // Hungry yet, and the bottle is gone: back to where it was.
  if (y.fed === undefined) {
    const home_ = homeOf(room)
    if (distance(home_, y.at) > (openFloor(room, home_) ? 0.15 : 0.6)) return goes(home_, B.back)
    const { out: _o, ...home } = y
    return { ...b, young: { ...home, walks: false } }
  }
  const down = b.player.stance === 'crouch' && d <= Y.near && distance(was, you) < Y.still * TICK_SECONDS, sits = down ? y.sits + TICK_SECONDS : d > Y.near + 0.8 ? 0 : y.sits
  if (sits >= Y.lies) return stays(y.facing, { sits, lies: b.tick })
  // He comes on toward it: it makes room.
  if (d < B.gives && d < distance(was, y.at) - 1e-4) {
    const at = add(y.at, scale(sub(y.at, you), (B.follows * TICK_SECONDS) / Math.max(d, 1e-6)))
    return openFloor(room, at) ? { ...b, young: { ...y, at, facing: turned(y.facing, toYou, Y.turns), walks: true, sits } } : stays()
  }
  return d > B.behind + (y.walks ? 0 : 0.35) ? goes(you, Math.min(B.follows, 0.7 + (d - B.behind) * 1.6)) : stays(undefined, { sits })

  /** From wherever it is to its place before him, and there it drinks. */
  function toTheBottle(): BreachState {
    const D = drinksAt(youngBy(level, room) as Grown), { yaw } = b.player, look = exact.atan2(-exact.sin(yaw), -exact.cos(yaw)), from = along(sub(y.at, you)), off = Math.abs(wrap(from - look)), sucks = held!.sucks !== undefined
    if (d > D + B.round && nextToward(room, y.at, you) !== null) return goes(you, B.pace)
    const calm = distance(was, you) < B.still * TICK_SECONDS, there = Math.abs(d - D) < (sucks ? B.slack : 0.07) && off < B.look + (sucks ? 0.3 : 0) && Math.abs(wrap(toYou - y.facing)) < 0.35
    if (there && calm) {
      const milk = Math.max(0, held!.milk - TICK_SECONDS / B.drinks), empty = milk <= 1e-6
      if (empty) events.push({ kind: 'bottle', what: 'empty', at: add(you, scale(ahead(from), B.hold)), high: DRINKS[youngBy(level, room) as Grown].high })
      const now = stays(undefined, { sits: 0, ...(empty ? { fed: b.tick, met: true as const } : {}) })
      return { ...now, bottles: { ...now.bottles!, held: { since: held!.since, milk: empty ? 0 : milk, sucks: held!.sucks ?? b.tick, ...(empty ? { empty: b.tick } : {}) } } }
    }
    // Round him to before his eyes, or as near to that as there is floor; where it stands before him already, only up to the bottle.
    const spot = (turn: number): boolean => openFloor(room, add(you, scale(ahead(look + turn), D)))
    const goal = off < B.look * 0.7 ? from : look + ([0, 0.3, -0.3, 0.6, -0.6, 1, -1, 1.4, -1.4, 1.9, -1.9, 2.4, -2.4, 3].find(spot) ?? wrap(from - look))
    const turn = Math.max(-1, Math.min(1, wrap(goal - from) / ((B.pace * 0.7 * TICK_SECONDS) / D))) * ((B.pace * 0.7 * TICK_SECONDS) / D), r = d + Math.max(-1.6 * TICK_SECONDS, Math.min(1.6 * TICK_SECONDS, D - d))
    const at = [add(you, scale(ahead(from + turn), r)), add(you, scale(ahead(from), r)), add(you, scale(ahead(from + turn), d))].find((p) => openFloor(room, p)) ?? y.at
    const { sucks: _s, ...bottle } = held!, still = distance(at, y.at) < 1e-3
    return { ...b, bottles: sucks ? { ...b.bottles!, held: bottle } : b.bottles!, young: { ...y, at, facing: turned(y.facing, toYou, 5), walks: !still, sits: 0 } }
  }
}
