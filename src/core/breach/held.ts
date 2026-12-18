/**
 * Unit `breach-core`. The four decisions of 05 held for the owner (Addendum 12, 2026-12-18): what a level
 * was made with, and how a tool plays a run with them set its own way (oracle, tools/night-rows.ts).
 */
import type { GameState } from '../../contract/game.ts'
import type { BreachLevel, Held05 } from '../../contract/level.ts'
import { AMMO } from '../data/breach.ts'
import { HELD_05 } from '../data/held.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { startBreach } from './start.ts'

/** The held decisions `level` plays: its own, or HELD_05 for a level made by hand. */
export const heldOf = (level: BreachLevel): Held05 => level.held05 ?? HELD_05

/** What the rifle holds: 12 with 05's rifle at the door (decision 8), else the published 24. */
export const rifleHolds = (level: BreachLevel): number => (heldOf(level).rifleAtDoor ? AMMO.doorRifle.holds : AMMO.stationRounds)

/**
 * `state` with the night made under `held`: at the breach's cut (the opening not yet begun), a level made
 * with other switches is made again with these and the breach starts on it. Every other state is as it is.
 * A tool calls it on each state it advances to; the game never does.
 */
export function holding05<S extends GameState>(state: S, held: Held05): S {
  if (state.act !== 'breach' || state.breach.tick !== 0) return state
  const was = heldOf(state.level)
  if ((Object.keys(held) as (keyof Held05)[]).every((k) => was[k] === held[k])) return state
  const level = generateBreachLevel(state.park, state.risk, state.seed, held)
  return { ...state, level, breach: startBreach(state.park, state.risk, level) }
}
