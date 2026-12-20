/**
 * Every word on the response screen (docs/design/09-zones-and-screens.md section 7.1; the test page's `?desk=1`): the
 * animals' own names, the units' three words, the toggle's two and Evacuate. 09's "Main gates shut" belongs to the
 * island, whose town road the zoo has not got, so the zoo's screen never shows it. Money is a number.
 */
import { BUTTON } from './fbWords.ts'

/** The word under each unit's picture in the bar (09 7.1). */
export const UNIT_WORD = {
  keepers: 'Keepers',
  station: 'Station',
  helicopter: 'Helicopter',
} as const

/**
 * The toggle's two words, the siren card's own (words.md: plain). Its mark is the owner's, 2026-12-19: "you can pick
 * between stun gun vs lethals." (09 section 7.2).
 */
export const TOGGLE_WORD = { stun: BUTTON.stun, lethal: BUTTON.lethal } as const

/** The one press that walks the guests out (09 7.1). */
export const EVACUATE = 'Evacuate'
