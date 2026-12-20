/**
 * An island at the cut as today's night takes it (07 build order step 2; core round twelve, step 4): 2 by 2 of its
 * zones become the 720 by 480 m site `generateBreachLevel` reads, written as a builder's park (`FbPark`) and then as
 * the old core's `ParkState` by `parkStateOf`, so the night reads the island as it reads the zoo.
 *
 * - The block is the 2 by 2 that holds the landing (where the player wakes) and, where it can, a pack of hunters (else
 *   the night adds 05's raptors), then the leader's zone, then the most zones the player built, then the most attention.
 * - The landing's zone holds the visitor center and the lab (the airstrip), the control room (the room the night
 *   starts from) and the staff shelter (the strongpoint, the way out).
 * - Each pen of a zone in the block stands in its zone, or in the nearest of ours in the block with room; one none
 *   of ours can seat is left and counted. Its fence is a moat where rule 17 holds it and wire where it is out or a den
 *   (asks/gameplay.md: the night has no den).
 * - Each zone's herd and pack is a ground in its zone with the island's heads, thinned to what the zone's room left
 *   holds (the rest counted as left), a moat round a locked zone's and
 *   electric (out) round an open zone's; each station a station where the island's day draws it (core twenty, step 3:
 *   ISLAND_LOOK.open.stations, at the nearest spot the builder's rules allow); a block with none built gets one station
 *   at the landing's first station place, R179 (2)'s supplied weapon station.
 * - The leader is the island's (rule 17): a pen's animal; a herd's or a pack's eldest cannot lead yet (asks/gameplay.md).
 *
 * Every animal placed is one the island owns; what does not fit, or lives outside the block, is listed as left.
 */
import type { ParkState, SpeciesId } from '../../contract/park.ts'
import { BUILDING_SIDE, OPEN_GROUND, ROUNDS, START, type FenceKind } from '../data/frontBack.ts'
import { ISLAND_MAP, ISLAND_NIGHT, NIGHT_GROUND, NIGHT_GROUND_FIT, isHunterKind } from '../data/island.ts'
import { ISLAND_LOOK } from '../data/islandLook.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { act, type Action, type PlaceableBuilding } from '../frontback/actions.ts'
import { freeGrounds, groundSize, layGround } from '../frontback/grounds.ts'
import { parkStateOf } from '../frontback/night.ts'
import { H, KIND, N, TURNS, W, cellOf, doorOf, endsOf, newFbPark, sideOf, squareCells, xOf, yOf, type FbPark } from '../frontback/park.ts'
import { penId } from '../ids.ts'
import { SPECIES } from '../data/species.ts'
import { newRisk } from '../park/newPark.ts'
import { ratePark } from '../ratings/rate.ts'
import { cutReading, nightPairs, stationsAtTheCut, type Exhibit, type Manning, type PenNight } from './cut.ts'
import type { Island, OurZone, ZoneIndex } from './state.ts'
import { isOurs, zoneIndexOf } from './zones.ts'

/** Cells a zone takes on the night's site. */
export const ZONE_CELLS = { w: W / ISLAND_NIGHT.across, h: H / ISLAND_NIGHT.down } as const

export interface NightAnimal {
  readonly zone: ZoneIndex
  readonly species: SpeciesId
  readonly heads: number
  readonly from: 'pen' | 'herd' | 'pack'
}
/** An animal of the island's on the night's site: the pen's or the ground's id there. */
export interface PlacedAnimal extends NightAnimal {
  readonly id: number
  /** A pen's place in its zone's pens (the island's own pen, for the morning to match its dead and its break). */
  readonly pen?: number
}
/** One the night does not carry: its zone is outside the block, or the zone had no room left. */
export interface LeftAnimal extends NightAnimal { readonly why: 'outside' | 'no-room' }

export interface IslandNight {
  /** The block's top-left zone on the island's grid. */
  readonly block: { readonly x: number; readonly y: number }
  /** The four zones, in the site's order (top-left, top-right, bottom-left, bottom-right). */
  readonly zones: readonly ZoneIndex[]
  readonly park: FbPark
  readonly state: ParkState
  readonly placed: readonly PlacedAnimal[]
  readonly left: readonly LeftAnimal[]
  /** The island's leader (rule 17), and its pen on the site when it is a placed pen's animal. */
  readonly leader: Exhibit | null
  readonly leaderPen: number | null
  /**
   * Core twenty, step 3: each station on the site, by the zone it stands for and its place among that zone's stations,
   * with its manning at the cut (cutReading's, step 4); `supplied` is R179 (2)'s station for a block with none built.
   */
  readonly stations: readonly NightStation[]
  /** Edited by gameplay, round twenty (07 step 4): each placed pen's id on the site, its exhibit and its rule-17 state (cutReading's). */
  readonly pens: readonly { readonly id: number; readonly exhibit: Exhibit; readonly state: PenNight }[]
}

