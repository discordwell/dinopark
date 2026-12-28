/**
 * What the running zoo promises, prices and names is so (R259, R283, R284). Each of these was told falsely to two fresh players on
 * 2026-12-22 (play-run-2, play-run-3), or, in the last, never came.
 */
import { describe, expect, it } from 'vitest'
import { UNREST } from '../data/breaks.ts'
import { RUN_CLOCK } from '../data/running.ts'
import { act, type Action } from '../frontback/actions.ts'
import { preview } from '../frontback/hand.ts'
import { penOptions } from '../frontback/players.ts'
import { shownPalette } from '../view/fbView.ts'
import { aimAt, lineDoes, lineGain, lineSays, readDrawn } from '../view/lineView.ts'
import { postFault, stationNearest } from '../frontback/lineAct.ts'
import { lineUpkeepM } from '../frontback/rides.ts'
import { billRows, handSays, shortOf, threatView } from '../view/runView.ts'
import { drawsOf } from './sights.ts'
import { BACK_HOME, WITH_THE_POST } from '../view/runWords.ts'
import { MONTH_TICKS, isLast } from './clock.ts'
import { readLine } from '../frontback/line.ts'
import { billsOf } from './keepers.ts'
import { createRng } from '../rng.ts'
import { LINE_BUILDER } from './lineBuilders.ts'
import { nextNow } from './escapes.ts'
import { struck } from '../view/nearFit.ts'
import { stirsOf } from './unrest.ts'
import { HURRIED, PERSON, playRunning } from './play.ts'
import { askOf, setPark, settled } from './rounds.ts'
import { enter, runs, startRun, tickRun } from './step.ts'
import { cashOf, type Run } from './state.ts'

describe('a party’s money', () => {
  // play-run-3, step 396: "The investors' promised 26M was never paid, though the first two rewards came the next morning."
  it('is what its letter said, and comes with the next post once its ask is met, the last party’s too', () => {
    const promised: number[] = [], came: number[] = []
    let before = 0, told = 0
    const hear = (run: Run): void => {
      const fresh = run.told > told ? run.events.slice(told - run.told) : []
      told = run.told
      for (const e of fresh) if (e.kind === 'letter') promised.push(e.grantM)
      if (fresh.some((e) => e.kind === 'party')) came.push(cashOf(run) - before)
      before = cashOf(run)
    }
    const { run } = playRunning(2, 'optimiser', { onTick: hear })
    expect(run.stage).toBe('closing')
    expect(run.park.record.map((r) => r.met && !r.bridged)).toEqual([true, true, true])
    expect(came).toHaveLength(3)
    // Beside what that tick brings and costs.
    came.forEach((m, i) => expect(m).toBeCloseTo(promised[i]!, 0))
  }, 60_000)
})

describe('an animal at half its price', () => {
  /** A zoo in the closing year with DinoTopia's animal for sale, room for it, and `spareM` more than it costs in its place. */
  const onSale = (spareM: number): { run: Run; place: Extract<Action, { type: 'pen' }>; billM: number } => {
    const { run } = playRunning(2, 'optimiser')
    run.escape = null
    for (let i = 0; i < 2 * MONTH_TICKS && runs(run) && !run.park.sale; i++) { tickRun(run); run.escape = null }
    expect(run.park.sale).toBeDefined()
    for (const p of run.park.pens.slice(0, 3)) enter(run, { tick: run.tick, kind: 'act', action: { type: 'sell', id: p.id } })
    run.park = { ...run.park, cashM: 500 }
    run.flowM = 0
    // Where the way to it takes up nothing that pays the animal back in part.
    const place = penOptions(run.park, [run.park.sale!.species], () => 'wire', 40, false, false).find((a): a is Extract<Action, { type: 'pen' }> => { const out = a.type === 'pen' && act(run.park, a); return out && out.ok && out.priceM >= run.park.sale!.priceM })!
    const whole = act(run.park, place)
    const billM = whole.ok ? whole.priceM : NaN
    run.park = { ...run.park, cashM: billM + spareM }
    return { run, place, billM }
  }
  const inHand = (run: Run, place: Extract<Action, { type: 'pen' }>): string[] =>
    handSays(run, settled(run), { corner: place.corner, side: 4, turn: place.turn, held: { kind: 'part', part: { type: 'pen', species: place.species, fence: 'wire' } }, preview: preview(settled(run), place) }).map((l) => l.text)

  // play-run-2, step 451: "The card on the ground said $18.6M in all, I had $15.2M, yet the ground was lit. I clicked and paid $10.6M."
  it('says in the hand what the click then takes', () => {
    const { run, place, billM } = onSale(1)
    expect(inHand(run, place)[0]).toContain(`Costs $${billM.toFixed(1)}M`)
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
    expect(tile.priceM).toBeCloseTo(run.park.sale!.priceM, 6)
    expect(tile.affordable).toBe(true)
  }, 60_000)
})

