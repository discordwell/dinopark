/** What is set down while the clock stands is turned or taken back whole (R359). day-2, 2026-12-24: a resort turned the wrong way round, $22.4M, "my slip; cross with myself". */
import { expect, it } from 'vitest'
import { FB_SPECIES } from '../data/frontBack.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { TURNS, cellOf } from '../frontback/park.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { wishesMet } from './day.ts'
import { playIsle } from './play.ts'
import { areaOf, type Isle } from './state.ts'
import { clickOf, goneOn, numberOf, setBy, takenBack, turnedRound, type Done } from './undo.ts'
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

  const without = takenBack(done, clickOf(done, 'landing', id))!
  expect(areaOf(without.isle, 'landing')!.resorts).toHaveLength(areaOf(start, 'landing')!.resorts.length)
  expect(site(without.isle).pens.at(-1)).toMatchObject({ id: pen.id, name: pen.name, species: kind })
  expect(without.done).toHaveLength(done.length - 1)
  // The pen went next: its coat goes with it, and nothing was paid for any of it.
  const bare = takenBack(without.done, clickOf(without.done, 'landing', pen.id))!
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
  expect(numberOf(turnedRound(done, 0)!.done[0]!)).not.toBe(one)
})

it('turned where it stands it costs what it would have cost so from the first', () => {
  const done: Done[] = [], isle = put(done, start, (corner, turn) => ({ do: 'resort', area: 'landing', corner, turn }), true), was = setBy(done[0]!)!
  const out = turnedRound(done, 0)!, now = setBy(out.done[0]!)!, again = areaAct(start, out.done[0]!.act)
  expect(now.id).toBe(was.id)
  expect(now.turn).not.toBe(was.turn)
  // With what the hotel's manager pays for quiet beds, whichever way they look.
  expect(again.ok && out.isle.cashM).toBeCloseTo(again.ok ? wishesMet(again.isle).isle.cashM : 0, 6)
  expect(areaOf(isle, 'landing')!.resorts.at(-1)!.corner).toBe(areaOf(out.isle, 'landing')!.resorts.at(-1)!.corner)
})

/** day-4, 2026-12-26 (D137): "clicked before I read", $9.7M; a ride just built could be taken back for some seconds with the clock on, and nothing else could. */
it('is still taken back whole after the clock has gone on a little, with the money of those moments kept; and not once more has happened', () => {
  const done: Done[] = [], after = put(done, start, (corner, turn) => ({ do: 'resort', area: 'landing', corner, turn })), stood = { tick: 100, clicks: done, isle: after }
  const later: Isle = { ...after, cashM: after.cashM + 1.5, guests: after.guests + 2 }, on = goneOn(stood, later, 160)!
  expect(on).toMatchObject({ tick: 160, isle: later })
  const back = takenBack(on.clicks, 0)!.isle
  expect(back.cashM).toBeCloseTo(start.cashM + 1.5, 6)
  expect(back.guests).toBe(later.guests)
  expect(areaOf(back, 'landing')!.resorts).toHaveLength(areaOf(start, 'landing')!.resorts.length)
  expect(goneOn(stood, { ...later, day: later.day + 1 }, 160)).toBeNull()
  // The young that grow meanwhile go on growing; anything else in an area ends it.
  const other = later.areas.find((a) => a.brood) ?? null
  if (other) expect(goneOn(stood, { ...later, areas: later.areas.map((a) => (a === other ? { ...a, brood: { ...a.brood! } } : a)) }, 160)).not.toBeNull()
  expect(goneOn(stood, { ...later, areas: later.areas.map((a) => ({ ...a, resorts: [...a.resorts] })) }, 160)).toBeNull()
})
