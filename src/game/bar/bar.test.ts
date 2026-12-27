import { describe, expect, it } from 'vitest'
import { OWNER_LINES } from '../../core/data/advisor.ts'
import { pagesOf } from './bar.ts'

describe('a line of news too long for the bar', () => {
  it('stands whole where it fits', () => {
    expect(pagesOf('Basil is at the fence.')).toEqual(['Basil is at the fence.'])
    expect(pagesOf('')).toEqual([])
  })

  it('is read a page at a time, cut between its sentences, and no word of it is lost', () => {
    const long = 'What, you thought we could clone dinosaurs with zero idea of what we’re doing? Oh, no no no. They say biology is like throwing darts blindfolded but we know at least something!'
    expect(pagesOf(long)).toEqual(['What, you thought we could clone dinosaurs with zero idea of what we’re doing? Oh, no no no.', 'They say biology is like throwing darts blindfolded but we know at least something!'])
    for (const text of Object.values(OWNER_LINES).filter((t): t is string => typeof t === 'string')) expect(pagesOf(text).join(' ')).toBe(text)
  })

  it('is cut between two words where one sentence is too long', () => {
    const words = Array.from({ length: 40 }, (_, i) => `word${i}`).join(' '), pages = pagesOf(words)
    expect(pages.every((p) => p.length <= 100)).toBe(true)
    expect(pages.join(' ')).toBe(words)
  })
})
