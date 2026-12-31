/** What is set down while the clock stands is turned or taken back whole (R359). day-2, 2026-12-24: a resort turned the wrong way round, $22.4M, "my slip; cross with myself". */
import { expect, it } from 'vitest'
import { FB_SPECIES } from '../data/frontBack.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { TURNS, cellOf } from '../frontback/park.ts'
import { areaAct, landIsle, type AreaAct } from './acts.ts'
import { wishesMet } from './day.ts'
import { playIsle } from './play.ts'
import { areaOf, type Isle } from './state.ts'
import { SCENERY } from '../data/scenery.ts'
import { SH, SW } from '../frontback/pieces.ts'
import { DAY_TICKS } from '../running/clock.ts'
import { actOn, restood, startIsle, tickIsle } from './run.ts'
import { clickOf, costOf, goneOn, lastStep, numberOf, numbered, paidWith, setBy, takenBack, turnedRound, type Done, type Stood } from './undo.ts'
import { landingZoo } from './zoo.ts'

const start: Isle = { ...playIsle(3, landingZoo(3), 'sensible', 0.5).isle, cashM: 200 }
/** The first place in reading order that takes it; `turns`: and takes it another way round as well. */
function put(done: Done[], isle: Isle, make: (corner: number, turn: (typeof TURNS)[number]) => AreaAct, turns = false): Isle {
  for (let y = 0; y < 18; y++) for (let x = 0; x < 28; x++) for (const turn of TURNS) {
    const act = make(cellOf(x, y), turn), out = areaAct(isle, act)
    if (out.ok && (!turns || TURNS.some((t) => t !== turn && areaAct(isle, make(cellOf(x, y), t)).ok))) { done.push({ act, before: isle }); return out.isle }
  }
  throw new Error('no place for it')
}
const site = (isle: Isle) => areaOf(isle, 'landing')!.site

it('a resort among other clicks goes and leaves the rest as they are, each under its own number', () => {
  const done: Done[] = []
  const resort = put(done, start, (corner, turn) => ({ do: 'resort', area: 'landing', corner, turn })), id = setBy(done[0]!)!.id
  const kind = (Object.keys(FB_SPECIES) as SpeciesId[]).find((s) => FB_SPECIES[s].side <= 3)!
  const both = put(done, resort, (corner, turn) => ({ do: 'site', area: 'landing', action: { type: 'pen', species: kind, corner, turn, fence: 'wire' } })), pen = site(both).pens.at(-1)!
  // He opened its card and gave it a coat, which are clicks too.
  const paint: AreaAct = { do: 'site', area: 'landing', action: { type: 'paint', id: pen.id, coat: 'azure' } }, painted = areaAct(both, paint)
  if (painted.ok) done.push({ act: paint, before: both })

  const without = takenBack(done, clickOf(done, 'landing', id), 5)!
  expect(areaOf(without.isle, 'landing')!.resorts).toHaveLength(areaOf(start, 'landing')!.resorts.length)
  expect(site(without.isle).pens.at(-1)).toMatchObject({ id: pen.id, name: pen.name, species: kind })
  expect(without.done).toHaveLength(done.length - 1)
  // The pen went next: its coat goes with it, and nothing was paid for any of it.
  const bare = takenBack(without.done, clickOf(without.done, 'landing', pen.id), 5)!
  expect(bare.done).toHaveLength(0)
  expect(bare.isle.cashM).toBeCloseTo(start.cashM, 6)
  expect(site(bare.isle).pens).toHaveLength(site(start).pens.length)
})

// Seen on the page, 2026-12-26 (beside day-5's D212): the card under the list went with the press on somebody in the list and was back at once, since finding one never looked at is a click as well; the list moved twice.
it('is the same setting down after a look at somebody else and as the clock goes on, and another once it is turned', () => {
  const done: Done[] = [], isle = put(done, start, (corner, turn) => ({ do: 'resort', area: 'landing', corner, turn }), true), one = numberOf(done[0]!), id = setBy(done[0]!)!.id
  const look: AreaAct = { do: 'site', area: 'landing', action: { type: 'look', id: site(start).pens[0]!.id } }
  done.push({ act: look, before: isle })
  const later = goneOn({ tick: 5, clicks: done, isle }, { ...isle, cashM: isle.cashM + 1 }, 6)!.clicks
  expect([numberOf(done[clickOf(done, 'landing', id)]!), numberOf(later[clickOf(later, 'landing', id)]!)]).toEqual([one, one])
  expect(numberOf(done[1]!)).not.toBe(one)
  expect(numberOf(turnedRound(done, 0, 5)!.done[0]!)).not.toBe(one)
})

