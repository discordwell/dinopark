/**
 * Unit `shell`. Sound fifteen, step 2 (EARS_OUT): what the sound is played into, speakers or headphones, and how a placed
 * sound is put round you for each: on speakers the engine's two ears (engine.ts place, held.ts), on headphones Web Audio's
 * head-related panner at the sound's place round your head. Remembered in this browser; `?ears=` in the address wins.
 */
import { EARS_OUT } from '../../core/data/sound.ts'

export type EarsMode = (typeof EARS_OUT.modes)[number]

const KEY = 'dinopark.ears'

/** The mode this browser chose last, or the address's, or the default. */
export function rememberedEars(): EarsMode {
  try {
    const asked = new URLSearchParams(location.search).get('ears')
    if (asked === 'speakers' || asked === 'headphones') return asked
    const kept = localStorage.getItem(KEY)
    if (kept === 'speakers' || kept === 'headphones') return kept
  } catch {
    // No address or no storage (a tool, a browser that keeps nothing): the default.
  }
  return EARS_OUT.defaultMode
}

export function keepEars(mode: EarsMode): void {
  try {
    localStorage.setItem(KEY, mode)
  } catch {
    // A browser that keeps nothing still plays this visit so.
  }
}

/**
 * A head-related panner for a sound `pan` right, `ahead` in front and `up` metres above your ears, `metres` off; its own
 * fall with distance off (the engine's law has it).
 */
export function headPanner(ctx: BaseAudioContext, pan: number, ahead: number, up: number, metres: number): PannerNode {
  const r = Math.max(metres, 0.5)
  return new PannerNode(ctx, { panningModel: 'HRTF', distanceModel: 'linear', refDistance: 1, maxDistance: 1e5, rolloffFactor: 0, positionX: pan * r, positionY: up, positionZ: -ahead * r })
}

/** Moves a head-related panner to a new place round you within a frame. */
export function moveHead(p: PannerNode, pan: number, ahead: number, up: number, metres: number, now: number, glide: number): void {
  const r = Math.max(metres, 0.5)
  p.positionX.setTargetAtTime(pan * r, now, glide)
  p.positionY.setTargetAtTime(up, now, glide)
  p.positionZ.setTargetAtTime(-ahead * r, now, glide)
}
