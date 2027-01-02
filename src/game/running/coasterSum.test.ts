/**
 * "Finished: $X" is the price of the track that lies there now, and what *Finish the track* asks. The sum of a ring he had only gone by stood on beside the button: a newcomer read up to $101M for a coaster that cost $49.2M (2027-01-02), and where
 * the cheaper way home gives up a piece or two the button went another way than the sum was of (tools/areas/asRead.ts: $44.9M and $47.1M).
 */
import { afterEach, expect, it, vi } from 'vitest'
import { act } from '../../core/frontback/actions.ts'
import { xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { createRng } from '../../core/rng.ts'
import { goodCoaster } from '../../core/running/coasterBuilders.ts'
import { playRunning } from '../../core/running/play.ts'
import { firstWith } from '../../core/testing/isleWith.ts'
import { NO_COASTER, groundOf, headsFor, homeNow } from '../../core/view/coasterView.ts'
import { COASTER_HAND } from '../../core/view/coasterWords.ts'
import { createCoasterHand, type CoasterHand } from './coasterHand.ts'
import type { OneRideHost } from './rideHand.ts'

/** Nothing is drawn here. */
vi.mock('../builder/coasterScene.ts', async (real) => ({ ...(await real<typeof import('../builder/coasterScene.ts')>()), createCoasterScene: () => new Proxy({}, { get: () => () => null }) }))
/** As much of a page as the hand needs. */
function fakePage(): HTMLElement {
  const el = (): Record<string, unknown> => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, append() {}, prepend() {}, remove() {}, addEventListener() {}, removeEventListener() {}, setAttribute() {}, querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }), appendChild: (x: unknown) => x, insertAdjacentElement: (_: string, x: unknown) => x, contains: () => false, matches: () => false })
  vi.stubGlobal('document', { createElement: el, createElementNS: el, activeElement: null })
  vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} })
  vi.stubGlobal('innerWidth', 1280)
  vi.stubGlobal('innerHeight', 800)
  return el() as unknown as HTMLElement
}
afterEach(() => vi.unstubAllGlobals())

interface Asked { readonly hand: CoasterHand; /** The pointer on a square of the ground, or on the tray. */ on(cell: number | null): void; /** Pictures till its sum is known, and no more than a second or two of them. */ waits(): void; tile(): string; asks(): string }
function handOn(park: FbPark): Asked {
  let cell: number | null = null
  const host = { overlay: fakePage(), signs: { add() {}, fixed() {} }, park: () => park, cashM: () => 900, act: () => true, no() {}, play() {}, screenOf: (x: number, z: number) => ({ x, y: z }), point: () => (cell === null ? null : { x: (xOf(cell) + 0.5) * 24, z: (yOf(cell) + 0.5) * 24 }), pointer: () => ({ x: 600, y: 400, plan: cell !== null }), look() {}, aside() {}, clears() {}, opened() {}, trays() {}, full: () => true, covered: () => false, pageOf: (x: number, z: number) => ({ x, y: z }), coasters: () => true, playTune() {} } as unknown as OneRideHost, hand = createCoasterHand(host)
  return {
    hand, on(c) { cell = c }, waits() { for (let i = 0; i < 120; i++) { hand.hand(); if (i > 2 && /^Finished/.test(hand.shelf().tiles.find((t) => t.id === 'coaster:lay')!.price)) return } },
    tile: () => hand.shelf().tiles.find((t) => t.id === 'coaster:lay')!.price, asks: () => hand.hand()?.asks?.find((a) => a.action === 'co-yes')?.says ?? '',
  }
}
const sum = (text: string): string => /\$[\d.,]+\s*M/.exec(text)?.[0] ?? 'none'

it('goes with the pointer: on the tray it is that of what lies, which the button then asks', () => {
  const found = firstWith(2, (seed) => {
    const { run } = playRunning(seed, 'careful', { days: 3 }), park: FbPark = { ...run.park, cashM: 900, round: 3 }, lay = [1, 8, 15].map((k) => goodCoaster(park, createRng(seed + k), 45, 30)).find((a) => a?.type === 'coaster' && a.do === 'lay' && act(park, a).ok)
    if (lay?.type !== 'coaster' || lay.do !== 'lay') return null
    for (const part of [0.6, 0.5, 0.4]) {
      const chalk = { station: lay.station, before: lay.track.slice(0, Math.max(2, Math.floor(lay.track.length * part))), after: [] }, half = { ...park, chalk } as FbPark, h = handOn(half)
      h.hand.shelfDid('shelf', { id: 'coaster:lay' } as unknown as DOMStringMap)
      const hold = { ...NO_COASTER, ...chalk, wish: chalk.before.at(-1)!.up }, home = homeNow(half, hold, groundOf(half, hold)!)
      if (!home) continue
      // A ring from which home costs another sum than from where the track ends.
      const lies = COASTER_HAND.finished(home.m)
      for (const ring of headsFor(half, hold)) { h.on(ring.cell); h.waits(); if (/^Finished/.test(h.tile()) && h.tile() !== lies) return { h, lies, ring: ring.cell, there: h.tile() } }
    }
    return null
  }, 12, 'a track half laid with a ring that makes it dearer or cheaper')
  const { h, lies, ring, there } = found
  h.on(ring); h.waits()
  expect(h.tile()).toBe(there)
  // To the tray with no other ground between: at once it is another sum, or none till that is known.
  h.on(null); h.hand.hand()
  expect(h.tile()).not.toBe(there)
  h.waits()
  expect(h.tile()).toBe(lies)
  h.hand.shelfDid('co-home', {} as DOMStringMap)
  h.waits()
  expect(sum(h.asks())).toBe(sum(lies))
  // Another thing taken up while it asks: the whole of it is out of the hand. Escape's first step takes back the question alone.
  expect([h.hand.steps(), h.hand.holding()]).toEqual([true, true])
  h.hand.shelfDid('co-home', {} as DOMStringMap)
  h.hand.putDown()
  expect([h.hand.holding(), h.hand.steps()]).toEqual([false, false])
})
