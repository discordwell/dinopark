/**
 * R389, 392 (playtest far-8: the telephone in the tunnel "rang once more and stopped as I came; it has not even a receiver ... cross for the first time tonight: I wanted so much that somebody be there"): a telephone of
 * the night that rings, on a tunnel's wall (tunnelHappens.ts `phone`) or on a post by a road (journey/atLights.ts), rings till it is answered. He takes the piece off its hook and hears the line, and then whoever has rung:
 * one of his men who lives and has not been heard of yet, by the recorded line of those who are left; or, where there is none, the place it is rung from, which is the next he comes to, and somebody there who goes away
 * from it, or something. Then it is put down. Nobody explains it.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Vec3 } from '../../contract/view.ts'
import { CALL as C } from '../data/unasked.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import type { HeartId } from '../data/areas.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { hatchOfPen } from './roomPlace.ts'
import { ahead } from './unaskedAt.ts'
import { alongTunnel, thingsIn } from './tunnelHappens.ts'

type Hearing = Pick<BreachState, 'player' | 'rooms' | 'tick' | 'call'>

/** One that rings within his reach: its place, `y` over the tunnel's floor or over the park; `find` its number on a road, -1 in a tunnel; null: none. */
export function phoneAt(level: BreachLevel, b: Hearing): { readonly at: Vec3; readonly find: number } | null {
  const { player } = b
  if (player.jeep !== undefined || player.up !== undefined || b.rooms?.move !== undefined || b.rooms?.ride !== undefined) return null
  if (player.underground === null) {
    for (const [find, f] of (level.finds ?? []).entries()) {
      if (f.kind !== 'telephone' || b.call?.find === find || distance(f.at, player.at) > C.reach) continue
      const p = add(f.at, scale(ahead(f.facing), 0.2))
      return { at: { x: p.x, y: groundAt(level, f.at) + 0.98, z: p.z }, find }
    }
    return null
  }
  const h = hatchOfPen(level, player.underground), hatch = b.rooms?.below?.at
  if (h === null || hatch === undefined) return null
  const t = thingsIn(b, hatch).find((x) => x.what === 'phone' && x.for !== null && x.over === undefined), tunnel = level.rooms![h.zone]!.hatches[hatch]
  if (t === undefined || tunnel === undefined) return null
  // On the wall to one side, as it is drawn (view/belowView.ts).
  const on = alongTunnel(tunnel, t.metres), side = scale({ x: -on.dir.z, z: on.dir.x }, t.out ? 1 : -1), p = add(on.at, scale(side, -(ROOM_ART.tunnel.wide / 2 - 0.35)))
  return distance(p, player.at) > C.reach ? null : { at: { x: p.x, y: 1.5, z: p.z }, find: -1 }
}

/** Where it is rung from: the next area he comes to; null: none is left, and it is the town. */
const rungFrom = (level: BreachLevel, j: Journey | undefined): HeartId | null => {
  const to = level.road !== undefined ? level.road.spec.to[0] : j?.areas.find((a) => !j.seen.includes(a))
  return to === undefined || to === 'town' ? null : to
}

/** He takes it off its hook. Who has rung is settled as he does. */
export function lifts(level: BreachLevel, b: BreachState, j: Journey | undefined, events: GameEvent[]): BreachState {
  const p = phoneAt(level, b)
  if (p === null) return b
  const who = b.withYou.find((m) => b.men?.heard.includes(m as number) !== true), below = b.rooms?.below, place: Vec2 = { x: p.at.x, z: p.at.z }
  events.push({ kind: 'phoneLifted', at: place })
  const call = { at: b.tick, place, find: p.find, who: who === undefined ? null : (who as number), left: b.withYou.length > 0, from: rungFrom(level, j) }
  return { ...b, call, ...(p.find >= 0 || below === undefined ? {} : { rooms: { ...b.rooms!, below: { ...below, things: below.things.map((t) => (t.hatch === below.at && t.what === 'phone' ? { ...t, over: b.tick } : t)) } } }) }
}
