/**
 * R413, the coordinating session's (2026-12-27): what his men say in the night of the animals they look after by day (breach/ofTheirs.ts). All numbers [the session's].
 * `apart`: seconds between two of them. `over`: seconds another's line may take, the long ones and the rest, and how long danger has to be past. `sees`: an animal is before
 * him within so many metres and degrees of the middle of his look; `stands`: and so near, that one can tell how it is with it; `dead`: that of a man who has fallen. `calls`:
 * how far off a call is still plain, `touch`: and the two of a pair keeping in touch; `answers`: seconds in which it can be answered. `aims`: his gun is on it. `saw`: the gun
 * is down for `down` seconds, and between so many seconds after he was told. `minute`: so long after it fell, and no later. `every`: ticks between two looks about.
 * Undo: `on` false.
 */
export const OF_THEIRS = {
  on: true,
  apart: 30, over: { long: 15, short: 5, danger: 2 }, sees: { metres: 50, degrees: 25, over: 1 }, stands: 32, dead: 38, calls: 150, touch: 45, answers: 7,
  aims: { metres: 60, degrees: 5 }, saw: { down: 1, from: 30, to: 75 }, minute: { from: 3, to: 60 }, every: 6,
} as const
