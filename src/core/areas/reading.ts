/**
 * What the island is worth as it stands (R254): who would come and for what, where they sleep, how they get there, what
 * each area takes and costs, and the one thing that holds the guests back now. A guest comes by plane, sleeps in a
 * resort, goes by road to an area and does one thing there; so the guests are the least of the seats, the rooms and
 * those who want to come. A pure function of the island, kept once a value.
 */
import { BREED, HATCHERY, HOLD, LOAN, LOUD, NET, NURSERY, PEN, PLANES, RANGE, RATING, RESORT, RIDE, RIDES_GIVE, ROAD, VOICE, heartOf, type HeartId } from '../data/areas.ts'
import { FURNITURE, SCENERY } from '../data/scenery.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { middleOf } from '../frontback/pieces.ts'
import { FB_FENCE, FB_SPECIES } from '../data/frontBack.ts'
import { isMixed } from '../data/coatMix.ts'
import { along, bornCoat, statsOf, type Stats } from '../data/genes.ts'
import { HUNTER, PREY, isHunterKind, type PreyKind } from '../data/island.ts'
import { LINE_DRAW } from '../data/gondola.ts'
import { reading as readSite } from '../frontback/hand.ts'
import { coasterById, readCoastersAs } from '../frontback/coasterRead.ts'
import { runFor } from '../frontback/coaster.ts'
import { lineById, readLinesAs, ropeOf, samplesOf } from '../frontback/line.ts'
import { readingOf, ridesOf } from '../frontback/rides.ts'
import type { RideReading as RideShows } from '../frontback/rideSight.ts'
import { N, buildingsOf, cellOf, cheb, isPath, penEnds, sideOf, squareCells, squareGap, xOf, yOf, type FbGround, type FbPen, type Turn, type FbPark } from '../frontback/park.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { Lack, ParkReading } from '../frontback/rules.ts'
import { farRows, sharesOn } from './farRows.ts'
import { asFirst, coatShare, isHunter, newLook, readBrood, type BroodReading } from './hatchery.ts'
import { readSky, shadeOf, stairOf, type SkyReading } from './net.ts'
import { atJeepGate, herdLook, holds, landLeft, rangeLand, starvesIn, suggestedKeep, type RangeLand } from './range.ts'
import { guestsIn } from './roamers.ts'
import { readRide, type RideReading } from './ride.ts'
import { reachShare, wordShare } from '../running/sights.ts'
import { groundOf, lent, pieceCells, resortDoor } from './site.ts'
import { RAIL_ID, boardAt, setsOut } from './walks.ts'
import { breedOf } from './bred.ts'
import { countsAs, drawsStill, seenBefore, type Seen } from './variety.ts'
import { waysOn, type Area, type Bred, type Breed, type Isle, type Range, type Resort } from './state.ts'

const roadShare = (hops: number): number => ROAD.share[Math.min(hops, ROAD.share.length - 1)]!

/** The cells where the planes or the guns are heard. */
export function loudCells(area: Area): { readonly strip: Uint8Array | null; readonly guns: Uint8Array | null } {
  const near = (cells: readonly number[], reach: number): Uint8Array => {
    const out = new Uint8Array(N)
    for (const c of cells) for (let y = yOf(c) - reach; y <= yOf(c) + reach; y++) for (let x = xOf(c) - reach; x <= xOf(c) + reach; x++) {
      const n = cellOf(x, y)
      if (n >= 0) out[n] = 1
    }
    return out
  }
  const strip = heartOf(area).pieces.filter((p) => p.what === 'strip').flatMap(pieceCells)
  const guns = area.ranges.filter((r) => r.hunted).flatMap((r) => groundOf(area, r.id)?.cells ?? [])
  return { strip: strip.length ? near(strip, LOUD.strip) : null, guns: guns.length ? near(guns, LOUD.guns) : null }
}

export interface ResortReading {
  readonly resort: Resort
  readonly beds: number
  /** What keeps people away by its noise; null too where the rooms are let to those who come for the planes (`spotters`). */
  readonly loud: 'strip' | 'guns' | null
  readonly spotters: boolean
  /** The animal with a deep voice near its windows, by its pen, and the squares between; and one with a high voice, which people like to wake to. */
  readonly bellows: number | null
  readonly bellowsOff: number
  readonly sings: number | null
  /** Rooms that stand empty for the one and for the other. */
  readonly emptied: { readonly noise: number; readonly voice: number }
  /** What its front looks on, each once: water, a herd, an animal of the zoo's, a ride (`ride:` and its name). */
  readonly views: readonly string[]
  /** The animals its front looks on, by their pens. */
  readonly sees: readonly number[]
  /** Rooms people take: its beds, or half of them where it is loud, or none with no path to its door. */
  readonly rooms: number
  readonly joined: boolean
  readonly roomM: number
}

