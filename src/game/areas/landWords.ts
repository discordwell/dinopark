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
/** What each kind is for; one for hotels says what stands on it. */
export const USE_SAYS: Readonly<Record<Exclude<Use, 'resort'>, string>> = {
  zoo: 'Animals in pens.', stables: 'Guests ride dinosaurs.', safari: 'Herds, seen from jeeps.', aviary: 'Pteranodons under a net.', hatchery: 'Breed animals.',
}
/** What stands on it as he buys it (data/heartPlans.ts), besides the keepers' yard that every kind has. */
const HOUSE: Readonly<Record<Use, string | null>> = { zoo: null, stables: 'a stable', safari: 'jeeps', aviary: 'pteranodons', hatchery: 'an egg hall', resort: 'a hotel' }
/** The same before he buys, on the row he has picked, and after, over its ground: a player had bought a hotel with his land, was not told, and looked for the money to buy another (2026-12-29). */
export const COMES_WITH = (use: Use): string => `With ${HOUSE[use] === null ? '' : `${HOUSE[use]} and `}a keeper yard`
/** A price on the page of the land. */
export const landM = (m: number): string => `$${Number(m.toFixed(1))}M`
export const LAND = {
  title: 'Land', squaresTile: 'Plots', from: (m: string): string => `from ${m}`, /** Beside a price that is more than he has. */ has: (m: string): string => `you have ${m}`, drag: 'Drag over plots.', /** Of the plot he points at: what he can have on it alone, and for what. */ alone: (ground: string, m: string): string => `${ground}, ${m} with a hotel`, name: 'Name', buy: 'Buy', more: 'Add land', less: 'Sell land', shut: 'Close',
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