// zoo-1, zoo-2, zoo-3: $2M to $3.4M went as the second letter was opened, and $0.2M to $1M every morning, with nothing said (R327).
it('lets no money go between two clicks that did not stand on the screen before it went', () => {
  let fell = 0
  for (const [seed, player] of [[2, 'careful'], [3, 'careless']] as const) {
    const { entries } = playRunning(seed, player, { leaves: true, lines: 'good' })
    const run = startRun({ seed, endsAt: 3 })
    for (const e of entries) {
      while (run.tick < e.tick && runs(run)) {
        const had = cashOf(run), told = run.told, shown = billRows(run).reduce((n, r) => n + r.m, 0)
        tickRun(run)
        const came = run.events.slice(run.events.length - (run.told - told)).reduce((n, x) => n + (x.kind === 'pay' || x.kind === 'party' ? x.m : 0), 0)
        const gone = had + came - cashOf(run)
        if (gone > 1e-6) fell++
        expect(gone).toBeLessThanOrEqual(shown + 1e-6)
      }
      const had = cashOf(run)
      enter(run, e)
      // What land cost comes back with the last letter, and is told.
      const back = run.events.reduce((n, x) => n + (x.kind === 'landBack' && x.tick === run.tick ? x.m : 0), 0)
      if (e.kind === 'open') expect(cashOf(run)).toBeCloseTo(had + back, 6)
    }
  }
  expect(fell).toBeGreaterThan(10)
}, 120_000)

// zoo-1, step 274: drawn at View 4.3 it rode at 3.6. The stations' trees and paths were not in what the hand read.
it('reads a gondola in the hand as it will ride', () => {
  let looked = 0
  for (const seed of [2, 4, 6, 7]) for (const days of [3, 5]) {
    const { run } = playRunning(seed, 'optimiser', { days }), park = { ...run.park, cashM: 60 }
    for (const builder of ['good', 'careless'] as const) {
      const a = LINE_BUILDER[builder](park, createRng(seed).fork('x'), 30)
      if (a?.type !== 'line' || a.do !== 'lay') continue
      const out = act(park, a)
      if (!out.ok) continue
      looked++
      expect(readDrawn(park, a.posts, a.ring)!.view).toBe(readLine(out.park, out.park.lines!.at(-1)!).view)
    }
  }
  expect(looked).toBeGreaterThan(8)
}, 120_000)

// play-run-3, step 107: "The path said 157 guests this way today, and the top said 90."
it('counts nobody twice on a path, on the way there and on the way back', () => {
  const { run } = playRunning(3, 'follower', { days: 3 })
  while (!isLast(run.tick)) tickRun(run)
  expect(run.today.guests).toBeGreaterThan(100)
  expect(Math.max(...run.passed)).toBeLessThanOrEqual(run.today.guests)
}, 60_000)

// day-2: $14M of land bought, and the Ministry's letter the day after.
it('gives back what land cost that was bought in the last days before the zoo is closed', () => {
  let had = NaN, told = 0
  const { run } = playRunning(2, 'optimiser', { post: 'waits', onTick(r) {
    if (r.sealed && r.sealed.round >= 3 && r.park.bought < 2 && !(had >= 0)) {
      setPark(r, settled(r, { cashM: 60 }))
      while (r.park.bought < 2) expect(enter(r, { tick: r.tick, kind: 'act', action: { type: 'land' } })).toBe(true)
      had = cashOf(r)
    }
    for (const e of r.events) if (e.kind === 'landBack' && e.tick === r.tick) told = e.m
  } })
  expect(run.stage).toBe('closing')
  expect(had).toBeLessThan(60)
  // And what he had bought himself in the days before it.
  expect(told).toBeGreaterThanOrEqual(60 - had - 1e-6)
  // The land stays his, and that is what is said: "they sold my yellow strip behind my back" (day-7, D332).
  expect(run.park.bought).toBe(2)
  expect(WITH_THE_POST.land(told).for).not.toMatch(/\bsale\b|sold|through yet/i)
  expect(WITH_THE_POST.land(told).for).toContain('the land stays yours')
}, 60_000)