export interface PenRow {
  readonly pen: number
  /** In how many of his earlier zones its kind is shown (variety.ts): it draws the less for it. */
  readonly seenIn: number
  readonly guests: number
  readonly loud: 'strip' | 'guns' | null
  /** It stands under the cliffs' net: nothing gets out, and guests see little of it (R275). */
  readonly dark: boolean
  readonly lack: Lack
  /** The share of those who come for it whose legs last to it and home, from the nearest beds or the road; the rest turn back (R246). */
  readonly walk: number
  /** What each who gets there pays, $M. */
  readonly feeM: number
  /** Why it draws more than another of its kind in its place would: he had drawn it before there was one; or, not the first of its kind here, it draws as the first for a breed's name, for a coat or a look no other has (hatchery.ts); or it is one of two that lay. */
  readonly own: 'drawn' | 'breed' | 'coat' | 'look' | 'pair' | null
  /** The breed it is one of, where it draws as the first does for that (BREED). */
  readonly breed: string | null
  /** Its figures against the usual one of its kind (R290). */
  readonly stats: Stats
}

export interface RangeReading {
  readonly range: Range
  readonly ground: FbGround
  readonly land: RangeLand
  readonly holds: number
  readonly keep: number
  readonly suggests: number
  /** The jeeps' gate opens into it. */
  readonly jeeps: boolean
  /** The path cell it is seen or boarded from, -1 with none. */
  readonly front: number
  readonly walk: number
  /** Guests a day who come for it, and hunters among them. */
  readonly wanted: number
  readonly hunters: number
  readonly feeM: number
  readonly starvesIn: number | null
}

export type AreaLack = 'road' | 'rating' | null
export interface DeckRow {
  readonly id: number
  readonly front: number
  readonly guests: number
  readonly walk: number
}

/** A ride that is open, a gondola or a coaster: the station nearest their beds, those who come to ride it, and what each pays. */
export interface LineRow extends DeckRow { readonly feeM: number }
/** A place at the nursery's rail: the path cell guests stand on, which way they look, and those who come to it. */
export interface RailRow extends DeckRow { readonly look: readonly [number, number] }

export interface AreaReading {
  readonly area: Area
  readonly site: ParkReading
  readonly pens: readonly PenRow[]
  readonly resorts: readonly ResortReading[]
  readonly ranges: readonly RangeReading[]
  readonly ride: RideReading | null
  /** Those who want to ride and find a saddle, and the path cell they mount at. */
  readonly riders: number
  readonly rideFront: number
  /** For each cell of path, the door its guests set out from (walks.ts). */
  readonly homes: Int16Array
  readonly brood: BroodReading | null
  /** Those he has named, where there is a nurse's door to paint them over (D390); none elsewhere. */
  readonly breeds: readonly Breed[]
  /** The places along the nursery's rail a path reaches, while there are young to see. */
  readonly rail: readonly RailRow[]
  readonly sky: SkyReading | null
  readonly lines: readonly LineRow[]
  /** What the lines from zone to zone that have a station here show, by their numbers; absent with none. */
  readonly farReads?: ReadonlyMap<number, RideShows>
  /** The ride the place is known for, and the share it brings back of those the road keeps away (R358); null with none. */
  readonly knownFor: { readonly id: number; readonly name: string; readonly share: number } | null
  /** The lookouts a path reaches: the foot of the stairs, those who want to go up it, and the share whose legs last. */
  readonly decks: readonly DeckRow[]
  /** 0 to 10, and the share of guests it lets come. */
  readonly rating: number
  readonly comfort: number
  /** The share of guests the road from the beds leaves. */
  readonly road: number
  /** Guests a day who want to come to it, and who would come as the island stands. */
  readonly wanted: number
  readonly guests: number
  readonly takesM: number
  readonly costsM: number
  /** What of it goes for guards and strong fences (R373), and what for keepers, food and the vet. */
  readonly guardsM: number
  readonly wagesM: number
}

/** The one thing that holds guests back: no more want to come, no room for them, or no seat. */
export type HeldBy = 'wanted' | 'beds' | 'seats'
export interface IsleReading {
  readonly areas: readonly AreaReading[]
  readonly seats: number
  readonly beds: number
  readonly rooms: number
  readonly wanted: number
  /** Guests who would be on the island as it stands. */
  readonly guests: number
  readonly heldBy: HeldBy
  readonly takesM: number
  readonly costsM: number
  /** What a guest pays for his room, over all that are let. */
  readonly roomM: number
  readonly leaseM: number
}

