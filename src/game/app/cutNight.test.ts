/** The night laid ahead (cutNight.ts): it stays in its worker until it is asked for, is not laid twice, and is let go where the machine has nothing to spare. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Cuttable } from '../../core/areas/night.ts'
import type { Laid, LayWord } from './oneNight.worker.ts'

// None of them lays one on the page, and its rules take seconds to load anew for each.
vi.mock('../../core/journey/layAnyway.ts', () => ({ layAnyway: () => { throw new Error('no') } }))

class Hand {
  static all: Hand[] = []
  heard: LayWord[] = []
  gone = false
  onmessage: ((e: { data: Laid | 'ready' }) => void) | null = null
  onerror: (() => void) | null = null
  constructor() { Hand.all.push(this) }
  postMessage(word: LayWord): void { this.heard.push(word) }
  terminate(): void { this.gone = true }
  says(data: Laid | 'ready'): void { this.onmessage?.({ data }) }
}
/** An island of nothing but the parts a night is cut from. */
const isle = (): Cuttable => ({ seed: 1, areas: [], bred: [] as unknown as Cuttable['bred'], day: 3 })
const night = null as unknown as BreachAct

let page: typeof import('./cutNight.ts')
beforeEach(async () => { Hand.all = []; vi.stubGlobal('Worker', Hand); vi.resetModules(); page = await import('./cutNight.ts') })
afterEach(() => vi.unstubAllGlobals())

it('is handed over as it lies when it is asked for on the same island, by the one worker that laid it', async () => {
  const at = isle()
  page.layIsleAhead(at, 'landing')
  page.layIsleAhead({ ...at }, 'landing')
  const [hand] = Hand.all
  expect(hand!.heard).toEqual([{ ask: { isle: at, area: 'landing' }, ahead: true }])
  hand!.says('ready')
  const laid = page.layOnIsle({ ...at }, 'landing')
  expect(Hand.all).toHaveLength(1)
  expect(hand!.heard.at(-1)).toEqual({ kept: true })
  hand!.says({ night, made: null })
  expect(await laid).toBe(night)
  expect(hand!.gone).toBe(true)
})

it('is asked for anew, of the same worker, where the island or what was left on it is another', () => {
  const at = isle(), built = { ...at, areas: [] }
  page.layIsleAhead(at, 'landing')
  page.layIsleAhead(built, 'landing')
  void page.layIsleLeft('a night', built, 'landing')
  const [hand] = Hand.all
  expect(Hand.all).toHaveLength(1)
  expect(hand!.heard.map((w) => ('ask' in w ? [w.ask.left, w.ahead] : 'kept'))).toEqual([[undefined, true], [undefined, true], ['a night', undefined]])
})

it('is dropped while it is being laid and kept once it lies ready', () => {
  page.layIsleAhead(isle(), 'landing')
  page.dropUnready()
  expect(Hand.all[0]!.gone).toBe(true)
  page.layIsleAhead(isle(), 'landing')
  Hand.all[1]!.says('ready')
  page.dropUnready()
  expect(Hand.all[1]!.gone).toBe(false)
})
