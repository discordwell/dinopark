/**
 * R459, one script from the park he built to the horror level: every thing of a zone's day has its night by its own id, where it stood; and what differs from the day stands in the list of changes with its reason, or, till the last
 * step of the change-over, among what the table still owes (table.ts). Wide: `node tools/areas/nightGround.ts --things`.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { LaidBy } from '../../contract/journey.ts'
import { playIsle } from '../areas/play.ts'
import type { IslePlayer } from '../areas/players.ts'
import { areaNight, dayHouses, standsOf, zoneDay } from '../areas/night.ts'
import type { Area, Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { laidByDay } from '../frontback/meadow.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { furnish } from '../testing/furnishedIsle.ts'
import { firstWith } from '../testing/isleWith.ts'
import { changesOf } from './changes.ts'
import { differencesOf, unnamed } from './compare.ts'
import { handedOver } from './handOver.ts'
import type { Conversion, Day, NightForm } from './kinds.ts'
import { CONVERSION, converted } from './table.ts'

/** Of several players and purses, and one of somebody who builds everything there is. */
const played = (seed: number, player: IslePlayer, purse: number): Isle => { const zoo = landingZoo(seed); return playIsle(seed, { ...zoo, cashM: zoo.cashM * purse }, player, 18, { desk: 'good' }).isle }
const ISLES: readonly (readonly [string, () => Isle])[] = [
  ['squares', () => played(2, 'squares', 1)], ['zoos, short of money', () => played(5, 'zoos', 0.8)], ['hasty, rich', () => played(11, 'hasty', 1.3)], ['one who builds everything', () => furnish(played(3, 'breeder', 1))],
]

describe.each(ISLES)('the island of %s', (_, made) => {
  const isle = made(), j = startJourney(isle), of = (id: string): Area => isle.areas.find((a) => a.id === id)!

  it('has every thing of each zone\'s day once, by its own id, and hands it over where it was', () => {
    for (const id of j.areas) {
      const area = of(id), day = zoneDay(area, areaNight(isle, id)!.park, isle.crates), zone = converted(day), over = handedOver(zone, day.own?.cells ?? [])
      expect(zone.failed, id).toEqual([])
      expect([...zone.things.values()].every((t) => t.form !== null), id).toBe(true)
      expect(over.stands, id).toEqual(standsOf(area))
      expect(over.laid, id).toEqual(laidByDay(area.site, area.ride ?? [], dayHouses(area)))
      expect([over.own, over.coasters, over.corners], id).toEqual([day.own, day.coasters, day.corners])
    }
  })

  // Two zones an island: the first, where his chair is, and one he comes to by road; each some seconds.
  it.each([0, 1])('differs by night from the day in nothing that is not said: leg %i', (n) => {
    const id = j.areas[n]
    if (id === undefined) return
    const act = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area: id } }), { zone } = areaNight(isle, id)!
    expect(unnamed(zone, act).map((d) => `${d.of} ${d.part ?? ''} ${d.how} ${d.by?.toFixed(1) ?? ''}`), id).toEqual([])
    const ids = new Set(zone.things.keys())
    expect(changesOf(zone, act).flatMap((c) => (c.does === 'adds' || ids.has(c.of) ? [] : [c.of])), 'an entry for something the day has not').toEqual([])
  })
})

// Until the horror level has the tunnels themselves they lie there as staff paths, wherever one finds a way (frontback/night.ts onGround, 2026-12-29).
it('differs in nothing that is not said where he has tunnels either', () => {
  const isle = playIsle(5, landingZoo(5), 'sensible', 12, { keepers: 'tunnel' }).isle, j = startJourney(isle)
  let below = 0
  for (const n of [0, 1]) {
    const id = j.areas[n]!, act = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area: id } })
    below += isle.areas.find((a) => a.id === id)!.site.pens.filter((p) => p.tunnel).length
    expect(unnamed(areaNight(isle, id)!.zone, act).map((d) => `${d.of} ${d.part ?? ''} ${d.how} ${d.by?.toFixed(1) ?? ''}`), id).toEqual([])
  }
  expect(below).toBeGreaterThan(2)
}, 240_000)

/**
 * 2026-12-29: of 1332 zones 72 lacked a square of his staff ways by night and 28 squares of his walk, by one player with one purse none: a yard's doorstep, a ring of walk round the nursery, a walk that stopped short of the gate that
 * stands on it. On each of these islands one zone did. (Till 2026-12-30 areas/matches.test.ts.)
 */
