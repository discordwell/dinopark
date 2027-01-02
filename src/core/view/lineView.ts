/**
 * The gondola as its hand and its card read it (R288), pure: what a click would add with the pointer where it is, what
 * that is worth and why, and the test ride's one sentence. The rules are frontback/line.ts's and lineAct.ts's; the words
 * are lineWords.ts's; the screen is src/game/running/lineHand.ts.
 */
import { cutBy, cutRows, cutUnder, type Cut } from './cutSays.ts'
import { LINE, RIDE_SEES, type CabinKind } from '../data/gondola.ts'
import { act, type Refusal } from '../frontback/actions.ts'
import { drawsOf } from '../running/sights.ts'
import { asDrawn, cabinsFirst, elsewhere, goesOut, lineById, postAt, readLine, ropeAt, ropeOf, tastesOf, type LineReading, type ThrillMark } from '../frontback/line.ts'
import { lifeOf, thingsOf, type Mark, type SightMark, type WorksMark } from '../frontback/rideSight.ts'
import { LEAST_LINE_M, cableFault, cableSquares, doorPathM, lineFault, linePrice, postCells, postFault, reaches, same as samePost, squaresInReach, stationNear, stationSpots, turnFault, type LineAction } from '../frontback/lineAct.ts'
import { reading } from '../frontback/hand.ts'
import { lineUpkeepM, ridesOf } from '../frontback/rides.ts'
import { endsFault, stationsTaken, towersOn, towersToward, type StationTaken } from '../frontback/lineWay.ts'
import { emptyOf } from '../frontback/left.ts'
import { H, W, buildingById, cellOf, herdName, inParcel, isLane, isPath, isSolid, linesHere, penById, xOf, yOf, type Beyond, type FbLine, type FbPark, type GoneOn, type LinePost } from '../frontback/park.ts'
import { middleOf, plantedOn, statueOf } from '../frontback/pieces.ts'
import { COASTER_HAND, WILL_NOT } from './coasterWords.ts'
import { BROUGHT_TO, HUNT_SAYS, LINE_CARD, LINE_HAND, LINE_STUCK, LINE_THRILL, MARK_SAYS, REACTS, RIDE_SAYS, SIGHT_CALLED, STATUE_CALLED, TOO_FAR, WORKS_CALLED } from './lineWords.ts'
import { namesOf } from './runWords.ts'
import { mouthsTo, placeBy, placeFault, waysAcross } from '../frontback/tunnelWay.ts'
import { glassBy, inGlassWay, lineTunnels, mouthsIn, placeAt, type Place } from '../frontback/tunnel.ts'
import { furnitureOf } from '../frontback/scenery.ts'
import { disturbs } from '../frontback/coasterRead.ts'
import { cableBy } from '../frontback/overhead.ts'
import { NO_PURSE, noSays } from './noWords.ts'
import { FITS_ASIDE, NO_WHY, after, handNo, partNo } from './refusals.ts'
import { NO_ROOM_FOR, roomLost } from './roomFor.ts'
import { unlockedSpecies } from '../frontback/players.ts'
import { animalName } from './fbWords.ts'
import { GLASS_NOT, TUNNEL_HAND, TUNNEL_REFUSED, capital } from './tunnelWords.ts'
import { TUNNEL } from '../data/tunnel.ts'

/** What the player holds of a line he is drawing: the posts he has clicked, and what the next click puts down on open ground. */
export interface Hold {
  readonly posts: readonly LinePost[]
  readonly next: 'low' | 'high' | 'station' | 'glass'
  /** The standing line that is gone on with from one of its ends: `posts` are its own, then the new ones. */
  readonly of?: GoneOn
  /** Where he pressed for the tower that stands last, in squares: a second press there, on a path, makes a station of it (D372). */
  readonly pressed?: { readonly x: number; readonly y: number; readonly post: LinePost }
}
const ownOf = (hold: Hold): number => hold.of?.id ?? -1
export const NOTHING_HELD: Hold = { posts: [], next: 'low' }

/** What a click would add: the hand's own post last, the towers it needs on the way before it. */
export interface Aim {
  readonly add: readonly LinePost[]
  /** The line would be whole: at a last station, or round to its first. */
  readonly closes: 'station' | 'ring' | null
  readonly fault: Refusal | null
  /** What the fault is about: the post in hand is a station. */
  readonly station: boolean
  /** A tower was in hand, over a path: a station there is what the click would mean. */
  readonly onPath?: true
  /** The tower stands beside the path he points at, and the line goes on: a second press on the same place is its last station. */
  readonly beside?: true
  /** That second press: what is added stands in the place of the tower the first one set. */
  readonly instead?: true
  /** With a fault, and over land that is not his: the tower nearest the pointer that would do, for the hand to show in gold; null where none in reach does. */
  readonly would?: LinePost | null
  /** It stands beside the pointer and not under it, the nearest place where it fits: the hand says so. */
  readonly aside?: true
  /** The pointer is over land that is not his: the last of `add` is the cable's end in the hand, and a press sets nothing. */
  readonly off?: true
  /** With a fault: it is of this post of the line as it is, and not of what is in the hand. */
  readonly of?: number
  /** With a fault: the pointer is over something the cable could go right through instead (R351), and what that is. */
  readonly offers?: Place['kind']
}

/** The line as this click leaves it. */
export const withAim = (posts: readonly LinePost[], a: Pick<Aim, 'add' | 'instead'>): readonly LinePost[] => [...(a.instead ? posts.slice(0, -1) : posts), ...a.add]

