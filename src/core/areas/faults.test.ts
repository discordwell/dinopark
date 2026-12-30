/**
 * What the game advises is right (H 1). On 2026-12-29 its "Best place" led two of five new players to a keeper yard's place of which the hint beside it said "Too far from Felix: 50 squares, limit 14" and
 * "-$0.6M a month", and two more to one in their guests' view, of which nothing was said before.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import type { SpeciesId } from '../../contract/park.ts'
import type { HeartId } from '../data/areas.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { TURNS } from '../frontback/park.ts'
import { tryAct } from './acts.ts'
import { faultsOf, viewsLost, type Fault } from './faults.ts'
import { fitCorners } from './fits.ts'
import { does, placeFor, type InHand } from './places.ts'
import type { Breeds } from './breeders.ts'
import { playIsle } from './play.ts'
import type { IslePlayer } from './players.ts'
import { readIsle } from './reading.ts'
import { areaOf, type Isle } from './state.ts'
import { landingZoo } from './zoo.ts'
import { firstWith } from '../testing/isleWith.ts'

const pen = (species: SpeciesId): InHand => ({ part: { pen: species }, ignore: -1, act: (area, corner, turn) => ({ do: 'site', area, action: { type: 'pen', species, corner, turn, fence: 'wire' } }) })
const house = (kind: 'yard' | 'station', whom?: number): InHand => ({ part: { building: true }, ignore: -1, kind, whom, act: (area, corner, turn) => ({ do: 'site', area, action: { type: 'building', kind, corner, turn } }) })
const HOTEL: InHand = { part: { resort: true }, ignore: -1, act: (area, corner, turn) => ({ do: 'resort', area, corner, turn }) }

const hungryIn = (isle: Isle, id: HeartId) => readIsle(isle).areas.find((a) => a.area.id === id)!.site.pens.filter((p) => !p.kept).map((p) => p.pen)
/** Every place for a yard that feeds a hungry one and is in its guests' view. */
function* inTheirView(isle: Isle) {
  for (const area of isle.areas) for (const who of hungryIn(isle, area.id)) for (const turn of TURNS) for (const corner of fitCorners(area, { building: true }, turn)) {
    const t = tryAct(isle, house('yard').act(area.id, corner, turn))
    if (t.ok && readIsle(t.isle).areas.find((a) => a.area.id === area.id)!.site.pens.find((p) => p.pen.id === who.id)!.lack === 'eye') yield { area, who, t }
  }
}
/** The first island from this one on where a yard could stand so. */
const hungryOn = (from: number, player: IslePlayer, days: number, breeds: Breeds): Isle => firstWith(from, (n) => { const isle = { ...playIsle(n, landingZoo(n), player, days, { breeds }).isle, cashM: 1e6 }; return inTheirView(isle).next().done ? null : isle })
let isles: readonly Isle[]
beforeAll(() => { const one = hungryOn(6, 'sensible', 6, 'goal'); isles = [one, hungryOn(Math.max(26, one.seed + 1), 'sensible', 6, 'goal'), hungryOn(35, 'squares', 11, 'none')] }, 240_000)

/** The faults of each place in the zone at which the thing stands and does what it is for. */
function* everywhere(isle: Isle, id: HeartId, hand: InHand): Generator<readonly Fault[]> {
  const area = areaOf(isle, id)!
  for (const turn of TURNS) for (const corner of fitCorners(area, hand.part, turn, hand.ignore)) {
    const t = tryAct(isle, hand.act(id, corner, turn))
    if (t.ok) { const f = faultsOf(t, id, area.site.nextId, hand.whom); if (!f.includes('hungry')) yield f }
  }
}
const at = (isle: Isle, id: HeartId, hand: InHand) => {
  const { best } = placeFor(isle, id, hand), t = best && tryAct(isle, hand.act(id, best.corner, best.turn))
  return best && t?.ok ? { best, t, faults: faultsOf(t, id, areaOf(isle, id)!.site.nextId, hand.whom) } : null
}

describe('the best place', () => {
  it('has nothing to complain of where another has nothing, whatever is in the hand', () => {
    const said = { clean: 0, none: 0 }
    for (const isle of isles) for (const { id } of isle.areas) for (const [name, hand] of [...(Object.keys(FB_SPECIES) as SpeciesId[]).map((s) => [s, pen(s)] as const), ['yard', house('yard')] as const, ['station', house('station')] as const, ['hotel', HOTEL] as const]) {
      const found = at(isle, id, hand)
      if (!found || !does(hand, found.best)) continue
      if (!found.faults.length) { said.clean++; continue }
      said.none++
      let few = Infinity
      for (const f of everywhere(isle, id, hand)) few = Math.min(few, f.length)
      expect(found.faults.length, `${name} at ${id} of island ${isle.seed}: ${found.faults.join()}`).toBeLessThanOrEqual(few)
    }
    expect(Math.min(said.clean, said.none), JSON.stringify(said)).toBeGreaterThan(3)
  }, 240_000)

  it('of a yard for a hungry one feeds that one, and there is none where no yard would', () => {
    const said = { feeds: 0, none: 0 }
    for (const isle of isles) for (const { id } of isle.areas) for (const who of hungryIn(isle, id)) {
      const hand = house('yard', who.id), found = at(isle, id, hand), feeds = found !== null && !hungryIn(found.t.isle, id).some((p) => p.id === who.id)
      expect(found !== null && does(hand, found.best), `${who.name} at ${id} of island ${isle.seed}`).toBe(feeds)
      if (feeds) said.feeds++
      else { said.none++; for (const _ of everywhere(isle, id, hand)) expect.fail(`a yard at ${id} of island ${isle.seed} feeds ${who.name}, and it was not said`) }
    }
    expect(said.feeds, JSON.stringify(said)).toBeGreaterThan(2)
  }, 240_000)
})

it('says before the click whose guests will see the works, of one as well that is hungry till then', () => {
  for (const isle of isles) for (const { area, who, t } of inTheirView(isle)) expect(viewsLost(t, area.id, area.site.nextId).map((v) => v.name), `${who.name} of island ${isle.seed}`).toContain(who.name)
}, 240_000)
