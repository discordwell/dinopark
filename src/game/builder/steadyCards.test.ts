/** day-7, 2026-12-27 (D336): "News card buttons jump lower when the card is taller, so a second click on Go on misses." */
import { expect, it } from 'vitest'
import { inARead, standsAt, tallest } from './steadyCards.ts'

const note = (name: string, chain = true): { name: string; chain?: boolean } => ({ name, ...(chain ? { chain } : {}) })
it('takes together what is read in one go, and nothing after something else', () => {
  const names = (first: { name: string; chain?: boolean }, queue: { name: string; chain?: boolean }[]): string[] => inARead(first, queue).map((n) => n.name)
  expect(names(note('good'), [note('bad'), note('clock')])).toEqual(['good', 'bad', 'clock'])
  expect(names(note('good'), [note('bad'), note('offer', false), note('later')])).toEqual(['good', 'bad'])
  expect(names(note('offer', false), [note('good')])).toEqual(['offer'])
})
it('makes every card of it as tall as the tallest', () => {
  // A page whose cards are as tall as their words are long.
  const card = { offsetHeight: 0, style: { minHeight: '', boxSizing: '' } }, host = { set innerHTML(html: string) { card.offsetHeight = html.length * 10 }, querySelector: () => card } as unknown as HTMLElement
  const pages = ['one line', 'two lines and a picture', 'three'], most = tallest(host, pages, '.card')
  expect(most).toBe(pages[1]!.length * 10)
  for (const html of pages) { host.innerHTML = html; standsAt(host, '.card', most); expect(card.style.minHeight).toBe(`${most}px`) }
})
