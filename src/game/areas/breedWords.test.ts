/** What is said of an animal's look reads as a person says it: found reading the pictures of the breeding pages (2026-12-23). */
import { describe, expect, it } from 'vitest'
import { TRAITS, type Genes } from '../../core/data/genes.ts'
import { lookSays } from './breedWords.ts'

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
