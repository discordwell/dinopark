/** A place for whatever is in hand, or the one thing to move (R330); and what shuts out a hunter that looks on. */
import { describe, expect, it } from 'vitest'
import type { SpeciesId } from '../../contract/park.ts'
import type { HeartId } from '../data/areas.ts'
import { KIND, TURNS, cellOf, xOf, yOf, type Turn } from '../frontback/park.ts'
import { fitCorners, partSide } from './fits.ts'
import { areaAct, landIsle, type AreaAct } from './acts.ts'
import { screened } from './hatchery.ts'
import { openLooks, rowAgainst, rowLaid, rowsAgainst, watchedNow } from './hideFrom.ts'
import { leftEmpty } from './empty.ts'
import { fedIn, nearestPlaceTo, placeFor, type Found, type InHand } from './places.ts'
import { playIsle } from './play.ts'
import { readIsle } from './reading.ts'
import { areaOf, type Isle } from './state.ts'
import { landingZoo } from './zoo.ts'
import { twoOn } from '../testing/nursery.ts'

const pen = (species: SpeciesId): InHand => ({ part: { pen: species }, ignore: -1, act: (area, corner, turn) => ({ do: 'site', area, action: { type: 'pen', species, corner, turn, fence: 'wire' } }) })
const house = (kind: 'yard' | 'station'): InHand => ({ part: { building: true }, ignore: -1, kind, act: (area, corner, turn) => ({ do: 'site', area, action: { type: 'building', kind, corner, turn } }) })
/** The island as a player who breeds has it in month twelve: three of these tests ask of the same. */
const isles = new Map<number, Isle>()
const isleOf = (n: number): Isle => { if (!isles.has(n)) isles.set(n, playIsle(n, landingZoo(n), 'sensible', 12, { breeds: 'goal' }).isle); return isles.get(n)! }
const does = (isle: Isle, a: AreaAct): Isle => { const out = areaAct({ ...isle, cashM: 1e6 }, a); if (!out.ok) throw new Error(`${a.do}: ${JSON.stringify(out.refusal)}`); return { ...out.isle, cashM: 1e6 } }

describe('what is in hand', () => {
  // breeds-3: $7.4M for the yard a tip proposed for Ember, and its own lane ran through the only ground she fitted; "Something stands in the way", about sixty times.
  it('has a place where it stands as it is said, or one click that makes one, or a zone that has one, in every zone of a full island; and where it is said to have none, it has none: an animal on the whole island, a house in its zone', () => {
    const said = { place: 0, one: 0, elsewhere: 0, nowhere: 0 }
    // Island after island till all four have come up: with tunnels everything found a place on island 3 (2026-12-31). From the second on, where the last of them was found.
    for (let n = 2; n < 10 && Object.values(said).includes(0); n++) {
      const isle = isleOf(n)
      /** Whether any corner would do for it: of the whole island for an animal, of its zone for a yard or a station, which serve no other ("No room for a keeper yard here."). */
      const anywhere = (hand: InHand, eats: boolean, here: HeartId): boolean => isle.areas.filter((a) => !hand.kind || a.id === here).some((a) => TURNS.some((turn) => fitCorners(a, hand.part, turn).some((corner) => {
        const t = areaAct({ ...isle, cashM: 1e6 }, hand.act(a.id, corner, turn))
        return t.ok && (!eats || readIsle(t.isle).areas.find((x) => x.area.id === a.id)!.site.pens.at(-1)!.kept)
      })))
      for (const { id } of isle.areas) for (const [hand, eats] of [...(['gallimimus', 'triceratops', 'diplodocus', 'tyrannosaurus'] as const).map((s) => [pen(s), true] as const), [house('yard'), false] as const, [house('station'), false] as const]) {
        const found: Found = placeFor(isle, id, hand), fedAt = (i: Isle): boolean => !eats || readIsle(i).areas.find((a) => a.area.id === id)!.site.pens.at(-1)!.kept
        if (found.best && (!eats || found.best.way.fed > 0)) { said.place++; expect(fedAt(does(isle, hand.act(id, found.best.corner, found.best.turn)))).toBe(true) }
        else if (found.makes) { said.one++; const { act, then } = found.makes; expect(fedAt(does(does(isle, act), hand.act(id, then.corner, then.turn)))).toBe(true) }
        else if (found.elsewhere) { said.elsewhere++; const { area, place } = found.elsewhere; expect(area).not.toBe(id); expect(areaAct({ ...isle, cashM: 1e6 }, hand.act(area, place.corner, place.turn)).ok).toBe(true) }
        else { said.nowhere++; expect(anywhere(hand, eats, id), `in the hand at ${id}`).toBe(false) }
      }
    }
    expect(Object.entries(said).filter(([, n]) => n === 0)).toEqual([])
  }, 120_000)
})

