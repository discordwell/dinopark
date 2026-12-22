/**
 * An area at the cut (R253's night half, 10 section 7: "At night an area is a level: its heart is a place made by hand
 * ...; the rest is what the player built"): its site handed to today's night as the zoo's is (frontback/night.ts), with
 * what the zoo had not written so that the night can read it. The herds on the ranges are the night's packs on open
 * ground; the heart's pieces and the resorts go as `ParkState.stands`, each with how it stands, its floors, its height
 * and what is in it, for whoever shapes the night's ground to raise (home/world-*); until then a solid one is a solid
 * block, and an open floor is open ground. What the night cannot do without and the area has not (a command center, a
 * shelter, stations) is stood by the zoo's own rules on free ground, unpaid, as the test door does for a young zoo.
 */
import type { Seed } from '../../contract/ids.ts'
import type { GameState } from '../../contract/game.ts'
import type { LevelPack } from '../../contract/level.ts'
import type { PackSpecies, ParkStand, ParkState, SpeciesId } from '../../contract/park.ts'
import { startBreach } from '../breach/start.ts'
import { HEART, type HeartId } from '../data/areas.ts'
import { ROUNDS } from '../data/frontBack.ts'
import { PACKS } from '../data/species.ts'
import { act, type PlaceableBuilding } from '../frontback/actions.ts'
import { parkStateOf } from '../frontback/night.ts'
import { H, KIND, TURNS, W, buildingsOf, cellOf, cheb, doorOf, squareCells, type FbGround, type FbPark } from '../frontback/park.ts'
import { uncoveredPath } from '../frontback/rules.ts'
import { newRisk } from '../park/newPark.ts'
import { cutAt, type Cut } from '../testing/cut.ts'
import { LENT_M, pieceCells } from './site.ts'
import { areaOf, type Area, type Isle } from './state.ts'

/** The things that stand in an area besides pens and the zoo's own buildings, as the night is told of them. */
export function standsOf(area: Area): ParkStand[] {
  const pieces = HEART[area.id].pieces.map((p): ParkStand => ({ key: p.key, what: p.what, cells: pieceCells(p), x: p.x, y: p.y, w: p.w, d: p.d, turn: p.turn, walls: p.walls, storeys: p.storeys, highM: p.highM, inside: p.inside }))
  const resorts = area.resorts.filter((r) => !r.given).map((r): ParkStand => ({
    key: `resort${r.id}`, what: 'resort', cells: squareCells(r.corner, r.side)!, x: r.corner % W, y: Math.floor(r.corner / W), w: r.side, d: r.side, turn: r.turn,
    walls: 'rooms', storeys: 3, highM: 36, inside: 'a lobby, a kitchen, corridors of rooms, shutters',
  }))
  return [...pieces, ...resorts]
}

/** An area as the ground of a small escape (core/control): its site, with what else stands in it. */
export const fieldOf = (area: Area): FbPark => ({ ...area.site, stands: standsOf(area) })

/** Stands a building the night needs on the free ground nearest `near`; the park as it was where none fits. */
function stand(park: FbPark, kind: PlaceableBuilding, near: number, far = 0): FbPark {
  const corners = Array.from({ length: W * H }, (_, c) => c).filter((c) => park.kind[c] === KIND.free && cheb(c, near) >= far).sort((a, b) => cheb(a, near) - cheb(b, near) || a - b)
  for (const corner of corners) for (const turn of TURNS) {
    const out = act(park, { type: 'building', kind, corner, turn })
    if (out.ok) return out.park
  }
  return park
}

function standPen(park: FbPark, species: SpeciesId, near: number): FbPark {
  const corners = Array.from({ length: W * H }, (_, c) => c).filter((c) => park.kind[c] === KIND.free && cheb(c, near) >= 5).sort((a, b) => cheb(a, near) - cheb(b, near) || a - b)
  for (const corner of corners) for (const turn of TURNS) {
    const out = act(park, { type: 'pen', species, corner, turn, fence: 'wire' })
    if (out.ok) return out.park
  }
  return park
}

