import { describe, expect, it } from 'vitest'
import type { HudView } from '../running/hud.ts'
import { dateNow, moneyShort, readsOf } from './reads.ts'

const view = (over: Partial<HudView> = {}): HudView => ({
  ask: null, shut: null, since: 0, why: { ahead: null, pen: null, kind: null, text: '' }, counted: 0, cashM: 0, inM: 0, outM: 0, coming: null, threatOpen: false,
  day: 1, speed: 0, closing: null, came: null, letters: [], money: [], guests: [], short: () => [], rated: () => [], pens: () => [], rating: null, passing: false, alarm: null, ...over,
})

describe('what the bar reads', () => {
  it('has a month and a year, and no day', () => {
    expect(dateNow(1).long).toBe('March, year 1')
    expect(dateNow(10).long).toBe('December, year 1')
    expect(dateNow(11).long).toBe('January, year 2')
    expect(dateNow(23)).toEqual({ long: 'January, year 3', short: 'Jan, year 3', least: 'Jan, yr 3' })
  })

  it('goes on on the island where the zoo left off, the goal as well', () => {
    const { date, goal } = readsOf(view({ since: 14, day: 2, ask: { ask: 100, byDay: 4, counted: 0 } }))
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
    expect(readsOf(view({ counted: 450, ask: { ask: 1800, byDay: 7, counted: 450 } })).goal).toEqual({ of: '1,800', by: 'September', share: 0.25 })
    expect(readsOf(view({ counted: 4000, ask: { ask: 1800, byDay: 7, counted: 4000 } })).goal!.share).toBe(1)
  })

  it('says how many on last month, and in which month somebody he asked to come is there', () => {
    const why = { ahead: 26, pen: null, kind: null, text: '' }, comes = { day: 4, what: 'five animals', has: '3', there: false, title: '' }
    expect([readsOf(view({ why })).onLast, readsOf(view({ why: { ...why, ahead: 0 } })).onLast, readsOf(view()).onLast]).toEqual([26, null, null])
    expect(readsOf(view({ since: 14, comes })).comes).toEqual({ what: 'August: five animals', has: '3' })
    expect(readsOf(view({ comes: { ...comes, has: '5', there: true } })).comes!.has).toBe('5 ✓')
  })

  it('has the weight of the dead at the guests, with its words, for as long as it is there', () => {
    const why = { ahead: null, pen: 3, kind: 'hurt' as const, text: 'Hazel killed 2 guests: 24% stay at home' }
    expect(readsOf(view({ why })).weight).toBeNull()
    expect(readsOf(view({ why: { ...why, left: 0.4 } })).weight).toEqual({ left: 0.4, says: why.text })
  })

  it('is red only while somebody goes for its fence', () => {
    expect(readsOf(view()).danger).toBeNull()
    expect([[], ['Basil'], ['Basil', 'Otto', 'Nell']].map((coming) => readsOf(view({ coming })).danger)).toEqual([1, 2, 2])
    expect(readsOf(view({ coming: ['Basil'], alarm: { names: ['Basil'], says: 'Basil breaks out in 9 s.', at: null } })).danger).toBe(3)
  })
})

it('says on the shield who may escape, or how many of them, or that all fences hold', () => {
  const says = (over: Partial<HudView>): string | null => readsOf(view(over)).dangerIs
  expect(says({ coming: [] })).toBe('Threat: all fences hold')
  // Not before the first of all, which always comes: "All fences hold." stood beside that, and a player could not say whether his animals were safe (2026-12-30).
  expect(says({ coming: [], noneYet: true })).toBe('Threat: the first escape is still to come')
  expect(says({ coming: ['Rosie', 'Otto'] })).toBe('Threat: Rosie and Otto may escape')
  expect(says({ coming: ['Rosie'] })).toBe('Threat: Rosie may escape')
  expect(says({ coming: ['Rosie', 'Otto', 'Nell'] })).toBe('Threat: 3 animals may escape')
  expect(says({ coming: null })).toBeNull()
})
