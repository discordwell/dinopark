/**
 * Unit `shell`. The opening scene's sounds (R41): the view lists the moments of the last second or so
 * (the claw's tear, the grab, the raptor, the door, the chomp), each keyed per time it happens; this
 * plays each key once, however many frames show it or however many ticks a slow frame spans.
 * Presentation state only: which keys were heard.
 */
import type { ScreenView, SoundCue } from '../../../contract/view.ts'

export function createOpeningSounds(): (view: ScreenView | null) => SoundCue[] {
  const heard = new Set<string>()
  return (view) => {
    if (view?.screen !== 'firstPerson' || view.view.opening === null) return []
    const fresh = view.view.opening.moments.filter((m) => !heard.has(m.key))
    for (const m of fresh) heard.add(m.key)
    return fresh.map((m) => m.cue)
  }
}
