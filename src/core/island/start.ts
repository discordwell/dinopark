/**
 * The landing (07 rule 1, section 2): the island as the player finds it, the first zone ours with the airstrip along
 * it, the control room at its near end and a resort beside it, paid from the zoo's money; the zoo's animals in crates
 * by the plane; the island council's letter open (07 section 18, decision 1).
 */
import { BUILD, LANDING, LETTERS, ISLAND_READINGS, type IslandReadings } from '../data/island.ts'
import { islandGround } from './map.ts'
import type { Island, OurZone, Zone, ZooAtTheMove } from './state.ts'

/** What the landing costs: the first zone, the airstrip, the control room and the resort (sim: $35M). */
export function landingPriceM(first: Pick<Zone, 'priceM'>): number {
  return first.priceM + BUILD.airstrip.priceM + BUILD.control.priceM + LANDING.resorts * BUILD.resort.priceM
}

export function islandStart(seed: number, zoo: ZooAtTheMove, readings: IslandReadings = ISLAND_READINGS): Island {
  const ground = islandGround(seed)
  const w = ground.zones[ground.landing]!
  const first: OurZone = {
    x: w.x, y: w.y, terrain: w.terrain, fromTown: w.fromTown, people: w.people, priceM: w.priceM, land: 'ours',
    use: { setting: 'locked' }, herd: null, pack: null, pens: [], fields: [],
    buildings: { resorts: LANDING.resorts, stations: 0, fence: false, moat: false, armoury: false, restaurant: false, stable: false, guestShelter: false, guestEscape: false },
    attention: { zone: 0, herd: 0, pack: 0 }, toursSince: null, peak: 0, crashes: 0,
  }
  const zones: Zone[] = ground.zones.map((z, i) => (i === ground.landing ? first : z))
  return {
    seed,
    readings,
    month: 0,
    cashM: zoo.cashM - landingPriceM(w),
    zones,
    town: ground.town,
    landing: ground.landing,
    runway: false,
    crates: zoo.crates,
    lease: { leaseMonth: zoo.leaseMonth, movedMonth: zoo.movedMonth },
    letters: { open: 0, by: LETTERS[0]!.by, bridged: false, openedAt: { council: 0, tourism: null, investors: null }, decided: [] },
    quest: { comes: null, step: 0 },
    ice: { asked: null },
    cut: null,
    clicks: [],
    lastClicked: null,
    history: [],
    ledger: { tours: 0, roam: 0, locked: 0, hunt: 0, kitchen: 0, sales: 0, quest: 0 },
    firstRed: null,
    firstCrash: null,
    morning: null,
  }
}
