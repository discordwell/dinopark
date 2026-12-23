/** What the engine asks of a scene, whichever screen it is of: which animal a cue comes from, and where on a day's screen a thing is heard. */
import { DAY_BED, GROWTH, ISLAND_BED } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import type { HeardAnimal, SoundScene } from './scene.ts'
import type { AnimalKind } from './voices.ts'

/** The animal a placed cue comes from: the nearest one heard within a few metres of where it plays. */
export function kindAt(scene: SoundScene, at: { readonly x: number; readonly z: number } | null): AnimalKind | null {
  return animalAt(scene, at)?.kind ?? null
}

/** The nearest animal heard within a few metres of `at`, with its voice and what stirred it; given `kind`, the nearest of that kind. */
export function animalAt(scene: SoundScene, at: { readonly x: number; readonly z: number } | null, kind?: string): HeardAnimal | null {
  const animals = [...('animals' in scene ? (scene.animals ?? []) : []), ...('fallen' in scene ? (scene.fallen ?? []) : []), ...(scene.kind === 'day' ? scene.pens : [])]
  if (!at) return null
  let best: HeardAnimal | null = null
  let bestMetres: number = GROWTH.voiceMetres
  for (const a of animals) {
    if (kind !== undefined && a.kind !== kind) continue
    const d = Math.hypot(a.at.x - at.x, a.at.z - at.z)
    if (d < bestMetres) [best, bestMetres] = [a, d]
  }
  return best
}

/**
 * How a sound at `at` is heard by day from the screen: its side (-1 left to 1 right) and how loud for
 * where it is in the view (DAY_BED.view): louder the closer the view, fainter off screen.
 */
export function onScreen(scene: Extract<SoundScene, { kind: 'day' | 'island' }>, at: Vec2): { readonly pan: number; readonly gain: number; readonly inView: boolean } {
  const half = scene.span / 2
  const dx = (at.x - scene.centre.x) / half
  const dz = (at.z - scene.centre.z) / half
  const out = Math.max(Math.abs(dx), Math.abs(dz))
  // Sound fourteen: the island's view is wider, so as near is a wider span (ISLAND_BED.view).
  const V = scene.kind === 'island' ? ISLAND_BED.view : DAY_BED.view
  const close = Math.max(1, Math.min(V.most, V.fullSpanMetres / scene.span))
  return { pan: Math.max(-1, Math.min(1, dx)), gain: out <= 1 ? close : 1 / out, inView: out <= 1 }
}

/** Where an animal is on the screen (scene.ts onScreen), with it. */
export type Seen = { readonly a: HeardAnimal; readonly pan: number; readonly gain: number; readonly inView: boolean }

/** The penned animals that may call now: all those in view, and off it only the plant-eaters (no far roar reads as a threat). */
export function pensHeard(scene: Extract<SoundScene, { kind: 'island' }>): Seen[] {
  return scene.animals.filter((a) => a.herd === undefined).map((a) => ({ a, ...onScreen(scene, a.at) })).filter((h) => h.inView || !h.a.hunts)
}

/** The herds and packs loose that may be heard now: only those in view, and only while the view is close (ISLAND_BED.herds). */
export function herdsHeard(scene: Extract<SoundScene, { kind: 'island' }>): Seen[] {
  if (scene.span > ISLAND_BED.herds.closeSpanMetres) return []
  return scene.animals.filter((a) => a.herd !== undefined).map((a) => ({ a, ...onScreen(scene, a.at) })).filter((h) => h.inView)
}