export interface NightStation {
  readonly id: number
  readonly zone: ZoneIndex
  readonly station: number
  readonly manning: Manning
  readonly supplied: boolean
}

/**
 * Where a zone's station `s` stands by day, as a cell of the zone on the night's site: the island's screen draws it at
 * ISLAND_LOOK.open.stations[s], local metres from the zone's middle, and a night zone is the island's zone at
 * CELL_WORLD_METRES a cell (360 by 240 m).
 */
export function dayStationCell(o: { x0: number; y0: number }, s: number): number {
  const [lx, lz] = ISLAND_LOOK.open.stations[Math.min(s, ISLAND_LOOK.open.stations.length - 1)]!
  const at = (local: number, cells: number): number => Math.max(0, Math.min(cells - 1, Math.floor(((cells * CELL_WORLD_METRES) / 2 + local) / CELL_WORLD_METRES)))
  return cellOf(o.x0 + at(lx, ZONE_CELLS.w), o.y0 + at(lz, ZONE_CELLS.h))
}

const inBlock = (w: { x: number; y: number }, z: { x: number; y: number }): boolean =>
  z.x >= w.x && z.x < w.x + ISLAND_NIGHT.across && z.y >= w.y && z.y < w.y + ISLAND_NIGHT.down

/** The 2 by 2 block: holds the landing; then a pack of hunters, the leader's zone, the most built zones, the most attention; then the first. */
export function nightBlock(island: Island): { readonly x: number; readonly y: number } {
  const land = island.zones[island.landing]!
  const reading = cutReading(island)
  const lead = reading.leaders[0]
  const built = new Set(reading.built)
  let top: { x: number; y: number } | null = null
  let topScore: number[] = []
  for (let y = Math.max(0, land.y - ISLAND_NIGHT.down + 1); y <= Math.min(land.y, ISLAND_MAP.h - ISLAND_NIGHT.down); y++) {
    for (let x = Math.max(0, land.x - ISLAND_NIGHT.across + 1); x <= Math.min(land.x, ISLAND_MAP.w - ISLAND_NIGHT.across); x++) {
      const w = { x, y }
      const inside = island.zones.filter((z) => inBlock(w, z))
      const score = [
        // The night's hostiles are the island's own only where a pack of hunters lives in the block (band.ts ownsItsNight).
        inside.some((z) => isOurs(z) && z.pack !== null && isHunterKind(z.pack.kind)) ? 1 : 0,
        lead && inBlock(w, island.zones[lead.zone]!) ? 1 : 0,
        inside.filter((z) => built.has(zoneIndexOf(z))).length,
        inside.reduce((s, z) => s + (isOurs(z) ? z.attention.zone : 0), 0),
      ]
      const first = score.findIndex((v, i) => v !== topScore[i])
      if (top === null || (first >= 0 && score[first]! > topScore[first]!)) { top = w; topScore = score }
    }
  }
  return top!
}

/** The site cells of a block zone: x0, y0 of its top-left cell. */
const originOf = (w: { x: number; y: number }, z: { x: number; y: number }): { x0: number; y0: number } => ({
  x0: (z.x - w.x) * ZONE_CELLS.w,
  y0: (z.y - w.y) * ZONE_CELLS.h,
})
const cellsOf = (o: { x0: number; y0: number }): number[] =>
  Array.from({ length: ZONE_CELLS.w * ZONE_CELLS.h }, (_, i) => cellOf(o.x0 + (i % ZONE_CELLS.w), o.y0 + Math.floor(i / ZONE_CELLS.w)))

/** The night's ground: each block zone's land as cells. */
function siteOf(island: Island, w: { x: number; y: number }): ('open' | 'forest' | 'ridge')[] {
  const terrain: ('open' | 'forest' | 'ridge')[] = Array.from({ length: N }, () => 'open')
  for (const z of island.zones.filter((q) => inBlock(w, q))) {
    const o = originOf(w, z)
    const g = NIGHT_GROUND[z.terrain]
    for (const c of cellsOf(o)) terrain[c] = g.ridgeRow && yOf(c) === o.y0 + Math.floor(ZONE_CELLS.h / 2) ? 'ridge' : g.ground
  }
  return terrain
}

