/**
 * For what is in hand there is a place, or the one thing to move is named (R330). `findPlace` looks over an area for the best
 * place for an animal, a yard, a station, a house or a resort, by the rule its facing goes by (R312): it is fed, its nests
 * lay, its guests see no works, it spoils nothing, it brings most, it costs least. Where an animal has no place that keepers
 * reach, or a thing none at all, it tries what one other click would do for it, the cheapest first: a yard moved, something
 * else moved, a yard built, somebody crated up. What it proposes has been done whole on a copy, its ways with it, and the thing
 * in hand stood after it. It works in small steps, so that a screen can look while it draws.
 */
import { HATCHERY, MOVE_IN, type HeartId } from '../data/areas.ts'
import { BUILDING_SIDE, FB_SPECIES, MOVE, STARS } from '../data/frontBack.ts'
import { cachedField, lifted } from '../frontback/actions.ts'
import { better, foodSteps } from '../frontback/facing.ts'
import { TURNS, cheb, doorIn, doorOf, endsOf, keepersAt, penEnds, sideOf, squareCells, xOf, yOf, type FbPark, type FbPen, type StaffWay, type Turn } from '../frontback/park.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { keeperSteps, worksMask } from '../frontback/rules.ts'
import { areaAct, type AreaAct } from './acts.ts'
import { keepsPlace } from './dear.ts'
import { waysAt, type IsleWay } from './facing.ts'
import { fitCorners, partSide, type Part } from './fits.ts'
import { huntersOf, roomLacks } from './hatchery.ts'
import { loudCells, readIsle, viewCells, type IsleReading } from './reading.ts'
import { screens, sees } from './sight.ts'
import { WHOM, canLeave, savedBy, savedNear, worksOut } from './soonOn.ts'
import { LENT_M, dropGround, fromDraft, lent, siteDraft } from './site.ts'
import { areaOf, withArea, inOrder, type Area, type Isle } from './state.ts'

/** What is in hand: the ground it wants, the id of what is moved (-1: it is new here), and the click that stands it. `kind`: which house it is. */
export interface InHand {
  readonly part: Part
  readonly ignore: number
  readonly kind?: 'yard' | 'station'
  /** The pen in the zone it is over that a yard is for: he came from that animal, which is hungry, and no place does that does not feed it (H 1, 2026-12-29: "Too far from Felix" at the "Best place"). Or that a station is for: one from which guards are there sooner. */
  readonly whom?: number | undefined
  /** Which animal it is, by its number among the kin: neither of its parents is asked to make way for it (R397). */
  readonly who?: number | undefined
  readonly act: (area: HeartId, corner: number, turn: Turn) => AreaAct
  /** How its keepers come to it by that act; absent: over a back area. */
  readonly way?: StaffWay
  /** Ground he has drawn a ride on: it is his to give up, and no place is proposed there (R360). */
  readonly drawn?: ReadonlySet<number> | undefined
  /** Only there would it be as somebody wants it who has written about it (partyAsks.ts), in an area as that then is; and whether, with it standing there, the other animal the letter names has a place beside it. */
  readonly asks?: (isle: Isle, area: Area) => readonly { readonly corner: number; readonly turn: Turn }[]
  readonly both?: (after: Isle, area: Area) => boolean
  /** The same hand over the island as it is once something else has been done for so much: how a pen is served there is another thing by then (servedOn.ts). */
  readonly then?: (isle: Isle, spentM: number) => InHand
  /** It is set down to breed (newPairs.ts): what makes room for it takes no pair apart that lays. */
  readonly lays?: true
}
export interface Place { readonly corner: number; readonly turn: Turn; readonly way: IsleWay }
/** The one click that makes room: what it does to what, where that would stand then (null: it leaves), what it costs, and the place there is then. */
export interface Makes {
  readonly act: AreaAct
  readonly what: 'move' | 'yard' | 'crate'
  readonly id: number
  readonly to: { readonly corner: number; readonly side: number } | null
  readonly priceM: number
  readonly then: Place
  /** Guests a month the two clicks bring together, less than nothing where they cost some: an advised move had lost as many as it won (day-3, D205), and "no extra guests" stood over one that cost nine (2027-01-02). */
  readonly brings: number
}
export interface Found {
  readonly best: Place | null
  readonly makes: Makes | null
  /** Neither here: another area that has a place for it, one of ours before one for sale. */
  readonly elsewhere: { readonly area: HeartId; readonly ours: boolean; readonly place: Place } | null
  /** Asked for beside another, and not to be had here: an area of ours with ground for the two of them. */
  readonly both?: HeartId
  /** A nursery would stand here, and no two would breed by it: there is no best place then, and the hand says why (2026-12-29: "Best place" over "Not breeding: Archie can see Ruby"). */
  readonly idle?: true
}

