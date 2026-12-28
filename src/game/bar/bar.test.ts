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
