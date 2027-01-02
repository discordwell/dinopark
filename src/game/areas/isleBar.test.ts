import { firstWith } from '../../core/testing/isleWith.ts'
import { describe, expect, it } from 'vitest'
import { landingZoo } from '../../core/areas/zoo.ts'
import { playIsle } from '../../core/areas/play.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { letterNow, type Lost } from '../../core/areas/state.ts'
import type { Letter } from '../bar/inbox.ts'
import { SIGNS } from '../bar/look.ts'
import { LETTER_FROM } from './areasWords.ts'
import { tabsOf } from './areasUi.ts'
import { isleLetters, islePages } from './isleBar.ts'
import { forSaleNow, landSays, leastLandM } from '../../core/areas/landActs.ts'
import { LAND, landM } from './landWords.ts'
import { actOn, startIsle } from '../../core/areas/run.ts'
import { ownDayDawn, ownDayNow } from '../../core/areas/ownDay.ts'
import { HOME_AFTER, ownDayView } from '../../core/view/ownDayView.ts'
import { readsOf } from '../bar/reads.ts'
import type { HudView } from '../running/hud.ts'
import { ownDayHtml } from './ownDayCard.ts'
import { askOf } from './isleView.ts'

const { isle } = playIsle(1, landingZoo(1), 'sensible', 9)

// Two of 2027-01-02 paid $51M and $69M for a parade to reach a goal: "196, goal 195" and "240, goal 225" stood on the bar with a full stripe, and their letters counted 174 and 198.
it('counts for the goal on the bar whom the letter counts, and nobody who has come for the evening alone', () => {
  const day = firstWith(5, (n) => {
    const { party: _, ...on } = playIsle(n, landingZoo(n), 'sensible', 6).isle, l = letterNow(on), r = startIsle({ ...on, cashM: 900, big: null }), v = l && ownDayView(r.isle, r.tick, null)
    if (!v || !actOn(r, { do: 'ownDay', asked: v.asked }).ok) return null
    // Its month has come, and so many more with it as the goal is short of.
    const day = r.isle.day + v.asked.ahead, here = ownDayDawn({ ...r.isle, day }).isle, full = { ...here, guests: l!.ask + 5 }
    return ownDayNow(full) && readIsle(full).guests < l!.ask - 1 ? { isle: full, card: ownDayHtml(v, 'who') } : null
  }, 6, 'a letter that waits and a parade this month')
  const { ask } = letterNow(day.isle)!, [letter] = isleLetters(day.isle, [], [], null, null, () => null), counted = Number(/: (\d+) of \d+$/.exec(letter!.says)![1])
  const { guests, goal } = readsOf({ counted: day.isle.guests, ask: askOf(day.isle), why: { ahead: null, text: '' }, since: 0, day: 1, cashM: 0, inM: 0, outM: 0, coming: null } as unknown as HudView)
  expect(counted).toBeLessThan(ask)
  expect([guests, goal!.of]).toEqual([String(ask + 5), `${counted} of ${ask}`])
  expect(goal!.share).toBeCloseTo(counted / ask, 6)
  expect(askOf(day.isle)!.says).toBe(HOME_AFTER)
  // And the card that sells it says so before it is paid.
  expect(day.card).toContain(HOME_AFTER)
})

