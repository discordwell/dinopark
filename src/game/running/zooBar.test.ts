import { describe, expect, it } from 'vitest'
import { LETTER } from '../../core/view/fbWords.ts'
import { ROUNDS, SECTIONS } from '../../core/data/frontBack.ts'
import { animalView, offerView } from '../../core/view/runView.ts'
import { HURRIED, playRunning } from '../../core/running/play.ts'
import { COMFORTS, lacksNearest } from '../../core/running/further.ts'
import { enter, tickRun } from '../../core/running/step.ts'
import { atItsRail } from '../../core/frontback/furnish.ts'
import { railOf } from '../../core/frontback/scenery.ts'
import type { Letter } from '../bar/inbox.ts'
import { goalsOf } from '../bar/books.ts'
import { openLetter } from '../../core/running/rounds.ts'
import { cashOf, type Run } from '../../core/running/state.ts'
import { SIGNS } from '../bar/look.ts'
import { MONTH_TICKS, monthNamed } from '../../core/running/clock.ts'
import { RUN_ROUNDS } from '../../core/data/running.ts'
import { MOVE_CLOCK } from '../../core/data/theMove.ts'
import { PAYS } from '../../core/view/runWords.ts'
import { beenLetter, stampLetter, zooLetters, zooPages } from './zooBar.ts'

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

  it('says of the Ministry’s letter what opening it does, and nothing of a goal', () => {
    const run = zoo(1), sealed = (round: number): string => zooLetters({ ...run, stage: 'rounds', endsAt: 3, sealed: { round, opensAt: run.tick + MONTH_TICKS } } as Run).find((l) => l.key.startsWith('sealed:'))!.says
    expect(sealed(3)).toBe(`Open it, and the zoo’s last ${MOVE_CLOCK.months} months begin. It opens by itself in 1 month.`)
    expect([1, 2].map(sealed).every((s) => /goal/.test(s))).toBe(true)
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

// Three of four players took the visit for gone as the next letter came, and waited from July into September for "+$48M next month", which had been paid in June (2027-01-01).
describe('a party he has asked to come', () => {
  /** A zoo at the moment its first goal is met, its party asked to come for three things at every pen's front. */
  const asked = (): Run => {
    let at: Run | null = null
    playRunning(2, 'optimiser', { days: 3, pace: HURRIED, onTick(r) { if (!at && r.further) { r.further = { ...r.further, want: { kind: 'each' } }; at = structuredClone(r) } } })
    expect(enter(at!, { tick: at!.tick, kind: 'further', go: true })).toBe(true)
    return at!
  }
  const row = (run: Run): Letter | undefined => zooLetters(run).find((l) => l.key === 'further:0')

  it('has its row in the inbox and in Goals until it has been: who, when, how many pens are ready, and what is paid in either case', () => {
    const run = asked(), { by, moreM, elseM } = run.further!
    expect(row(run)!.answers!.map((a) => a.what)).toEqual(['show', 'now'])
    let stood = 0
    while (run.further!.shown === undefined) {
      const l = row(run)!, pens = run.park.pens.length
      expect(l.from).toBe(LETTER.founders.from)
      expect(l.says).toContain(`end of ${monthNamed(by)}`)
      expect(l.pays).toBe(`0 of ${pens} pens ready`)
      for (const m of [moreM, elseM]) expect(l.says + (l.whole ?? '')).toContain(`$${m}M`)
      expect(goalsOf(zooLetters(run)).map((x) => x.key)).toContain('further:0')
      // Once the next letter is there it is too late to take the money, and a press leads to the pen.
      if (run.letterAt === null) { stood++; expect([l.goes, l.answers]).toEqual([true, undefined]) }
      if (run.sealed) enter(run, { tick: run.tick, kind: 'open' })
      for (let i = 0; i < 40 && run.further!.shown === undefined; i++) tickRun(run)
    }
    expect(stood).toBeGreaterThan(20)
  })

  it('says by when its money comes until it is there, and never after; and the stamp never says that it is on its way', () => {
    const run = asked(), { nowM } = run.further!, stamp = { stamp: 'met' as const, round: 0, byDay: 0, demand: 0, paysM: nowM }
    expect(stampLetter(stamp, run.park).says).toMatch(/paid/)
    expect(stampLetter(stamp, run.park, true).says).toBe('')
    while (run.further!.shown === undefined) tickRun(run)
    const f = run.further!, sums = (): string[] => zooLetters(run).flatMap((l) => (l.key === 'been:0' ? [l.pays!] : [])), had = cashOf(run)
    let waits = 0
    while (run.further) { waits++; expect(sums()).toEqual([`+$${f.elseM}M on its way`]); tickRun(run) }
    expect(waits / MONTH_TICKS).toBeLessThan(0.25)
    expect(cashOf(run) - had).toBeGreaterThan(f.elseM - 2)
    expect(sums()).toEqual([])
    expect(run.events.findLast((e) => e.kind === 'party')).toMatchObject({ again: f })
    expect(beenLetter(f, true).pays).toBe(`+$${f.elseM}M`)
  })

  it('is told on the card of each pen what is missing there, with one press that sets it all, and the nearest of them is found', () => {
    const run = asked(), frame = { signs: [], mends: [], need: { kind: 'open' as const } }
    run.park = { ...run.park, cashM: 50 }
    for (let left = run.park.pens.length; left > 0; left--) {
      const at = railOf(run.park.pens.at(-1)!), pen = lacksNearest(run, at)!, v = animalView(run, pen.id, null, frame)!
      if (left === run.park.pens.length) expect(pen.id).toBe(run.park.pens.at(-1)!.id)
      expect(v.visit!.text).toBe('Missing for the visit: pool, shade tree and scratching post.')
      expect(v.visit!.way).toMatchObject({ action: 'visit' })
      const had = cashOf(run)
      expect(enter(run, { tick: run.tick, kind: 'act', action: atItsRail(run.park, pen.id, COMFORTS)! })).toBe(true)
      expect(had - cashOf(run)).toBeCloseTo(v.visit!.way!.priceM, 6)
      expect(animalView(run, pen.id, null, frame)!.visit).toBeUndefined()
    }
    expect(lacksNearest(run, { x: 0, z: 0 })).toBeUndefined()
    expect(row(run)!.pays).toBe(`${run.park.pens.length} of ${run.park.pens.length} pens ready`)
    // And then a press leads nowhere, and none is offered.
    expect([row(run)!.goes, row(run)!.answers!.map((a) => a.what)]).toEqual([undefined, ['now']])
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
