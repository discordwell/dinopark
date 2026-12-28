import { describe, expect, it } from 'vitest'
import { LETTER } from '../../core/view/fbWords.ts'
import { ROUNDS, SECTIONS } from '../../core/data/frontBack.ts'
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

  // The bar went live with a letter that named none of them (2026-12-27): a rule began, and nobody said so.
  it('has in a party’s letter every section of the Act that opens with it, in its own words, and what the lanes took', () => {
    const run = zoo(1), whole = (round: number, lanes: string | null = null): string => zooLetters({ ...run, park: { ...run.park, round } }, lanes).find((l) => l.key === `ask:${round}`)!.whole!
    const esc_ = (t: string): string => t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
    for (const round of [0, 3, 4]) for (const id of ['s4', 's7', 's11', 's14'] as const) expect(whole(round).includes(esc_(SECTIONS[id].text)), `${id} in ${round}`).toBe(SECTIONS[id].round === round)
    expect(whole(0, 'The lanes took $2.0M.')).toContain('The lanes took $2.0M.')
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
    const { park } = zoo(1), under = (sign: (typeof SIGNS)[number]) => zooPages(sign, park, [], false, { evening: null, lastDay: null })
    expect(under('animals')).toEqual([{ id: 'animals', name: 'Animals', list: 'animals' }])
    for (const sign of ['houses', 'rides', 'garden', 'evenings'] as const) expect(under(sign)).toEqual([])
  })

  it('has an evening once one can be put on', () => {
    const { park } = zoo(1), tiles = zooPages('evenings', park, [], false, { evening: { can: true, says: null }, lastDay: { can: false, says: null } })[0]!.tiles!
    expect(tiles.map((t) => t.id)).toEqual(['evening'])
  })

  // On the bar's page its sign was only grey for as long as an evening was to come, and nobody said that one was (found 2026-12-28).
  it('keeps the tile of an evening that is planned, grey, and says when it is', () => {
    const { park } = zoo(1), says = 'Nettle’s night is in month 4.', [tile] = zooPages('evenings', park, [], false, { evening: { can: false, says }, lastDay: null })[0]!.tiles!
    expect(tile!.no).toContain(says)
    expect(zooPages('evenings', park, [], false, { evening: { can: true, says }, lastDay: null })[0]!.tiles![0]).toMatchObject({ says })
  })
})