/** The squares food would be carried to a pen as it stands and is served. */
const carriedTo = (site: FbPark, p: FbPen): number => foodSteps(site, p.corner, sideOf(p), p.turn, p.tunnel ? 'tunnel' : 'back')
const within = (n: number, species: SpeciesId): boolean => n >= 0 && n <= FB_SPECIES[species].reach
/** Whether an animal of this kind would be fed in a pen that stands: how far its food is carried is its kind's own. */
export const fedIn = (area: Area, pen: FbPen, species: SpeciesId): boolean => within(carriedTo(lent(area), pen), species)

/** Places looked at whole in an area as it stands, and in one with a thing moved; and places tried for the thing that moves. */
const LOOKS = { best: 60, then: 6, moves: 14, station: 16 } as const
/** Among so many places the hand on the page looks for the best. */
export const SOUGHT = LOOKS.best

interface Spot { readonly corner: number; readonly turn: Turn; readonly guess: number; /** Keepers would bring its food there, as far as their steps go. */ readonly near: boolean; /** They might: a door of theirs is near enough. */ readonly could: boolean }
/** Every place it fits at, the likeliest to be good first: by the ways it needs, the works before it, and how far its food is carried. Nothing is laid for it. */
function spots(isle: Isle, area: Area, hand: InHand): Spot[] {
  const park = lent(area, isle.day), side = partSide(hand.part), pen = 'pen' in hand.part ? hand.part.pen : null
  const by = hand.way ?? 'back', path = cachedField(park, 'path').dist, lane = cachedField(park, by === 'tunnel' ? 'tunnel' : 'lane').dist
  // The cheapest staff path to a spot as it lies may run over the squares the pen itself will cover; the one that is laid then comes another way, and can be a third as long (2026-12-29).
  const steps = pen && by === 'back' ? keeperSteps(park) : null, doors = steps ? [...steps.keys()].filter((c) => steps[c] === 0) : []
  const works = pen ? worksMask(park) : null, loud = pen || 'resort' in hand.part ? loudCells(area) : null
  const hears = (c: number): boolean => c >= 0 && !!(loud?.strip?.[c] || loud?.guns?.[c])
  // What a station would save with its door there.
  const saves = hand.kind === 'station' ? savedNear(isle, area.id, hand.whom) : null
  const asked = hand.asks && new Set(hand.asks(isle, area).map((s) => `${s.corner}:${s.turn}`))
  const hungry = hand.kind === 'yard' ? area.site.pens.filter((p) => !within(carriedTo(park, p), p.species)) : []
  return TURNS.flatMap((turn) => fitCorners(area, hand.part, turn, hand.ignore).filter((corner) => !asked || asked.has(`${corner}:${turn}`)).filter((corner) => !hand.drawn?.size || !squareCells(corner, side)!.some((c) => hand.drawn!.has(c))).map((corner): Spot => {
    const { front, back } = endsOf(corner, side, turn)
    const near = pen !== null && within(foodSteps(park, corner, side, turn, by), pen)
    const ways = pen ? (path[front] ?? Infinity) + (lane[by === 'tunnel' ? doorIn(corner, side, turn) : back] ?? Infinity) : hand.part && 'building' in hand.part ? lane[front] ?? Infinity : path[front] ?? Infinity
    const could = near || (pen !== null && back >= 0 && doors.some((c) => Math.abs(xOf(c) - xOf(back)) + Math.abs(yOf(c) - yOf(back)) <= FB_SPECIES[pen].reach))
    let guess = (near ? 100 : could ? 50 : 0) - Math.min(60, ways * 4)
    if (works) for (let y = -STARS.unspoiltCells; y <= STARS.unspoiltCells; y++) for (let x = -STARS.unspoiltCells; x <= STARS.unspoiltCells; x++) if (works[front + y * 30 + x]) guess -= 3
    if ('resort' in hand.part) guess += 9 * new Set(viewCells({ corner, side, turn }).map((c) => (area.site.terrain[c] === 'water' ? 'water' : area.site.pens.find((p) => p.id === area.site.owner[c])?.species)).filter((v) => v)).size
    if (loud && (pen ? hears(front) : squareCells(corner, side)!.some(hears))) guess -= 25
    if (saves) guess = (front < 0 ? 0 : saves(front)) - Math.min(60, ways * 4) / 10
    if (hungry.length) guess -= 3 * Math.min(...hungry.map((p) => Math.max(0, cheb(keepersAt(p), front) - FB_SPECIES[p.species].reach / 2)))
    return { corner, turn, guess, near, could }
  })).filter((s) => s.guess > -Infinity).sort((a, b) => b.guess - a.guess || a.corner - b.corner)
}
/** Whether there is ground for an animal in a zone where keepers would bring its food, whatever a way there costs. */
export const fitsFed = (isle: Isle, area: Area, hand: InHand): boolean => spots(isle, area, hand).some((s) => s.near)
/** The first so many of these, no more than two from one small piece of ground, so that they are not all one place. */
function spread(all: readonly Spot[], n: number): Spot[] {
  const taken = new Map<number, number>(), out: Spot[] = []
  for (const s of all) {
    const at = ((yOf(s.corner) / 3) | 0) * 10 + ((xOf(s.corner) / 3) | 0), k = taken.get(at) ?? 0
    if (k >= 2) continue
    taken.set(at, k + 1)
    out.push(s)
    if (out.length >= n) break
  }
  return out
}