const FACING: Readonly<Record<Turn, readonly [number, number]>> = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }

/** The ground a resort's rooms look over: what lies within RESORT.viewCells of it on the side of its door. */
export function viewCells(r: Pick<Resort, 'corner' | 'side' | 'turn'>): number[] {
  const cells = squareCells(r.corner, r.side) ?? []
  const [ox, oy] = FACING[r.turn]
  const out = new Set<number>()
  for (const c of cells) {
    for (let d = 1; d <= RESORT.viewCells + r.side; d++) {
      const n = cellOf(xOf(c) + ox * d, yOf(c) + oy * d)
      if (n >= 0 && !cells.includes(n) && Math.min(...cells.map((k) => cheb(k, n))) <= RESORT.viewCells) out.add(n)
    }
  }
  return [...out]
}

/** The rides that go over each square, by name: a track, a cable and what hangs from it are seen from a window as an animal is. */
function ridesOver(area: Area): ReadonlyMap<number, ReadonlySet<string>> {
  const out = new Map<number, Set<string>>()
  for (const r of ridesOf(area.site)) {
    if (!r.open) continue
    const line = lineById(area.site, r.id), c = coasterById(area.site, r.id)
    for (const p of line ? samplesOf(ropeOf(area.site, line)) : c ? runFor(c)!.points : []) { const n = cellOf(Math.floor(p.x), Math.floor(p.y)); if (n >= 0) (out.get(n) ?? out.set(n, new Set()).get(n)!).add(r.name) }
  }
  for (const l of area.site.farLines ?? []) if (l.open) for (const p of samplesOf(ropeOf(area.site, l))) { const n = cellOf(Math.floor(p.x), Math.floor(p.y)); if (n >= 0) (out.get(n) ?? out.set(n, new Set()).get(n)!).add(l.name) }
  return out
}

/** What a pen's animal is at, where something of its own stands before a window: `at:`, its pen, and what it is. */
export const windowSees = (view: string): { readonly pen: number; readonly kind: (typeof FURNITURE)[number] } | null => { const [at, pen, kind] = view.split(':'); return at === 'at' ? { pen: Number(pen), kind: kind as (typeof FURNITURE)[number] } : null }
/**
 * What a window counts, square by square of the area: water, a herd, an animal by its kind and its pen, those that fly, a ride by its name. Of what he lays in the Garden what
 * stands in a pen counts, and only that: the animal at its pool is a second thing to look at besides the animal, once a pen (D101, D88: a fountain does not).
 */
export function lookedAt(area: Area, rides: ReturnType<typeof ridesOver> = ridesOver(area)): (cell: number) => readonly { readonly view: string; readonly pen: number | null }[] {
  const animals = new Map<number, { view: string; pen: number | null }>()
  for (const p of area.site.pens) animals.set(p.id, { view: p.species, pen: p.id })
  for (const g of area.ranges) if (g.prey || g.pack) animals.set(g.id, { view: 'herd', pen: null })
  // A pack among a herd is a second thing out of a window, as it is from a cabin (R383).
  // Whoever has a name in it is seen as itself (R425).
  const his = new Map(area.ranges.map((g) => [g.id, (g.named ?? []).map((n) => ({ view: 'herd', pen: n.id }))]))
  const packs = new Set(area.ranges.flatMap((g) => (g.prey && g.pack ? [g.id] : [])))
  const own = new Map<number, string>()
  for (const kind of FURNITURE) for (const p of area.site.decor ?? []) if (p.kind === kind) {
    const m = middleOf(p), cell = cellOf(Math.floor(m.x / CELL_WORLD_METRES), Math.floor(m.z / CELL_WORLD_METRES)), pen = animals.get(area.site.owner[cell]!)?.pen ?? null
    if (pen !== null && !own.has(cell)) own.set(cell, `at:${pen}:${kind}`)
  }
  const shade = area.sky?.flyers.length ? shadeOf(area) : null
  return (n) => {
    const a = animals.get(area.site.owner[n]!)
    return [...(shade?.[n] ? [{ view: 'flyers', pen: null }] : []), ...(area.site.terrain[n] === 'water' ? [{ view: 'water', pen: null }] : []), ...(a ? [a] : []), ...(his.get(area.site.owner[n]!) ?? []), ...(packs.has(area.site.owner[n]!) ? [{ view: 'pack', pen: null }] : []), ...(own.has(n) ? [{ view: own.get(n)!, pen: null }] : []), ...[...(rides.get(n) ?? [])].map((name) => ({ view: `ride:${name}`, pen: null }))]
  }
}