/** Squares between two presses that are on the same place. */
const SAME = 1.2
/** Squares off the pointer a tower may stand and still be the one pointed at; and beside what he planted himself, where the square pointed at would take that up. */
const SNAP = 2, BESIDE = 2
/** Every place a click with a station in the hand is taken on, or those about a pointer. */
export const stationsFor = (park: FbPark, hold: Pick<Hold, 'posts' | 'of' | 'next'>, at?: { readonly x: number; readonly y: number }): readonly StationTaken[] => stationsTaken(park, hold.posts, hold.next === 'high', hold.of?.id ?? -1, at)
const litKept = new WeakMap<FbPark, Map<string, readonly number[]>>()
/** The squares the next tower can stand on, for the plan to light; none before the first station. */
export function litFor(park: FbPark, hold: Hold): readonly number[] {
  const last = hold.posts.at(-1)
  let of = litKept.get(park)
  if (!of) litKept.set(park, (of = new Map()))
  const key = `${hold.next}:${JSON.stringify(hold.posts)}`
  let out = of.get(key)
  // Before the first of them, and with a station chosen: the ground a station takes, and the cable to it.
  if (!out && (!last || hold.next === 'station')) of.set(key, (out = [...new Set(stationsFor(park, hold).flatMap((s) => postCells(s.post)))]))
  if (!out && hold.next === 'glass') of.set(key, (out = []))
  if (!out) of.set(key, (out = squaresInReach(park, last!, hold.next === 'high', ownOf(hold), hold.posts)))
  return out
}

const nearest = (cells: readonly number[], at: { readonly x: number; readonly y: number }): { cell: number; d: number } | null => {
  let best: { cell: number; d: number } | null = null
  for (const cell of cells) {
    const dx = xOf(cell) + 0.5 - at.x, dy = yOf(cell) + 0.5 - at.y, d = Math.sqrt(dx * dx + dy * dy)
    if (!best || d < best.d) best = { cell, d }
  }
  return best
}

/** The squares its mouths could stand on about the home at the pointer, with glass in hand. */
export const litForGlass = (park: FbPark, hold: Hold, at: { readonly x: number; readonly y: number }): readonly number[] => (hold.next === 'glass' && hold.posts.length ? waysAcross(park, at, ownOf(hold)) : [])
/** What a click at `at` (squares on the plan) would do; and whether the cable could go right through whoever lives there. */
export function aimAt(park: FbPark, hold: Hold, at: { readonly x: number; readonly y: number }): Aim | null {
  const last = hold.posts.at(-1), own = ownOf(hold)
  // A line from zone to zone goes through no glass.
  if (hold.next === 'glass' && last && !hold.posts.some((p) => elsewhere(p))) {
    const way = mouthsTo(park, last, at, false, own, hold.posts)
    if ('code' in way) return { add: [], closes: null, fault: way, station: false }
    const bad = ownTwice(park, [...hold.posts, ...way.add], own)
    return { add: way.add, closes: null, fault: bad, station: false }
  }
  const over = aimOver(park, hold.next === 'glass' ? { ...hold, next: 'low' } : hold, at)
  if (over?.off) return over
  const place = over && last ? placeAt(park, cellOf(Math.floor(at.x), Math.floor(at.y))) : undefined
  // Where no tower does, the nearest that would (day-7, D372: "no tower may stand in the meadow", "No cabin turns as sharply as that", fifteen tries).
  const aim = over?.fault && last && hold.next !== 'station' && over.fault.code !== 'half-line' ? { ...over, would: nearestTower(park, hold, at) } : over
  return aim?.fault && aim.fault.code !== 'span' && place && (place.lives || place.kind === 'water') && !aim.closes && !placeFault(park, place, 0, own) && !mouthsIn(hold.posts).some((i) => lineTunnelAt(park, hold.posts, i, own) === place.key) ? { ...aim, offers: place.kind } : aim
}
/** The tower nearest a place that the line can go on to with one cable; null where nothing in reach takes one. */
function nearestTower(park: FbPark, hold: Hold, at: { readonly x: number; readonly y: number }): LinePost | null {
  const tower: Hold = hold.next === 'high' ? hold : { ...hold, next: 'low' }, n = nearest(litFor(park, tower), at)
  return n && { what: 'mast', cell: n.cell, high: tower.next === 'high' }
}
/** The home one of its own tunnels goes through. */
function lineTunnelAt(park: FbPark, posts: readonly LinePost[], i: number, own: number): string | null {
  const all = lineTunnels(park, { posts: posts.slice(Math.max(0, i - 1), i + 3), ring: false }, own)
  return 'code' in all ? null : all[0]?.place.key ?? null
}
function ownTwice(park: FbPark, posts: readonly LinePost[], own: number): Refusal | null {
  const all = lineTunnels(park, { posts, ring: false }, own)
  return 'code' in all ? all : null
}
/** Which of his free squares, the nearest to the pointer first, are tried for the tower a cable goes out from. */
const OUT_FROM = [0, 4, 12, 30]
/**
 * Over land that is not his, on the way to another zone: the hand holds the end of the cable, and no tower stands there. It goes on for as long as one cable reaches, from the last post or from a high tower
 * on this ground that the click over there would lay as well; only past that, or with something in its way, is it at fault (the coordinator, 2026-12-29: red all the way over had read as a refusal).
 */