/** 2026-12-29: "Best place" stood over a nursery in the hand, and under it in red "Not breeding: Archie can see Ruby". */
it('has a best place for a nursery only where two would breed by it, and else none', () => {
  const nursery: InHand = { part: { nursery: true }, ignore: -1, act: (area, corner, turn) => ({ do: 'nursery', area, corner, turn }) }
  const breeds = (isle: Isle, id: HeartId, p: { readonly corner: number; readonly turn: Turn }): boolean => readIsle(does(isle, nursery.act(id, p.corner, p.turn))).areas.find((a) => a.area.id === id)!.brood!.pairs.some((q) => q.lays)
  const said = { best: 0, none: 0 }
  for (const [seed, isle] of [twoOn('triceratops'), ...[3, 5].map(isleOf)].entries()) {
    for (const { id, brood } of isle.areas) {
      if (brood) continue
      const f = placeFor(isle, id, nursery)
      if (f.best) { said.best++; expect(breeds(isle, id, f.best), `${id} of ${seed}`).toBe(true) }
      if (f.idle) { said.none++; expect([f.best, f.makes, f.elsewhere], `${id} of ${seed}`).toEqual([null, null, null]) }
    }
  }
  expect(said.best, JSON.stringify(said)).toBeGreaterThan(0)
  expect(said.none, JSON.stringify(said)).toBeGreaterThan(0)
}, 120_000)

/** day-6 (D350): a raptor in the hand refused at twenty places with four words each, "On the keepers' lane", a quarter of an hour. */
it('refused where he wants it, it has the nearest place to there at which it would be fed, and none nearer would do', () => {
  let found = 0
  for (const seed of [3, 5]) { const isle = isleOf(seed), rich = { ...isle, cashM: 1e6 }; for (const { id, site } of isle.areas) for (const species of ['velociraptor', 'triceratops'] as const) {
    // In the middle of a lane.
    const lanes = [...site.kind.keys()].filter((c) => site.kind[c] === KIND.lane), cell = lanes[lanes.length >> 1]
    if (cell === undefined) continue
    const hand = pen(species), side = partSide(hand.part), near = nearestPlaceTo(isle, id, hand, cell), far = (corner: number): number => Math.hypot(xOf(corner) + (side - 1) / 2 - xOf(cell), yOf(corner) + (side - 1) / 2 - yOf(cell))
    const does_ = TURNS.flatMap((turn) => fitCorners(areaOf(isle, id)!, hand.part, turn).flatMap((corner) => { const t = areaAct(rich, hand.act(id, corner, turn)); return t.ok && readIsle(t.isle).areas.find((a) => a.area.id === id)!.site.pens.at(-1)!.kept ? [far(corner)] : [] }))
    // Told none, there may be one all the same: where the lane to the pen itself would shorten the keepers' way (2026-12-27: one, in a full area).
    if (!near) { expect(does_.length, `${species} at ${id}`).toBeLessThan(2); continue }
    found++
    expect(near.way.fed, `${species} at ${id}`).toBe(1)
    expect(far(near.corner), `${species} at ${id}`).toBeCloseTo(Math.min(...does_), 6)
  } }
  expect(found).toBeGreaterThan(2)
}, 240_000)

describe('a pen that stands empty', () => {
  // Played by hand: a raptor moved into the pen of a runner that had got away, and went hungry there: its food is carried less far.
  it('is known to feed whom it feeds before he moves in', () => {
    const { isle } = playIsle(3, landingZoo(3), 'sensible', 8, { breeds: 'goal' }), landing = areaOf(isle, 'landing')!
    const said = new Set<boolean>()
    for (const pen of landing.site.pens) {
      const bare: Isle = { ...isle, cashM: 1e6, areas: isle.areas.map((a) => (a === landing ? leftEmpty(landing, pen, isle.day) : a)) }
      for (const species of ['gallimimus', 'velociraptor', 'stegosaurus', 'diplodocus'] as const) {
        const out = areaAct(bare, { do: 'refill', area: 'landing', pen: pen.id, species })
        if (!out.ok) continue
        const fed = fedIn(areaOf(bare, 'landing')!, pen, species)
        said.add(fed)
        expect(readIsle(out.isle).areas.find((a) => a.area.id === 'landing')!.site.pens.find((p) => p.pen.id === pen.id)!.kept, `${species} in ${pen.name}'s pen`).toBe(fed)
      }
    }
    expect(said.has(true)).toBe(true)
  }, 60_000)
})

