/** day-7, 2026-12-27 (D361): "A click for the golden statue seemed to do nothing, and a second one bought another." From high up a statue is a few pixels, and the hand went on holding it. */
import { afterEach, expect, it, vi } from 'vitest'
import { act } from '../../core/frontback/actions.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { playRunning } from '../../core/running/play.ts'
import { STATUE_STANDS } from '../../core/view/gardenWords.ts'
import { createGardenHand } from './gardenHand.ts'

/** What hears a click, with the panel it was given to. */
const hears: { readonly on: Record<string, unknown>; readonly click: (e: unknown) => void }[] = []
/** A button of a card pressed. */
function presses(card: string, action: string): void {
  const button = { dataset: { action }, closest: () => button }
  for (const h of hears) if (String(h.on.className).split(' ').includes(card)) { h.on.contains = () => true; h.click({ target: button }) }
}

/** As much of a page as the hand needs. */
function fakePage(): HTMLElement {
  hears.length = 0
  const el = (): Record<string, unknown> => {
    const on: Record<string, unknown> = { style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, append() {}, prepend() {}, remove() {}, addEventListener(what: string, click: (e: unknown) => void) { if (what === 'click') hears.push({ on, click }) }, removeEventListener() {}, querySelectorAll: () => [], querySelector: () => null, matches: () => false, contains: () => false }
    return on
  }
  vi.stubGlobal('HTMLSelectElement', class {})
  vi.stubGlobal('document', { createElement: el, activeElement: null })
  vi.stubGlobal('innerWidth', 1280)
  vi.stubGlobal('innerHeight', 800)
  return el() as unknown as HTMLElement
}
afterEach(() => vi.unstubAllGlobals())

/** 2026-12-28, found by hand (tools/areas/hands.ts): the hand still waited to hear whose the next statue is, so whatever he then took up by its card to move could be set down nowhere. */
it('a statue set down, and Escape: it is moved by its card, and so is a lamp', () => {
  const { run } = playRunning(5, 'careful', { days: 8, gardens: 'none' })
  let park: FbPark = { ...run.park, cashM: 90 }
  const hand = createGardenHand(fakePage(), {
    park: () => park, run: () => run, act(a) { const out = act(park, a); if (out.ok) park = out.park; return out.ok }, play() {}, screenOf: (x, z) => ({ x, y: z }), pageOf: (x, z) => ({ x, y: z }),
    moments: () => [], ground: () => 'zoo', look() {}, aside() {}, covered: () => false,
  })
  let from = 0
  const free = (): { x: number; z: number } => { for (; from < 4000; from += 7) { const at = { x: (from % 110) * 6 + 30, z: Math.floor(from / 110) * 12 + 60 }, now = hand.frame(at); if (now && now.ghost.length && !now.lines.some((l) => l.bad)) { from += 7; return at } } throw new Error('no free place') }
  for (const kind of ['lamp', 'statue'] as const) { hand.hold(kind); hand.click(free()) }
  for (const escape of [true, false]) for (const kind of ['lamp', 'statue'] as const) {
    if (escape) hand.putDown()
    else { hand.hold('statue'); hand.click(free()) }
    const was = park.decor!.find((d) => d.kind === kind)!, many = park.decor!.length
    hand.open(was.id)
    presses('run-piece', 'move')
    expect(hand.holding()).toBe(kind)
    hand.click(free())
    expect(park.decor!.some((d) => d.id === was.id)).toBe(false)
    expect(park.decor!).toHaveLength(many)
    expect(hand.holding()).toBe(null)
  }
}, 60_000)

it('one press sets one statue: the hand waits to hear whose the next is, and holds other things as it did', () => {
  const { run } = playRunning(5, 'careful', { days: 8, gardens: 'none' })
  let park: FbPark = { ...run.park, cashM: 90 }
  const heard: string[] = [], hand = createGardenHand(fakePage(), {
    park: () => park, run: () => run, act(a) { const out = act(park, a); if (out.ok) park = out.park; return out.ok }, play: (s) => void heard.push(s), screenOf: (x, z) => ({ x, y: z }), pageOf: (x, z) => ({ x, y: z }),
    moments: () => [], ground: () => 'zoo', look() {}, aside() {}, covered: () => false,
  })
  const of =(kind: string): number => (park.decor ?? []).filter((d) => d.kind === kind).length, words = (): string => hand.shelf(null).under ?? ''
  /** The next free place from here on: where the hand says that a press sets it. */
  let from = 0
  const free = (): { x: number; z: number } => { for (; from < 4000; from += 7) { const at = { x: (from % 110) * 6 + 30, z: Math.floor(from / 110) * 12 + 60 }, now = hand.frame(at); if (now && now.ghost.length && !now.lines.some((l) => l.bad)) { from += 40; return at } } throw new Error('no free place') }
  hand.hold('statue')
  const first = free(), chosen = /class="on" data-action="whose" data-i="(\d+)"/.exec(words())![1]!
  expect(hand.click(first)).toBe(true)
  expect(of('statue')).toBe(1)
  // It is said, in the list and at the pointer; and nobody is in the hand.
  expect(words()).toContain(STATUE_STANDS)
  expect(words()).not.toMatch(/class="on" data-action="whose"/)
  expect(hand.frame({ x: first.x + 60, z: first.z })).toMatchObject({ ghost: [], lines: [{ text: STATUE_STANDS }] })
  for (const dx of [0, 6, 30, 90]) hand.click({ x: first.x + dx, z: first.z + dx })
  expect(of('statue')).toBe(1)
  expect(hand.holding()).toBe('statue')
  // Whose the next is, he says: the same animal's again, if he likes.
  hand.pressed('whose', { i: chosen } as unknown as DOMStringMap)
  expect(words()).not.toContain(STATUE_STANDS)
  hand.click(free())
  expect(of('statue')).toBe(2)
  // A lamp stays in the hand for the next, as it did.
  hand.hold('lamp')
  const lamps = of('lamp')
  hand.click(free())
  hand.click(free())
  expect(of('lamp')).toBe(lamps + 2)
  // What is built for somebody (13 "People") is on no tile before the first of it; one is set, and the hand is empty; from then on its tile is there, and the hand holds it as any other.
  const tiles = (): readonly string[] => hand.shelf(null).tiles.map((t) => t.id)
  expect(tiles()).not.toContain('telescope')
  hand.hold('telescope', true)
  expect(hand.forOne()).toBe(true)
  const at = free()
  // It comes with its front to the player, and nothing is said but what it costs, and what of the walk's own goes for it.
  expect(hand.frame(at)!.lines.filter((l) => !/way for it/.test(l.text)).map((l) => l.text)).toEqual(['$300K'])
  hand.click(at)
  expect(['south', 'east']).toContain(park.decor!.at(-1)!.turn)
  expect([of('telescope'), hand.holding(), hand.forOne()]).toEqual([1, null, false])
  hand.click({ x: at.x + 40, z: at.z + 40 })
  expect(of('telescope')).toBe(1)
  expect(tiles()).toContain('telescope')
  hand.hold('telescope')
  hand.click(free())
  expect([of('telescope'), hand.holding()]).toEqual([2, 'telescope'])
}, 60_000)