function overNobodys(park: FbPark, beyond: Beyond, posts: readonly LinePost[], last: LinePost, own: number, at: { readonly x: number; readonly y: number }): Aim {
  const end = (hand: boolean): LinePost => ({ what: 'mast', cell: -1, high: true, at: { zone: '', cell: -1, door: -1, x: at.x, y: at.y, ridge: false, ...(hand ? { hand: true as const } : {}) } }), off = end(false)
  const from = (p: LinePost): Refusal | null => (reaches(p, off, park) ? cableFault(park, p, off, own) : { code: 'span', cell: -1 })
  let fault = from(last) ?? turnFault(park, posts, off, own), way: readonly LinePost[] = []
  if (fault) {
    const free = freeSquares(park, posts, own).map((c) => ({ c, m: (xOf(c) + 0.5 - at.x) * (xOf(c) + 0.5 - at.x) + (yOf(c) + 0.5 - at.y) * (yOf(c) + 0.5 - at.y) })).filter(({ m }) => m <= LINE.beyond * LINE.beyond).sort((a, b) => a.m - b.m)
    for (const n of OUT_FROM) {
      const post: LinePost | null = free[n] ? { what: 'mast', cell: free[n].c, high: true } : null
      if (!post || postFault(park, post, own, posts)) continue
      const no = from(post), on = no ? null : towersOn(park, posts, post, true, own)
      if (on && !turnFault(park, [...posts, ...on, post], off, own)) { fault = null; way = [...on, post]; break }
      if (no && no.code !== 'span') fault = no
    }
  }
  return { add: [...way, end(true)], closes: null, fault, station: false, off: true, would: beyond.near(way.at(-1) ?? last, at, own, [...posts, ...way]) }
}
function aimOver(park: FbPark, hold: Hold, at: { readonly x: number; readonly y: number }): Aim | null {
  const under = cellOf(Math.floor(at.x), Math.floor(at.y))
  const { posts, next } = hold, last = posts.at(-1), first = posts[0], own = ownOf(hold)
  if (last && park.about?.beyond && (under < 0 || !inParcel(park, under))) return overNobodys(park, park.about.beyond, posts, last, own, at)
  if (under < 0) return null
  if (last && first?.what === 'station' && posts.length >= 3 && (postCells(first).includes(under) || under === first.door)) {
    const old = wrongIn(park, posts, false, own), way = old ? null : towersOn(park, posts, first, next === 'high', own)
    if (old) return { add: [], closes: null, fault: old.fault, of: old.post, station: false }
    return { add: way ?? [], closes: 'ring', fault: way ? null : { code: 'span', cell: under }, station: true }
  }
  const path = isPath(park.kind[under]!), high = next === 'high'
  /** A station near the pointer: the first of the line, or its last, after the posts in `kept`. */
  const station = (kept: readonly LinePost[]): Aim => {
    const from = kept.at(-1), s = stationNear(park, at, own, kept, null, stationsFor(park, { ...hold, posts: kept }, at)), tower = from !== undefined && next !== 'station' ? ({ onPath: true } as const) : {}, again = kept === posts ? {} : ({ instead: true } as const)
    if (!s) return { add: [], closes: null, fault: { code: 'occupied', cell: under }, station: true, ...tower }
    const near = s.aside ? ({ aside: true } as const) : {}
    if (from && !s.spot) {
      // It would stand here, and no cable comes to it, or none that is long enough to be a ride: why not is asked of the line as it would be, for "Too far" had stood for a turn and a roof as well (2027-01-01).
      const old = wrongIn(park, kept, false, own)
      if (old) return { add: [], closes: null, fault: old.fault, of: old.post, station: false }
      const bare = stationNear(park, at, own, kept), by = bare?.spot && (reaches(from, bare.post, park) ? [] : towersOn(park, kept, bare.post, high, own) ?? towersToward(park, from, bare.post, high, own)), no = by && endsFault(park, [...kept, ...by, bare.post], own)
      return { add: [(bare ?? s).post], closes: null, fault: bare?.spot ? no || { code: 'span', cell: under } : s.fault, ...(bare?.spot ? { station: next === 'station' && no?.code !== 'half-line' } : { station: true, ...tower }) }
    }
    if (!from || !s.spot) return { add: [s.post], closes: null, fault: s.fault, station: true, ...tower, ...near }
    // The way a cable finds by itself is the fairer one; where the whole line would not be laid so, the one that is known to do.
    const fair = towersOn(park, kept, s.post, high, own), way = fair && !endsFault(park, [...kept, ...fair, s.post], own) ? fair : s.spot.way
    return { add: [...way, s.post], closes: 'station', fault: null, station: true, ...again, ...near }
  }
  if (!last || next === 'station') return station(posts)
  // Over a path a press sets a tower beside it and the line goes on; pressed again on the same place, that tower is its last station (day-7, D372: a press near a path had ended a line he was going on with).
  const { pressed } = hold
  const off = pressed && { x: pressed.x - at.x, y: pressed.y - at.y }
  if (path && off && pressed?.post === last && off.x * off.x + off.y * off.y <= SAME * SAME) { const end = station(posts.slice(0, -1)); if (!end.fault) return end }
  const stands = (cell: number): LinePost => ({ what: 'mast', cell, high })
  let cell = under
  const ground = postFault(park, stands(under), own, posts), his = plantedOn(park)
  // One cable reaches it, and may not go there: too low over a roof, or too sharp a turn.
  const fault = ground ?? (reaches(last, stands(under), park) ? cableFault(park, last, stands(under), own) ?? turnFault(park, posts, stands(under), own) : null)
  if (fault || his.has(under)) {
    // On a pen, a lane, a house: the square nearest to it, one in reach before one that is not. On his own trees and beds, one beside them where there is one (day-5, D182).
    const within = (cells: readonly number[], most: number): number | null => { const n = nearest(cells, at); return n && n.d <= most ? n.cell : null }
    const by = (cells: readonly number[]): number | null => within(cells.filter((c) => !his.has(c)), BESIDE) ?? (fault ? within(cells, SNAP) : cells.includes(under) ? under : null)
    const free = by(litFor(park, hold)) ?? by(freeSquares(park, posts, own))
    // Beside a path with no room for a tower a station is all that can be meant.
    if (free === null) return path ? station(posts) : { add: [stands(under)], closes: null, fault, station: false }
    cell = free
  }
  const aside = cell === under ? {} : ({ aside: true } as const)
  // Said only where a second press would do it.
  const post = { what: 'mast', cell, high } as const, beside = (way: readonly LinePost[]): { readonly beside?: true } => (path && !station([...posts, ...way]).fault ? { beside: true } : {})
  if (reaches(last, post, park)) return { add: [post], closes: null, fault: cableFault(park, last, post, own) ?? turnFault(park, posts, post, own), station: false, ...beside([]), ...aside }
  // Farther than one cable: the towers on the way lay themselves, as a path does.
  const way = towersOn(park, posts, post, high, own)
  return { add: [...(way ?? []), post], closes: null, fault: way ? null : towersToward(park, last, post, high, own) ? { code: 'turn', cell, glass: last.what === 'mouth' } : { code: 'span', cell: under }, station: false, ...(way ? beside(way) : {}), ...aside }
}
const freeKept = new WeakMap<FbPark, Map<string, readonly number[]>>()
/** Every square a tower could stand on, reach aside. */
function freeSquares(park: FbPark, posts: readonly LinePost[], own: number): readonly number[] {
  let of = freeKept.get(park)
  if (!of) freeKept.set(park, (of = new Map()))
  const key = JSON.stringify(posts)
  let out = of.get(key)
  if (!out) of.set(key, (out = Array.from({ length: W * H }, (_, c) => c).filter((c) => !postFault(park, { what: 'mast', cell: c, high: false }, own, posts))))
  return out
}

