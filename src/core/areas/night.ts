/**
 * An area at the cut (R253's night half, 10 section 7: "At night an area is a level: its heart is a place made by hand
 * ...; the rest is what the player built"): its site handed to today's night as the zoo's is (frontback/night.ts), with
 * what the zoo had not written so that the night can read it. The herds on the ranges are the night's packs on open
 * ground; the heart's pieces and the resorts go as `ParkState.stands`, each with how it stands, its floors, its height
 * and what is in it, for whoever shapes the night's ground to raise (home/world-*); until then a solid one is a solid
 * block, and an open floor is open ground. What the area has not (a shelter, guards' stations) the night has not either.
 */
import type { Seed, SiteCell } from '../../contract/ids.ts'
import type { GameState } from '../../contract/game.ts'
import type { AreaDay } from '../../contract/paper.ts'
import type { LevelPack } from '../../contract/level.ts'
import type { DayHouse, LaidByDay, PackSpecies, ParkHerd, ParkRoamer, ParkStand, ParkState, ParkStray, SpeciesId } from '../../contract/park.ts'
import { penId } from '../ids.ts'
import { startBreach } from '../breach/start.ts'
import { handedOver } from '../convert/handOver.ts'
import type { ConvertedPark, Day } from '../convert/kinds.ts'
import { converted } from '../convert/table.ts'
import { NURSERY, heartOf, type Hearted, type HeartId } from '../data/areas.ts'
import { ROUNDS } from '../data/frontBack.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { PACKS } from '../data/species.ts'
import { growthOf } from '../frontback/growth.ts'
import { YAW, laidByDay, yardHouse } from '../frontback/meadow.ts'
import { gatesByDay, parkStateOf } from '../frontback/night.ts'
import { underArches } from '../frontback/staffWay.ts'
import { ownCoastersOf, ownCornersOf, ownParkOf } from '../frontback/ownPark.ts'
import { isSolid, H, KIND, TURNS, W, buildingsOf, cellOf, cheb, doorOf, doorSide, squareCells, xOf, yOf, type FbGround, type FbPark, type FbPen } from '../frontback/park.ts'
import { newRisk } from '../park/newPark.ts'
import { cutAt, type Cut } from '../testing/cut.ts'
import { breedOf } from './bred.ts'
import { emptyOf, emptyPens } from './empty.ts'
import { coveredBy } from './net.ts'
import { rideGates } from './ride.ts'
import { looseIn, namelessIn } from './roamers.ts'
import { pieceCells } from './site.ts'
import { areaOf, type Area, type Crate, type Isle, type Resort } from './state.ts'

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

/**
 * What else has walls or an arch by day in an area: its keepers' yards (the first of them is what the zoo's rules call the laboratory), the halt its road ends at, where the landing has its visitor center,
 * and the arches of its trail and its jeeps. The day draws them (game/areas/areaEntities.ts), and the night the same.
 */
export function dayHouses(area: Area): DayHouse[] {
  const { halt, jeepGate } = heartOf(area), gates = rideGates(area)
  const arch = (key: string, what: DayHouse['what'], x: number, z: number): DayHouse => ({ key, what, at: { x, z }, facing: 0, scale: 1, cells: [] })
  return [
    ...area.site.buildings.filter((b) => b.kind === 'lab' || b.kind === 'yard').map(yardHouse),
    ...(area.id === 'landing' ? [] : [{ key: 'halt', what: 'halt', at: { x: (halt.x + 1) * M, z: (halt.y + 1) * M }, facing: YAW[halt.turn], scale: 1, cells: squareCells(cellOf(halt.x, halt.y), 2)! as SiteCell[] } satisfies DayHouse]),
    ...(gates === null ? [] : [gates.out, gates.home].map((c, i) => arch(`rideGate:${i}`, 'rideGate', (xOf(c) + 0.5) * M, yOf(c) * M + 2))),
    ...(!jeepGate ? [] : [arch('jeepGate', 'jeepGate', (jeepGate[0]![0] + jeepGate.length / 2) * M, jeepGate[0]![1] * M + 1)]),
  ]
}

