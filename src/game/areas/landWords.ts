/** What the page says of land: one short line each (docs/design/13, "Words"). */
import type { LandNo } from '../../core/areas/landActs.ts'
import { USE, type SquareLand, type Use } from '../../core/data/squares.ts'

export const LAND_NO = (why: LandNo, least = 0): string => ({
  taken: 'Not all of it is for sale.',
  apart: 'All plots of a zone must touch.',
  wide: 'A zone is at most 3 plots wide and 2 deep.',
  road: 'This would block the road to town.',
  few: `Needs at least ${least} plots.`,
  rock: 'Needs 1 plot with rock.',
  house: 'No main building fits: try other plots.',
  built: 'Not empty: select the whole zone to sell it.',
  left: `Keep at least ${least} plots.`,
  far: 'Too far from this zone.',
})[why]

/** A square's ground, on the pointer. */
export const GROUND: Readonly<Record<SquareLand, string>> = { shore: 'Shore', meadow: 'Meadow', plain: 'Plain', high: 'Rock', forest: 'Forest' }
/** What each kind is for. */
export const USE_SAYS: Readonly<Record<Use, string>> = {
  zoo: 'Animals in pens.', stables: 'Guests ride dinosaurs.', safari: 'Herds, seen from jeeps.', aviary: 'Pteranodons under a net.', hatchery: 'Breed animals.', resort: 'Hotels.',
}
export const LAND = {
  title: 'Land', squaresTile: 'Plots', from: (m: string): string => `from ${m}`, /** Beside a price that is more than he has. */ has: (m: string): string => `you have ${m}`, drag: 'Drag over plots.', name: 'Name', buy: 'Buy', more: 'Add land', less: 'Sell land', shut: 'Close',
  needs: (use: Use): string => (USE[use].rock ? `${USE[use].least} plots, one with rock` : `${USE[use].least} plots`),
  squares: (n: number): string => (n === 1 ? '1 plot' : `${n} plots`),
  back: (m: string): string => `Sell +${m}`,
  /** On a zone he has pressed: the squares it can take are lit. */
  grows: 'Drag over marked plots.',
  /** In a breeding zone, on the row of a kind that lays only in a larger one. */
  breeds: (n: number): string => `Breeds in zones of ${n}+ plots`,
  /** Once, as a kind of animal is shown in a second zone: the owner's thought (2026-12-27: "the game will tell you that visitors want variety"), the design's words. */
  variety: 'Visitors want variety.',
  /** A guest on the way through an arch. */
  onTo: (zone: string): string => `On to ${zone}.`,
  /** On a pen not yet put down: its kind is shown in so many of his other zones, and brings `share` of what a first brings. */
  seen: (zones: number, share: number): string => `${100 - Math.round(share * 100)}% fewer guests: also shown in ${zones === 1 ? 'another zone' : `${zones} other zones`}`,
} as const