// ------------------------------------------------------------------ what it is worth

/** What a line drawn so far would cost: its posts, its cable, and the paths to its stations; of one gone on with, what is new. */
export function drawnPriceM(park: FbPark, posts: readonly LinePost[], ring: boolean, was: FbLine | null = null): number {
  return linePrice(park, posts, ring, was).priceM + posts.reduce((n, p) => n + doorPathM(park, p), 0)
}

/** The least it comes to when it is whole: with a station at its end, and never less than the shortest there is. */
export const leastDrawnM = (park: FbPark, posts: readonly LinePost[]): number => Math.max(LEAST_LINE_M, drawnPriceM(park, posts, false) + (posts.length > 1 && posts.at(-1)!.what === 'station' ? 0 : LINE.priceM.station))

/** What the line does to the park once it stands open: guests a day more, those it carries to a pen too far off among them; and the pens it costs a star, where a tower takes the hedge or the trees that hid the works. */
export interface LineDoes { readonly guests: number; readonly loses: readonly string[]; /** The animals in the shop it takes the last room of, in words (roomFor.ts), or absent. */ readonly takes?: string; /** What it takes up of his planting (cutSays.ts). */ readonly cuts?: Cut | null; /** The click would be refused, and why: said in the place of a number (day-2 read "+0 guests" there, 2026-12-24). */ readonly no?: string; /** What else it is to the place (areas/rideHere.ts), on the island. */ readonly says?: readonly HandRow[] }
export function lineDoes(park: FbPark, posts: readonly LinePost[], ring: boolean, of?: FbLine): LineDoes {
  const lay = { type: 'line', do: 'lay', id: of?.id ?? null, posts, ring, set: { open: true } } as const, out = act({ ...park, cashM: 1e6 }, lay)
  if (!out.ok) return { guests: 0, loses: [], no: noSays(park, lay, out.refusal, NO_PURSE) }
  const was = new Map(reading(park).pens.map((r) => [r.pen.id, r.stars]))
  return { guests: Math.round(drawsOf(out.park) - drawsOf(park)), loses: reading(out.park).pens.filter((r) => r.stars < (was.get(r.pen.id) ?? 0)).map((r) => r.pen.name), cuts: cutBy(park, out.park, out.laid), ...takesRoom(park, out.park) }
}
/** Whose last room goes with it. */
export function takesRoom(was: FbPark, now: FbPark): { readonly takes?: string } {
  const lost = roomLost(was, now, unlockedSpecies(was))
  return lost.length ? { takes: NO_ROOM_FOR.takes(lost.map((s) => animalName(s).toLowerCase())) } : {}
}

/** Guests a day an open line brings the park it stands in: what `lineDoes` had promised of it (played by hand: +79 before the click, and 41 on the card after). */
export function lineGain(park: FbPark, line: FbLine): number {
  return Math.max(0, Math.round(drawsOf(park) - drawsOf({ ...park, lines: park.lines!.map((l) => { if (l.id !== line.id) return l; const { open: _, ...shut } = l; return shut }) })))
}

export function sightName(park: FbPark, { thing }: Pick<SightMark, 'thing'>): string {
  if (thing.name !== undefined) return thing.name
  if (thing.kind === 'animal') return penById(park, thing.pen!)?.name ?? ''
  // On the island a herd is one of the ranges'; in the zoo it is the mammoths.
  const life = thing.kind === 'herd' || thing.kind === 'pack' ? lifeOf(park, thing) : undefined
  if (life) return herdName(life, thing.kind === 'pack' ? 'pack' : 'herd')
  if (thing.kind !== 'statue') return SIGHT_CALLED[thing.kind]
  const piece = park.decor?.find((p) => p.id === thing.piece)
  return STATUE_CALLED((piece && statueOf(park, piece)?.name) ?? '')
}

/** Why glass will not go there, with whose ride is in the way, or what else. */
export const glassSays = (park: FbPark, r: Extract<Refusal, { readonly code: 'glass' }>): string => TUNNEL_REFUSED[r.why](r.why === 'cable' ? cableBy(park, r.cell) : glassBy(park, r.cell))
/** What stands on a square, as people call it; null where nothing does. */
export function thingAt(park: FbPark, cell: number): string | null {
  const k = park.kind[cell]!, owner = park.owner[cell]!
  if (isLane(k)) return WORKS_CALLED.lane
  if (isPath(k)) return 'the path'
  const pen = penById(park, owner) ?? emptyOf(park, owner)
  if (pen) return `${pen.name}’s pen`
  const house = buildingById(park, owner), ride = ridesOf(park).find((r) => r.id === owner)
  if (house) return WORKS_CALLED[house.kind]
  if (ride) return ride.name
  const ground = park.terrain[cell], other = isSolid(k) ? park.about?.called?.(owner) : null
  return other ? other : ground === 'ridge' ? 'the rocks' : ground === 'water' ? 'the water' : null
}

/**
 * Which post of a whole line that is only drawn does not fit any more, and why, or null: something may have been laid there since (playtest day-2, 2026-12-24: a
 * keepers' lane had come under his tower, and "Build it" answered four clicks with a sound and no word).
 */