describe('every square of his ways lies there by night, whoever built it and with however much money', () => {
  it.each([[4, 'sensible', 0.8, 14], [31, 'hasty', 0.8, 22], [32, 'squares', 0.8, 22], [57, 'breeder', 1.3, 18]] as const)('island %i, %s with %f times the money', (seed, player, purse, days) => {
    const zoo = landingZoo(seed), isle = playIsle(seed, { ...zoo, cashM: zoo.cashM * purse }, player, days, { desk: 'good' }).isle, j = startJourney(isle)
    for (const [n, id] of j.areas.entries()) {
      const act = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area: id } }), { zone } = areaNight(isle, id)!
      expect(differencesOf(zone, act).filter((d) => /^(walk|staff|trail):/.test(d.of) && d.how === 'missing' && d.part !== 'flowers').map((d) => `${d.of} ${d.part ?? ''}`), id).toEqual([])
      expect(unnamed(zone, act).map((d) => `${d.of} ${d.part ?? ''} ${d.how}`), id).toEqual([])
    }
  }, 240_000)
})

/**
 * The squares of his ways that no line went by were paved last of all (305, land/place/paths.ts `layRest`), and what had been chosen for the night without them kept its place: where one hides, what lies about, who is there and where the
 * hunters stop. Asked of legs begun before, of which 2 lacks them and 3 has them; today his lanes alone still have such squares. (Till 2026-12-30 areas/matches.test.ts.)
 */
it('nothing of what was chosen for a night is another for the squares that were paved last', () => {
  const chosen = ({ level, breach }: BreachAct): object => ({ stands: level.land!.stands, things: level.land!.things, loose: level.loose, who: breach.actors.map((a) => [a.kind, a.at]), rounds: level.prowl!.rounds.map((r) => [r.pack, r.habit, r.metres, [r.home, ...r.ring, ...r.places.map((p) => p.at)].map((p) => [p.x, p.z])]) })
  firstWith(31, (seed) => {
    const zoo = landingZoo(seed), isle = playIsle(seed, { ...zoo, cashM: zoo.cashM * 0.8 }, 'hasty', 22, { desk: 'good' }).isle, j = startJourney(isle)
    let paved = 0
    for (const [n, area] of j.areas.entries()) {
      const leg = (laidBy: LaidBy): BreachAct => layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area, laidBy } }), third = leg(3)
      if (third.level.land!.ways.every((w) => w.rest !== true)) continue
      paved++
      expect(chosen(third), area).toEqual(chosen(leg(2)))
    }
    return paved > 0 ? paved : null
  })
}, 600_000)

describe('what is not said of a night', () => {
  const isle = furnish(played(7, 'breeder', 1)), j = startJourney(isle), id = j.areas[1]!, act = layLeg(isle, { ...j, seen: j.areas.slice(0, 2), done: [j.areas[0]!], leg: { kind: 'area', area: id } }), { zone } = areaNight(isle, id)!
  const { level } = act, land = level.land!, own = level.own!, kinds = (more: Partial<typeof level>): string[] => [...new Set(unnamed(zone, { ...act, level: { ...level, ...more } }).map((d) => `${zone.things.get(d.of)!.kind.replace(/\..*/, '')} ${d.how}`))]
  it('is named, whatever it is', () => {
    expect(kinds({})).toEqual([])
    expect(kinds({ own: { ...own, pieces: own.pieces.map((p, i) => (i === 0 ? { ...p, x: p.x + 4 } : p)) } })).toEqual(['garden moved'])
    expect(kinds({ own: { ...own, pieces: own.pieces.slice(1) } })).toEqual(['garden missing'])
    expect(kinds({ own: { ...own, lines: [] } })).toEqual(['line missing'])
    expect(kinds({ animals: level.animals.slice(1) })).toEqual(['pen missing'])
    // A tree may give way to a stair, and a whole wood may not.
    expect(kinds({ land: { ...land, stands: land.stands.filter((s) => !s.id.startsWith('grown:') && !s.id.startsWith('tree:day:')) } }).sort()).toEqual(['clump missing', 'tree missing'].filter((k) => [...zone.things.values()].filter((t) => t.kind === k.split(' ')[0] && (t.is as { built?: string }).built === undefined).length > (k.startsWith('tree') ? 4 : 0)))
    expect(kinds({ land: { ...land, lamps: [] } })).toEqual(['lamp missing'])
  })
})

it('says what it could not read, and hands over the rest', () => {
  const area = played(2, 'squares', 1).areas[0]!, day = zoneDay(area), broken: Day = { ...day, laid: null as never }
  const zone = converted(broken)
  expect(zone.failed.length).toBeGreaterThan(0)
  expect(handedOver(zone, []).stands).toEqual(standsOf(area))
})

it('does not compile with a kind of the builder\'s left out, nor with a form that would move its thing', () => {
  const { 'garden.hedge': _hedge, ...noHedge } = CONVERSION, { station: _hut, ...noHut } = CONVERSION
  // @ts-expect-error a piece of the garden without a night
  const a: Conversion = noHedge
  // @ts-expect-error a building without a night
  const b: Conversion = noHut
  // @ts-expect-error a form has no word for a place
  const c: NightForm = { stands: 'as by day', owes: [], at: { x: 0, z: 0 } }
  expect([a, b, c]).toHaveLength(3)
})
