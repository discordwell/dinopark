import { describe, expect, it } from 'vitest'
import { LETTER } from '../../core/view/fbWords.ts'
import { ROUNDS, SECTIONS } from '../../core/data/frontBack.ts'
import { offerView } from '../../core/view/runView.ts'
import { playRunning } from '../../core/running/play.ts'
import { openLetter } from '../../core/running/rounds.ts'
import type { Run } from '../../core/running/state.ts'
import { SIGNS } from '../bar/look.ts'
import { MONTH_TICKS } from '../../core/running/clock.ts'
import { RUN_ROUNDS } from '../../core/data/running.ts'
import { enter, tickRun } from '../../core/running/step.ts'
import { PAYS } from '../../core/view/runWords.ts'
import { zooLetters, zooPages } from './zooBar.ts'

const zoo = (days: number, leaves = false): Run => playRunning(101, 'follower', { days, ...(leaves ? { leaves } : {}) }).run

describe('what stands in the zoo’s inbox', () => {
  it('has the ask of whoever asks now, with how many and by when', () => {
    const run = zoo(1), ask = zooLetters(run).find((l) => l.key.startsWith('ask:'))!
    expect(ask.from).toBe(LETTER[ROUNDS[run.park.round]!.partyId].from)
    expect(ask.says).toMatch(/^[\d,]+ guests a month by the end of \w+\.$/)
    expect(ask.answers).toBeUndefined()
  })

  // Four newcomers of 2027-01-01 had $0.8M to $2.9M less from the second party than they had heard of, and no reason with it.
  it('says in the second party’s letter what the first staff paths took of its money', () => {
    const { run } = playRunning(4, 'optimiser', { days: 1, post: 'waits' })
    while (!run.sealed) tickRun(run)
    enter(run, { tick: run.tick, kind: 'open' })
    const { keepersM } = run.park, { pays } = zooLetters(run).find((l) => l.key === 'ask:1')!
    expect(keepersM).toBeGreaterThan(0.1)
    expect(pays).toBe(PAYS(RUN_ROUNDS[1]!.grantM - keepersM!, keepersM!))
    expect(pays).toMatch(/^\+\$\d+(\.\d)?M, staff paths −\$[\d.]+[MK]$/)
    // Of no other letter is anything said of them.
    expect(PAYS(20)).toBe('+$20M')
  })

  // The bar went live with a letter that named none of them (2026-12-27): a rule began, and nobody said so.
  it('has in a party’s letter every section of the Act that opens with it, in its own words', () => {
    const run = zoo(1), whole = (round: number): string => zooLetters({ ...run, park: { ...run.park, round } }).find((l) => l.key === `ask:${round}`)!.whole!
    const esc_ = (t: string): string => t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
    for (const round of [0, 3, 4]) for (const id of ['s4', 's7', 's11', 's14'] as const) expect(whole(round).includes(esc_(SECTIONS[id].text)), `${id} in ${round}`).toBe(SECTIONS[id].round === round)
  })

  // 2026-12-28: a letter left closed opens by itself after some months, and nothing said so: both who read it would have left it shut to win time.
  it('says of a letter not opened yet when it opens by itself', () => {
    const run = zoo(1), sealed = (inTicks: number): string => zooLetters({ ...run, stage: 'rounds', sealed: { round: 1, opensAt: run.tick + inTicks } } as Run).find((l) => l.key.startsWith('sealed:'))!.says
    expect(sealed(3 * MONTH_TICKS)).toContain('in 3 months.')
    expect(sealed(MONTH_TICKS - 10)).toContain('in 1 month.')
  })

  // a34 of the fifteen jobs, 2026-12-29: a press on it unfolded the same sentence over a button "Open".
  it('opens a letter that lies there closed at the first press, and what was in it lies open then', () => {
    const run = zoo(1), sealed = { ...run, stage: 'rounds', sealed: { round: 1, opensAt: run.tick + MONTH_TICKS } } as Run, l = zooLetters(sealed).find((x) => x.key === 'sealed:1')!
    expect(l.answers).toBeUndefined()
    expect(l.opens!.what).toBe('open')
    expect(openLetter(sealed)).toBe(true)
    expect(zooLetters(sealed).map((x) => x.key)).toContain(l.opens!.then)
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
    const { park } = zoo(1), under = (sign: (typeof SIGNS)[number]) => zooPages(sign, park, [], false, null)
    expect(under('animals')).toEqual([{ id: 'animals', name: 'Animals', list: 'animals' }])
    for (const sign of ['houses', 'rides', 'garden', 'evenings'] as const) expect(under(sign)).toEqual([])
  })

  it('has an evening once one can be put on', () => {
    const { park } = zoo(1), tiles = zooPages('evenings', park, [], false, { can: true, says: null })[0]!.tiles!
    expect(tiles.map((t) => t.id)).toEqual(['evening'])
  })

  // It is all he is told between hanging the posters and the light going, and on the bar's page it was nowhere (found 2026-12-28, and by the months' lane beside).
  it('says beside the tile which evening is called and when, whether or not another can be called now', () => {
    const { park } = zoo(1), says = 'Nettle’s night is too far away, in June.', page = (can: boolean) => zooPages('evenings', park, [], false, { can, says })[0]!
    expect([page(true).says, page(false).says]).toEqual([says, says])
    expect(page(true).tiles![0]!.no).toBeUndefined()
    expect(page(false).tiles![0]!.no).toContain(says)
  })
})
