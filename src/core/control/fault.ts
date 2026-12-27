/**
 * Whose fault each death was (R450), worked out by the rules and not told before it is over. The owner, 2026-12-27: "The game will punish
 * you harshly if you *could* have saved somebody but didn't, because you didn't want to kill your dinosaur. If somebody dies unavoidably
 * the game is lenient, if you can't get there fast enough it's moderate."
 *
 * Hard: in the seconds before it a team of his had the animal in reach of a live round and in line for long enough to have dropped it, and did
 * not, whatever the reason: darts, no order, or an order to be elsewhere. Little: he was dead sooner than the men of a station in a
 * well-kept park could have dropped it, measured against that station and not against his own, so that having none is no excuse.
 * Moderate: everything between, his men too few, too far off or sent too late.
 */
import { CONTROL_TICKS, GUNS, TEAM, ticks } from '../data/control.ts'
import { FAULT, type Fault } from '../data/breaks.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { hasIt } from './crew.ts'
import { far } from './ground.ts'
import { armed, loose, onFoot, type Beast, type Escape, type Wild } from './state.ts'

/** One death, as it is told afterwards. */
export interface Death {
  /** The pen of the animal it was. */
  readonly pen: number
  readonly fault: Fault
  /** Hard: the building of the team that had it, how many seconds, and whether it was firing darts. */
  readonly team?: number
  readonly seconds?: number
  readonly darts?: true
  /** Otherwise: metres to the nearest men of his who could still fire; absent where there were none. */
  readonly metres?: number
}

/** Seconds a team needs to drop an animal with live rounds, from having it in reach. */
export const drops = (w: Wild): number => FAULT.aims + (w.rounds - 1) * GUNS.lethal.every
/** Seconds after the alarm in which the men of a station six squares off could have dropped it. */
export const soonest = (w: Wild): number => FAULT.station.sent + (FAULT.station.cells * CELL_WORLD_METRES) / TEAM.truck + TEAM.down + drops(w)

/** Each tick: which teams have which animal in reach of a live round. Men at their own door count, sent or not. */
export function sights(e: Escape): void {
  for (const u of e.units) {
    if (u.kind !== 'team' || !armed(u) || u.comesAt > e.tick || (u.mode !== 'post' && !onFoot(u))) continue
    for (const b of e.beasts) if (loose(b) && b.mood !== 'wake' && hasIt(e, u, b, 'lethal')) {
      const had = b.sighted.get(u.id) ?? []
      if (!b.sighted.has(u.id)) b.sighted.set(u.id, had)
      had.push(e.tick)
      while (had[0]! < e.tick - ticks(FAULT.looksBack)) had.shift()
    }
  }
}

/** Whose fault it was that this animal has killed somebody now. */
export function faultOf(e: Escape, b: Beast): Death {
  let best: { unit: number; n: number } | null = null
  for (const [unit, had] of b.sighted) {
    const n = had.filter((t) => t >= e.tick - ticks(FAULT.looksBack)).length
    if (n >= ticks(drops(b.wild)) && (!best || n > best.n)) best = { unit, n }
  }
  if (best) {
    const u = e.units[best.unit]!
    return { pen: b.pen, fault: 'hard', team: u.building, seconds: Math.max(1, Math.round(best.n / CONTROL_TICKS)), ...(u.used && u.arms === 'stun' ? { darts: true as const } : {}) }
  }
  const near = e.units.filter((u) => u.kind === 'team' && armed(u) && u.comesAt <= e.tick).map((u) => far(u.at, b.at)).sort((p, q) => p - q)[0]
  return { pen: b.pen, fault: e.tick < ticks(soonest(b.wild)) ? 'little' : 'moderate', ...(near === undefined ? {} : { metres: Math.max(10, Math.round(near / 10) * 10) }) }
}
