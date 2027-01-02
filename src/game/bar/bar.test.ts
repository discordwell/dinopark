import { describe, expect, it } from 'vitest'
import { OWNER_LINES } from '../../core/data/advisor.ts'
import { goesOn, linesOf, newsPages, pagesOf, placeOf, putAt } from './bar.ts'
import { LOOK_A } from './lookA.ts'
import { LOOK_B } from './lookB.ts'
import { BAR_CSS } from './style.ts'
import { WINDOW_CSS } from './window.ts'

describe('a line of news too long for the bar', () => {
  it('stands whole where it fits', () => {
    expect(pagesOf('Basil is at the fence.')).toEqual(['Basil is at the fence.'])
    expect(pagesOf('')).toEqual([])
  })

  it('is read a page at a time, cut between its sentences, and no word of it is lost', () => {
    const long = 'What, you thought we could clone dinosaurs with zero idea of what we’re doing? Oh, no no no. They say biology is like throwing darts blindfolded but we know at least something!'
    expect(pagesOf(long)).toEqual(['What, you thought we could clone dinosaurs with zero idea of what we’re doing? Oh, no no no.', 'They say biology is like throwing darts blindfolded but we know at least something!'])
    for (const text of Object.values(OWNER_LINES)) expect(pagesOf(text).join(' ')).toBe(text)
  })

  it('is cut between two words where one sentence is too long', () => {
    const words = Array.from({ length: 40 }, (_, i) => `word${i}`).join(' '), pages = pagesOf(words)
    expect(pages.every((p) => p.length <= 100)).toBe(true)
    expect(pages.join(' ')).toBe(words)
    // And leaves no last word to a page of its own.
    expect(pagesOf('Of the rest 30% goes to the lease, until we own the town.', 52)).toEqual(['Of the rest 30% goes to the lease,', 'until we own the town.'])
    expect(Math.min(...pagesOf(words.slice(0, 215)).map((p) => p.length))).toBeGreaterThan(50)
  })
})

describe('the news in its field', () => {
  // As look B draws it: some 5.3 pixels a letter, 192 of them beside the face.
  const wide = (t: string): number => t.length * 5.3
  it('stands whole where two rows hold it', () => {
    const land = 'The land next door is for sale: click its sign.'
    expect(linesOf(land, 192, wide)).toBe(2)
    expect(newsPages(land, 192, wide)).toEqual([land])
  })
  it('says where a page cuts a sentence, and no page is longer than its two rows', () => {
    const long = 'Of the rest thirty in a hundred goes to the lease, until the day comes on which we own the whole town and its fields.', pages = newsPages(long, 192, wide)
    expect(pages.length).toBeGreaterThan(1)
    expect(pages[0]).toMatch(/ …$/)
    expect(pages[1]).toMatch(/^… /)
    for (const p of pages) expect(linesOf(p, 192, wide)).toBeLessThanOrEqual(2)
    expect(pages.join(' ').replaceAll(' … … ', ' ')).toBe(long)
  })
  it('turns between sentences without a mark', () => { expect(newsPages('Ida is hungry and has been for a while now. The yard is too far from her pen.', 192, wide)).toEqual(['Ida is hungry and has been for a while now.', 'The yard is too far from her pen.']) })
})

