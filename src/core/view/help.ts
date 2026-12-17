/**
 * The first-run help line: one plain sentence saying what to do next where no screen says it
 * itself. The builder and the console say it through the advisor (R35, R36), and a card through its
 * one button, so the line is empty there. A pure function of the state and the screens' UI.
 */
import type { GameState } from '../../contract/game.ts'
import type { ScreenUi } from '../../contract/view.ts'
import { HOLDS } from '../data/breach.ts'

const MOVE = 'W A S D to walk, the mouse to look (click the view to hold the mouse)'

export function helpLine(state: GameState, _ui: ScreenUi): string {
  switch (state.act) {
    case 'seed':
    case 'build': {
      const walk = state.walk
      if (walk) {
        return walk.sweetSpot.found
          ? 'You found the best spot: walk back to the gate and hold E to leave.'
          : `Walk into the pen to find the best place to watch the animal from (${MOVE}).`
      }
      // R35, R36: the builder's instruction is the advisor's line (src/core/view/advisor.ts).
      return ''
    }
    case 'demoDay':
    case 'ipo':
      // A card is its own instruction: one button.
      return ''
    case 'operations': {
      const loose = state.ops.alarms.some((a) => a.state.phase === 'loose')
      if (state.walk && !loose) return 'You are on the deck for the test ride: look around with the mouse; it ends when the day does.'
      // R35, R36: the console and the rebuild speak through the advisor.
      return ''
    }
    case 'breach': {
      const b = state.breach
      switch (b.phase) {
        case 'bunker':
          return `The animals are out: leave the bunker by its door (${MOVE}).`
        case 'crossing':
          return b.relaysOn.every(Boolean)
            ? 'Every relay is on: get to the strongpoint (hold M for the map).'
            : `Find a relay (hold M for the map), stand at it and hold E for ${HOLDS.relaySeconds} seconds; click to shoot, F throws a flare, walk into a station to refill and save.`
        case 'atStrongpoint':
          return state.level.ending.containOffered ? 'Press 1 to go back and contain the park, or 2 to escape by helicopter.' : 'Press 2 to escape by helicopter.'
        case 'contain':
          return `Throw a flare (F) into the headline's pen, then hold E at its gate for ${HOLDS.containSeconds} seconds.`
        case 'ended':
          return 'The breach is over.'
      }
      return ''
    }
    case 'ending':
      return "That was your run: read your fate, then press 'Play again'."
  }
}
