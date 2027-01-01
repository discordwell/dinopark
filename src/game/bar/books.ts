/**
 * The three books of the park, as the inside of one window (R442): the money, the guests, the goals, each a page of the other two. Months stand as bars, the last of them
 * the one that runs; a press on one has what it was made of. It draws what the zoo and the island hand over (running/hud.ts HudView) and decides nothing.
 */
import { LINES_IN, LINES_OUT, type BookLine, type Books } from '../../core/running/books.ts'
import { monthNamed } from '../../core/running/clock.ts'
import { esc, money } from '../builder/panels.ts'
import type { Letter } from './inbox.ts'
import type { Reason } from '../../core/view/penReason.ts'
import type { PenLine, Short } from '../../core/view/whyGuests.ts'
import type { RatingLoss } from '../../core/view/ratingView.ts'
import { picture } from '../running/overheads.ts'
import { CARD_WORDS } from '../../core/view/runWords.ts'
import { bringsHtml } from './brings.ts'
import { count } from './reads.ts'
import { starsHtml } from './stars.ts'

/** One month of the money. `n`: which it is, from 1 of the calendar that runs since the zoo's first. */
export interface MoneyMonth { readonly n: number; readonly inM: number; readonly outM: number; readonly by?: Books | undefined }
export interface GuestMonth { readonly n: number; readonly guests: number }
/** One of his pens as its row has it; `icon`: the animal's head, as html. */
export interface PenView extends PenLine { readonly icon: string; /** What it lacks, in the words of its card, and whether a press on their sign does something about it. */ readonly why?: Reason | null }

export const PAGES = [['money', 'Money'], ['guests', 'Guests'], ['goals', 'Goals']] as const
export type BookPage = (typeof PAGES)[number][0]
/** How many months are looked back on, the one that runs among them. */
export const BACK = 12

const LINE_NAME: Readonly<Record<BookLine, string>> = {
  rooms: 'Rooms', gate: 'Tickets', visits: 'Animal visits', rides: 'Rides', stalls: 'Stalls', sold: 'Animals sold',
  wages: 'Food, wages', lease: 'Lease', bank: 'Loan interest', upkeep: 'Upkeep', guards: 'Guards, fences', escapes: 'Escapes',
}
/** What is a tenth of a million or more, the largest first. */
const linesOf = (by: Books | undefined, all: readonly BookLine[]): readonly { readonly line: BookLine; readonly name: string; readonly m: number }[] =>
  all.flatMap((l) => ((by?.[l] ?? 0) >= 0.05 ? [{ line: l, name: LINE_NAME[l], m: by![l]! }] : [])).sort((a, b) => b.m - a.m)
/** Whether the lines make up the sum. A month that had begun before there were books has only what came since: no lines are better than a few tenths under $19 million. */
const allThere = (by: Books | undefined, sum: number, all: readonly BookLine[]): boolean => Math.abs(all.reduce((n, l) => n + (by?.[l] ?? 0), 0) - sum) <= Math.max(0.1, sum * 0.02)

const signed = (m: number): string => `${m < 0 ? '−' : '+'}${money(Math.abs(m))}`
const letterOf = (n: number): string => monthNamed(n).slice(0, 1)
const share = (n: number, most: number): string => `${(Math.max(0, Math.min(1, n / most)) * 100).toFixed(1)}%`

export const pagesHtml = (now: BookPage): string => `<nav class="b-leaves">${PAGES.map(([id, name]) => `<button class="b-key${id === now ? ' on' : ''}" data-b="leaf:${id}" aria-pressed="${id === now}">${name}</button>`).join('')}</nav>`

/** The month that is looked at: the one that was pressed while it is there, else the one that runs. */
export const monthAt = <T extends { readonly n: number }>(months: readonly T[], picked: number | null): T | undefined => months.find((m) => m.n === picked) ?? months.at(-1)

/** `foot`: rows of the game's own under it, the loan among them. */
/** `ended`: the last escape, in the month it was over: what stands under "Escapes" was paid for that, and a press opens its closing card (2026-12-30: 0.1, and nobody could tell for what). */
export function moneyHtml(cashM: number, all: readonly MoneyMonth[], picked: number | null, rows: string, foot: string, ended: { readonly n: number; readonly says: string } | null = null): string {
  const months = all.slice(-BACK), at = monthAt(months, picked), most = Math.max(1, ...months.flatMap((m) => [m.inM, m.outM])), runs = at === months.at(-1)
  const side = (name: string, sum: number, cls: 'got' | 'gone', lines: readonly BookLine[]): string =>
    `<div><h3 class="${cls}">${name}<b>${money(sum)}</b></h3>${(allThere(at?.by, sum, lines) ? linesOf(at?.by, lines) : []).map((l) => `<p${l.line === 'escapes' && ended?.n === at?.n ? ` class="goes" data-do="ended" data-tip="${esc(ended!.says)}"` : ''}><span>${l.name}</span>${l.m.toFixed(1)}</p>`).join('')}</div>`
  return `<div class="figure${cashM < 0 ? ' low' : ''}">${money(cashM)}</div>` + (!at ? '' :
    `<p class="b-month">${runs ? 'This month' : esc(monthNamed(at.n))} <b class="${at.inM < at.outM ? 'low' : 'up'}">${signed(at.inM - at.outM)}</b></p>` +
    `<div class="b-chart two">${months.map((m) => `<button class="b-key${m === at ? ' on' : ''}" data-b="month:${m.n}" aria-label="${esc(`${monthNamed(m.n)}: ${money(m.inM)} in, ${money(m.outM)} out`)}"><i class="got" style="height:${share(m.inM, most)}"></i><i class="gone" style="height:${share(m.outM, most)}"></i><span>${letterOf(m.n)}</span></button>`).join('')}</div>` +
    `<div class="b-sides">${side('In', at.inM, 'got', LINES_IN)}${side('Out', at.outM, 'gone', LINES_OUT)}</div>`) + rows + foot
}

