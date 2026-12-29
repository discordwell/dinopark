/**
 * What the handbook is written with (handbook.ts, handbookNight.ts): its articles, and how a number of the game's tables is said in one. An article's text has a line for a paragraph,
 * `- ` before a point, `| a | b |` for the row of a table (the first one is its head), `*word*` for the word somebody looks for, and `[words](#article)` for the way to another article.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { animalName } from './fbWords.ts'
import type { ArticleId } from './handbookIds.ts'

export interface Article<Id extends string = string> { readonly id: Id; readonly title: string; readonly text: string }
/** Articles under one heading. */
export interface Part { readonly title: string; readonly articles: readonly Article[] }
/**
 * What the handbook has more of from some day of his game on: articles under a head, a new one or one there is, and lines that come to the end of an article there is. Each stage has a file of
 * its own, which is fetched only once he has come to it (src/game/front/handbookSoFar.ts): what is not there yet is on no page, in no search and in no file that he has.
 */
export interface Stage { readonly parts: readonly Part[]; readonly more: Readonly<Partial<Record<ArticleId, string>>>; /** Pictures of animals that come with it, by the name in the text. */ readonly pictures?: Readonly<Record<string, string>> }
/** The handbook as far as he has come. */
export function bound(first: readonly Part[], stages: readonly Stage[]): readonly Part[] {
  const titles = [...new Set([first, ...stages.map((s) => s.parts)].flatMap((of) => of.map((p) => p.title)))]
  return titles.map((title) => ({
    title,
    articles: [first, ...stages.map((s) => s.parts)].flatMap((of) => of.filter((p) => p.title === title).flatMap((p) => p.articles))
      .map((a) => ({ ...a, text: [a.text, ...stages.flatMap((s) => (s.more as Readonly<Record<string, string>>)[a.id] ?? [])].join('\n\n') })),
  }))
}
/** Lines for the end of an article: its blocks, as `article` takes them. */
export const lines = (...text: readonly string[]): string => printed(text.join('\n\n'))
const printed = (text: string): string => text.replaceAll("'", '’')
/** `text`: its blocks, one under the other. */
export const article = <const Id extends string>(id: Id, title: string, ...text: readonly string[]): Article<Id> => ({ id, title: printed(title), text: printed(text.join('\n\n')) })
export const points = (...of: readonly string[]): string => of.map((p) => `- ${p}`).join('\n')
export const table = (head: readonly string[], ...rows: readonly (readonly (string | number)[])[]): string => [head, ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n')

/** To one place after the point. */
export const r1 = (n: number): number => Math.round(n * 10) / 10
export const count = (n: number): string => n.toLocaleString('en-US')
export const percent = (n: number): string => `${r1(n * 100)}%`
/** A change, with its sign; nothing where there is none. */
export const change = (n: number): string => (Math.abs(n) < 5e-4 ? '' : `${n < 0 ? '−' : '+'}${percent(Math.abs(n))}`)
export const signed = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n)}`
/** $M, and what is less than a million in thousands. */
export const millions = (m: number): string => `$${m}M`
export const thousands = (m: number): string => `$${r1(m * 1000)}K`

const PARTS: readonly (readonly [is: number, near: number, says: string])[] = [[1 / 4, 0.01, 'a quarter'], [1 / 3, 0.035, 'a third'], [1 / 2, 0.01, 'half'], [3 / 4, 0.01, 'three quarters']]
/** A share in a word, where there is one for it. */
export const share = (n: number): string => PARTS.find(([is, near]) => Math.abs(is - n) < near)?.[2] ?? percent(n)
const TIMES: Readonly<Record<number, string>> = { 2: 'twice', 3: 'three times' }
export const times = (n: number): string => TIMES[n] ?? `${n} times`
const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'] as const
export const inWords = (n: number): string => NUMBER[n] ?? String(n)
/** So many months or squares: whole ones, and a half where it matters. */
export const halves = (n: number): string => (n === Infinity ? 'for good' : n < 2 && Math.round(n * 2) % 2 === 1 ? `${Math.floor(n) || ''}½` : String(Math.round(n)))
export const andHalf = (n: number): string => (n % 1 === 0.5 ? `${Math.floor(n)}½` : String(r1(n)))

/** So many months. */
export const months = (n: number): string => `${n} ${n === 1 ? 'month' : 'months'}`

/** From the quietest to the largest predator, as its tables have them. */
export const ANIMALS = ['gallimimus', 'stegosaurus', 'triceratops', 'diplodocus', 'dilophosaurus', 'velociraptor', 'tyrannosaurus'] as const satisfies readonly SpeciesId[]
/** Kinds of animals as the head of a row has them. */
export const kinds = (...of: readonly (SpeciesId | 'pteranodon')[]): string => { const all = of.map((s) => (s === 'pteranodon' ? s : animalName(s).toLowerCase())).join(', '); return all.replace(/^./, (c) => c.toUpperCase()) }
