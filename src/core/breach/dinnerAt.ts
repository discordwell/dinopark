/** R435, the places of her dinner (data/dinner.ts): whose there is, where it stands and rolls, its lift and the trap over that, and where his hand goes on it. Apart from its rules (dinner.ts), so that the hand (usable.ts) and the picture read it without them. */
import type { BreachState, PlayerState } from '../../contract/breach.ts'
import type { LandBelow, LandPoint, LandTunnel } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { DinnerNight, HallWay, ZoneRoom } from '../../contract/room.ts'
import type { Vec3 } from '../../contract/view.ts'
import { DINNER as D } from '../data/dinner.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { LAND } from '../data/land.ts'
import { floorBelow } from '../land/place/below.ts'
import { inATunnel } from './aloft.ts'
import { nearestOnSegment, tunnelLegs, zoneBelow } from './roomPlace.ts'
import { inTunnel, tunnelMetres } from './tunnelHappens.ts'

const BODY = D.body, LIFT = D.lift

/** Whether hers stands in this passage of a hall: in the one that leads to the pen of the large hunter that is out tonight. Since 2026-12-30 a hall's passages lead to no pen; his own tunnels do (`herTunnel`). */
export function hasDinner(level: Pick<BreachLevel, 'bigOne'>, room: Pick<ZoneRoom, 'hall'>, h: HallWay): boolean {
  return room.hall !== undefined && h.own === undefined && level.bigOne?.pen === h.id && level.bigOne.species === 'tyrannosaurus' && tunnelMetres(h) >= D.least
}
/** Where hers stands and rolls: the passage, the zone it is of. */
export function dinnerHatch(level: Pick<BreachLevel, 'bigOne' | 'rooms' | 'land'>): { readonly room: ZoneRoom; readonly h: HallWay } | null {
  for (const room of level.rooms ?? []) for (const h of room.ways) if (hasDinner(level, room, h)) return { room, h }
  return herTunnel(level)
}

const hers = new WeakMap<LandBelow, { readonly room: ZoneRoom; readonly h: HallWay } | null>(), inHis = new WeakSet<HallWay>()
/** Whether that is the last stretch of his own tunnel to her pen, and no passage of a hall: narrower and lower, and he in it on the ground's own heights. */
export const inHisTunnel = (h: HallWay): boolean => inHis.has(h)
/**
 * 2026-12-31: the last stretch of his keepers' tunnel to the pen of the large hunter that is out, as such a passage is: straight on for one square before the pen's last one, to under the middle of that, or a little short of it where an iron grate
 * lies there; the lift goes up through her own ground. Null: she has none, her pen has no round door, or its tunnel comes in from behind the pen and lies nowhere under it.
 */
function herTunnel(level: Pick<BreachLevel, 'bigOne' | 'rooms' | 'land'>): { readonly room: ZoneRoom; readonly h: HallWay } | null {
  const dug = level.land?.below, big = level.bigOne, room = big?.species !== 'tyrannosaurus' ? undefined : level.rooms?.find((r) => r.pens.some((p) => p.pen === big.pen)), door = dug?.doors.find((d) => d.pen === big?.pen)
  if (dug === undefined || room === undefined || door === undefined || big === undefined) return null
  const had = hers.get(dug)
  if (had !== undefined) return had
  const arm = (cell: number): readonly LandTunnel[] => dug.tunnels.filter((t) => t.cell === cell && t.id.includes(':to:')), at = (p: LandPoint): Vec2 => ({ x: p[0], z: p[1] }), middle = dug.tunnels.find((t) => t.cell === door.cell && t.id.endsWith(':middle'))
  const its = (middle === undefined ? [] : arm(door.cell)).flatMap((last): { readonly room: ZoneRoom; readonly h: HallWay }[] => {
    const from = at(last.a), edge = at(last.b), way = scale(sub(edge, from), 1 / Math.max(1e-6, distance(from, edge))), end = { x: (middle!.a[0] + middle!.b[0]) / 2, z: (middle!.a[1] + middle!.b[1]) / 2 }
    const before = dug.tunnels.find((t) => t.cell !== door.cell && t.id.includes(':to:') && distance(at(t.b), edge) < 0.1)
    if (before === undefined) return []
    const start = at(before.a), up = D.his.back.map((m) => add(end, scale(way, m))).find((p) => dug.grates.every((g) => distance(g.at, p) > D.his.clear))
    if (up === undefined) return []
    const h: HallWay = { id: big.pen, door: { at: door.at, facing: 0, before: door.at }, mouth: start, at: add(up, scale(way, LIFT.past)) }
    return tunnelMetres(h) < D.least ? [] : [{ room, h }]
  })[0] ?? null
  if (its !== null) inHis.add(its.h)
  hers.set(dug, its)
  return its
}