/** What a place comes to for what is in hand; of a station not yet what it is good for (`worthOf`). */
function wayAt(isle: Isle, id: HeartId, hand: InHand, s: Pick<Spot, 'corner' | 'turn'>): Place | null {
  const area = areaOf(isle, id)!, own = hand.ignore >= 0 ? hand.ignore : area.site.nextId
  const [way] = waysAt(isle, id, own, (turn) => hand.act(id, s.corner, turn), [s.turn], hand.whom)
  if (!way) return null
  // Set down to breed, it is no use where it does not.
  return { corner: s.corner, turn: s.turn, way: 'pen' in hand.part && area.brood ? { ...way, mate: roomForTwo(way, id, own, hand), faults: (way.faults ?? 0) + Number(hand.lays === true && (way.nests ?? 0) <= 0) } : way }
}
/** What a station's place comes to: the seconds its men are sooner at the animals of the zone (soonOn.ts `savedBy`). It went by how far they were from the way in and from what hunts, in a straight line, and stood next to the command center, where guards come from already (2026-12-30). */
const worthOf = (isle: Isle, id: HeartId, hand: InHand, p: Place): Place => {
  const saved = Math.round(savedBy(isle, id, areaOf(p.way.tried.isle, id)!, hand.ignore >= 0 ? hand.ignore : areaOf(isle, id)!.site.nextId, hand.whom))
  // Taken for one animal, so many seconds sooner at that one outweigh a thing to be said against the place, which the hint says in red: guards were 3 seconds sooner at Daisy on the best place, and 19 on another (2026-12-31).
  return { ...p, way: hand.whom === undefined ? { ...p.way, fed: saved } : { ...p.way, fed: saved - A_FAULT * WHOM * (p.way.faults ?? 0), faults: 0 } }
}
/** Seconds at that one that a fault of the place is worth. */
const A_FAULT = 4
/** Which of two there is less to say against, before it is asked what they are good for: below nothing for the first. */
const against = (a: Place, b: Place): number => Number(a.way.idle === true) - Number(b.way.idle === true) || (a.way.faults ?? 0) - (b.way.faults ?? 0)
/**
 * Whether one that stands there with nobody of its kind in sight has room for one to breed with: a pen as large, fed, that the two see each other from and nothing that hunts sees: 1; 2 where it has its mate already, 0 where there is no such
 * ground. (day-2, 2026-12-24: a grown one set on the gold for $3.9M, with no ground beside it for whom it was meant for.) And 0 where a hunter looks on or the zone is too small for its kind to lay in: "Room for a mate." stood over a
 * zone of two plots, and a triceratops wants three (2027-01-02).
 */
