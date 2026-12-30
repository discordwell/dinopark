/** The viewing tower in the hand on the island (core/view/towerHand.ts), with the island's own price and guests: every platform of his has a ring, in all of his zones, gold where a tower can stand. */
import { Group, type Object3D } from 'three'
import { tryAct, type AreaAct, type Tried } from '../../core/areas/acts.ts'
import { LENT_M, lent } from '../../core/areas/site.ts'
import { areaOf, type Area, type Isle } from '../../core/areas/state.ts'
import { towerNext } from '../../core/areas/where.ts'
import { lacksIt, towerBy, type TowerBy } from '../../core/areas/towerBy.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { areaSpec, type HeartId } from '../../core/data/areas.ts'
import { SCENE_SPECIES, TOWER } from '../../core/data/frontBack.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { towerAt, towerPlaces, towerSays, type TowerAt } from '../../core/view/towerHand.ts'
import { esc, money } from '../builder/panels.ts'
import { mid } from './areaEntities.ts'
import { SAY, type RoomSays } from './areasWords.ts'
import { handNo } from './isleNo.ts'
import { towerRings } from '../builder/towerRings.ts'

export interface TowerHand { readonly act: AreaAct | null; readonly tried: Tried | null; readonly lines: readonly string[]; readonly bad: boolean; readonly three: { readonly root: Object3D; dispose(): void }; readonly ground: readonly [number, number, number] | null }
/** Metres north and west of a platform that its sign stands: over it on the page. */
const SIGN_M = 16
/** A zone's site as the zoo's rules read it, one value while the island is the same: its towers are worked out once. */
const parks = new WeakMap<Isle, Map<Area, FbPark>>()
const parkOf = (isle: Isle, area: Area): FbPark => {
  let of = parks.get(isle)
  if (!of) parks.set(isle, (of = new Map()))
  let park = of.get(area)
  if (!park) of.set(area, (park = lent(area, isle.day, isle.cashM)))
  return park
}
/** Each platform's place on the island, metres. */
const placed = (isle: Isle): readonly { readonly area: HeartId; readonly at: TowerAt; readonly x: number; readonly z: number }[] =>
  isle.areas.flatMap((a) => { const s = areaSpec(a.id); return towerPlaces(parkOf(isle, a)).map((at) => { const p = mid(at.cell); return { area: a.id, at, x: s.x + p.x, z: s.z + p.z } }) })
/** Over the platforms from which the most is seen: how many of the three kinds. */
export const towerSigns = (isle: Isle): readonly { readonly key: string; readonly text: string; readonly gold: boolean; readonly x: number; readonly z: number }[] =>
  placed(isle).filter(({ at }) => at.priceM !== null || at.have === SCENE_SPECIES - 1).map(({ area, at, x, z }) => ({ key: `tower:${area}:${at.pen}`, text: `${at.have}/${at.of}`, gold: at.priceM !== null, x: x - SIGN_M, z: z - SIGN_M }))
