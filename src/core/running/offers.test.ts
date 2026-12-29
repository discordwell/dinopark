/** The closing year's months (R269, R329): each asks one thing about an animal of the player's, and saying yes does what its card says. */
import { describe, expect, it } from 'vitest'
import type { SpeciesId } from '../../contract/park.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { RUN_CLOSING, RUN_OFFERS, RUN_WHEN } from '../data/running.ts'
import { SW } from '../frontback/pieces.ts'
import { packingOf } from '../frontback/packing.ts'
import { penOptions } from '../frontback/players.ts'
import { act } from '../frontback/actions.ts'
import { penById } from '../frontback/park.ts'
import { DAY_TICKS, months, ofMonth } from './clock.ts'
import { unrestTick } from './escapes.ts'
import { STEP_TICKS } from './unrest.ts'
import { fameOf, pull, staysOn } from './guests.ts'
import { giftGoes, offerOf, saleOf } from './offers.ts'
import { playRunning } from './play.ts'
import { offerView, packSays, waitsView } from '../view/runView.ts'
import { CLOSING_LINE, PACK_READY } from '../view/runWords.ts'
import { settled } from './rounds.ts'
import { sightsOf } from './sights.ts'
import { enter, replay, runs, tickRun, type Entry } from './step.ts'
import { cashOf, type Offer, type Run } from './state.ts'

/** A built zoo in this month after the news, its question asked and its animal for sale; what would get out meanwhile stays in. */
function closing(month: number, seed = 2): Run {
  const { run } = playRunning(seed, 'optimiser', { answers: 'closed' })
  expect(run.stage).toBe('closing')
  run.escape = null
  while (runs(run) && (run.move!.month < month || ofMonth(run.tick) <= months(RUN_WHEN.offer) + 1)) { tickRun(run); run.escape = null }
  return run
}
/** Every pen with a sign of its own, and a statue of the first animal somewhere on free ground. */
function made(run: Run): number {
  for (const p of run.park.pens) enter(run, { tick: run.tick, kind: 'act', action: { type: 'dress', id: p.id, look: { fence: 1, ground: 2, plants: 1, sign: 2 } } })
  run.park = { ...run.park, cashM: 100 }
  run.flowM = 0
  const of = run.park.pens[0]!.id
  for (let spot = 0; spot < SW * 80; spot++) if (enter(run, { tick: run.tick, kind: 'act', action: { type: 'decor', put: [{ kind: 'statue', spot, turn: 'south', look: 1, ink: 0, of }], take: [] } })) return of
  throw new Error('no ground for a statue')
}
/** This month's offer made one of `kind`. */
const standing = (run: Run, kind: Offer['kind']): Offer => {
  run.offered.length = 0
  while (run.offered.length < 12) {
    const o = offerOf(run, run.move!.month)
    if (!o) break
    run.offered.push(o)
    if (o.kind === kind) return (run.offer = o)
  }
  throw new Error(`no offer of ${kind}`)
}
const yes = (run: Run): boolean => enter(run, { tick: run.tick, kind: 'offer', take: true })