/** The area's site as the night's park: its ranges as grounds, and every building the night cannot do without. */
export function nightPark(area: Area): FbPark {
  const ranges = new Map(area.ranges.map((r) => [r.id, r]))
  const grounds: FbGround[] = area.site.grounds.flatMap((g) => {
    const r = ranges.get(g.id)
    const lives = r?.pack ?? r?.prey
    return lives ? [{ ...g, use: r!.hunted ? 'hunt' as const : 'safari' as const, species: lives.kind, head: lives.n, name: 'the open range' }] : []
  })
  let park: FbPark = { ...area.site, cashM: LENT_M, round: ROUNDS.length - 1, grounds }
  const door = doorOf(buildingsOf(park, 'visitorCenter')[0]!)
  // Today's night is led by a pen's animal: an area of ranges alone lends one of its herd a pen.
  if (!park.pens.length) park = standPen(park, grounds[0]?.species ?? 'gallimimus', door)
  if (!buildingsOf(park, 'control').length) park = stand(park, 'control', door, 4)
  if (!buildingsOf(park, 'shelter').length) park = stand(park, 'shelter', cellOf(W - 4, H - 4))
  for (let i = 0; i < 6; i++) {
    const bare = uncoveredPath(park)[0]
    if (bare === undefined) break
    park = stand(park, 'station', bare, 1)
  }
  return { ...park, cashM: 0 }
}

export interface AreaNight { readonly heart: HeartId; readonly park: FbPark; readonly state: ParkState }
export function areaNight(isle: Isle, heart: HeartId): AreaNight | null {
  const area = areaOf(isle, heart)
  if (!area) return null
  const park = nightPark(area)
  return { heart, park, state: { ...parkStateOf(park), stands: standsOf(area) } }
}

/**
 * The night on an area, cut now. It is cut as a park past its bell is, so that the cut supplies nothing: the old rules
 * it places a missing station by do not know what else stands on the ground, and stood one inside the lodge.
 */
export function cutArea(isle: Isle, heart: HeartId): (Cut & { readonly park: FbPark }) | null {
  const night = areaNight(isle, heart)
  if (!night) return null
  const cut = cutAt({ version: 1, act: 'ipo', seed: isle.seed as Seed, park: night.state, risk: newRisk() } as unknown as GameState)
  const level = { ...cut.act.level, packs: ownPacks(isle, areaOf(isle, heart)!, cut.act.level.packs) }
  return { ...cut, park: night.park, act: { ...cut.act, level, breach: startBreach(cut.act.park, cut.act.risk, level) } }
}

const hunterOf = (s: SpeciesId | undefined): PackSpecies[] => (s === 'velociraptor' || s === 'dilophosaurus' ? [s] : [])
/** The hunters of an area that go in packs, by its pens and its ranges, each kind once. */
const huntersOf = (a: Area): PackSpecies[] => [...new Set([...a.site.pens.flatMap((p) => hunterOf(p.species)), ...a.ranges.flatMap((r) => hunterOf(r.pack?.kind))])]
/**
 * R141, the owner's (2026-12-19): "we need the hostile dinosaur pool to draw from the pool of dinosaurs in your park." The
 * cut makes up the packs an area is short of with raptors (05's, marked temporary there); on the island what hunts is of
 * the area's own kinds, turn about, or of the island's where nothing in the area hunts in packs; a range's pack is its own kind.
 */
function ownPacks(isle: Isle, area: Area, packs: readonly LevelPack[]): readonly LevelPack[] {
  const here = huntersOf(area), own = here.length ? here : [...new Set(isle.areas.flatMap(huntersOf))]
  if (!own.length) return packs
  let n = 0
  return packs.map((p) => {
    if (p.species === 'compy') return p
    const c = p.cause, range = c.kind === 'ground' ? hunterOf(area.ranges.find((r) => r.id === (c.ground as number))?.pack?.kind)[0] : undefined
    const species = range ?? (c.kind === 'scatter' || !own.includes(p.species) ? own[n++ % own.length]! : p.species)
    return species === p.species ? p : { ...p, species, strength: PACKS[species].strength }
  })
}
