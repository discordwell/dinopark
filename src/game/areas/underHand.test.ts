/** What lies under his hand on the island is what he went for, and does not move from under it (day-6 and day-3b, 2026-12-27). */
import { expect, it } from 'vitest'
import { readIsle } from '../../core/areas/reading.ts'
import { NOTHING } from '../../core/areas/looksFor.ts'
import { pairOn, stepped } from '../../core/testing/nursery.ts'
import { FOLDED } from '../../core/view/runWords.ts'
import { stripHtml } from './breedUi.ts'
import { youngTab, type YoungUse } from './broodUi.ts'
import { nurseHtml } from './nurseUi.ts'

const use = (pages: boolean): YoungUse => ({ near: () => '', spare: () => [], calls: () => true, looks: () => null, pages: () => pages, rests: () => ({ who: '3,7', now: null }) })

// D310: "clicking a pair in the list opens one animal, not the pair's page".
it('a pair in the list opens the page of the two, once there has been a clutch', () => {
  const read = readIsle(stepped(pairOn('triceratops', {}, {}), 1)).areas.find((a) => a.brood?.pairs.length)!, [a, b] = read.brood!.pairs[0]!.pens
  const row = (pages: boolean): string => /<button class="brood"[^>]*>/.exec(youngTab(read, use(pages), []))![0]
  expect(row(true)).toContain(`data-b="match" data-area="${read.area.id}" data-id="${a}" data-mate="${b}"`)
  expect(row(false)).toContain('data-a="inspect"')
})

// day-7, D377: "the eggs begin to come round like a bus".
it('a pair rests from its row with one press, and lays again with one; and a full yard is said on it as a rest', () => {
  const read = readIsle(stepped(pairOn('triceratops', {}, {}), 1)).areas.find((a) => a.brood?.pairs.length)!
  const row = (now: 'his' | 'full' | null): string => youngTab(read, { ...use(true), rests: () => ({ who: '3,7', now }) }, [])
  expect(row(null)).toMatch(/<button class="lets" data-b="rest" data-v="3,7" data-on="false"[^>]*>Rest<\/button>/)
  expect(row('his')).toMatch(/data-b="rest" data-v="3,7" data-on="true"[^>]*>Lay<\/button>/)
  expect(row('full')).toMatch(/They rest: the yard is full.*data-on="true"[^>]*>Lay<\/button>/)
  expect(row('full')).toContain('Pairs, 0 of')
})

// D321: "an order needs two clicks and the first try opened the animal's card instead". The strip hangs from the window's foot: what stands last in it stands still.
it('the doors of the strip are the last of it, whatever is said over them', () => {
  const tabs = [{ tab: 'orders', n: 1 }, { tab: 'lab', n: 0 }] as const, want = { species: 'velociraptor' as const, name: 'LION', genes: {} }
  const doors = (html: string): string => html.slice(html.indexOf('<div class="more">'))
  const short = stripHtml(null, null, () => null, tabs, false, 0), long = stripHtml(want, null, () => null, tabs, true, 0, '<div>A long sentence of the nurse’s</div>', null, 'About nine days', 'Two that see each other')
  expect(doors(short)).toBe(doors(long))
  expect(doors(long)).toMatch(/^<div class="more"><button data-b="page" data-v="orders">.*<\/button><\/div>$/)
})

// D311: "the cards of offers cover the map's right side".
it('whoever waits while something is in his hand is one row, by name', () => {
  expect(FOLDED.who(['The Book of Records'])).toBe('The Book of Records')
  expect(FOLDED.who(['A sculptor', 'The airline'])).toBe('A sculptor, and the airline')
  expect(FOLDED.who(['A sculptor', 'The airline', 'Class 3b'])).toBe('A sculptor, and 2 more')
})

// D322: "'Find them good homes' is chosen by itself as soon as I ask for less".
it('the nurse sends nobody away before he has said so', () => {
  const pressed = (looks: Parameters<typeof nurseHtml>[0]): string[] => [...nurseHtml(looks, null, false, [], { n: 0, called: 0 }).matchAll(/data-of="homes" data-v="(\w+)" class="on"/g)].map((m) => m[1]!)
  expect(pressed(null)).toEqual(['stay'])
  expect(pressed({ ...NOTHING, coats: ['slate'] })).toEqual(['stay'])
  expect(pressed({ ...NOTHING, homes: true })).toEqual(['go'])
})