describe('a hunter that looks on', () => {
  // breeds-1: "Pippin can see Juniper" stayed for five tries: one square was missing from the row. breeds-2: five rows of hedge, and never through which gap she looked.
  it('is shut out by the row that is marked, and by no less', () => {
    const at = (species: SpeciesId, x: number, y: number, turn: Turn = 'north'): AreaAct => ({ do: 'site', area: 'landing', action: { type: 'pen', species, corner: cellOf(x, y), turn, fence: 'wire' } })
    let isle: Isle = { ...landIsle(3, { cashM: 900, crates: [] }) }
    isle = { ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) }
    const nursery = Array.from({ length: 600 }, (_, corner): AreaAct => ({ do: 'nursery', area: 'landing', corner, turn: 'north' }))
    for (const a of [at('stegosaurus', 3, 12), at('stegosaurus', 10, 12), at('velociraptor', 17, 12)]) isle = does(isle, a)
    isle = does(isle, nursery.find((a) => areaAct(isle, a).ok)!)
    const read = (i: Isle) => readIsle(i).areas.find((a) => a.area.id === 'landing')!, landing = areaOf(isle, 'landing')!
    const who = watchedNow(read(isle))
    expect(who.length).toBeGreaterThan(0)
    const row = [...new Set(who.flatMap((w) => rowAgainst(landing, w, 'hedge')))]
    expect(row.length).toBeGreaterThan(1)
    const laid = (spots: readonly number[]): Isle => does(isle, { do: 'site', area: 'landing', action: rowLaid(spots, 'hedge') })
    expect(watchedNow(read(laid(row)))).toEqual([])
    // Played on 2026-12-23: the row hid Hazel, and parted Rook from Wren and Sorrel from Pippin.
    expect(screened(landing, areaOf(laid(row), 'landing')!).parted).toEqual([])
    // Two that look on are both named, and both shut out.
    const dilo = Array.from({ length: 180 }, (_, i) => at('dilophosaurus', 14 + (i % 14), 6 + Math.floor(i / 14))).find((a) => areaAct(isle, a).ok && new Set(watchedNow(read(does(isle, a))).map((w) => w.hunter)).size === 2)!
    const two = does(isle, dilo), seers = watchedNow(read(two)), both = [...new Set(rowsAgainst(areaOf(two, 'landing')!, seers, 'hedge').flat())]
    expect(new Set(seers.map((w) => w.hunter)).size).toBe(2)
    expect(watchedNow(read(does(two, { do: 'site', area: 'landing', action: rowLaid(both, 'hedge') })))).toEqual([])
    // With one spot of it left out she still looks through, and the look that is open can be drawn.
    const gap = laid(row.slice(0, -1))
    expect(who.flatMap((w) => openLooks(areaOf(gap, 'landing')!, w)).length).toBeGreaterThan(0)
  })
})

/** 2027-01-02: "Move Low Tide $1.0M, no extra guests", to make room for one in the hand: it cost nine. And for what a photographer asked the same was offered, where to turn the animal on its own ground was enough. */
describe('what is offered with one in the hand', () => {
  const { isle } = playIsle(3, landingZoo(3), 'sensible', 8), rich: Isle = { ...isle, cashM: 1e5 }, area = areaOf(isle, 'landing')!

  it('is to turn it where it stands, where that is what somebody asks', () => {
    const turned = area.site.pens.flatMap((pen) => TURNS.filter((turn) => turn !== pen.turn).map((turn) => ({ pen, turn }))).map(({ pen, turn }) => {
      const act = (id: HeartId, corner: number, t: Turn): AreaAct => ({ do: 'site', area: id, action: { type: 'move', id: pen.id, corner, turn: t } })
      return { pen, turn, found: placeFor(rich, 'landing', { part: { pen: pen.species }, ignore: pen.id, act, asks: () => [{ corner: pen.corner, turn }] }) }
    }).filter(({ found }) => found.best !== null && found.best.way.fed > 0)
    expect(turned.length).toBeGreaterThan(0)
    for (const { pen, turn, found } of turned) { expect(found.best).toMatchObject({ corner: pen.corner, turn }); expect(found.makes).toBeNull() }
  }, 60_000)
})
