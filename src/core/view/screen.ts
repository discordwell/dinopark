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
  const screen = screenOf(state, ui)
  switch (state.act) {
    case 'seed':
    case 'build':
      return state.walk
        ? { screen: 'firstPerson', view: penWalkView(state.park, state.walk, events) }
        : { screen: 'builder', view: builderView(state, ui.cursor, events) }
    case 'operations':
      if (screen === 'firstPerson' && state.walk) return { screen, view: penWalkView(state.park, state.walk, events) }
      return screen === 'builder' ? { screen, view: builderView(state, ui.cursor, events) } : { screen: 'console', view: consoleView(state, events) }
    case 'breach':
      return { screen: 'firstPerson', view: breachView(state, events) }
    case 'demoDay':
    case 'ipo':
    case 'ending':
      return { screen: 'card', view: cardView(state) }
  }
}

/**
 * Which screen `viewOf` picks, without building its view, so the shell can name the screen and
 * choose what to mount even while a view function is unfinished.
 */
export function screenOf(state: GameState, ui: ScreenUi): ScreenView['screen'] {
  switch (state.act) {
    case 'seed':
    case 'build':
      return state.walk ? 'firstPerson' : 'builder'
    case 'operations':
      // Section 6: a siren pauses the day, the test ride included; the console answers it, then the ride goes on.
      if (state.walk && !state.ops.alarms.some((a) => a.state.phase === 'loose')) return 'firstPerson'
      return state.ops.phase.phase === 'betweenDays' && ui.rebuilding ? 'builder' : 'console'
    case 'breach':
      return 'firstPerson'
    case 'demoDay':
    case 'ipo':
    case 'ending':
      return 'card'
  }
}

/** The UI state the shell starts with. */
export const IDLE_UI: ScreenUi = { cursor: { tool: { tool: 'inspect' }, hover: null, drag: [], showRegulation: false, selected: null }, rebuilding: false }
