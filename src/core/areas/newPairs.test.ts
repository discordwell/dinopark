/** 2026-12-29: of five strangers one was to start a new breeding pair, and could not: nothing said which two of his would breed, nor that they have to see each other, nor that there was no ground by the one he had chosen. */
import { expect, it } from 'vitest'
import { areaAct, type AreaAct } from './acts.ts'
import { isFamily } from './bred.ts'
import { HATCHERY } from '../data/areas.ts'
import { ownedOf } from './bred.ts'
import { byMate, hasNest, loneOf, newPairsOf, takenUp, type NewPair } from './newPairs.ts'
import { laying, placeFor } from './places.ts'
import { playIsle } from './play.ts'
import { readIsle } from './reading.ts'
import { type Isle } from './state.ts'
import { landingZoo } from './zoo.ts'
import { firstWith } from '../testing/isleWith.ts'
import { twoOn } from '../testing/nursery.ts'

const RICH = 1e5
const does = (isle: Isle, act: AreaAct): Isle => { const out = areaAct(isle, act); if (!out.ok) throw new Error(`${act.do}: ${JSON.stringify(out.refusal)}`); return out.isle }
const lays = (isle: Isle): number => { const read = readIsle(isle); return read.areas.reduce((n, a) => n + laying(read, a.area.id), 0) }
/** What the player does with a row of the list: whoever goes is in his hand, and he sets it down where the hand says, what makes room for it first. */
function done(isle: Isle, p: NewPair): Isle {
  if (!p.goes.length) {
    const nursery = placeFor(isle, p.area, { part: { nursery: true }, ignore: -1, act: (area, corner, turn) => ({ do: 'nursery', area, corner, turn }) }).best!
    return does(isle, { do: 'nursery', area: p.area, corner: nursery.corner, turn: nursery.turn })
  }
  const [who] = p.goes, up = takenUp(isle, who!, p.area)!, mate = p.two[0]!.who!
  const found = placeFor(up.isle, p.area, byMate(up.hand, mate)), made = p.makes ? does(up.isle, found.makes!.act) : up.isle, at = p.makes ? found.makes!.then : found.best!
  return does(made, up.hand.act(p.area, at.corner, at.turn))
}

it('names pairs of his that lay once it is done as it says, for what it says, on islands as he has them', () => {
  const kinds = { nursery: 0, one: 0, room: 0, both: 0, buys: 0 }, from = [3, 4, 19, 23]
  // Four islands on which there is a pair for him, and more than four such pairs.
  for (let n = 0, next = 0; n < 4 || kinds.nursery + kinds.one + kinds.room <= 4; n++) next = 1 + firstWith(Math.max(next, from[n] ?? 0), (seed) => {
    const { isle: played } = playIsle(seed, landingZoo(seed), 'squares', 11, { breeds: 'none' }), isle = { ...played, cashM: RICH }, all = newPairsOf(isle)
    for (const p of all) {
      const [a, b] = p.two
      if (b) expect([a!.species === b.species, isFamily(isle.bred, a!.who, b.who)]).toEqual([true, false])
      kinds[!p.goes.length ? 'nursery' : p.two.length < 2 ? 'buys' : p.goes.length > 1 ? 'both' : p.makes ? 'room' : 'one']++
      if (p.goes.length > 1) continue
      const now = done(isle, p), said = `${seed}: ${p.two.map((o) => o.name).join(' and ')} in ${p.area}`
      expect(lays(now), said).toBeGreaterThan(lays(isle))
      expect(isle.cashM - now.cashM, said).toBeCloseTo(p.priceM, 1)
    }
    // Of one alone: those of them that he is one of, and no others.
    for (const o of loneOf(isle).slice(0, 3)) for (const p of newPairsOf(isle, o.who)) expect(p.two.some((x) => x.who === o.who)).toBe(true)
    return all.length ? seed : null
  })
}, 240_000)

it('names nobody of a pair, and none where every nest is taken', () => {
  const two = { ...twoOn('triceratops'), cashM: RICH }, [p] = newPairsOf(two)
  // They see each other already: a nursery is all they want.
  expect([p!.goes, p!.two.map((o) => o.name).sort()]).toEqual([[], ['Ada', 'Bea']])
  const bred = done(two, p!)
  expect(lays(bred)).toBe(1)
  expect(loneOf(bred)).toEqual([])
  expect(newPairsOf(bred)).toEqual([])
  expect(ownedOf(bred, HATCHERY.growDays)).toHaveLength(2)
  expect(hasNest(bred, p!.area)).toBe(true)
})