function roomForTwo(way: IsleWay, id: HeartId, own: number, hand: InHand): number {
  const after = way.tried.after.areas.find((a) => a.area.id === id)!, me = after.brood?.parents.find((p) => p.pen === own), pen = after.area.site.pens.find((p) => p.id === own)
  if (!me || !pen || me.mate !== null || !('pen' in hand.part)) return 2
  // Nor where the nursery has as many pairs as it takes.
  if (me.hunter !== null || roomLacks(after.area, hand.part.pen) !== null || after.brood!.pairs.filter((p) => p.lays).length >= after.brood!.holds.nests) return 0
  const side = partSide(hand.part), site = lent(after.area), shut = screens(after.area), cells = squareCells(pen.corner, sideOf(pen)) ?? [], { pen: species } = hand.part, hunters = huntersOf(after.area).filter((h) => h.species !== species)
  return Number(TURNS.some((turn) => fitCorners(after.area, hand.part, turn).some((corner) => {
    if (cheb(corner, pen.corner) > HATCHERY.sight + side) return false
    const theirs = squareCells(corner, side)!
    return within(foodSteps(site, corner, side, turn, hand.way ?? 'back'), species) && sees(shut, cells, theirs) && !hunters.some((h) => sees(shut, h.cells, theirs))
  })))
}
/** Whether a place will do: for an animal, that it is fed there; for a yard he builds for somebody, that this one is. */
export const does = (hand: Pick<InHand, 'part' | 'whom'>, p: Place | null): p is Place => p !== null && ((!('pen' in hand.part) && hand.whom === undefined) || p.way.fed > 0)
/** Pairs that lay in an area. */
export const laying = (read: IsleReading, id: HeartId): number => read.areas.find((a) => a.area.id === id)?.brood?.pairs.filter((q) => q.lays).length ?? 0
/** Whether two breed in an area with a nursery set down there. */
const breeds = (p: Place, id: HeartId): boolean => laying(p.way.tried.after, id) > 0

/**
 * The best of the `n` likeliest places in an area for what is in hand. `not`: a corner that is none of them, or that only with this side to the front. `sure`: and where that one does not do, or has something to complain of (faults.ts), of all there are, so that none is called the
 * best while another has nothing.
 */
export function* bestOf(isle: Isle, id: HeartId, hand: InHand, n: number, not: number | Pick<Place, 'corner' | 'turn'> | null = null, sure = false): Generator<void, Place | null> {
  let top: Place | null = null, whole = 0
  const all = spots(isle, areaOf(isle, id)!, hand).filter((x) => (typeof not === 'number' ? x.corner !== not : x.corner !== not?.corner || x.turn !== not.turn)), first = new Set(spread(all, n))
  yield
  for (const some of [first, new Set(sure ? all : [])]) {
    if (some !== first && does(hand, top) && top.way.faults === 0) break
    for (const s of some) {
      if (some !== first && first.has(s)) continue
      let p = wayAt(isle, id, hand, s)
      // A station's seconds take ten times as long as its place: they are worked out at the likeliest so many of those there is least to say against.
      if (p && hand.kind === 'station') {
        const more: number = top && hand.whom === undefined ? against(p, top) : -1
        if (more < 0 && (!top || hand.whom === undefined)) whole = 0
        p = more > 0 || whole >= LOOKS.station ? null : worthOf(isle, id, hand, p)
        if (p) whole++
        else if (top && whole >= LOOKS.station && !top.way.idle && !top.way.faults) return top
      }
      if (p && (!top || better(p.way, top.way) > 0)) top = p
      yield
    }
  }
  return top
}

const more = new WeakMap<Place, boolean>()
/** Whether an animal's best place brings more guests than the ground that touches it, or is all there is: only then is it gold (view/goodSpot.ts bringsMore, 2026-12-31). A house's is gold for what it does there. */
export function bringsMore(isle: Isle, id: HeartId, hand: InHand, best: Place): boolean {
  if (!('pen' in hand.part)) return true
  let is = more.get(best)
  if (is === undefined) {
    const side = partSide(hand.part), its = Math.round(best.way.guests)
    is = !spots(isle, areaOf(isle, id)!, hand).some((s) => cheb(s.corner, best.corner) === side && ((w) => w !== null && w.way.fed >= best.way.fed && (w.way.nests ?? 0) >= (best.way.nests ?? 0) && Math.round(w.way.guests) >= its)(wayAt(isle, id, hand, s)))
    more.set(best, is)
  }
  return is
}

