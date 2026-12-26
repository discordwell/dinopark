/**
 * Where what a heart's people ask for is done, and whether it can be done now: the shelf and the tile on it, a range, or an
 * animal's card. Nobody asks for what cannot be found: two of the hotel manager's six wishes name a thing with no tile of its
 * own, and a player looked ten clicks long for a tower that no animal's card had yet (isle-4b, 2026-12-23). So a wish that
 * nothing on the ground lets stand is not asked (day.ts asked), and one that is asked leads there from its own line.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { NET, type HeartId, type WishId } from '../data/areas.ts'
import { SCENE_SPECIES, type Tag } from '../data/frontBack.ts'
import type { HunterKind, PreyKind } from '../data/island.ts'
import { act } from '../frontback/actions.ts'
import { TURNS, penById, type Turn } from '../frontback/park.ts'
import { readPark } from '../frontback/rules.ts'
import { towerSpots, towerWayAny } from '../view/fbView.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { isHunter } from './hatchery.ts'
import { readIsle, type AreaReading } from './reading.ts'
import { LENT_M, lent } from './site.ts'
import { areaOf, type Area, type Isle } from './state.ts'

/** The shelves of the area's tools, and what stands on them. */
export type Shelf = 'animals' | 'build' | 'range' | 'loop' | 'net' | 'young'
export type Tile = 'resort' | 'station' | 'fence' | 'loop' | 'mast' | 'lookout' | 'flyer' | `lot:${PreyKind | HunterKind}`
/** A tower that could stand now: whose platform, and the three it would see; or the one animal, set down or moved, that would make it so. */
export interface TowerNext {
  readonly pen: number | null
  readonly tag: Tag
  readonly sees: readonly string[]
  readonly with: { readonly species: SpeciesId; readonly act: AreaAct; readonly corner: number; readonly turn: Turn; /** One of ours that is moved, or in its crate, by name; null: a new one. */ readonly name: string | null } | null
}
export type Where =
  | { readonly on: 'shelf'; readonly shelf: Shelf; readonly tile: Tile | null }
  | { readonly on: 'range'; readonly range: number }
  | { readonly on: 'pen'; readonly pen: number }
  | { readonly on: 'tower'; readonly tower: TowerNext }

const towers = new WeakMap<Area, TowerNext | null>()
/** The way to a tower in an area as it stands, whatever the purse holds; null where not even one more animal would make one. */
export function towerNext(isle: Isle, id: HeartId): TowerNext | null {
  const area = areaOf(isle, id)
  if (!area) return null
  let out = towers.get(area)
  if (out === undefined) towers.set(area, (out = findTower(isle, area)))
  return out
}
function findTower(isle: Isle, area: Area): TowerNext | null {
  const site = lent(area, isle.day)
  if (site.pens.length < SCENE_SPECIES - 1) return null
  for (const p of site.pens) {
    if (p.tower) continue
    const built = act(site, { type: 'tower', id: p.id }), t = built.ok ? readPark(built.park).towers.find((x) => x.pen === p.id) : undefined
    if (t?.tag) return { pen: p.id, tag: t.tag, sees: t.animals.map((a) => penById(site, a)!.name), with: null }
  }
  const rich: Isle = { ...isle, cashM: LENT_M }
  const stands = (way: AreaAct, species: SpeciesId, corner: number, turn: Turn, name: string | null, platform: number | null, tag: Tag): TowerNext | null =>
    areaAct(rich, way).ok ? { pen: platform, tag, sees: [], with: { species, act: way, corner, turn, name } } : null
  // Who is in a crate already costs least.
  for (const c of isle.crates) for (const turn of TURNS) {
    const spot = [...towerSpots(site, { kind: 'part', part: { type: 'pen', species: c.species, fence: 'wire' } }, turn)].sort((a, b) => b.gain - a.gain)[0]
    const found = spot && stands({ do: 'uncrate', area: area.id, crate: c.key, corner: spot.corner, turn }, c.species, spot.corner, turn, c.name, spot.pen, spot.tag)
    if (found) return found
  }
  const way = towerWayAny(site)
  if (way?.kind === 'pen') {
    const { species } = way.part, spot = towerSpots(site, { kind: 'part', part: way.part }, way.turn).find((s) => s.corner === way.corner)
    return stands({ do: 'site', area: area.id, action: { type: 'pen', species, corner: way.corner, turn: way.turn, fence: 'wire' } }, species, way.corner, way.turn, null, spot?.pen ?? null, way.tag)
  }
  if (way?.kind === 'move') {
    const p = penById(site, way.id)!, spot = towerSpots(site, { kind: 'moving', id: way.id }, way.turn).find((s) => s.corner === way.corner)
    return stands({ do: 'site', area: area.id, action: { type: 'move', id: way.id, corner: way.corner, turn: way.turn } }, p.species, way.corner, way.turn, p.name, spot ? spot.pen ?? way.id : null, way.tag)
  }
  return null
}

