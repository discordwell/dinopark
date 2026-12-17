/**
 * The scripted players' own numbers (unit `scripted`): how the breach bot aims, steers and judges.
 * None is a rule; each is a judgment about a plausible player, so a person can tune them here.
 */
export const BOT = {
  /** Nav cells down the distance field to aim the walk at. */
  lookaheadNavCells: 4,
  /** Packs still feeding are shot from this many cells, inside the rifle's reach (table 3.7: they notice at 2). */
  shootFeedingCells: 1.9,
  /** The widest aim error, radians, at skill 0; it shrinks as skill rises. */
  aimErrorRadians: 0.03,
  /** A flare goes at a large animal charging or swinging within this many cells (r82). */
  flareLargeCells: 1.5,
  /** Stand this share of the use range from a relay or gate before holding use. */
  useRangeShare: 0.6,
  /** Facing within this, radians, counts as aimed for a throw. */
  aimToleranceRadians: 0.05,
  /** The walking cost of a nav cell the bot keeps out of (the headline's pen on the contain walk). */
  avoidCost: 20,
} as const
