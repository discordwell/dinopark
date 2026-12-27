/**
 * The town's picture of the zoo he left (R420), as it comes with the post: once, in his first year with nothing else to say, and then it hangs on his wall
 * with those he took himself (hisWall.ts). It asks nothing and pays nothing. What it shows was taken as he shut the gate (running/leftPicture.ts).
 */
import type { Keepsake } from '../app/gameSave.ts'
import { esc } from '../builder/panels.ts'

/** The first month it may come in, once he has settled in, and the one in which it waits for a quiet one no longer, as the island counts (0: the first). */
export const TOWN_POST = { from: 3, by: 12 } as const
/** Whether it comes now, with nobody speaking: `said`: something came or was said this month. */
export const postComes = (now: { readonly month: number; readonly said: boolean }): boolean => now.month >= TOWN_POST.from && (!now.said || now.month >= TOWN_POST.by)

export const TOWN_WORDS = { from: 'With the post, from home', hang: 'Hang it up', wall: 'Your pictures' } as const
export const townNote = ({ url, says }: Keepsake): string =>
  `<div class="lost-note town-note"><img src="${esc(url)}" alt=""><b class="from">${esc(TOWN_WORDS.from)}</b><q>${esc(says)}</q><div class="two"><button class="yes">${esc(TOWN_WORDS.hang)}</button></div><div class="left"><i></i></div></div>`
export const TOWN_CSS = '.town-note img{display:block;width:100%;aspect-ratio:1.6;object-fit:cover;border-radius:2px;margin:-2px 0 2px}'
