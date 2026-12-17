/**
 * R32: the switch to first person is a complete surprise, so no text a player can see before the
 * breach may name a control, a view or a tool of the second half, or put the player's body in the
 * park. This is the one list of words that give it away: src/core/view/spoilers.test.ts plays whole
 * runs and holds every pre-breach string, every line the advisor can say, the saved-run line and
 * index.html against it.
 *
 * The rule for the saved run's screen (src/game/app/continue.ts, src/core/save.ts whereSaved): what
 * it says of a run saved before the break passes this list and names no member (R37); of a run
 * saved in the breach it may say anything, since the player has seen it.
 */

/** Words and phrases that belong to the breach only, matched without regard to case. */
export const SPOILERS: readonly string[] = [
  'first person',
  'first-person',
  'wasd',
  'w a s d',
  'mouse look',
  'mouse to look',
  'look around',
  'click the view',
  'hold the mouse',
  'rifle',
  'flare',
  'shoot',
  'reload',
  'sprint',
  'crouch',
  // The player's hands; the owner's `expect` line has guests eat from "their hands" (R36).
  'your hands',
  'your character',
  'walk into',
  'walk back',
  'with you',
  'spots for you',
  'standing on the deck',
  'on the deck for',
  'ride out',
  'best spot',
  'to attend',
  'relay',
  'hold e',
  'hold m',
  'hold use',
  'thumb',
]

/** The entries of SPOILERS that `text` contains. */
export function spoilersIn(text: string): string[] {
  const lower = text.toLowerCase()
  return SPOILERS.filter((word) => lower.includes(word))
}
