import { describe, expect, it } from 'vitest'
import { BACK, goalsHtml, goalsOf, guestsHtml, moneyHtml, monthAt, type MoneyMonth } from './books.ts'
import type { Letter } from './inbox.ts'

const month = (n: number, inM: number, outM: number, by: MoneyMonth['by'] = undefined): MoneyMonth => ({ n, inM, outM, by })
const all = Array.from({ length: 15 }, (_, i) => month(i + 1, 10 + i, 5, { gate: 7 + i, visits: 3, wages: 4, guards: 1, bank: 0.01 }))
const words = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

describe('the money', () => {
  it('has the last twelve months as bars, each a key that says what it was', () => {
    const html = moneyHtml(44.1, all, null, '', '')
    expect(html.match(/data-b="month:/g)).toHaveLength(BACK)
    // Month 15 since March is May of the next year.
    expect(html).toContain('aria-label="May: $24.0M in, $5.0M out"')
    expect(html).not.toContain('data-b="month:3"')
  })

  it('says of the month that runs, and of one that is pressed, what it was made of, the largest first and nothing under a tenth', () => {
    expect(words(moneyHtml(44.1, all, null, '', ''))).toContain('This month +$19.0M')
    const picked = words(moneyHtml(44.1, all, 5, '', ''))
    expect(picked).toContain('July +$9.0M')
    expect(picked).toContain('In $14.0M Tickets 11.0 Animal visits 3.0 Out $5.0M Food, wages 4.0 Guards, fences 1.0')
    expect(picked).not.toContain('Loan interest')
  })

  it('has bars and no lines for a month from before there were books, and opens with no month at all', () => {
    expect(words(moneyHtml(3, [month(1, 5, 9)], null, '', ''))).toContain('This month −$4.0M')
    expect(words(moneyHtml(-3, [], null, '', ''))).toBe('-$3.0M')
  })

  it('has no lines either for the month in which the books began, of which they have only a part', () => {
    expect(words(moneyHtml(45.3, [month(12, 19, 5.3, { gate: 0.4, rides: 0.1 })], null, '', ''))).toBe('$45.3M This month +$13.7M F In $19.0M Out $5.3M')
  })

  it('goes back to the month that runs when the one that was pressed is no longer there', () => {
    expect(monthAt(all.slice(-BACK), 2)!.n).toBe(15)
  })
})

describe('the guests', () => {
  it('have what is asked for as a line across their months, why not more of them come, and his pens, each a key to what it is about', () => {
    const short = [{ key: 'hungry', says: 'Bruno is hungry', guests: 51, to: ['7'] }, { key: 'leaving', says: 'The zoo is closing soon', guests: 40 }]
    const html = guestsHtml([{ n: 1, guests: 300 }, { n: 2, guests: 500 }], null, 1000, '', '', short, [{ to: '7', pen: 7, name: 'Bruno', species: 'gallimimus', stars: 1, guests: 48, lack: 'bowl', icon: '', why: { text: 'Not fed: build a keeper yard.', press: { action: 'feeds', data: { cure: 'yard' } } } }])
    expect(html).toContain('<em style=')
    expect(words(html)).toMatch(/Bruno is hungry \+51 The zoo is closing soon \+40 Bruno 48$/)
    // What nothing can be done about is no key; a pen that lacks something says it in the words of its card, and its sign does what they say.
    expect(html.match(/data-b="(short|to|mends):[^"]*"/g)).toEqual(['data-b="short:hungry"', 'data-b="to:7"', 'data-b="mends:7"'])
    expect(html).toContain('data-tip="Not fed: build a keeper yard."')
    expect(guestsHtml([{ n: 1, guests: 300 }], null, null, '', '', [], [])).not.toContain('<em')
  })
})

describe('the goals', () => {
  const letter = (key: string, says: string): Letter => ({ key, from: 'Somebody', says })
  it('are what somebody would have him do, whoever counts his guests first, and no other letter', () => {
    const letters = [letter('offer:3', 'a'), letter('wish:safari:pack', 'b'), letter('ask:2', 'c'), letter('news:clock', 'd'), letter('party', 'e')]
    expect(goalsOf(letters).map((l) => l.key)).toEqual(['ask:2', 'wish:safari:pack', 'party'])
    expect(goalsHtml(letters, 0.25, null)).toContain('width:25.0%')
    expect(words(goalsHtml([], null, null))).toBe('No goals')
    // What is agreed stands below what is open, under its heading, and nothing in it can be pressed.
    const agreed: Letter = { key: 'party', from: 'The film crew', says: 'Private visit to Greta in May', agreed: true }, both = goalsHtml([agreed, letter('wish:safari:pack', 'b')], null, null)
    expect(words(both)).toBe('Somebody b Agreed The film crew Private visit to Greta in May')
    expect(both.slice(both.indexOf('Agreed'))).not.toMatch(/<button|data-b/)
    expect(words(goalsHtml([agreed], null, null))).toMatch(/^No goals Agreed/)
    expect(goalsHtml([letter('party', 'e')], null, null)).not.toContain('Agreed')
    expect([9, 1].map((n) => words(goalsHtml([], null, n)))).toEqual(['Zoo closes in 9 months', 'Zoo closes in 1 month'])
  })
})
