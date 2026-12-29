/** The viewing tower in the hand on the island (core/view/towerHand.ts), with the island's own price and guests: every platform of his has a ring, in all of his zones, gold where a tower can stand. */
import type { Object3D } from 'three'
import { tryAct, type AreaAct, type Tried } from '../../core/areas/acts.ts'
import { LENT_M, lent } from '../../core/areas/site.ts'
import type { Area, Isle } from '../../core/areas/state.ts'
import { areaSpec, type HeartId } from '../../core/data/areas.ts'
import { SCENE_SPECIES, TOWER } from '../../core/data/frontBack.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { TOWER_HAND, towerAt, towerPlaces, towerSays, type TowerAt } from '../../core/view/towerHand.ts'
import { esc, money } from '../builder/panels.ts'
import { mid } from './areaEntities.ts'
import type { RoomSays } from './areasWords.ts'
import { handNo } from './isleNo.ts'
import { ringsOn, type Ring } from './rings.ts'

export interface TowerHand { readonly act: AreaAct | null; readonly tried: Tried | null; readonly lines: readonly string[]; readonly bad: boolean; readonly three: { readonly root: Object3D; dispose(): void }; readonly ground: readonly [number, number, number] | null }
/** A zone's site as the zoo's rules read it, one value while the island is the same: its towers are worked out once. */
const parks = new WeakMap<Isle, Map<Area, FbPark>>()
const parkOf = (isle: Isle, area: Area): FbPark => {
  let of = parks.get(isle)
  if (!of) parks.set(isle, (of = new Map()))
  let park = of.get(area)
  if (!park) of.set(area, (park = lent(area, isle.day, isle.cashM)))
  return park
}
const GOLD = '#ffb928', RED = '#ed4034'
/** Broad and gold where one can stand, thin where one kind is missing, a dot of a ring where two are; the one he points at stands out. */
const ringOf = (t: TowerAt, here: boolean): Pick<Ring, 'colour' | 'opacity' | 'out' | 'broad'> =>
  t.priceM !== null ? { colour: GOLD, opacity: 1, out: here ? 20 : 17, broad: here ? 7 : 5 } : { colour: here ? RED : GOLD, opacity: here ? 1 : t.have === SCENE_SPECIES - 1 ? 0.8 : 0.5, out: t.have === SCENE_SPECIES - 1 ? 14 : 7, broad: t.have === SCENE_SPECIES - 1 ? 2.5 : 2 }
function platforms(isle: Isle, on: HeartId, at: TowerAt | null): readonly Ring[] {
  const o = areaSpec(on)
  return isle.areas.flatMap((a) => { const s = areaSpec(a.id); return towerPlaces(parkOf(isle, a)).map((t): Ring => { const p = mid(t.cell); return { x: p.x + s.x - o.x, z: p.z + s.z - o.z, ...ringOf(t, a.id === on && t.pen === at?.pen) } }) })
}
/** The best place on all of his land: where one can stand, else where the least is missing; of two alike the one in the zone he looks at. */
export function bestTower(isle: Isle, on: HeartId): { readonly area: HeartId; readonly at: TowerAt } | null {
  const worth = (x: { readonly area: HeartId; readonly at: TowerAt }): number => (x.at.priceM !== null ? 10 : x.at.have) + (x.area === on ? 0.5 : 0)
  return isle.areas.flatMap((a) => towerPlaces(parkOf(isle, a)).map((at) => ({ area: a.id, at }))).sort((x, y) => worth(y) - worth(x))[0] ?? null
}
/** Under the tray while it is in the hand: the way to that place, and what is missing where there is none. */
export function towerRoom(isle: Isle, on: HeartId): RoomSays | null {
  const best = bestTower(isle, on)
  return best && { text: best.at.priceM !== null || !best.at.tag ? '' : TOWER_HAND.short(SCENE_SPECIES - best.at.have, best.at.tag), button: null, good: true }
}
/** `worth`: the game's words for the guests and the money something brings. */
export function towerInHand(isle: Isle, area: Area, hover: number | null, worth: (t: Extract<Tried, { ok: true }>) => readonly string[]): TowerHand {
  const park = parkOf(isle, area), at = towerAt(park, hover), says = towerSays(park, at), three = ringsOn(platforms(isle, area.id, at)), ground = at && ([at.cell, 1, 18] as const)
  if (!at || at.priceM === null) return { act: null, tried: null, lines: hover === null ? [] : [`<span class="${says.bad ? 'bad' : 'dim'}">${esc(says.text)}</span>`], bad: says.bad, three, ground }
  const act: AreaAct = { do: 'site', area: area.id, action: { type: 'tower', id: at.pen } }, asked = tryAct(isle, act), t = asked.ok ? asked : tryAct({ ...isle, cashM: LENT_M }, act)
  return {
    act, tried: asked, bad: !asked.ok, three, ground,
    lines: [asked.ok ? `<span class="n">${money(TOWER.priceM[area.site.pens.find((p) => p.id === at.pen)!.tower ? 1 : 0])}</span>` : `<span class="bad">${esc(handNo(isle, act, asked.refusal))}</span>`, ...(t.ok ? worth(t) : []), `<span class="good">${esc(says.text)}</span>`],
  }
}
