import { describe, expect, it } from 'vitest'
import { LETTER } from '../../core/view/fbWords.ts'
import { ROUNDS } from '../../core/data/frontBack.ts'
import { offerView } from '../../core/view/runView.ts'
import { playRunning } from '../../core/running/play.ts'
import type { Run } from '../../core/running/state.ts'
import { SIGNS } from '../bar/look.ts'
import { zooLetters, zooPages } from './zooBar.ts'

const zoo = (days: number, leaves = false): Run => playRunning(101, 'follower', { days, ...(leaves ? { leaves } : {}) }).run

describe('what stands in the zoo’s inbox', () => {
  it('has the ask of whoever asks now, with how many and by when', () => {
    const run = zoo(1), ask = zooLetters(run).find((l) => l.key.startsWith('ask:'))!
    expect(ask.from).toBe(LETTER[ROUNDS[run.park.round]!.partyId].from)
    expect(ask.says).toMatch(/^[\d,]+ guests by \w+\.$/)
    expect(ask.answers).toBeUndefined()
  })

  it('has everybody who waits for a yes or a no in the closing year, months gone by among them, each with both answers', () => {
    const run = zoo(16, true)
    expect(run.stage).not.toBe('rounds')
    const pen = run.park.pens[0]!, offer = { kind: 'buyer' as const, month: 2, until: run.tick + 100, pen: pen.id, species: pen.species, m: 15, nth: 0 }
    Object.assign(run, { stage: 'closing', offer: { ...offer, month: 3 }, waiting: [offer] })
    const letters = zooLetters(run)
    expect(letters.map((l) => l.key)).toEqual(expect.arrayContaining(['offer:3', 'waits:2']))
    for (const l of letters.filter((x) => /^(offer|waits):/.test(x.key))) {
      expect(l.says).toBe(offerView(run, offer)!.says)
      expect(l.answers!.map((a) => a.what)).toEqual(['yes', 'no'])
      // An animal is not given away at one press.
      expect(l.answers![0]!.sure).toBeTruthy()
    }
  })
})

describe('what lies under a sign in the zoo', () => {
  it('is the zoo’s own list for the animals, and nothing for what is not there yet', () => {
    const { park } = zoo(1), under = (sign: (typeof SIGNS)[number]) => zooPages(sign, park, [], false, {})
    expect(under('animals')).toEqual([{ id: 'animals', name: 'Animals', list: 'animals' }])
    for (const sign of ['houses', 'rides', 'garden', 'evenings'] as const) expect(under(sign)).toEqual([])
  })

  it('has an evening once one can be put on', () => {
    const { park } = zoo(1), tiles = zooPages('evenings', park, [], false, { evening: { can: true, says: null }, lastDay: { can: false, says: null } })[0]!.tiles!
    expect(tiles.map((t) => t.id)).toEqual(['evening'])
  })
})