/** The area with a thing taken up, and what only it used. */
function without(isle: Isle, area: Area, id: number): Area {
  if (area.resorts.some((r) => r.id === id)) {
    const draft = siteDraft(area)
    dropGround(draft, id)
    return { ...area, site: fromDraft(area, draft), resorts: area.resorts.filter((r) => r.id !== id) }
  }
  const { about: _about, ...site } = lifted(lent(area, isle.day), id)
  return { ...area, site: { ...site, cashM: 0, terrain: area.site.terrain } as FbPark }
}
/** What could be moved, as a thing in hand, a yard aside: of the animals only those he has made nothing of (R397). */
function movables(isle: Isle, area: Area, hand: InHand): (InHand & { readonly side: number; readonly corner: number })[] {
  const site = (id: number) => (at: HeartId, corner: number, turn: Turn): AreaAct => ({ do: 'site', area: at, action: { type: 'move', id, corner, turn } })
  return [
    ...area.site.buildings.filter((b) => b.kind === 'station' && b.id !== hand.ignore).map((b) => ({ part: { building: true as const }, ignore: b.id, kind: 'station' as const, ...(b.tunnel ? { way: 'tunnel' as const } : {}), act: site(b.id), side: BUILDING_SIDE, corner: b.corner })),
    ...area.resorts.filter((r) => !r.given && r.id !== hand.ignore).map((r) => ({ part: { resort: true as const }, ignore: r.id, act: (at: HeartId, corner: number, turn: Turn): AreaAct => ({ do: 'resort', area: at, corner, turn, moving: r.id }), side: r.side, corner: r.corner })),
    ...area.site.pens.filter((p) => p.id !== hand.ignore && !keepsPlace(isle, area, p, hand.who)).map((p) => ({ part: { pen: p.species, genes: p.genes }, ignore: p.id, ...(p.tunnel ? { way: 'tunnel' as const } : {}), act: site(p.id), side: sideOf(p), corner: p.corner })),
  ]
}

