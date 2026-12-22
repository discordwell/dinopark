/**
 * Unit `fp-view`. R224 (2026-12-22, the coordinating session's; night-step-53: "I was out of breath and nothing had told
 * me"): what is in your hands heaves with a breath run short and sinks as it goes (HEAVE), on the clock its sound keeps
 * (src/game/sound/winded.ts). On top of a flinch, which sets the group first.
 */
import type { Object3D } from 'three'
import type { Breathing } from '../../contract/view.ts'
import { breathPhase } from '../../core/breach/breath.ts'
import { BREATH_LEFT } from '../../core/data/breach.ts'
import { HEAVE } from '../../core/data/look.ts'

const smooth = (k: number): number => k * k * (3 - 2 * k)

/** How far the held things are moved up (metres, down below 0) and tipped nose down (radians) by a breath. */
export function heaveOf(breathing: Breathing | undefined): { readonly y: number; readonly tip: number } {
  if (breathing === undefined) return { y: 0, tip: 0 }
  const gone = Math.max(0, (breathing.heavy - BREATH_LEFT.shortShare) / (1 - BREATH_LEFT.shortShare))
  const phase = breathPhase(breathing.clock)
  const full = phase < 1 ? smooth(phase) : 1 - smooth(phase - 1)
  return { y: gone * (HEAVE.rise * full - HEAVE.sag), tip: gone * HEAVE.tip * (1 - 0.4 * full) }
}

export function heave(held: Object3D, breathing: Breathing | undefined): void {
  const { y, tip } = heaveOf(breathing)
  held.position.y += y
  held.rotation.x -= tip
}
