/** The handbook's text (core/view/handbookSays.ts says what its marks mean) as html, and what a search finds in it. */
import type { Article } from '../../core/view/handbookSays.ts'
import { esc } from '../builder/panels.ts'

/** The picture of an animal by its name in the text, or null for a word that is none. */
export type Pictures = (name: string) => string | null

const inline = (text: string): string => esc(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[(.+?)\]\(#([\w-]+)\)/g, '<a href="#" data-article="$2">$1</a>').replace(/★+/g, '<span class="st">$&</span>')
const cells = (row: string): readonly string[] => row.slice(1, -1).split('|').map((c) => c.trim())
/** A column whose every cell is a number, or says that there is none. */
const NUMBER = /^(?:[+−$]?[\d.,½]+[%KM]?|for good|never|)$/

function tableHtml(rows: readonly string[], picture: Pictures): string {
  const [head, ...body] = rows.map(cells), numbers = head!.map((_, i) => i > 0 && body.every((r) => NUMBER.test(r[i]!)))
  const cell = (tag: 'td' | 'th', text: string, i: number, pictures = ''): string => `<${tag}${numbers[i] ? ' class="n"' : ''}${tag === 'th' && i === 0 && text !== '' ? ' scope="col"' : ''}>${pictures}${inline(text)}</${tag}>`
  const pictures = body.map((r) => { const all = r[0]!.split(', ').map((name) => picture(name.toLowerCase())); return all.every((p) => p !== null) ? all.join('') : null }), drawn = pictures.some((p) => p !== null)
  return `<div class="t"><table${drawn ? ' class="drawn"' : ''}><thead><tr>${head!.map((c, i) => cell('th', c, i)).join('')}</tr></thead><tbody>${body.map((r, k) => `<tr>${r.map((c, i) => cell('td', c, i, i === 0 && pictures[k] ? `<i>${pictures[k]}</i>` : '')).join('')}</tr>`).join('')}</tbody></table></div>`
}

export function articleHtml({ title, text }: Pick<Article, 'title' | 'text'>, picture: Pictures = () => null): string {
  return `<h2>${esc(title)}</h2>` + text.split('\n\n').map((block) => {
    const lines = block.split('\n')
    return block.startsWith('| ') ? tableHtml(lines, picture) : block.startsWith('- ') ? `<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>` : `<p>${inline(block)}</p>`
  }).join('')
}

/** What he reads of an article, without its marks. */
export const plainText = (text: string): string => text.replace(/\]\(#[\w-]+\)/g, '').replace(/[[|*]|^- /gm, ' ').replace(/\s+/g, ' ').trim()
/** The words of a search. */
export const wordsOf = (asked: string): readonly string[] => asked.toLowerCase().match(/[\p{L}\d]+/gu) ?? []
/** Where a word that begins like one of these begins. */
export const begins = (words: readonly string[]): RegExp => new RegExp(`(?<![\\p{L}\\d])(?:${words.join('|')})[\\p{L}\\d]*`, 'giu')

/** The articles that have all of it, first those whose title does, then by how often it is said; every one of them where nothing is asked. */
export function found<A extends Pick<Article, 'title' | 'text'>>(all: readonly A[], asked: string): readonly A[] {
  const words = wordsOf(asked)
  if (!words.length) return all
  const often = (text: string, word: string): number => (text.match(begins([word])) ?? []).length
  return all.flatMap((a) => {
    const text = plainText(a.text), each = words.map((w) => ({ title: often(a.title, w), text: often(text, w) }))
    return each.some((e) => e.title + e.text === 0) ? [] : [{ a, title: each.filter((e) => e.title > 0).length, text: each.reduce((n, e) => n + e.text, 0) }]
  }).sort((x, y) => y.title - x.title || y.text - x.text).map((x) => x.a)
}
