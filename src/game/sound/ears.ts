/**
 * Unit `shell`. Where a sound was heard from, as a person hears it: the one wording the step-mode play tool prints
 * (tools/proof/hand.ts op=step and op=heard, taught by notes/play/HOW.md: `+0.27s animal.hiss loud 0.512 behind near`)
 * and the sound tools count with (tools/sound/ears.ts), so the two never say the same thing two ways.
 *
 * 2026-12-20, the step tool's choice (Addendum 32): four quarters of 90 degrees round the way the player faces, from the
 * sound's side (pan, -1 left to 1 right) and how far ahead it is (ahead, -1 behind to 1 ahead); near is within
 * PLACE.nearMetres. A sound that lasts says the same as it starts and as it ends (where it last was). One on a day screen,
 * which has no facing, carries no `ahead` or distance, so only its stereo side.
 */
import { PLACE } from '../../core/data/sound.ts'

export type Side = 'ahead' | 'left' | 'right' | 'behind'

/** A sound as the page records it (sound.ts HeardLog). */
export interface Heard {
  readonly t: number
  readonly key: string
  readonly pan: number
  readonly gain: number
  readonly ahead?: number
  readonly metres?: number
  readonly placed?: boolean
  readonly over?: boolean
}

/** Its quarter of the way the player faces: `pan` -1 left to 1 right, `ahead` 1 ahead to -1 behind. */
export function sideOf(pan: number, ahead: number): Side {
  const bearing = (Math.atan2(pan, ahead) * 180) / Math.PI
  return Math.abs(bearing) <= 45 ? 'ahead' : Math.abs(bearing) >= 135 ? 'behind' : bearing > 0 ? 'right' : 'left'
}

/** Where it was heard: `at you`, a side and near or far, or on a day screen its stereo side alone. */
export function whereHeard({ pan, ahead, metres, placed, over }: Omit<Heard, 't' | 'key' | 'gain'>): string {
  if (placed === false) return 'at you'
  if (placed === undefined || ahead === undefined || metres === undefined) return pan < -0.3 ? 'left' : pan > 0.3 ? 'right' : 'middle'
  return `${over === true ? 'overhead ' : ''}${sideOf(pan, ahead)} ${metres <= PLACE.nearMetres ? 'near' : 'far'}`
}

/** One line of op=heard or op=step; `from` is the time the line counts from, `sign` marks a time into a step. */
export function heardLine(heard: Heard, from: number, sign: '' | '+'): string {
  return `${sign}${((heard.t - from) / 1000).toFixed(2)}s ${heard.key} loud ${heard.gain.toFixed(3)} ${whereHeard(heard)}`
}
