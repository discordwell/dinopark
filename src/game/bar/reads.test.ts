import { describe, expect, it } from 'vitest'
import type { HudView } from '../running/hud.ts'
import { dateNow, moneyShort, readsOf } from './reads.ts'

const view = (over: Partial<HudView> = {}): HudView => ({
  ask: null, shut: null, calendar: [], since: 0, why: { ahead: null, pen: null, kind: null, text: '' }, counted: 0, cashM: 0, inM: 0, outM: 0, threat: null,
  day: 1, month: null, speed: 0, closing: null, offer: null, landing: null, came: null, stampedNow: null, ...over,
})

describe('what the bar reads', () => {
  it('has a month and a year, and no day', () => {
    expect(dateNow(1).long).toBe('March, year 1')
    expect(dateNow(10).long).toBe('December, year 1')
    expect(dateNow(11).long).toBe('January, year 2')
    expect(dateNow(23)).toEqual({ long: 'January, year 3', short: 'Jan, yr 3' })
  })

  it('goes on on the island where the zoo left off, the goal as well', () => {
    const { date, goal } = readsOf(view({ since: 14, day: 2, ask: { party: 'founders', ask: 100, byDay: 4 } }))
    expect([date.long, goal!.by]).toEqual(['June, year 2', 'August'])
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
    expect(readsOf(view({ counted: 450, ask: { party: 'founders', ask: 1800, byDay: 7 } })).goal).toEqual({ of: '1,800', by: 'September', share: 0.25 })
    expect(readsOf(view({ counted: 4000, ask: { party: 'founders', ask: 1800, byDay: 7 } })).goal!.share).toBe(1)
  })

  it('is red only while somebody goes for its fence', () => {
    expect(readsOf(view()).danger).toBeNull()
    expect([0.1, 0.5, 0.99].map((threat) => readsOf(view({ threat })).danger)).toEqual([1, 2, 2])
    expect(readsOf(view({ threat: 0.1, alarm: { names: ['Basil'], at: null } })).danger).toBe(3)
  })
})
