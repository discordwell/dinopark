/**
 * Unit `scripted`. How a scripted player finds its way below ground: round whatever stands on a hall's floor, by the ground its own body can stand on
 * (`clearBelow`), and never by where the furniture ought to be. (2026-12-25: until then it walked the straight line down an empty middle, which the
 * halls of R354 do not have, and 126 nights of 141 ended at a trough, a net or the rock's tubs.)
 */
import type { ZoneRoom } from '../../contract/room.ts'
import { clearBelow } from '../breach/roomPlace.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'

/** The net's step; how far off a place's middle it looks for ground to stand on; how far ahead it walks straight. */
const STEP = 0.25, NEAR = 8, AHEAD = 14

type Field = ReadonlyMap<string, number>
const fields = new WeakMap<ZoneRoom, Map<string, Field>>()
const key = (i: number, k: number): string => `${i},${k}`
const middle = (i: number, k: number): Vec2 => ({ x: i * STEP, z: k * STEP })
const ROUND: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]

const straight = (room: ZoneRoom, a: Vec2, b: Vec2): boolean => {
  const n = Math.ceil(distance(a, b) / 0.06)
  for (let s = 1; s <= n; s++) if (!clearBelow(room, { x: a.x + ((b.x - a.x) * s) / n, z: a.z + ((b.z - a.z) * s) / n })) return false
  return true
}

/** The nearest net place to `p` that `ok` takes. */
function nearest(p: Vec2, ok: (i: number, k: number) => boolean): readonly [number, number] | null {
  const [i0, k0] = [Math.round(p.x / STEP), Math.round(p.z / STEP)]
  let best: { at: readonly [number, number]; d: number } | null = null
  for (let i = i0 - NEAR; i <= i0 + NEAR; i++) for (let k = k0 - NEAR; k <= k0 + NEAR; k++) {
    const d = distance(middle(i, k), p)
    if ((best === null || d < best.d) && ok(i, k)) best = { at: [i, k], d }
  }
  return best?.at ?? null
}

/** Steps to `to` from everywhere below that leads there. */
function fieldTo(room: ZoneRoom, to: Vec2): Field {
  const all = fields.get(room) ?? new Map<string, Field>(), name = `${to.x.toFixed(2)},${to.z.toFixed(2)}`
  fields.set(room, all)
  const had = all.get(name)
  if (had !== undefined) return had
  const out = new Map<string, number>(), first = nearest(to, (i, k) => clearBelow(room, middle(i, k)))
  let edge: (readonly [number, number])[] = first === null ? [] : [first]
  if (first !== null) out.set(key(...first), 0)
  for (let n = 1; edge.length > 0; n++) {
    const next: (readonly [number, number])[] = []
    for (const [i, k] of edge) for (const [di, dk] of ROUND) {
      const [a, b] = [i + di, k + dk]
      if (out.has(key(a, b)) || !clearBelow(room, middle(a, b)) || !straight(room, middle(i, k), middle(a, b))) continue
      out.set(key(a, b), n)
      next.push([a, b])
    }
    edge = next
  }
  all.set(name, out)
  return out
}

const aims = new WeakMap<Field, Map<string, Vec2 | null>>()
/** Where to walk straight to from `at`, below ground, on the way to `to`: worked out once for each place of the net. */
export function onwardBelow(room: ZoneRoom, at: Vec2, to: Vec2): Vec2 {
  const field = fieldTo(room, to), from = nearest(at, (i, k) => field.has(key(i, k)))
  if (from === null) return to
  const known = aims.get(field) ?? new Map<string, Vec2 | null>(), name = key(...from)
  aims.set(field, known)
  let aim = known.get(name)
  if (aim === undefined) known.set(name, (aim = aimFrom(room, field, from, to)))
  return aim ?? to
}

/** Null: straight to where he goes. */
function aimFrom(room: ZoneRoom, field: Field, from: readonly [number, number], to: Vec2): Vec2 | null {
  const at = middle(...from)
  let [i, k] = from, aim: Vec2 = at
  for (let n = 0; n < AHEAD; n++) {
    const next = ROUND.map(([di, dk]) => [i + di, k + dk] as const).filter(([a, b]) => (field.get(key(a, b)) ?? Infinity) < field.get(key(i, k))!)[0]
    if (next === undefined) return straight(room, at, to) ? null : aim
    ;[i, k] = next
    // Always on to the next one at the least, and his body slides by what he brushes.
    if (n > 0 && !straight(room, at, middle(i, k))) break
    aim = middle(i, k)
  }
  return aim
}
