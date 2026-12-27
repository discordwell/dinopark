/**
 * R384: where the rails of a long tunnel lie, and where its trolley stands on them (trolley.ts moves it). Apart from that, for what the hand asks (usable.ts) and the view: this knows of no animal and no
 * room's night. With the two in one file the hand's rule reached the whole view, and the island's page ended as it opened ("Cannot access ... before initialization", bin/save-check.sh, 2026-12-26).
 */
import type { BreachState, FirstPersonInput } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PenId } from '../../contract/ids.ts'
import type { TrolleyNight, ZoneHatch, ZoneRoom } from '../../contract/room.ts'
import { TROLLEY as T, TROLLEY_BODY as BODY } from '../data/trolley.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { hatchOfPen, tunnelLegs, zoneBelow } from './roomPlace.ts'
import { inTunnel, tunnelMetres } from './tunnelHappens.ts'

const EPS = 1e-9

/** Whether a tunnel is one of those it has rails in: on the island's night alone. */
export const railed = (room: Pick<ZoneRoom, 'hall'>, h: ZoneHatch): boolean => room.hall !== undefined && h.own === undefined && tunnelMetres(h) >= T.least
/**
 * From where to where along a tunnel its rails lie. Not round a corner a few steps from the door or from the ladder: a door in the side of the tunnel's end has its corner straight before it,
 * and what stood on rails there stood in the way in.
 */
export function railSpan(h: ZoneHatch): readonly [door: number, ladder: number] {
  const [first, second] = tunnelLegs(h).map(([a, b]) => distance(a, b)), long = tunnelMetres(h), { door, ladder, short } = T.ends
  return [second !== undefined && first! < short ? first! + door : door, second !== undefined && second < short ? first! - door : long - ladder]
}
/** How far the trolley's middle can go along them. */
export const railEnds = (h: ZoneHatch): readonly [door: number, ladder: number] => { const [from, to] = railSpan(h); return [from + BODY.long / 2, to - BODY.long / 2] }

/** The side of the tunnel the rails lie to, square to the way `dir` toward the ladder. */
export const railSide = (dir: Vec2): Vec2 => ({ x: dir.z, z: -dir.x })
interface Corner { readonly metres: number; readonly at: Vec2; readonly into: Vec2; readonly out: Vec2; readonly radius: number }
/** The corner its rails go round, if they do. */
export function cornerOf(h: ZoneHatch): Corner | null {
  const c = bendOf(h), [from, to] = railSpan(h)
  return c !== null && c.metres > from && c.metres < to ? c : null
}
/** The corner of a tunnel that has one: how far along it, its two ways, and the radius of the tunnel's own middle round it, that the rails' be T.radius. */
function bendOf(h: ZoneHatch): Corner | null {
  const legs = tunnelLegs(h)
  if (legs.length < 2) return null
  const way = ([a, b]: readonly [Vec2, Vec2]): Vec2 => scale(sub(b, a), 1 / Math.max(EPS, distance(a, b))), into = way(legs[0]!), out = way(legs[1]!)
  const toRails = out.x * railSide(into).x + out.z * railSide(into).z > 0 ? 1 : -1
  return { metres: distance(legs[0]![0], legs[0]![1]), at: legs[0]![1], into, out, radius: T.radius + toRails * T.off }
}

/** The middle of the rails `metres` along a tunnel from its door, and the way toward its ladder there: round the corner in a curve. */
export function railAt(h: ZoneHatch, metres: number): { readonly at: Vec2; readonly dir: Vec2 } {
  const c = bendOf(h), off = (p: Vec2, dir: Vec2): { at: Vec2; dir: Vec2 } => ({ at: add(p, scale(railSide(dir), T.off)), dir })
  if (c === null) { const [a, b] = tunnelLegs(h)[0]!, dir = scale(sub(b, a), 1 / Math.max(EPS, distance(a, b))); return off(add(a, scale(dir, metres)), dir) }
  const R = c.radius
  if (metres <= c.metres - R) return off(add(c.at, scale(c.into, metres - c.metres)), c.into)
  if (metres >= c.metres + R) return off(add(c.at, scale(c.out, metres - c.metres)), c.out)
  const a = ((metres - c.metres + R) / (2 * R)) * (Math.PI / 2), [s, k] = [exact.sin(a), exact.cos(a)], middle = add(c.at, scale(sub(c.out, c.into), R))
  return off(add(middle, add(scale(c.out, -R * k), scale(c.into, R * s))), { x: c.into.x * k + c.out.x * s, z: c.into.z * k + c.out.z * s })
}

/** The one in the tunnel under `pen`, if one stands there. */
export const trolleyOf = (b: Pick<BreachState, 'rooms'>, pen: PenId): TrolleyNight | undefined => b.rooms?.trolleys?.find((t) => t.pen === pen)
/** The one he rides. */
export const ridden = (b: Pick<BreachState, 'rooms'>): TrolleyNight | undefined => (b.rooms?.ride === undefined ? undefined : trolleyOf(b, b.rooms.ride.pen))

/** What E would do at a trolley where he stands: nothing out of reach; and where his hand goes. */
export function trolleyAt(level: BreachLevel, b: Pick<BreachState, 'rooms' | 'player' | 'tick'>): { readonly pen: PenId; readonly does: 'takes' | 'leaves'; readonly at: Vec2; readonly high: number } | null {
  const his = ridden(b), room = zoneBelow(level, b.player)
  if (room === undefined || b.rooms?.trolleys === undefined) return null
  if (his !== undefined) return { pen: his.pen, does: 'leaves', at: railAt(hatchOfPen(level, his.pen)!.at, his.metres + his.way * BODY.bar.x).at, high: BODY.bar.y }
  const here = inTunnel(room, b.player.at), h = here === null ? undefined : room.hatches[here.hatch], t = h === undefined ? undefined : trolleyOf(b, h.pen)
  // One that rolls by itself nobody gets on.
  if (here === null || h === undefined || t === undefined || t.pace > T.pace.stands) return null
  const from = here.metres < t.metres ? -1 : 1, end = t.metres + from * (BODY.long / 2)
  if (Math.abs(here.metres - end) > T.reach && Math.abs(here.metres - t.metres) > BODY.long / 2) return null
  // The bar stands over the end it is set for: from the other he reaches to where it will be.
  return { pen: t.pen, does: 'takes', at: railAt(h, t.metres + from * Math.abs(BODY.bar.x)).at, high: BODY.bar.y }
}

/** On it both his hands are on the bar: no gun, no paper, and his feet are its own. */
export const rideInput = (b: Pick<BreachState, 'rooms'>, input: FirstPersonInput): FirstPersonInput =>
  b.rooms?.ride === undefined ? input : { ...input, moveX: 0, sprint: false, fire: false, aim: false, open: false, swap: false, map: false }
