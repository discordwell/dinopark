/**
 * An area's site: the zoo's own park value with the heart standing in it, and the zoo's acts done on it (R251). A site
 * is always at the zoo's last round, so every animal, building and star is open; the island's cash is lent to it for
 * the length of an act.
 *
 * What an area has that the zoo had not is kept out of the zoo's rules by what the zoo already knows: a heart's piece
 * is ground a building stands on; a resort and a range are grounds of its own kind (FbGround), so a path to one is kept
 * when others are pruned; and while the zoo's rules act, a riding loop's cells read as water, which no pen stands on
 * and a path crosses only at a bridge's price.
 */
import type { Terrain } from '../../contract/park.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { HEART, LATE_NAMES, MORE_NAMES, NURSERY, PEN, RESORT, RIDE, heartOf, kindOf, type HeartId, type HeartSpec } from '../data/areas.ts'
import { HUNTER, PREY } from '../data/island.ts'
import { ANIMAL_NAMES, BUILDING_SIDE, NAME_MAX, ROUNDS } from '../data/frontBack.ts'
import { act, type Action, type Laid, type Refusal } from '../frontback/actions.ts'
import { KIND, N, cellOf, doorOf, draftOf, endsOf, squareCells, xOf, yOf, type About, type Draft, type FbBuilding, type FbGround, type FbPark, type Heads, type RangeLife, type Turn } from '../frontback/park.ts'
import { layRoute, prune, wayTo } from '../frontback/ways.ts'
import { squareAt, squareIs } from '../data/squares.ts'
import { groundsOf, siteGround } from '../squares/ground.ts'
import { fitHeart } from '../squares/heart.ts'
import { blockOf, inBlock, mostly, squareOfCell } from '../squares/zones.ts'
import { landingLand } from './land.ts'
import { coveredBy } from './net.ts'
import { NO_BROOD, type Area, type Nursery, type Resort } from './state.ts'

/** The ids heart pieces stand under in a site's `owner`: far above any the player's things take. */
export const PIECE_ID = 9000
export const pieceCells = (p: { readonly x: number; readonly y: number; readonly w: number; readonly d: number }): number[] =>
  Array.from({ length: p.w * p.d }, (_, i) => cellOf(p.x + (i % p.w), p.y + Math.floor(i / p.w)))

/** Money an act on a site may never run out of: the island's cash is checked by the island (acts.ts). */
export const LENT_M = 1e6

/** Whose the ground of a site is that is no square of the zone's: a building of nobody's, so that no way goes over it and nothing stands on it (and `inParcel` says why). */
export const NOT_HIS = 9900
/** The landing as it is given: a whole block, with a land and a house of its own. */
export const theLanding = (seed: number): Area => areaWith(seed, 'landing', 0, landingLand(seed), HEART.landing)
/** A zone on the squares he bought: the island's own ground, and the house that comes with it fitted there; null where it finds no place. `owned`: every square that is somebody's by now; `hung`: cells under the cabins of a line that goes by there. */
export function newZone(seed: number, id: HeartId, since: number, squares: readonly number[], owned: ReadonlySet<number>, hung: ReadonlySet<number> = new Set()): Area | null {
  const block = blockOf(id), kind = kindOf(id)
  const free = (x: number, y: number): boolean => { const q = squareAt(block.x + x, block.y + y); return squareIs(q) === 'land' && !owned.has(q) && !squares.includes(q) }
  const fit = fitHeart(kind, inBlock(id, squares), siteGround(seed, block), free, hung)
  if (fit === null) return null
  const land = mostly(groundsOf(seed, squares))
  return { ...areaWith(seed, id, since, [...fit.terrain], fit.heart, squares), heart: fit.heart, squares, land: kind === 'aviary' ? 'cliff' : land }
}