function readResort(area: Area, r: Resort, loud: ReturnType<typeof loudCells>, looks: ReturnType<typeof lookedAt>): ResortReading {
  const cells = squareCells(r.corner, r.side) ?? []
  const hears = loud.guns && cells.some((c) => loud.guns![c]) ? 'guns' as const : loud.strip && cells.some((c) => loud.strip![c]) ? 'strip' as const : null
  const door = resortDoor(r)
  const views = new Set<string>(), sees = new Set<number>()
  for (const n of viewCells(r)) for (const { view, pen } of looks(n)) { const at = windowSees(view); if (!at || ![...views].some((v) => windowSees(v)?.pen === at.pen)) views.add(view); if (pen !== null) sees.add(pen) }
  const joined = door >= 0 && isPath(area.site.kind[door]!)
  // Who loves planes comes for the noise, and pays half (D352).
  const spotters = r.spotters === true && hears === 'strip', kept = Math.round(RESORT.beds * (hears && !spotters ? LOUD.roomsLet : 1))
  // A voice carries: a deep one empties rooms near it, a high one is a thing to wake up to (R290).
  const near = area.site.pens.map((p) => ({ p, v: along(p.genes, 'voice'), far: squareGap(p.corner, sideOf(p), r.corner, r.side) })).filter((x) => x.v !== 0 && x.far <= VOICE.cells)
  const bellows = near.filter((x) => x.v > 0).sort((x, y) => y.v - x.v)[0], sings = near.find((x) => x.v < 0)
  if (sings) views.add('voice')
  const rooms = joined ? Math.round(RESORT.beds * (hears && !spotters ? LOUD.roomsLet : 1) * (bellows ? 1 - (VOICE.empties * bellows.v) / 2 : 1)) : 0
  return {
    resort: r, beds: RESORT.beds, loud: spotters ? null : hears, spotters, bellows: bellows?.p.id ?? null, bellowsOff: bellows ? bellows.far - 1 : 0, sings: sings?.p.id ?? null, views: [...views].sort(), sees: [...sees].sort((a, b) => a - b), rooms,
    emptied: { noise: joined ? RESORT.beds - kept : 0, voice: joined ? kept - rooms : 0 }, joined, roomM: (RESORT.roomM + RESORT.viewM * Math.min(views.size, RESORT.viewsMost)) * (spotters ? LOUD.spottersPay : 1),
  }
}
/** Squares there have to be between a deep voice and a house for nobody in it to hear it. */
export const OUT_OF_HEARING = VOICE.cells

function readRange(area: Area, range: Range, steps: Int16Array, seen: Seen): RangeReading {
  const ground = groundOf(area, range.id)!
  const all = rangeLand(area, ground.cells), land = landLeft(range, all), along_ = guestsIn(range)
  const jeeps = atJeepGate(area, ground)
  const heads = (n: number): number => Math.min(n, RANGE.countMost)
  // A herd draws as its founders would, and one of two colours as nobody has seen before.
  const look = herdLook(range.founders), wears = !look || !range.prey ? 1 : statsOf(range.prey.kind, look, false).guests * (isMixed(bornCoat(look)) ? RANGE.newCoat : 1)
  const draw = (range.prey ? PREY[range.prey.kind].draw * heads(range.prey.n) * wears * drawsStill(seen, range.prey.kind) : 0) + (range.pack ? HUNTER[range.pack.kind].draw * heads(range.pack.n) * drawsStill(seen, range.pack.kind) : 0)
    // Those of another kind that run along are each looked at for themselves (R425).
    + along_.reduce((n, g) => n + (isHunterKind(g.species) ? HUNTER[g.species] : PREY[g.species as PreyKind]).draw * statsOf(g.species, g.genes, isHunterKind(g.species)).guests, 0)
  const room = Math.min(1, all.cells / RANGE.roomCells)
  const reached = jeeps || (ground.front >= 0 && isPath(area.site.kind[ground.front]!))
  const keep = range.keep ?? suggestedKeep(land, range.prey?.kind)
  const over = range.pack ? Math.max(0, range.pack.n - keep) : 0
  // Hunters come for what may be shot: the pack over its keep, and what it will breed.
  const hunters = range.hunted && jeeps && range.pack ? Math.min(RANGE.huntersMost, Math.max(2, over + Math.floor(range.pack.n * HUNTER[range.pack.kind].young))) : 0
  const share = jeeps ? RANGE.drive * (0.35 + 0.65 * room) : RANGE.look
  const front = jeeps ? boardAt(area, 'jeepYard', steps) : ground.front
  const walk = front >= 0 && steps[front]! >= 0 ? reachShare(steps[front]!) : 0
  return {
    front, walk, range, ground, land: all, holds: holds(land, range.prey?.kind ?? 'gallimimus'), keep, suggests: suggestedKeep(land, range.prey?.kind), jeeps,
    wanted: reached ? (draw * share * (range.hunted ? 0.7 : 1) + hunters) * wordShare(walk) : 0, hunters, feeM: jeeps ? RANGE.driveFeeM : RANGE.lookFeeM, starvesIn: starvesIn(range, all),
  }
}