export function stuckAt(park: FbPark, { posts, ring }: Pick<FbLine, 'posts' | 'ring'>): { readonly post: number; readonly says: string } | null {
  const wrong = wrongIn(park, posts, ring, -1)
  if (wrong) return { post: wrong.post, says: stuckSays(park, posts, wrong.post, wrong.fault) }
  // Of one from zone to zone the island says the rest as it is built.
  const fault = posts.some((p) => elsewhere(p)) ? null : lineFault(park, posts, ring)
  return fault && { post: posts.length - 1, says: stuckSays(park, posts, posts.length - 1, fault) }
}
function stuckSays(park: FbPark, posts: readonly LinePost[], post: number, fault: Refusal): string {
  const called = posts[post]!.what === 'station' ? (post === 0 ? LINE_STUCK.first : LINE_STUCK.station) : LINE_STUCK.tower(posts.slice(0, post + 1).filter((p) => p.what !== 'station').length)
  const what = 'cell' in fault && typeof fault.cell === 'number' && fault.cell >= 0 && fault.code !== 'no-path' && fault.code !== 'turn' ? thingAt(park, fault.cell) : null
  return LINE_STUCK.says(called, what, after(handNo(fault.code, true) ?? noSays(park, null, fault, NO_PURSE)))
}
/** The first post of a line so far that does not fit there, or the one its cable cannot come to. A turn is said of the post it is at. What stands of it already is not asked again, as by the act (lineAct.ts lineFault). */
function wrongIn(park: FbPark, posts: readonly LinePost[], ring: boolean, own: number): { readonly post: number; readonly fault: Refusal } | null {
  const was = own < 0 ? undefined : linesHere(park).find((l) => l.id === own)?.posts, stands = (p: LinePost): boolean => was?.some((q) => samePost(q, p)) === true
  for (let i = 0; i < posts.length; i++) {
    if (stands(posts[i]!)) continue
    const fault = postFault(park, posts[i]!, own, posts.slice(0, i)), turn = fault ? null : turnFault(park, posts.slice(0, i), posts[i]!, own)
    if (fault ?? turn) return { post: turn ? i - 1 : i, fault: (fault ?? turn)! }
  }
  for (let i = 0; i < (ring ? posts.length : posts.length - 1); i++) {
    const j = (i + 1) % posts.length, fault = stands(posts[i]!) && stands(posts[j]!) ? null : cableFault(park, posts[i]!, posts[j]!, own)
    if (fault) return { post: j, fault }
  }
  return null
}

/** What other cabins do to who comes: guests a day fewer of the families and more of the bold, or the other way about, all of them together, and how many it carries an hour, as its card counts them: whoever reckons a day's guests by the twenty (`per`) has as many people on the ride (day-7, D392: "It carries 0 an hour, now 1", of 14). */
export interface Swap { readonly families: number; readonly bold: number; readonly all: number; readonly riders: readonly [number, number] }
export function swapDoes(park: FbPark, line: FbLine, cabin: CabinKind, per: number, guests: ((l: FbLine) => number) | null = (l) => lineGain({ ...park, lines: park.lines!.map((x) => (x.id === l.id ? l : x)) }, l)): Swap {
  const then: FbLine = { ...line, cabin }, was = readLine(park, line), now = readLine(park, then), a = guests ? guests(line) : was.guests / per, b = guests ? guests(then) : now.guests / per, p = tastesOf(was.thrill), q = tastesOf(now.thrill)
  const of = (k: 'families' | 'bold'): number => Math.round((b * q[k]) / (q.families + q.bold + q.any) - (a * p[k]) / (p.families + p.bold + p.any))
  return { families: of('families'), bold: of('bold'), all: Math.round(b - a), riders: [was.riders, now.riders] }
}
/** What one thing adds to a line's Thrill, as it is said beside the hand. */
const thrillSays = (park: FbPark, t: ThrillMark, cabin: CabinKind): string =>
  t.why === 'glass' ? REACTS(t.answer!.name, t.worth) : t.why === 'over' ? LINE_THRILL.over(t.name ?? penById(park, t.pen ?? -1)?.name ?? '', t.worth) : t.why === 'long' ? LINE_THRILL.long(t.worth) : t.why === 'fall' ? LINE_THRILL.fall(t.worth) : `${LINE_THRILL.cabin[cabin]}: Thrill +${t.worth.toFixed(1)}`
/** All that a line's Thrill is made of, for whoever points at the number. */
export const thrillMade = (park: FbPark, r: LineReading, cabin: CabinKind = 'closed'): string => {
  const all = r.thrills.map((t) => thrillSays(park, t, cabin))
  return LINE_THRILL.made([...new Set(all)].map((text) => LINE_THRILL.times(text, all.filter((x) => x === text).length)))
}

