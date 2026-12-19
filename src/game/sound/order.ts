/**
 * Unit `shell`. Sound thirteen, the night's order (NIGHT_ORDER): one meaning at a time. A sound that holds the air holds it
 * over a window round its start; who gives way to it steps down for the window (`stepAside`), and the followers' clock
 * waits it out (follow.ts `hold`).
 */
import type { SoundName } from '../../contract/view.ts'
import { NIGHT_ORDER } from '../../core/data/sound.ts'

export type Gives = keyof typeof NIGHT_ORDER.gives
/** A sound the night's order names: a cue's name, or one the engine starts of itself (the crouched tell, the run in your frame). */
export type Holder = keyof typeof NIGHT_ORDER.holds

/** The window a sound holds, and who gives way to it. */
export interface Holds {
  readonly from: number
  readonly to: number
  readonly gives: readonly Gives[]
}

const REST_NOT: ReadonlySet<string> = new Set(NIGHT_ORDER.restNot)

/** The window `sound`, started at `at`, holds at night, or null when it holds none. */
export function holdOf(sound: SoundName | Holder, at: number): Holds | null {
  const h = (NIGHT_ORDER.holds as Readonly<Record<string, { readonly before: number; readonly seconds: number; readonly gives: readonly Gives[] }>>)[sound] ?? (REST_NOT.has(sound) ? null : NIGHT_ORDER.rest)
  return h === null ? null : { from: at - h.before, to: at + h.seconds, gives: h.gives }
}

/**
 * `param` (a gain at 1) stepped down by `gives`'s dB from `from` (or `now`, if that is later) and back once `until` has
 * passed, never before: `until` is the latest hold on it, so a short hold inside a long one does not end the long one.
 */
export function stepAside(param: AudioParam, gives: Gives, from: number, until: number, now: number): void {
  const G = NIGHT_ORDER.gives[gives]
  const to = 10 ** (G.db / 20)
  const t = Math.max(from, now)
  param.cancelScheduledValues(t)
  param.setValueAtTime(param.value, t)
  param.linearRampToValueAtTime(to, t + G.downSeconds)
  param.setValueAtTime(to, Math.max(t + G.downSeconds, until))
  param.linearRampToValueAtTime(1, Math.max(t + G.downSeconds, until) + G.backSeconds)
}
