/** What is set down while the clock stands is turned or taken back whole (R359). day-2, 2026-12-24: a resort turned the wrong way round, $22.4M, "my slip; cross with myself". */
import { expect, it } from 'vitest'
import { FB_SPECIES } from '../data/frontBack.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { TURNS, cellOf } from '../frontback/park.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { wishesMet } from './day.ts'
import { playIsle } from './play.ts'
import { areaOf, type Isle } from './state.ts'
import { clickOf, setBy, takenBack, turnedRound, type Done } from './undo.ts'
import { landingZoo } from './zoo.ts'

const start: Isle = { ...playIsle(3, landingZoo(3), 'sensible', 0.5).isle, cashM: 200 }
/** The first place in reading order that takes it. */
function put(done: Done[], isle: Isle, make: (corner: number, turn: (typeof TURNS)[number]) => AreaAct): Isle {
  for (let y = 0; y < 18; y++) for (let x = 0; x < 28; x++) for (const turn of TURNS) {
    const act = make(cellOf(x, y), turn), out = areaAct(isle, act)
    if (out.ok) { done.push({ act, before: isle }); return out.isle }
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

it('turned where it stands it costs what it would have cost so from the first', () => {
  const done: Done[] = [], isle = put(done, start, (corner, turn) => ({ do: 'resort', area: 'landing', corner, turn })), was = setBy(done[0]!)!
  const out = turnedRound(done, 0)!, now = setBy(out.done[0]!)!, again = areaAct(start, out.done[0]!.act)
  expect(now.id).toBe(was.id)
  expect(now.turn).not.toBe(was.turn)
  // With what the hotel's manager pays for quiet beds, whichever way they look.
  expect(again.ok && out.isle.cashM).toBeCloseTo(again.ok ? wishesMet(again.isle).isle.cashM : 0, 6)
  expect(areaOf(isle, 'landing')!.resorts.at(-1)!.corner).toBe(areaOf(out.isle, 'landing')!.resorts.at(-1)!.corner)
})
