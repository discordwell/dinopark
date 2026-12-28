/**
 * What a keepers' room can be dressed as (2026-12-23): who lies in its bay is one of the animals over it, and what is out on its benches is what was being done for them. A dress is the paint of its walls, which of its lamps
 * are out and the variant of every piece in it (src/assets/looks/brochure/assets/keeper.*.ts).
 */
import type { SpeciesId } from '../../contract/park.ts'

/** In the art's order: a young horned one asleep in a sling; a sling torn through and empty; a hunter strapped down; a cradle of eggs; something under a sheet. */
export const DRESSES = ['calf', 'gone', 'hunter', 'eggs', 'sheet'] as const
export type Dress = (typeof DRESSES)[number]
/** The landing's, on the journey: whoever finds the winch of its hoist can let it down (R389). */
export const LANDING_DRESS: Dress = 'calf'

/** Whose patient each animal's keepers have, the likeliest first. */
const OF: Readonly<Record<SpeciesId, readonly Dress[]>> = {
  triceratops: ['calf', 'eggs'],
  stegosaurus: ['calf', 'eggs'],
  velociraptor: ['hunter', 'gone'],
  dilophosaurus: ['gone', 'hunter'],
  tyrannosaurus: ['gone', 'sheet'],
  gallimimus: ['eggs', 'sheet'],
  diplodocus: ['sheet', 'eggs'],
}

/** The dress of a room under these animals: by those it has most of, one that is `worn` already passed over while another is left. Once all are worn they come round again, the one longest ago first. */
export function dressFor(over: readonly SpeciesId[], worn: readonly Dress[]): Dress {
  const count = (s: SpeciesId): number => over.filter((k) => k === s).length
  const wants = [...new Set([...[...new Set(over)].sort((a, b) => count(b) - count(a) || over.indexOf(a) - over.indexOf(b)).flatMap((s) => OF[s]), ...DRESSES])]
  return wants.find((d) => !worn.includes(d)) ?? wants.reduce((a, b) => (worn.lastIndexOf(b) < worn.lastIndexOf(a) ? b : a))
}
