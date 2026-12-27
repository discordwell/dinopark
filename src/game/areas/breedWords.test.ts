/** What is said of an animal's look reads as a person says it: found reading the pictures of the breeding pages (2026-12-23). */
import { describe, expect, it } from 'vitest'
import { TRAITS, type Genes } from '../../core/data/genes.ts'
import { DAYS_LEFT, longerBy, lookSays, type Reckoned } from './breedWords.ts'

const says = (g: Genes): string => lookSays('stegosaurus', g, TRAITS)

describe('what an animal looks like, in words', () => {
  it('is what it is, and has what it has', () => {
    expect(says({ size: ['small', 'small'], marking: ['spots', 'spots'] })).toBe('Small and spotted all over')
    expect(says({ marking: ['stripes', 'stripes'], crown: ['plates', 'plates'] })).toBe('Striped all over, with great plates')
    expect(says({ size: ['small', null], marking: ['spots', null] })).toBe('A little small, with a spotted tail tip')
    expect(says({ marking: ['back', null] })).toBe('Dark over the tail')
  })
  it('never names a colour that is not there', () => {
    expect(says({ size: ['small', 'small'], coat: [null, null] })).toBe('Small')
    expect(says({ coat: [null, 'moss'] })).toBe('A green back')
    expect(says({})).toBe('Like any other')
  })
})

// day-7, 2026-12-27 (D360): "about 22 days", then 24, then "two months or more", and no word why that was one.
it('says by what the animal he wants takes longer, and nothing where nothing has happened', () => {
  const was: Reckoned = { days: 22, names: ['Bramble', 'Moss'], eggs: '1:4' }, now = (more: Partial<Reckoned>): Reckoned => ({ ...was, days: 24, ...more })
  const said = (n: Reckoned, waits: string | null = null): string => { const w = longerBy(was, n, waits); return w ? DAYS_LEFT(n.days, w) : '' }
  expect(said(now({ names: ['Bramble'] }))).toBe('All of it: about 24 days, as we are going. It was 22 with Moss here.')
  expect(said(now({}), 'Pippin')).toBe('All of it: about 24 days, as we are going. It was 22, but Pippin is nearer than anybody, and has to grow first.')
  expect(said(now({ eggs: '2:4' }))).toBe('All of it: about 24 days, as we are going. It was 22: the last eggs were no nearer.')
  expect(said(now({}))).toBe('')
})
