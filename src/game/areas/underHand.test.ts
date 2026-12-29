/** What lies under his hand on the island is what he went for, and does not move from under it (day-6 and day-3b, 2026-12-27). */
import { expect, it } from 'vitest'
import { readIsle } from '../../core/areas/reading.ts'
import { NOTHING } from '../../core/areas/looksFor.ts'
import { pairOn, stepped } from '../../core/testing/nursery.ts'
import { FOLDED } from '../../core/view/runWords.ts'
import { nextStep } from '../../core/areas/goal.ts'
import { BAR_CSS } from '../bar/style.ts'
import { WINDOW_CSS } from '../bar/window.ts'
import { stripHtml } from './breedUi.ts'
import { youngTab, type YoungUse } from './broodUi.ts'
import { nurseHtml } from './nurseUi.ts'

const use = (pages: boolean): YoungUse => ({ near: () => '', spare: () => [], calls: () => true, looks: () => null, month: () => 'May', pages: () => pages, rests: () => ({ who: '3,7', now: null }) })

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
  expect(row(null)).toMatch(/<button class="lets" data-b="rest" data-v="3,7" data-on="false"[^>]*>Stop<\/button>/)
  expect(row('his')).toMatch(/data-b="rest" data-v="3,7" data-on="true"[^>]*>Breed<\/button>/)
  expect(row('full')).toMatch(/Not breeding: nursery full.*data-on="true"[^>]*>Breed<\/button>/)
  expect(row('full')).toContain('Breeding pairs: 0 of')
})

// 2026-12-29: "Show design on main screen" was pressed, and nothing was to be seen: a rule of the bar's hid it. And a press on "First breed Millie with Max" did nothing.
it('what he shows of his design on the main screen is hidden by no rule of the bar, and the names in its next step lead to whom they name', () => {
  const hides = [...(BAR_CSS + WINDOW_CSS).matchAll(/([^{}]+)\{[^{}]*display:none[^{}]*\}/g)].map((m) => m[1]!)
  expect(hides.length).toBeGreaterThan(3)
  expect(hides.filter((s) => s.includes('.wantstrip'))).toEqual([])
  const isle = pairOn('triceratops', { marking: ['stripes', null] }, { marking: ['stripes', null] }), want = { species: 'triceratops', name: 'Tiger', genes: { marking: ['stripes', 'stripes'] } } as const
  const html = stripHtml(want, nextStep(isle, want), () => null, false, 0), at = isle.areas[0]!.site.pens.map((p) => ({ kind: 'pen', area: 'landing', pen: p.id }))
  expect([...html.matchAll(/data-b="fly" data-at='([^']+)'[^>]*>(\w+)</g)].map((m) => [JSON.parse(m[1]!), m[2]])).toEqual([[at[0], 'Ada'], [at[1], 'Bea']])
})

// D311: "the cards of offers cover the map's right side".
it('whoever waits while something is in his hand is one row, by name', () => {
  expect(FOLDED.who(['The Book of Records'])).toBe('The Book of Records')
  expect(FOLDED.who(['A sculptor', 'The airline'])).toBe('A sculptor, and the airline')
  expect(FOLDED.who(['A sculptor', 'The airline', 'Class 3b'])).toBe('A sculptor, and 2 more')
})

// D322: "'Find them good homes' is chosen by itself as soon as I ask for less".
it('the nurse sends nobody away before he has said so', () => {
  const pressed = (looks: Parameters<typeof nurseHtml>[0]): string[] => [...nurseHtml(looks, null, false, []).matchAll(/data-of="homes" data-v="(\w+)" class="on"/g)].map((m) => m[1]!)
  expect(pressed(null)).toEqual(['stay'])
  expect(pressed({ ...NOTHING, coats: ['slate'] })).toEqual(['stay'])
  expect(pressed({ ...NOTHING, homes: true })).toEqual(['go'])
})