// Look A's `goal` is three stripes, a gradient: as the fill of the months' bars it is no colour at all, and they stood black in the Guests window (live from candidate 271 on; found 2026-12-28).
it.each([['A', LOOK_A], ['B', LOOK_B]] as const)('look %s: what colours a drawing or a letter is a plain colour', (_, { values, css }) => {
  const asked = [...`${BAR_CSS}${WINDOW_CSS}${css}`.matchAll(/(?<![-\w])(?:fill|stroke|color):var\(--b-([\w-]+)/g)].map((m) => m[1]!), of = values as unknown as Readonly<Record<string, string>>
  expect(asked).toContain('ink')
  expect([...new Set(asked)].filter((name) => !/^(#[0-9a-f]{3,8}|rgba?\([^)]*\))$/i.test(of[name] ?? ''))).toEqual([])
})

// Twice in one day a name of mine was somebody's already: `in`, a window's inside, for the money that comes in, and `b-told`, what guests say in the books, for the owner's lines over the bar. Both tore a window apart.
it('gives no part of the bar itself a name that stands for something inside a window', async () => {
  const { readFileSync } = await import('node:fs'), src = readFileSync(new URL('./bar.ts', import.meta.url), 'utf8') , books = readFileSync(new URL('./books.ts', import.meta.url), 'utf8')
  const parts = [...src.matchAll(/\bel\('([\w -]+)'/g)].flatMap((m) => m[1]!.split(' ')), inside = new Set([...books.matchAll(/class="([\w -]+)/g)].flatMap((m) => m[1]!.split(' ')))
  expect(parts.length).toBeGreaterThan(8)
  expect(parts.filter((name) => inside.has(name) && name !== 'b-key')).toEqual([])
})

// Opened over an alarm the inbox stood at its top again, and with every letter that came or went what he read in it went from under his eyes (2026-12-31).
it('keeps what he looks at in a list where it is, whatever comes or goes over it', () => {
  const seen = [{ b: 'letter:party', down: 10 }, { b: 'letter:eggs', down: 60 }]
  expect(goesOn(seen, [{ b: 'letter:new', down: 5 }, { b: 'letter:party', down: 55 }, { b: 'letter:eggs', down: 105 }])).toBe(45)
  // The one at the top is gone: by the next that he saw.
  expect(goesOn(seen, [{ b: 'letter:new', down: 5 }, { b: 'letter:eggs', down: 55 }])).toBe(-5)
  expect(goesOn(seen, [{ b: 'letter:new', down: 5 }])).toBe(0)
})

// 2027-01-02, once in 44 alarms: as letters had gone the whole list was seen, which put it at its top; and there it stayed as others came, whatever he had been reading.
describe('a list written anew', () => {
  const HIGH = 200, ROW = 50
  /** As much of a list as the bar asks of one: rows of fifty, two hundred of them seen, and no farther to scroll than there is. */
  function list(rows: readonly string[]): HTMLElement {
    let top = 0
    const page = {
      offsetHeight: HIGH, clientHeight: HIGH, getBoundingClientRect: () => ({ top: 0, height: HIGH }),
      get scrollTop() { return top }, set scrollTop(to: number) { top = Math.max(0, Math.min(to, rows.length * ROW - HIGH)) },
      querySelectorAll: () => rows.map((b, i) => ({ dataset: { b }, offsetHeight: ROW, getBoundingClientRect: () => ({ top: i * ROW - top }) })),
    }
    return page as unknown as HTMLElement
  }
  const anew = (was: HTMLElement, rows: readonly string[]): HTMLElement => { const at = placeOf(was), now = list(rows); putAt(now, at); return now }
  const stands = (page: HTMLElement, b: string): number | undefined => placeOf(page).seen.find((m) => m.b === b)?.down
  it('stands at what he read, also after it was so short for a while that all of it was seen', () => {
    const first = list(['a', 'b', 'c', 'd', 'e', 'f'])
    first.scrollTop = 100
    expect(stands(first, 'c')).toBe(0)
    const short = anew(first, ['c', 'd', 'e'])
    expect(short.scrollTop).toBe(0)
    const long = anew(anew(short, ['g', 'c', 'd', 'e', 'f']), ['i', 'h', 'g', 'c', 'd', 'e', 'f', 'k'])
    expect(long.scrollTop).toBeGreaterThan(0)
    expect(stands(long, 'c')).toBe(0)
  })
  it('stays at its top where he has left it there, and shows what comes', () => {
    const page = list(['a', 'b', 'c', 'd', 'e'])
    expect(stands(anew(page, ['new', 'a', 'b', 'c', 'd', 'e']), 'new')).toBe(0)
    page.scrollTop = 50
    const on = anew(page, ['a', 'b', 'c', 'd', 'e'])
    on.scrollTop = 0
    expect(stands(anew(on, ['new', 'a', 'b', 'c', 'd', 'e']), 'new')).toBe(0)
  })
})
