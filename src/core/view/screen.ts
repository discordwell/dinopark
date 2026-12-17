/**
 * Which screen draws the current state, and its view model. Written with the contract; each view
 * function belongs to the unit named in its file.
 */
import type { GameEvent, GameState } from '../../contract/game.ts'
import type { ScreenUi, ScreenView } from '../../contract/view.ts'
import { builderView } from './builderView.ts'
import { cardView } from './cardView.ts'
import { consoleView } from './consoleView.ts'
import { breachView, penWalkView } from './firstPersonView.ts'

export function viewOf(state: GameState, ui: ScreenUi, events: readonly GameEvent[]): ScreenView {
  const { cursor } = ui
  switch (state.act) {
    case 'seed':
    case 'build':
      return state.walk
        ? { screen: 'firstPerson', view: penWalkView(state.park, state.walk, events) }
        : { screen: 'builder', view: builderView(state, cursor, events) }
    case 'operations':
      if (state.walk) return { screen: 'firstPerson', view: penWalkView(state.park, state.walk, events) }
      return state.ops.phase.phase === 'betweenDays' && ui.rebuilding
        ? { screen: 'builder', view: builderView(state, cursor, events) }
        : { screen: 'console', view: consoleView(state, events) }
    case 'breach':
      return { screen: 'firstPerson', view: breachView(state, events) }
    case 'demoDay':
    case 'ipo':
    case 'ending':
      return { screen: 'card', view: cardView(state) }
  }
}

/** The UI state the shell starts with. */
export const IDLE_UI: ScreenUi = { cursor: { tool: { tool: 'inspect' }, hover: null, drag: [], showRegulation: false, selected: null }, rebuilding: false }
