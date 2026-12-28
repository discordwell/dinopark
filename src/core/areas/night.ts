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
import type { AreaDay } from '../../contract/paper.ts'
import type { LevelPack } from '../../contract/level.ts'
import type { PackSpecies, ParkRoamer, ParkStand, ParkState, ParkStray, SpeciesId } from '../../contract/park.ts'
import { penId } from '../ids.ts'
import { startBreach } from '../breach/start.ts'
import { NURSERY, heartOf, type HeartId } from '../data/areas.ts'
import { BUILDING_SIDE, ROUNDS } from '../data/frontBack.ts'
import { PACKS } from '../data/species.ts'
import { act, type PlaceableBuilding } from '../frontback/actions.ts'
import { parkStateOf } from '../frontback/night.ts'
import { H, KIND, TURNS, W, buildingsOf, cellOf, cheb, doorOf, doorSide, squareCells, xOf, yOf, type FbGround, type FbPark, type FbPen } from '../frontback/park.ts'
import { uncoveredPath } from '../frontback/rules.ts'
import { newRisk } from '../park/newPark.ts'
import { cutAt, type Cut } from '../testing/cut.ts'
import { breedOf } from './bred.ts'
import { emptyOf, emptyPens } from './empty.ts'
import { coveredBy } from './net.ts'
import { looseIn } from './roamers.ts'
import { LENT_M, pieceCells } from './site.ts'
import { areaOf, type Area, type Isle, type Resort } from './state.ts'

/** What he called a house, for its door and the map (D363). */
const calledSo = (r: Resort | undefined): Pick<ParkStand, 'name'> => (r?.name === undefined ? {} : { name: r.name })
/** The things that stand in an area besides pens and the zoo's own buildings, as the night is told of them. */
export function standsOf(area: Area): ParkStand[] {
  const pieces = heartOf(area).pieces.map((p): ParkStand => ({ key: p.key, what: p.what, cells: pieceCells(p), x: p.x, y: p.y, w: p.w, d: p.d, turn: p.turn, walls: p.walls, storeys: p.storeys, highM: p.highM, inside: p.inside, ...(p.what === 'hotel' ? calledSo(area.resorts.find((r) => r.given)) : {}) }))
  const resorts = area.resorts.filter((r) => !r.given).map((r): ParkStand => ({
    key: `resort${r.id}`, what: 'resort', cells: squareCells(r.corner, r.side)!, x: r.corner % W, y: Math.floor(r.corner / W), w: r.side, d: r.side, turn: r.turn,
    walls: 'rooms', storeys: 3, highM: 36, inside: 'a lobby, a kitchen, corridors of rooms, shutters', ...calledSo(r),
  }))
  const nursery = area.nursery ? [{
    key: 'ownNursery', what: 'lampHouse', cells: squareCells(area.nursery.corner, NURSERY.side)!, x: area.nursery.corner % W, y: Math.floor(area.nursery.corner / W), w: NURSERY.side, d: NURSERY.side, turn: area.nursery.turn,
    walls: 'rooms', storeys: 1, highM: 16, inside: 'a warm room of eggs under lamps with one door, a yard before it with a low rail and a hut one crawls into',
  } satisfies ParkStand] : []
  return [...pieces, ...resorts, ...nursery, ...cliffStands(area)]
}

/** The rock a mast stands on, metres, and the mast's head over the ground: as the day draws them (looks/brochure/areas/cliffs/seam.ts). */
const CRAG_M = 22, HEAD_M = 52, DECK_M = 15
/**
 * The cliffs' (R275): each rock on its own square, with its mast where one stands; each lookout; and the net itself, by
 * the squares it covers, hung from the head of every 'mast'. The net is over the ground and stops nobody: it is here so
 * that whoever raises this heart can hang what is left of it.
 */
function cliffStands(area: Area): ParkStand[] {
  const { sky, site } = area
  if (!sky) return []
  const one = (key: string, what: string, c: number, side: number, rest: Pick<ParkStand, 'turn' | 'walls' | 'storeys' | 'highM' | 'inside'>): ParkStand => ({ key, what, cells: squareCells(c, side)!, x: c % W, y: Math.floor(c / W), w: side, d: side, ...rest })
  // A rock looks one way as well as another, so no two beside each other look the same.
  const faces = (c: number): ParkStand['turn'] => TURNS[(3 * (c % W) + Math.floor(c / W)) % TURNS.length]!
  const rocks = site.terrain.flatMap((t, c) => (t !== 'ridge' ? [] : [sky.masts.includes(c)
    ? one(`mast${c}`, 'mast', c, 1, { turn: faces(c), walls: 'solid', storeys: 0, highM: HEAD_M, inside: `a rock ${CRAG_M} m high to go round, rungs up the mast on it, ropes that run from its head` })
    : one(`crag${c}`, 'crag', c, 1, { turn: faces(c), walls: 'solid', storeys: 0, highM: CRAG_M, inside: 'a rock to go round or press against, a ledge halfway up' })]))
  const decks = sky.lookouts.map((l) => one(`lookout${l.id}`, 'lookout', l.corner, 2, { turn: l.turn, walls: 'solid', storeys: 1, highM: DECK_M, inside: 'four legs to stand between, a stair up its back, a deck in the open that sees the whole area and is seen from it' }))
  const under = coveredBy(sky.masts), xs = under.map((c) => c % W), ys = under.map((c) => Math.floor(c / W))
  const x = Math.min(...xs), y = Math.min(...ys)
  const net: ParkStand = { key: 'net', what: 'net', cells: [...under], x, y, w: Math.max(...xs) - x + 1, d: Math.max(...ys) - y + 1, turn: 'south', walls: 'open', storeys: 0, highM: HEAD_M, inside: `the net, hung from every mast's head, its sides down to the ground; ${sky.flyers.length} pteranodons lived in it: ${sky.flyers.map((f) => f.name).join(', ')}` }
  return [...rocks, ...decks, net]
}

