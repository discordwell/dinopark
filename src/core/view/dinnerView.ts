/** R435: her dinner as it is seen and heard (src/core/breach/dinner.ts): the trolley and its lift in the tunnel, the trap it comes up by in her pen, and she who comes to it, over him. */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { DinnerNight, HallWay, ZoneRoom } from '../../contract/room.ts'
import type { EntityView, OpeningMoment, Vec3 } from '../../contract/view.ts'
import { isAtIt } from '../breach/dinner.ts'
import { barOfIt, dinnerHatch, dinnerNow, docked, floorUnder, hasDinner, inHisTunnel, leverOf, liftAt, standsNow } from '../breach/dinnerAt.ts'
import { inATunnel, underGround } from '../breach/aloft.ts'
import { LAND } from '../data/land.ts'
import { depthUnder } from '../breach/roomPlace.ts'
import { DINNER as D } from '../data/dinner.ts'
import { WARNING } from '../data/look.ts'
import { ROOM } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { bigOneWalks } from '../breach/animals/bigOneNight.ts'
import { entity, v3 } from './parkPlan.ts'

const FLOOR_Y = -ROOM.floorDepthMetres
/** The pieces of keeper.dinner: the trolley with all of it on, half of it, and what is left; the lift's frame, its platform, its lever; and the trap in her pen. */
export const DINNER_PIECE = { whole: 0, half: 1, bones: 2, frame: 3, platform: 4, lever: 5, trap: 6, lowFrame: 7, lowTrap: 8 } as const
/** An entity's facing that lays its local +X along `dir`; its +Z is then toward the wall it stands by. */
const spanAlong = (dir: Vec2): number => exact.atan2(-dir.z, dir.x)
const smooth = (t: number): number => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }

/** How far up the lift is, 0 to 1. */
const upNow = (b: Pick<BreachState, 'tick'>, d: Pick<DinnerNight, 'sent'>): number => (d.sent === undefined ? 0 : smooth((b.tick - d.sent) / TICK_HZ / D.lift.rises))
/** What is left of it. */
const left = (d: Pick<DinnerNight, 'ate' | 'eaten'>): number => (d.eaten !== undefined || (d.ate ?? 0) > D.her.eats * 0.8 ? DINNER_PIECE.bones : (d.ate ?? 0) > D.her.eats * 0.35 ? DINNER_PIECE.half : DINNER_PIECE.whole)

/** What stands of it in the passage of a hall, on its floor. */
export function dinnerThings(level: BreachLevel, b: BreachState, room: ZoneRoom, key: string): EntityView[] {
  const h = room.ways.find((x) => hasDinner(level, room, x))
  return h === undefined ? [] : below(b, h, key, () => FLOOR_Y, DINNER_PIECE.frame)
}
/** And in his own tunnel to her pen, while he is down there. */
export function dinnerInTunnel(level: BreachLevel, b: BreachState): EntityView[] {
  const its = b.rooms === undefined || !inATunnel(level, b.player) ? null : dinnerHatch(level)
  return its === null || !inHisTunnel(its.h) || distance(liftAt(its.h).at, b.player.at) > 60 ? [] : below(b, its.h, 'dinner:his', (p) => floorUnder(level, its.h, p) ?? 0, DINNER_PIECE.lowFrame)
}
function below(b: BreachState, h: HallWay, key: string, floor: (p: Vec2) => number, frame: number): EntityView[] {
  const d = dinnerNow(b, h), up = upNow(b, d), lift = liftAt(h), facing = spanAlong(lift.dir), lever = leverOf(h), FLOOR = floor(lift.at), y = FLOOR + up * D.lift.high, pulled = d.sent !== undefined ? 1 : Math.min(1, (d.pull ?? 0) / D.lift.pull)
  const out = [
    entity(`${key}:dinner:frame`, 'keeper.dinner', v3(lift.at.x, FLOOR, lift.at.z), { facing, variant: frame, clip: 'hold', clipTime: Math.min(1, up * 3) * (up < 1 ? 1 : 0) }),
    entity(`${key}:dinner:lever`, 'keeper.dinner', v3(lever.x, floor(lever), lever.z), { facing, variant: DINNER_PIECE.lever, clip: 'hold', clipTime: pulled }),
  ]
  if (up < 1) {
    const { at, dir } = standsNow(h, d)
    out.push(entity(`${key}:dinner:platform`, 'keeper.dinner', v3(lift.at.x, y, lift.at.z), { facing, variant: DINNER_PIECE.platform, clip: 'hold', clipTime: 0 }))
    out.push(entity(`${key}:dinner`, 'keeper.dinner', v3(at.x, d.sent === undefined ? floor(at) + (docked(h, d) ? 0.04 : 0) : y + 0.04, at.z), { facing: spanAlong(dir), variant: left(d), clip: 'hold', clipTime: d.rolled }))
  }
  return out
}

