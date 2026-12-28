/**
 * The page with one bar at its foot (R442) in place of the strip, the purse, the post, the open list and the one who speaks. main.ts puts it here before a game opens; with
 * `?bar=0` in the address it does not, and the panels of before are there until the last of them has been replaced (FIT 2 of home/bar), and then deleted. The zoo and the
 * island ask for theirs by their overlay, and hand it the same things as those panels: HudView each frame, notes, lines.
 */
import type { SoundCue } from '../../contract/view.ts'
import type { Advisor } from '../builder/advisor.ts'
import type { Hud, HudHandlers } from '../running/hud.ts'
import type { Sign } from './look.ts'

/** One thing in a tray that the bar draws itself. */
export interface BarTile {
  readonly id: string
  readonly name: string
  readonly price: string
  /** Its picture, as html. */
  readonly icon: string
  /** Why it cannot be had, as attributes (builder/no.ts `cannot`, `unpaid`): it is grey, and the pointer says it. */
  readonly no?: string
  /** Much money: its first press asks, by these words. */
  readonly sure?: string
}
/** A page of a sign's tray. Without tiles it is the game's own list that lies there, laid as a row. */
export interface TrayPage {
  readonly id: string
  readonly name: string
  readonly tiles?: readonly BarTile[]
  /** What the game calls its list there (`at`), where that is not `id`. */
  readonly list?: string
}
export interface BarHandlers {
  /** What a sign has under it here and now; nothing: it is grey. */
  pages(sign: Sign): readonly TrayPage[]
  /** The page the game's own list is at: it turns by itself when he has clicked an ask. */
  at(): string
  /** The page on which lies what he was just told of: its sign is marked while its tray is shut. */
  wants?(): string | null
  opens(sign: Sign, page: string): void
  /** The tray was shut. */
  shuts?(): void
  tile(sign: Sign, page: string, id: string): void
  /** An answer to a letter, and a press on one that leads somewhere. */
  answers(letter: string, what: string): void
  leads(letter: string): void
  /** Something is in his hand, or a card of the game's is open: Escape and a press on the ground are theirs. */
  busy(): boolean
  /** A window of the bar's opens: whatever card of the game's is open goes. */
  clears(): void
  /** Pages of the game's own that are opened from the inbox, with how many wait there. */
  books?(): readonly { readonly id: string; readonly name: string; readonly n: number }[]
  book?(id: string): void
  sound(sound: SoundCue['sound'], volume: number): void
  /** The inbox as it was kept with this game, and where it is kept now; absent on a page that keeps nothing. */
  readonly inbox?: { readonly kept: string | null; keep(text: string): void }
}
/** One line of news. */
export interface News {
  readonly text: string
  /** Whose words: his face, as html; none for what is only so. */
  readonly face?: string
  readonly who?: string
  /** A press leads there. */
  readonly go?: () => void
}
export interface BarPage {
  hud(on: HudHandlers, bar: BarHandlers): Hud
  /** The assistant's place in the zoo (builder/advisor.ts): what he says is news. */
  advisor(): Advisor
  /** The island's one voice: the line that is up, or none. */
  says(n: News | null): void
  /** He is new to this: the one thing to do next stands in the news until it is done. Later it is said and goes. */
  learns(yes: boolean): void
  /** So far off that nothing is read over the ground: boards by the houses, thoughts and voices are for whoever is near. */
  far(yes: boolean): void
  /** A card of the game's is open: the bar's own window goes. */
  card(open: boolean): void
}
/** Half the height of the view, metres, up to which one is near (docs/design/13-the-park-builder.md). */
export const NEAR_HALF = 130
export const BAR: { of: ((overlay: HTMLElement) => BarPage) | null } = { of: null }
export const barOf = (overlay: HTMLElement): BarPage | null => BAR.of?.(overlay) ?? null