/** Those that wait in a zone in their crates. */
export const cratesAt = (id: HeartId, crates: readonly Crate[]): Crate[] => crates.filter((c) => (c.at ?? 'landing') === id)
/** Where each stands: the zoo's animals wait by the plane, and one crated up in another area beside its road until it is sent for. */
export const crateStands = (area: Hearted, crates: readonly Crate[]): readonly { readonly crate: Crate; readonly x: number; readonly z: number }[] => {
  const { id } = area, { halt } = heartOf(area), east = halt.turn === 'east' || halt.turn === 'west'
  return cratesAt(id, crates).slice(0, 11).map((crate, i) => ({ crate, ...(id === 'landing' ? { x: 2.72 * M, z: (4.1 + i * 1.12) * M } : { x: (halt.x + (halt.turn === 'west' ? 1.4 - i * 1.1 : (east ? 0.6 : 3) + i * 1.1)) * M, z: (halt.y + (east ? 2.7 : 0.6)) * M }) }))
}

const NOTHING_LAID: LaidByDay = { walk: [], joins: [], lane: [], doors: [], ride: [], growth: [], houses: [], trees: [], lamps: [], beside: [] }
/** The day of a zone, as the day reads it, for the one conversion (core/convert). `park`: its site, with the pens in it whose animal broke out. What cannot be read is told in `unread`, and a night goes on without it. */
export function zoneDay(area: Area, park: FbPark = area.site, crates: readonly Crate[] = []): Day {
  const unread: string[] = []
  const read = <T,>(what: string, or: T, of: () => T): T => { try { return of() } catch (e) { unread.push(`${what} of the day: ${String(e)}`); return or } }
  const houses = read('the houses', [], () => dayHouses(area))
  return {
    area, park, houses, crates: read('the crates', [], () => crateStands(area, crates)), stands: read('the hearts', [], () => standsOf(area)), laid: read('the ways', NOTHING_LAID, () => laidByDay(area.site, area.ride ?? [], houses)),
    own: read('the garden and the lines', undefined, () => ownParkOf(park)), coasters: read('the coasters', undefined, () => ownCoastersOf(park)), corners: read('the walks\' looks', undefined, () => ownCornersOf(park)), unread,
  }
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
/** The squares about the command center: a band of light lies on them, and the banks had cut pieces out of it (D291, "a purple band with square holes", named three times). */
export const roundTheDome = ({ site }: Pick<Area, 'site'>): readonly number[] =>
  buildingsOf(site, 'control').flatMap(({ corner }) => [-1, 0, 1, 2].flatMap((dy) => [-1, 0, 1, 2].map((dx) => cellOf(xOf(corner) + dx, yOf(corner) + dy)))).filter((c) => c >= 0)
/** The squares of an area that lie level by day whatever the land does round them, besides what its site says (view/dayRelief.ts). */
export const levelIn = (area: Area): readonly number[] => [...fieldOf(area).stands!.flatMap((s) => s.cells), ...(area.ride ?? []), ...roundTheDome(area), ...underArches(area.site)]

/** A number no pen has, for one that is out and whose pen is not on this ground. */
const STRAY_PEN = 900
/** Everyone who got away by day and is out still (R331), by name and with its record, as the night on this area is told of them. */
export function straysOf(isle: Cuttable, area: Area): ParkStray[] {
  return (isle.lost ?? []).map((l): ParkStray => {
    const own = l.from.area === area.id ? emptyOf(area.site, l.from.pen) : undefined, here = own !== undefined && own.empty.pen.name === l.animal.name, { species, name, coat, genes } = l.animal
    return { pen: penId(here ? l.from.pen : STRAY_PEN + l.key), here, name, species, ...(coat ? { coat } : {}), ...(genes ? { genes } : {}), days: isle.day === undefined ? 0 : isle.day - l.day, tries: l.tries }
  })
}

/** The squares one walks to from the door of the guests' house, over open ground and his ways and through nothing that stands: a square between the strip and the river had no way to it, and no night could be cut (islands 10 to 17). */
function walkedTo(site: FbPark): ReadonlySet<number> {
  const on = (c: number): boolean => !isSolid(site.kind[c]!) && (site.terrain[c] !== 'water' || site.kind[c] !== KIND.free), queue = [doorOf(buildingsOf(site, 'visitorCenter')[0]!)], seen = new Set(queue)
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = [xOf(queue[i]!), yOf(queue[i]!)]
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const n = cellOf(x + dx, y + dy); if (n >= 0 && !seen.has(n) && on(n)) { seen.add(n); queue.push(n) } }
  }
  return seen
}

