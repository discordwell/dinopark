/**
 * The park seen from above (the builder and the console): every number and colour of its look in one
 * place. None of these is a rule: they change only what the plan shows, never what the park is.
 * Colours follow docs/art/style-packet.md ("Colour from above").
 */
import type { FenceTier, SpeciesId } from '../../contract/park.ts'

export const PLAN_LOOK = {
  /**
   * Animals are drawn this many times life size from above, so a gallimimus reads in a 3-cell pen at
   * the builder's default zoom (life size it is a few pixels across).
   */
  animalScale: 2.6,
  /** A building, station or viewing point is drawn to fill this share of its cells' width. */
  buildingFill: 0.86,
  /** Trees drawn on each forest cell, and their size against life. */
  treesPerForestCell: 3,
  treeScale: 1.9,
  /** Animals amble round their pens at this many metres a second (life size). */
  roamSpeed: 2.2,
  /** Seconds an animal stands still between ambles. */
  roamRest: 3,
} as const

/** Field colours from the style packet: what marks a species on the plan (pen floor wash, palette, labels). */
export const SPECIES_COLOUR: Readonly<Record<SpeciesId, string>> = {
  tyrannosaurus: '#e65236',
  velociraptor: '#247f88',
  dilophosaurus: '#b85e72',
  triceratops: '#a4c4ae',
  stegosaurus: '#a36db2',
  gallimimus: '#eda33b',
}

/** A pen's fence drawn flat around it, by tier: its colour, and its width in metres. */
export const FENCE_LOOK: Readonly<Record<FenceTier, { readonly colour: string; readonly width: number; readonly inner: string | null; readonly label: string }>> = {
  1: { colour: '#2c4a48', width: 1.6, inner: null, label: 'wire' },
  2: { colour: '#24413f', width: 2.4, inner: '#f2c14e', label: 'electric' },
  3: { colour: '#328e90', width: 6, inner: '#efe7cf', label: 'moat and wall' },
}

/** The plan's ground and marks. */
export const PLAN_COLOUR = {
  /** Meadow fern (#759758 in the style packet, lifted to read the same under the plan's sun), and the patches mottling it. */
  meadow: '#86a85c',
  meadowLight: '#a9c46e',
  meadowDark: '#6a8e4e',
  /** Paddock spring green: the floor inside a pen. */
  paddock: '#92ac60',
  /** Beyond the site's edge. */
  surround: '#4e7444',
  siteEdge: '#f4efd9',
  ghostOk: '#4caf50',
  ghostBad: '#e53935',
  covered: '#3f8f5a',
  uncovered: '#ff5a36',
  stop: '#ffd23f',
  hungry: '#ff3b3b',
  alarm: '#ff3b3b',
} as const
