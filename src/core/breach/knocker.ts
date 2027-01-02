/**
 * R389, 357 (playtest far-8, 11:41 to 11:48: "Three knocks on a pipe, ahead, and then behind: whoever KNOCKED: never found. I think of Okafor"): the halls' own. The last of the three knocks (tunnelHappens.ts `knock`)
 * comes out of a pipe with a wheel on it that stands against the wall where they were heard behind him. Whoever goes back to it can knock himself, and whoever is alive in it answers, once a night. Where he has not, the
 * three knocks come again in the hall of each later area, soon after he has come into it, from the pipe that stands there on its wall, until he has: it is the one time in the night that it was right to follow.
 *
 * WHO IT IS (384, far-8: "The flare again: somebody is ahead of me, I want to believe it"; a flare just lit with two rounds by it, a lantern burning on the hand truck, a net half mended with the needle in it): the one
 * of his men who is near in this area (hits.ts `manNear`), the same who comes when he is taken by the arm. He has gone before him all night and left him lights. He has put his lamp down by the pipe, and says, out loud
 * and from there, what he said at the roll call: "Marsh, with you." It is told nowhere but by that. Where he has fallen here, or nobody of his lives, there is no lamp, and to his knocks one comes back, late, and no more.
 *
 * 646 (2026-12-27; playtest day-6, who knocked: "MARSH, WITH YOU: best moment of the night"; far-11, in the third hall with them, three metres before the pipe: "my hand does not rise. 12 s, sorry for it"): the pipe waits for him.
 * In a hall his hand goes to it from the first knocks on, for as long as he is there, and from as far off as he stands looking at it; and it stands where most of the doors have it in sight, the lamp hung on it at a man's height.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { MemberId } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import type { Vec3 } from '../../contract/view.ts'
import { LAND } from '../data/land.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import { KNOCKER as K } from '../data/unasked.ts'
import { TICK_HZ } from '../data/scale.ts'
import { rayHit } from '../geom/shapes.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { furnitureBoxes, furnitureOf, rightOf, sidesOf } from './roomFurniture.ts'
import { clearBelow, hallBoxes, hallPoint, wayOf, inTheRoom, panelBox, tunnelLegs } from './roomPlace.ts'
import { alongTunnel, hisTunnelHere, thingsIn } from './tunnelHappens.ts'

type Below = Pick<BreachState, 'player' | 'rooms' | 'tick' | 'pipe'>
export interface PipePlace { readonly at: Vec2; readonly front: Vec2 }

/** The pipe of an area's hall, once in it: on a bare stretch of its wall that he can stand before, clear of its doors, its terminal and what else is his to do there. `late`: how many areas he has behind him. */
export function withHallPipe(level: BreachLevel, late: number): BreachLevel {
  if (late < 1 || level.road !== undefined) return level
  const zone = (level.rooms ?? []).findIndex((r) => r.hall !== undefined)
  if (zone < 0) return level
  const at = onItsWall(level.rooms![zone]!, level.unasked?.zone === zone ? level.unasked.at : null)
  return at === null ? level : { ...level, hallPipe: { ...at, zone } }
}
/** From how many of a hall's doors, a step inside them, nothing that stands on its floor is before a place on its wall, however low it may be. */
export function doorsThatSee(room: ZoneRoom, { at, front }: PipePlace): number {
  const p = add(at, scale(front, 0.3)), stands = [...hallBoxes(room), ...furnitureBoxes(room), panelBox(room)]
  return room.ways.filter((h) => {
    const [a, b] = tunnelLegs(h)[0]!, from = add(a, scale(sub(a, b), 1.5 / Math.max(1e-6, distance(a, b)))), way = sub(p, from)
    return stands.every(({ min, max }) => rayHit({ kind: 'box', min, max }, from, way, 1) === null)
  }).length
}
/** To be in sight of all a hall's doors weighs as it did when it had so many. */
const SEEN_OF = 5
function onItsWall(room: ZoneRoom, other: Vec2 | null): PipePlace | null {
  const { at } = room.room, H = K.hall, things = furnitureOf(room), drawn = (H.drawn as Partial<Record<string, readonly (Vec2 & { readonly r: number })[]>>)[room.hall!] ?? []
  let best: (PipePlace & { readonly off: number }) | null = null
  for (const { name, o, reach, long } of sidesOf(room)) {
    const along = rightOf(o)
    for (let s = 1.2 - long; s <= long - 1.2; s += 0.4) {
      // Nothing hangs there or stands before it, and nothing is painted on it.
      if (things.some((f) => f.wall === name && s > f.from - H.clear && s < f.to + H.clear)) continue
      const p = add(at, add(scale(o, reach - H.off), scale(along, s)))
      if (drawn.some((d) => distance(hallPoint(room, d), p) < d.r)) continue
      const before = (out: number, by = 0): Vec2 => add(add(p, scale(o, -out)), scale(along, by))
      if (![before(0.5), before(0.5, 0.45), before(0.5, -0.45), before(1), before(1.5)].every((q) => clearBelow(room, q))) continue
      if (room.ways.some((h) => distance(h.mouth, p) < H.door) || distance(room.lever.at, p) < H.terminal || (other !== null && distance(other, p) < H.other)) continue
      // Not far from the terminal, which he comes for, and in sight from the doors.
      const place = { at: p, front: scale(o, -1) }, off = Math.abs(distance(room.lever.at, p) - H.best) - (H.sight * SEEN_OF * doorsThatSee(room, place)) / room.ways.length
      if (best === null || off < best.off - 1e-6) best = { ...place, off }
    }
  }
  return best === null ? null : { at: best.at, front: best.front }
}

