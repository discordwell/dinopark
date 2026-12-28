/** Unit `breach-core`. Rules 92 to 94: the ending card and the score line. */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct, EndingCard } from '../../contract/game.ts'
import type { MemberId } from '../../contract/ids.ts'
import type { BreachLevel, Cause } from '../../contract/level.ts'
import type { NightFacts } from '../ratings/stakes.ts'
import { founderShare } from '../ratings/stakes.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { seenDown } from './hits.ts'

/**
 * R160 (2026-12-19): the men the cut took before your frame could show them, the day's price, reported as fewer men and
 * never as deaths: the cull, but the man in the room when the claw took him in your frame (`grabSeen`).
 */
export function cutOff(level: Pick<BreachLevel, 'detail'>, b: Pick<BreachState, 'grabSeen'>): readonly MemberId[] {
  return level.detail.culled.filter((m) => !(m === level.detail.inRoom && b.grabSeen === true))
}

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
 * r94: the IPO valuation, the share you keep (nothing for a sold park), each member's fate and
 * every lethal hit with its cause. The breach must have ended; an unended breach reads as escape.
 */
export function endingCard(act: BreachAct): EndingCard {
  const { breach, level, park } = act
  const ending = breach.ending?.kind ?? 'escape'
  const sold = !park.ipo.reached
  const cut = cutOff(level, breach)
  const fates = park.detail.map((member): EndingCard['fates'][number] => {
    const fate = level.detail.culled.includes(member.id)
      ? 'culled'
      : level.detail.injured.includes(member.id)
        ? 'injured'
        : breach.dead.includes(member.id)
          ? 'died'
          : 'survived'
    // R160: the claw's man is shown when it took him in your frame (stranger T, at the door: "Okafor died at the control
    // room", a scene the night never played); the cull's others are the cut's, never shown.
    // And in the one night his name was called on the desk's set until nobody answered (far-4 was told he was alive).
    if (fate === 'culled') return { member: member.id, name: member.name, fate, shown: !cut.includes(member.id) || (breach.hands !== undefined && member.id === level.detail.inRoom) }
    // In the one night he ran in before your eyes and you called him by his name (speech.ts), whether or not you stayed to see him lie: he is on the card.
    if (fate === 'died') return { member: member.id, name: member.name, fate, shown: breach.hits.some((h) => h.takenBy === member.id && (h.downAt === undefined || breach.tick >= h.downAt)) && (breach.hands !== undefined || seenDown(breach, member.id)) }
    return { member: member.id, name: member.name, fate }
  })
  // R14: every Cause names a builder choice, so a hit has a cause unless one is missing.
  const caused = breach.hits.filter((h) => h.cause !== null).length, outside = level.opening.out?.eater.species ?? act.journey?.eaten
  return {
    ending,
    valuationM: park.ipo.valuationM,
    sold,
    sharePercent: sold ? 0 : founderShare({ ...nightFacts(act), ending }),
    fates,
    hits: breach.hits,
    reloads: breach.reloads,
    // The night's clock goes on over the legs of the journey (R339).
    breachSeconds: ((act.journey?.before ?? 0) + breach.tick) * TICK_SECONDS,
    causedShare: breach.hits.length === 0 ? 1 : caused / breach.hits.length,
    killed: killedByHome(act),
    ...(outside === undefined ? {} : { outside }),
    ...(level.way !== undefined && ending === 'escape' ? { out: 'town' as const } : {}),
    ...(level.road?.town !== undefined && ending === 'escape' ? { there: [...breach.withYou].sort((a, b) => a - b) } : {}),
    ...(act.journey?.guests === undefined || ending !== 'escape' ? {} : { guests: act.journey.guests }),
  }
}

/** Core round nine's ask 8: the dead of each pack at the end, by the pack's cause (its home), in pack order. */
export function killedByHome({ breach, level }: Pick<BreachAct, 'breach' | 'level'>): NonNullable<EndingCard['killed']> {
  const out: { cause: Cause; count: number }[] = []
  for (const pack of level.packs) {
    const count = breach.actors.filter((a) => a.pack === pack.id && a.mode === 'dead').length
    if (count === 0) continue
    const same = out.find((o) => JSON.stringify(o.cause) === JSON.stringify(pack.cause))
    if (same) same.count += count
    else out.push({ cause: pack.cause, count })
  }
  return out
}
