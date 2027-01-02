/**
 * What the zoo and the island hand to the page with one bar at its foot (src/game/bar, R442), each frame and as something comes, and what it asks of them. The panels
 * that stood here before, the strip with its days, the purse and the post at the side, went with it.
 */
import { councilSeal, cruiseSeal, paperSeal, parties, recordSeal, seal, televisionSeal, type Party as Seal } from '../../assets/looks/brochure/ui/letters.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { AskView, BillRow, ClosingView, Why } from '../../core/view/runView.ts'
import type { FurtherRow } from '../../core/view/furtherWords.ts'
import type { Later } from '../../core/view/threatRows.ts'
import type { Short } from '../../core/view/whyGuests.ts'
import type { RatingLoss } from '../../core/view/ratingView.ts'
import type { GuestMonth, MoneyMonth, PenView } from '../bar/books.ts'
import type { Letter, Plain } from '../bar/inbox.ts'
import type { News } from '../bar/seam.ts'

/** Whose seals there are. */
export const SEALS: ReadonlySet<string> = new Set([...parties, 'council', 'cruise', 'record', 'paper', 'television', 'airline'])
/** A party's seal, the island's among them. */
export const sealOf = (party: string): string => (party === 'council' ? councilSeal() : party === 'cruise' ? cruiseSeal() : party === 'record' ? recordSeal() : party === 'paper' ? paperSeal() : party === 'television' ? televisionSeal() : seal(party === 'airline' ? 'underwriters' : (party as Seal)))

export interface HudView {
  /** `counted`: how many of those who are here the one who asks counts, and no others. */
  readonly ask: (Pick<AskView, 'ask' | 'byDay' | 'counted'> & { /** Why that is not all of them. */ readonly says?: string }) | null
  /** Rows of the game's own in the money's window, as html. */
  readonly foot?: string
  /** What shuts the park, in the Act's red, or null. */
  readonly shut: string | null
  /** Months of the calendar gone by before the first of these: the date runs on from the zoo to the island. */
  readonly since: number
  readonly why: Why
  readonly counted: number
  readonly cashM: number
  readonly inM: number
  readonly outM: number
  /** Whom the Threat window names (core/view/threatRows.ts), the soonest first; null: there is no shield yet. */
  readonly coming: readonly string[] | null
  /** The last escape in a line, and the month it was over, from 1. */
  readonly ended?: { readonly n: number; readonly says: string } | null
  /** What the good end of the last escape brings, in a line; null while nothing. */
  readonly told?: string | null
  /** None has been out here yet, and the first always comes. */
  readonly noneYet?: boolean
  /** The first who will go later than that window names anybody, as they are kept now. */
  readonly later?: Later | null
  /** That window is open. */
  readonly threatOpen: boolean
  /** The sign to walk in his park (R444), and what is said while he looks for the place; null: there is none, and not a word of it. */
  /** The switch "Show tunnels", from the first tunnel on; null or absent: there is none yet. */
  readonly tunnels?: { readonly on: boolean } | null
  /** "Show names" (R469), on an island; `here`: he looks from over all of it, where they are. Nearer the key keeps its place and is not seen, so that nothing beside it moves. */
  readonly names?: { readonly on: boolean; readonly here: boolean } | null
  readonly walk?: { readonly sign: string; readonly where: string | null; /** When he goes, to choose from while he looks. */ readonly hours?: readonly { readonly id: string; readonly name: string; readonly on: boolean }[] } | null
  /** Which month it is, from 1. */
  readonly day: number
  /** -1 paused, else the speed's place. */
  readonly speed: number
  readonly closing: ClosingView | null
  /** What waits for him: said while nobody speaks, last of all there is. */
  readonly waits?: News | null
  /** Money that came with the post, for as long as it is said. */
  readonly came: { readonly m: string; readonly for: string } | null
  /** The months of the money and of the guests, the one that runs last; the one that runs last. */
  readonly money: readonly MoneyMonth[]
  readonly guests: readonly GuestMonth[]
  /** Why not more of them come, the largest reason first, and his pens by their stars: worked out while the window is open. */
  short(): readonly Short[]
  /** What takes points from the rating, likewise. */
  rated(): readonly RatingLoss[]
  pens(): readonly PenView[]
  /** What the clock will take besides its bills, said before it goes (R327). */
  readonly bills?: readonly BillRow[]
  /** A party he has asked to come: the day, what for, and how much of it is there. */
  readonly comes?: FurtherRow | null
  /** What stands in the inbox now, and the park's rating of 100. */
  readonly letters: readonly Letter[]
  readonly rating: number | null
  /** The month runs to its end at once (HudHandlers.pass). */
  readonly passing: boolean
  /** Who goes for its fence just now, or is `out`, with the place over it on the page, and what is said of it (core/view/outWords.ts). The first is amber, the second red, and a press on that brings the control screen. */
  readonly alarm: { readonly names: readonly string[]; readonly says: string; /** What he has just done is said before it, for as long as that takes to read; the sign over the pen stands. */ readonly waits?: true; readonly out?: true; readonly at: { readonly x: number; readonly y: number } | null } | null
}

export interface HudHandlers {
  pause(): void
  speed(i: number): void
  /** To what a row of the guests' window is about, by its `to` (view/whyGuests.ts); `key`: which row, whose button on the card is ringed. */
  why(to: string, key?: string): void
  /** An animal of this kind into the hand, where one more is what is missing. */
  takes(species: SpeciesId): void
  /** And a house, where that is what helps. */
  builds?(house: 'resort' | 'station' | 'planes'): void
  /** What spares the walk to a pen that is too far (`to` as in `why`): a gondola's station over the ground where it fits by it, or the pen itself for nearer ground. */
  gondola(to: string): void
  /** The shield clicked: which animal it means. */
  threat(): void
  walk?(): void
  /** "Show tunnels" on, or off again. */
  tunnels?(): void
  names?(): void
  /** One of `HudView.walk.hours`. */
  hours?(id: string): void
  /** The closing year's letter: what goes with him. */
  letter(): void
  lobby(): void
  move(): void
  /** The rest of a month passed at once; once more stops it. */
  pass(): void
  /** A button of the game's rows (HudView.foot), by its `data-do`. */
  other?(what: string): void
}

export interface Hud {
  readonly panels: readonly HTMLElement[]
  /** What stands down the window's right side. */
  readonly right: readonly HTMLElement[]
  frame(view: HudView, seconds: number): void
  /** Once all windows of this picture are written: each that is longer than it shows ends between two of its lines (bar/wholeLines.ts). */
  ends(seconds: number): void
  /** The name over whoever is about to go or is out, and where on the page it wants to stand; null while none is up. */
  overWhom(): { readonly el: HTMLElement; readonly at: { readonly x: number; readonly y: number } } | null
  /** A letter for the inbox; `shown` as it comes. */
  post(letter: Plain, shown?: () => void): void
  /** Its windows are out of sight: somebody else has the page for a moment (R392). */
  waits(on: boolean): void
  /** An alarm: its open window goes, and is there again after it. */
  putAway(): void
  putBack(): void
  /** The line that can be read just now, his or the bar's; '' while none is up. What it names may be ringed, and nothing else (2026-12-30: a red frame round one of the first three animals, and nobody had spoken of it). */
  reads(): string
  /** The money's window: a line that names it leads there. */
  toMoney(): void
  /** The guests' window, where the reasons stand why not more of them come. */
  toBook(page: 'guests'): void
  dispose(): void
}
