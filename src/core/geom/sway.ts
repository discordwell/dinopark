/** R294, R402: how a cabin swings from its cable, the same for its picture and for whatever is worked in it. By itself, for the gondola's picture is the day's as well, and the plain page carries none of the night's rules (src/game/app/plainAddress.test.ts). */
import { CABIN_SWAYS } from '../data/ownNight.ts'
import * as exact from './exactMath.ts'

/** How a cabin leans at `t` of its clock, radians: across the way it goes and along it. */
export function swayOf(clip: string, t: number): { readonly across: number; readonly along: number } {
  const [much, often] = CABIN_SWAYS[clip as keyof typeof CABIN_SWAYS] ?? CABIN_SWAYS.dead, x = Math.max(0, t) / 9
  // Stopped in its swing, that dies down.
  const by = clip === 'hold' ? much * (0.35 + 0.65 / (1 + x + (x * x) / 2 + (x * x * x) / 6)) : much
  return { across: by * exact.sin(t * often), along: by * 0.6 * exact.sin(t * often * 0.83 + 1) }
}