it('turned where it stands it costs what it would have cost so from the first', () => {
  const done: Done[] = [], isle = put(done, start, (corner, turn) => ({ do: 'resort', area: 'landing', corner, turn }), true), was = setBy(done[0]!)!
  const out = turnedRound(done, 0, 5)!, now = setBy(out.done[0]!)!, again = areaAct(start, out.done[0]!.act)
  expect(now.id).toBe(was.id)
  expect(now.turn).not.toBe(was.turn)
  // With what the hotel's manager pays for quiet beds, whichever way they look.
  expect(again.ok && out.isle.cashM).toBeCloseTo(again.ok ? wishesMet(again.isle, 5).isle.cashM : 0, 6)
  expect(areaOf(isle, 'landing')!.resorts.at(-1)!.corner).toBe(areaOf(out.isle, 'landing')!.resorts.at(-1)!.corner)
})

/** day-7, 2026-12-27 (D393): "'Take it back, −$1.6M' for one's own grown animal costs money." It had stood where the groom wanted one, who had paid $6M for it. */
it('knows what a click brought besides its price, which goes back with it, whatever was done since', () => {
  // The hotel's manager wants beds out of the planes' noise, and there are none yet.
  const first: Isle = { ...landIsle(3, landingZoo(3)), cashM: 200 }, asks: Isle = { ...first, order: { ...first.order, landing: ['quietBeds'] } }
  const paying = Array.from({ length: 28 * 18 }, (_, i) => cellOf(i % 28, Math.floor(i / 28))).flatMap((corner) => TURNS.map((turn): AreaAct => ({ do: 'resort', area: 'landing', corner, turn }))).find((act) => { const out = areaAct(asks, act); return out.ok && wishesMet(out.isle, 5).isle.cashM > out.isle.cashM + 1 })!
  const r = startIsle(asks), bare = areaAct(asks, paying)
  expect(actOn(r, paying).ok).toBe(true)
  const paid = r.isle.cashM - (bare.ok ? bare.isle.cashM : 0), clicks: Done[] = [{ act: paying, before: asks }], stood: Stood = { tick: 5, clicks, isle: r.isle }
  expect(paid).toBeGreaterThan(1)
  expect(paidWith(stood, 0)).toBeCloseTo(paid, 6)
  // The price comes back, and what it brought goes.
  expect(takenBack(clicks, 0, 5)!.isle.cashM - r.isle.cashM).toBeCloseTo((bare.ok ? bare.priceM : 0) - paid, 6)
  const more = [...clicks], pen = put(more, r.isle, (corner, turn) => ({ do: 'site', area: 'landing', action: { type: 'pen', species: 'gallimimus', corner, turn, fence: 'wire' } })), on = goneOn({ tick: 5, clicks: more, isle: pen }, { ...pen, cashM: pen.cashM + 3 }, 9)!
  expect([paidWith(on, 0), paidWith(on, 1)].map((m) => Math.round(m * 1000))).toEqual([Math.round(paid * 1000), 0])
})

/** day-4, 2026-12-26 (D137): "clicked before I read", $9.7M; a ride just built could be taken back for some seconds with the clock on, and nothing else could. */
it('is still taken back whole after the clock has gone on, with the money of that time kept; and not in another month', () => {
  const done: Done[] = [], after = put(done, start, (corner, turn) => ({ do: 'resort', area: 'landing', corner, turn })), stood = { tick: 100, clicks: done, isle: after }
  const later: Isle = { ...after, cashM: after.cashM + 1.5, guests: after.guests + 2 }, on = goneOn(stood, later, 160)!
  expect(on).toMatchObject({ tick: 160, isle: later })
  const back = takenBack(on.clicks, 0, 160)!.isle
  expect(back.cashM).toBeCloseTo(start.cashM + 1.5, 6)
  expect(back.guests).toBe(later.guests)
  expect(areaOf(back, 'landing')!.resorts).toHaveLength(areaOf(start, 'landing')!.resorts.length)
  expect(goneOn(stood, { ...later, day: later.day + 1 }, 160)).toBeNull()
})