/** The one click that would make room, the cheapest that does; null where none of them would. `leaves`: somebody would go into a crate for it, and nothing else is tried. */
function* oneClick(isle: Isle, id: HeartId, hand: InHand, leaves = false): Generator<void, Makes | null> {
  const area = areaOf(isle, id)!, side = partSide(hand.part), isPen = 'pen' in hand.part
  const fed = (i: Isle): Set<number> => { const site = lent(areaOf(i, id)!, i.day); return new Set(site.pens.filter((p) => within(carriedTo(site, p), p.species)).map((p) => p.id)) }
  const was = fed(isle)
  let top: Makes | null = null
  /** A first click done, and what is in hand stood after it: nobody who was fed goes hungry for it. */
  const tried = function* (act: AreaAct, what: Makes['what'], of: number, to: Makes['to'], goes = -1): Generator<void, void> {
    const out = areaAct(isle, act)
    if (!out.ok || (top && out.priceM >= top.priceM)) return
    const now = fed(out.isle)
    if ([...was].some((p) => p !== goes && !now.has(p))) return
    const all = spots(out.isle, areaOf(out.isle, id)!, hand)
    yield
    if (isPen && !all[0]?.near) return
    let then: Place | null = null
    for (const s of spread(all, LOOKS.then)) { const at = wayAt(out.isle, id, hand, s), p = at && hand.kind === 'station' ? worthOf(out.isle, id, hand, at) : at; yield; if (does(hand, p) && (!then || better(p.way, then.way) > 0)) then = p }
    if (then && hand.lays && laying(then.way.tried.after, id) < laying(readIsle(isle), id)) return
    if (then &&(!top || out.priceM < top.priceM)) top = { act, what, id: of, to, priceM: out.priceM, then, brings: changes(readIsle(isle), then.way.tried.after) }
  }
  // The one that leaves is the one fewest come for, and nobody he has made something of.
  if (leaves) {
    for (const p of [...area.site.pens].filter((q) => q.id !== hand.ignore && sideOf(q) >= side - 1 && !keepsPlace(isle, area, q, hand.who)).sort((a, b) => FB_SPECIES[a.species].crowd - FB_SPECIES[b.species].crowd)) {
      yield* tried({ do: 'crate', area: id, pen: p.id }, 'crate', p.id, null, p.id)
      if (top) break
    }
    return top
  }
  // Where it could stand if only somebody fed it there, for a yard to go near.
  const open = isPen ? spread(spots(isle, area, hand), 6).map((s) => endsOf(s.corner, side, s.turn).back) : []
  const yardSpots = function* (i: Isle, yard: InHand): Generator<void, Spot[]> {
    const all = spots(i, areaOf(i, id)!, yard)
    yield
    return spread(all.map((s) => ({ ...s, guess: s.guess - 5 * Math.min(...open.map((c) => cheb(c, s.corner))) })).sort((a, b) => b.guess - a.guess), LOOKS.moves)
  }
  if (open.length) for (const y of area.site.buildings.filter((b) => b.kind === 'yard')) {
    const yard: InHand = { drawn: hand.drawn, part: { building: true }, ignore: y.id, kind: 'yard', ...(y.tunnel ? { way: 'tunnel' } : {}), act: (at, corner, turn) => ({ do: 'site', area: at, action: { type: 'move', id: y.id, corner, turn } }) }
    for (const s of yield* yardSpots(isle, yard)) yield* tried(yard.act(id, s.corner, s.turn), 'move', y.id, { corner: s.corner, side: BUILDING_SIDE })
  }
  if (!top || cheap(top) > 2) for (const m of movables(isle, area, hand)) {
    // Only what stands on ground the thing in hand would then have.
    const bare = without(isle, area, m.ignore), there = spots(isle, bare, hand)
    yield
    if (!there.length || (isPen && !there[0]!.near)) continue
    const then = there[0]!, held = new Set(squareCells(then.corner, side)!), room = spots(withArea(isle, bare), bare, { ...m, ignore: -1, drawn: hand.drawn })
    yield
    for (const s of spread(room.filter((x) => (!('pen' in m.part) || x.near) && x.corner !== m.corner && !squareCells(x.corner, m.side)!.some((c) => held.has(c))), 3)) yield* tried(m.act(id, s.corner, s.turn), 'move', m.ignore, { corner: s.corner, side: m.side })
    if (top && cheap(top) <= 2) break
  }
  if (open.length && !top) {
    const yard: InHand = { drawn: hand.drawn, part: { building: true }, ignore: -1, kind: 'yard', ...(hand.way ? { way: hand.way } : {}), act: (at, corner, turn) => ({ do: 'site', area: at, action: { type: 'building', kind: 'yard', corner, turn, ...(hand.way ? { way: hand.way } : {}) } }) }
    for (const s of yield* yardSpots(isle, yard)) yield* tried(yard.act(id, s.corner, s.turn), 'yard', -1, { corner: s.corner, side: BUILDING_SIDE })
  }
  return top
}
/** More or fewer who want to come; or, where that is the less, who stay: a hotel that is moved for it may have fewer rooms that anybody takes. */
const changes = (was: IsleReading, is: IsleReading): number => { const wants = is.wanted - was.wanted, stays = is.guests - was.guests; return stays <= -0.5 ? Math.min(wants, stays) : wants }
/** That click, with the place as the hand will look for it once it is done, and what both bring by that: of six places the best had cost seven guests, and of all there are four (2027-01-02). */
function* makesRoom(isle: Isle, id: HeartId, hand: InHand, leaves = false): Generator<void, Makes | null> {
  const makes = yield* oneClick(isle, id, hand, leaves), out = makes && areaAct(isle, makes.act)
  if (!makes || !out?.ok) return null
  const then = yield* bestOf(out.isle, id, hand.then?.(out.isle, out.priceM) ?? hand, hand.kind === 'station' ? LOOKS.station : LOOKS.best, null, true)
  return does(hand, then) ? { ...makes, then, brings: changes(readIsle(isle), then.way.tried.after) } : makes
}
const cheap = (m: Makes): number => m.priceM - Math.min(MOVE.priceM, MOVE_IN.crateM)