/** A pen with any of its squares under the cliffs' net. */
export const underNet = (area: Area, p: Pick<FbPen, 'corner' | 'species'>): boolean => !!area.sky && squareCells(p.corner, sideOf(p))!.some((c) => shadeOf(area)[c])

/** The rating: hunters loose and behind wire take from it, stations and the command center add. */
export function ratingOf(area: Area): number {
  const loose = area.ranges.reduce((n, r) => n + (r.pack?.n ?? 0) + guestsIn(r).filter((g) => isHunterKind(g.species)).length, 0)
  const stations = buildingsOf(area.site, 'station').length
  const wire = area.site.pens.filter((p) => p.fence === 'wire' && FB_SPECIES[p.species].tags.includes('hunter') && !underNet(area, p)).length
  const r = RATING.base + (loose > 0 ? RATING.loose : 0) + (loose > RATING.many ? RATING.manyLoose : 0) + Math.max(RATING.wireHunterMost, RATING.wireHunter * wire)
    + (stations > 0 ? RATING.station[0] : 0) + (stations > 1 ? RATING.station[1] : 0) + (buildingsOf(area.site, 'control').length ? RATING.control : 0)
  return Math.max(0, Math.min(10, r))
}

/** What an area is by itself, before the roads and the beds of the rest: kept once an area value. */
const kept = new WeakMap<Area, { readonly drawn: SpeciesId | null; readonly seen: string; readonly breeds: readonly Breed[]; readonly got: Bred['got']; readonly r: ByItself }>()
type ByItself = Omit<AreaReading, 'road' | 'guests' | 'takesM'> & { readonly plain: number; readonly feesM: number; /** For each cell of path, how far it is from the nearest beds. */ readonly steps: Int16Array }
/** The ride a place is known for: of these the one most come for. */
function knownBy(lines: readonly LineRow[], nameOf: (id: number) => string): AreaReading['knownFor'] {
  const best = lines.reduce<LineRow | null>((a, l) => (l.guests > (a?.guests ?? 0) ? l : a), null)
  return best && { id: best.id, name: nameOf(best.id), share: Math.min(RIDES_GIVE.knownMost, RIDES_GIVE.knownBy * best.guests) }
}
/** The same with what the lines from zone to zone bring it (farRows.ts). */
function withFarRows(isle: Isle, a: ByItself): ByItself {
  const far = a.area.site.farLines ? farRows(isle, a.area.id, a.steps) : []
  if (!far.length) return a
  const rows = far.flatMap((f) => f.row ?? []), lines = [...a.lines, ...rows], plain = a.plain + rows.reduce((n, x) => n + x.guests, 0)
  return {
    ...a, lines, plain, wanted: plain * a.comfort, feesM: a.feesM + rows.reduce((n, x) => n + x.guests * x.feeM * x.walk, 0), costsM: a.costsM + far.reduce((n, f) => n + f.costM, 0),
    knownFor: knownBy(lines, (id) => far.find((f) => f.row?.id === id)?.name ?? ridesOf(a.area.site).find((r) => r.id === id)!.name), farReads: new Map(far.map((f) => [f.read.id, f.read])),
  }
}
/** Each lookout's share of those who come to see them fly: by the net it is the first to see. */
function decksOf(sky: SkyReading, steps: Int16Array): DeckRow[] {
  const all = sky.lookouts.reduce((n, l) => n + l.fresh, 0)
  return sky.lookouts.filter((l) => l.joined && l.fresh > 0).map((l) => {
    const front = stairOf(l.lookout), walk = front >= 0 && steps[front]! >= 0 ? reachShare(steps[front]!) : 0
    return { id: l.lookout.id, front, walk, guests: ((sky.wanted * l.fresh) / all) * wordShare(walk) }
  })
}