const shelf = (of: Shelf, tile: Tile | null = null): Where => ({ on: 'shelf', shelf: of, tile })
/** The pen that is nearest to three stars without having them: its card says what it lacks; or the shelf the next animal is on. */
const forStars = (a: AreaReading): Where => {
  const next = [...a.site.pens].filter((p) => p.stars < 3).sort((p, q) => q.stars - p.stars)[0]
  return next ? { on: 'pen', pen: next.pen.id } : shelf('animals')
}

/** Where a wish of a heart's is done now; null where nothing there would do it, and then nobody asks. */
export function whereOf(isle: Isle, heart: HeartId, wish: WishId): Where | null {
  const a = readIsle(isle).areas.find((x) => x.area.id === heart)
  if (!a) return null
  const jeeps = a.ranges.find((r) => r.jeeps)
  switch (wish) {
    case 'quietBeds': case 'roomView': case 'threeViews': case 'lodgeBeds': case 'cliffBeds': return shelf('build', 'resort')
    case 'station': return shelf('build', 'station')
    case 'threeStars': case 'sixStars': return forStars(a)
    case 'tower': { const tower = towerNext(isle, heart); return tower && { on: 'tower', tower } }
    case 'loop': case 'loopWater': case 'loopClear': case 'grandLoop': return shelf('loop', 'loop')
    // Past a hunter: there has to be one to ride past.
    case 'loopHunter': return a.area.site.pens.some((p) => isHunter(p.species)) || a.ranges.some((r) => r.range.pack) ? shelf('loop', 'loop') : shelf('animals')
    case 'saddles': case 'manySaddles': case 'pair': case 'teeth': case 'calls': case 'rexEgg': return shelf('animals')
    case 'range': case 'greatRange': return shelf('range', 'fence')
    case 'prey': return jeeps ? shelf('range', 'lot:gallimimus') : shelf('range', 'fence')
    case 'hunters': case 'raptorHeads': return !jeeps ? shelf('range', 'fence') : !jeeps.range.pack ? shelf('range', 'lot:velociraptor') : { on: 'range', range: jeeps.range.id }
    case 'breeding': { const second = a.ranges.find((r) => !r.jeeps && !(r.range.pack && r.range.prey)); return second ? shelf('range', second.range.prey ? 'lot:velociraptor' : 'lot:gallimimus') : shelf('range', 'fence') }
    case 'rexHead': return !jeeps ? shelf('range', 'fence') : jeeps.range.pack?.kind === 'tyrannosaurus' ? { on: 'range', range: jeeps.range.id } : shelf('range', 'lot:tyrannosaurus')
    case 'away': case 'fullYard': return shelf('young')
    case 'lookout': return shelf('net', 'lookout')
    case 'dive': case 'greatNet': return shelf('net', 'mast')
    case 'flock': case 'allShows': {
      if (!a.sky) return null
      const flies = a.area.sky!.flyers.length
      return shelf('net', flies >= NET.flock || flies >= a.sky.room ? 'mast' : 'flyer')
    }
  }
}
