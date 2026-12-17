/** Unit `shell`. Plays SoundCues with WebAudio; synthesised placeholders until sound assets exist. */
import type { SoundCue } from '../../contract/view.ts'
import { todo } from '../../core/todo.ts'

export interface SoundPlayer {
  play(cues: readonly SoundCue[], listener: { readonly x: number; readonly y: number; readonly z: number; readonly yaw: number } | null): void
  dispose(): void
}

export function createSoundPlayer(): SoundPlayer {
  return todo('shell: createSoundPlayer')
}
