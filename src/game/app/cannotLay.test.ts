/** A night that cannot be laid, or not begun, holds nobody before a dark page: whoever asked for it is told, once, and puts him back where he was (2026-12-28). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Isle } from '../../core/areas/state.ts'
import { whileItIsLaid } from './cutNight.ts'
import { legsOf } from './journeyLegs.ts'

vi.mock('../../core/journey/legs.ts', () => ({ headedFor: () => 'road', journeyToward: () => ({}), stepInto: (_: unknown, laid: unknown) => laid }))
/** What the page itself lays, where it can. */
let lays: (() => unknown) | null = null
const asked = vi.fn()
vi.mock('../../core/journey/layAnyway.ts', () => ({ layAnyway: () => { asked(); if (lays === null) throw new Error('no'); return lays() } }))
/** A worker that cannot lay it, and the page cannot either: its own way to try is that same stand-in, which has none. */
class Fails { onerror: (() => void) | null = null; postMessage(): void { queueMicrotask(() => this.onerror?.()) } terminate(): void {} }

let covers: number
beforeEach(() => {
  covers = 0
  lays = null
  const canvas = () => ({ style: {}, getContext: () => ({ createImageData: () => ({ data: new Uint8ClampedArray(4), width: 1 }), putImageData() {} }), remove() { covers-- } })
  vi.stubGlobal('document', { createElement: canvas, body: { append() { covers++ } } })
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => setTimeout(f, 1))
  vi.stubGlobal('cancelAnimationFrame', clearTimeout)
  vi.stubGlobal('Worker', Fails)
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })
const soon = (): Promise<void> => new Promise((done) => setTimeout(done, 30))

it('lifts the snow and tells whoever asked', async () => {
  for (const [name, night, start] of [['not laid', Promise.reject(new Error('no')), () => {}], ['not begun', Promise.resolve(1), () => { throw new Error('no') }]] as const) {
    const fails = vi.fn()
    whileItIsLaid(night as Promise<unknown>, start, true, 0, fails)
    expect(covers, name).toBe(1)
    await soon()
    expect(fails, name).toHaveBeenCalledTimes(1)
    expect(covers, name).toBe(0)
  }
})

it('tells him who stands in a gate with nothing behind it, and not before he is through it', async () => {
  const fails = vi.fn(), legs = legsOf({} as Isle, fails), act = { journey: { seen: ['landing'], leg: { kind: 'area' } } } as unknown as BreachAct
  legs.ahead(act)
  await soon()
  expect(fails).not.toHaveBeenCalled()
  for (let i = 0; i < 5; i++) { expect(legs.next(act)).toBeNull(); await soon() }
  expect(fails).toHaveBeenCalledTimes(1)
})

it('lays the next one on the page where no worker is to be had, and not before it is dark: the page stands still for it', async () => {
  const legs = legsOf({} as Isle), act = { journey: { seen: ['landing'], leg: { kind: 'area' } } } as unknown as BreachAct, laid = { act: 'breach', park: {} }
  lays = () => laid
  asked.mockClear()
  legs.ahead(act)
  await soon()
  expect(asked).not.toHaveBeenCalled()
  expect(legs.next(act)).toBeNull()
  await soon()
  expect(asked).toHaveBeenCalledTimes(1)
  expect(legs.next(act)).toBe(laid)
})
