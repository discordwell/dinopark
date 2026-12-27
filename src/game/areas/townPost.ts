/**
 * The town's picture of the zoo he left (R420), as it comes with the post: once, on a morning of his first or second week with nothing else to say, and then it hangs on his wall
 * with those he took himself (hisWall.ts). It asks nothing and pays nothing. What it shows was taken as he shut the gate (running/leftPicture.ts).
 */
import type { Keepsake } from '../app/gameSave.ts'
import { esc } from '../builder/panels.ts'

/** The first morning it may come, once he has settled in, and the last it waits for a quiet one, as the island counts its days (0: the first); and till what hour it is morning. */
export const TOWN_POST = { from: 3, by: 12, till: 12 } as const
/** Whether it comes now, with nobody speaking: `said`: something came or was said since dawn. */
export const postComes = (now: { readonly day: number; readonly hour: number; readonly said: boolean }): boolean =>
  now.day >= TOWN_POST.from && now.hour < TOWN_POST.till && (!now.said || now.day >= TOWN_POST.by)

export const TOWN_WORDS = { from: 'With the post, from home', hang: 'Hang it up', wall: 'Your pictures' } as const
/** `from`: who sends it, where it is not the town. */
export const townNote = ({ url, says }: Keepsake, from: string = TOWN_WORDS.from): string =>
  `<div class="lost-note town-note"><img src="${esc(url)}" alt=""><b class="from">${esc(from)}</b><q>${esc(says)}</q><div class="two"><button class="yes">${esc(TOWN_WORDS.hang)}</button></div><div class="left"><i></i></div></div>`
export const TOWN_CSS = '.town-note img{display:block;width:100%;aspect-ratio:1.6;object-fit:cover;border-radius:2px;margin:-2px 0 2px}'
