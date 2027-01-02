/**
 * Unit `shell`. The opening scene's sounds (R41): the view lists the moments of the last second or so
 * (the blows on the shutters, what comes down the tunnel, the door), each keyed per time it happens; this
 * plays each key once, however many frames show it or however many ticks a slow frame spans.
 * The breach's own keyed sounds (FirstPersonView.moments: the hisses of the truce) play the same way.
 * Presentation state only: which keys were heard, on this screen alone: every leg of a night's journey (R339) begins its clock,
 * and so its keys, over again.
 */
import type { ScreenView, SoundCue } from '../../../contract/view.ts'

export function createOpeningSounds(): (view: ScreenView | null, screen?: string) => SoundCue[] {
  const heard = new Set<string>()
  let on = ''
  return (view, screen = '') => {
    if (screen !== on) { heard.clear(); on = screen }
    if (view?.screen !== 'firstPerson') return []
    // The breach's own keyed sounds (a warned animal's hiss, R55, R59) and the opening's.
    const fresh = [...view.view.moments, ...(view.view.opening?.moments ?? [])].filter((m) => !heard.has(m.key))
    for (const m of fresh) heard.add(m.key)
    return fresh.map((m) => m.cue)
  }
}