/** An area as it is bought: its heart standing on its land, its paths laid, its own animals in their pens. */
export function areaWith(seed: number, id: HeartId, since: number, terrain: Terrain[], h: HeartSpec, squares?: readonly number[]): Area {
  const his = squares === undefined ? undefined : inBlock(id, squares)
  const kind = new Uint8Array(N)
  const owner = new Int16Array(N).fill(-1)
  const pathParent = new Int16Array(N).fill(-2)
  const laneParent = new Int16Array(N).fill(-2)
  const stand = (cells: readonly number[], owned: number): void => { for (const c of cells) { kind[c] = KIND.building; owner[c] = owned } }
  if (his !== undefined) stand(Array.from({ length: N }, (_, c) => c).filter((c) => !his.includes(squareOfCell(xOf(c), yOf(c)))), NOT_HIS)
  const building = (bid: number, what: FbBuilding['kind'], at: { readonly x: number; readonly y: number; readonly turn: Turn }): FbBuilding => {
    const b: FbBuilding = { id: bid, kind: what, corner: cellOf(at.x, at.y), turn: at.turn, armoury: false, weapons: 0 }
    stand(squareCells(b.corner, BUILDING_SIDE)!, bid)
    return b
  }
  const buildings = [building(0, 'visitorCenter', h.halt), building(1, 'lab', h.keepers), ...(h.control ? [building(2, 'control', h.control)] : [])]
  h.pieces.forEach((p, i) => stand(pieceCells(p), PIECE_ID + i))
  // The heart's paths are the roots of its path: nothing the player takes away takes them with it.
  const path = (c: number): void => { kind[c] = KIND.path; pathParent[c] = -1 }
  path(doorOf(buildings[0]!))
  for (const run of h.paths) for (const [x, y] of run) path(cellOf(x, y))
  const lane = (c: number): void => { kind[c] = KIND.lane; laneParent[c] = -1 }
  for (const b of buildings.slice(1)) lane(doorOf(b))
  for (const run of h.lanes) for (const [x, y] of run) lane(cellOf(x, y))
  let site: FbPark = {
    mapSeed: seed, terrain, pens: [], buildings, kind, owner, pathParent, laneParent, cashM: LENT_M, day: 0,
    round: ROUNDS.length - 1, deadline: Number.MAX_SAFE_INTEGER, bridged: false, late: false, grantShare: 1, nextId: 3,
    record: [], breakouts: [], over: false, project: false, letter: null, herd: null, nearSpot: null, bought: 0, landNamed: null,
    attention: {}, grounds: [], best: null, plots: [], attack: null, broken: [], fallen: [], sightlines: true, ...(his === undefined ? {} : { squares: his }),
  }
  for (const p of h.pens) {
    const out = act(lent({ id, site, ride: null }), { type: 'pen', species: p.species, corner: cellOf(p.x, p.y), turn: p.turn, fence: 'wire' })
    if (!out.ok) throw new Error(`the ${id}'s own ${p.species} has no place: ${out.refusal.code}`)
    site = { ...out.park, terrain }
  }
  const resorts: Resort[] = h.pieces.filter((p) => p.what === 'hotel').map((p) => ({ id: -1, corner: cellOf(p.x, p.y), side: p.w, turn: p.turn, given: true }))
  // The net's first pteranodons take the first ids of the site, and the first of the zoo's names; the island gives them others (acts.ts).
  const flyers = Array.from({ length: h.net?.flyers ?? 0 }, (_, i) => ({ id: site.nextId + i, name: freeName(new Set(site.pens.map((p) => p.name)), seed + 5 + i) }))
  const sky = h.net ? { masts: h.net.masts.map(([x, y]) => cellOf(x, y)), flyers, lookouts: [] } : null
  // What came with the heart was not placed by the player: his first pen beside another is still to come (park.ts nearSpot).
  return { id, site: { ...site, nextId: site.nextId + flyers.length, cashM: 0, nearSpot: null }, resorts, ranges: [], ride: null, sky, since, ...(h.pieces.some((p) => p.what === 'nursery') ? { brood: NO_BROOD } : {}) }
}

/** The cells of an area's own grounds (its resorts and ranges) and of its loop, which no other thing may stand on. */
export const groundOf = (area: Area, id: number): FbGround | undefined => area.site.grounds.find((g) => g.id === id)

/** The cells in front of a heart's gates that nothing may shut: the riders' two before a loop is drawn, the jeeps' until a range takes them in. */
export function gateCells(area: Pick<Area, 'id' | 'ride' | 'site'>): readonly number[] {
  const { ride, jeepGate } = heartOf(area)
  const cells = [...(ride && !area.ride ? [ride.out, ride.in] : []), ...(jeepGate ?? [])].flatMap(([x, y]) => [cellOf(x, y), cellOf(x, y + 1)])
  return cells.filter((c) => area.site.kind[c] === KIND.free)
}

