/** The closing year's months (R269): each offers one thing, and taking it does what its card says. */
import { describe, expect, it } from 'vitest'
import { FB_SPECIES } from '../data/frontBack.ts'
import { RUN_CLOSING, RUN_OFFERS } from '../data/running.ts'
import { penOptions } from '../frontback/players.ts'
import { act } from '../frontback/actions.ts'
import { DAY_TICKS } from './clock.ts'
import { fameOf, pull, staysOn } from './guests.ts'
import { offerOf, saleOf } from './offers.ts'
import { playRunning } from './play.ts'
import { enter, replay, runs, tickRun, type Entry } from './step.ts'
import { cashOf, type Offer, type Run } from './state.ts'

/** A built zoo at the news, and `months` on. */
function closing(months: number, seed = 2): Run {
  const { run } = playRunning(seed, 'optimiser')
  expect(run.stage).toBe('closing')
  for (let i = 0; i < months * DAY_TICKS && runs(run); i++) tickRun(run)
  return run
}
/** This month's offer made one of `kind`. */
const standing = (run: Run, kind: Offer['kind']): Offer => {
  run.offered.length = 0
  while (run.offered.length < 4) {
    const o = offerOf(run, run.move!.month)!
    run.offered.push(o)
    if (o.kind === kind) return (run.offer = o)
  }
  throw new Error('no offer of that kind')
}

describe('the closing year', () => {
  it('has one thing to decide in each month until the island is named, none twice running, and another animal at half its price beside it', () => {
    const run = closing(6)
    const asked = run.offered.filter((o, i) => o.kind !== 'sale' || i === 0), sales = run.offered.filter((o) => o.kind === 'sale')
    expect(asked.map((o) => o.month)).toEqual([1, 2, 3, 4, 5, 6])
    for (let i = 1; i < asked.length; i++) expect(asked[i]!.kind).not.toBe(asked[i - 1]!.kind)
    expect(sales.length).toBeGreaterThanOrEqual(4)
    for (let i = 1; i < sales.length; i++) expect(sales[i]!.species).not.toBe(sales[i - 1]!.species)
  })

  // play-run-1, play-run-3 (2026-12-22): both said yes to a diplodocus no ground of theirs would take.
  it('sells no animal the zoo has no room for', () => {
    const run = closing(1)
    for (let month = 1; month < 4; month++) {
      const sale = saleOf(run, month)
      if (!sale) continue
      run.offered.push(sale)
      expect(penOptions({ ...run.park, cashM: 1e6 }, [sale.species!], () => 'wire', 1000, false, false).some((a) => act({ ...run.park, cashM: 1e6 }, a).ok)).toBe(true)
    }
    run.park = { ...run.park, owner: run.park.owner.map((o) => (o < 0 ? 99 : o)), kind: run.park.kind.map((k) => (k === 0 ? 1 : k)) }
    expect(saleOf(run, 4)).toBeNull()
  })

  it('has the next one for sale as soon as one is bought, and one again when land is bought where none had room', () => {
    const run = closing(1)
    run.park = { ...run.park, cashM: 1000 }
    const buy = (): boolean => {
      const { sale } = run.park
      const place = sale && penOptions(run.park, [sale.species], () => 'wire', 1000, false, false).find((a) => act(run.park, a).ok)
      return place ? enter(run, { tick: run.tick, kind: 'act', action: place }) : false
    }
    const before = run.park.pens.length
    while (run.park.sale) expect(buy()).toBe(true)
    expect(run.park.pens.length).toBeGreaterThan(before)
    expect(run.events.at(-1)).toMatchObject({ kind: 'sale', species: null })
    expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'land' } })).toBe(true)
    expect(run.park.sale).toBeDefined()
  })

  it('sells DinoTopia’s animal for half its price where it is put down, once', () => {
    const run = closing(1)
    const o = run.offer!
    expect(o.kind).toBe('sale')
    run.park = { ...run.park, cashM: 100 }
    run.flowM = 0
    const had = cashOf(run)
    const place = penOptions(run.park, [o.species!], () => 'wire', 1000, false, false).find((a) => act(run.park, a).ok)!
    const whole = act({ ...run.park, sale: undefined }, place)
    expect(enter(run, { tick: run.tick, kind: 'act', action: place })).toBe(true)
    expect(had - cashOf(run)).toBeCloseTo((whole.ok ? whole.priceM : NaN) - FB_SPECIES[o.species!].priceM * (1 - RUN_OFFERS.saleShare), 6)
    expect(run.offer).toBeNull()
    // The next one is not the same again.
    expect(run.park.sale?.species).not.toBe(o.species)
  })

  it('pays more than an animal cost for the one its player has done most with, and the pen goes', () => {
    const run = closing(1)
    const o = standing(run, 'buyer'), before = cashOf(run)
    expect(enter(run, { tick: run.tick, kind: 'offer', take: true })).toBe(true)
    expect(cashOf(run) - before).toBeCloseTo(o.m, 6)
    expect(o.m).toBeGreaterThan(FB_SPECIES[o.species!].priceM)
    expect(run.park.pens.some((p) => p.id === o.pen)).toBe(false)
  })

  it('shuts a filmed pen for the month and brings more to it after', () => {
    const run = closing(1)
    const o = standing(run, 'film')
    expect(enter(run, { tick: run.tick, kind: 'offer', take: true })).toBe(true)
    expect(run.shut.has(o.pen!)).toBe(true)
    expect(fameOf(run, o.pen!)).toBe(1)
    while (run.tick < o.until + 1 && runs(run)) tickRun(run)
    expect(run.shut.has(o.pen!)).toBe(false)
    expect(fameOf(run, o.pen!)).toBeCloseTo(1 + RUN_OFFERS.fame, 9)
  })

  it('brings everybody once when the town is told goodbye, and fewer the month after than a zoo that says nothing', () => {
    const told = closing(7), quiet = closing(7)
    expect(enter(told, { tick: told.tick, kind: 'goodbye' })).toBe(true)
    expect(enter(told, { tick: told.tick, kind: 'goodbye' })).toBe(false)
    expect(staysOn(told)).toBeCloseTo(1 + RUN_CLOSING.goodbye, 9)
    for (const r of [told, quiet]) for (let i = 0; i < DAY_TICKS; i++) tickRun(r)
    expect(pull(told)).toBeLessThan(pull(quiet))
  })

  it('is in the log: the same year again from it', () => {
    const { run, entries } = playRunning(3, 'follower', { leaves: true })
    expect(entries.some((e) => e.kind === 'offer')).toBe(true)
    const again = replay({ seed: 3, endsAt: 3, entries: JSON.parse(JSON.stringify(entries)) as Entry[], tick: run.tick })
    expect(cashOf(again)).toBe(cashOf(run))
    expect(again.stage).toBe(run.stage)
  })
})

// running-days (2026-12-22): "The careless zoo reached the closing year with $65M and four animals, the good one with $20M and seven."
it('does not leave richest for the one who takes no care, the animals carried counted at their price', () => {
  const worth = (run: Run): number => cashOf(run) + run.park.pens.reduce((n, p) => n + FB_SPECIES[p.species].priceM, 0)
  for (const seed of [1, 4]) {
    const good = playRunning(seed, 'follower', { leaves: true }).run, poor = playRunning(seed, 'careless', { leaves: true }).run
    expect(worth(good)).toBeGreaterThan(worth(poor))
  }
}, 120_000)
