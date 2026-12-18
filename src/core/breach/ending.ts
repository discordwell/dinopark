/** Unit `breach-core`. Rules 92 to 94: the ending card and the score line. */
import type { BreachAct, EndingCard } from '../../contract/game.ts'
import type { NightFacts } from '../ratings/stakes.ts'
import { founderKeeps, founderShare } from '../ratings/stakes.ts'
import { TICK_SECONDS } from '../data/scale.ts'

/** Every death of the breach, the player's included: each lethal hit that killed (r86, r94). */
export const deathsOf = (act: BreachAct): number => act.breach.hits.filter((h) => h.died).length

/**
 * R97: the night's facts for the founder's share, so far (the live choice's card) or at the end.
 * Contain was tried when the rules recorded the tick it was first chosen (`containFrom`, kept through
 * reloads); every death from that tick on is a death while containing, the rest are deaths on the
 * way. The clock runs on through a reload, so a death before a walk back or a reload still counts
 * where it fell.
 */
export function nightFacts(act: BreachAct): Omit<NightFacts, 'ending'> {
  const { breach: b } = act
  const deaths = deathsOf(act)
  const from = b.containFrom
  const deathsContaining = from === undefined ? 0 : b.hits.filter((h) => h.died && h.tick >= from).length
  return { containTried: from !== undefined, deathsOnWay: deaths - deathsContaining, deathsContaining }
}

/**
 * r94: the IPO valuation, the share you keep (nothing for a sold park; rule 59a, less the bridge's), each member's fate and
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
    // Rule 59a: of the stake the founder still holds after a bridge round, to a tenth of a point.
    sharePercent: sold ? 0 : Math.round(founderShare({ ...nightFacts(act), ending }) * founderKeeps(park) * 10) / 10,
    fates,
    hits: breach.hits,
    reloads: breach.reloads,
    breachSeconds: breach.tick * TICK_SECONDS,
    causedShare: breach.hits.length === 0 ? 1 : caused / breach.hits.length,
  }
}
