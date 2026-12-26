/**
 * R389, 357 (playtest far-8, 11:41 to 11:48: "Three knocks on a pipe, ahead, and then behind: whoever KNOCKED: never found. I think of Okafor"): the halls' own. The last of the three knocks (tunnelHappens.ts `knock`)
 * comes out of a pipe with a wheel on it that stands against the wall where they were heard behind him. Whoever goes back to it can knock himself, and whoever is alive in it answers, once a night.
 *
 * WHO IT IS (384, far-8: "The flare again: somebody is ahead of me, I want to believe it"; a flare just lit with two rounds by it, a lantern burning on the hand truck, a net half mended with the needle in it): the one
 * of his men who is near in this area (hits.ts `manNear`), the same who comes when he is taken by the arm. He has gone before him all night and left him lights. He has put his lamp down by the pipe, and says who he is by
 * the recorded line of those who are left ("Marsh. Still here."). It is told nowhere but by that. Where he has fallen here, or nobody of his lives, there is no lamp, and it is no man that knocks.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { MemberId } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Vec3 } from '../../contract/view.ts'
import { KNOCKER as K } from '../data/unasked.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { hasSpoken } from './menHeard.ts'
import { hatchOfPen } from './roomPlace.ts'
import { alongTunnel, thingsIn } from './tunnelHappens.ts'

/** Where the pipe stands in the tunnel he is in, its back to the wall, and the way its front looks (a step); null: nobody knocks in this one. */
export function pipeIn(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'tick'>): { readonly at: Vec2; readonly front: Vec2; readonly since: number | null } | null {
  const h = hatchOfPen(level, b.player.underground), hatch = b.rooms?.below?.at
  if (h === null || hatch === undefined) return null
  const room = level.rooms![h.zone]!, tunnel = room.hatches[hatch], t = tunnel === undefined ? undefined : thingsIn(b, hatch).find((x) => x.what === 'knock')
  if (tunnel === undefined || t === undefined) return null
  const on = alongTunnel(tunnel, t.metres - (t.out ? 1 : -1) * K.behind), side = { x: -on.dir.z, z: on.dir.x }
  return { at: add(on.at, scale(side, K.off)), front: scale(side, -1), since: t.for }
}

/** The pipe within his reach, once it has been heard to its end and while nobody has answered him; null: not. */
export function pipeAt(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'tick'>): Vec3 | null {
  const pipe = pipeIn(level, b)
  if (pipe === null || pipe.since === null || pipe.since < K.after || b.rooms?.knocked !== undefined || distance(pipe.at, b.player.at) > K.reach) return null
  const p = add(pipe.at, scale(pipe.front, 0.24))
  return { x: p.x, y: K.high, z: p.z }
}

/** He knocks: three times, with what he has in his hand. `near`: who of his men is; undefined: none. */
export function knocks(b: BreachState, near: MemberId | undefined, events: GameEvent[]): BreachState {
  const by = near === undefined ? null : (near as number)
  events.push({ kind: 'pipeKnocked', at: b.player.at, by })
  return { ...b, rooms: { ...b.rooms!, knocked: { at: b.tick, by, where: b.rooms!.below!.at! } } }
}

/** One tick: the man in it says that he is there, once the knocks have come back. */
export function stepKnocker(b: BreachState, events: GameEvent[]): BreachState {
  const k = b.rooms?.knocked
  if (k === undefined || k.by === null || b.tick - k.at !== Math.round(K.says * TICK_HZ) || !b.withYou.some((m) => (m as number) === k.by)) return b
  events.push({ kind: 'manHeard', by: k.by })
  return hasSpoken(b, k.by)
}