// day-7, 2026-12-27 (D339): the museum's question "went while I was looking elsewhere (2x) and did not come back. I wanted to give it. REGRET."
describe('a question about one of his own that nobody has answered', () => {
  /** On until the next month's question has come, and the last one's time is over. */
  const nextMonth = (run: Run): void => { const { month } = run.move!; while ((run.move!.month === month || ofMonth(run.tick) < months(RUN_WHEN.offer) + 1) && run.stage === 'closing') { run.escape = null; tickRun(run) } }
  it('waits for the statue through the months, and is done with one yes', () => {
    const run = closing(1), of = made(run), asks = standing(run, 'museum'), { month } = asks
    expect(asks.pen).toBe(of)
    nextMonth(run)
    if (run.offer) enter(run, { tick: run.tick, kind: 'offer', take: false })
    nextMonth(run)
    expect(run.waiting?.map((o) => [o.kind, o.month])).toEqual([['museum', month]])
    expect(waitsView(run)).toEqual([{ month, says: `The museum still asks for the statue of ${run.park.pens.find((p) => p.id === of)!.name}` }])
    // Beside whatever this month asks, which stays as it is.
    const now = run.offer, cash = cashOf(run), statues = (): number => (run.park.decor ?? []).filter((d) => d.kind === 'statue' && d.of?.pen === of).length, had = statues()
    expect(offerView(run, run.waiting![0]!)?.patient).toBe(true)
    expect(enter(run, { tick: run.tick, kind: 'offer', take: true, waits: month })).toBe(true)
    expect([statues(), run.offer, run.waiting]).toEqual([had - 1, now, undefined])
    expect(cashOf(run)).toBeCloseTo(cash + asks.m, 6)
    expect(run.events.some((e) => e.kind === 'fetched' && e.offer.month === month)).toBe(true)
    expect(enter(run, { tick: run.tick, kind: 'offer', take: true, waits: month })).toBe(false)
  }, 60_000)
  it('takes a no, and waits for nobody who is gone', () => {
    const run = closing(1), asks = standing(run, 'buyer')
    nextMonth(run)
    const { month } = run.waiting![0]!
    expect(enter(run, { tick: run.tick, kind: 'offer', take: false, waits: month })).toBe(true)
    expect(run.park.pens.some((p) => p.id === asks.pen)).toBe(true)
    expect(run.waiting).toBeUndefined()
    run.waiting = [asks]
    expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'sell', id: asks.pen } })).toBe(true)
    nextMonth(run)
    expect(run.waiting?.some((o) => o.pen === asks.pen)).not.toBe(true)
  }, 60_000)
  it('is over with its month where it asked for that month alone, and that is said', () => {
    const run = closing(1)
    standing(run, 'film')
    nextMonth(run)
    expect(run.waiting).toBeUndefined()
    expect(run.events.filter((e) => e.kind === 'offerOver').map((e) => e.offer.kind)).toEqual(['film'])
  }, 60_000)
})