/** A builder's park on `terrain` with the visitor center and the lab in the landing's zone, as `newFbPark` stands them on the site's south edge. */
function startIn(seed: number, terrain: readonly ('open' | 'forest' | 'ridge')[], o: { x0: number; y0: number }): FbPark {
  const base = newFbPark(seed, terrain)
  const kind = new Uint8Array(N), owner = new Int16Array(N).fill(-1)
  const pathParent = new Int16Array(N).fill(-2), laneParent = new Int16Array(N).fill(-2)
  const ground = terrain.slice()
  const y = o.y0 + ZONE_CELLS.h - BUILDING_SIDE
  const buildings = base.buildings.map((b) => ({ ...b, corner: cellOf(o.x0 + START.visitorCenterColumn + (b.kind === 'lab' ? START.labOffset : 0), y) }))
  for (const b of buildings) {
    for (const c of squareCells(b.corner, BUILDING_SIDE)!) { kind[c] = KIND.building; owner[c] = b.id; ground[c] = 'open' }
    const door = doorOf(b)
    ground[door] = 'open'
    if (b.kind === 'visitorCenter') { kind[door] = KIND.path; pathParent[door] = -1 } else { kind[door] = KIND.lane; laneParent[door] = -1 }
  }
  // The whole site is the park's, every species and building open, and the cash no limit: the island paid for all of it.
  return { ...base, terrain: ground, buildings, kind, owner, pathParent, laneParent, round: ROUNDS.length - 1, cashM: Number.MAX_SAFE_INTEGER }
}

/** Every corner and turn for a square of `side` inside the zone at `o`, nearest `near` first. */
function spotsIn(o: { x0: number; y0: number }, side: number, near: number): { corner: number; turn: (typeof TURNS)[number] }[] {
  const out: { corner: number; turn: (typeof TURNS)[number]; d: number }[] = []
  for (let y = o.y0; y <= o.y0 + ZONE_CELLS.h - side; y++) {
    for (let x = o.x0; x <= o.x0 + ZONE_CELLS.w - side; x++) {
      const d = Math.hypot(x + side / 2 - xOf(near), y + side / 2 - yOf(near))
      for (const turn of TURNS) out.push({ corner: cellOf(x, y), turn, d })
    }
  }
  return out.sort((a, b) => a.d - b.d || a.corner - b.corner)
}

/** The park with forest cleared to open ground on a square and its door: what the island's player built stands on cleared land. */
function cleared(park: FbPark, corner: number, side: number, turn: (typeof TURNS)[number]): FbPark {
  const cells = [...(squareCells(corner, side) ?? []), endsOf(corner, side, turn).front]
  if (!cells.some((c) => park.terrain[c] === 'forest')) return park
  return { ...park, terrain: park.terrain.map((t, c) => (t === 'forest' && cells.includes(c) ? 'open' : t)) }
}

/**
 * The first spot in the zones given, in order, where the action stands; null where none does. A building may clear
 * forest (`clear`); a pen stands on forest as the builder's rules let it.
 */
function standIn(park: FbPark, zones: readonly { x0: number; y0: number }[], side: number, near: (o: { x0: number; y0: number }) => number, make: (s: { corner: number; turn: (typeof TURNS)[number] }) => Action, clear = false): FbPark | null {
  for (const o of zones) {
    for (const s of spotsIn(o, side, near(o))) {
      const r = act(clear ? cleared(park, s.corner, side, s.turn) : park, make(s))
      if (r.ok) return r.park
    }
  }
  return null
}

const centreOf = (o: { x0: number; y0: number }): number => cellOf(o.x0 + Math.floor(ZONE_CELLS.w / 2), o.y0 + Math.floor(ZONE_CELLS.h / 2))

/** Where a zone's station is put on the night's site (core twenty: where the day draws it; the night before put it nearest the zone's anchor). */
export type StationSpot = (o: { x0: number; y0: number }, station: number, anchor: number) => number
const onTheDay: StationSpot = (o, s) => dayStationCell(o, s)

