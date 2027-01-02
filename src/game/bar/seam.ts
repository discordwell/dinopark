/**
 * The page with one bar at its foot (R442): what the zoo and the island hand it, and what it does for them. Each asks for the page of its overlay (bar.ts barPage) and
 * gives it HudView each frame, letters as they come, and lines.
 */
import type { SoundCue } from '../../contract/view.ts'
import type { Advisor } from '../builder/advisor.ts'
import type { Hud, HudHandlers } from '../running/hud.ts'
import { cannot } from '../builder/no.ts'
import type { ArticleId } from '../../core/view/handbookIds.ts'
import type { Stage } from '../../core/view/handbookSays.ts'
import type { BookPage } from './books.ts'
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
  /** More than he has: its price is red, and it can be pressed all the same. */
  readonly low?: true
  /** Much money: its first press asks, by these words. */
  readonly sure?: string
}
/** A page of a sign's tray. Without tiles it is the game's own list that lies there, laid as a row. */
export interface TrayPage {
  readonly id: string
  readonly name: string
  readonly tiles?: readonly BarTile[]
  /** Said beside its tiles. */
  readonly says?: string
  /** What the game calls its list there (`at`), where that is not `id`. */
  readonly list?: string
  /** What the "?" on its edge opens of the handbook. */
  readonly article?: ArticleId
  /** It is no list: a press opens this page of the game's own (`BarHandlers.book`). */
  readonly book?: string
}
/** The page of the sign Evenings: the one way to call one, and beside it, to be read without a pointer, what is said of one that is called: nothing else tells him of it till the light goes. */
export const eveningPage = (id: string, name: string, icon: string, e: { readonly can: boolean; readonly says: string | null } | null): readonly TrayPage[] =>
  !e || (!e.can && e.says === null) ? [] : [{ id: 'evenings', name: 'Evenings', tiles: [{ id, name, price: '', icon, ...(e.can ? {} : { no: cannot(e.says!) }) }], ...(e.says === null ? {} : { says: e.says }) }]
export interface BarHandlers {
  /** What a sign has under it here and now; nothing: it is grey. */
  pages(sign: Sign): readonly TrayPage[]
  /** When a sign that has nothing under it yet will have: said by the pointer on it. Null: it is only for a moment. */
  when?(sign: Sign): string | null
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
  /** Where something that was said by the way leads: to the animal it names; null for what names nobody. */
  names?(text: string): (() => void) | null
  /** Something is in his hand, or a card of the game's is open: Escape and a press on the ground are theirs. */
  busy(): boolean
  /** A window of the bar's opens: whatever card of the game's is open goes. */
  clears(): void
  /** He has pressed for one himself: nothing is kept from him any more. */
  asks?(): void
  /** Pages of the game's own that are opened from the inbox, with how many wait there. */
  books?(): readonly { readonly id: string; readonly name: string; readonly n: number }[]
  book?(id: string): void
  sound(sound: SoundCue['sound'], volume: number): void
  /** What the "?" of each book opens of the handbook; and what this game has to add to it, which is fetched as it is opened: null where there is nothing, and then nothing says so. */
  readonly articles: Readonly<Record<BookPage, ArticleId>>
  further?(): Promise<readonly Stage[]> | null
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
  /** What can be done about it at once, as a button beside it; `no`: why it cannot be pressed now, as attributes (builder/no.ts). */
  readonly act?: { readonly says: string; readonly no?: string; readonly does: () => void }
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
  /** A card of the game's is open: the bar's own window goes, and as it opens the tray, unless he `builds` with something in his hand. */
  card(open: boolean, builds: boolean): void
  /** The tray this page of the game's own lies in, open at it. */
  turns(page: string): void
  /** The inbox, with this letter open. */
  reads(letter: string): void
}
/** Half the height of the view, metres, up to which one is near (notes/design/13-the-park-builder.md). */
export const NEAR_HALF = 130
