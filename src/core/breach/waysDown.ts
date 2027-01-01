/**
 * Every door that leads down to a keepers' hall, whatever it is in a zone: the round door in a pen, the bars at the foot of a yard's ramp, a hut's or a yard's own door, the gate at the cable's station, the trough in the stables, the stall of nests, the nets; and the hall's own
 * doors in the walls of his tunnels. Over each hangs the same small lamp (data/room.ts DOWN_LAMP). Pure.
 */
import type { PenId, SiteCell } from '../../contract/ids.ts'
import type { LandBelow } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { DOWN_LAMP } from '../data/room.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cellAt, cellX, cellY } from '../ids.ts'
import { isLift } from './chair.ts'
import { beforeDoor, inHisTunnel, sillOf } from './roomPlace.ts'

/** What it is: a round door in a pen; the bars at the foot of a yard's ramp, that open from inside; a door that stands above the ground, in a yard's house or a hut; the station of the cable; the three that are a zone's own; the hall's door in a tunnel. */
export type DownIs = 'round' | 'bars' | 'door' | 'station' | 'feed' | 'nest' | 'nets' | 'tunnel'
export interface WayDown {
  readonly zone: number
  readonly is: DownIs
  /** Its middle, the floor before it, and the unit step out of it to whoever comes. */
  readonly at: Vec2
  readonly floor: number
  readonly out: Vec2
  /** Where its lamp burns. */
  readonly glass: Vec2 & { readonly y: number }
  /** Which of the hall's ways it is; absent: a round door, or bars, from which one goes to one of them under the ground. */
  readonly way?: number
  readonly pen?: PenId
  /** Of bars: the yard's square they are in. */
  readonly cell?: SiteCell
}

const SIDES = [{ bit: 1, x: 0, z: -1 }, { bit: 2, x: 1, z: 0 }, { bit: 4, x: 0, z: 1 }, { bit: 8, x: -1, z: 0 }] as const
/** From each square of his tunnels, those a tunnel goes on to. */
function nextTo(below: LandBelow): ReadonlyMap<number, readonly number[]> {
  const to = new Map<number, number[]>()
  for (const t of below.tunnels) {
    const side = SIDES.find((s) => t.id.endsWith(`:to:${s.bit}`)), n = side === undefined ? null : cellAt(cellX(t.cell) + side.x, cellY(t.cell) + side.z)
    if (n !== null) { to.set(t.cell, [...(to.get(t.cell) ?? []), n]); to.set(n, [...(to.get(n) ?? []), t.cell]) }
  }
  return to
}
/** The squares of his tunnels one comes to from `from` without going up. */
function netFrom(below: LandBelow, from: number): ReadonlySet<number> {
  const to = nextTo(below), seen = new Set([from]), left = [from]
  for (let c = left.pop(); c !== undefined; c = left.pop()) for (const n of to.get(c) ?? []) if (!seen.has(n)) { seen.add(n); left.push(n) }
  return seen
}
/** The square of the site a place is in, or null. */
const squareOf = (level: BreachLevel, p: Vec2): SiteCell | null => cellAt(Math.floor(p.x / level.cellWorldMetres), Math.floor(p.z / level.cellWorldMetres))
const unit = (from: Vec2, to: Vec2): Vec2 => scale(sub(to, from), 1 / Math.max(1e-6, distance(from, to)))

const known = new WeakMap<BreachLevel, readonly WayDown[]>()
/** All of a night's. */
export function waysDown(level: BreachLevel): readonly WayDown[] {
  let all = known.get(level)
  if (all !== undefined) return all
  const L = DOWN_LAMP.hangs, dug = level.land?.below, out: WayDown[] = []
  const put = (w: Omit<WayDown, 'glass'>): void => { const { out: off, up } = L[w.is]; out.push({ ...w, glass: { ...add(w.at, scale(w.out, off)), y: w.floor + up } }) }
  level.rooms?.forEach((room, zone) => {
    const nets: ReadonlySet<number>[] = []
    room.ways.forEach((w, way) => {
      const { at, before } = w.door, under = inHisTunnel(level, w), cell = squareOf(level, before)
      put({ zone, way, is: w.own ?? (under ? 'tunnel' : 'door'), at, floor: beforeDoor(level, w) ?? 0, out: unit(at, before) })
      if (under && cell !== null) nets.push(netFrom(dug!, cell))
    })
    for (const h of room.pens) {
      const d = h.comesUp === true ? dug?.doors.find((x) => x.pen === h.pen) : undefined
      if (d !== undefined && nets.some((n) => n.has(d.cell))) put({ zone, is: 'round', pen: h.pen, at: d.at, floor: sillOf(level, h), out: d.out })
    }
    for (const m of dug?.mouths ?? []) if (nets.some((n) => n.has(m.cell))) put({ zone, is: 'bars', cell: m.cell, at: m.at, floor: m.y, out: m.out })
  })
  // The high land's hall is come to from the air (R402).
  for (const c of level.own?.lines ?? []) if (isLift(c)) { const s = c.stations[c.lift.station]!; put({ zone: 0, is: 'station', at: s.stair.head, floor: s.deck, out: unit(s.stair.head, s.stair.foot) }) }
  known.set(level, (all = out))
  return all
}

const nearest = new WeakMap<BreachLevel, readonly ReadonlyMap<number, WayDown>[]>()
/** The door of a zone's hall one comes to first through his tunnels, from where somebody stands in them: fewest squares to walk. Undefined: no tunnel leads from there to one. */
export function hallDoorFrom(level: BreachLevel, zone: number, at: Vec2): WayDown | undefined {
  let all = nearest.get(level)
  if (all === undefined) {
    const below = level.land?.below, to = below === undefined ? new Map<number, readonly number[]>() : nextTo(below)
    nearest.set(level, (all = (level.rooms ?? []).map((room, z) => {
      const first = new Map<number, WayDown>()
      for (const w of waysDown(level)) { const cell = w.zone === z && w.is === 'tunnel' ? squareOf(level, room.ways[w.way!]!.door.before) : null; if (cell !== null && !first.has(cell)) first.set(cell, w) }
      // A map goes on over what is put into it: square by square outward from every door at once.
      for (const [cell, w] of first) for (const n of to.get(cell) ?? []) if (!first.has(n)) first.set(n, w)
      return first
    })))
  }
  const cell = squareOf(level, at)
  return cell === null ? undefined : all[zone]?.get(cell)
}