const lents = new WeakMap<object, { readonly day: number; readonly cashM: number; readonly park: FbPark }>()
/**
 * The site as the zoo's rules act on it: rich, a gate's cells as rock no way crosses, the loop's as water one crosses at a bridge's price. The very same one for a zone as long as its day and that money are: what is
 * worked out of a site (its ways, what is seen in it, the ground of an alarm) is kept by the site itself, and a new one each time had it all worked out again.
 */
export function lent(area: Pick<Area, 'id' | 'ride' | 'site'> & Partial<Area>, day = area.site.day, cashM = LENT_M): FbPark {
  const known = lents.get(area)
  if (known?.day === day && known.cashM === cashM) return known.park
  const ride = new Set(area.ride ?? []), gates = new Set(gateCells(area))
  const park: FbPark = { ...area.site, day, cashM, about: aboutOf(area), terrain: !ride.size && !gates.size ? area.site.terrain : area.site.terrain.map((t, c) => (gates.has(c) ? 'ridge' : ride.has(c) ? 'water' : t)) }
  lents.set(area, { day, cashM, park })
  return park
}
/** Metres to the top of what is lower than that by the rules and yet stands in a cabin's way, as the plan draws it: a stable yard's arch, a road's halt with its mast, a gate's lintel. */
const DRAWN_M: { readonly halt: number; readonly gate: number } & Readonly<Partial<Record<string, number>>> = { rideYard: 12, jeepYard: 20, nursery: 16.5, halt: 20, gate: 13.5 }
/** Metres of a heart's house from which no cable clears it: a low one never does, a high one hangs at 27 and sags. */
const TALL = 10
const abouts = new WeakMap<object, About>()
/** What a gondola has to know of an area besides its site (R310): where no post stands, what no cable goes over, and the herds under it. */
function aboutOf(area: Pick<Area, 'id' | 'ride' | 'site'> & Partial<Area>): About {
  let out = abouts.get(area)
  if (out) return out
  const { nursery, resorts = [], ranges = [], sky } = area
  const yard = nursery && nurseryCells(nursery), pieces = heartOf(area).pieces
  const young = area.brood?.young.length ?? 0, yardCells = yard ? yard.yard : pieces.filter((p) => p.what === 'nursery').flatMap(pieceCells), saddled = area.site.pens.filter((p) => RIDE.saddles[p.species]).length
  out = {
    kept: new Set([...(area.ride ?? []), ...gateCells(area)]),
    undug: new Set([...area.site.terrain.flatMap((t, c) => (t === 'water' || t === 'ridge' ? [c] : [])), ...pieces.filter((p) => p.what === 'gorge').flatMap(pieceCells)]),
    high: new Map([
      ...pieces.flatMap((p) => { const m = DRAWN_M[p.what]; return m && p.highM < TALL ? pieceCells(p).map((c) => [c, m] as const) : [] }),
      ...(area.id === 'landing' ? [] : squareCells(cellOf(heartOf(area).halt.x, heartOf(area).halt.y), 2) ?? []).map((c) => [c, DRAWN_M.halt] as const),
      ...gateCells(area).map((c) => [c, DRAWN_M.gate] as const),
    ]),
    tall: new Set([
      ...pieces.filter((p) => p.highM >= TALL || p.what === 'strip').flatMap(pieceCells), ...resorts.flatMap((r) => squareCells(r.corner, r.side) ?? []),
      ...(yard ? yard.room : []), ...(sky ? coveredBy(sky.masts) : []),
    ]),
    herds: ranges.flatMap((r): RangeLife[] => {
      const ground = area.site.grounds.find((g) => g.id === r.id), heads = (h: { readonly kind: SpeciesId; readonly n: number } | null): Heads | null => (h && h.n > 0 ? { species: h.kind, n: h.n } : null), herd = heads(r.prey), pack = heads(r.pack)
      return ground && (herd || pack) ? [{ id: r.id, cells: ground.cells, herd, pack, hunts: !!r.prey && !!r.pack && (HUNTER[r.pack.kind].eats === 'large') === PREY[r.prey.kind].large }] : []
    }),
    ...(young ? { young: { cells: yardCells, n: young } } : {}),
    ...(area.ride && saddled ? { loop: { cells: area.ride, n: saddled } } : {}),
    per: PEN.per,
    ...(sky?.flyers.length ? { net: { cells: [...coveredBy(sky.masts)], flyers: sky.flyers.map((f) => f.name) } } : {}),
  }
  abouts.set(area, out)
  return out
}
/** A site as it is kept: nothing of what it was lent with. */
const kept = ({ about: _about, brought: _brought, ...site }: FbPark): FbPark => site

