/**
 * Unit `scripted`. A breach played from a script of goals rather than per-tick input, so section
 * 9's paper playtest runs as a test: each step walks the shortest nav path to its goal, fights
 * what attacks on the way with the rifle (never a flare unless told), and finishes when the goal
 * is met. Every tick goes through `advanceBreach`, so the script plays the real rules.
 */
import type { BreachEvent } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { RelayId, SiteCell, Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { cellOfWorld } from '../ids.ts'
import { nextOpeningInput, towardCell } from './breachBot.ts'
import { COMPANION } from '../data/breach.ts'
import { BOT } from '../data/bot.ts'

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

/** Section 9 scripts that every round hits: the script's rifle has no aim error. */
const SCRIPT_SKILL = 1

function done(act: BreachAct, step: PlaytestStep): boolean {
  const b = act.breach
  switch (step.kind) {
    case 'goTo':
      return cellOfWorld(b.player.at, act.level.cellWorldMetres) === step.cell
    case 'restore':
      return b.relaysOn[step.relay] === true
    case 'enterStation':
      return b.player.inside === step.cell
  }
}

function input(act: BreachAct, step: PlaytestStep, crowded: boolean) {
  switch (step.kind) {
    case 'goTo':
      return towardCell(act, step.cell, 'cell', SCRIPT_SKILL, crowded)
    case 'restore': {
      const relay = act.level.relays.find((r) => r.id === step.relay)
      if (!relay) throw new Error(`playScript: no relay ${step.relay}`)
      return towardCell(act, relay.cell, 'relay', SCRIPT_SKILL, crowded)
    }
    case 'enterStation':
      return towardCell(act, step.cell, 'station', SCRIPT_SKILL, crowded)
  }
}

export function playScript(act: BreachAct, steps: readonly PlaytestStep[], maxTicks: number): PlaytestResult {
  let state = act
  let step = 0
  let ticks = 0
  const events: PlaytestEvent[] = []
  // R62: walking off the companion clock, as the skilled player does (breachBot walkOffClock).
  let crowded = false
  for (;;) {
    // R51: the opening scene comes first, played as the skilled player plays it.
    const opening = state.breach.opening !== null
    while (!opening && step < steps.length && done(state, steps[step] as PlaytestStep)) step++
    if (step >= steps.length || ticks >= maxTicks) break
    const c = state.breach.companion.seconds
    crowded = state.breach.party.length > 0 && (c >= COMPANION.warnSeconds * 0.5 || (crowded && c > BOT.crowdedUntilSeconds))
    const next = advanceBreach(state, opening ? nextOpeningInput(state) : input(state, steps[step] as PlaytestStep, crowded))
    if (!next.ok) throw new Error(`playScript: step ${step} refused: ${JSON.stringify(next.refusal)}`)
    if (next.state.act !== 'breach') throw new Error(`playScript: the breach ended at step ${step}`)
    ticks++
    for (const event of next.events) {
      if (event.kind === 'footstep' || event.kind === 'holdProgress') continue
      events.push({ tick: next.state.breach.tick, step, walkedCells: next.state.breach.headline.walkedCells, event: event as BreachEvent })
    }
    state = next.state
  }
  return { act: state, events, stepsDone: step, ticks }
}
