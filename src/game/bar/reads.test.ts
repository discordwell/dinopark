import { describe, expect, it } from 'vitest'
import type { HudView } from '../running/hud.ts'
import { dateNow, moneyShort, readsOf } from './reads.ts'

const view = (over: Partial<HudView> = {}): HudView => ({
  ask: null, shut: null, calendar: [], why: { ahead: null, pen: null, kind: null, text: '' }, counted: 0, cashM: 0, inM: 0, outM: 0, threat: null,
  day: 1, speed: 0, closing: null, came: null, letters: [], rating: null, passing: false, alarm: null, ...over,
})

describe('what the bar reads', () => {
  it('has a month and a year, and no day', () => {
    expect(dateNow(1).long).toBe('March, year 1')
    expect(dateNow(10).long).toBe('December, year 1')
    expect(dateNow(11).long).toBe('January, year 2')
    expect(dateNow(23)).toEqual({ long: 'January, year 3', short: 'Jan, yr 3' })
  })

  it('says money in three figures', () => {
    expect([44.92, 0.04, -1.2, 99.96, 253.4].map(moneyShort)).toEqual(['$44.9M', '$0.0M', '-$1.2M', '$100M', '$253M'])
  })

  it('points money and guests up, down or nowhere', () => {
    expect(readsOf(view({ inM: 3, outM: 1 })).moneyWay).toBe('up')
    expect(readsOf(view({ inM: 1, outM: 3 })).moneyWay).toBe('down')
    expect(readsOf(view()).guestsWay).toBeNull()
    expect(readsOf(view({ why: { ahead: -12, pen: null, kind: null, text: '' } })).guestsWay).toBe('down')
  })

  it('has the goal at the guests, and never more than the whole of it', () => {
    expect(readsOf(view()).goal).toBeNull()
    expect(readsOf(view({ counted: 450, ask: { ask: 1800, byDay: 7 } })).goal).toEqual({ of: '1,800', by: 'September', share: 0.25 })
    expect(readsOf(view({ counted: 4000, ask: { ask: 1800, byDay: 7 } })).goal!.share).toBe(1)
  })

  it('has the weight of the dead at the guests, with its words, for as long as it is there', () => {
    const why = { ahead: null, pen: 3, kind: 'hurt' as const, text: 'Hazel killed 2 guests: 24% stay at home' }
    expect(readsOf(view({ why })).weight).toBeNull()
    expect(readsOf(view({ why: { ...why, left: 0.4 } })).weight).toEqual({ left: 0.4, says: why.text })
  })

  it('is red only while somebody goes for its fence', () => {
    expect(readsOf(view()).danger).toBeNull()
    expect([0.1, 0.5, 0.99].map((threat) => readsOf(view({ threat })).danger)).toEqual([1, 2, 2])
    expect(readsOf(view({ threat: 0.1, alarm: { names: ['Basil'], at: null } })).danger).toBe(3)
  })
})