/** Of a tunnel in hand: through whom, how much glass and what that costs; and what of his own has to go for it. */
function glassRows(park: FbPark, hold: Hold, aim: Aim): HandRow[] {
  const pair = aim.add.slice(-2)
  if (pair.length < 2 || pair.some((p) => p.what !== 'mouth')) return []
  const all = lineTunnels(park, { posts: [hold.posts.at(-1)!, ...aim.add].slice(-3), ring: false }, ownOf(hold)), t = 'code' in all ? undefined : all[0]
  if (!t) return []
  const things = t.place.kind === 'pen' ? furnitureOf(park, t.place.id).filter((p) => { const m = middleOf(p); return inGlassWay(park, m.x, m.z, 3, [t]) }) : []
  const row = (text: string, bad = false): HandRow => ({ icon: null, text, bad })
  return [row(TUNNEL_HAND.through(t.place.name ? capital(t.place.name) : '', t.long, TUNNEL.priceM.mouths + (t.to - t.from) * TUNNEL.priceM.square)), ...(t.place.kind === 'pen' && !t.place.lives ? [row(TUNNEL_HAND.empty)] : []), ...(things.length ? [row(TUNNEL_HAND.takes(things.map((p) => p.kind)), true)] : [])]
}
export interface HandRow { readonly icon: 'view' | 'eye' | 'paw' | 'money' | 'flower' | null; readonly text: string; readonly bad: boolean; readonly own?: true }
/** As `handNo`; with the tallest pylon in the hand nothing is higher ("Too low here: go higher.", 2027-01-02). */
const lineNo = (hold: Hold, code: Refusal['code']): string | null => (hold.next === 'high' && (code === 'low' || code === 'house') ? NO_WHY.over : handNo(code, true))
/** The lines under the hand: the price, what this click would show, what it would spoil; or why it cannot be. `cashM` is what he has: an area's own purse holds nothing. */
export function lineSays(park: FbPark, hold: Hold, aim: Aim, reading: LineReading | null, before: LineReading | null, does: LineDoes, cashM: number): HandRow[] {
  const row = (icon: HandRow['icon'], text: string, bad = false): HandRow => ({ icon, text, bad })
  const through = aim.offers ? [row(null, TUNNEL_HAND.offer(aim.offers))] : []
  if (aim.off) return [aim.fault ? row(null, aim.fault.code === 'span' ? TOO_FAR(LINE.beyond) : partNo(park, aim.fault) ?? lineNo(hold, aim.fault.code) ?? noSays(park, null, aim.fault, NO_PURSE), true) : row(null, LINE_HAND.onward)]
  if (aim.fault) {
    const { code } = aim.fault
    if (aim.of !== undefined) return [row(null, stuckSays(park, hold.posts, aim.of, aim.fault), true)]
    if (aim.fault.code === 'glass') return [row(null, glassSays(park, aim.fault), true), ...(aim.would ? [row(null, LINE_HAND.gold)] : [])]
    if (aim.onPath || !aim.station || code === 'span') return [row(null, aim.onPath ? LINE_HAND.onPath : code === 'span' ? TOO_FAR(hold.posts.length && elsewhere(hold.posts.at(-1)!) ? LINE.beyond : LINE.reach, (park.about?.herds.length ?? 0) > 0) : partNo(park, aim.fault) ?? lineNo(hold, code) ?? noSays(park, null, aim.fault, NO_PURSE), true), ...(aim.would === undefined ? (hold.next === 'station' && stationsFor(park, hold).length ? [row(null, LINE_HAND.goldSquares)] : []) : [row(null, aim.would ? LINE_HAND.gold : LINE_HAND.nowhere)]), ...through]
    return [row(null, LINE_HAND.noStation(partNo(park, aim.fault) ?? lineNo(hold, code) ?? noSays(park, null, aim.fault, NO_PURSE), stationsFor(park, hold).length > 0 || (stationSpots(park, ownOf(hold), hold.posts).length > 0 ? null : false)), true)]
  }
  const posts = withAim(hold.posts, aim), priceM = drawnPriceM(park, posts, aim.closes === 'ring', hold.of)
  const out: HandRow[] = [...glassRows(park, hold, aim)]
  if (aim.aside) out.push(row(null, FITS_ASIDE))
  if (aim.beside) out.push(row(null, LINE_HAND.beside))
  if (aim.closes === 'ring') out.push(row(null, LINE_HAND.ring))
  if (aim.closes && reading) out.push(does.no ? row(null, does.no, true) : row('money', priceM <= cashM + 1e-9 ? LINE_HAND.inAll(priceM, does.guests) : LINE_HAND.short(priceM, cashM), false))
  else { const leastM = hold.of ? priceM + (posts.at(-1)!.what === 'station' ? 0 : LINE.priceM.station) : leastDrawnM(park, posts); out.push(row('money', LINE_HAND.soFar(leastM, cashM), leastM > cashM + 1e-9)) }
  // First what the click does: a player who meant a tower had set the last station by a walk, and thought his drawing lost (day-2, 2026-12-24).
  if (aim.closes && reading && !(hold.of && (does.no || priceM > cashM + 1e-9))) out.push(row(null, hold.of ? LINE_HAND.builds : LINE_HAND.whole), row(null, `${LINE_CARD.thrill} ${reading.thrill.toFixed(1)}. ${LINE_CARD.crowd}`))
  if (aim.closes && reading && !hold.of) out.push(row(null, LINE_HAND.runs(lineUpkeepM(cabinsFirst(reading.long), goesOut(posts)))))
  if (aim.closes && !hold.of) out.push(...(does.says ?? []))
  if (aim.closes && does.takes) out.push(row(null, does.takes, true))
  if (does.loses.length) out.push(row('eye', LINE_HAND.loses(namesOf(does.loses)), true))
  const cuts = aim.closes ? does.cuts : cutUnder(park, { ...park, lines: [...(park.lines ?? []), { id: -9, posts } as unknown as FbLine] }, posts.flatMap(postCells), { path: [], lane: [] })
  out.push(...cutRows(cuts))
  const wayM = aim.add.reduce((n, p) => n + doorPathM(park, p), 0)
  if (wayM >= 0.25) out.push(row(null, LINE_HAND.path(wayM)))
  if (reading) {
    // What this click brings the riders to scream at: the one thing that is most of it.
    const from = before?.long ?? 0, [top] = reading.thrills.filter((t) => t.why !== 'cabin' && t.at > from + 1e-6).sort((a, b) => (hold.next === 'glass' ? Number(b.why === 'glass') - Number(a.why === 'glass') : 0) || b.worth - a.worth)
    if (top) out.push(row('paw', thrillSays(park, top, 'closed')))
    // What it sees and what spoils it stands on the ground itself, each with its number; what is near and hidden does not.
    const hides = reading.hidden.filter((h) => h.at > from - 1 && !(before?.hidden ?? []).some((b) => b.pen === h.pen))
    if (hides.length) out.push(row('eye', LINE_HAND.hides(namesOf(hides.map((h) => penById(park, h.pen)?.name ?? ''))), true))
    const comes = reading.answers.filter((a) => a.at > from - 1), shy = reading.quiet.find((q) => q.at > from - 1)
    const stirred = comes.filter(disturbs)
    if (hold.next === 'glass' && stirred.length) out.push(row(null, COASTER_HAND.stirs(namesOf(stirred.map((a) => a.name))), true))
    else if (hold.next === 'glass' && !comes.length && shy) out.push(row(null, WILL_NOT[shy.why](shy.name), true))
  }
  return out
}

const drawnKept = new WeakMap<FbPark, Map<string, LineReading>>()
/**
 * The line's own reading while it is only drawn, or while a post of a standing one (`of`) is somewhere else; null until it has
 * two posts. A whole one is read in the park as the click would leave it, its stations' trees felled and its paths laid: read
 * over the ground as it still was, a drawing promised View 4.3 and rode at 3.6 (zoo-1, step 274).
 */