/** The yard's guests stand all along its rail: a place every other square of the walk round it, each with its part of them. */
function railOf(area: Area, brood: BroodReading, steps: Int16Array): RailRow[] {
  const own = area.nursery, p = own ? { x: xOf(own.corner), y: yOf(own.corner), w: NURSERY.side, d: NURSERY.side } : heartOf(area).pieces.find((q) => q.what === 'nursery')
  if (!p || brood.wanted <= 0) return []
  const spots: { readonly front: number; readonly look: readonly [number, number] }[] = []
  // Round a nursery there may be only the square before its door: every square of its walk counts.
  const step = own ? 1 : 2
  for (let i = 0; i < p.w; i += step) spots.push({ front: cellOf(p.x + i, p.y - 1), look: [0, 1] }, { front: cellOf(p.x + i, p.y + p.d), look: [0, -1] })
  for (let i = own ? 0 : 1; i < p.d; i += step) spots.push({ front: cellOf(p.x - 1, p.y + i), look: [1, 0] }, { front: cellOf(p.x + p.w, p.y + i), look: [-1, 0] })
  const there = spots.filter((s) => s.front >= 0 && isPath(area.site.kind[s.front]!) && steps[s.front]! >= 0)
  return there.map((s, i) => {
    const walk = reachShare(steps[s.front]!)
    return { id: RAIL_ID + i, ...s, walk, guests: (brood.wanted / there.length) * wordShare(walk) }
  })
}

const plain = new WeakMap<FbPark, FbPark>()
/** An area's site as its guests are counted: the pens' own things are for looks here (data/scenery.ts forLooks). */
function withoutLooks(site: FbPark): FbPark {
  if (!site.decor?.some((d) => SCENERY[d.kind].place === 'pen')) return site
  let out = plain.get(site)
  if (!out) plain.set(site, (out = { ...site, decor: site.decor.filter((d) => SCENERY[d.kind].place !== 'pen') }))
  return out
}