/** Where the pipe stands that he is with, its back to the wall, and the way its front looks (a step); seconds since the first knock, null: not yet; whether it is a hall's. Null: there is none here. */
export function pipeIn(level: BreachLevel, b: Below): (PipePlace & { readonly since: number | null; readonly hall: boolean; /** The height of the floor of his own tunnel. Absent: it is a hall's or its passage's. */ readonly floor?: number | undefined }) | null {
  const h = wayOf(level, b.player.underground), hatch = b.rooms?.below?.at, his = hisTunnelHere(level, b), knocked = his?.things.find((x) => x.what === 'knock')
  // In a tunnel of his own it stands behind him by its wall, as in a hall's passage.
  if (his !== null && knocked !== undefined) {
    const on = alongTunnel(his.h, knocked.metres - (knocked.out ? 1 : -1) * K.behind), side = { x: -on.dir.z, z: on.dir.x }
    return { at: add(on.at, scale(side, K.off - (ROOM_ART.tunnel.wide / 2 - LAND.tunnel.half))), front: scale(side, -1), since: knocked.for, hall: false, floor: his.floor }
  }
  if (h === null) return null
  const room = level.rooms![h.zone]!, tunnel = hatch === undefined ? undefined : room.ways[hatch], t = tunnel === undefined ? undefined : thingsIn(b, hatch!).find((x) => x.what === 'knock')
  // Once he has been answered elsewhere nobody knocks in a hall any more.
  const p = level.hallPipe?.zone !== h.zone || b.pipe?.away === true ? undefined : level.hallPipe
  // One that waits for him down a tunnel whose door stands open behind him does not take the hall's from him.
  if (tunnel !== undefined && t !== undefined && !(p !== undefined && t.for === null && inTheRoom(room, b.player.at))) {
    const on = alongTunnel(tunnel, t.metres - (t.out ? 1 : -1) * K.behind), side = { x: -on.dir.z, z: on.dir.x }
    return { at: add(on.at, scale(side, K.off)), front: scale(side, -1), since: t.for, hall: false }
  }
  if (p === undefined) return null
  const came = b.rooms!.zones[h.zone]!.enteredAt, since = came === undefined ? null : (b.tick - came) / TICK_HZ - K.hall.after
  return { at: p.at, front: p.front, since: since !== null && since < 0 ? null : since, hall: true }
}

/** The pipe his hand may go to, once it has been heard, in a tunnel to its end, and while he has not knocked: from K.reach off whichever way he looks (K.round), from K.looks where he looks at it (usable.ts); null: not. */
export function pipeAt(level: BreachLevel, b: Below): Vec3 | null {
  const pipe = pipeIn(level, b)
  if (pipe === null || pipe.since === null || pipe.since < (pipe.hall ? K.hall.heard : K.after) || b.pipe !== undefined || distance(pipe.at, b.player.at) > K.looks) return null
  const p = add(pipe.at, scale(pipe.front, 0.24))
  return { x: p.x, y: K.high + (pipe.floor ?? 0), z: p.z }
}

/** He knocks: three times, with what he has in his hand. `near`: who of his men is; undefined: none. */
export function knocks(b: BreachState, near: MemberId | undefined, events: GameEvent[]): BreachState {
  const by = near === undefined ? null : (near as number)
  events.push({ kind: 'pipeKnocked', at: b.player.at, by })
  return { ...b, pipe: { at: b.tick, by } }
}
