/** Unit `shell`. Which sounds the events of one advance start. */
import type { GameEvent } from '../../contract/game.ts'
import type { SoundCue } from '../../contract/view.ts'
import { todo } from '../todo.ts'

export function soundsFor(events: readonly GameEvent[]): SoundCue[] {
  return todo('shell: soundsFor')
}