const NONE_NAMED: readonly Breed[] = []
/** `drawn`: the kind of the animal he wants, whose eggs the nurse keeps a place for; `breeds`: those he named; `got`: the animals he had drawn and has; `before`: what his earlier zones show. */
function readArea(area: Area, drawn: SpeciesId | null, breeds: readonly Breed[], got: Bred['got'], before: Seen) {
  const known = kept.get(area), seen = [...before].join(';')
  if (known && known.seen === seen && known.breeds === breeds && known.got === got && (known.drawn === drawn || !area.brood)) return known.r
  /** Of each breed the first so many here. */
  const ofBreed = new Map<number, string>(), counted = new Map<string, number>()
  if (breeds.length) for (const p of area.site.pens) {
    const b = p.genes && breedOf({ breeds }, p.species, p.genes), n = b ? counted.get(b.name) ?? 0 : 0
    if (b && n < BREED.most) { ofBreed.set(p.id, b.name); counted.set(b.name, n + 1) }
  }
  const rides = ridesOf(area.site)
  // What a ride shows here, and who answers it, turns on what the site alone does not know: read first, so that everybody after has it.
  if (rides.length) { const about = lent(area); readLinesAs(area.site, about); readCoastersAs(area.site, about) }
  const site = readSite(withoutLooks(area.site))
  const loud = loudCells(area)
  const { steps, door } = setsOut(area)
  const brood = readBrood(area, site, drawn), lay = new Set(brood?.pairs.filter((p) => p.lays || p.why === 'rests').flatMap((p) => p.pens))
  const pens = site.pens.map((p): PenRow => {
    const { front } = penEnds(p.pen)
    const walk = front >= 0 && steps[front]! >= 0 ? reachShare(steps[front]!) : 0
    const hears = front >= 0 && loud.guns?.[front] ? 'guns' as const : front >= 0 && loud.strip?.[front] ? 'strip' as const : null
    const breed = ofBreed.get(p.pen.id) ?? null, dark = underNet(area, p.pen), stats = statsOf(p.pen.species, p.pen.genes, isHunter(p.pen.species))
    // The second of a kind draws less, for people have seen one: but not where it is somebody for itself, and less so where the two are a pair.
    const own = got.some((g) => g.who === p.pen.who) ? 'drawn' as const : p.nth < 2 ? null : breed !== null ? 'breed' as const : coatShare(area, p.pen, p.nth) > 1 ? 'coat' as const : HATCHERY.newLook && newLook(area, p.pen) ? 'look' as const : lay.has(p.pen.id) ? 'pair' as const : null
    const asOne = own === null ? 1 : asFirst(p.nth) * (own === 'pair' ? HATCHERY.couple : own === 'drawn' ? HATCHERY.got : 1)
    // Over a moat nobody is near enough to see a stripe.
    const born = stats.guests - (p.pen.fence === 'moat' ? stats.marking : 0), kind = countsAs(breeds, p.pen), fresh = own === 'drawn' ? 1 : drawsStill(before, kind)
    return { pen: p.pen.id, seenIn: own === 'drawn' ? 0 : before.get(kind) ?? 0, guests: (p.guests / PEN.per) * asOne * born * fresh * (hears ? LOUD.penDraw : 1) * (dark ? NET.dark : 1) * wordShare(walk), loud: hears, dark, lack: p.lack, walk, feeM: PEN.feeM, own, breed, stats }
  })
  const looks = lookedAt(area), resorts = area.resorts.map((x) => readResort(area, x, loud, looks))
  const ranges = area.ranges.map((x) => readRange(area, x, steps, before))
  const ride = area.ride ? readRide(area, area.ride) : null
  const sky = readSky(area)
  const decks = sky ? decksOf(sky, steps).map((d) => ({ ...d, guests: d.guests * drawsStill(before, 'pteranodon') })) : []
  const rail = brood ? railOf(area, brood, steps) : []
  const lines = rides.filter((l) => l.open).map((l): LineRow => {
    const front = l.stops.map((s) => s.door).filter((d) => steps[d]! >= 0).sort((p, q) => steps[p]! - steps[q]!)[0] ?? -1, r = readingOf(area.site, l.id)!, walk = front >= 0 ? reachShare(steps[front]!) : 0
    return { id: l.id, front, walk, guests: (r.guests / PEN.per) * wordShare(walk) * (front >= 0 ? 1 : 0), feeM: r.fareM * PEN.per }
  })
  const knownFor = knownBy(lines, (id) => rides.find((r) => r.id === id)!.name)
  const riders = ride ? Math.min(ride.wanted, ride.saddles) : 0
  const rideFront = ride ? boardAt(area, 'rideYard', steps) : -1
  const rating = ratingOf(area)
  const comfort = RATING.comfort[Math.round(rating)]!
  // Those who turn back halfway came all the same, and pay for their room and nothing here.
  const items = [
    ...pens.map((p) => [p.guests, p.feeM * p.walk] as const), ...ranges.map((x) => [x.wanted, x.feeM * x.walk] as const), ...(ride ? [[riders, ride.feeM] as const] : []),
    ...decks.map((x) => [x.guests, sky!.feeM * x.walk] as const), ...rail.map((x) => [x.guests, HATCHERY.feeM * x.walk] as const), ...lines.map((x) => [x.guests, x.feeM * x.walk] as const),
  ]
  const plain = items.reduce((n, [g]) => n + g, 0)
  const feesM = items.reduce((n, [g, fee]) => n + g * fee, 0)
  const b = area.site.buildings
  const big = (s: (typeof area.site.pens)[number]['species']): number => (FB_SPECIES[s].large ? PEN.upkeepM.rex : FB_SPECIES[s].side >= 4 ? PEN.upkeepM.large : PEN.upkeepM.small)
  const guardsM = b.filter((x) => x.kind === 'station').length * HOLD.station + b.filter((x) => x.armoury).length * HOLD.armoury + area.site.pens.reduce((n, p) => n + FB_FENCE[p.fence].dayM, 0)
  const foodM = site.pens.reduce((n, p) => n + big(p.pen.species) * statsOf(p.pen.species, p.pen.genes, false).food + (p.lack === 'bowl' ? HOLD.vetM : 0), 0)
  const wagesM = b.filter((x) => x.kind === 'yard').length * HOLD.yard + foodM
  const costsM = guardsM + HOLD.areaM +(heartOf(area).pieces.some((p) => p.what === 'strip') ? HOLD.strips : 0)
    + area.resorts.length * RESORT.upkeepM + area.ranges.length * RANGE.upkeepM + (area.ride ? RIDE.upkeepM : 0) + (area.nursery ? NURSERY.upkeepM : brood ? HATCHERY.upkeepM : 0)
    + b.filter((x) => x.kind === 'yard').length * HOLD.yard
    + foodM
    + rides.reduce((n, l) => n + l.upkeepM, 0)
    + (sky ? sky.cells.length * NET.upkeepM.cell + area.sky!.flyers.length * NET.upkeepM.flyer + area.sky!.lookouts.length * NET.upkeepM.lookout : 0)
  const r = { area, site, pens, resorts, ranges, ride, sky, lines, knownFor, decks, brood, breeds: brood ? breeds : NONE_NAMED, rail, riders, rideFront, homes: door, steps, rating, comfort, wanted: plain * comfort, costsM, guardsM, wagesM, plain, feesM }
  kept.set(area, { drawn, seen, breeds, got, r })
  return r
}

/** One area read by itself, for whoever draws it and asks nothing of the rest of the island: no guest and no money is in it. */
export function readAlone(area: Area, breeds: readonly Breed[]): AreaReading {
  const { plain: _p, feesM: _f, steps: _s, ...rest } = readArea(area, null, breeds, [], new Map())
  return { ...rest, road: 0, guests: 0, takesM: 0 }
}