/**
 * The square beside the area's own strip (R280) where the way off by air is, the nearest to the strip's middle with nothing on it; undefined where it has no strip. (Till 2026-12-27 a shelter stood there that
 * he had never built, and stations wherever a walk had none.)
 */
function besideStrip(area: Area): SiteCell | undefined {
  const strip = heartOf(area).pieces.find((p) => p.what === 'strip')
  if (strip === undefined) return undefined
  const { kind, terrain } = area.site, reached = walkedTo(area.site), grown = new Set(growthOf(area.site, area.ride ?? []).map((g) => g.cell)), middle = cellOf(strip.x + strip.w, strip.y + Math.floor(strip.d / 2))
  const beside = Array.from({ length: W * H }, (_, c) => c).filter((c) => kind[c] === KIND.free && terrain[c] === 'open' && !grown.has(c) && reached.has(c) &&
    Math.max(strip.x - xOf(c), xOf(c) - strip.x - strip.w + 1, 0) + Math.max(strip.y - yOf(c), yOf(c) - strip.y - strip.d + 1, 0) === 1)
  return beside.sort((a, b) => cheb(a, middle) - cheb(b, middle) || a - b)[0] as SiteCell | undefined
}

/** The area's site as the night's park: its ranges as grounds. `empty`: the pens whose animal is out, which stand as they did. */
export function nightPark(area: Area, empty: readonly FbPen[] = []): FbPark {
  const ranges = new Map(area.ranges.map((r) => [r.id, r]))
  const grounds: FbGround[] = area.site.grounds.flatMap((g) => {
    const r = ranges.get(g.id)
    const lives = r?.pack ?? r?.prey
    return lives ? [{ ...g, use: r!.hunted ? 'hunt' as const : 'safari' as const, species: lives.kind, head: lives.n, name: 'the field' }] : []
  })
  return { ...area.site, cashM: 0, round: ROUNDS.length - 1, grounds, pens: [...area.site.pens, ...empty].sort((p, q) => p.id - q.id) }
}

