/**
 * Unit `breach-core`. The detail as lives (r84 to r87): each lethal hit is taken by a member with
 * you, who stops the threat and dies 65% (fodder) or 85% (large, headline) of the time; with no
 * member, the player dies and reloads.
 */
import type { AnimalTickResult, BreachEvent, BreachState, Hit } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { MemberId } from '../../contract/ids.ts'
import { DETAIL_BREACH } from '../data/breach.ts'

/** The n-th member hit of the breach (counting `state.hits` taken by members) uses `level.memberRolls[n % length]`: dies when the roll is below the death chance. */
export function resolveHits(state: BreachState, level: BreachLevel, hits: AnimalTickResult['hits']): { readonly state: BreachState; readonly events: readonly BreachEvent[] } {
  let next = state
  const events: BreachEvent[] = []
  for (const landing of hits) {
    // r84: the member who has been with you longest takes it.
    const member = next.withYou[0]
    if (member === undefined) {
      // r86: alone, the hit kills you; the caller reloads. Nothing else lands on a dead player.
      const hit: Hit = { tick: next.tick, cause: landing.cause, takenBy: 'player', died: true }
      events.push({ kind: 'hit', hit, by: landing.by })
      return { state: { ...next, hits: [...next.hits, hit] }, events }
    }
    const n = next.hits.filter((h) => h.takenBy !== 'player').length
    // With no rolls drawn (n % 0 is NaN) the member dies.
    const roll = level.memberRolls[n % level.memberRolls.length] ?? 0
    const chance = landing.large ? DETAIL_BREACH.dieTakingHit.large : DETAIL_BREACH.dieTakingHit.fodder
    const died = roll < chance
    const hit: Hit = { tick: next.tick, cause: landing.cause, takenBy: member, died }
    events.push({ kind: 'hit', hit, by: landing.by })
    next = {
      ...next,
      hits: [...next.hits, hit],
      withYou: died ? next.withYou.slice(1) : next.withYou,
      dead: died ? [...next.dead, member] : next.dead,
    }
  }
  return { state: next, events }
}

/** Whether a hit list ends in the player's death. */
export const playerDied = (before: BreachState, after: BreachState): boolean =>
  after.hits.slice(before.hits.length).some((h) => h.takenBy === 'player')

/**
 * r86: restore the save, keep hits and add a reload. The dead stay dead (r84, r94): a member who
 * died for you after the save does not come back with it, so the card's fates agree with its
 * deaths. "What you had there" is rounds, flares, where you stood and the world.
 */
export function reload(state: BreachState): BreachState {
  const snapshot = state.save.snapshot
  const dead = [...snapshot.dead, ...state.dead.filter((m) => !snapshot.dead.includes(m))]
  const alive = (m: MemberId): boolean => !dead.includes(m)
  return {
    ...state,
    ...snapshot,
    dead,
    withYou: snapshot.withYou.filter(alive),
    waiting: snapshot.waiting.map((w) => ({ ...w, members: w.members.filter(alive) })),
    reloads: state.reloads + 1,
    holding: null,
  }
}