describe('the closing year', () => {
  it('has one person ask about an animal of his in each month, never one of a kind twice running, and another animal at half its price beside it', () => {
    const run = closing(6, 3)
    expect(run.offered.map((o) => o.month)).toEqual([1, 2, 3, 4, 5, 6])
    for (const [i, o] of run.offered.entries()) {
      if (i) expect(o.kind).not.toBe(run.offered[i - 1]!.kind)
      expect(o.pen).toBeGreaterThanOrEqual(0)
    }
    // As long as there is somebody nobody has asked about, it is about them; but a sign and a statue are asked for where there is one.
    const free = run.offered.slice(0, 5).filter((o) => o.kind !== 'sign' && o.kind !== 'museum')
    expect(free.length).toBeGreaterThan(2)
    expect(new Set(free.map((o) => o.pen)).size).toBe(free.length)
    expect(run.sales.length).toBeGreaterThanOrEqual(4)
    for (let i = 1; i < run.sales.length; i++) expect(run.sales[i]).not.toBe(run.sales[i - 1])
  })

  it('asks for a sign or a statue only where there is one', () => {
    const run = closing(1)
    const kinds = (): Set<Offer['kind']> => { run.offered.length = 0; for (let i = 0; i < 12; i++) { const o = offerOf(run, 1); if (!o) break; run.offered.push(o) } return new Set(run.offered.map((o) => o.kind)) }
    run.park = { ...run.park, decor: [], pens: run.park.pens.map(({ look: _, ...p }) => p) }
    expect(kinds().has('sign') || kinds().has('museum')).toBe(false)
    made(run)
    expect(kinds().has('sign') && kinds().has('museum')).toBe(true)
  })

  it('sells first what there is room for, whatever was sold how often', () => {
    const run = closing(1), fits = (s: SpeciesId): boolean => penOptions({ ...run.park, cashM: 1e6 }, [s], () => 'wire', 1000, false, false).some((a) => act({ ...run.park, cashM: 1e6 }, a).ok)
    for (let i = 0; i < 6; i++) {
      const species = saleOf(run)!, others = (Object.keys(FB_SPECIES) as SpeciesId[]).filter((s) => FB_SPECIES[s].round <= run.park.round && s !== run.sales.at(-1))
      if (others.some(fits)) expect(fits(species), species).toBe(true)
      run.sales.push(species)
    }
  })

  // play-run-1, play-run-3 (2026-12-22): both said yes to a diplodocus no ground of theirs would take; day-1 (2026-12-23) tried about 25 places for his.
  it('sells one every month whatever room there is: what has no ground here goes straight into a crate, one a month', () => {
    const run = closing(1)
    run.park = { ...run.park, cashM: 1000, owner: run.park.owner.map((o) => (o < 0 ? 99 : o)), kind: run.park.kind.map((k) => (k === 0 ? 1 : k)) }
    run.flowM = 0
    const { species, priceM } = run.park.sale!, had = cashOf(run), pens = run.park.pens.length
    expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'ahead' } })).toBe(true)
    expect(had - cashOf(run)).toBeCloseTo(priceM, 6)
    expect(run.park.pens).toHaveLength(pens)
    expect(run.park.ahead).toMatchObject([{ species }])
    expect(run.park.pens.map((p) => p.name)).not.toContain(run.park.ahead![0]!.name)
    // Not a herd in an afternoon: the next comes with the next month.
    expect(run.park.sale).toBeUndefined()
    expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'ahead' } })).toBe(false)
    expect(saleOf(run)).not.toBe(species)
    expect(saleOf(run)).not.toBeNull()
  })

  it('has the next one for sale as soon as one is bought, for half its price', () => {
    const run = closing(1)
    run.park = { ...run.park, cashM: 1000 }
    run.flowM = 0
    const place = (): ReturnType<typeof penOptions>[number] | undefined => (run.park.sale ? penOptions(run.park, [run.park.sale.species], () => 'wire', 1000, false, false).find((a) => act(run.park, a).ok) : undefined)
    const first = run.park.sale!.species, a = place()!, had = cashOf(run), whole = act({ ...run.park, sale: undefined }, a)
    expect(enter(run, { tick: run.tick, kind: 'act', action: a })).toBe(true)
    expect(had - cashOf(run)).toBeCloseTo((whole.ok ? whole.priceM : NaN) - FB_SPECIES[first].priceM * (1 - RUN_OFFERS.saleShare), 6)
    // The next one is not the same again.
    expect(run.park.sale?.species).not.toBe(first)
    expect(run.park.sale).toBeDefined()
  })

  it.each(['buyer', 'company'] as const)('pays what %s said for the animal, and it goes', (kind) => {
    const run = closing(1), o = standing(run, kind), before = cashOf(run)
    expect(yes(run)).toBe(true)
    expect(cashOf(run) - before).toBeCloseTo(o.m, 6)
    expect(o.m).toBeGreaterThanOrEqual(FB_SPECIES[o.species].priceM)
    expect(run.park.pens.some((p) => p.id === o.pen)).toBe(false)
  })

  it.each(['film', 'class'] as const)('gives the rail to a %s for the month, and more come to it after', (kind) => {
    const run = closing(1), o = standing(run, kind)
    expect(yes(run)).toBe(true)
    expect(run.shut.has(o.pen)).toBe(true)
    expect(fameOf(run, o.pen)).toBe(1)
    while (run.tick < o.until + 1 && runs(run)) tickRun(run)
    expect(run.shut.has(o.pen)).toBe(false)
    expect(fameOf(run, o.pen)).toBeCloseTo(1 + RUN_OFFERS.fame[kind], 9)
    // Whoever has the same pen after them adds to it: a class after the film crew had made it fewer.
    run.offer = { ...o, kind: kind === 'film' ? 'class' : 'film', until: run.tick + 1 }
    expect(yes(run)).toBe(true)
    run.tick += 1
    expect(fameOf(run, o.pen)).toBeCloseTo(1 + RUN_OFFERS.fame.film + RUN_OFFERS.fame.class, 9)
  })
  // 17, 18 of the strangers' pictures, 2026-12-29: "a school class wants the pen without paying", and no number for the guests it is paid in.
  it('says on the yes how many more guests a month the visit brings', () => {
    const run = closing(1), more = (kind: 'film' | 'class'): number => { const o = standing(run, kind), s = sightsOf(run.park).find((x) => x.pen === o.pen)!; expect(offerView(run)!.guests! / (s.guests * RUN_OFFERS.fame[kind])).toBeCloseTo(pull(run), 0); return offerView(run)!.guests! }
    expect(more('film')).toBeGreaterThan(0)
    expect(more('class')).toBeGreaterThan(0)
    standing(run, 'buyer')
    expect(offerView(run)!.guests).toBeUndefined()
  })

  it('leaves behind the sign or the statue that was given away, for the sum named and no more', () => {
    const run = closing(1)
    made(run)
    for (const kind of ['sign', 'museum'] as const) {
      const o = standing(run, kind), before = cashOf(run), was = packingOf(run.park).animals.find((a) => a.pen === o.pen)!
      // day-5, 2026-12-26 (D199): one press, and it can be taken back until they come for it.
      expect(yes(run)).toBe(true)
      expect(run.offer?.taken).toBeDefined()
      expect(enter(run, { tick: run.tick, kind: 'offer', take: false })).toBe(true)
      expect(run.offer).toEqual(o)
      expect(yes(run)).toBe(true)
      expect(cashOf(run)).toBeCloseTo(before, 6)
      expect(packingOf(run.park).animals.find((a) => a.pen === o.pen)).toEqual(was)
      giftGoes(run)
      expect(run.offer).toBeNull()
      expect(run.offered.at(-1)).toMatchObject({ kind, taken: penById(run.park, o.pen)!.name })
      expect(cashOf(run) - before).toBeCloseTo(o.m, 6)
      const now = packingOf(run.park).animals.find((a) => a.pen === o.pen)!
      if (kind === 'sign') expect(now.look).toEqual({ ...was.look, sign: 0 })
      else expect(now.casts).toHaveLength(was.casts.length - 1)
    }
  })

  it('gives what was promised as the next question comes, and as he leaves', () => {
    for (const how of ['month', 'move'] as const) {
      const run = closing(6, 3)
      made(run)
      const o = standing(run, 'sign')
      expect(yes(run)).toBe(true)
      if (how === 'move') expect(enter(run, { tick: run.tick, kind: 'move' })).toBe(true)
      else for (let i = 0; i < DAY_TICKS && runs(run); i++) tickRun(run)
      expect(penById(run.park, o.pen)!.look!.sign).toBe(0)
    }
  })

  it('has the assistant say once what goes along, and once that he may go whenever he likes', () => {
    const run = closing(1), said: string[] = []
    for (let month = 0; month <= 8; month++) { run.move = { ...run.move!, month }; const line = packSays(run); if (line) said.push(line) }
    expect(said).toEqual([CLOSING_LINE, PACK_READY])
  })

  it('makes them restless twice as fast while people camp by a fence', () => {
    const run = closing(1)
    for (const s of ['velociraptor', 'dilophosaurus'] as const) if (!run.park.pens.some((p) => FB_SPECIES[p.species].tags.includes('hunter'))) {
      const rich = { ...settled(run), cashM: 1e6 }, out = penOptions(rich, [s], () => 'wire', 200, false, false).map((a) => act(rich, a)).find((x) => x.ok)
      if (out?.ok) run.park = out.park
    }
    const climbs = (): number => { run.unrest = new Map(); run.tick -= run.tick % STEP_TICKS; unrestTick(run); return Math.max(...run.unrest.values()) }, before = climbs()
    expect(before).toBeGreaterThan(0)
    standing(run, 'camp')
    expect(yes(run)).toBe(true)
    expect(climbs()).toBeCloseTo(2 * before, 9)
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
  // One zoo in ten whose hunter had two people is the poorer for it.
  let richer = 0
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const good = playRunning(seed, 'follower', { leaves: true }).run, poor = playRunning(seed, 'careless', { leaves: true }).run
    if (worth(good) > worth(poor)) richer++
  }
  expect(richer).toBeGreaterThanOrEqual(5)
}, 120_000)