export interface AreaNight { readonly heart: HeartId; readonly park: FbPark; readonly state: ParkState; /** The zone converted (core/convert), of which `state` has what has gone over to it. */ readonly zone: ConvertedPark }
/** What of the island a night on one of its areas is cut from. */
export type Cuttable = Pick<Isle, 'seed' | 'areas' | 'bred'> & Partial<Pick<Isle, 'lost' | 'day' | 'crates'>>
export function areaNight(isle: Cuttable, heart: HeartId, ridden?: number): AreaNight | null {
  const area = areaOf(isle, heart)
  if (!area) return null
  const strays = straysOf(isle, area), out = new Set(strays.filter((s) => s.here).map((s) => s.pen as number))
  const laid = nightPark(area, emptyPens(area.site).filter((g) => out.has(g.id)).map((g) => g.empty.pen))
  const park: FbPark = { ...laid, pens: laid.pens.map((p) => { const breed = p.genes && breedOf(isle.bred, p.species, p.genes)?.name; return breed ? { ...p, breed } : p }) }
  // "Oh we had to turn back": what flies on this island met the helicopters, whichever area the night is on (08 section 6.2).
  const aviary = isle.areas.some((a) => a.sky && a.sky.flyers.length > 0)
  const day = zoneDay(area, park, isle.crates), zone = converted(day), { stands, laid: lies, ...his } = handedOver(zone, day.own?.cells ?? [])
  const all = parkStateOf(park, his, new Set((stands ?? []).flatMap((s) => (s.walls === 'solid' || s.walls === 'rooms' ? s.cells : [])))), strip = all.noShelter === true ? besideStrip(area) : undefined
  // With no pen here it is led by what hunts on its range, or, where nothing does, by what hunts on the island. (Till 2026-12-28 such a zone was lent a pen he had never built.)
  const led = park.pens.some((p) => !out.has(p.id) && p.id !== ridden) ? undefined : [...huntersOf(area), ...isle.areas.flatMap(huntersOf)][0] ?? 'velociraptor'
  const state: ParkState = { ...all, ...(led === undefined ? {} : { led }), laid: lies, ...(strip === undefined ? {} : { strongpoint: strip }) }
  // Whoever has a name on one of its ranges (R425).
  const roamers = looseIn(area).map(({ who: { id, name, species, coat, genes }, range }): ParkRoamer => ({ pen: penId(id), ground: range.id, name, species, ...(coat ? { coat } : {}), ...(genes ? { genes } : {}) }))
  const herds = area.ranges.flatMap((r): ParkHerd[] => (r.prey && namelessIn(r, 'prey') > 0 ? [{ ground: r.id, species: r.prey.kind, head: namelessIn(r, 'prey') }] : []))
  // 316: each hut looks the way it does by day, its door to the walk it was set by.
  const hutTurns = Object.fromEntries(buildingsOf(park, 'station').map((b) => [doorSide(b) as number, ({ south: 0, east: 1, north: 2, west: 3 } as const)[b.turn]]))
  return { heart, park, zone, state: { ...state, hutTurns, pens: gatesByDay(park, state.pens).map((p) => (out.has(p.id) ? { ...p, strayed: true as const } : (p.id as number) === ridden ? { ...p, ridden: true as const } : p)), stands, ...(zone.failed.length === 0 ? {} : { unsaid: zone.failed }),...(aviary ? { aviary: true as const } : {}), ...(strays.length ? { strays } : {}), ...(roamers.length ? { roamers } : {}), ...(herds.length ? { herds } : {}) } }
}

/**
 * The night on an area, cut now. It is cut as a park past its bell is, so that the cut supplies nothing: the old rules
 * it places a missing station by do not know what else stands on the ground, and stood one inside the lodge.
 */
export function cutArea(isle: Cuttable, heart: HeartId, shut = false, ridden?: number): (Cut & { readonly park: FbPark & { readonly asLeft: AreaDay } }) | null {
  const night = areaNight(isle, heart, ridden)
  if (!night) return null
  // `shut`: nobody has got out, and the ranges' fences stand (R444, a visit on a calm night).
  const park = shut ? { ...night.state, shut: true as const, ...(night.state.grounds ? { grounds: night.state.grounds.map((g) => ({ ...g, out: false })) } : {}) } : night.state
  const cut = cutAt({ version: 1, act: 'ipo', seed: isle.seed as Seed, park, risk: newRisk() } as unknown as GameState)
  const area = areaOf(isle, heart)!, level = { ...cut.act.level, packs: ownPacks(isle, area, cut.act.level.packs) }
  return { ...cut, park: { ...night.park, asLeft: { seed: isle.seed, area, breeds: isle.bred.breeds } }, act: { ...cut.act, level, breach: startBreach(cut.act.park, cut.act.risk, level) } }
}

const hunterOf = (s: SpeciesId | undefined): (PackSpecies & SpeciesId)[] => (s === 'velociraptor' || s === 'dilophosaurus' ? [s] : [])
/** The hunters of an area that go in packs, by its pens and its ranges, each kind once. */
const huntersOf = (a: Area): (PackSpecies & SpeciesId)[] => [...new Set([...a.site.pens.flatMap((p) => hunterOf(p.species)), ...a.ranges.flatMap((r) => hunterOf(r.pack?.kind))])]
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