/** The passage he is in with hers in it, if he is in one: a hall's, or his own tunnel by it. */
export function dinnerBy(level: BreachLevel, player: Pick<PlayerState, 'at' | 'feet' | 'underground'>): HallWay | null {
  const its = dinnerHatch(level)
  if (its === null) return null
  if (inHisTunnel(its.h)) { if (!inATunnel(level, player)) return null; const [a, b] = tunnelLegs(its.h)[0]!, off = distance(player.at, nearestOnSegment(player.at, a, add(b, scale(sub(b, a), 3 / distance(a, b))))); return off < LAND.tunnel.half + 0.3 ? its.h : null }
  const room = zoneBelow(level, player), here = room === undefined ? null : inTunnel(room, player.at)
  return here !== null && room!.ways[here.way] === its.h ? its.h : null
}
/** The floor it stands on at a place, in the world: of his own tunnel there; undefined in a hall's passage, which has the one floor of its hall. */
export const floorUnder = (level: Pick<BreachLevel, 'land'>, h: HallWay, p: Vec2): number | undefined => (inHisTunnel(h) ? floorBelow(level.land?.below, p.x, p.z) : undefined)

/** The side of the tunnel it stands and rolls on, square to the way toward the ladder: the one the rails leave open (rails.ts). */
export const dinnerSide = (dir: Vec2): Vec2 => ({ x: -dir.z, z: dir.x })
/** Round a corner it goes in a curve this wide. */
const CURVE = 1.3

/** The tunnel's middle `m` metres from its door, past the ladder too, and the way on there: round the corner in a curve. */
function middleAt(h: HallWay, m: number): { readonly at: Vec2; readonly dir: Vec2 } {
  const legs = tunnelLegs(h), way = ([a, b]: readonly [Vec2, Vec2]): Vec2 => scale(sub(b, a), 1 / Math.max(1e-9, distance(a, b))), first = legs[0]!, into = way(first), bend = distance(first[0], first[1])
  if (legs.length < 2) return { at: add(first[0], scale(into, m)), dir: into }
  const out = way(legs[1]!), corner = first[1]
  if (m <= bend - CURVE) return { at: add(first[0], scale(into, m)), dir: into }
  if (m >= bend + CURVE) return { at: add(corner, scale(out, m - bend)), dir: out }
  const t = (m - bend + CURVE) / (2 * CURVE), from = add(corner, scale(into, -CURVE)), to = add(corner, scale(out, CURVE)), k = (p: number, c: number, q: number): number => p * (1 - t) * (1 - t) + 2 * c * t * (1 - t) + q * t * t
  const d = add(scale(into, 1 - t), scale(out, t)), long = Math.max(1e-9, distance({ x: 0, z: 0 }, d))
  return { at: { x: k(from.x, corner.x, to.x), z: k(from.z, corner.z, to.z) }, dir: scale(d, 1 / long) }
}

/** Where it was left. */
export function leftAt(h: HallWay): number {
  const long = tunnelMetres(h), legs = tunnelLegs(h), bend = legs.length < 2 ? null : distance(legs[0]![0], legs[0]![1]), m = Math.max(long * D.share, long - D.before)
  return bend !== null && Math.abs(m - bend) < D.corner ? Math.min(bend + D.corner, long - BODY.long) : m
}
/** Its middle as it stands on the lift. */
export const liftMetres = (h: HallWay): number => tunnelMetres(h) + LIFT.past
export const dinnerNow = (b: Pick<BreachState, 'rooms'>, h: HallWay): DinnerNight => (b.rooms?.dinner?.pen === h.id ? b.rooms.dinner : { pen: h.id, metres: leftAt(h), pace: 0, rolled: 0 })

