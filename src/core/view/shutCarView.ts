/**
 * R430 in the night's frame: the door of a car that does not go as he pulls it to, what they leave on its glass, how the car rocks under them with him in it, and how the two that look in hold their heads
 * (rules: journey/shutCar.ts, journey/atTheGlass.ts; numbers: data/shutCar.ts).
 */
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { AtGlass, JeepEvent, JeepNight, RoadLevel } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, OverView, SoundCue, Vec3 } from '../../contract/view.ts'
import { JEEP } from '../data/journey.ts'
import { SHUT_CAR as S } from '../data/shutCar.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { topAt } from '../ground/world.ts'
import { atCar } from '../journey/atTheGlass.ts'
import { onJeep, seatedShare } from '../journey/jeep.ts'
import { doorShare, goesNoMore, standsOpen } from '../journey/shutCar.ts'
import { entity, v3 } from './parkPlan.ts'

const facingOf = (yaw: number): number => exact.atan2(-exact.sin(yaw), -exact.cos(yaw))
const secondsSince = (b: Pick<BreachState, 'tick'>, t: number): number => ((b.tick as number) - t) / TICK_HZ

/** How a car leans that somebody stands on or has knocked against: its nose up, and over to its right, radians. */
interface Tips { readonly tilt: number; readonly roll: number }
const LEVEL: Tips = { tilt: 0, roll: 0 }
export function tipsOf(b: Pick<BreachState, 'tick'>, n: JeepNight): Tips {
  const R = S.rocks, t = n.rocked === undefined ? Infinity : secondsSince(b, n.rocked.at as number), left = Math.max(0, 1 - t / R.stills), swings = left === 0 ? 0 : n.rocked!.hard * exact.sin(2 * Math.PI * R.hz * t) * left * left
  const on = n.looks === undefined ? 0 : (atCar(b, n.looks, 1)?.up ?? 0)
  return swings === 0 && on === 0 ? LEVEL : { tilt: -R.down * on - 0.35 * R.roll * swings, roll: R.roll * swings }
}
/** The same lean as something turned `off` from the way the car points has it. */
const turnedBy = ({ tilt, roll }: Tips, off: number): Tips => ({ tilt: tilt * exact.cos(off) + roll * exact.sin(off), roll: roll * exact.cos(off) - tilt * exact.sin(off) })
/** Where a point of the car is with that: metres ahead of its middle, to its right, and over the ground it stands on. */
export function inTheCar(level: BreachLevel, n: JeepNight, tips: Tips, p: { readonly ahead: number; readonly right: number; readonly high: number }): Vec3 {
  const at = onJeep(n, { ahead: p.ahead - p.high * tips.tilt, right: p.right + p.high * tips.roll })
  return v3(at.x, topAt(level, n.at) + p.high + p.ahead * tips.tilt - p.right * tips.roll, at.z)
}
/** An entity of the car itself, or a piece of it, leant with it. */
export const leans = (e: EntityView, tips: Tips, off = 0): EntityView => { if (tips === LEVEL) return e; const t = turnedBy(tips, off); return { ...e, tilt: (e.tilt ?? 0) + t.tilt, roll: (e.roll ?? 0) + t.roll } }

/** How his own head goes with it: `turn` is how far to the left of the way it points he looks. */
export function headTips(b: BreachState): { readonly pitch: number; readonly roll: number } {
  const s = b.player.jeep, n = s === undefined ? undefined : b.jeeps?.[s.id]
  if (s === undefined || n === undefined) return { pitch: 0, roll: 0 }
  const t = tipsOf(b, n), k = seatedShare(b, s), by = turnedBy(t, b.player.yaw - n.yaw)
  // The camera's own roll is to its left.
  return { pitch: k * by.tilt, roll: -k * by.roll }
}

/** The hinge of its door, how far that stands open, radians, and the plane of its glass (src/assets/looks/brochure/journey/jeep.ts `door`). */
const LEAF = { ahead: 0.684, right: -0.877, high: 0.876, open: 1.407, /** How far outside the middle of it what is on its glass lies. */ outside: 0.023 } as const
/** Whether the door beside him is drawn as a piece of its own: from the seat of one that does not go, and from outside where there is something on its glass. */
export const isApart = (road: Pick<RoadLevel, 'jeeps'>, n: JeepNight, id: number, within: boolean): boolean =>
  within ? goesNoMore(n) || standsOpen(road, n, id) : goesNoMore(n) && n.struck < JEEP.smash.blows - 2 && (n.breath !== undefined || n.streak !== undefined || n.broken !== undefined)