export function readDrawn(park: FbPark, posts: readonly LinePost[], ring: boolean, of?: GoneOn): LineReading | null {
  if (posts.length < 2) return null
  // One that stands in another zone as well is read by the island.
  const beyond = posts.some((p) => elsewhere(p)) || park.farLines?.some((l) => l.id === of?.id) ? park.about?.beyond : undefined
  let known = drawnKept.get(park)
  if (!known) drawnKept.set(park, (known = new Map()))
  const key = `${of?.id}:${of?.cabin}:${of?.cabins}:${of?.fareM}:${of?.theme}:${ring}:${JSON.stringify(posts)}`
  let out = known.get(key)
  if (!out && beyond) {
    const read = beyond.reads(posts, ring, of)
    if (read) known.set(key, read)
    return read
  }
  if (!out) {
    const laid = act({ ...park, cashM: 1e6 }, { type: 'line', do: 'lay', id: of?.id ?? null, posts, ring }), line = laid.ok ? (of ? lineById(laid.park, of.id) : laid.park.lines!.at(-1)) : undefined
    known.set(key, (out = laid.ok && line ? { ...readLine(laid.park, line), ...(of ? {} : { id: -1 }) } : readLine(park, of ? { ...of, posts, ring } : asDrawn(park, posts, ring))))
  }
  return out
}

// ------------------------------------------------------------------ the test ride

type Shape = Pick<FbLine, 'posts' | 'ring'>
/** Towers passed by `s` squares along the line. */
export function towersBefore(park: FbPark, line: Shape, s: number): number {
  const rope = ropeOf(park, line)
  return rope.spans.filter((q) => q.s <= s + 1e-6 && line.posts[q.from]!.what === 'mast').length
}
/** The name of the animal nearest the cable at `s`, where one is near. */
function nearBy(park: FbPark, line: Shape, s: number): string {
  const p = ropeAt(ropeOf(park, line), s)
  let best = '', bestD = 4
  for (const t of thingsOf(park)) {
    if (t.kind !== 'animal') continue
    const [x0, y0, x1, y1] = t.boxes[0]!, dx = Math.max(x0 - p.x, 0, p.x - x1), dy = Math.max(y0 - p.y, 0, p.y - y1), d = Math.sqrt(dx * dx + dy * dy)
    if (d < bestD) { bestD = d; best = penById(park, t.pen!)?.name ?? '' }
  }
  return best
}

/** The same with what it is at there: "Rook at its rack". */
const seenAs = (park: FbPark, m: SightMark): string => (m.brought && BROUGHT_TO[m.brought]?.(sightName(park, m))) || sightName(park, m)
const goodAt = (park: FbPark, line: Shape, m: SightMark, r?: LineReading): string =>
  m.within ? RIDE_SAYS.within(r?.answers.find((a) => Math.abs(a.at - m.at) < 4)?.name ?? sightName(park, m)) :
  m.thing.kind === 'water' ? RIDE_SAYS.water(nearBy(park, line, m.at)) : !m.close ? RIDE_SAYS.above(sightName(park, m)) : m.over ? RIDE_SAYS.over(seenAs(park, m)) : RIDE_SAYS.past(seenAs(park, m))
const badAt = (park: FbPark, line: Shape, m: Extract<Mark, { mark: 'works' | 'dull' }>): string => {
  const what = m.mark === 'dull' ? RIDE_SAYS.dull : WORKS_CALLED[m.what], n = towersBefore(park, line, m.mark === 'dull' ? m.from : m.at)
  return n > 0 ? RIDE_SAYS.after(what, n) : RIDE_SAYS.start(what)
}
/** "Best: low over Rook. Worst: the keeper yard after the third tower." */
export function rideSentence(park: FbPark, line: Shape, r: LineReading): string {
  if (!r.best) return RIDE_SAYS.nothing
  const best = goodAt(park, line, r.best, r), ends = r.marks.some((m) => m.mark === 'finale'), end = r.best.at * 2 < r.long ? RIDE_SAYS.start : RIDE_SAYS.end
  return `${RIDE_SAYS.best(ends ? end(best) : best)}${r.worst ? ` ${RIDE_SAYS.worst(badAt(park, line, r.worst))}` : ''}`
}

/** What a mark of the strip says when it is pointed at. */
export function markSays(park: FbPark, m: Mark): string {
  switch (m.mark) {
    case 'sight': {
      const more = !m.along || !lifeOf(park, m.thing) ? null : (m.right ?? 0) < 1.5 ? MARK_SAYS.past : m.along[1] - m.along[0] < RIDE_SEES.roams.long - 1 ? MARK_SAYS.glimpse : null
      return `${MARK_SAYS.sight(m.thing.kind === 'hunt' ? HUNT_SAYS : seenAs(park, m), m.worth)}${more ? ` (${more})` : ''}${m.sold ? ` (${MARK_SAYS.sold})` : m.nth > 1 ? ` (${MARK_SAYS.again})` : ''}`
    }
    case 'works': return MARK_SAYS.works(WORKS_CALLED[m.what], m.worth)
    case 'dull': return MARK_SAYS.dull(m.to - m.from, m.worth)
    case 'finale': return MARK_SAYS.finale(sightName(park, m), m.worth)
  }
}

// ------------------------------------------------------------------ a post taken up

/** A place a post taken up could be set down at, and the line as it would then be. */
export interface Setting { readonly cells: readonly number[]; readonly x: number; readonly y: number; readonly post: LinePost }

/**
 * Every place post `i` of a line could be set down at, or a new tower put into the span after it (`fresh`): on free ground,
 * in reach of the posts either side of it and clear of every roof. The plan lights them, and the post goes to the nearest.
 */
