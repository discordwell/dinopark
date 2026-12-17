/**
 * The park seen from above (the builder and the console): every number and colour of its look in one
 * place. None of these is a rule: they change only what the plan shows, never what the park is.
 * Colours follow docs/art/style-packet.md ("Colour from above").
 */
import type { FenceTier, SpeciesId } from '../../contract/park.ts'

export const PLAN_LOOK = {
  /**
   * The builder's and the console's one camera angle (R38): 2:1 dimetric, the "isometric" of the
   * city builders of that era, whose ground tiles are diamonds twice as wide as they are tall. The
   * camera looks down at 30 degrees (asin 0.5 makes the 2:1 diamond) from the south-east corner,
   * turned 45 degrees, with an orthographic lens: no perspective, no tilt, no horizon at any zoom.
   */
  iso: { yawDegrees: 45, pitchDegrees: 30 },
  /** Half the view's height in metres at each zoom step, closest first; the wheel and a pinch move one step. */
  zoomSteps: [24, 36, 54, 81, 122, 182, 273],
  /** The step the builder opens at: the whole site in view at 1440 by 900. */
  zoomStart: 6,
  /** A pointer this many CSS pixels from the window's edge pans the view, at `edgePanRate` view heights a second. */
  edgePanPixels: 12,
  edgePanRate: 0.9,
  /** A pinch that grows or shrinks the gap between two fingers by this factor moves one zoom step. */
  pinchStep: 1.35,
  /** Guests on the walk: how many per cell of walk, how fast (metres per second of an operations day, which is short, so they cover ground), and how large they are drawn. */
  guestsPerWalkCell: 1.2,
  guestSpeed: 9,
  guestScale: 2.2,
  /** The most guests drawn at once. */
  maxGuests: 400,
  /** Flat, even daylight (R38): a bright sky light and a soft sun from the south-west; no shadows, no fog. */
  light: { sky: '#ffffff', ground: '#c9d6a8', skyIntensity: 2.1, sun: '#fff6e8', sunIntensity: 1.1, sunFrom: [-0.5, 1, 0.35] },
  /** A building, station or viewing point is drawn to fill this share of its cells' width. */
  buildingFill: 0.86,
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
  meadow: '#8fbf5c',
  meadowLight: '#a9c46e',
  meadowDark: '#6a8e4e',
  /** Paddock spring green: the floor inside a pen. */
  paddock: '#92ac60',
  /** Beyond the site's edge. */
  surround: '#6b9651',
  siteEdge: '#f4efd9',
  ghostOk: '#4caf50',
  ghostBad: '#e53935',
  covered: '#3f8f5a',
  uncovered: '#ff5a36',
  stop: '#ffd23f',
  hungry: '#ff3b3b',
  alarm: '#ff3b3b',
} as const
