/**
 * R435: he brings her the dinner nobody brought her (data/dinner.ts; places: dinnerAt.ts). E takes hold of the trolley's bar from wherever he stands by it, and lets go of it; with his weight on it it rolls, slowly gathers way, and one
 * wheel squeaks. On the lift in the ladder's room it stands, and the lever there, held, sends it up. What she does then is animals/bigOneNight.ts `dines`; here is only how much of it she has had. One tick at a time.
 */
import type { BreachState, FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { DinnerNight, RoomsEvent, ZoneHatch } from '../../contract/room.ts'
import { PLAYER } from '../data/breach.ts'
import { DINNER as D } from '../data/dinner.ts'
import { TICK_HZ, TICK_SECONDS as DT } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { goesAlong } from './animals/prowl.ts'
import { comesBehind } from './behindHim.ts'
import { dinnerHatch, dinnerNow, dinnerSide, docked, hasDinner, inItsFrame, liftAt, liftMetres, onItsLine, pushesAt, standsNow } from './dinnerAt.ts'
import { stride, wrapAngle } from './player.ts'
import { zoneBelow } from './roomPlace.ts'
import { inTunnel } from './tunnelHappens.ts'

const BODY = D.body
const ago = (b: Pick<BreachState, 'tick'>, t: number): number => (b.tick - t) / TICK_HZ
const put = (b: BreachState, dinner: DinnerNight): BreachState => ({ ...b, rooms: { ...b.rooms!, dinner } })
const pushes = (b: Pick<BreachState, 'rooms'>): boolean => b.rooms?.dinner?.held !== undefined

/** With his hands on its bar he has none for anything else, and his feet go where it goes. */
export const dinnerInput = (b: Pick<BreachState, 'rooms'>, input: FirstPersonInput): FirstPersonInput =>
  pushes(b) ? { ...input, moveX: 0, sprint: false, fire: false, aim: false, open: false, swap: false, map: false } : input

/** One tick of it, before he moves. `works`: what of it his hand is at with E down; `pressed`: only now; `gun`: he wants that, and lets go. */
export function stepDinner(level: BreachLevel, given: BreachState, input: FirstPersonInput, works: 'bar' | 'lever' | null, pressed: boolean, gun: boolean, events: GameEvent[]): BreachState {
  const its = given.rooms === undefined ? null : dinnerHatch(level)
  if (its === null) return given
  const { h } = its, say = (what: Extract<RoomsEvent, { kind: 'dinner' }>['what'], at: Vec2): void => void events.push({ kind: 'dinner', what, at })
  let b = given, d = b.rooms!.dinner
  if (pressed && works === 'bar') {
    if (d?.held !== undefined) { say('leaves', standsNow(h, d).at); d = letGo(d) } else { d = { ...dinnerNow(b, h), held: b.tick }; say('takes', standsNow(h, d).at) }
    b = put(b, d)
  }
  if (d === undefined) return b
  if (d.held !== undefined && gun) { d = letGo(d); b = put(b, d) }
  // ---- it rolls
  if (d.sent === undefined && !docked(h, d) && (d.pace > 0 || d.held !== undefined)) {
    const P = D.pace, leans = d.held !== undefined && ago(b, d.held) >= D.takes && input.moveZ > 0, pace = leans ? Math.min(P.most, d.pace + P.gathers * DT) : Math.max(0, d.pace - P.stops * DT), end = liftMetres(h)
    const metres = Math.min(end, d.metres + pace * DT), rolled = d.rolled + metres - d.metres, at = standsNow(h, { metres, rolled }).at
    if (Math.floor(rolled / D.squeaks) > Math.floor(d.rolled / D.squeaks)) say('squeaks', at)
    d = { ...d, metres, rolled, pace }
    if (metres >= end) { d = letGo({ ...d, pace: 0 }); say('docks', at) }
    b = put(b, d)
    // Whoever hunts over him goes along with that wheel.
    if (pace > 0.3 && b.prowl !== undefined && b.tick % Math.round(D.hears * TICK_HZ) === 0) { const prowl = goesAlong(level, b, at, D.heard); if (prowl !== null) b = { ...b, prowl } }
  }
  // ---- the lever of its lift
  if (d.sent === undefined && docked(h, d)) {
    const was = d.pull ?? 0, now = works === 'lever' && input.use ? was + DT : Math.max(0, was - 2 * DT), { pull: _p, ...rest } = d
    if (now >= D.lift.pull) { d = { ...rest, sent: b.tick }; say('up', liftAt(h).at) } else if (now !== was) d = now > 0 ? { ...rest, pull: now } : rest
    if (d !== b.rooms!.dinner) b = put(b, d)
    // She is at that and at nothing else: what stands over the high land's shaft while he is at its wires (behindHim.ts) does not come now.
    const z = level.rooms!.indexOf(its.room), zone = b.rooms!.zones[z]!
    if (d.sent !== undefined && zone.behind === undefined && comesBehind(its.room, zone) === 'shaft') b = { ...b, rooms: { ...b.rooms!, zones: b.rooms!.zones.map((x, i) => (i === z ? { ...x, behind: { at: b.tick, share: 0 } } : x)) } }
  }
  if (d.sent !== undefined && b.tick - d.sent === Math.round(D.lift.rises * TICK_HZ)) say('there', liftAt(h).at)
  // ---- and she eats
  if (d.sent !== undefined && d.eaten === undefined && isAtIt(b)) {
    const ate = (d.ate ?? 0) + DT
    if (d.ate === undefined) say('eats', liftAt(h).at)
    if (ate >= D.her.eats) say('done', liftAt(h).at)
    b = put(b, { ...d, ate, ...(ate >= D.her.eats ? { eaten: b.tick } : {}) })
    if (ate >= D.fed.after && b.headline.fed !== true) b = { ...b, headline: { ...b.headline, fed: true } }
  }
  return b
}
const letGo = ({ held: _h, ...d }: DinnerNight): DinnerNight => d
/** She stands at it with her head down. */
export const isAtIt = (b: Pick<BreachState, 'headline'>): boolean => b.headline.phase === 'called' && b.headline.hunt?.leg === 'dines' && b.headline.hunt.until !== undefined

/** He is behind it, his look his own but turned with it round a corner, and as he takes hold he comes round to its bar and looks along it. Null: he pushes nothing. */
export function dinnerStep(level: BreachLevel, b: BreachState, input: FirstPersonInput, dt: number): { readonly player: PlayerState; readonly walkedCells: number } | null {
  const its = pushes(b) ? dinnerHatch(level) : null
  if (its === null) return null
  const d = b.rooms!.dinner!, now = pushesAt(its.h, d), was = onItsLine(its.h, d.metres - d.pace * dt - BODY.bar.back - D.lean.back, d.rolled), takes = ago(b, d.held!) < D.takes
  const { yaw, pitch, sprintLeft } = stride(b.player, { ...input, moveX: 0, moveZ: 0, sprint: false }, dt), yawOf = (v: Vec2): number => exact.atan2(-v.x, -v.z)
  const at = takes ? round(its.h, d, b.player.at, now.at) : now.at, turn = wrapAngle(yawOf(now.dir) - yawOf(was.dir)), k = takes ? 0.14 : 0
  const { fell: _f, ...rest } = b.player
  return { player: { ...rest, at, yaw: wrapAngle(yaw + turn + wrapAngle(yawOf(now.dir) - yaw) * k), pitch, sprintLeft: Math.max(sprintLeft, b.player.sprintLeft), stance: input.crouch ? 'crouch' : 'walk', inside: null, walkedMetres: b.player.walkedMetres + d.pace * dt }, walkedCells: 0 }
}
/** A tick of his way round it to its bar: clear of it on the side of the tunnel that is open, back along that, and in behind it. */
function round(h: ZoneHatch, d: DinnerNight, from: Vec2, to: Vec2): Vec2 {
  const l = inItsFrame(h, d, from), open = -(BODY.wide / 2 + PLAYER.radius), back = -BODY.bar.back - 0.35, { at, dir } = standsNow(h, d)
  const by = (along: number, off: number): Vec2 => add(at, add(scale(dir, along), scale(dinnerSide(dir), off)))
  const goal = l.along <= back + 0.05 ? to : l.off > open + 0.02 ? by(l.along, open) : by(back, open), far = distance(from, goal)
  return add(from, scale(sub(goal, from), Math.min(1, ROUND * DT / Math.max(far, 1e-6))))
}
/** Metres a second he goes round it. */
const ROUND = 7

/** On foot he goes round it, by the side it leaves open (tunnelHappens.ts `roundCart`). `was`: where he stood. */
export function roundDinner(level: BreachLevel, b: Pick<BreachState, 'rooms'>, was: Vec2, player: PlayerState): PlayerState {
  const room = zoneBelow(level, player), here = room === undefined || pushes(b) ? null : inTunnel(room, player.at), h = here === null ? undefined : room!.hatches[here.hatch]
  if (h === undefined || !hasDinner(level, room!, h)) return player
  const d = dinnerNow(b, h)
  if (d.sent !== undefined) return player
  const r = PLAYER.radius, into = (p: Vec2): boolean => { const l = inItsFrame(h, d, p); return l.along > -BODY.bar.back - r + 0.05 && l.along < BODY.long / 2 + r - 0.05 && Math.abs(l.off) < BODY.wide / 2 + r - 0.05 }
  if (!into(player.at) || into(was)) return player
  // On along its side, or, against its end, to the side that is open, as far as he would have gone.
  const { dir } = standsNow(h, d), step = distance(was, player.at), l = inItsFrame(h, d, was), goes = (player.at.x - was.x) * dir.x + (player.at.z - was.z) * dir.z, bySide = Math.abs(l.off) >= BODY.wide / 2 + r - 0.05 - 1e-6
  const aside = bySide ? add(was, scale(dir, goes)) : add(was, scale({ x: dir.z, z: -dir.x }, step))
  return { ...player, at: into(aside) ? was : aside }
}
