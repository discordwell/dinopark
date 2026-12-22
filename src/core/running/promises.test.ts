/**
 * What the running zoo promises, prices and names is so (R259, R283, R284). Each of these was told falsely to two fresh players on
 * 2026-12-22 (play-run-2, play-run-3), or, in the last, never came.
 */
import { describe, expect, it } from 'vitest'
import { RUN_ESCAPE } from '../data/running.ts'
import { act, type Action } from '../frontback/actions.ts'
import { preview } from '../frontback/hand.ts'
import { penOptions } from '../frontback/players.ts'
import { shownPalette } from '../view/fbView.ts'
import { handSays, threatView } from '../view/runView.ts'
import { BACK_HOME } from '../view/runWords.ts'
import { DAY_TICKS, ofDay, tickAt } from './clock.ts'
import { HURRIED, PERSON, playRunning } from './play.ts'
import { settled } from './rounds.ts'
import { enter, runs, tickRun } from './step.ts'
import { cashOf, type Run } from './state.ts'

describe('a party’s money', () => {
  // play-run-3, step 396: "The investors' promised 26M was never paid, though the first two rewards came the next morning."
  it('is what its letter said, and comes with the next post once its ask is met, the last party’s too', () => {
    const promised: number[] = [], came: number[] = []
    let before = 0, asked = 0
    const hear = (run: Run): void => {
      const e = run.events.at(-1)
      const news = e && e.tick === run.tick && (e.kind === 'letter' || (e.kind === 'news' && e.news === 'closure'))
      if (news && run.park.round + (run.stage === 'closing' ? 1 : 0) > asked) {
        asked++
        came.push(cashOf(run) - before)
      }
      if (news && e.kind === 'letter') promised.push(e.grantM)
      before = cashOf(run)
    }
    const { run } = playRunning(2, 'optimiser', { onTick: hear })
    expect(run.stage).toBe('closing')
    expect(run.park.record.map((r) => r.met && !r.bridged)).toEqual([true, true, true])
    expect(came).toHaveLength(3)
    // The second letter's morning also pays for the lanes the lab lays to the pens that stand.
    came.forEach((m, i) => (i === 0 ? expect(promised[i]! - m).toBeLessThan(5) : expect(m).toBeCloseTo(promised[i]!, 6)))
    expect(came[0]!).toBeLessThanOrEqual(promised[0]! + 1e-9)
  }, 60_000)
})

describe('an animal at half its price', () => {
  /** A zoo in the closing year with DinoTopia's animal for sale, room for it, and `spareM` more than it costs in its place. */
  const onSale = (spareM: number): { run: Run; place: Extract<Action, { type: 'pen' }>; billM: number } => {
    const { run } = playRunning(2, 'optimiser')
    for (let i = 0; i < DAY_TICKS && runs(run); i++) tickRun(run)
    expect(run.offer?.kind).toBe('sale')
    for (const p of run.park.pens.slice(0, 3)) enter(run, { tick: run.tick, kind: 'act', action: { type: 'sell', id: p.id } })
    run.park = { ...run.park, cashM: 500 }
    run.flowM = 0
    const place = penOptions(run.park, [run.offer!.species!], () => 'wire', 40, false, false).find((a): a is Extract<Action, { type: 'pen' }> => a.type === 'pen' && act(run.park, a).ok)!
    const whole = act(run.park, place)
    const billM = whole.ok ? whole.priceM + (run.park.sale ? 0 : run.offer!.m) : NaN
    run.park = { ...run.park, cashM: billM + spareM }
    return { run, place, billM }
  }
  const inHand = (run: Run, place: Extract<Action, { type: 'pen' }>): string[] =>
    handSays(run, settled(run), { corner: place.corner, side: 4, turn: place.turn, held: { kind: 'part', part: { type: 'pen', species: place.species, fence: 'wire' } }, preview: preview(settled(run), place) }).map((l) => l.text)

  // play-run-2, step 451: "The card on the ground said $18.6M in all, I had $15.2M, yet the ground was lit. I clicked and paid $10.6M."
  it('says in the hand what the click then takes', () => {
    const { run, place, billM } = onSale(1)
    expect(inHand(run, place)[0]).toContain(`$${billM.toFixed(1)}M in all`)
    const had = cashOf(run)
    expect(enter(run, { tick: run.tick, kind: 'act', action: place })).toBe(true)
    expect(had - cashOf(run)).toBeCloseTo(billM, 6)
  }, 60_000)

  // play-run-3, step 616: "Need 19.1M. We have 19.0M" with 11.03M in the purse.
  it('is refused with its own price and the purse’s own money', () => {
    const { run, place, billM } = onSale(-0.3)
    expect(inHand(run, place)[0]).toContain(`$${billM.toFixed(1)}M`)
    expect(inHand(run, place)[0]).toContain(`$${cashOf(run).toFixed(1)}M.`)
    expect(enter(run, { tick: run.tick, kind: 'act', action: place })).toBe(false)
  }, 60_000)

  // play-run-3, step 542: the same animal was grey in the list at $8.0M with $13M in hand.
  it('can be taken from the list whenever the purse holds its price', () => {
    const { run, place } = onSale(0)
    const tile = shownPalette(settled(run), { kind: 'open' }).find((p) => p.part.type === 'pen' && p.part.species === place.species)!
    expect(tile.priceM).toBeCloseTo(-run.offer!.m, 6)
    expect(tile.affordable).toBe(true)
  }, 60_000)
})