// day-6, 2026-12-27 (D319): "took fountains for lamps, and Z takes back only one step now: 4.8M".
it('Z goes back over the whole month, past the letters, the planes and the young of it, a step each press', () => {
  const r = startIsle({ ...start, cashM: 300 })
  let done: Stood | null = null
  const does = (make: (isle: Isle) => AreaAct): void => {
    const act = make(r.isle), before = r.isle, clicks = done ? goneOn(done, before, r.tick)?.clicks ?? [] : []
    if (!actOn(r, act).ok) throw new Error(act.do)
    done = { tick: r.tick, clicks: [...clicks, { act, before }], isle: r.isle }
  }
  const laid = (kind: 'fountain' | 'lamp') => (isle: Isle): AreaAct => { const list: Done[] = []; for (let spot = 0; spot < SW * SH; spot++) { const act: AreaAct = { do: 'site', area: 'landing', action: { type: 'decor', take: [], put: [{ kind, spot, turn: 'south', look: 0, ink: 0 }] } }; if (areaAct(isle, act).ok) { list.push({ act, before: isle }); return act } } throw new Error('no ground') }
  const decor = (): number => site(r.isle).decor?.length ?? 0, had = decor(), resorts = areaOf(r.isle, 'landing')!.resorts.length, hours = (): void => { for (let i = 0; i < DAY_TICKS / 24; i++) tickIsle(r) }
  for (let i = 0; i < 5; i++) { does(laid('fountain')); hours() }
  does((isle) => { const list: Done[] = []; put(list, isle, (corner, turn) => ({ do: 'resort', area: 'landing', corner, turn })); return list[0]!.act })
  hours()
  // A look at an animal, and what the page does by itself, are no steps.
  does(() => ({ do: 'site', area: 'landing', action: { type: 'look', id: site(r.isle).pens[0]!.id } }))
  hours()
  expect(r.isle.day).toBe(start.day)
  const spent = (): number => r.isle.cashM - r.inM + r.outM, all = spent()
  const back = (): Done => {
    const s = goneOn(done!, r.isle, r.tick)!, i = lastStep(s.clicks), out = takenBack(s.clicks, i, r.tick)!, isle = numbered(out.isle, r.isle)
    restood(r, isle)
    done = { tick: r.tick, clicks: out.done, isle }
    return s.clicks[i]!
  }
  expect(back().act.do).toBe('resort')
  expect(areaOf(r.isle, 'landing')!.resorts).toHaveLength(resorts)
  for (let n = 4; n >= 0; n--) { hours(); expect(back().act.do).toBe('site'); expect(decor()).toBe(had + n) }
  expect(goneOn(done!, r.isle, r.tick) === null || lastStep(done!.clicks) === -1).toBe(true)
  expect(spent()).toBeGreaterThan(all + 5 * SCENERY.fountain.priceM)
})

// The fifth jobs, 2026-12-30 (c 66): a path pulled far took $6.4M, and Z took back whatever had been done before it.
it('a path he pulled is a step like any other, and goes back for its price', () => {
  const free = (c: number): boolean => areaAct(start, { do: 'site', area: 'landing', action: { type: 'walk', put: [c], take: [] } }).ok, cell = Array.from({ length: 540 }, (_, c) => c).find(free)!
  const act: AreaAct = { do: 'site', area: 'landing', action: { type: 'walk', put: [cell], take: [] } }, out = areaAct(start, act)
  if (!out.ok) throw new Error('no path')
  const done: Done[] = [{ act, before: start }]
  expect(lastStep(done)).toBe(0)
  const stood: Stood = { tick: 0, clicks: done, isle: out.isle }
  expect(costOf(stood, 0)).toBeCloseTo(out.priceM, 6)
  // A goal that it meets pays at the same press: it has cost what it cost.
  expect(costOf({ ...stood, isle: { ...out.isle, cashM: out.isle.cashM + 6 } }, 0)).toBeCloseTo(out.priceM, 6)
  expect(takenBack(done, 0, 0)!.isle.cashM).toBeCloseTo(start.cashM, 6)
})

// "Fence all: $7.0M", and "Undo +$1.0M" beside it (seven newcomers, 2026-12-31): one press is one step, whatever it buys.
it('all that one press bought goes back with it, to the cent, also after the clock has gone on; and the click before it stays', () => {
  const isle: Isle = { ...start, cashM: 200 }, wires = site(isle).pens.filter((p) => p.fence === 'wire'), done: Done[] = []
  expect(wires.length).toBeGreaterThan(1)
  let now = isle
  const does = (act: AreaAct, same = false): void => { const out = areaAct(now, act); if (!out.ok) throw new Error(out.refusal.code); done.push({ act, before: now, ...(same ? { with: true as const } : {}) }); now = out.isle }
  does({ do: 'site', area: 'landing', action: { type: 'rename', id: wires[0]!.id, name: 'Fern' } })
  const named = now
  for (const [i, p] of wires.entries()) does({ do: 'site', area: 'landing', action: { type: 'fence', id: p.id, fence: 'electric' } }, i > 0)
  const stood: Stood = { tick: 5, clicks: done, isle: now }, i = lastStep(done)
  expect(costOf(stood, i)).toBeCloseTo(named.cashM - now.cashM, 9)
  const back = takenBack(done, i, 5)!
  expect(back.done).toHaveLength(1)
  expect(back.isle.cashM).toBeCloseTo(named.cashM, 9)
  expect(site(back.isle).pens).toEqual(site(named).pens)
  const later = goneOn(stood, { ...now, cashM: now.cashM + 3 }, 6)!, then = takenBack(later.clicks, lastStep(later.clicks), 6)!
  expect(then.isle.cashM).toBeCloseTo(named.cashM + 3, 9)
  expect(site(then.isle).pens).toEqual(site(named).pens)
})
