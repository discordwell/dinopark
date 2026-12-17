/**
 * Unit `scripted`. A whole run in Node: from a seed to the ending card, by scripted inputs only.
 * `pnpm play:node` (tools/play-node.ts) prints its summary.
 */
import type { GameInput, GameState } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { todo } from '../todo.ts'
import type { Persona } from './personas.ts'

export interface RunOptions {
  readonly seed: Seed
  readonly persona: Persona
  /** Stop with `ended: false` after this many advances. */
  readonly maxInputs: number
}

export interface RunResult {
  readonly final: GameState
  readonly ended: boolean
  readonly inputs: number
  /** Ticks spent in operations and in the breach. */
  readonly ticks: { readonly operations: number; readonly breach: number }
  /** One line per act change and per notable event, for the log. */
  readonly log: readonly string[]
}

/** The persona's input for any act. */
export function scriptedInput(state: GameState, persona: Persona): GameInput {
  return todo('scripted: scriptedInput')
}

export function runToEnd(options: RunOptions): RunResult {
  return todo('scripted: runToEnd')
}
