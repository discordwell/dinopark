/**
 * The first-run help line: one plain sentence saying what to do next where no screen says it
 * itself. The builder and the console say it through the advisor (R35, R36), and a card through its
 * one button, so the line is empty there. A pure function of the state, the screens' UI and
 * the controls the shell sees the player using.
 */
import type { GameState } from '../../contract/game.ts'
import type { ScreenUi } from '../../contract/view.ts'
import { TICK_HZ } from '../data/scale.ts'
import { BREACH_HUD } from '../data/look.ts'
import { promptOf } from './firstPersonView.ts'
import { openingLine } from './opening.ts'

/** What the player plays the first-person half with: keys and the mouse, or the touch controls (src/game/tech/touch.ts). */
export type Controls = 'keys' | 'touch'

/**
 * The first-person half's words for each kind of controls, set in the look's type over the night
 * (src/game/fp/hud.ts). R35 and the owner's "There's way too much text": one short instruction, only
 * where the player would otherwise be stuck, gone when acted on.
 */
const WORDS: Readonly<Record<Controls, Readonly<Record<'move' | 'use' | 'press' | 'map' | 'contain', string>>>> = {
  keys: {
    move: 'W A S D to walk, the mouse to look',
    use: 'Hold E',
    press: 'E:',
    map: 'Hold M for the map',
    contain: 'Throw a flare (F) into its pen, then hold E at the gate',
  },
  touch: {
    move: 'The left thumb walks, a drag on the right looks',
    use: 'Hold Use',
    press: 'Use:',
    map: 'Hold Map for the map',
    contain: 'Throw a flare into its pen, then hold Use at the gate',
  },
}

export function helpLine(state: GameState, _ui: ScreenUi, controls: Controls = 'keys'): string {
  const words = WORDS[controls]
  switch (state.act) {
    case 'seed':
    case 'build':
    case 'operations':
      // R35, R36: the builder, the console and the rebuild speak through the advisor (src/core/view/advisor.ts).
      return ''
    case 'demoDay':
    case 'ipo':
      // A card is its own instruction: one button.
      return ''
    case 'breach': {
      // Round fifteen (05 section 6): with keys, every prompt of the night is a keycap on what it works (keycaps.ts),
      // and the walk's line goes; the words stay for the touch controls, which have no keys to draw.
      if (controls === 'keys') return ''
      const b = state.breach
      // A player who has walked, or has been here before a reload, knows how.
      const walked = b.player.walkedMetres >= BREACH_HUD.moveHintMetres || b.reloads > 0
      switch (b.phase) {
        case 'bunker':
          return openingLine(state, controls)
        case 'crossing':
          // A relay is found by its light and the lamps say when it comes on; the words only say how to work it.
          if (b.holding) return ''
          {
            const p = promptOf(state)
            // R62: a station's door takes one press, and says what it does there.
            if (p?.key === 'press') return `${words.press} ${p.text}`
            if (p?.key === 'interact') return words.use
          }
          if (!walked) return words.move
          // The owner: "There's way too much text." The map's words only to a player who has not yet
          // raised it after the opening (the rules' heldOnce), for a short while from mapHintSeconds in;
          // once it has been raised, never again.
          {
            const since = b.tick / TICK_HZ - BREACH_HUD.mapHintSeconds
            if (b.map !== null && b.map.heldOnce !== true && since >= 0 && since < BREACH_HUD.mapHintShowSeconds) return words.map
          }
          return ''
        case 'atStrongpoint':
          // The two buttons on the HUD say it.
          return ''
        case 'contain':
          return b.holding ? '' : words.contain
        case 'ended':
          return ''
      }
      return ''
    }
    case 'ending':
      return `That was your run: read your fate, then press '${NIGHT_OVER}'.`
  }
}

/**
 * The ending card's button when no morning follows (a test door's B before the park's own cut, a dev page's
 * night): the page is loaded again on the park as it was saved. Not "Play again" (round sixteen, step 5: the
 * site serves one game, whose night always has its morning; this button only leaves a night that had none).
 */
export const NIGHT_OVER = 'Back to the park'
