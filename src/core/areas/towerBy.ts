/**
 * The shortest way to a viewing tower where no platform has its three kinds in view: which animal, set down where, gives one its third (jobs-3, c 37 to 90, 2026-12-29: "It did not say that I must move an
 * animal; I worked that out", and the move cost some sixty clicks). One of his own first, wherever it lives, then one that is for sale; and only where it is fed and costs no money a month.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { FB_SPECIES, SCENE_SPECIES } from '../data/frontBack.ts'
import type { HeartId } from '../data/areas.ts'
import { better } from '../frontback/facing.ts'
import { TURNS, type Turn } from '../frontback/park.ts'
import { isHisOwn, towerSpots } from '../view/fbView.ts'
import { towerKinds, towerPlaces, type TowerAt } from '../view/towerHand.ts'
import type { AreaAct } from './acts.ts'
import { waysAt } from './facing.ts'
import { COSTS_M } from './faults.ts'
import type { Place } from './places.ts'
import { LENT_M, lent } from './site.ts'
import type { Area, Isle } from './state.ts'

export interface TowerBy {
  readonly area: HeartId
  /** One of his, by where it stands, or by its crate; null: a new one. */
  readonly who: { readonly name: string; readonly from: HeartId; readonly pen: number } | { readonly name: string; readonly crate: number } | null
  readonly species: SpeciesId
  readonly place: Place
  /** Whose platform has the three then; null: its own. */
  readonly platform: number | null
}

/** Places looked at whole for each animal, those with most guests first. */
const LOOKS = 8

/** Whether it has all it can have already: a tower on its platform, or a part in one that stands. */
const serves = (area: Area, pen: number): boolean => area.site.pens.some((p) => p.tower !== undefined && p.id === pen)

/** `on`: the zone in view, whose ways come before those of the others. In small steps, as every search for a place is (places.ts). */
export function* towerBy(poor: Isle, on: HeartId): Generator<void, TowerBy | null> {
  const isle: Isle = { ...poor, cashM: LENT_M }
  let top: TowerBy | null = null
  /** The cheaper kind of way before the dearer: one of his in its zone or its crate, one from another zone, one to be bought. */
  const costs = (w: TowerBy): number => (w.who === null ? 3 : 'crate' in w.who || w.who.from === w.area ? 1 : 2)
  const wins = (w: TowerBy): boolean => top === null || (costs(w) - costs(top) || Number(w.area !== on) - Number(top.area !== on) || -better(w.place.way, top.place.way)) < 0
  for (const area of [...isle.areas].sort((a, b) => Number(b.id === on) - Number(a.id === on))) {
    const site = lent(area, isle.day), short = towerPlaces(site).filter((t) => t.have === SCENE_SPECIES - 1 && t.of === SCENE_SPECIES)
    yield
    if (!short.length) continue
    const kinds = new Set(short.flatMap((t) => towerKinds(site, t).would))
    for (const species of kinds) {
      const inIt = area.site.pens.filter((p) => p.species === species && !isHisOwn(site, p) && !serves(area, p.id)).map((p) => ({ who: { name: p.name, from: area.id, pen: p.id }, held: { kind: 'moving' as const, id: p.id }, act: (corner: number, turn: Turn): AreaAct => ({ do: 'site', area: area.id, action: { type: 'move', id: p.id, corner, turn } }) }))
      const crated = isle.crates.filter((c) => c.species === species).map((c) => ({ who: { name: c.name, crate: c.key }, held: { kind: 'part' as const, part: { type: 'pen' as const, species, fence: 'wire' as const } }, act: (corner: number, turn: Turn): AreaAct => ({ do: 'uncrate', area: area.id, crate: c.key, corner, turn }) }))
      const away = isle.areas.filter((a) => a !== area).flatMap((a) => a.site.pens.filter((p) => p.species === species && !isHisOwn(a.site, p) && !serves(a, p.id)).map((p) => ({ who: { name: p.name, from: a.id, pen: p.id }, held: { kind: 'part' as const, part: { type: 'pen' as const, species, fence: 'wire' as const } }, act: (corner: number, turn: Turn): AreaAct => ({ do: 'rehouse', area: area.id, from: a.id, pen: p.id, corner, turn }) })))
      const bought = [{ who: null, held: { kind: 'part' as const, part: { type: 'pen' as const, species, fence: 'wire' as const } }, act: (corner: number, turn: Turn): AreaAct => ({ do: 'site', area: area.id, action: { type: 'pen', species, corner, turn, fence: 'wire' } }) }]
      for (const { who, held, act } of [...inIt, ...crated, ...away, ...bought]) {
        const spots = TURNS.flatMap((turn) => towerSpots(site, held, turn).map((s) => ({ ...s, turn }))).sort((a, b) => b.gain - a.gain).slice(0, LOOKS)
        yield
        for (const s of spots) {
          const own = held.kind === 'moving' ? held.id : area.site.nextId, [way] = waysAt(isle, area.id, own, (turn) => act(s.corner, turn), [s.turn])
          yield
          if (!way || way.idle || way.tried.netM <= -COSTS_M) continue
          const w: TowerBy = { area: area.id, who, species, place: { corner: s.corner, turn: s.turn, way }, platform: s.pen }
          if (wins(w)) top = w
        }
      }
    }
  }
  return top
}

/** The platforms that lack this kind and nothing else: lit while one of it is in the hand. */
export const lacksIt = (site: Parameters<typeof towerPlaces>[0], species: SpeciesId): readonly TowerAt[] =>
  towerPlaces(site).filter((t) => t.have === SCENE_SPECIES - 1 && t.of === SCENE_SPECIES && FB_SPECIES[species].tags.length > 0 && towerKinds(site, t).would.includes(species))
