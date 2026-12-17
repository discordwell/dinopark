/**
 * Unit `scripted`. A breach played from a script of goals rather than per-tick input, so section
 * 9's paper playtest runs as a test: each step walks the shortest nav path to its goal, fights
 * what attacks on the way with the rifle (never a flare unless told), and finishes when the goal
 * is met. Every tick goes through `advanceBreach`, so the script plays the real rules.
 */
import type { BreachEvent } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { RelayId, SiteCell, Tick } from '../../contract/ids.ts'
import { todo } from '../todo.ts'

export type PlaytestStep =
  /** Walk to this cell (its centre). */
  | { readonly kind: 'goTo'; readonly cell: SiteCell }
  /** Walk to the relay and hold use until it is on (r77). */
  | { readonly kind: 'restore'; readonly relay: RelayId }
  /** Walk into the station or the strongpoint at this cell (r83). */
  | { readonly kind: 'enterStation'; readonly cell: SiteCell }

export interface PlaytestEvent {
  readonly tick: Tick
  /** The step being played, by index. */
  readonly step: number
  /** `headline.walkedCells` when the event happened. */
  readonly walkedCells: number
  readonly event: BreachEvent
}

export interface PlaytestResult {
  readonly act: BreachAct
  readonly events: readonly PlaytestEvent[]
  /** Steps finished; fewer than the script's when the tick budget ran out. */
  readonly stepsDone: number
  readonly ticks: number
}

export function playScript(act: BreachAct, steps: readonly PlaytestStep[], maxTicks: number): PlaytestResult {
  return todo(`scripted: playScript(${steps.length} steps, ${maxTicks} ticks, tick ${act.breach.tick})`)
}
