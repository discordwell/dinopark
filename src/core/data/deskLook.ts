/**
 * How the response screen is drawn (the test page's `?desk=1`; docs/design/09 section 7.1). Look only: no rule reads
 * these. [desk] unless named; [art] from docs/art/looks/brochure.md, "The second screen".
 */
export const DESK_LOOK = {
  /** Seconds the bill takes to rise from the zone into the cash at the end, before the move back: the island's price beat. [art] */
  moneySeconds: 1.4,
  /** A unit dropped within this many pixels of an animal is sent at the animal, else at the ground under the pointer. */
  pickPx: 46,
  /** A name plate's tip stands this many pixels over its animal's feet: a running one, a sleeper, a large one (its top). [art; large: desk] */
  plateLiftPx: { small: 32, asleep: 22, large: 54 },
  /** A name plate's width for a name: so many pixels a letter and the plate's own, within its least and most. [art] */
  plateWidth: { perLetter: 10, plus: 33, least: 82, most: 224 },
  /** The crowd is drawn within this many world metres of its spot. */
  crowdSpreadM: 12,
  /** A dead animal's fall plays this long and then holds. */
  fallSeconds: 1.2,
  /** Seconds an animal shows a dart or a round that hit it. */
  struckSeconds: 0.6,
  /** The kit's response guest's own display scale: the kit's pieces are drawn at the builder's guests' size over this. [art] */
  kitGuestScale: 4.5,
  /** Paper metres the keepers walk ahead of a large animal they lead home on their line. */
  leadAheadM: 14,
  /** World metres the pieces stand over the plan's ground: on the road and open ground, and in a pen. [art] */
  liftM: { road: 0.24, pen: 0.34 },
  /** The bar in CSS pixels at 1280 wide, and its tiles: the art's layout sample (src/lookspage/response/dress.ts). [art] */
  bar: { width: 1236, height: 124, bottom: 14, pad: 14, top: 15, tileStep: 202, tile: { w: 196, h: 68 }, toggleGap: 35, toggle: { w: 246, h: 68 }, evacGap: 55, evac: { w: 248, h: 68 } },
} as const
