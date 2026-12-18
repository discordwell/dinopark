/**
 * Unit `shell`. The game's sound, live: one AudioContext started by the player's first click or key,
 * and the engine (engine.ts) fed each frame with the frame's cues, where you are and the scene
 * (scene.ts). Every sound is synthesised (voices.ts, beds.ts, tune.ts); there are no sound files.
 */
import type { SoundCue } from '../../contract/view.ts'
import type { Heard, Listener } from './engine.ts'
import { createEngine, type Engine } from './engine.ts'
import type { SoundScene } from './scene.ts'

export { placeCue, type Listener } from './engine.ts'

export interface SoundPlayer {
  play(cues: readonly SoundCue[], listener: Listener | null, scene: SoundScene): void
  readonly muted: boolean
  setMuted(muted: boolean): void
  dispose(): void
}

/** Events that can carry the player's gesture: the AudioContext starts or resumes only inside one. */
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const

/**
 * What a driver reads of the sounds started (tools/proof/hand.ts `op=heard`): when a page sets
 * `window.__heard` to an array, each cue started is pushed to it by name, loudness and side, and each held
 * sound (an animal eating) as it starts and as it stops (`animal.feed:stop`).
 */
type HeardLog = { t: number; key: string; pan: number; gain: number }[]

/**
 * The AudioContext starts inside the player's first click or key press, since a browser refuses one
 * started earlier and warns. Until it runs, cues are dropped rather than queued for one loud burst.
 */
export function createSoundPlayer(muted = false): SoundPlayer {
  let context: AudioContext | null = null
  let engine: Engine | null = null
  let quiet = muted
  const wake = (): void => {
    if (navigator.userActivation && !navigator.userActivation.isActive) return
    if (!context) {
      context = new AudioContext({ latencyHint: 'playback' })
      engine = createEngine(context, context.destination, Math.floor(Math.random() * 2 ** 31))
      engine.setMuted(quiet, context.currentTime)
    }
    if (context.state === 'suspended') void context.resume().catch(() => {})
  }
  for (const type of GESTURES) window.addEventListener(type, wake, { capture: true })
  const heardLog = (key: string, heard: { readonly pan: number; readonly gain: number }): void => {
    const into = (window as unknown as { __heard?: HeardLog }).__heard
    if (Array.isArray(into)) into.push({ t: performance.now(), key, pan: heard.pan, gain: heard.gain })
  }
  const log = (cue: SoundCue, heard: Heard): void => heardLog(heard.as ? `${cue.sound}:${heard.as}` : cue.sound, heard)

  return {
    play(cues, listener, scene) {
      if (context?.state !== 'running' || !engine) return
      const now = context.currentTime
      for (const h of engine.update(scene, listener, now)) heardLog(h.key, h)
      for (const cue of cues) {
        const heard = engine.cue(cue, scene, listener, now)
        if (heard) log(cue, heard)
      }
    },
    get muted() {
      return quiet
    },
    setMuted(next) {
      quiet = next
      if (context && engine) engine.setMuted(next, context.currentTime)
    },
    dispose() {
      for (const type of GESTURES) window.removeEventListener(type, wake, { capture: true })
      void context?.close()
      context = null
      engine = null
    },
  }
}
