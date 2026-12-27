/**
 * R433: the way over the floor of a keepers' hall round what stands on it, for one that goes there on its own feet (youngOne.ts). Straight where that is free; else down a field of distances from where it goes to, laid over
 * the floor's open squares. Functions of the room alone: what is kept is only what is worked out again otherwise.
 */
import type { RoomLevel } from '../../contract/room.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { clearBelow, inTheRoom } from './roomPlace.ts'

/** A square of it, metres; and how far ahead of itself one looks along the way, squares. */
const SQUARE = 0.3, AHEAD = 9
const DIAGONAL = 1.4142

/** Whether one stands clear there, in the hall itself. */
export const openFloor = (room: RoomLevel, p: Vec2): boolean => inTheRoom(room, p) && clearBelow(room, p)

interface Floor { readonly wide: number; readonly deep: number; readonly open: readonly boolean[]; to: number; metres: number[] }
const floors = new WeakMap<RoomLevel, Floor>()
const corner = (room: RoomLevel): Vec2 => sub(room.room.at, room.room.half)
const middle = (room: RoomLevel, f: Floor, i: number): Vec2 => add(corner(room), { x: ((i % f.wide) + 0.5) * SQUARE, z: (Math.floor(i / f.wide) + 0.5) * SQUARE })

function floorOf(room: RoomLevel): Floor {
  let f = floors.get(room)
  if (f === undefined) {
    const wide = Math.ceil((2 * room.room.half.x) / SQUARE), deep = Math.ceil((2 * room.room.half.z) / SQUARE), bare: Floor = { wide, deep, open: [], to: -1, metres: [] }
    floors.set(room, (f = { ...bare, open: Array.from({ length: wide * deep }, (_, i) => openFloor(room, middle(room, bare, i))) }))
  }
  return f
}
/** The open square nearest to `p`, within some steps of it; -1: none. */
function squareAt(room: RoomLevel, f: Floor, p: Vec2): number {
  const d = sub(p, corner(room)), x = Math.floor(d.x / SQUARE), z = Math.floor(d.z / SQUARE)
  let best = -1, near = Infinity
  for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {
    const u = x + dx, w = z + dz
    if (u < 0 || w < 0 || u >= f.wide || w >= f.deep || !f.open[w * f.wide + u]) continue
    const away = distance(middle(room, f, w * f.wide + u), p)
    if (away < near) [best, near] = [w * f.wide + u, away]
  }
  return best
}
/** The squares beside one, each with how far off it is; aslant only where one could go round by both sides. */
function* beside(f: Floor, i: number): Generator<readonly [number, number]> {
  const x = i % f.wide, z = Math.floor(i / f.wide), open = (u: number, w: number): boolean => u >= 0 && w >= 0 && u < f.wide && w < f.deep && f.open[w * f.wide + u]!
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    if ((dx === 0 && dz === 0) || !open(x + dx, z + dz) || (dx !== 0 && dz !== 0 && !(open(x + dx, z) && open(x, z + dz)))) continue
    yield [i + dz * f.wide + dx, dx !== 0 && dz !== 0 ? DIAGONAL : 1]
  }
}
/** How far every square is from `to`, squares. */
function metresTo(f: Floor, to: number): readonly number[] {
  if (f.to === to) return f.metres
  const out = f.open.map(() => Infinity), line = [to]
  out[to] = 0
  for (let k = 0; k < line.length; k++) {
    const i = line[k]!, far = out[i]!
    for (const [j, step] of beside(f, i)) if (far + step < out[j]! - 1e-9) { out[j] = far + step; line.push(j) }
  }
  f.to = to
  f.metres = out
  return out
}
function straight(room: RoomLevel, a: Vec2, b: Vec2): boolean {
  const far = distance(a, b), n = Math.ceil(far / 0.15)
  for (let k = 1; k <= n; k++) if (!openFloor(room, add(a, scale(sub(b, a), k / n)))) return false
  return true
}

/** Where to go next from `from` on the way to `to`: `to` itself where nothing is between, else a place on the way round it; null: there is no way. */
export function nextToward(room: RoomLevel, from: Vec2, to: Vec2): Vec2 | null {
  if (straight(room, from, to)) return to
  const f = floorOf(room), start = squareAt(room, f, from), end = squareAt(room, f, to)
  if (start < 0 || end < 0) return null
  const metres = metresTo(f, end)
  if (metres[start] === Infinity) return null
  let i = start, best = middle(room, f, start)
  for (let k = 0; k < AHEAD && metres[i]! > 0; k++) {
    let next = i
    for (const [j] of beside(f, i)) if (metres[j]! < metres[next]! - 1e-9) next = j
    if (next === i) break
    i = next
    const p = middle(room, f, i)
    if (straight(room, from, p)) best = p
  }
  return best
}