// 2026-12-28: "Moss got away" stood for both. In the zoo it never comes back; on the island it can be found again.
it('says after an escape who is home, who died, and of one that got away whether it can be found', () => {
  const home = { pen: 1, billM: 0.15, rounds: 'stun', team: 1, killed: 0, kind: 'first', rain: false, seconds: 40, menHurt: 0, animals: [{ pen: 1, name: 'Moss', fate: 'home', hurt: false }] } as const
  const gone = { ...home, animals: [{ ...home.animals[0], fate: 'gone' }] } as const
  expect(BACK_HOME(home)).toBe('Moss is home.')
  expect(BACK_HOME(gone, [], true)).toBe('Moss escaped for good.')
  expect(BACK_HOME(gone)).toBe('Moss is missing.')
  expect(BACK_HOME({ ...home, killed: 1 })).toBe('Moss is home. 1 guest died: fewer guests for months.')
  expect(BACK_HOME({ ...home, killed: 4, menHurt: 2 })).toBe('Moss is home. 4 guests died: fewer guests for months. 2 guards hurt.')
})

// zoo-3, step 687: Clover was named, "only wire holds it", and wired; Juniper came. Day-1 and breeds-4 wired the one that was named, and it got out all the same.
it('promises of the fence it speaks of what that fence then does: the one named takes twice as long', () => {
  let told = 0
  for (const seed of [1, 2, 3, 4, 5, 6]) for (const days of [8, 12]) {
    const { run } = playRunning(seed, 'follower', { days }), t = threatView(run)
    // Of one that goes alone.
    if (!t?.says.includes('An electric fence holds twice as long') || t.pens.length !== 1 || !run.met.length) continue
    const height = (): number => stirsOf(run.park).find((s) => s.pen === t.pen)!.top, was = height()
    run.park = { ...run.park, cashM: 50 }
    run.flowM = 0
    expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id: t.pen!, fence: 'electric' } })).toBe(true)
    expect(height()).toBe(2 * was)
    expect(nextNow(run)!.pens[0] !== t.pen || nextNow(run)!.months > 1).toBe(true)
    told++
  }
  expect(told).toBeGreaterThan(1)
}, 120_000)

// zoo-3: an electric fence for a pen that lay broken took its mending from $1.4M to $2.0M.
it('asks no more for a mend because of a fence bought since', () => {
  const { run } = playRunning(2, 'optimiser', { days: 5 }), pen = run.park.pens.find((p) => p.fence === 'wire')!
  const broken = { ...run.park, broken: [pen.id], cashM: 50 }, wired = act(broken, { type: 'fence', id: pen.id, fence: 'electric' })
  const priceOf = (p: typeof broken): number => { const out = act(p, { type: 'mend', id: pen.id }); return out.ok ? out.priceM : NaN }
  expect(wired.ok && priceOf({ ...wired.park, broken: [pen.id], cashM: 50 })).toBeCloseTo(priceOf(broken), 9)
}, 60_000)

describe('the small escapes', () => {
  // play-run-2 and play-run-3: THREAT had named Basil, Juniper or Fennel; Bramble and Moss got out.
  it('are of the animal THREAT named the tick before', () => {
    let looked = 0
    for (const seed of [1, 2, 3]) {
      let named: number | null = null, met = 0, of: Run['park'] | null = null
      playRunning(seed, 'optimiser', {
        leaves: true, pace: HURRIED,
        onTick(run) {
          if (run.met.length > met) {
            met = run.met.length
            // Something he builds in the very tick changes who is likeliest, and THREAT with it.
            if (run.park === of) { looked++; expect(run.escape!.case.pens[0]).toBe(named) }
          }
          if (!run.escape) { named = threatView(run)?.pen ?? null; of = run.park }
        },
      })
    }
    expect(looked).toBeGreaterThan(3)
  }, 300_000)

  // play-run-2: "I left Bramble and the second Velociraptor without a fence on purpose. Nothing came. That was a pity."
  it('come once at least before the zoo can be left, however fast it is run, and never twice within a month', () => {
    for (const seed of [1, 2, 3, 4]) {
      const fast = playRunning(seed, 'follower', { leaves: { builds: false, lobby: true, takes: () => true, buys: true, goodbye: false, stays: 0 }, pace: HURRIED })
      expect(fast.run.met.length).toBeGreaterThanOrEqual(1)
      expect(fast.run.met[0]).toBe('first')
      const slow = playRunning(seed, 'follower', { leaves: true, pace: PERSON }).escapes
      for (let i = 1; i < slow.length; i++) expect(slow[i]!.at - slow[i - 1]!.at).toBeGreaterThanOrEqual((UNREST.rests * MONTH_TICKS) / RUN_CLOCK.ticksASecond)
    }
  }, 240_000)
})