const smooth = (t: number): number => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }
/** A place of the line it rolls on, `m` metres along the tunnel, it having rolled so far: from the wall out to its line, along that, and in the ladder's room over to the lift. */
export function onItsLine(h: HallWay, m: number, rolled: number): { readonly at: Vec2; readonly dir: Vec2 } {
  const { at, dir } = middleAt(h, m), O = inHisTunnel(h) ? { ...D.off, lift: D.his.lift } : D.off, long = tunnelMetres(h)
  const line = O.wall + (O.rolls - O.wall) * smooth(rolled / D.fromWall), off = line + (O.lift - line) * smooth((m - (long - 1.3)) / (LIFT.past + 0.9))
  return { at: add(at, scale(dinnerSide(dir), off)), dir }
}
/** Its own middle and the way on. */
export const standsNow = (h: HallWay, d: Pick<DinnerNight, 'metres' | 'rolled'>): { readonly at: Vec2; readonly dir: Vec2 } => onItsLine(h, d.metres, d.rolled)
/** Where he walks who pushes it. */
export const pushesAt = (h: HallWay, d: Pick<DinnerNight, 'metres' | 'rolled'>): { readonly at: Vec2; readonly dir: Vec2 } => onItsLine(h, d.metres - BODY.bar.back - D.lean.back, d.rolled)
/** The middle of its bar. */
export const barOfIt = (h: HallWay, d: Pick<DinnerNight, 'metres' | 'rolled'>): { readonly at: Vec2; readonly dir: Vec2 } => { const { at, dir } = standsNow(h, d); return { at: add(at, scale(dir, -BODY.bar.back)), dir } }

/** The middle of the lift, on the tunnel's floor and, over it, of the trap it comes up by. */
export const liftAt = (h: HallWay): { readonly at: Vec2; readonly dir: Vec2 } => onItsLine(h, liftMetres(h), 99)
/** The post of the lift's lever. */
export function leverOf(h: HallWay): Vec2 {
  const { at, dir } = liftAt(h), l = LIFT.lever
  if (inHisTunnel(h)) return add(add(at, scale(dir, D.his.lever.along)), scale(dinnerSide(dir), D.his.lever.off - D.his.lift))
  return add(add(at, scale(dir, l.along)), scale(dinnerSide(dir), l.off - D.off.lift))
}
/** Whether it stands on the lift. */
export const docked = (h: HallWay, d: Pick<DinnerNight, 'metres'>): boolean => d.metres >= liftMetres(h) - 1e-6

/** In its own frame: along it, and off it to the side it rolls on. */
export function inItsFrame(h: HallWay, d: Pick<DinnerNight, 'metres' | 'rolled'>, p: Vec2): { readonly along: number; readonly off: number } {
  const { at, dir } = standsNow(h, d), v = sub(p, at), s = dinnerSide(dir)
  return { along: v.x * dir.x + v.z * dir.z, off: v.x * s.x + v.z * s.z }
}

/** What his hand finds of it from where he stands: its bar, from anywhere by it; the bar he has hold of; or, with it on the lift, the lever. Heights over the tunnel's floor. */
export function dinnerAt(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms'>): { readonly part: 'bar' | 'lever'; readonly held: boolean; readonly at: Vec3 } | null {
  const h = b.rooms === undefined ? null : dinnerBy(level, b.player)
  if (h === null) return null
  const d = dinnerNow(b, h), you = b.player.at
  if (d.sent !== undefined) return null
  if (docked(h, d)) {
    const p = leverOf(h)
    return distance(p, you) <= D.reach + 0.55 ? { part: 'lever', held: (d.pull ?? 0) > 0, at: { x: p.x, y: LIFT.lever.y, z: p.z } } : null
  }
  if (d.held !== undefined) { const { at } = barOfIt(h, d); return { part: 'bar', held: true, at: { x: at.x, y: BODY.bar.y, z: at.z } } }
  const { along, off } = inItsFrame(h, d, you), end = -BODY.bar.back, on = { along: Math.max(end, Math.min(BODY.long / 2, along)), off: Math.max(-BODY.wide / 2, Math.min(BODY.wide / 2, off)) }
  if (distance({ x: along, z: off }, { x: on.along, z: on.off }) > D.reach) return null
  // By the bar his hand goes to that; from farther on, to the nearest of its edge.
  const { at, dir } = standsNow(h, d), s = dinnerSide(dir), byBar = along < end + 0.8, to = byBar ? { along: end, off: 0 } : on, p = add(at, add(scale(dir, to.along), scale(s, to.off)))
  return { part: 'bar', held: false, at: { x: p.x, y: byBar ? BODY.bar.y : BODY.deck + 0.12, z: p.z } }
}
