/**
 * Unit `park`. The builder's commands: checking one (with every reason it is refused), applying
 * it, and the sentence a screen shows for each refusal.
 */
import type { BuildRound, BuilderCommand, CommandCheck, Refusal } from '../../contract/builder.ts'
import type { BuilderEvent } from '../../contract/game.ts'
import type { OpenPark, ParkState, RiskRecord } from '../../contract/park.ts'
import { todo } from '../todo.ts'

export interface Applied {
  readonly park: ParkState
  readonly risk: RiskRecord
  readonly events: readonly BuilderEvent[]
}

/**
 * Every reason `command` cannot be made now, or its cost and risk. Placement rules r4, r9 to r13,
 * r16, r18 to r21, r36 to r41; which commands belong to which round (the seed act places the visitor
 * center, the lab and one starter demo pen; `betweenDays` is r56's rebuild at full price).
 * `openPark` is refused with every missing building, a broken walk and the regulation's uncovered cells.
 */
export function checkCommand(park: ParkState, risk: RiskRecord, command: BuilderCommand, round: BuildRound): CommandCheck {
  return todo(`park: checkCommand(${command.kind}, ${round}) on ${park.pens.length} pens, ${risk.acts.length} acts`)
}

/**
 * Applies a command that `checkCommand` accepts: charges its cost, assigns ids from `park.nextId`,
 * appends an errand to the risk record (r11). `demoWalk`, `inspect`, `presentDemo` and `openPark` are
 * the act's business (src/core/acts) and are refused here.
 */
export function applyCommand(park: ParkState, risk: RiskRecord, command: BuilderCommand, round: BuildRound): Applied | { readonly refusals: readonly [Refusal, ...Refusal[]] } {
  return todo(`park: applyCommand(${command.kind}, ${round}) on ${park.pens.length} pens, ${risk.acts.length} acts`)
}

/** The park can open: every building placed, the walk closed, the regulation met. */
export function asOpenPark(park: ParkState): OpenPark | null {
  return todo(`park: asOpenPark(${park.pens.length} pens)`)
}

/** One plain sentence for a refusal, as the builder shows it. The regulation one quotes REGULATION.sentence. */
export function describeRefusal(refusal: Refusal): string {
  return todo(`park: describeRefusal(${refusal.code})`)
}
