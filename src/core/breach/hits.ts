/**
 * Unit `breach-core`. The detail as lives (r84 to r87): each lethal hit is taken by a member with
 * you, who stops the threat and dies 65% (fodder) or 85% (large, headline) of the time; with no
 * member, the player dies and reloads.
 */
import type { AnimalTickResult, BreachEvent, BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { todo } from '../todo.ts'

/** Member-death rolls draw from `createRng(level.seed).fork('hit:<tick>:<n>')`. */
export function resolveHits(state: BreachState, level: BreachLevel, hits: AnimalTickResult['hits']): { readonly state: BreachState; readonly events: readonly BreachEvent[] } {
  return todo('breach-core: resolveHits')
}

/** r86: restore the save (the snapshot whole), keep hits and add a reload. */
export function reload(state: BreachState): BreachState {
  return todo('breach-core: reload')
}
