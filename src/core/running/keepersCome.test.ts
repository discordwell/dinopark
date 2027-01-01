/**
 * The keepers come when the card says they come. "Not fed: keepers come after 100 guests." stood on it with 119 in the zoo, until a letter was opened that does not speak of them
 * (a31 of the fifteen jobs, 2026-12-29).
 */
import { expect, it } from 'vitest'
import { FB_BUILDING, ROUNDS } from '../data/frontBack.ts'
import { RUN_ROUNDS } from '../data/running.ts'
import { act, layLanesForStandingPens } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import { TURNS, isLane, penEnds } from '../frontback/park.ts'
import { hasKeepers } from '../frontback/rules.ts'
import { handFrame } from '../view/fbView.ts'
import { goodSpot } from '../view/goodSpot.ts'
import { yardToFeed } from '../view/yardSpot.ts'
import { handSays, penSays } from '../view/runView.ts'
import { PAYS } from '../view/runWords.ts'
import { nextAnimal } from '../view/whyGuests.ts'
import { playRunning } from './play.ts'
import { cashOf, type Run } from './state.ts'
import { zooLetters } from '../../game/running/zooBar.ts'
import { enter, startRun, tickRun } from './step.ts'

/** A zoo from its first pens on, its letters left lying. */
const zoo = (seed: number): Run => playRunning(seed, 'optimiser', { days: 1, post: 'waits' }).run

it('come with the hundredth guest and not before, whether or not a letter has been opened, and the card says so till then', () => {
  let fed = 0
  for (const seed of [1, 2, 3, 5]) {
    const run = zoo(seed)
    while (!hasKeepers(run.park)) {
      expect(run.came).toBeLessThan(ROUNDS[0]!.guests)
      expect(run.park.round).toBe(0)
      for (const p of run.park.pens) expect(penSays(run, p.id)!.fed).toMatchObject({ is: false, waits: true, text: expect.stringMatching(new RegExp(`^Not fed yet: keepers come at 100 guests\\.( Add an animal\\.)?$`)) })
      tickRun(run)
    }
    expect([run.park.round, run.sealed ?? null]).toEqual([0, null])
    expect(run.came).toBeGreaterThanOrEqual(ROUNDS[0]!.guests)
    for (const p of reading(run.park).pens) {
      const { fed: says } = penSays(run, p.pen.id)!
      expect(says.is).toBe(p.kept)
      if (says.is) fed++; else expect(says.text).not.toContain('100 guests')
    }
    // The yard that a hungry one is told to have can be bought with them.
    const rich = { ...run.park, cashM: 1e6 }, yard = Array.from({ length: 600 }, (_, corner) => corner).some((corner) => TURNS.some((turn) => act(rich, { type: 'building', kind: 'yard', corner, turn }).ok))
    expect([yard, FB_BUILDING.yard.round]).toEqual([true, 1])
  }
  expect(fed).toBeGreaterThan(0)
})

it('are paid for once, out of the next party’s money, and the purse gives nothing', () => {
  const run = zoo(2)
  let had = cashOf(run)
  while (!hasKeepers(run.park)) { had = cashOf(run); tickRun(run) }
  expect(Math.abs(cashOf(run) - had)).toBeLessThan(0.5)
  const lanesM = run.park.keepersM!, told = (): number => run.events.filter((e) => e.kind === 'lanes').length, first = told()
  expect(lanesM).toBeGreaterThan(0)
  while (!run.sealed) tickRun(run)
  // The first party pays all it has promised.
  expect(run.events.flatMap((e) => (e.kind === 'party' ? [e.m] : []))).toEqual([RUN_ROUNDS[0]!.grantM])
  expect(enter(run, { tick: run.tick, kind: 'open' })).toBe(true)
  expect(run.park.grantShare).toBeCloseTo(1 - run.park.keepersM! / RUN_ROUNDS[1]!.grantM, 9)
  expect(told()).toBe(run.park.keepersM === lanesM ? first : first + 1)
})

// Four newcomers of 2027-01-01 paid $0.8M to $2.9M for a path to one pen up to its very gate that was too long to feed it, and nothing said that it had been paid.
it('the first staff paths go to the pens they feed and to no other, are paid for no other, and the letter they come out of says so', () => {
  let hungry = 0
  for (const seed of [4, 5, 6, 7]) {
    const run = zoo(seed)
    while (!hasKeepers(run.park)) tickRun(run)
    const pens = reading(run.park).pens, unfed = pens.filter((p) => !p.kept), fed = { ...run.park, keepersM: undefined, round: 0, pens: run.park.pens.filter((p) => !unfed.some((u) => u.pen.id === p.id)) }
    hungry += unfed.length
    for (const { pen } of unfed) { expect(isLane(run.park.kind[penEnds(pen).back]!)).toBe(false); expect(penSays(run, pen.id)!.fed.text).not.toContain('too long') }
    // A keeper yard brings its path along, in its own price: without one it had to lie by a path that led there already.
    for (const { pen } of unfed) {
      const at = yardToFeed(run.park, pen.id), out = at && act({ ...run.park, cashM: 1e6 }, { type: 'building', kind: 'yard', corner: at.corner, turn: at.turn })
      if (!out?.ok) throw new Error(`zoo ${seed}: no yard feeds ${pen.name}`)
      expect(reading(out.park).pens.find((p) => p.pen.id === pen.id)!.kept).toBe(true)
      expect(out.priceM).toBeCloseTo(FB_BUILDING.yard.priceM + out.laid.laneM, 6)
      expect(out.laid.lane).toContain(penEnds(pen).back)
    }
    // Every lane there is hangs from one of the fed.
    expect(layLanesForStandingPens({ ...fed, cashM: 1e6 }).kind).toEqual(run.park.kind)
    while (!run.sealed) tickRun(run)
    enter(run, { tick: run.tick, kind: 'open' })
    const { keepersM } = run.park, { pays } = zooLetters(run).find((l) => l.key === 'ask:1')!
    expect(pays).toBe(PAYS(RUN_ROUNDS[1]!.grantM - keepersM!, keepersM!))
    expect(pays).toMatch(/^\+\$\d+(\.\d)?M, staff paths −\$[\d.]+[MK]$/)
  }
  expect(hungry).toBeGreaterThan(2)
})

// Three first players of three lost five to nine clicks looking for a way to feed the first animal, whose card was red from the first day on (2026-12-30).
it('the first animal: its hint says when keepers come before it is paid for, and its card is no reproach and offers the second', () => {
  const run = startRun({ seed: 3, endsAt: null }), at = goodSpot(run.park, 'gallimimus')!
  const hint = (r: Run): string => handSays(r, r.park, handFrame(r.park, { held: { kind: 'part', part: { type: 'pen', species: 'gallimimus', fence: 'wire' } }, turn: at.turn, hover: at.corner })!).map((l) => l.text).join(' ')
  expect(hint(run)).toContain('Keepers come at 100 guests.')
  expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'pen', species: 'gallimimus', corner: at.corner, turn: at.turn, fence: 'wire' } })).toBe(true)
  const { fed } = penSays(run, run.park.pens[0]!.id)!
  expect(fed).toMatchObject({ is: false, waits: true, cure: 'animal' })
  expect(nextAnimal(run)?.species).toBeDefined()
})
