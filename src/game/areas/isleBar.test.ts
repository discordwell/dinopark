import { describe, expect, it } from 'vitest'
import { landingZoo } from '../../core/areas/zoo.ts'
import { playIsle } from '../../core/areas/play.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { letterNow } from '../../core/areas/state.ts'
import { SIGNS } from '../bar/look.ts'
import { LETTER_FROM } from './areasWords.ts'
import { tabsOf } from './areasUi.ts'
import { isleLetters, islePages } from './isleBar.ts'

const { isle } = playIsle(1, landingZoo(1), 'sensible', 9)

describe('what lies under a sign on the island', () => {
  it('has every tab of every area’s list under one sign, and each only once', () => {
    for (const area of readIsle(isle).areas) {
      const under = SIGNS.flatMap((s) => islePages(s, isle, area, null).filter((p) => !p.tiles).map((p) => p.id))
      expect([...under].sort()).toEqual([...tabsOf(isle, area)].sort())
    }
  })

  it('has the squares with what the cheapest cost, to be looked at whatever is in the purse, and the town, grey while it is too dear', () => {
    const poor = { ...isle, cashM: 0 }, rich = { ...isle, cashM: 9999 }, tiles = (i: typeof isle) => islePages('land', i, undefined, null)[0]!.tiles!
    expect(tiles(poor).map((t) => [t.id, t.no !== undefined])).toEqual([['squares', false], ['town', true]])
    expect(tiles(rich).map((t) => [t.id, t.no !== undefined])).toEqual([['squares', false], ['town', false]])
    expect(tiles(rich)[0]!.sure).toBeUndefined()
    expect(tiles({ ...rich, town: true }).map((t) => t.id)).toEqual(['squares'])
  })
})

describe('what stands in the island’s inbox', () => {
  it('has the letter that counts guests, and nobody’s offer while there is none', () => {
    const ask = letterNow(isle), letters = isleLetters(isle, [['stone', null], ['asks', null], ['host', null]], [], null, null)
    expect(letters.filter((l) => l.key.startsWith('ask:')).map((l) => l.from)).toEqual(ask ? [LETTER_FROM[ask.id]] : [])
    expect(letters.filter((l) => ['stone', 'asks', 'host'].includes(l.key))).toEqual([])
  })

  it('has an offer with its answers, the one that puts it off among them', () => {
    const [host] = isleLetters(isle, [['host', { kind: 'host', species: null, from: 'Hotel manager', says: 'Shall I?', yes: 'Please do', no: 'No', later: 'Later' }]], [], null, null).filter((l) => l.key === 'host')
    expect(host!.answers!.map((a) => a.what)).toEqual(['yes', 'later', 'no'])
  })
})