/** An area as the ground of a small escape (core/control): its site, with what else stands in it. The cliffs' rocks are in the site's own ground, and their net hangs over it all. */
export function fieldOf(area: Area): FbPark {
  let field = fields.get(area)
  if (!field) fields.set(area, (field = { ...area.site, stands: standsOf(area).filter((s) => !['net', 'mast', 'crag'].includes(s.what)) }))
  return field
}
const fields = new WeakMap<Area, FbPark>()

/** Stands a building the night needs on the free ground nearest `near`, by how far `off` it first; the park as it was where none fits. */
function stand(park: FbPark, kind: PlaceableBuilding, near: number, far = 0, off: (corner: number) => number = () => 0): FbPark {
  const corners = Array.from({ length: W * H }, (_, c) => c).filter((c) => park.kind[c] === KIND.free && cheb(c, near) >= far).sort((a, b) => off(a) - off(b) || cheb(a, near) - cheb(b, near) || a - b)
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

/** A number no pen has, for one that is out and whose pen is not on this ground. */
const STRAY_PEN = 900
/** Everyone who got away by day and is out still (R331), by name and with its record, as the night on this area is told of them. */
export function straysOf(isle: Cuttable, area: Area): ParkStray[] {
  return (isle.lost ?? []).map((l): ParkStray => {
    const own = l.from.area === area.id ? emptyOf(area.site, l.from.pen) : undefined, here = own !== undefined && own.empty.pen.name === l.animal.name, { species, name, coat, genes } = l.animal
    return { pen: penId(here ? l.from.pen : STRAY_PEN + l.key), here, name, species, ...(coat ? { coat } : {}), ...(genes ? { genes } : {}), days: isle.day === undefined ? 0 : isle.day - l.day, tries: l.tries }
  })
}

/** The area's site as the night's park: its ranges as grounds, and every building the night cannot do without. `empty`: the pens whose animal is out, which stand as they did. */
export function nightPark(area: Area, empty: readonly FbPen[] = []): FbPark {
  const ranges = new Map(area.ranges.map((r) => [r.id, r]))
  const grounds: FbGround[] = area.site.grounds.flatMap((g) => {
    const r = ranges.get(g.id)
    const lives = r?.pack ?? r?.prey
    return lives ? [{ ...g, use: r!.hunted ? 'hunt' as const : 'safari' as const, species: lives.kind, head: lives.n, name: 'the open range' }] : []
  })
  let park: FbPark = { ...area.site, cashM: LENT_M, round: ROUNDS.length - 1, grounds, pens: [...area.site.pens, ...empty].sort((p, q) => p.id - q.id) }
  const door = doorOf(buildingsOf(park, 'visitorCenter')[0]!)
  // Today's night is led by a pen's animal: an area of ranges alone lends one of its herd a pen.
  if (!park.pens.length) park = standPen(park, grounds[0]?.species ?? 'gallimimus', door)
  if (!buildingsOf(park, 'control').length) park = stand(park, 'control', door, 4)
  // The way off by air: beside the area's own strip where it has one (R280), else in the far corner.
  const strip = heartOf(area).pieces.find((p) => p.what === 'strip')
  // Nearest to any of the strip, its two ends too: asked of its middle alone, one whose player had filled the ground there had its helicopters 230 metres off.
  const beside = strip && ((c: number): number => Math.max(strip.x - xOf(c) - BUILDING_SIDE, xOf(c) - strip.x - strip.w, strip.y - yOf(c) - BUILDING_SIDE, yOf(c) - strip.y - strip.d, 0))
  if (!buildingsOf(park, 'shelter').length) park = strip === undefined ? stand(park, 'shelter', cellOf(W - 4, H - 4)) : stand(park, 'shelter', cellOf(strip.x + strip.w, strip.y + Math.floor(strip.d / 2)), 0, beside)
  for (let i = 0; i < 6; i++) {
    const bare = uncoveredPath(park)[0]
    if (bare === undefined) break
    park = stand(park, 'station', bare, 1)
  }
  return { ...park, cashM: 0 }
}

export interface AreaNight { readonly heart: HeartId; readonly park: FbPark; readonly state: ParkState }
/** What of the island a night on one of its areas is cut from. */
export type Cuttable = Pick<Isle, 'seed' | 'areas' | 'bred'> & Partial<Pick<Isle, 'lost' | 'day'>>
export function areaNight(isle: Cuttable, heart: HeartId): AreaNight | null {
  const area = areaOf(isle, heart)
  if (!area) return null
  const strays = straysOf(isle, area), out = new Set(strays.filter((s) => s.here).map((s) => s.pen as number))
  const laid = nightPark(area, emptyPens(area.site).filter((g) => out.has(g.id)).map((g) => g.empty.pen))
  // A small zone with nobody in it and no room for the pen a night is led by, a resort of one square, has none: no night goes into it, and nothing of it is seen from the road.
  if (laid.pens.length === 0) return null
  const park: FbPark = { ...laid, pens: laid.pens.map((p) => { const breed = p.genes && breedOf(isle.bred, p.species, p.genes)?.name; return breed ? { ...p, breed } : p }) }
  // "Oh we had to turn back": what flies on this island met the helicopters, whichever area the night is on (08 section 6.2).
  const aviary = isle.areas.some((a) => a.sky && a.sky.flyers.length > 0)
  const state = parkStateOf(park)
  // Whoever has a name on one of its ranges (R425).
  const roamers = looseIn(area).map(({ who: { id, name, species, coat, genes }, range }): ParkRoamer => ({ pen: penId(id), ground: range.id, name, species, ...(coat ? { coat } : {}), ...(genes ? { genes } : {}) }))
  // 316: each hut looks the way it does by day, its door to the walk it was set by.
  const hutTurns = Object.fromEntries(buildingsOf(park, 'station').map((b) => [doorSide(b) as number, ({ south: 0, east: 1, north: 2, west: 3 } as const)[b.turn]]))
  return { heart, park, state: { ...state, hutTurns, pens: state.pens.map((p) => (out.has(p.id) ? { ...p, strayed: true as const } : p)), stands: standsOf(area), ...(aviary ? { aviary: true as const } : {}), ...(strays.length ? { strays } : {}), ...(roamers.length ? { roamers } : {}) } }
}

/**
 * The night on an area, cut now. It is cut as a park past its bell is, so that the cut supplies nothing: the old rules
 * it places a missing station by do not know what else stands on the ground, and stood one inside the lodge.
 */
export function cutArea(isle: Cuttable, heart: HeartId, shut = false): (Cut & { readonly park: FbPark & { readonly asLeft: AreaDay } }) | null {
  const night = areaNight(isle, heart)
  if (!night) return null
  // `shut`: nobody has got out, and the ranges' fences stand (R444, a visit on a calm night).
  const park = shut ? { ...night.state, shut: true as const, ...(night.state.grounds ? { grounds: night.state.grounds.map((g) => ({ ...g, out: false })) } : {}) } : night.state
  const cut = cutAt({ version: 1, act: 'ipo', seed: isle.seed as Seed, park, risk: newRisk() } as unknown as GameState)
  const area = areaOf(isle, heart)!, level = { ...cut.act.level, packs: ownPacks(isle, area, cut.act.level.packs) }
  return { ...cut, park: { ...night.park, asLeft: { seed: isle.seed, area, breeds: isle.bred.breeds } }, act: { ...cut.act, level, breach: startBreach(cut.act.park, cut.act.risk, level) } }
}

const hunterOf = (s: SpeciesId | undefined): PackSpecies[] => (s === 'velociraptor' || s === 'dilophosaurus' ? [s] : [])
/** The hunters of an area that go in packs, by its pens and its ranges, each kind once. */
const huntersOf = (a: Area): PackSpecies[] => [...new Set([...a.site.pens.flatMap((p) => hunterOf(p.species)), ...a.ranges.flatMap((r) => hunterOf(r.pack?.kind))])]
/**
 * R141, the owner's (2026-12-19): "we need the hostile dinosaur pool to draw from the pool of dinosaurs in your park." The
 * cut makes up the packs an area is short of with raptors (05's, marked temporary there); on the island what hunts is of
 * the area's own kinds, turn about, or of the island's where nothing in the area hunts in packs; a range's pack is its own kind.
 */
function ownPacks(isle: Cuttable, area: Area, packs: readonly LevelPack[]): readonly LevelPack[] {
  // One that got away hunts too, wherever its pen is, and leads a pack of its kind (R331, breach/strays.ts).
  const out = (isle.lost ?? []).flatMap((l) => hunterOf(l.animal.species)), here = [...new Set([...out, ...huntersOf(area)])], own = here.length ? here : [...new Set(isle.areas.flatMap(huntersOf))]
  if (!own.length) return packs
  let n = 0
  return packs.map((p) => {
    if (p.species === 'compy') return p
    const c = p.cause, range = c.kind === 'ground' ? hunterOf(area.ranges.find((r) => r.id === (c.ground as number))?.pack?.kind)[0] : undefined
    const species = range ?? (c.kind === 'scatter' || !own.includes(p.species) ? own[n++ % own.length]! : p.species)
    return species === p.species ? p : { ...p, species, strength: PACKS[species].strength }
  })
}
