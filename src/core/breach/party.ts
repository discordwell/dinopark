/**
 * Unit `breach-core`. R108 (amends rule 97, R44, R55, R62): you do not see the detail. R116
 * (2026-12-18): every member who lived through the attack is with you from the door (`withYou`), a
 * life that takes a lethal hit for you (r84); nobody walks your trail, no companion clock runs (it was
 * there to say why you walk alone), and no station holds anyone to be called out.
 */
import type { CompanionClock } from '../../contract/breach.ts'

/** The companion clock as every breach now keeps it: still (R108). */
export const QUIET: CompanionClock = { seconds: 0, stage: 'quiet', breaks: 0 }
