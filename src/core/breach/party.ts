/**
 * Unit `breach-core`. R108 (amends rule 97, R44, R55, R62): you do not see the detail. R116
 * (2026-12-18): every member who lived through the attack is with you from the door (`withYou`), a
 * life that takes a lethal hit for you (r84); nobody walks your trail, no companion clock runs (it was
 * there to say why you walk alone), and no station holds anyone to be called out.
 */
import type { BreachSnapshot, CompanionClock } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'

/** The companion clock as every breach now keeps it: still (R108). */
export const QUIET: CompanionClock = { seconds: 0, stage: 'quiet', breaks: 0 }

/**
 * 05 rule 3 (over R116): at the door the detail is with you, out of the command center or out of the stations, but a man
 * the cut cut off (`level.detail.scattered`), who waits, undrawn, at the station the cut left him at, until you enter it.
 */
export function detailAtDoor(level: Pick<BreachLevel, 'detail'>, { waiting, dead }: Pick<BreachSnapshot, 'waiting' | 'dead'>): Pick<BreachSnapshot, 'withYou' | 'waiting'> {
  const cutOff = new Set(level.detail.scattered.map((s) => s.member))
  return {
    withYou: [...(level.detail.center ?? []).filter((m) => !dead.includes(m)), ...waiting.flatMap((w) => w.members.filter((m) => !cutOff.has(m)))],
    waiting: waiting.map((w) => ({ ...w, members: w.members.filter((m) => cutOff.has(m)) })),
  }
}