/** The best place on all of his land: where one can stand, else where one animal more would make one and there is ground for it, else where the least is missing; of two alike the one in the zone in view (`on`). */
export function bestTower(isle: Isle, on: HeartId): { readonly area: HeartId; readonly at: TowerAt } | null {
  const worth = (x: { readonly area: HeartId; readonly at: TowerAt }): number => (x.at.priceM !== null ? 10 : x.at.have + (x.at.have === SCENE_SPECIES - 1 && towerNext(isle, x.area)?.pen === x.at.pen ? 2 : 0)) + (x.area === on ? 0.5 : 0)
  return isle.areas.flatMap((a) => towerPlaces(parkOf(isle, a)).map((at) => ({ area: a.id, at }))).sort((x, y) => worth(y) - worth(x))[0] ?? null
}
/** The shortest way to a tower where none can stand, looked for while the page draws (core/areas/towerBy.ts); null while it is looked for, and where there is none. */
export interface TowerSeek { look(isle: Isle, on: HeartId): TowerBy | null }
export function createTowerSeek(now: () => number = () => performance.now()): TowerSeek {
  let of: { readonly areas: Isle['areas']; readonly crates: Isle['crates']; readonly on: HeartId } | null = null, steps: ReturnType<typeof towerBy> | null = null, found: TowerBy | null = null
  return {
    look(isle, on) {
      if (of?.areas !== isle.areas || of.crates !== isle.crates || of.on !== on) { of = { areas: isle.areas, crates: isle.crates, on }; found = null; steps = bestTower(isle, on)?.at.priceM === null ? towerBy(isle, on) : null }
      for (const end = now() + SEEK_MS; steps; ) { const s = steps.next(); if (s.done) { steps = null; found = s.value } else if (now() >= end) break }
      return found
    },
  }
}
/** Milliseconds of a frame it may take. */
const SEEK_MS = 7
interface Drawn { readonly root: Object3D; dispose(): void }
/** Two things of the hand's drawn as one. */
export function together(one: Drawn, more: Drawn | null): Drawn {
  if (!more) return one
  const root = new Group()
  root.add(one.root, more.root)
  return { root, dispose() { one.dispose(); more.dispose() } }
}
/** The platforms of a zone that lack this kind and no other, while one of it is in the hand: gold and broad where it would have its three kinds with it held there. `after`: the zone with it set down. Null where there is none. */
export function towersLit(isle: Isle, area: Area, species: SpeciesId, after: Area | null): { readonly root: Object3D; dispose(): void } | null {
  const lacks = lacksIt(parkOf(isle, area), species), then = after && towerPlaces(lent(after, isle.day, isle.cashM))
  return lacks.length ? towerRings(lacks.map((at) => { const p = mid(at.cell), made = then?.find((t) => t.pen === at.pen && t.priceM !== null); return { at: made ? { ...at, have: at.of, priceM: made.priceM } : at, x: p.x, z: p.z, here: false } })) : null
}
/** Under the tray while it is in the hand: the way to that place; where there is none, what is missing and the animal that would give it (`by`), which a press takes there. */
export function towerRoom(isle: Isle, on: HeartId, by: TowerBy | null): RoomSays | null {
  const best = bestTower(isle, on)
  if (best?.at.priceM === null && by) {
    const area = areaOf(isle, by.area)!, park = parkOf(isle, area), at = towerPlaces(park).find((t) => t.pen === by.platform)
    return { text: at ? towerSays(park, at).text : '', button: by.who ? SAY.moves(by.who.name) : SAY.buys(animalName(by.species).toLowerCase()), good: false }
  }
  return best && { text: best.at.priceM !== null || !best.at.tag ? '' : towerSays(parkOf(isle, areaOf(isle, best.area)!), best.at).text, button: null, good: true }
}
/** `worth`: the game's words for the guests and the money something brings. */
export function towerInHand(isle: Isle, area: Area, hover: number | null, worth: (t: Extract<Tried, { ok: true }>) => readonly string[]): TowerHand {
  const park = parkOf(isle, area), at = towerAt(park, hover), says = towerSays(park, at), o = areaSpec(area.id), three = towerRings(placed(isle).map((p) => ({ at: p.at, x: p.x - o.x, z: p.z - o.z, here: p.area === area.id && p.at.pen === at?.pen }))), ground = at && ([at.cell, 1, 18] as const)
  if (!at || at.priceM === null) return { act: null, tried: null, lines: hover === null ? [] : [`<span class="${says.bad ? 'bad' : 'dim'}">${esc(says.text)}</span>`], bad: says.bad, three, ground }
  const act: AreaAct = { do: 'site', area: area.id, action: { type: 'tower', id: at.pen } }, asked = tryAct(isle, act), t = asked.ok ? asked : tryAct({ ...isle, cashM: LENT_M }, act)
  return {
    act, tried: asked, bad: !asked.ok, three, ground,
    lines: [asked.ok ? `<span class="n">${money(TOWER.priceM[area.site.pens.find((p) => p.id === at.pen)!.tower ? 1 : 0])}</span>` : `<span class="bad">${esc(handNo(isle, act, asked.refusal))}</span>`, ...(t.ok ? worth(t) : []), `<span class="good">${esc(says.text)}</span>`],
  }
}