export type SiteOutcome =
  | { readonly ok: true; readonly area: Area; readonly priceM: number; readonly laid: Laid }
  | { readonly ok: false; readonly refusal: Refusal | { readonly code: 'ride' | 'gate'; readonly cell: number } }

/** One of the zoo's acts on an area's site, on the island's `day`: what it costs, and the area after it. The island's cash is the caller's to check. */
export function onSite(area: Area, action: Action, day: number): SiteOutcome {
  const out = act(lent(area, day), action)
  if (!out.ok) {
    const r = out.refusal
    if ('cell' in r && area.ride?.includes(r.cell)) return { ok: false, refusal: { code: 'ride', cell: r.cell } }
    if ('cell' in r && gateCells(area).includes(r.cell)) return { ok: false, refusal: { code: 'gate', cell: r.cell } }
    return { ok: false, refusal: r }
  }
  // The project of the zoo's last round is no part of an area.
  return { ok: true, area: { ...area, site: { ...kept(out.park), cashM: 0, terrain: area.site.terrain, project: false, letter: null } }, priceM: out.priceM, laid: out.laid }
}

const NO_LAID: Laid = { path: [], lane: [], pathM: 0, laneM: 0 }
export const noneLaid = NO_LAID

/** A draft of the site for the area's own acts (a resort, a range), the loop's cells as water while a way is laid. */
export const siteDraft = (area: Area): Draft => draftOf(lent(area))
export const fromDraft = (area: Area, draft: Draft): FbPark => ({ ...kept(draft), cashM: 0, terrain: area.site.terrain, project: false, letter: null })

/** Lays the path to `target` on the draft; null when none can reach it. */
export function layPath(draft: Draft, target: number): { cells: number[]; priceM: number } | null {
  const route = wayTo(draft, 'path', target)
  if (route) layRoute(draft, 'path', route)
  return route
}

/** Takes a ground of the area's off the draft with the path only it used. */
export function dropGround(draft: Draft, id: number): void {
  for (let c = 0; c < N; c++) if (draft.owner[c] === id) { draft.kind[c] = KIND.free; draft.owner[c] = -1 }
  draft.grounds = draft.grounds.filter((g) => g.id !== id)
  prune(draft)
}

export const resortDoor = (r: Pick<Resort, 'corner' | 'side' | 'turn'>): number => endsOf(r.corner, r.side, r.turn).front
export const resortSide = RESORT.side

/** The first of the zoo's names no animal on the island wears, then of the island's own. */
export function freeName(worn: ReadonlySet<string>, from: number): string {
  for (const list of [ANIMAL_NAMES, MORE_NAMES, LATE_NAMES]) for (let i = 0; i < list.length; i++) {
    const name = list[(from + i) % list.length]!
    if (!worn.has(name)) return name
  }
  // Past them all, a name again with its number, cut to what a sign takes.
  for (let k = 2; ; k++) {
    for (const base of ANIMAL_NAMES) {
      const name = `${base.slice(0, NAME_MAX - 1)}${k}`
      if (!worn.has(name)) return name
    }
  }
}

/** A nursery's own squares: the yard is the two rows its door is on, the lamp room the row behind them. */
export function nurseryCells(n: Pick<Nursery, 'corner' | 'turn'>): { readonly yard: readonly number[]; readonly room: readonly number[] } {
  const all = squareCells(n.corner, NURSERY.side) ?? [], far = NURSERY.side - 1
  const inRoom = (c: number): boolean => { const x = xOf(c) - xOf(n.corner), y = yOf(c) - yOf(n.corner); return n.turn === 'south' ? y === 0 : n.turn === 'north' ? y === far : n.turn === 'east' ? x === 0 : x === far }
  return { yard: all.filter((c) => !inRoom(c)), room: all.filter(inRoom) }
}
