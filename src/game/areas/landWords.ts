/** What the page says of land: one short line each (docs/design/13, "Words"). */
import type { LandNo } from '../../core/areas/landActs.ts'
import { USE, type SquareLand, type Use } from '../../core/data/squares.ts'

export const LAND_NO = (why: LandNo, least = 0): string => ({
  taken: 'Not all of it is for sale.',
  apart: 'The squares have to touch.',
  wide: 'A zone is three squares wide and two deep at most.',
  road: 'The road to the town runs between those.',
  few: `It needs ${least} squares.`,
  rock: 'One square has to be rock.',
  house: 'Its house finds no place here.',
  built: 'Something stands there.',
  left: `It needs ${least} squares.`,
  far: 'That is too far from this zone.',
})[why]

/** A square's ground, on the pointer. */
export const GROUND: Readonly<Record<SquareLand, string>> = { shore: 'Shore', meadow: 'Meadow', plain: 'Plain', high: 'Rock', forest: 'Wood' }
/** What each kind is for. */
export const USE_SAYS: Readonly<Record<Use, string>> = {
  zoo: 'Pens to walk past.', stables: 'Guests ride a loop.', safari: 'Open range, by jeep.', aviary: 'A net over the rocks.', hatchery: 'Nests and young.', resort: 'Beds.',
}
export const LAND = {
  title: 'Land', squaresTile: 'Squares', from: (m: string): string => `from ${m}`, drag: 'Drag over squares.', name: 'Name', buy: 'Buy', more: 'Add land', less: 'Sell land', shut: 'Close',
  needs: (use: Use): string => (USE[use].rock ? `${USE[use].least} squares, one of rock` : `${USE[use].least} squares`),
  squares: (n: number): string => (n === 1 ? '1 square' : `${n} squares`),
  back: (m: string): string => `Sell for ${m}`,
  /** On a zone he has pressed: the squares it can take are lit. */
  grows: 'Drag over the light squares to add them.',
  /** In a breeding zone, on the row of a kind that lays only in a larger one. */
  breeds: (n: number): string => `Needs ${n} squares to breed`,
  /** Once, as a kind of animal is shown in a second zone: the owner's thought (2026-12-27: "the game will tell you that visitors want variety"), the design's words. */
  variety: 'Visitors want variety.',
  /** A guest on the way through an arch. */
  onTo: (zone: string): string => `On to ${zone}.`,
  /** On a pen not yet put down: its kind is shown in so many of his other zones, and draws so much of a first. */
  seen: (zones: number, share: number): string => `Shown in ${zones === 1 ? 'another zone' : `${zones} other zones`}: draws ${Math.round(share * 100)}%`,
} as const