/** The best place in an area for what is in hand, and, where that is none or one no keeper reaches, what would make one. The money there is is not asked. */
export function* findPlace(poor: Isle, id: HeartId, hand: InHand): Generator<void, Found> {
  const isle: Isle = { ...poor, cashM: LENT_M }, area = areaOf(isle, id)
  if (!area) return { best: null, makes: null, elsewhere: null }
  // Where each animal of the zone would be found, one a step: the first of all is what a station's place is measured by.
  if (hand.kind === 'station') for (const pens = canLeave(area); worksOut(isle, id, pens); ) yield
  const own = hand.ignore < 0 ? null : area.site.pens.find((p) => p.id === hand.ignore) ?? area.site.buildings.find((b) => b.id === hand.ignore) ?? area.resorts.find((r) => r.id === hand.ignore) ?? null
  // Turned where it stands is another place for what somebody asks of it: that was enough for one, and a hotel was to be moved for it at the cost of nine guests (2027-01-02).
  const best = yield* bestOf(isle, id, hand, hand.kind === 'station' ? LOOKS.station : LOOKS.best, hand.asks ? own : own?.corner ?? null, true)
  if (best && 'nursery' in hand.part && !breeds(best, id)) return { best: null, idle: true, makes: null, elsewhere: null }
  if (does(hand, best)) return { best, makes: null, elsewhere: null }
  let makes = yield* makesRoom(isle, id, hand)
  if (hand.asks) {
    makes ??= yield* makesRoom(isle, id, hand, true)
    if (makes || !hand.both) return { best, makes, elsewhere: null }
    const { asks: _asks, both, ...plain } = hand
    // Where it stands first and the other then: the area in view before the rest.
    for (const other of [id, ...inOrder(isle).map((a) => a.id).filter((o) => o !== id)]) {
      const into = areaOf(isle, other)
      if (!into) continue
      const all = spots(isle, into, plain)
      yield
      for (const s of spread(all.filter((x) => x.near), LOOKS.then)) {
        const out = areaAct(isle, plain.act(other, s.corner, s.turn))
        yield
        if (out.ok && both(out.isle, areaOf(out.isle, other)!)) return { best, makes, elsewhere: null, both: other }
      }
    }
    return { best, makes, elsewhere: null }
  }
  // Nobody is packed away for the food of another: that one can move itself.
  if (hand.whom !== undefined) return { best, makes, elsewhere: null }
  // A yard, a station or a thing that is only moved is of this area; an animal or a resort may stand in another.
  if (makes || hand.kind || hand.ignore >= 0) return { best, makes: makes ?? (yield* makesRoom(isle, id, hand, true)), elsewhere: null }
  // A place of its own somewhere else comes before anybody's here (R397: "whose place?").
  for (const { id: other } of inOrder(isle)) {
    if (other === id) continue
    const place = yield* bestOf(isle, other, hand, LOOKS.then)
    if (does(hand, place)) return { best, makes: null, elsewhere: { area: other, ours: true, place } }
  }
  return { best, makes: yield* makesRoom(isle, id, hand, true), elsewhere: null }
}
/**
 * The nearest place to a square of an area at which what is in hand stands and would do: for somebody refused there again and again ("On the keepers' lane", twenty places with four words each,
 * a quarter of an hour: day-6, D350), who wants it here and not wherever it would bring most. Null where it has none in the area.
 */
export function* nearestPlace(poor: Isle, id: HeartId, hand: InHand, cell: number): Generator<void, Place | null> {
  const isle: Isle = { ...poor, cashM: LENT_M }, area = areaOf(isle, id), half = (partSide(hand.part) - 1) / 2
  if (!area) return null
  const off = (c: number): number => { const x = xOf(c) + half - xOf(cell), y = yOf(c) + half - yOf(cell); return x * x + y * y }, all = spots(isle, area, hand)
  yield
  // Where no lane that feeds it would come it need not be stood: the way of the first that does is looked at whole. Of those where one only might, so many and no more.
  let might = 0
  for (const s of (('pen' in hand.part) ? all.filter((x) => x.could) : all).sort((a, b) => off(a.corner) - off(b.corner) || b.guess - a.guess)) {
    if ('pen' in hand.part && !s.near && ++might > LOOKS.best) continue
    const p = wayAt(isle, id, hand, s)
    if (does(hand, p)) return p
    yield
  }
  return null
}
/** The same at once, for the tests. */
export function nearestPlaceTo(isle: Isle, id: HeartId, hand: InHand, cell: number): Place | null {
  const steps = nearestPlace(isle, id, hand, cell)
  for (;;) { const s = steps.next(); if (s.done) return s.value }
}
/** The same at once, for the scripted players and the tests. */
export function placeFor(isle: Isle, id: HeartId, hand: InHand): Found {
  const steps = findPlace(isle, id, hand)
  for (;;) { const s = steps.next(); if (s.done) return s.value }
}
