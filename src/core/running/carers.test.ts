/** R410: who looks after whom. day-6, 2026-12-26, on the days that ask for nothing: "21M and nothing I want." It lacked somebody who wanted something of him. */
import { describe, expect, it } from 'vitest'
import { ROSTER } from '../data/risk.ts'
import { keepZoo, openZoo } from '../keep/zooKeep.ts'
import { SPOILERS } from '../view/spoilers.ts'
import { CARERS, carerSays, carerSelf, carerTakes, wellSays } from '../view/carerWords.ts'
import { betweenAsks } from '../view/runView.ts'
import { carersAsk, sharedOut } from './carers.ts'
import { OPEN_TICKS, ofDay } from './clock.ts'
import { HURRIED, playRunning } from './play.ts'
import { cashOf, type Run } from './state.ts'
import { drawsOf } from './sights.ts'
import { enter, replay, runs, tickRun } from './step.ts'

/** A zoo on the morning they ask. */
function morning(seed = 2): Run {
  let at = -1
  const { entries } = playRunning(seed, 'optimiser', { pace: HURRIED, days: 8, onTick(run) { if (at < 0 && run.carers) at = run.tick } })
  return replay({ seed, endsAt: 3, entries: entries.filter((e) => e.tick < at), tick: at })
}
const till = (run: Run, day: number, t: number): void => { while (runs(run) && (run.park.day + 1 < day || ofDay(run.tick) < t)) tickRun(run) }

describe('the morning at the yard', () => {
  it('is the first on which nobody asks for anything, once', () => {
    const run = morning(), day = run.park.day + 1
    expect(betweenAsks(run)?.kind).toBe('none')
    expect(carersAsk(run)).toBe(true)
    expect(run.park.pens.length).toBeGreaterThanOrEqual(3)
    expect(run.park.pens.every((p) => p.carer === undefined)).toBe(true)
    till(run, day + 1, 300)
    expect(carersAsk(run)).toBe(false)
    // Settled that evening, and never asked again.
    expect(run.carers).toEqual({ on: day, over: true })
  }, 60_000)

  it('costs nothing and brings nothing, and what he chose stays when they settle the rest by the evening', () => {
    const run = morning(), left = morning(), day = run.park.day + 1, [first, second] = run.park.pens
    const had = cashOf(run), draws = drawsOf(run.park)
    for (const [pen, who] of [[first!, 2], [second!, 2]] as const) expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'carer', id: pen.id, who } })).toBe(true)
    expect(cashOf(run)).toBeCloseTo(had, 9)
    expect(drawsOf(run.park)).toBe(draws)
    for (const r of [run, left]) till(r, day, OPEN_TICKS + 1)
    expect(run.park.pens.slice(0, 2).map((p) => p.carer)).toEqual([2, 2])
    for (const r of [run, left]) expect(r.park.pens.every((p) => ROSTER[p.carer ?? -1] !== undefined)).toBe(true)
    // Left alone they do no better and no worse, to the last guest and the last dollar.
    for (const r of [run, left]) till(r, day + 1, OPEN_TICKS + 1)
    expect(cashOf(run)).toBeCloseTo(cashOf(left), 6)
    expect(run.past.map((d) => d.guests)).toEqual(left.past.map((d) => d.guests))
  }, 60_000)

  it('sends each along the lane to his own and to nobody else\'s, and a save keeps whose they are', () => {
    const run = morning(), day = run.park.day + 1
    till(run, day + 1, 75)
    // One of the afternoon before, who went to all of them, may still be on his way home.
    const own = run.keepers.filter((k) => k.who !== undefined)
    expect(own.length).toBeGreaterThan(1)
    for (const k of own) for (const r of k.route) if (r.feeds >= 0) expect(run.park.pens.find((p) => p.id === r.feeds)!.carer).toBe(k.who)
    const again = openZoo(keepZoo({ run, fight: undefined, entries: null }))!.run
    expect(again.park.pens.map((p) => p.carer)).toEqual(run.park.pens.map((p) => p.carer))
    expect(again.carers).toEqual(run.carers)
  }, 60_000)

  it('is settled among themselves in a zoo from before they had names', () => {
    const { run } = playRunning(3, 'optimiser', { pace: HURRIED })
    expect(run.stage).toBe('closing')
    run.carers = undefined
    run.park = { ...run.park, pens: run.park.pens.map(({ carer: _, ...p }) => p) }
    till(run, run.park.day + 1, OPEN_TICKS + 1)
    expect(run.park.pens.every((p) => p.carer !== undefined)).toBe(true)
    expect(carersAsk(run)).toBe(false)
  }, 60_000)
})

it('shares out as evenly as it goes, and leaves alone who has somebody', () => {
  const pens = Array.from({ length: 13 }, (_, id) => ({ id, ...(id < 4 ? { carer: 0 } : {}) })), out = sharedOut(pens, 7, 3)
  expect(out.slice(0, 4).every((p) => p.carer === 0)).toBe(true)
  const many = ROSTER.map((_, i) => out.filter((p) => p.carer === i).length)
  expect(many[0]).toBe(4)
  expect(Math.max(...many.slice(1)) - Math.min(...many.slice(1))).toBeLessThanOrEqual(1)
  expect(sharedOut(out, 7, 4)).toBe(out)
})

// The coordinating session, 2026-12-27: by day they are keepers, and that is all they are; whoever does not know the rest must notice nothing at all.
it('nothing they say by day points anywhere, and each says something of his own', () => {
  const { run } = playRunning(2, 'optimiser', { days: 5 }), pen = run.park.pens[0]!, dressed = { ...run.park, pens: run.park.pens.map((p) => ({ ...p })) }
  const all: string[] = [CARERS.there(true), CARERS.there(false), CARERS.by, CARERS.done, ...Array.from({ length: 12 }, (_, n) => CARERS.asks(n + 1))]
  for (let who = 0; who < ROSTER.length; who++) for (const species of ['stegosaurus', 'velociraptor'] as const) {
    const p = { ...pen, species, carer: who }, held = [{ pen: p.id, tick: 5000, kind: 'first' as const, met: 0 }]
    all.push(carerSelf(who, { pens: [p] }), carerTakes(who, p), ...[0, 1].flatMap((n) => [wellSays(who, n, p.name, 'wants'), wellSays(who, n, p.name, 'wanted')]))
    for (const [had, holds, evenings] of [[undefined, undefined, undefined], [undefined, held, undefined], [[{ what: 'out', on: 'zoo', when: 'Day 5' }], undefined, undefined], [undefined, undefined, [{ pen: p.id, guests: 900 }]]] as const) {
      const says = carerSays({ park: dressed, holds, evenings: evenings as never }, { ...p, ...(had ? { had: had as never } : {}) })!
      expect(says.name).toBe(ROSTER[who])
      all.push(says.text)
    }
  }
  const said = new Set(all)
  for (const text of said) {
    for (const word of [...SPOILERS, 'gun', 'radio', 'danger', 'remember', 'night shift', 'dark', 'die', 'dead', 'alive', 'station', 'guard']) if (word !== 'dark' || !text.includes('after dark')) expect(text.toLowerCase(), text).not.toMatch(new RegExp(`\\b${word}\\b`))
    expect(text.length, text).toBeLessThanOrEqual(110)
  }
  expect(said.size).toBeGreaterThan(40)
}, 60_000)