/** The trap beside the hatch in her pen, shut or with her dinner come up in it. `near`: from no farther than this. */
export function dinnerAbove(level: BreachLevel, b: BreachState, near = 70): EntityView[] {
  const its = b.rooms === undefined ? null : dinnerHatch(level)
  if (its === null) return []
  const { at, dir } = liftAt(its.h)
  if (distance(at, b.player.at) > near) return []
  const d = dinnerNow(b, its.h), up = upNow(b, d), y = groundAt(level, at), facing = spanAlong(dir), out = [entity('dinner:trap', 'keeper.dinner', v3(at.x, y, at.z), { facing, variant: inHisTunnel(its.h) ? DINNER_PIECE.lowTrap : DINNER_PIECE.trap, clip: 'hold', clipTime: smooth(up * 2 - 1) })]
  // It comes up through it at the last.
  if (up > 0.55) for (const [name, variant, high] of [['platform', DINNER_PIECE.platform, -0.06], ['trolley', left(d), 0.02]] as const) out.push(entity(`dinner:${name}`, 'keeper.dinner', v3(at.x, y + high - (1 - up) * 2.4, at.z), { facing, variant, clip: 'hold', clipTime: d.rolled }))
  return out
}

/** How far to each side of its middle his hands are: on the bright part of the bar, between the arms that carry it. */
const BRIGHT = 0.09
/** Where his two hands are on its bar, and how far they have hold of it. */
export function dinnerHands(level: BreachLevel, b: BreachState): { readonly left: Vec3; readonly right: Vec3; readonly share: number; readonly key: false; readonly half: number } | null {
  const its = b.rooms?.dinner?.held === undefined ? null : dinnerHatch(level)
  if (its === null) return null
  const d = b.rooms!.dinner!, { at, dir } = barOfIt(its.h as HallWay, d), y = (floorUnder(level, its.h, at) ?? FLOOR_Y - depthUnder(level, its.room)) + D.body.bar.y, on = (side: number): Vec3 => v3(at.x - dir.z * side, y, at.z + dir.x * side)
  return { left: on(-BRIGHT), right: on(BRIGHT), share: Math.max(0, Math.min(1, ((b.tick - d.held!) / TICK_HZ - D.takes * 0.6) / (D.takes * 0.4))), key: false, half: 0.028 }
}

/** His eye as he pushes it: lower, his weight on the bar, and what the wheels give it on the sleepers of the floor. */
export function dinnerEye(b: BreachState, eye: Vec3): Vec3 {
  const d = b.rooms?.dinner
  if (d?.held === undefined) return eye
  const on = smooth((b.tick - d.held) / TICK_HZ / D.takes), at = (2 * Math.PI * d.rolled) / D.squeaks
  return { ...eye, y: eye.y - D.lean.down * on + 0.014 * Math.min(1, d.pace) * exact.sin(at) }
}

/** What goes on sounding of it, each once: the chain it goes up by; her tread over him as she comes to it, and as she has done; and she at it, through the ground or beside him. */
export function dinnerMoments(level: BreachLevel, b: BreachState, seconds: number): OpeningMoment[] {
  const d = b.rooms?.dinner, its = d?.sent === undefined ? null : dinnerHatch(level), out: OpeningMoment[] = []
  if (d === undefined || its === null) return out
  const { at } = liftAt(its.h), under = underGround(level, b.player), deep = b.player.underground !== null ? ROOM.floorDepthMetres : LAND.tunnel.high, over = under ? { over: deep } : {}, since = (b.tick - d.sent!) / TICK_HZ, you = b.player.at
  const every = (key: string, period: number, cue: () => OpeningMoment['cue']): void => { const n = Math.floor(seconds / period); if (seconds - n * period < WARNING.momentWindow) out.push({ key: `dinner:${key}:${n}`, cue: cue() }) }
  if (since < D.lift.rises && distance(at, you) < 40) every('chain', 0.62, () => ({ sound: 'lift.lowers', at: v3(at.x, under ? FLOOR_Y + 2.6 : groundAt(level, at), at.z), volume: 0.7 }))
  const h = b.headline, y = under ? 0 : groundAt(level, h.at)
  // Under the ground her tread is heard from where she truly is, coming.
  if (under && h.phase === 'called' && h.hunt?.leg === 'dines' && h.hunt.until === undefined && bigOneWalks(h, b.tick) && distance(h.at, you) < HEARD.tread) every('tread', 1.25, () => ({ sound: 'over.looks', at: v3(h.at.x, 0, h.at.z), volume: 1, over: deep }))
  if (isAtIt(b) && distance(at, you) < HEARD.eats) every('eats', 3.5, () => ({ sound: 'dinner.eats', at: v3(at.x, under ? 0 : y + 0.8, at.z), volume: under ? 0.9 : 1, ...over }))
  return out
}
/** So far off she is heard, metres. */
const HEARD = { tread: 75, eats: 60 } as const