/** Why not more of them come: a key for each reason, with how many more there would be without it, and what that costs, in red where it is more than he has; one that leads nowhere is a line. */
const shortHtml = (all: readonly Short[]): string => all.map((s) => { const row = `<span>${esc(s.says)}</span>${s.guests > 0 ? bringsHtml(s.guests) : ''}${s.priceM === undefined ? '' : `<b class="pr${s.dear ? ' low' : ''}">${s.from ? CARD_WORDS.from(money(s.priceM)) : money(s.priceM)}</b>`}`; return s.to || s.tray || s.moves ? `<button class="b-short b-key" data-b="short:${esc(s.key)}">${row}</button>` : `<div class="b-short">${row}</div>` }).join('')
/** What takes points from the rating, under it: a key where it can be helped. */
export const ratingHtml = (all: readonly RatingLoss[]): string => all.map((l) => { const row = `<span>${esc(l.says)}</span><b class="low">−${l.points}</b>`; return l.to || l.tray ? `<button class="b-short b-key" data-b="rated:${l.why}">${row}</button>` : `<div class="b-short">${row}</div>` }).join('')
/** His pens, fewest stars first: name, stars, guests, and the sign for what is missing. */
const pensHtml = (all: readonly PenView[]): string => (!all.length ? '' : `<div class="b-pens">${all.map((p) => `<button class="b-pen b-key" data-b="to:${esc(p.to)}"${p.why && p.stars < 3 ? ` data-tip="${esc(p.why.text)}"` : ''}><i>${p.icon}</i><span>${esc(p.name)}</span>${starsHtml(p.stars)}<b>${count(p.guests)}</b><i>${picture(p.lack)}</i></button>`).join('')}</div>`)

/** `ask`: how many are wanted, a line across the bars. The headline says the number: on the line it ran into it (a26 of the fifteen jobs, 2026-12-29). */
export function guestsHtml(all: readonly GuestMonth[], picked: number | null, ask: number | null, head: string, rows: string, short: readonly Short[], pens: readonly PenView[]): string {
  const months = all.slice(-BACK), at = monthAt(months, picked), most = Math.max(20, ask ?? 0, ...months.map((m) => m.guests)) * 1.04, runs = at === months.at(-1)
  return head + (!at ? '' :
    `<div class="b-chart">${months.map((m) => `<button class="b-key${m === at ? ' on' : ''}" data-b="month:${m.n}" aria-label="${esc(`${monthNamed(m.n)}: ${count(m.guests)} guests`)}"><i class="of" style="height:${share(m.guests, most)}"></i><span>${letterOf(m.n)}</span></button>`).join('')}${ask === null ? '' : `<em style="bottom:calc(18px + (100% - 18px) * ${(ask / most).toFixed(4)})"></em>`}</div>` +
    (runs ? '' : `<p class="b-month">${esc(monthNamed(at.n))} <b>${count(at.guests)}</b></p>`)) + shortHtml(short) + rows + pensHtml(pens)
}

/** Whose letters say what somebody would have him do. */
const WANTS = /^(ask|further|wish|party)\b/
export const goalsOf = (letters: readonly Letter[]): readonly Letter[] => letters.filter((l) => WANTS.test(l.key)).sort((a, b) => Number(b.key.startsWith('ask')) - Number(a.key.startsWith('ask')))
/** Of the closing year: how long yet. */
export const CLOSES_IN = (months: number): string => `Zoo closes in ${months === 1 ? '1 month' : `${months} months`}`
const whatOf = (l: Letter): string => `<span class="pic">${l.picture ?? ''}</span><span class="who">${esc(l.from)}</span>${l.pays ? `<span class="pays">${esc(l.pays)}</span>` : ''}<span class="says">${esc(l.says)}</span>`
/** What is agreed, the last of the goals and of the inbox alike, under its heading and with nothing to press; empty where nothing is. */
export function agreedHtml(letters: readonly Letter[]): string {
  const all = letters.filter((l) => l.agreed)
  return all.length ? `<h3 class="b-agreed">Agreed</h3>${all.map((l) => `<div class="b-goalrow">${whatOf(l)}</div>`).join('')}` : ''
}
/** `left`: months of the closing year yet, or null. */
export function goalsHtml(letters: readonly Letter[], share_: number | null, left: number | null): string {
  const goals = goalsOf(letters).filter((l) => !l.agreed)
  return `${left === null ? '' : `<p><b>${CLOSES_IN(left)}</b></p>`}${goals.map((l) =>
    `<button class="b-goalrow b-key" data-b="goal:${esc(l.key)}">${whatOf(l)}${l.key.startsWith('ask') && share_ !== null ? `<span class="run"><i style="width:${share(share_, 1)}"></i></span>` : ''}</button>`).join('')}${goals.length || left !== null ? '' : '<p>No goals</p>'}${agreedHtml(letters)}`
}