export const seatsOf = (planes: number): number => (planes <= 0 ? PLANES.seats : PLANES.bigger[Math.min(planes, PLANES.bigger.length) - 1]!.seats)

/** Kept by the areas themselves: money moves many times a second and changes nothing here but the lease and the bank's share. */
const isles = new WeakMap<readonly Area[], { readonly planes: number; readonly loanM: number; readonly town: boolean; readonly drawn: SpeciesId | null; readonly breeds: readonly Breed[]; readonly got: Bred['got']; readonly far: Isle['far']; readonly read: IsleReading }>()
export function readIsle(isle: Isle): IsleReading {
  const known = isles.get(isle.areas), drawn = isle.bred.want?.species ?? null, { breeds, got } = isle.bred
  if (known && known.far === isle.far && known.drawn === drawn && known.breeds === breeds && known.got === got && known.planes === isle.planes && known.loanM === isle.loanM && known.town === isle.town) return known.read
  const seen = seenBefore(isle.areas, breeds), rows = isle.areas.map((a, i) => withFarRows(isle, readArea(a, drawn, breeds, got, seen[i]!)))
  const beds = rows.reduce((n, a) => n + a.resorts.reduce((m, r) => m + r.beds, 0), 0)
  const rooms = rows.reduce((n, a) => n + a.resorts.reduce((m, r) => m + r.rooms, 0), 0)
  // Whoever comes for an area sleeps in the rooms nearest to it, and those left over a middling way off: so a resort
  // never sends a guest away wherever it stands, and one near what people come for brings more.
  const { steps } = waysOn(isle), goOn = sharesOn(isle, (from, to) => roadShare(steps(from, to))), roadTo = (id: HeartId, need: number): number => {
    if (rooms === 0) return goOn('landing', id)
    const near = rows.map((a) => ({ rooms: a.resorts.reduce((m, r) => m + r.rooms, 0), share: goOn(a.area.id, id) }))
    near.sort((a, b) => b.share - a.share)
    // Where nobody comes yet, the first who does sleeps in the rooms that are nearest: a zone that is a hotel and nothing else was "15% fewer: too far from hotel rooms" (jobs-3, 2026-12-29).
    if (need <= 0) return near.find((n) => n.rooms > 0)!.share
    let left = need, sum = 0
    for (const n of near) {
      const take = Math.min(left, n.rooms)
      sum += take * n.share
      left -= take
    }
    return (sum + left * roadShare(ROAD.unhoused)) / need
  }
  const roads = rows.map((a) => { const road = roadTo(a.area.id, a.wanted); return road + (1 - road) * (a.knownFor?.share ?? 0) })
  const wants = rows.map((a, i) => a.wanted * roads[i]!)
  const wanted = wants.reduce((n, g) => n + g, 0)
  const seats = seatsOf(isle.planes)
  const guests = Math.min(wanted, rooms, seats)
  const share = wanted > 0 ? guests / wanted : 0
  const areas = rows.map((a, i): AreaReading => {
    const come = wants[i]! * share
    const { plain, feesM, steps: _s, ...rest } = a
    // What its rooms let is the area's the rooms stand in.
    const let$ = rooms > 0 ? a.resorts.reduce((m, r) => m + r.rooms * r.roomM, 0) * (guests / rooms) : 0
    return { ...rest, road: roads[i]!, wanted: wants[i]!, guests: come, takesM: (plain > 0 ? come * (feesM / plain) : 0) + let$ }
  })
  const takesM = areas.reduce((n, a) => n + a.takesM, 0), leaseM = isle.town ? 0 : HOLD.leaseM + HOLD.leaseShare * Math.max(0, Math.min(takesM, HOLD.richM) - HOLD.clearM) + HOLD.richShare * Math.max(0, takesM - HOLD.richM)
  const costsM = leaseM + isle.loanM * LOAN.dayShare + areas.reduce((n, a) => n + a.costsM, 0)
  const roomM = rooms > 0 ? rows.reduce((n, a) => n + a.resorts.reduce((m, r) => m + r.rooms * r.roomM, 0), 0) / rooms : RESORT.roomM
  const read: IsleReading = {
    areas, seats, beds, rooms, wanted, guests, heldBy: guests >= wanted - 1e-9 ? 'wanted' : rooms <= seats ? 'beds' : 'seats',
    takesM, costsM, leaseM, roomM,
  }
  isles.set(isle.areas, { far: isle.far, planes: isle.planes, loanM: isle.loanM, town: isle.town, drawn, breeds, got, read })
  return read
}