// co-new-2, steps 309 to 325: "No room for a station here", about eight times, and never what was in the way.
it('says what is in the way of a station wherever it refuses one, and has the nearest ground that takes one', () => {
  const none = { posts: [], next: 'station', of: null } as unknown as Parameters<typeof aimAt>[1]
  let refused = 0
  for (const seed of [2, 5]) {
    const park = { ...playRunning(seed, 'optimiser', { days: 6, answers: 'closed' }).run.park, cashM: 60 }
    for (let y = 1; y < 29; y += 3) for (let x = 1; x < 29; x += 3) {
      const at = { x: x + 0.5, y: y + 0.5 }, aim = aimAt(park, none, at)
      if (!aim?.fault) continue
      refused++
      const [row] = lineSays(park, none, aim, null, null, { guests: 0, loses: [] }, 60)
      expect(row!.text).not.toMatch(/^No room/)
      // What it is has no name here: it is red on the ground (2026-12-28).
      if (row!.text.startsWith('Something')) expect(struck(park, aim.fault).length).toBeGreaterThan(0)
      expect(row!.text).toMatch(/gold squares/)
      const near = stationNearest(park, at)!
      expect(postFault(park, near.post)).toBeNull()
    }
  }
  expect(refused).toBeGreaterThan(5)
})

/** What the ground a line takes costs by itself (a tree that hid a lane): the hand counts it, the line's own gain does not. */
const GROUND = 20

// co-new-2: food and wages went from $200K to $920K with the gondola, and nothing said so before it was bought nor after.
it('names the rides in the bill they are in, and says what one costs by the month before it is paid for', () => {
  let billed = 0
  for (const seed of [1, 4, 6]) {
    const { run } = playRunning(seed, 'optimiser', { days: 6, answers: 'closed' }), park = { ...run.park, cashM: 60 }
    const a = LINE_BUILDER.good(park, createRng(seed).fork('x'), 30)
    if (a?.type !== 'line' || a.do !== 'lay') continue
    const out = act(park, { ...a, set: { open: true } })
    if (!out.ok) continue
    const line = out.park.lines!.at(-1)!
    const before = billsOf(park), after = billsOf(out.park)
    expect(before.ridesM > 0).toBe(park.lines?.some((l) => l.open) ?? false)
    expect(after.ridesM - before.ridesM).toBeCloseTo(lineUpkeepM(line.cabins), 6)
    const says = (p: typeof park): string => billRows({ ...run, park: p }).map((r) => r.what).join(' ')
    expect(says(out.park)).toMatch(/ride/i)
    // And the guests its card then counts are those the hand had promised: +79 before the click had read 41 after it.
    const does = lineDoes(park, a.posts, a.ring)
    if (!does.loses.length) expect(Math.abs(lineGain(out.park, line) - does.guests)).toBeLessThanOrEqual(GROUND)
    billed++
  }
  expect(billed).toBeGreaterThan(0)
})

// Played by hand, 2026-12-23: the morning after five guests were hurt he said "That should do. Now let them come", and 719 came of the 1040 asked.
it('does not say that it will do on a day the talk of the hurt keeps them away', () => {
  let looked = 0
  for (const [seed, days] of [2, 3, 4, 5].flatMap((s) => [3, 4, 5].map((d) => [s, d] as const))) {
    const { run } = playRunning(seed, 'follower', { days, answers: 'closed' }), ask = askOf(run), draws = drawsOf(run.park)
    if (ask === null || draws < ask || draws * 0.7 >= ask) continue
    looked++
    const morning: Run = { ...run, talk: { share: -0.3, from: run.tick, ticks: 2 * MONTH_TICKS, pen: run.park.pens[0]!.id, name: 'Bramble' }, today: { ...run.today, guests: 0 } }
    expect(shortOf(morning, null)).toMatch(/Bramble/)
  }
  expect(looked).toBeGreaterThan(0)
})
