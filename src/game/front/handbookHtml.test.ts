import { describe, expect, it } from 'vitest'
import { HANDBOOK } from '../../core/view/handbook.ts'
import { CLOSING_STAGE } from '../../core/view/handbookClosing.ts'
import { FOUND_STAGE } from '../../core/view/handbookFound.ts'
import { ISLAND_STAGE } from '../../core/view/handbookIsland.ts'
import { article, bound, points, table, type Article } from '../../core/view/handbookSays.ts'
import { articleHtml, begins, found, plainText } from './handbookHtml.ts'

const ALL: readonly Article[] = bound(HANDBOOK, [CLOSING_STAGE, FOUND_STAGE, ISLAND_STAGE]).flatMap((p) => p.articles)
const titles = (asked: string): readonly string[] => found(ALL, asked).map((a) => a.title)

describe('an article of the handbook', () => {
  const one = article('x', 'Tom & Sue', 'A *bold* word and [a way](#there).', table(['Animal', 'Shots'], ['Velociraptor, dilophosaurus', 2], ['Velociraptor', 'never']), table(['Animal', 'Shots'], ['Velociraptor', 1], ['★★', 'some']), points('one', 'two < three'))
  it('is drawn from its marks, and nothing in it is mark-up of its own', () => {
    const html = articleHtml(one, (name) => (name === 'velociraptor' || name === 'dilophosaurus' ? `<svg id="${name}"></svg>` : null))
    expect(html).toContain('<h2>Tom &amp; Sue</h2><p>A <b>bold</b> word and <a href="#" data-article="there">a way</a>.</p>')
    expect(html).toContain('<i><svg id="velociraptor"></svg><svg id="dilophosaurus"></svg></i>Velociraptor, dilophosaurus')
    expect(html).toContain('<td class="n">2</td>')
    // One picture among rows that have none would stand there like a mark.
    expect(html).toContain('<tr><td>Velociraptor</td><td>1</td></tr>')
    expect(html).toContain('<ul><li>one</li><li>two &lt; three</li></ul>')
  })
  it('leaves no mark standing in any of them', () => {
    for (const a of ALL) expect(articleHtml(a).replace(/<[^>]*>/g, ' '), a.title).not.toMatch(/\*|\]\(|\|/)
  })
})

describe('the search in the handbook', () => {
  it('has them all while nothing is asked, in their order', () => { expect(titles('  ')).toEqual(ALL.map((a) => a.title)) })
  it('puts first what is called so', () => {
    expect(titles('gondola')[0]).toBe('Gondolas')
    expect(titles('escape').slice(0, 2).sort()).toEqual(['After an escape', 'When animals escape'])
    expect(titles('money island')[0]).toBe('Money on the island')
  })
  it('finds a word by its beginning, whatever its case, and only where all of them are', () => {
    expect(titles('MANEAT')).toEqual(['After an escape'])
    expect(titles('incubator')).toEqual(['Breeding'])
    expect(titles('incubator coaster')).toEqual([])
    // "stars" is not in "Starve", nor "pen" in "open".
    expect('open pens, a Pen'.match(begins(['pen']))).toEqual(['pens', 'Pen'])
  })
  it('finds nothing of what is not there yet', () => {
    const first = HANDBOOK.flatMap<Article>((p) => p.articles)
    for (const asked of ['island', 'council', 'farewell', 'breeding', 'pteranodon', 'resort']) expect([found(first, asked).length, titles(asked).length > 0], asked).toEqual([0, true])
  })
  it('takes what is written as letters, not as a pattern', () => {
    expect(titles('(.*')).toHaveLength(ALL.length)
    expect(titles('a+b)')).toBeInstanceOf(Array)
  })
  it('does not find what is only a mark', () => { expect(plainText('| a | [b c](#traits) |\n- *d*')).toBe('a b c d') })
})
