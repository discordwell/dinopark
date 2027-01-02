/**
 * R389, 392 (playtest far-8: the telephone in the tunnel "rang once more and stopped as I came; it has not even a receiver ... cross for the first time tonight: I wanted so much that somebody be there"): a telephone of
 * the night that rings, on a tunnel's wall (tunnelHappens.ts `phone`, once in a night), rings till it is answered. He takes the piece off its hook and hears the line, and then whoever has rung: one of his men who lives
 * and has not been heard of yet, by the recorded line of those who are left. Then it is put down.
 * 625 (the coordinating session's, 2026-12-27; playtest far-11, who heard the place it was rung from and steps, and made nothing of them: "whoever rang has hung up. Believed. Wished for one breath on the line"): where
 * there is no such man, all of them heard of or none of them left, there is one breath at his ear that is not his, the click, and the purr. Nothing is said then, and nothing comes after it. Nobody explains either.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Vec3 } from '../../contract/view.ts'
import { CALL as C } from '../data/unasked.ts'
import { LAND } from '../data/land.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { wayOf } from './roomPlace.ts'
import { alongTunnel, hisTunnelHere, thingsIn } from './tunnelHappens.ts'

type Hearing = Pick<BreachState, 'player' | 'rooms' | 'tick' | 'call'>

/** One that rings within his reach: its place, `y` over the tunnel's floor; `find`: -1 (until 2026-12-27 its number on a road as well, where nights kept from before may have it); null: none. */
export function phoneAt(level: BreachLevel, b: Hearing): { readonly at: Vec3; readonly find: number } | null {
  const { player } = b
  if (player.jeep !== undefined || player.up !== undefined || b.rooms?.move !== undefined || b.rooms?.ride !== undefined) return null
  // 570 (far-11, 2026-12-27): the one by a road hangs off its hook and purrs: nobody rings there, and he hangs it up (journey/byHand.ts).
  const his = hisTunnelHere(level, b), h = wayOf(level, player.underground), hatch = b.rooms?.below?.at
  if (his === null && (h === null || hatch === undefined)) return null
  const t = (his?.things ?? thingsIn(b, hatch!)).find((x) => x.what === 'phone' && x.for !== null && x.over === undefined), tunnel = his?.h ?? level.rooms![h!.zone]!.ways[hatch!]
  if (t === undefined || tunnel === undefined) return null
  // On the wall to one side, as it is drawn (view/belowView.ts).
  const on = alongTunnel(tunnel, t.metres), side = scale({ x: -on.dir.z, z: on.dir.x }, t.out ? 1 : -1), p = add(on.at, scale(side, -((his === null ? ROOM_ART.tunnel.wide / 2 : LAND.tunnel.half) - 0.35)))
  return distance(p, player.at) > C.reach ? null : { at: { x: p.x, y: 1.5 + (his?.floor ?? 0), z: p.z }, find: -1 }
}

/** He takes it off its hook. Who has rung is settled as he does. */
export function lifts(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState {
  const p = phoneAt(level, b)
  if (p === null) return b
  const who = b.withYou.find((m) => b.men?.heard.includes(m as number) !== true), below = b.rooms?.below, place: Vec2 = { x: p.at.x, z: p.at.z }
  events.push({ kind: 'phoneLifted', at: place })
  const call = { at: b.tick, place, find: p.find, who: who === undefined ? null : (who as number) }
  const his = b.rooms?.his
  if (b.player.underground === null && his !== undefined) return { ...b, call, rooms: { ...b.rooms!, his: { ...his, things: his.things.map((t) => (t.what === 'phone' ? { ...t, over: b.tick } : t)) } } }
  return { ...b, call, ...(p.find >= 0 || below === undefined ? {} : { rooms: { ...b.rooms!, below: { ...below, things: below.things.map((t) => (t.way === below.at && t.what === 'phone' ? { ...t, over: b.tick } : t)) } } }) }
}
