/**
 * The pairs that walk a round through the zone (`LandLevel.rounds`): where each stands at a tick, whether it has stopped to
 * look and listen and which way it then turns its head. A round is the same every time, so one watch teaches it.
 */
import type { Actor } from '../../contract/breach.ts'
import type { PackId } from '../../contract/ids.ts'
import type { LandRound } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { HOLDER } from '../data/room.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { add, distance, dot, scale, sub, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'

export const roundOf = (level: Pick<BreachLevel, 'land'>, pack: PackId | null): LandRound | undefined =>
  pack === null ? undefined : level.land?.rounds.find((r) => r.pack === pack)

export interface OnRound {
  readonly at: Vec2
  /** Stood still here, looking round: the way its head is turned. Absent: walking. */
  readonly looks?: number
}

/** How a round goes in time: each leg's start and end, seconds, with the stop at its first point before it. */
interface Leg {
  readonly from: Vec2
  readonly to: Vec2
  readonly stop: number
  readonly start: number
  readonly end: number
}
const memo = new WeakMap<LandRound, { readonly legs: readonly Leg[]; readonly seconds: number }>()

export function legsOf(round: LandRound): { readonly legs: readonly Leg[]; readonly seconds: number } {
  let m = memo.get(round)
  if (m === undefined) {
    let t = 0
    const legs = round.ring.map((from, i): Leg => {
      const to = round.ring[(i + 1) % round.ring.length]!
      const stop = round.stops.find((s) => s.at === i)?.seconds ?? 0
      const start = t
      t += stop + distance(from, to) / round.speed
      return { from, to, stop, start, end: t }
    })
    m = { legs, seconds: t }
    memo.set(round, m)
  }
  return m
}

/** The point `metres` back along the ring from the point `along` its leg `leg`. */
function back(round: LandRound, leg: number, along: number, metres: number): Vec2 {
  const n = round.ring.length
  let i = leg
  let s = along - metres
  while (s < 0) {
    i = (i + n - 1) % n
    s += distance(round.ring[i]!, round.ring[(i + 1) % n]!)
  }
  const a = round.ring[i]!
  const ab = sub(round.ring[(i + 1) % n]!, a)
  const l = exact.hypot2(ab.x, ab.z)
  return l === 0 ? a : add(a, scale(ab, Math.min(1, s / l)))
}

/** Where the i-th of a pair is on its round at `tick`: the second HOLDER.gapMetres behind the first, walking and standing. */
export function onRound(round: LandRound, i: number, tick: number): OnRound {
  const { legs, seconds } = legsOf(round)
  const t = (tick * TICK_SECONDS) % seconds
  const k = Math.max(0, legs.findIndex((l) => t < l.end))
  const leg = legs[k]!
  const past = t - leg.start - leg.stop
  const at = back(round, k, Math.max(0, past) * round.speed, i * HOLDER.gapMetres)
  if (past >= 0) return { at }
  // Its head goes from one side of the way on to the other and back, the second of the pair the other way round.
  const next = sub(leg.to, leg.from)
  return { at, looks: exact.atan2(-next.x, -next.z) + exact.sin((1 + past / leg.stop) * 2 * Math.PI) * 1.15 * (i % 2 === 0 ? 1 : -1) }
}

/** The point of its round nearest `p`: the ground a warned pair holds to. */
export function nearestOnRound(round: LandRound, p: Vec2): Vec2 {
  let best = round.ring[0]!
  round.ring.forEach((a, i) => {
    const ab = sub(round.ring[(i + 1) % round.ring.length]!, a)
    const l2 = dot(ab, ab)
    const q = l2 === 0 ? a : add(a, scale(ab, Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2))))
    if (distance(q, p) < distance(best, p)) best = q
  })
  return best
}

/** What a pair on a round does at `tick`, and a held pen's on its fence, while nothing has it look up: `walks`, or `stands` at a stop. Null for any other animal, and without the land. */
export function onItsFeet(level: BreachLevel, a: Pick<Actor, 'id' | 'pack' | 'mode' | 'busy'>, tick: number): 'walks' | 'stands' | null {
  if (level.land === undefined || a.pack === null || a.mode !== 'feeding' || a.busy !== undefined) return null
  const round = roundOf(level, a.pack)
  if (round === undefined) return level.room?.hatches.some((h) => h.holder?.pack === a.pack) === true ? 'walks' : null
  return onRound(round, 0, tick).looks === undefined ? 'walks' : 'stands'
}

/** Which stop of its round the first of a pair stands at at `tick`, counted from the night's start; null while it walks. */
export function stopOf(level: BreachLevel, a: Pick<Actor, 'pack'>, tick: number): number | null {
  const round = roundOf(level, a.pack)
  if (round === undefined || onRound(round, 0, tick).looks === undefined) return null
  const { legs, seconds } = legsOf(round)
  const t = tick * TICK_SECONDS
  return Math.floor(t / seconds) * legs.length + legs.findIndex((l) => t % seconds < l.end)
}
