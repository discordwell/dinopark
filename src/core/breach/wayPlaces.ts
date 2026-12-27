/** R402: where the pieces of an area's own way down lie (data/waysIn.ts), for its rules (wayIn.ts) and its view (view/wayInView.ts) alike. It knows of no animal and no night. */
import type { BreachLevel } from '../../contract/level.ts'
import type { PlayerState } from '../../contract/breach.ts'
import type { RoomHatch, ZoneHatch, ZoneRoom } from '../../contract/room.ts'
import { WAY_BAYS, WAY_LAID as L, type WayBelow, type WayIn } from '../data/waysIn.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { hatchOfPen, tunnelLegs } from './roomPlace.ts'
import { alongTunnel, inTunnel } from './tunnelHappens.ts'

/** A straight piece of it: its middle, metres along from the hall's door; how long; which of its legs; and its kind in the art. */
export interface WayBay { readonly metres: number; readonly long: number; readonly leg: number; readonly kind: number }

const kept = new WeakMap<RoomHatch, readonly WayBay[]>()
/** The bays of a hatch's own way, from the hall's door outward. */
export function wayBays(h: RoomHatch): readonly WayBay[] {
  let all = kept.get(h)
  if (all !== undefined) return all
  const legs = tunnelLegs(h).map(([a, b]) => distance(a, b)), way = h.own!, out: Omit<WayBay, 'kind'>[] = []
  let before = 0
  legs.forEach((long, leg) => {
    const from = leg === 0 ? 0 : L.turn, to = long - (leg + 1 < legs.length ? L.turn : L.foot), n = to - from > 0.05 ? Math.max(1, Math.round((to - from) / L.bay)) : 0, bay = (to - from) / n
    for (let k = 0; k < n; k++) out.push({ metres: before + from + (k + 0.5) * bay, long: bay, leg })
    before += long
  })
  // Something may happen in every so many of them, never by the door or at the outer end.
  let since = L.every[way] - 1
  all = out.map((b, i) => {
    since++
    const thing = i >= L.first && i < out.length - L.last[way] && since >= L.every[way]
    if (thing) since = 0
    return { ...b, kind: thing ? WAY_BAYS.thing : WAY_BAYS.plain[(i * 2 + (i >> 2)) % WAY_BAYS.plain.length]! }
  })
  kept.set(h, all)
  return all
}
/** Where something may happen along it: metres from the hall's door. */
export const waySpots = (h: RoomHatch): readonly number[] => wayBays(h).filter((b) => b.kind === WAY_BAYS.thing).map((b) => b.metres)

/**
 * 515 (playtest far-10, 2026-12-27: three small ones in the straw, "THE PICTURE OF THE NIGHT ... then three more nests all the same: copy, takes something away"): of the nests along its way only the first he comes to, from outside, has them. The next is
 * cold, its shells broken; from the one after that an egg has rolled out; and in the others lies nothing. Along the nets each beam has its sleeper.
 */
export const nestAt = (h: RoomHatch, i: number): 'asleep' | 'broken' | 'egg' | 'none' => (h.own !== 'nest' ? 'asleep' : (['asleep', 'broken', 'egg'] as const)[waySpots(h).length - 1 - i] ?? 'none')

/** Where the `i`th of those who sleep along it is: beside its middle, by which hand (a unit step to it), and the way outward there. */
export function sleeperAt(h: RoomHatch, i: number): { readonly at: Vec2; readonly side: Vec2; readonly dir: Vec2 } {
  const { at, dir } = alongTunnel(h, waySpots(h)[i]!), way = h.own!, hand = way === 'nets' && i % 2 === 1 ? -1 : 1, side = { x: dir.z * hand, z: -dir.x * hand }, off = L.aside[way]
  return { at: { x: at.x + side.x * off, z: at.z + side.z * off }, side, dir }
}

export interface OnTheWay { readonly room: ZoneRoom; readonly zone: number; readonly hatch: number; readonly h: ZoneHatch; readonly way: WayBelow; readonly metres: number }
/** Whether he is in an area's own way now, and how far along it from the hall's door. */
export function onTheWay(level: Pick<BreachLevel, 'rooms'>, player: Pick<PlayerState, 'at' | 'underground'>): OnTheWay | null {
  const zone = hatchOfPen(level, player.underground)?.zone
  if (zone === undefined) return null
  const room = level.rooms![zone]!, here = inTunnel(room, player.at), h = here === null ? undefined : room.hatches[here.hatch]!
  return h?.own === undefined ? null : { room, zone, hatch: here!.hatch, h, way: h.own, metres: here!.metres }
}

/** The own way of a level's hall, if it has one. */
export function ownWay(level: Pick<BreachLevel, 'rooms'>): { readonly zone: number; readonly hatch: number; readonly h: ZoneHatch; readonly way: WayBelow } | null {
  for (const [zone, room] of (level.rooms ?? []).entries()) { const hatch = room.hatches.findIndex((h) => h.own !== undefined); if (hatch >= 0) return { zone, hatch, h: room.hatches[hatch]!, way: room.hatches[hatch]!.own! } }
  return null
}

/**
 * Where the own way of a level's hall is come to over the ground, whichever it is: which way it is, the place its boards lead to and its sound comes from (`at`), and where one walks to (`from`): a house's gate or door, or
 * the foot of the stair of the cable's first station. Null: its hall has none.
 */
export function wayMouth(level: Pick<BreachLevel, 'rooms' | 'own'>): { readonly way: WayIn; readonly zone: number; readonly at: Vec2; readonly from: Vec2 } | null {
  const own = ownWay(level)
  if (own !== null) return { way: own.way, zone: own.zone, at: own.h.at, from: own.h.gate.outside }
  const c = level.own?.lines?.find((x) => x.lift !== undefined), s = c?.stations[c.lift!.station]
  return s === undefined ? null : { way: 'cable', zone: 0, at: s.at, from: s.stair.foot }
}

/** The side its open side looks to (the net's, over the gorge), a unit step: on both its legs the outside of the turn. */
export function openSide(h: RoomHatch, leg: number): Vec2 {
  const dirs = tunnelLegs(h).map(([a, b]) => { const d = Math.max(1e-6, distance(a, b)); return { x: (b.x - a.x) / d, z: (b.z - a.z) / d } })
  if (dirs.length === 1) return { x: dirs[0]!.z, z: -dirs[0]!.x }
  return leg === 0 ? { x: -dirs[1]!.x, z: -dirs[1]!.z } : dirs[0]!
}