export function shutCarEntities(level: BreachLevel, b: BreachState, n: JeepNight, id: number, within: boolean): EntityView[] {
  if (level.road === undefined || !isApart(level.road, n, id, within)) return []
  const tips = tipsOf(b, n), k = b.player.jeep === undefined ? 0 : doorShare(n), sways = k === 0 && n.comes === true ? S.sways.by * (0.5 + 0.5 * exact.sin((2 * Math.PI * (b.tick as number)) / (TICK_HZ * S.sways.every))) : 0, off = Math.PI / 2 - LEAF.open * (1 - k * k * (3 - 2 * k)) + sways, glass = n.broken !== undefined ? 2 : n.looks?.found !== undefined && secondsSince(b, n.looks.found as number) >= S.found.cracks ? 1 : 0
  const out = [leans(entity(`jeep:door:${id}`, 'jeep.door', inTheCar(level, n, tips, LEAF), { facing: facingOf(n.yaw) + off, variant: glass }), tips, off)]
  if (n.broken !== undefined) return out
  // On the outside of the glass, wherever the door stands: along it from its hinge.
  const [s, c] = [exact.sin(off), exact.cos(off)], on = (key: string, ahead: number, high: number, variant: number): void => {
    const u = LEAF.ahead - ahead, z = LEAF.outside
    out.push(leans(entity(`jeep:${key}:${id}`, 'jeep.part', inTheCar(level, n, tips, { ahead: LEAF.ahead - u * s + z * c, right: LEAF.right - u * c - z * s, high }), { facing: facingOf(n.yaw) + off, variant }), tips, off))
  }
  // A breath comes in half a second, and the rain takes it by and by, as it takes the streak.
  const W = S.washed
  n.breath?.forEach((x, i) => { const t = secondsSince(b, x.at as number); if (t < W.breath[2]) on(`breath:${i}`, x.ahead, 1.47 + 0.05 * (i % 2), t < 0.18 ? 5 : t < 0.42 ? 6 : t < W.breath[0] ? 7 : t < W.breath[1] ? 6 : 5) })
  const drawn = n.streak === undefined ? 0 : Math.round(n.streak.share * 7), washed = n.streak === undefined ? 0 : Math.floor(7 * Math.max(0, (secondsSince(b, n.streak.at as number) - W.streak[0]) / (W.streak[1] - W.streak[0])))
  for (let i = washed; i < drawn; i++) on(`streak:${i}`, -0.42 + i * 0.142, 1.335 + 0.05 * exact.sin(i * 1.15), 8 + (i % 3))
  return out
}

/** How the ones at the car hold their heads, by their entity's key. */
export function glassHeads(level: BreachLevel, b: BreachState, you: Vec3): ReadonlyMap<string, OverView> {
  const out = new Map<string, OverView>(), n = b.jeeps?.find((x) => x.looks !== undefined)
  if (n?.looks === undefined) return out
  const l: AtGlass = n.looks, ground = topAt(level, n.at)
  l.who.forEach((id, i) => {
    const a = b.actors[id as number], p = a === undefined || a.mode === 'dead' ? null : atCar(b, l, i)
    if (p?.eye === undefined || a === undefined || !closeBy(n, a, p)) return
    const at = onJeep(n, p.eye), eye = v3(at.x, ground + p.eye.high, at.z), yaw = n.yaw + p.eye.yaw, c = exact.cos(p.eye.pitch)
    const d = v3(you.x - eye.x, you.y - eye.y, you.z - eye.z), far = Math.sqrt(d.x * d.x + d.y * d.y + d.z * d.z) || 1
    // He stirred: both its eyes are on him.
    const nose = p.stares ? v3(d.x / far, d.y / far, d.z / far) : v3(-exact.sin(yaw) * c, -exact.sin(p.eye.pitch), -exact.cos(yaw) * c)
    out.set(`actor:${a.id}`, { eye, side: p.stares ? 0 : p.eye.side, nose, crown: v3(-nose.x * nose.y, 1 - nose.y * nose.y, -nose.z * nose.y), gape: p.gape, bend: Math.max(0, Math.min(1, (1.56 - (p.eye.high - S.bonnet * p.up)) / 1.1)) })
  })
  return out
}
/** Its body is where the scene has it, so that its neck reaches. */
const closeBy = (n: JeepNight, a: Actor, p: { readonly ahead: number; readonly right: number }): boolean => { const q = onJeep(n, p); return exact.hypot2(q.x - a.at.x, q.z - a.at.z) < 0.8 }

/** What of it is heard, and how loud. */
export const SHUT_CAR_HEARD = {
  groans: ['jeep.groans', 1],
  shuts: ['jeep.shuts', 1], clicks: ['jeep.clicks', 0.8], grips: ['jeep.grips', 0.7], mounts: ['jeep.mounts', 1], treads: ['jeep.treads', 0.8], dismounts: ['jeep.springs', 0.9], claws: ['jeep.claws', 0.9], fogs: ['jeep.fogs', 0.9], cracks: ['pane.struck', 1], breaks: ['pane.gone', 0.9],
} as const satisfies Partial<Readonly<Record<JeepEvent['what'], readonly [SoundCue['sound'], number]>>>
/** Whether it is dulled in there by steel and glass. */
export const isBehindGlass = (b: Pick<BreachState, 'player' | 'jeeps'>): boolean => { const s = b.player.jeep, n = s === undefined ? undefined : b.jeeps?.[s.id]; return n !== undefined && goesNoMore(n) && doorShare(n) >= 1 && n.broken === undefined && n.struck < JEEP.smash.blows - 2 }
