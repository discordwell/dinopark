/** Unit `breach-core`. Rules 92 to 94: the ending card and the score line. */
import type { BreachAct, EndingCard } from '../../contract/game.ts'
import type { NightFacts } from '../ratings/stakes.ts'
import { founderShare } from '../ratings/stakes.ts'
import { TICK_SECONDS } from '../data/scale.ts'

/** Every death of the breach, the player's included: each lethal hit that killed (r86, r94). */
export const deathsOf = (act: BreachAct): number => act.breach.hits.filter((h) => h.died).length

/**
 * R97: the night's facts for the founder's share, so far (the live choice's card) or at the end.
 * Approximate until the rules record the tick contain was chosen (asks/gameplay.md, 2026-12-18
 * 02:00Z): contain counts as tried when it ended in contain, when the headline is still in its
 * contain phase (you walked back to the strongpoint with nobody left), or when a death came after the
 * strongpoint's save (you reloaded there from the contain walk). The deaths while containing are
 * those after the last save, so a death before a walk-back, or before a station on the contain walk,
 * counts once, as a death on the way.
 */
export function nightFacts(act: BreachAct): Omit<NightFacts, 'ending'> {
  const { breach: b, level } = act
  const deaths = deathsOf(act)
  const afterSave = b.hits.filter((h) => h.died && h.tick > b.save.snapshot.tick).length
  const containTried = b.ending?.kind === 'contain' || b.headline.phase === 'contain' || (b.save.at === level.strongpoint && afterSave > 0)
  const deathsContaining = containTried ? afterSave : 0
  return { containTried, deathsOnWay: deaths - deathsContaining, deathsContaining }
}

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
    sharePercent: sold ? 0 : founderShare({ ...nightFacts(act), ending }),
    fates,
    hits: breach.hits,
    reloads: breach.reloads,
    breachSeconds: breach.tick * TICK_SECONDS,
    causedShare: breach.hits.length === 0 ? 1 : caused / breach.hits.length,
  }
}
