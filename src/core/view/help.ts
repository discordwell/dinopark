/**
 * The first-run help line: one plain sentence saying what to do next where no screen says it
 * itself. The builder and the console say it through the advisor (R35, R36), and a card through its
 * one button, so the line is empty there. A pure function of the state, the screens' UI and
 * the controls the shell sees the player using.
 */
import type { GameState } from '../../contract/game.ts'
import type { ScreenUi } from '../../contract/view.ts'
import { HOLDS } from '../data/breach.ts'
import { openingLine } from './opening.ts'

/** What the player plays the first-person half with: keys and the mouse, or the touch controls (src/game/tech/touch.ts). */
export type Controls = 'keys' | 'touch'

/** The first-person lines' words for each kind of controls. */
const WORDS: Readonly<Record<Controls, Readonly<Record<'move' | 'look' | 'use' | 'map' | 'shoot' | 'flare' | 'choose' | 'escape', string>>>> = {
  keys: {
    move: 'W A S D to walk, the mouse to look (click the view to hold the mouse)',
    look: 'look around with the mouse',
    use: 'hold E',
    map: 'hold M for the map',
    shoot: 'click to shoot, F throws a flare',
    flare: 'Throw a flare (F)',
    choose: 'Press 1 to go back and contain the park, or 2 to escape by helicopter.',
    escape: 'Press 2 to escape by helicopter.',
  },
  touch: {
    move: 'the left thumb walks, a drag on the right looks',
    look: 'drag on the right to look around',
    use: 'hold Use',
    map: 'hold Map for the map',
    shoot: 'Fire shoots, Flare throws a flare',
    flare: 'Throw a flare (Flare)',
    choose: 'Tap Contain to go back and contain the park, or Escape to leave by helicopter.',
    escape: 'Tap Escape to leave by helicopter.',
  },
}

export function helpLine(state: GameState, _ui: ScreenUi, controls: Controls = 'keys'): string {
  const words = WORDS[controls]
  switch (state.act) {
    case 'seed':
    case 'build': {
      const walk = state.walk
      if (walk) {
        return walk.sweetSpot.found
          ? `You found the best spot: walk back to the gate and ${words.use} to leave.`
          : `Walk into the pen to find the best place to watch the animal from (${words.move}).`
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
      if (state.walk && !loose) return `You are on the deck for the test ride: ${words.look}; it ends when the day does.`
      // R35, R36: the console and the rebuild speak through the advisor.
      return ''
    }
    case 'breach': {
      const b = state.breach
      switch (b.phase) {
        case 'bunker':
          return openingLine(state, controls)
        case 'crossing':
          return b.relaysOn.every(Boolean)
            ? `Every relay is on: get to the strongpoint (${words.map}).`
            : `Find a relay (${words.map}), stand at it and ${words.use} for ${HOLDS.relaySeconds} seconds; ${words.shoot}, walk into a station to refill and save.`
        case 'atStrongpoint':
          return state.level.ending.containOffered ? words.choose : words.escape
        case 'contain':
          return `${words.flare} into the headline's pen, then ${words.use} at its gate for ${HOLDS.containSeconds} seconds.`
        case 'ended':
          return 'The breach is over.'
      }
      return ''
    }
    case 'ending':
      return "That was your run: read your fate, then press 'Play again'."
  }
}