describe('what lies under a sign on the island', () => {
  // 2026-12-29: whoever looked for the riding trail in a zone without stables found another tray than whoever stood in them.
  it('has every tab of the island’s list under one sign, each only once, and the same in every zone', () => {
    for (const area of readIsle(isle).areas) {
      const under = SIGNS.flatMap((s) => islePages(s, isle, area, null).filter((p) => !p.tiles && !p.book).map((p) => p.id))
      expect([...under].sort()).toEqual([...tabsOf(isle)].sort())
    }
  })

  // 2026-12-29: two who wanted to sell an animal looked under the dinosaur first, and the buyers lay behind the inbox alone.
  it('has the buyers beside his babies once somebody has written for an animal, and before that not', () => {
    const [area] = readIsle(isle).areas, pages = (lastOrder: number) => islePages('animals', { ...isle, bred: { ...isle.bred, lastOrder } }, area, null).map((p) => p.book ?? p.id)
    expect(pages(0)).not.toContain('orders')
    expect(pages(2).at(-1)).toBe('orders')
    expect(pages(2).slice(0, -1)).toEqual(pages(0))
  })

  // 2026-12-29: "Plots from $47.1M" stood over a hotel for $36.8M.
  it('says of the land what the cheapest thing costs that he can have there, and red what he cannot pay', () => {
    const tile = (cashM: number) => islePages('land', { ...isle, cashM }, undefined, null)[0]!.tiles![0]!
    const all = forSaleNow(isle).map((q) => landSays(isle, [q])).flatMap((s) => (s.no === null ? s.uses.filter((u) => u.lacks === null).map((u) => u.priceM) : []))
    const least = Math.min(...all)
    expect(all.length).toBeGreaterThan(0)
    expect(leastLandM(isle)).toBeLessThanOrEqual(least + 0.05)
    expect(tile(9999)).toMatchObject({ price: LAND.from(landM(leastLandM(isle)!)) })
    expect(tile(9999).low).toBeUndefined()
    expect(tile(1)).toMatchObject({ price: `${landM(leastLandM(isle)!)}, you have $1M`, low: true })
  })

  it('has the squares with what the cheapest cost, to be looked at whatever is in the purse, and the town, grey while it is too dear', () => {
    const poor = { ...isle, cashM: 0 }, rich = { ...isle, cashM: 9999 }, tiles = (i: typeof isle) => islePages('land', i, undefined, null)[0]!.tiles!
    expect(tiles(poor).map((t) => [t.id, t.no !== undefined])).toEqual([['squares', false], ['town', true]])
    expect(tiles(rich).map((t) => [t.id, t.no !== undefined])).toEqual([['squares', false], ['town', false]])
    expect(tiles(rich)[0]!.sure).toBeUndefined()
    expect(tiles({ ...rich, town: true }).map((t) => t.id)).toEqual(['squares'])
  })
})

const none = (): null => null
describe('what stands in the island’s inbox', () => {
  // On the page with a bar nobody saw the picture of one who got away: it was posted as a card, and a card is not a letter (found 2026-12-27).
  it('has the picture of one who got away once somebody has seen it, as a letter that is new again', () => {
    const lost: Lost = { key: 5, from: { area: 'landing', pen: 1 }, day: 3, due: 4, sent: null, tries: 0, seen: null, animal: { species: 'gallimimus', name: 'Robin' } }
    const letter = (l: Lost): Letter => isleLetters({ ...isle, lost: [l] }, [], [], null, null, () => 'data:image/png;base64,AA').find((x) => x.key.startsWith('lost:'))!
    const before = letter(lost), after = letter({ ...lost, seen: { at: 'lake', day: 4 } })
    expect(before.whole ?? '').not.toContain('<img')
    expect(after.whole).toContain('<img src="data:image/png;base64,AA"')
    expect(after.key).not.toBe(before.key)
    // Its answers still know whom they are about.
    expect(after.key.split(':').slice(0, 2)).toEqual(['lost', '5'])
  })

  it('has the letter that counts guests, and nobody’s offer while there is none', () => {
    const ask = letterNow(isle), letters = isleLetters(isle, [['stone', null], ['asks', null], ['host', null]], [], null, null, none)
    expect(letters.filter((l) => l.key.startsWith('ask:')).map((l) => l.from)).toEqual(ask ? [LETTER_FROM[ask.id]] : [])
    expect(letters.filter((l) => ['stone', 'asks', 'host'].includes(l.key))).toEqual([])
  })

  it('has an offer with its answers, the one that puts it off among them', () => {
    const [host] = isleLetters(isle, [['host', { kind: 'host', species: null, from: 'Hotel manager', says: 'Shall I?', yes: 'Yes', no: 'No', later: 'Later' }]], [], null, null, none).filter((l) => l.key === 'host')
    expect(host!.answers!.map((a) => a.what)).toEqual(['yes', 'later', 'no'])
  })
})

// A letter of the inbox is a key: there is more of it, or it leads somewhere. The Tourist Board's, for so many guests by a day, did neither when it was pressed again (tools/areas/asRead.ts on islands 2, 4 and 6, 2027-01-02).
it('has no letter that does nothing when it is pressed', () => {
  const counted = firstWith(20, (n) => { const i = playIsle(n, landingZoo(n), 'sensible', 9).isle; return letterNow(i) ? i : null }, 24, 'a goal that counts guests'), letters = isleLetters(counted, [], [], null, null, () => null)
  expect(letters.some((l) => l.key.startsWith('ask:'))).toBe(true)
  for (const l of letters) expect(l.goes === true || l.whole !== undefined || !!l.answers?.length || l.opens !== undefined || !!l.text?.length, l.says).toBe(true)
})