// play-run-3, step 107: "The path said 157 guests this way today, and the top said 90."
it('counts nobody twice on a path, on the way there and on the way back', () => {
  const { run } = playRunning(3, 'follower', { days: 3 })
  while (ofDay(run.tick) < tickAt(19)) tickRun(run)
  expect(run.today.guests).toBeGreaterThan(100)
  expect(Math.max(...run.passed)).toBeLessThanOrEqual(run.today.guests)
}, 60_000)

// play-run-2: "That cost $0.1M" after a card that said $150K.
it('says what an escape cost as the control screen counted it', () => {
  const home = { pen: 1, billM: 0.15, rounds: 'stun', team: 1, hurt: 0, kind: 'first', rain: false, seconds: 40, menHurt: 0, sentHome: 0, animals: [{ pen: 1, name: 'Moss', fate: 'home', hurt: false }] } as const
  expect(BACK_HOME(home, () => '')).toContain('$150K')
  expect(BACK_HOME({ ...home, billM: 2.9 }, () => '')).toContain('$2.9M')
})

describe('the small escapes', () => {
  // play-run-2 and play-run-3: THREAT had named Basil, Juniper or Fennel; Bramble and Moss got out.
  it('are of the animal THREAT named the tick before', () => {
    let looked = 0
    for (const seed of [1, 2, 3]) {
      let named: number | null = null, met = 0
      playRunning(seed, 'optimiser', {
        leaves: true, pace: HURRIED,
        onTick(run) {
          if (run.met.length > met) {
            met = run.met.length
            looked++
            expect(run.escape!.case.pens[0]).toBe(named)
          }
          if (!run.escape) named = threatView(run, RUN_ESCAPE.restSeconds)?.pen ?? null
        },
      })
    }
    expect(looked).toBeGreaterThan(3)
  }, 120_000)

  // play-run-2: "I left Bramble and the second Velociraptor without a fence on purpose. Nothing came. That was a pity."
  it('come twice, of two kinds, before the zoo can be left, however fast it is run; and never twice in four minutes to one who lets it run', () => {
    for (const seed of [1, 2, 3, 4]) {
      const fast = playRunning(seed, 'follower', { leaves: { builds: false, lobby: true, takes: () => true, goodbye: false, stays: 0 }, pace: HURRIED })
      expect(new Set(fast.run.met).size).toBeGreaterThanOrEqual(2)
      const slow = playRunning(seed, 'follower', { leaves: true, pace: PERSON }).escapes
      for (let i = 1; i < slow.length; i++) expect(slow[i]!.at - slow[i - 1]!.at).toBeGreaterThanOrEqual(RUN_ESCAPE.restSeconds)
    }
  }, 240_000)
})
