/** R294, R402: how a cabin swings from its cable, the same for its picture and for whatever is worked in it. By itself, for the gondola's picture is the day's as well, and the plain page carries none of the night's rules (src/game/app/plainAddress.test.ts). */
import { CABIN_SWAYS } from '../data/ownNight.ts'
import * as exact from './exactMath.ts'

/** What dies down: over how many seconds, and what of it stays. */
const DIES: Readonly<Record<string, readonly [over: number, stays: number]>> = { hold: [9, 0.35], board: [2.6, 0.28] }

/** How a cabin leans at `t` of its clock, radians: across the way it goes and along it. */
export function swayOf(clip: string, t: number): { readonly across: number; readonly along: number } {
  const [much, often] = CABIN_SWAYS[clip as keyof typeof CABIN_SWAYS] ?? CABIN_SWAYS.dead, dies = DIES[clip]
  if (dies === undefined) return { across: much * exact.sin(t * often), along: much * 0.6 * exact.sin(t * often * 0.83 + 1) }
  // Stopped in its swing, or stepped into, that dies down.
  const [over, stays] = dies, x = Math.max(0, t) / over, by = much * (stays + (1 - stays) / (1 + x + (x * x) / 2 + (x * x * x) / 6))
  return { across: by * exact.sin(t * often), along: by * 0.6 * exact.sin(t * often * 0.83 + (clip === 'board' ? 0 : 1)) }
}