export function settingsFor(park: FbPark, line: Shape, own: number, i: number, fresh: boolean, high: boolean): readonly Setting[] {
  const n = line.posts.length, was = line.posts[i]!, rest = line.posts.filter((_, k) => fresh || k !== i)
  const near = [fresh ? was : i > 0 ? line.posts[i - 1] : line.ring ? line.posts[n - 1] : undefined, i < n - 1 ? line.posts[i + 1] : line.ring ? line.posts[0] : undefined].filter((p): p is LinePost => p !== undefined)
  // What is lit is taken: the whole line with it there is one the act lays, its turns too.
  const joins = (post: LinePost): boolean => near.every((q) => reaches(q, post, park) && !cableFault(park, q, post, own)) && isTaken(park, line, own, fresh ? [...line.posts.slice(0, i + 1), post, ...line.posts.slice(i + 1)] : line.posts.map((p, k) => (k === i ? post : p)))
  if (!fresh && was.what === 'station') {
    return stationSpots(park, own, rest).filter((s) => joins(s.post)).map((s) => ({ cells: postCells(s.post), x: postAt(s.post).x, y: postAt(s.post).y, post: s.post }))
  }
  const out: Setting[] = []
  for (let cell = 0; cell < W * H; cell++) {
    const post: LinePost = { what: 'mast', cell, high }
    if (reaches(near[0]!, post, park) && !postFault(park, post, own, rest) && joins(post)) out.push({ cells: [cell], x: xOf(cell) + 0.5, y: yOf(cell) + 0.5, post })
  }
  return out
}
/** Whether the act takes these in place of a line's posts; of one that is not whole yet nobody asks. */
const isTaken = (park: FbPark, line: Shape, own: number, posts: readonly LinePost[]): boolean => !(line.ring || (line.posts.length > 1 && line.posts.at(-1)!.what === 'station')) || !endsFault(park, posts, own, line.ring)
/** The setting nearest a point of the plan. */
function nearestSetting(settings: readonly Setting[], at: { readonly x: number; readonly y: number }): Setting | null {
  let best: Setting | null = null, rank = Infinity
  for (const s of settings) {
    const d = (s.x - at.x) * (s.x - at.x) + (s.y - at.y) * (s.y - at.y)
    if (d < rank - 1e-9) { rank = d; best = s }
  }
  return best
}

/**
 * The line with post `i` (or a new tower after it, `fresh`) brought to `at`. Where a cable would no longer reach, towers
 * come in between by themselves, as they do while a line is drawn; where none can, it stays at the nearest place it may
 * stand. `at` in the answer is the post's own place in the line.
 */
export function bringTo(park: FbPark, line: Shape, own: number, i: number, fresh: boolean, high: boolean, settings: readonly Setting[], at: { readonly x: number; readonly y: number }): { readonly posts: readonly LinePost[]; readonly at: number } | null {
  const n = line.posts.length, rest = line.posts.filter((_, k) => fresh || k !== i)
  const before = fresh ? line.posts.slice(0, i + 1) : line.posts.slice(0, i), after = line.posts.slice(i + 1)
  const prev = before.at(-1) ?? (line.ring ? line.posts[n - 1] : undefined), next = after[0] ?? (line.ring ? line.posts[0] : undefined)
  const whole = (post: LinePost): { posts: readonly LinePost[]; at: number } | null => {
    const one = prev ? towersToward(park, prev, post, high, own, rest) : [], two = one && next ? towersToward(park, post, next, high, own, [...rest, ...one]) : one ? [] : null
    if (!one || !two) return null
    // The first post keeps its place at the head of a ring: what comes before it goes to the end.
    const out = before.length ? { posts: [...before, ...one, post, ...two, ...after], at: before.length + one.length } : { posts: [post, ...two, ...after, ...one], at: 0 }
    return isTaken(park, line, own, out.posts) ? out : null
  }
  if (!fresh && line.posts[i]!.what === 'station') {
    const s = stationNear(park, at, own, rest), out = s && !s.fault ? whole(s.post) : null
    if (out) return out
  } else {
    const free = nearest(Array.from({ length: W * H }, (_, c) => c).filter((c) => { const dx = xOf(c) + 0.5 - at.x, dy = yOf(c) + 0.5 - at.y; return dx * dx + dy * dy < SNAP * SNAP && !postFault(park, { what: 'mast', cell: c, high }, own, rest) }), at)
    const out = free && whole({ what: 'mast', cell: free.cell, high })
    if (out) return out
  }
  const s = nearestSetting(settings, at)
  return s && whole(s.post)
}

/**
 * Where a post is wanted, squares, as the pointer goes on from where it took hold of it: as far on as the pointer has gone, whether that was at its foot or up its shaft. The ground one sees behind the head of a tower is
 * three squares off (day-7, D397: "Dragging towers by the shaft did nothing, by the foot once added one"). `foot`: where it stood; `from`: the ground under the pointer then.
 */
export const pulledTo = (hold: { readonly foot: { readonly x: number; readonly y: number }; readonly from: { readonly x: number; readonly y: number } }, now: { readonly x: number; readonly y: number }): { readonly x: number; readonly y: number } =>
  ({ x: now.x + hold.foot.x - hold.from.x, y: now.y + hold.foot.y - hold.from.y })

/** A standing line by its id with its reading as it stands. */
export const lineRead = (park: FbPark, id: number): { readonly line: FbLine; readonly reading: LineReading } | null => {
  const line = lineById(park, id)
  return line ? { line, reading: readLine(park, line) } : null
}
export { cableSquares, postAt }
export const REACH = LINE.reach

/** What the buttons for a tower of a standing line send: it set low or high; and the posts without it, or without both mouths of its glass: towers come where the cable would else be too long. */
export const towerTurned = (line: FbLine, i: number, high: boolean): Extract<LineAction, { do: 'lay' }> =>
  ({ type: 'line', do: 'lay', id: line.id, ring: line.ring, posts: line.posts.map((p, k) => (k === i && p.what === 'mast' ? { ...p, high } : p)) })
export function withoutPost(park: FbPark, line: FbLine, i: number): readonly LinePost[] {
  const a = mouthsIn(line.posts).find((k) => i === k || i === k + 1)
  if (a === undefined) return line.posts.filter((_, k) => k !== i)
  const before = line.posts.slice(0, a), after = line.posts.slice(a + 2), from = before.at(-1), to = after[0] ?? (line.ring ? line.posts[0] : undefined)
  return [...before, ...((from && to && towersToward(park, from, to, false, line.id, [...before, ...after])) || []), ...after]
}
