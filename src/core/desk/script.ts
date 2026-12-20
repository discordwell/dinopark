/**
 * Scripted players on the response screen (09 section 7.3, after design round 7's sim): the first-timer sends the
 * nearest unit straight at the animal and presses Evacuate once a guest is hurt; the skilled player presses Evacuate at
 * once, sends the helicopter at an animal in the open, and otherwise sets the nearest station down short of the animal
 * to walk in under cover. `Variant` gives one order otherwise, for the check that an order changes what the screen shows.
 */
import { DESK } from '../data/desk.ts'
import type { FbPark } from '../frontback/park.ts'
import { secondsOf, type Animal, type BreakoutState, type Order, type OrderPolicy, type Rounds, type Spot, type Unit } from './breakout.ts'
import * as exact from '../geom/exactMath.ts'

export type Player = 'idle' | 'first' | 'skilled'

export interface Variant {
  /** The toggle before the first send. */
  readonly rounds?: Rounds
  /** Units sent straight in, never set down short. */
  readonly straight?: boolean
  /** Evacuate never, or only once a guest is hurt. */
  readonly evacuate?: 'never' | 'late'
  /** The unit sent first: the nearest of this kind when there is one. */
  readonly unit?: Unit['kind']
}

/** Seconds before the first order: a skilled player reads the screen in 3, a first-timer in 6. [sim] */
const ORIENT: Readonly<Record<Exclude<Player, 'idle'>, number>> = { first: 6, skilled: 3 }

const dist = (a: Spot, b: Spot): number => exact.hypot2(a.x - b.x, a.y - b.y)
const toward = (a: Spot, b: Spot, m: number): Spot => {
  const d = dist(a, b) || 1
  return { x: a.x + ((b.x - a.x) / d) * m, y: a.y + ((b.y - a.y) / d) * m }
}

export function scripted(who: Player, v: Variant = {}): OrderPolicy {
  return (_park: FbPark, s: BreakoutState): Order[] => {
    if (who === 'idle' || secondsOf(s) < ORIENT[who]) return []
    const out: Order[] = []
    const evacuateNow = v.evacuate === 'never' ? false : v.evacuate === 'late' || who === 'first' ? s.crowd.hurt > 0 : true
    if (s.crowd.evacuatedAt === null && evacuateNow) out.push({ kind: 'evacuate' })
    const rounds = v.rounds ?? 'stun'
    if (s.rounds !== rounds) out.push({ kind: 'toggle', rounds })
    for (const a of s.animals) {
      // An animal under trees is not answered by the helicopter over it, which cannot see it: a team goes too.
      const answered = s.units.some((u) => u.aim !== null && 'animal' in u.aim && u.aim.animal === a.id && !(u.kind === 'helicopter' && a.hidden))
      if (a.end !== null || answered || s.units.some((u) => u.collecting === a.id)) continue
      // A unit already set down on ground walks on to the animal by itself: no second order.
      if (s.units.some((u) => u.aim !== null && 'ground' in u.aim)) continue
      const u = pick(s, a, v, who)
      if (!u) continue
      const straight = who === 'first' || v.straight === true || u.kind === 'helicopter' || dist(u.at, a.at) <= DESK.dropShortM
      out.push({ kind: 'send', unit: u.id, aim: straight ? { animal: a.id } : { ground: toward(a.at, u.at, DESK.dropShortM) } })
    }
    return out
  }
}

function pick(s: BreakoutState, a: Animal, v: Variant, who: Exclude<Player, 'idle'>): Unit | undefined {
  const free = s.units.filter((u) => u.collecting === null && (u.aim === null || ('animal' in u.aim && s.animals[u.aim.animal]!.end !== null)))
  const byDist = (us: readonly Unit[]): Unit[] => [...us].sort((p, q) => dist(p.at, a.at) - dist(q.at, a.at))
  if (v.unit) {
    const named = byDist(free.filter((u) => u.kind === v.unit))[0]
    if (named) return named
  }
  // The first-timer sends the nearest unit; the skilled player the helicopter at an animal in the open.
  if (who === 'first') return byDist(free.filter((u) => u.kind !== 'keepers'))[0] ?? byDist(free)[0]
  const heli = free.find((u) => u.kind === 'helicopter')
  if (heli && !a.hidden && v.unit !== 'station' && v.unit !== 'keepers') return heli
  // The keepers go only when no team is free (09 section 7.2).
  return byDist(free.filter((u) => u.kind === 'station'))[0] ?? byDist(free)[0]
}
