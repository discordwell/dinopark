/** Unit `breach-core`. Rules 92 to 94: the ending card and the score line. */
import type { BreachAct, EndingCard } from '../../contract/game.ts'
import { FOUNDER_SHARE } from '../data/breach.ts'
import { TICK_SECONDS } from '../data/scale.ts'

/** r94: 100% for contain, 35% for escape, less 10 points per death, never below 5%. */
export function sharePercent(ending: 'contain' | 'escape', deaths: number): number {
  const base = ending === 'contain' ? FOUNDER_SHARE.containPercent : FOUNDER_SHARE.escapePercent
  return Math.max(FOUNDER_SHARE.floorPercent, base - FOUNDER_SHARE.perDeathPercent * deaths)
}

/** Every death of the breach, the player's included: each lethal hit that killed (r86, r94). */
export const deathsOf = (act: BreachAct): number => act.breach.hits.filter((h) => h.died).length

/**
 * r94: the IPO valuation, the share you keep (nothing for a sold park), each member's fate and
 * every lethal hit with its cause. The breach must have ended; an unended breach reads as escape.
 */
export function endingCard(act: BreachAct): EndingCard {
  const { breach, level, park } = act
  const ending = breach.ending?.kind ?? 'escape'
  const sold = !park.ipo.reached
  const fates = park.detail.map((member): EndingCard['fates'][number] => {
    const fate = level.detail.culled.includes(member.id)
      ? 'culled'
      : level.detail.injured.includes(member.id)
        ? 'injured'
        : breach.dead.includes(member.id)
          ? 'died'
          : 'survived'
    return { member: member.id, name: member.name, fate }
  })
  // R14: every Cause names a builder choice, so a hit has a cause unless one is missing.
  const caused = breach.hits.filter((h) => h.cause !== null).length
  return {
    ending,
    valuationM: park.ipo.valuationM,
    sold,
    sharePercent: sold ? 0 : sharePercent(ending, deathsOf(act)),
    fates,
    hits: breach.hits,
    reloads: breach.reloads,
    breachSeconds: breach.tick * TICK_SECONDS,
    causedShare: breach.hits.length === 0 ? 1 : caused / breach.hits.length,
  }
}