export function islandNight(island: Island, spot: StationSpot = onTheDay): IslandNight {
  const w = nightBlock(island)
  const zones = island.zones.map((z, i) => ({ z, i })).filter(({ z }) => inBlock(w, z)).map(({ i }) => i).sort((a, b) => a - b)
  const reading = cutReading(island)
  const landing = island.zones[island.landing]!
  const home = originOf(w, landing)
  let park = startIn(island.seed, siteOf(island, w), home)
  const door = doorOf(park.buildings[0]!)
  const placed: PlacedAnimal[] = []
  const building = (p: FbPark, kind: PlaceableBuilding, at: readonly { x0: number; y0: number }[], near: (o: { x0: number; y0: number }) => number): FbPark =>
    standIn(p, at, BUILDING_SIDE, near, (s) => ({ type: 'building', kind, corner: s.corner, turn: s.turn }), true) ?? p
  // The landing's zone: the control room the night starts from, and the shelter, the strip's way out.
  park = building(park, 'control', [home], () => door)
  park = building(park, 'shelter', [home], () => door)
  const ours = zones.map((i) => island.zones[i]!).filter(isOurs) as OurZone[]
  // A pen with no room at home: the nearest zone of ours in the block with room, never land the player did not buy
  // (core round thirteen); a pen no zone of ours can seat is left at home and counted (a landing zone holds up to
  // eleven of the zoo's pens on 150 cells, which the builder's spacing cannot seat).
  const near = (z: OurZone): { x0: number; y0: number }[] =>
    [...ours].sort((a, b) => Math.hypot(a.x - z.x, a.y - z.y) - Math.hypot(b.x - z.x, b.y - z.y) || zoneIndexOf(a) - zoneIndexOf(b)).map((q) => originOf(w, q))
  const anchor = (o: { x0: number; y0: number }): number => (o.x0 === home.x0 && o.y0 === home.y0 ? door : centreOf(o))
  // Pens, in the day's count (cut.ts), each in its zone or the nearest of ours in the block with room.
  const penOf = new Map<string, number>()
  const pens: { id: number; exhibit: Exhibit; state: PenNight }[] = []
  const placePen = (exhibit: Exhibit, state: PenNight, at: readonly { x0: number; y0: number }[]): boolean => {
    const pen = (island.zones[exhibit.zone] as OurZone).pens[exhibit.pen!]!
    const fence: FenceKind = state === 'held' ? 'moat' : 'wire'
    const id = park.nextId
    const next = standIn(park, at, sideOf(pen.species), anchor, (s) => ({ type: 'pen', species: pen.species, corner: s.corner, turn: s.turn, fence }))
    if (!next) return false
    const named = pen.fromZoo ? act(next, { type: 'rename', id, name: pen.name }) : null
    park = named?.ok ? named.park : next
    // Core eighteen (actors' 19:40Z): the coat the player gave it rides into the night (LevelAnimal.coat).
    const painted = pen.coat ? act(park, { type: 'paint', id, coat: pen.coat }) : null
    if (painted?.ok) park = painted.park
    penOf.set(`${exhibit.zone}:${exhibit.pen}`, id)
    pens.push({ id, exhibit, state })
    placed.push({ zone: exhibit.zone, species: pen.species, heads: pen.heads, from: 'pen', id, pen: exhibit.pen! })
    return true
  }
  // A herd or a pack as a ground in its zone: the island's heads, on the most room the zone has left.
  // Where the zone has no room for them all, as many as the room left holds (thinned); the rest are counted as left.
  const placeGround = (i: ZoneIndex, from: 'herd' | 'pack'): number => {
    const z = island.zones[i] as OurZone
    const a = (from === 'herd' ? z.herd : z.pack)!
    const zoneCells = new Set(cellsOf(originOf(w, z)))
    const avoid = new Set(Array.from({ length: N }, (_, c) => c).filter((c) => !zoneCells.has(c)))
    let laid: FbPark | null = null
    let heads = 0
    for (let size = groundSize(a.n); !laid && size >= 1; size = Math.min(size - 1, Math.floor(size * NIGHT_GROUND_FIT.shrink))) {
      heads = Math.min(a.n, Math.floor(size / NIGHT_GROUND_FIT.leastCellsPerHead))
      const cells = heads > 0 ? freeGrounds(park, size, avoid)[0] : undefined
      if (cells) laid = layGround(park, { use: z.use.setting === 'hunt' ? 'hunt' : 'safari', species: a.kind, head: heads, cells })
    }
    if (!laid) return 0
    const g = laid.grounds[laid.grounds.length - 1]!
    // A locked zone holds its animals all night; an open zone's are out (OPEN_GROUND's fence).
    const fence: FenceKind = z.use.setting === 'locked' ? 'moat' : OPEN_GROUND.fence
    park = { ...laid, grounds: laid.grounds.map((x) => (x.id === g.id ? { ...x, fence } : x)) }
    placed.push({ zone: i, species: a.kind, heads, from, id: g.id })
    return heads
  }
  const outside: LeftAnimal[] = []
  for (const { exhibit } of reading.pens) {
    if (zones.includes(exhibit.zone)) continue
    const pen = (island.zones[exhibit.zone] as OurZone).pens[exhibit.pen!]!
    outside.push({ zone: exhibit.zone, species: pen.species, heads: pen.heads, from: 'pen', why: 'outside' })
  }
  for (const [i, z] of island.zones.entries()) {
    if (!isOurs(z) || zones.includes(i)) continue
    for (const [from, a] of [['herd', z.herd], ['pack', z.pack]] as const) if (a) outside.push({ zone: i, species: a.kind, heads: a.n, from, why: 'outside' })
  }
  // The order the night needs them: each pen in its own zone, the stations, the packs (the night's raptors), the
  // pens that found no room at home in the nearest zone that has it, then the herds.
  const homeless = reading.pens.filter((p) => zones.includes(p.exhibit.zone) && !placePen(p.exhibit, p.state, [originOf(w, island.zones[p.exhibit.zone]!)]))
  // Core twenty, step 3: each station where the island's day draws it (before: the nearest spot to the zone's anchor).
  const stations: NightStation[] = []
  const station = (o: { x0: number; y0: number }, zone: ZoneIndex, s: number, manning: Manning, supplied: boolean): void => {
    const id = park.nextId
    const next = building(park, 'station', [o], () => spot(o, s, anchor(o)))
    if (next === park) return
    park = next
    stations.push({ id, zone, station: s, manning, supplied })
  }
  for (const z of ours) for (const st of stationsAtTheCut(z)) station(originOf(w, z), st.zone, st.station, st.manning, false)
  // R179 (2): a night with no station the player built has the one the regulation asks, so it has a rifle to find.
  if (!stations.length) station(home, island.landing, 0, 'manned', true)
  const noRoom: LeftAnimal[] = []
  const ground = (z: OurZone, from: 'herd' | 'pack'): void => {
    const a = (from === 'herd' ? z.herd : z.pack)!
    const short = a.n - placeGround(zoneIndexOf(z), from)
    if (short > 0) noRoom.push({ zone: zoneIndexOf(z), species: a.kind, heads: short, from, why: 'no-room' })
  }
  for (const z of ours) if (z.pack) ground(z, 'pack')
  for (const p of homeless) {
    const pen = (island.zones[p.exhibit.zone] as OurZone).pens[p.exhibit.pen!]!
    if (!placePen(p.exhibit, p.state, near(island.zones[p.exhibit.zone] as OurZone))) noRoom.push({ zone: p.exhibit.zone, species: pen.species, heads: pen.heads, from: 'pen', why: 'no-room' })
  }
  for (const z of ours) if (z.herd) ground(z, 'herd')
  const left = [...noRoom, ...outside]
  park = { ...park, cashM: Math.max(0, island.cashM) }
  const leader = reading.leaders[0] ?? null
  const leaderPen = leader && leader.pen !== null ? (penOf.get(`${leader.zone}:${leader.pen}`) ?? null) : null
  // Edited by gameplay, round twenty (07 step 4): the night takes each pen's rule-17 state as cut.ts reads it.
  const base: ParkState = { ...parkStateOf(park), leader: leaderPen === null ? null : penId(leaderPen), penNights: pens.map((p) => ({ pen: penId(p.id), state: p.state })), overrunPairs: nightPairs(island).first.plane }
  // The night's headline (the ratings' most menacing pen seen) is the headline's body, not a patroller.
  const headline = ratePark(base, newRisk()).headline?.pen ?? null
  const state: ParkState = { ...base, patrollers: patrollersOf(reading.leaders.slice(1), penOf, pens).filter((id) => id !== headline) }
  return { block: w, zones, park, state, placed, left, leader, leaderPen, stations, pens }
}

/**
 * Core eighteen (actors' 19:40Z, item 3): the leaders after the first who walk a beat at night. The night gives a beat
 * only to a large or gentle animal out of its pen (src/level/generate.ts, LEADER_PATROL); a hunter that leads is one of
 * the raptors or the headline, a pen held at night stays home, and the night's headline walks as the headline, so none
 * of them is named.
 */
function patrollersOf(leaders: readonly Exhibit[], penOf: ReadonlyMap<string, number>, pens: readonly { readonly id: number; readonly state: PenNight }[]): ReturnType<typeof penId>[] {
  return leaders.flatMap((l) => {
    const id = l.pen === null ? undefined : penOf.get(`${l.zone}:${l.pen}`)
    if (id === undefined || pens.find((p) => p.id === id)?.state !== 'out') return []
    const role = SPECIES[l.species].breach.role.kind
    return role === 'large' || role === 'gentle' ? [penId(id)] : []
  })
}

/** What `generateBreachLevel` takes, before the cut supplies what the night cannot do without (src/core/testing/cut.ts). */
export const nightParkOf = (island: Island): ParkState => islandNight(island).state
