/**
 * What there is to meet in the day half of the game, zoo and island: for a game as it stands, whether the player has met each thing, and whether the rules would let it come in that state.
 *
 * `met` reads the state alone, never the events (a save drops them). Where the trace is gone when the thing is over, the entry says `trace: 'now'`: whoever looks once a month has to keep what
 * he has seen. `trace: false`: the state never says it, and `met` is always false.
 *
 * `could` is ONE STEP from this state, with $1000M in hand: what a single click (or the clock by itself, things standing as they do) would bring. So a zone has to be his before its net, its
 * range or its loop can come, and an animal has to stand before it can be painted. Ground and unlocking count. Of a thing he has met it may be false later (the zoo is left, the letter is past): ask `met` first.
 * Once the zoo is left nothing of the `zoo` half can come; an island says of the zoo what came along with it and nothing else.
 */
import type { SpeciesId } from '../../../src/contract/park.ts'
import { areaAct, loanMostM } from '../../../src/core/areas/acts.ts'
import { breedToName, generationOf, kinOf as kinBy, ownedOf } from '../../../src/core/areas/bred.ts'
import { carersHere } from '../../../src/core/areas/carers.ts'
import { crossingsOn } from '../../../src/core/areas/crossings.ts'
import { fitCorners, type Part } from '../../../src/core/areas/fits.ts'
import { folkOnIsle } from '../../../src/core/areas/folk.ts'
import { isFriend } from '../../../src/core/areas/given.ts'
import { hasLab, mayNudge } from '../../../src/core/areas/laboratory.ts'
import { isGrown, mayPair, yardFull } from '../../../src/core/areas/hatchery.ts'
import { hostMayAsk } from '../../../src/core/areas/host.ts'
import { lacksOn, landIs, moreFor } from '../../../src/core/areas/landActs.ts'
import { squareSets } from '../../../src/core/areas/landPlayers.ts'
import { givenMasts, rocksInReach, roomOf } from '../../../src/core/areas/net.ts'
import { mayGo } from '../../../src/core/areas/orders.ts'
import { mayHaveDays, ownDayRefused } from '../../../src/core/areas/ownDay.ts'
import { nextWho, standing } from '../../../src/core/areas/parties.ts'
import { atJeepGate, jeepGateCells, rangeTakes } from '../../../src/core/areas/range.ts'
import { readIsle, type AreaReading } from '../../../src/core/areas/reading.ts'
import { RESORT_NAMES } from '../../../src/core/areas/resortNames.ts'
import { rideGates } from '../../../src/core/areas/ride.ts'
import type { IsleRun } from '../../../src/core/areas/run.ts'
import { rideToTell } from '../../../src/core/areas/seatTold.ts'
import { groundOf, lent } from '../../../src/core/areas/site.ts'
import { firstOf, type Area, type Isle } from '../../../src/core/areas/state.ts'
import { whereOf } from '../../../src/core/areas/where.ts'
import { orderOf, wishNow } from '../../../src/core/areas/wishes.ts'
import { AGAIN, BREED, HATCHERY, LETTER_ONCE, LETTERS, NET, PARTY, PLANES, RANGE, SETS, WISH, kindOf, type GreatKey, type Kind, type SeenHow, type WishId } from '../../../src/core/data/areas.ts'
import { BOARD } from '../../../src/core/data/breeding.ts'
import { WILD } from '../../../src/core/data/control.ts'
import { WALK_PIECES } from '../../../src/core/data/corners.ts'
import { FOLK_WANTS, isFolkThing } from '../../../src/core/data/folk.ts'
import { FB_BUILDING, FB_SPECIES, ICE_AGE, TUNNELS } from '../../../src/core/data/frontBack.ts'
import { CABIN_ROUND, LINE, type CabinKind } from '../../../src/core/data/gondola.ts'
import { PLATES, SCENERY, isPlay, type SceneryKind } from '../../../src/core/data/scenery.ts'
import { USE, USES, useOf, type Use } from '../../../src/core/data/squares.ts'
import { groundsOf } from '../../../src/core/squares/ground.ts'
import { act, type Action } from '../../../src/core/frontback/actions.ts'
import { stood } from '../../../src/core/frontback/coasterAct.ts'
import { readCoasters } from '../../../src/core/frontback/coasterRead.ts'
import { furnished } from '../../../src/core/frontback/furnish.ts'
import { reading } from '../../../src/core/frontback/hand.ts'
import { emptyPens, isDearToHim } from '../../../src/core/frontback/left.ts'
import { stationSpots } from '../../../src/core/frontback/lineAct.ts'
import { readLines } from '../../../src/core/frontback/line.ts'
import { kinOf } from '../../../src/core/frontback/looksOver.ts'
import { momentsOf, onTheSpot } from '../../../src/core/frontback/moments.ts'
import { mayLeave } from '../../../src/core/frontback/move.ts'
import { KIND, N, TURNS, W, cellOf, inParcel, isPath, openTo, plotOnOffer, sideOf, squareCells, xOf, yOf, type FbCoaster, type FbLine, type FbPark, type FbPen } from '../../../src/core/frontback/park.ts'
import { SH, SW, hasCome, refusedAt, spotAt, sxOf, syOf, cornerSpot } from '../../../src/core/frontback/pieces.ts'
import { fitsAnywhere } from '../../../src/core/frontback/players.ts'
import { hasKeepers, mindsWorks } from '../../../src/core/frontback/rules.ts'
import { tunnelsOf } from '../../../src/core/frontback/tunnel.ts'
import { createRng } from '../../../src/core/rng.ts'
import { eveningRefused, ridesOpen } from '../../../src/core/running/evening.ts'
import { folkHere } from '../../../src/core/running/folk.ts'
import { furtherFor } from '../../../src/core/running/further.ts'
import { lastDayRefused, type LastDayAsked } from '../../../src/core/running/lastDay.ts'
import { carelessLine } from '../../../src/core/running/lineBuilders.ts'
import { askOf } from '../../../src/core/running/rounds.ts'
import { sightsOf } from '../../../src/core/running/sights.ts'
import type { Offer, Run } from '../../../src/core/running/state.ts'
import { hasCurrent } from '../../../src/core/running/storm.ts'
import { stirsOf } from '../../../src/core/running/unrest.ts'
import type { CaseKind } from '../../../src/core/control/state.ts'

export type Group = 'animal' | 'pen' | 'garden' | 'ride' | 'land' | 'evening' | 'letter' | 'guards' | 'breeding' | 'zone' | 'hotel' | 'people' | 'free'
export interface Content {
  readonly id: string
  /** Plain words, as a player would say it. */
  readonly name: string
  readonly group: Group
  readonly half: 'zoo' | 'isle' | 'both'
  /** false: the state keeps no trace of it, and `met` is always false. 'now': it is seen only while it lasts. Absent: it stays. */
  readonly trace?: false | 'now'
  readonly met: (g: Game) => boolean
  readonly could: (g: Game) => boolean
}
export type Game = { readonly run: Run } | { readonly isle: IsleRun }

// ---------------------------------------------------------------- the game as it is asked

type Test = (g: Game) => boolean
const never: Test = () => false
const RICH = 1000
/** What a zoo and an island each answer; whichever has none says no. */
const on = (zoo: ((r: Run) => boolean) | null, isle: ((i: Isle, r: IsleRun) => boolean) | null): Test => (g) => ('run' in g ? zoo?.(g.run) ?? false : isle?.(g.isle.isle, g.isle) ?? false)
const inZoo = (f: (r: Run) => boolean): Test => on(f, null)
const onIsle = (f: (i: Isle, r: IsleRun) => boolean): Test => on(null, f)
const any = <T>(all: readonly T[] | undefined, f: (x: T) => boolean): boolean => all?.some(f) ?? false

/** Parks and islands are values, so what was worked out of one holds for it: the park (or the list of zones, with the month) is the key. */
const kept = new WeakMap<object, Map<string, unknown>>()
function once<T>(of: object, key: string, f: () => T): T {
  let m = kept.get(of)
  if (!m) kept.set(of, (m = new Map()))
  if (!m.has(key)) m.set(key, f())
  return m.get(key) as T
}
/** The ground of the zoo, or of each of his zones as the zoo's rules are lent it, with the money to hand. */
const sites = (g: Game): readonly FbPark[] =>
  'run' in g ? [once(g.run.park, 'rich', () => ({ ...g.run.park, cashM: RICH }))] : once(g.isle.isle.areas, `sites${g.isle.isle.day}`, () => g.isle.isle.areas.map((a) => lent(a, g.isle.isle.day)))
const site = (f: (p: FbPark) => boolean): Test => (g) => sites(g).some(f)
const richIsle = (i: Isle): Isle => once(i, 'rich', () => ({ ...i, cashM: RICH }))

const pens = (p: FbPark): readonly FbPen[] => [...p.pens, ...emptyPens(p).map((e) => e.empty.pen)]
/** One of his in any pen, one that has left its place as it was among them. */
const pen = (f: (p: FbPen) => boolean): Test => site((s) => pens(s).some(f))
const stands = site((p) => p.pens.length > 0)
const line = (f: (l: FbLine) => boolean): Test => (g) => sites(g).some((p) => any(p.lines, f)) || ('isle' in g && any(g.isle.isle.far, (l) => f(l as unknown as FbLine)))
const coaster = (f: (c: FbCoaster) => boolean): Test => site((p) => any(p.coasters, f))
const or = (...all: readonly Test[]): Test => (g) => all.some((f) => f(g))
const and = (...all: readonly Test[]): Test => (g) => all.every((f) => f(g))
const ok = (p: FbPark, a: Action): boolean => act(p, a).ok

// ---------------------------------------------------------------- ground

/** Whether a pen of a kind finds ground: the zoo's own search; on the island the corners the hand lights, a dozen of them tried whole. */
const fitsKind = (g: Game, s: SpeciesId): boolean => {
  if ('run' in g) return once(g.run.park, `fits${sideOf(s)}`, () => fitsAnywhere(sites(g)[0]!, s, false))
  const i = richIsle(g.isle.isle)
  return once(g.isle.isle.areas, `fits${sideOf(s)}`, () => i.areas.some((a) => tried(a, { pen: s }, (corner, turn) => areaAct(i, { do: 'site', area: a.id, action: { type: 'pen', species: s, corner, turn, fence: 'wire', way: 'tunnel' } }).ok)))
}
type Turn = (typeof TURNS)[number]
function tried(a: Area, part: Part, can: (corner: number, turn: Turn) => boolean, most = 3): boolean {
  for (const turn of TURNS) {
    const at = fitCorners(a, part, turn)
    for (let k = 0; k < Math.min(most, at.length); k++) if (can(at[Math.floor(((k + 0.5) * at.length) / most)] ?? at[0]!, turn)) return true
  }
  return false
}
/** A keeper yard or a guard station on the first of a hundred free corners the rules take. */
function houseFits(p: FbPark, kind: 'yard' | 'station'): boolean {
  return once(p, `house:${kind}`, () => {
    let left = 100
    for (let c = 0; c < N; c++) {
      const cells = squareCells(c, 2)
      if (!cells?.every((x) => p.kind[x] === KIND.free && p.terrain[x] === 'open' && inParcel(p, x))) continue
      for (const turn of TURNS) { if (left-- <= 0) return false; if (ok(p, { type: 'building', kind, corner: c, turn, way: 'tunnel' })) return true }
    }
    return false
  })
}
/** Whether a piece of the garden finds a place: every other spot, turned both ways, until one takes it. Inside a pen for what stands there. */
function pieceFits(p: FbPark, kind: SceneryKind): boolean {
  const { place, spots } = SCENERY[kind]
  return once(p, `spot:${place}:${spots.join()}`, () => {
    const takes = (spot: number): boolean => (['south', 'east'] as const).some((turn) => refusedAt(p, { kind, spot, turn }) === null)
    if (place === 'pen') return p.pens.some((x) => { const at = cornerSpot(x.corner), n = sideOf(x) * 4; for (let a = 1; a < n; a += 2) for (let b = 1; b < n; b += 2) if (takes(spotAt(sxOf(at) + a, syOf(at) + b))) return true; return false })
    for (let y = 0; y < SH; y++) for (let x = y % 2; x < SW; x += 2) if (takes(spotAt(x, y))) return true
    return false
  })
}
/** A gondola: two stations joined by the first towers that will do, twenty pairs tried at the most (the careless scripted player's own search). A crowded ground on which they all fail may yet take one. */
const lineFits = (p: FbPark): boolean => once(p, 'line', () => { const a = openTo(p) >= LINE.round ? carelessLine(p, createRng(1), RICH) : null; return a !== null && ok(p, a) })
/** A coaster: ground for its station beside a walk. The track goes over nearly everything and a whole one takes seconds to look for, so it is NOT looked for: on a very full ground this says yes too soon. */
const coasterFits = (p: FbPark): boolean => once(p, 'coaster', () => openTo(p) >= 1 && stationSpots(p).filter((s) => s.wayM <= 0.4).slice(0, 12).some(({ post }) => !('code' in stood(p, { corner: post.corner, turn: post.turn, door: post.door, flip: false }))))
const mayLine: Test = (g) => sites(g).some(lineFits)
/** In the zoo the coaster comes on a day of its own (`Run.coaster`); the rules alone would take one from the second letter on, but no tile offers it. */
const mayCoaster: Test = (g) => (!('run' in g) || g.run.coaster !== undefined) && sites(g).some(coasterFits)
/** Glass through somebody's home: a pen with a free square before its fence and another straight across behind it. The ride to it is not looked for (that takes a second or two). */
const glassFits = (p: FbPark): boolean => once(p, 'glass', () => p.pens.some((x) => {
  const n = sideOf(x), x0 = xOf(x.corner), y0 = yOf(x.corner), free = (c: number): boolean => c >= 0 && p.kind[c] === KIND.free && p.terrain[c] !== 'ridge' && p.terrain[c] !== 'water' && inParcel(p, c)
  return Array.from({ length: n }, (_, i) => i).some((i) => (free(cellOf(x0 + i, y0 - 1)) && free(cellOf(x0 + i, y0 + n))) || (free(cellOf(x0 - 1, y0 + i)) && free(cellOf(x0 + n, y0 + i))))
}))
const beside = (c: number): readonly number[] => [cellOf(xOf(c) - 1, yOf(c)), cellOf(xOf(c) + 1, yOf(c)), cellOf(xOf(c), yOf(c) - 1), cellOf(xOf(c), yOf(c) + 1)]
const walkOne = (p: FbPark): boolean => once(p, 'walk', () => { for (let c = 0; c < N; c++) if (p.kind[c] === KIND.free && beside(c).some((n) => n >= 0 && isPath(p.kind[n]!)) && ok(p, { type: 'walk', put: [c], take: [] })) return true; return false })
const digOne = (p: FbPark): boolean => once(p, 'dig', () => { if (!hasKeepers(p)) return false; for (let c = 0; c < N; c++) if ((p.below ? beside(c).some((n) => n >= 0 && p.below![n]! > -2) : false) || p.buildings.some((b) => (b.kind === 'lab' || b.kind === 'yard') && Math.abs(xOf(b.corner) - xOf(c)) < 4 && Math.abs(yOf(b.corner) - yOf(c)) < 4)) if (ok(p, { type: 'dig', put: [c], take: [] })) return true; return false })
const towers = (p: FbPark): readonly (FbPark | null)[] => once(p, 'towers', () => p.pens.map((x) => { if (x.tower === 5) return null; const out = act(p, { type: 'tower', id: x.id }); return out.ok ? out.park : null }))

// ---------------------------------------------------------------- the zoo's year, and the island's wishes

const closing = (r: Run): boolean => r.stage === 'closing' && r.move !== null
const leased = (r: Run): boolean => r.move?.said.includes('lease') === true
/** The months without a letter after the last goal: nobody asks for anything, and the keepers and the paper come. */
const quiet = (r: Run): boolean => r.stage === 'rounds' && r.endsAt !== null && r.letterAt !== null && r.park.record.length >= r.endsAt
const decided = (r: Run, round: number): boolean => r.park.record.some((x) => x.round === round)
/** A letter of the zoo's: it has been opened; it comes once the one before it is decided. Nobody lands on the island but through all of them. */
const asked = (round: number): Test => on((r) => r.park.round > round || r.stage !== 'rounds' || (r.park.round === round && (round > 0 || r.letterAt === null || r.park.record.length > 0)), () => true)
const asks = (round: number): Test => inZoo((r) => r.park.round >= round || decided(r, round - 1))

/** What an offer of the closing year can be about (running/offers.ts `about`, which is not exported). */
function offerAbout(r: Run, kind: Offer['kind']): boolean {
  const { park } = r
  switch (kind) {
    case 'buyer': case 'company': return park.pens.length > 1
    case 'film': case 'class': return sightsOf(park).filter((s) => !s.line && !r.shut.has(s.pen)).length > 1
    case 'sign': return park.pens.some((p) => (p.look?.sign ?? 0) > 0)
    case 'museum': return any(park.decor, (d) => d.kind === 'statue' && park.pens.some((p) => p.id === d.of?.pen))
    case 'camp': return park.pens.some((p) => FB_SPECIES[p.species].tags.includes('hunter'))
  }
}
/** Whether he could name such a last day now, or for one of the three months to come, the money aside. */
const lastDay = (more: (r: Run) => Partial<LastDayAsked> | null): Test => inZoo((r) => {
  const first = r.park.pens[0], with_ = more(r)
  return first !== undefined && with_ !== null && [0, 1, 2, 3].some((ahead) => { const no = lastDayRefused(r, { walk: [{ pen: first.id, float: false }], sky: [], ride: null, face: null, ...with_, ahead }); return no === null || no === 'cash' })
})
const ownDay = (i: Isle, more: (a: Area) => { readonly sky?: readonly number[]; readonly water?: readonly number[]; readonly ride?: number } | null, tick: number): boolean => i.areas.some((a) => {
  const p = a.site.pens[0], with_ = p && more(a)
  if (!p || !with_) return false
  const at = { area: a.id, pen: p.id }, no = ownDayRefused(i, tick, { name: 'A day', words: '', area: a.id, who: at, walk: [{ ...at, float: false }], past: [], sky: [], water: [], ride: null, ahead: 2, ...with_ })
  return no === null || no === 'cash'
})
const ownDays = (f: (d: NonNullable<Isle['ownDays']>[number]) => boolean): Test => onIsle((i) => any(i.ownDays, f))

/** Of each of his zones what reading.ts says; those of a kind. */
const read = (i: Isle): readonly AreaReading[] => readIsle(i).areas
const ofKind = (i: Isle, kind: Kind): readonly Area[] => i.areas.filter((a) => kindOf(a.id) === kind)
/** A wish of a heart's has been met: those before the open one, in the order that heart asks them. */
const wished = (i: Isle, kind: Kind, id: WishId): boolean => { const a = firstOf(i, kind); return a !== undefined && orderOf(i, a.id).slice(0, i.wishes[a.id] ?? 0).includes(id) }
/** A thing one of the hearts asks for: met where it was paid, or where it stands now in any of his zones. It could be where the heart is his and the rules know a place for it (where.ts, which asks no more than that of most). */
const wish = (group: Group, kind: Kind, id: WishId, name: string, now: (a: AreaReading) => boolean, needs: (i: Isle) => boolean = () => true): Content => ({
  id: `wish:${id}`, name, group, half: 'isle',
  met: onIsle((i) => wished(i, kind, id) || read(i).some(now)),
  could: onIsle((i) => { const a = firstOf(i, kind); return a !== undefined && needs(i) && whereOf(i, a.id, id) !== null }),
})
const sight = (...of: readonly string[]) => (a: AreaReading): boolean => any(a.ride?.sights, (s) => of.includes(s.sight))
const hisHouses = (i: Isle) => i.areas.flatMap((a) => a.resorts.filter((r) => !r.given))
const hisRooms = (a: AreaReading) => a.resorts.filter((r) => !r.resort.given && r.joined)
const houseFitsIsle = (i: Isle, part: 'resort' | 'nursery'): boolean => once(i.areas, `house:${part}`, () => {
  const rich = richIsle(i)
  return rich.areas.some((a) => (part === 'resort' || !a.brood) && tried(a, part === 'resort' ? { resort: true } : { nursery: true }, (corner, turn) => areaAct(rich, { do: part, area: a.id, corner, turn }).ok))
})
/** Land for a zone of a kind: the first set of as many squares as it takes that are for sale, lie together and have what it wants. Whether its house finds a place on them is not tried. */
const landFits = (i: Isle, use: Use): boolean => once(i.areas, `land:${use}`, () => {
  for (const set of squareSets(i, USE[use].least)) { const { no } = landIs(i, set); if (no === null && lacksOn(i, use, set, groundsOf(i.seed, set), no) === null) return true }
  return false
})
/** A field of the least size, three by four squares, somewhere free. */
const rangeFits = (a: Area, where: (cells: readonly number[]) => boolean = () => true): boolean => {
  if (a.ranges.length >= RANGE.most) return false
  const takes = rangeTakes(a)
  for (let y = 0; y + 3 <= N / W; y++) for (let x = 0; x + 4 <= W; x++) { const cells = Array.from({ length: 12 }, (_, k) => cellOf(x + (k % 4), y + Math.floor(k / 4))); if (cells.every(takes) && where(cells)) return true }
  return false
}
const ranges = (f: (r: Area['ranges'][number], a: Area) => boolean): Test => onIsle((i) => i.areas.some((a) => a.ranges.some((r) => f(r, a))))
const broods = (f: (b: NonNullable<Area['brood']>, a: Area) => boolean): Test => onIsle((i) => i.areas.some((a) => a.brood !== undefined && f(a.brood, a)))
const broodRead = (i: Isle) => read(i).flatMap((a) => (a.brood ? [a.brood] : []))
const layingNow = (i: Isle): boolean => broodRead(i).some((b) => b.pairs.some((p) => p.lays))
const pairable = (i: Isle): boolean => i.areas.some((a) => a.brood && a.site.pens.some((p, k) => a.site.pens.slice(k + 1).some((q) => q.species === p.species && mayPair(a, p, q))))
const said = (f: (s: string) => boolean): Test => onIsle((i) => any(i.parties, (p) => p.said !== undefined && f(p.said)) || (i.party?.said !== undefined && f(i.party.said)))
/** Somebody writes who wants two of his seen so: met when such a letter has come, whatever became of it. */
const sees = (how: SeenHow, name: string, needs: (i: Isle) => boolean): Content => ({
  id: `party:${how}`, name, group: 'letter', half: 'isle',
  met: onIsle((i) => i.party?.how === how || any(i.parties, (p) => p.said?.startsWith(`${how}:`) === true)),
  // Whether there is a click that would do it is what the letter itself looks for, trying places whole; here only that somebody is left to write and has something to ask it about.
  could: onIsle((i) => writes(i) && nextWho(i, how) !== null && needs(i)),
})
const writes = (i: Isle): boolean => i.day >= PARTY.first && i.areas.reduce((n, a) => n + a.site.pens.length, 0) >= PARTY.animals
const isLate = (i: Isle): boolean => i.day + 1 >= LETTER_ONCE.from
const great = (key: GreatKey, name: string, needs: (i: Isle) => boolean = () => true): Content => ({ id: `party:${key}`, name, group: 'letter', half: 'isle', met: said((s) => s === `great:${key}`), could: onIsle((i) => writes(i) && isLate(i) && needs(i)) })
const ownRide = (i: Isle): boolean => i.areas.some((a) => a.site.pens.length > 0 && ridesOpen(a.site).length > 0)

// ---------------------------------------------------------------- escapes

/** Those that can get out as they are kept now, by their nature, once any may: in the zoo not before the month the first is due. A storm lets out whoever stands behind a strong fence too. */
const restless = (g: Game): readonly string[] => {
  if ('run' in g && (g.run.stage === 'moved' || g.run.park.round < 1 || (g.run.firstEscapeOn !== null && g.run.park.day + 1 < g.run.firstEscapeOn))) return []
  return sites(g).flatMap((p) => stirsOf(p).filter((s) => s.rise > 0 || s.top > 1).map((s) => WILD[p.pens.find((x) => x.id === s.pen)!.species].nature))
}
const metCase = (...of: readonly CaseKind[]): Test => (g) => ('run' in g ? g.run.met : g.isle.isle.met).some((k) => of.includes(k))
const hadOne = (g: Game): boolean => ('run' in g ? g.run.met : g.isle.isle.met).length > 0
const outNow = (g: Game) => ('run' in g ? g.run.escape : g.isle.escape)
const ended = (g: Game) => ('run' in g ? g.run.ended : g.isle.isle.ended)?.result
/** What came of each escape stands on the animal it was, as long as it is his (since 2026-12-31). */
const outs: (f: (h: NonNullable<NonNullable<FbPen['had']>[number]['came']>) => boolean) => Test = (f) => pen((p) => any(p.had, (h) => h.came !== undefined && f(h.came)))
const storms = (g: Game) => ('run' in g ? g.run.storms : g.isle.isle.storms)

// ---------------------------------------------------------------- the list

const KINDS: readonly (readonly [SpeciesId, string])[] = [
  ['gallimimus', 'A gallimimus'], ['stegosaurus', 'A stegosaurus'], ['triceratops', 'A triceratops'], ['diplodocus', 'A diplodocus'], ['dilophosaurus', 'A dilophosaurus'], ['velociraptor', 'A velociraptor'], ['tyrannosaurus', 'A tyrannosaur'],
]
/** Of one sold or dead with no name of his own on it the zoo keeps nothing but its name, not its kind; the island keeps everybody among the kin. */
const animals: readonly Content[] = KINDS.map(([s, name]) => ({
  id: `animal:${s}`, name, group: 'animal', half: 'both',
  met: on(
    (r) => pens(r.park).some((p) => p.species === s) || any(r.park.ahead, (a) => a.species === s) || any(r.gone, (x) => x.species === s) || any(r.evenings, (e) => e.species === s) || r.offered.some((o) => o.species === s),
    (i) => i.bred.kin.some((k) => k.species === s) || i.areas.some((a) => pens(a.site).some((p) => p.species === s) || a.ranges.some((r) => r.prey?.kind === s || r.pack?.kind === s)) || any(i.given, (x) => x.species === s),
  ),
  could: (g) => (!('run' in g) || FB_SPECIES[s].round <= openTo(g.run.park)) && fitsKind(g, s),
}))

const GARDEN: readonly (readonly [Exclude<SceneryKind, 'stone'>, string])[] = [
  ['flowers', 'Flower beds'], ['hedge', 'A hedge'], ['trees', 'Trees of his own'], ['bench', 'A bench'], ['lamp', 'A lamp'], ['swing', 'A swing'], ['seesaw', 'A seesaw'], ['sandpit', 'A sandpit'], ['wall', 'A wall'], ['stall', 'A stall'],
  ['fountain', 'A fountain'], ['arch', 'An arch over the walk'], ['topiary', 'A clipped bush'], ['statue', 'A statue of one of his animals'], ['roof', 'A roof over the staff paths'],
  ['rack', 'A feeding rack in a pen'], ['pool', 'A pool in a pen'], ['shade', 'A shade tree in a pen'], ['post', 'A scratching post in a pen'],
  ['easel', 'An easel for the painter'], ['telescope', 'A telescope for the star-gazer'], ['bandstand', 'A bandstand for the bandmaster'], ['kites', 'A meadow for the boy with the kite'], ['phone', 'A telephone for the reporter'],
  ['tap', 'A tap for the gardener'], ['shelter', 'A shelter for the walker'], ['cycles', 'A bicycle rack for the postman'], ['fireplace', 'A stove for the camper'],
]
/** Of a piece taken up again nothing is left, but for the ten people's things (`asked`). */
const garden: readonly Content[] = GARDEN.map(([kind, name]) => ({
  id: `garden:${kind}`, name, group: isFolkThing(kind) ? 'people' : 'garden', half: 'both',
  met: on((r) => any(r.park.decor, (d) => d.kind === kind) || any(r.park.crated, (d) => d.kind === kind) || any(r.park.asked, (k) => k === kind),
    (i) => i.areas.some((a) => any(a.site.decor, (d) => d.kind === kind) || any(a.site.crated, (d) => d.kind === kind) || any(a.site.asked, (k) => k === kind)) || any(i.brought, (b) => b.kind === kind) || any(i.asked, (k) => k === kind)),
  // The roof has no tile while tunnels are to be had, though the rules take one. A thing for one of the ten wants him about (or one built before): the rules would take it at any time, but the page has it from him.
  could: (g) => {
    if (kind === 'roof' && TUNNELS.offered) return false
    if (!('run' in g) || g.run.park.pens.length > 0) {
      if (isFolkThing(kind)) { const about = 'run' in g ? folkHere(g.run) : folkOnIsle(g.isle.isle); if (!about.some((f) => FOLK_WANTS[f.who] === kind) && !sites(g).some((p) => hasCome(p, kind))) return false }
      return sites(g).some((p) => (isFolkThing(kind) || hasCome(p, kind)) && (kind !== 'statue' || p.pens.length > 0) && pieceFits(p, kind))
    }
    return false
  },
}))

const OFFERS: readonly (readonly [Offer['kind'], string])[] = [
  ['buyer', 'The rancher who would buy one of his animals'], ['company', 'A small zoo that wants company for its own'], ['sign', 'Two who would like an animal\'s sign'], ['film', 'A film crew that wants a rail for a month'],
  ['class', 'A school class that wants a rail for a month'], ['museum', 'A museum that wants one of his statues'], ['camp', 'People who would camp by a hunter\'s fence'],
]
const offers: readonly Content[] = OFFERS.map(([kind, name]) => ({
  id: `offer:${kind}`, name, group: 'letter', half: 'zoo',
  // The island remembers only those he said yes to.
  met: on((r) => r.offered.some((o) => o.kind === kind), (i) => any(i.given, (x) => x.kind === kind)),
  could: inZoo((r) => closing(r) && r.move!.month >= 1 && offerAbout(r, kind)),
}))

const CABINS: readonly (readonly [CabinKind, string])[] = [['chair', 'Open chairs on a gondola'], ['glass', 'Cabins with a glass floor']]
const ZONES: readonly (readonly [Use, string])[] = [['zoo', 'A second zoo zone'], ['stables', 'The stables'], ['safari', 'The safari'], ['aviary', 'The cliffs with the great net'], ['hatchery', 'The breeding zone'], ['resort', 'A zone for hotels alone']]
const HEARTS: readonly (readonly [Kind, string])[] = [['landing', 'The hotel manager thanks him for a wish met'], ['stables', 'The head groom thanks him for a wish met'], ['safari', 'The ranger thanks him for a wish met'], ['aviary', 'The falconer thanks him for a wish met'], ['hatchery', 'The head nurse thanks him for a wish met']]

const ALL: readonly Content[] = [
  // ------------------------------ animals
  ...animals,
  { id: 'animal:pteranodon', name: 'Pteranodons', group: 'animal', half: 'isle', met: onIsle((i) => i.areas.some((a) => (a.sky?.flyers.length ?? 0) > 0)), could: onIsle((i) => i.areas.some((a) => a.sky !== null && roomOf(a.sky.masts) > 0)) },
  // The Ice Age opens in the sixth round; a zoo that closes after the third (every game the page begins) never sees it.
  { id: 'animal:mammoths', name: 'The Ice Age, and mammoths', group: 'animal', half: 'zoo', met: inZoo((r) => r.park.project || r.park.herd !== null), could: inZoo((r) => r.park.project || (openTo(r.park) >= ICE_AGE.round && r.park.pens.length >= ICE_AGE.pens)) },
  { id: 'animal:kin', name: 'Two of a kind that see each other', group: 'animal', half: 'both', met: site((p) => kinOf(p).size > 0), could: (g) => [...new Set(sites(g).flatMap((p) => p.pens.map((x) => x.species)))].some((s) => fitsKind(g, s)) },
  { id: 'animal:moved', name: 'An animal moved to another place', group: 'animal', half: 'both', met: site((p) => Object.values(p.attention).some((a) => a.moved > 0)), could: (g) => sites(g).some((p) => p.pens.some((x) => fitsKind(g, x.species))) },
  // Of one sold with no name of his own on it nothing says how it went (`FbPark.gone` has the dead as well).
  { id: 'animal:gone', name: 'One he was fond of, sold or given away', group: 'animal', half: 'both', met: on((r) => any(r.gone, () => true) || any(r.park.grounds, (x) => x.empty?.to !== undefined), (i) => any(i.given, (x) => !isFriend(x)) || i.areas.some((a) => any(a.site.grounds, (x) => x.empty?.to !== undefined))), could: site((p) => p.pens.some((x) => isDearToHim(p, x))) },
  { id: 'animal:word', name: 'Word of how one lives that went away', group: 'people', half: 'both', met: on((r) => any(r.gone, (x) => x.told === true), (i) => any(i.given, (x) => !isFriend(x) && x.came === true)), could: on((r) => any(r.gone, () => true), (i) => any(i.given, (x) => !isFriend(x))) },
  { id: 'animal:sale', name: 'DinoTopia\'s animals at half their price', group: 'animal', half: 'zoo', met: inZoo((r) => r.sales.length > 0), could: inZoo((r) => closing(r) && r.move!.month >= 1) },
  { id: 'animal:ahead', name: 'An animal bought straight into a crate for the island', group: 'animal', half: 'zoo', met: inZoo((r) => any(r.park.ahead, () => true)), could: inZoo((r) => closing(r) && r.park.sale !== undefined) },

  // ------------------------------ free things
  { id: 'free:name', name: 'An animal named by him', group: 'free', half: 'both', met: or(pen((p) => p.named === true), site((p) => Object.values(p.attention).some((a) => a.named > 0)), onIsle((i) => i.crates.some((c) => (c.care?.named ?? 0) > 0))), could: stands },
  { id: 'free:paint', name: 'An animal painted', group: 'free', half: 'both', met: or(site((p) => Object.values(p.attention).some((a) => a.painted > 0)), onIsle((i) => i.crates.some((c) => (c.care?.painted ?? 0) > 0))), could: stands },
  { id: 'free:card', name: 'An animal\'s card opened', group: 'free', half: 'both', met: or(site((p) => Object.values(p.attention).some((a) => a.looked > 0)), onIsle((i) => i.crates.some((c) => (c.care?.looked ?? 0) > 0))), could: stands },
  { id: 'free:plate', name: 'His own words on a plate', group: 'free', half: 'both', met: site((p) => any(p.decor, (d) => d.plate !== undefined) || any(p.crated, (d) => d.plate !== undefined)), could: site((p) => any(p.decor, (d) => PLATES.has(d.kind))) },
  { id: 'free:ride', name: 'A ride with a name of his own', group: 'free', half: 'both', met: or(line((l) => l.named === true), coaster((c) => c.named === true)), could: or(line(() => true), coaster(() => true)) },
  { id: 'free:colours', name: 'A ride in his own colours, or with another tune', group: 'free', half: 'both', met: or(line((l) => l.tune !== 'waltz' || l.ink.cabins !== 'red' || l.ink.towers !== 'cream' || l.ink.lamps !== 'gold'), coaster((c) => c.look === 'steel')), could: or(line(() => true), coaster(() => true)) },
  { id: 'free:crate', name: 'The crate one of them travels in, painted', group: 'free', half: 'both', met: on((r) => r.park.pens.some((p) => (p.wood ?? 0) > 0) || any(r.park.ahead, (a) => (a.wood ?? 0) > 0), (i) => i.crates.some((c) => (c.wood ?? 0) > 0) || i.areas.some((a) => a.site.pens.some((p) => (p.wood ?? 0) > 0))), could: inZoo((r) => closing(r) && r.park.pens.length > 0) },
  // `sold` is of this month only.
  { id: 'free:unsell', name: 'Something sold by mistake had back', group: 'free', half: 'both', trace: false, met: never, could: (g) => sites(g).some((p) => any(p.sold, (s) => s.day === p.day)) },

  // ------------------------------ pens
  { id: 'pen:electric', name: 'An electric fence', group: 'guards', half: 'both', met: or(pen((p) => p.fence === 'electric'), onIsle((i) => i.crates.some((c) => c.fence === 'electric' || c.strong === true))), could: stands },
  { id: 'pen:moat', name: 'A moat', group: 'guards', half: 'both', met: or(pen((p) => p.fence === 'moat'), onIsle((i) => i.crates.some((c) => c.fence === 'moat'))), could: stands },
  // The third star wants a view with no staff area in it; whether ground for that is left is not looked for.
  { id: 'pen:stars', name: 'Three stars on a pen', group: 'pen', half: 'both', met: on((r) => [r.today, ...r.past].some((d) => [...d.pens.values()].some((p) => p.stars === 3)) || reading(r.park).pens.some((p) => p.stars === 3), (i) => read(i).some((a) => a.site.pens.some((p) => p.stars === 3))), could: site((p) => mindsWorks(p) && p.pens.length > 0) },
  { id: 'pen:tower', name: 'A viewing tower over three of a sort', group: 'pen', half: 'both', met: or(pen((p) => p.tower !== undefined), site((p) => Object.values(p.attention).some((a) => a.tower > 0))), could: site((p) => p.pens.some((x) => x.tower !== undefined) || towers(p).some((x) => x !== null)) },
  { id: 'pen:tower5', name: 'A high tower over five of a sort', group: 'pen', half: 'both', met: pen((p) => p.tower === 5), could: site((p) => p.pens.some((x, k) => { if (x.tower === 5) return true; const up = towers(p)[k]; return !!up && (x.tower === 3 || ok(up, { type: 'tower', id: x.id })) })) },
  { id: 'pen:tunnel', name: 'Keepers who come up from below', group: 'pen', half: 'both', met: pen((p) => p.tunnel === true), could: site((p) => hasKeepers(p) && (p.pens.some((x) => x.tunnel === true || ok(p, { type: 'tunnel', id: x.id })))) },
  { id: 'pen:round', name: 'A pen people walk all the way round', group: 'pen', half: 'both', met: on((r) => reading(r.park).pens.some((p) => p.allRound), (i) => read(i).some((a) => a.site.pens.some((p) => p.allRound))), could: site((p) => p.pens.some((x) => ok(p, { type: 'round', id: x.id }))) },
  { id: 'pen:look', name: 'A pen in a look of its own: fence, ground, plants, sign', group: 'pen', half: 'both', met: or(pen((p) => p.look !== undefined && p.look.fence + p.look.ground + p.look.plants + p.look.sign > 0), onIsle((i) => i.crates.some((c) => c.look !== undefined))), could: stands },
  { id: 'pen:walk', name: 'The walk to a pen in the pen\'s look', group: 'pen', half: 'both', met: pen((p) => p.look?.walk !== undefined), could: stands },
  { id: 'pen:walkPiece', name: 'A piece of that walk chosen by hand', group: 'pen', half: 'both', met: pen((p) => p.look?.walk !== undefined && WALK_PIECES.some((k) => p.look!.walk![k] !== undefined)), could: pen((p) => p.look?.walk !== undefined) },
  { id: 'pen:furnished', name: 'All four things of its own at an animal\'s rail', group: 'pen', half: 'both', met: site((p) => furnished(p) > 0), could: site((p) => p.pens.length > 0 && (['rack', 'pool', 'shade', 'post'] as const).every((k) => hasCome(p, k))) },
  { id: 'pen:empty', name: 'The empty place of one that is gone', group: 'pen', half: 'both', trace: 'now', met: site((p) => emptyPens(p).length > 0), could: site((p) => p.pens.some((x) => isDearToHim(p, x)) || stirsOf(p).length > 0) },
  { id: 'pen:sign', name: 'Its name hung over the empty gate again', group: 'pen', half: 'both', trace: 'now', met: site((p) => emptyPens(p).some((e) => e.empty.sign === true)), could: site((p) => emptyPens(p).some((e) => e.empty.to !== undefined)) },
  { id: 'pen:broken', name: 'A broken pen, and the men who mend it', group: 'pen', half: 'both', trace: 'now', met: site((p) => p.broken.length > 0), could: (g) => restless(g).length > 0 },
  { id: 'pen:mendNow', name: 'A broken pen mended at once for money', group: 'pen', half: 'both', trace: false, met: never, could: site((p) => p.broken.some((id) => ok(p, { type: 'mend', id }))) },
  { id: 'pen:yard', name: 'A keeper yard of his own', group: 'pen', half: 'both', met: site((p) => p.buildings.some((b) => b.kind === 'yard')), could: site((p) => (hasKeepers(p) || openTo(p) >= FB_BUILDING.yard.round) && houseFits(p, 'yard')) },
  { id: 'pen:carer', name: 'A keeper for each animal', group: 'people', half: 'both', met: or(pen((p) => p.carer !== undefined), onIsle((i) => i.crates.some((c) => c.carer !== undefined))), could: on((r) => r.carers !== undefined || closing(r) || (quiet(r) && r.park.pens.length >= 3), (i) => carersHere(i).length > 0 && i.areas.some((a) => a.site.pens.length > 0)) },

  // ------------------------------ land and ways
  { id: 'land:walk', name: 'A walk laid by hand, square by square', group: 'land', half: 'both', met: site((p) => (p.byHand?.walk.length ?? 0) > 0), could: site(walkOne) },
  { id: 'land:dig', name: 'A tunnel dug by hand', group: 'land', half: 'both', met: site((p) => (p.byHand?.tunnel.length ?? 0) > 0), could: site(digOne) },
  { id: 'land:plot1', name: 'The first strip of land beside the zoo', group: 'land', half: 'zoo', met: inZoo((r) => r.park.bought >= 1), could: inZoo((r) => r.park.bought === 0 && plotOnOffer(r.park) !== null) },
  { id: 'land:plot2', name: 'The second strip of land', group: 'land', half: 'zoo', met: inZoo((r) => r.park.bought >= 2), could: inZoo((r) => r.park.bought === 1 && plotOnOffer(r.park) !== null) },
  // Station, control room, shelter and armoury come with the licence, the round after the one the zoo closes in. The island's rules take them too, but no tile there offers any but the station (guards:station).
  { id: 'land:act', name: 'The houses of the Act: control room, shelter, armoury', group: 'land', half: 'zoo', met: inZoo((r) => r.park.buildings.some((b) => b.kind === 'control' || b.kind === 'shelter' || b.armoury)), could: inZoo((r) => openTo(r.park) >= FB_BUILDING.control.round) },

  // ------------------------------ garden
  ...garden,
  { id: 'garden:bed4', name: 'Beds enough to be a garden people sit in', group: 'garden', half: 'both', met: on((r) => reading(r.park).pens.some((p) => p.walk.worth.includes('garden')), (i) => read(i).some((a) => a.site.pens.some((p) => p.walk.worth.includes('garden')))), could: site((p) => hasCome(p, 'flowers') && p.pens.length > 0 && pieceFits(p, 'flowers')) },
  { id: 'garden:lit', name: 'A walk with lamps all along it', group: 'garden', half: 'both', met: on((r) => reading(r.park).pens.some((p) => p.walk.lit), (i) => read(i).some((a) => a.site.pens.some((p) => p.walk.lit))), could: site((p) => hasCome(p, 'lamp') && p.pens.length > 0 && pieceFits(p, 'lamp')) },
  { id: 'garden:moment', name: 'A statue of something that happened to an animal', group: 'garden', half: 'both', met: site((p) => any(p.decor, (d) => d.of?.moment !== undefined) || any(p.crated, (d) => d.of?.moment !== undefined)), could: site((p) => hasCome(p, 'statue') && p.pens.some((x) => momentsOf(p, x, '', String).length > 0) && pieceFits(p, 'statue')) },
  { id: 'garden:spot', name: 'That statue on the very spot', group: 'garden', half: 'both', met: site((p) => any(p.decor, onTheSpot)), could: site((p) => hasCome(p, 'statue') && p.pens.some((x) => momentsOf(p, x, '', String).some((h) => h.at !== undefined && h.at >= 0))) },
  { id: 'garden:play', name: 'Children on the swing, the seesaw, in the sand', group: 'people', half: 'both', trace: 'now', met: on((r) => r.parties.some((p) => p.play !== undefined || p.played === true), (_, r) => [...r.walks.values()].some((w) => w.run.parties.some((p) => p.play !== undefined || p.played === true))), could: site((p) => any(p.decor, (d) => isPlay(d.kind))) },
  { id: 'garden:brought', name: 'The zoo\'s garden set out again on the island', group: 'garden', half: 'isle', met: onIsle((i) => i.areas.some((a) => any(a.site.decor, (d) => d.from !== undefined || d.came === true))), could: onIsle((i) => any(i.brought, (b) => b.n > 0) || i.areas.some((a) => any(a.site.crated, () => true) || a.site.pens.some((p) => (p.casts?.length ?? 0) > 0))) },
  { id: 'garden:replant', name: 'A piece of the garden taken from one zone to another', group: 'garden', half: 'isle', trace: false, met: never, could: onIsle((i) => i.areas.length > 1 && i.areas.some((a) => any(a.site.decor, () => true))) },
  { id: 'garden:stone', name: 'The stone with the names of the men', group: 'garden', half: 'isle', met: onIsle((i) => i.stone?.yes === true || i.areas.some((a) => any(a.site.decor, (d) => d.kind === 'stone') || any(a.site.crated, (d) => d.kind === 'stone'))), could: onIsle((i) => i.stone !== undefined) },

  // ------------------------------ rides
  { id: 'ride:line', name: 'A gondola', group: 'ride', half: 'both', met: or(line(() => true), onIsle((i) => i.gondola !== undefined)), could: mayLine },
  // A line that comes round wants two towers more than one there and back: no ground is looked for besides that of a line.
  { id: 'ride:ring', name: 'A gondola that goes round in a ring', group: 'ride', half: 'both', met: line((l) => l.ring), could: mayLine },
  ...CABINS.map(([kind, name]): Content => ({ id: `ride:cabin:${kind}`, name, group: 'ride', half: 'both', met: or(line((l) => l.cabin === kind), onIsle((i) => i.gondola?.cabin === kind)), could: (g) => sites(g).some((p) => openTo(p) >= CABIN_ROUND[kind] && (any(p.lines, () => true) || lineFits(p))) })),
  { id: 'ride:fare', name: 'A fare of his own for a ride', group: 'ride', half: 'both', met: or(line((l) => l.fareM !== undefined), coaster((c) => c.fareM !== undefined)), could: or(line(() => true), coaster(() => true)) },
  { id: 'ride:theme', name: 'A gondola named for three of a sort under it', group: 'ride', half: 'both', met: line((l) => l.theme !== undefined), could: site((p) => any(p.lines, (l) => (readLines(p).get(l.id)?.themes.length ?? 0) > 0)) },
  { id: 'ride:coaster', name: 'A coaster', group: 'ride', half: 'both', met: or(coaster(() => true), on((r) => any(r.park.drawings, () => true), (i) => any(i.drawings, () => true))), could: mayCoaster },
  { id: 'ride:trains', name: 'A second train', group: 'ride', half: 'both', met: coaster((c) => c.trains > 1), could: coaster(() => true) },
  { id: 'ride:head', name: 'One of his animals on the front of the train', group: 'ride', half: 'both', met: coaster((c) => c.head !== undefined), could: and(coaster(() => true), stands) },
  { id: 'ride:camera', name: 'The place for the photograph chosen', group: 'ride', half: 'both', met: coaster((c) => c.camera !== undefined), could: coaster(() => true) },
  { id: 'ride:brake', name: 'A brake on the track', group: 'ride', half: 'both', met: coaster((c) => c.track.some((n) => n.brake === true)), could: coaster(() => true) },
  { id: 'ride:answers', name: 'An animal that runs beside the train, or roars at it', group: 'ride', half: 'both', met: site((p) => any(p.coasters, (c) => c.open !== undefined && (readCoasters(p).get(c.id)?.answers.length ?? 0) > 0)), could: and(or(coaster(() => true), mayCoaster), stands) },
  { id: 'ride:glass', name: 'A glass tunnel through somebody\'s home', group: 'ride', half: 'both', met: site((p) => tunnelsOf(p).length > 0), could: (g) => sites(g).some((p) => glassFits(p) && openTo(p) >= LINE.round && stationSpots(p).length > 0) },
  { id: 'ride:blinds', name: 'The blinds down, for an animal that has had enough', group: 'ride', half: 'both', met: or(line((l) => l.glass?.blinds !== undefined), coaster((c) => c.glass?.blinds !== undefined)), could: site((p) => tunnelsOf(p).length > 0) },
  { id: 'ride:drawing', name: 'A coaster kept on paper', group: 'ride', half: 'both', met: on((r) => any(r.park.drawings, () => true), (i) => any(i.drawings, () => true)), could: coaster(() => true) },
  { id: 'ride:ship', name: 'A coaster taken apart and sent to the island', group: 'ride', half: 'zoo', met: on((r) => any(r.park.drawings, (d) => d.shipped === true), (i) => any(i.drawings, (d) => d.shipped === true)), could: inZoo((r) => closing(r) && any(r.park.coasters, (c) => c.open !== undefined)) },
  { id: 'ride:fromZoo', name: 'A ride from the zoo that runs on the island', group: 'ride', half: 'isle', met: or(onIsle((i) => i.areas.some((a) => any(a.site.lines, (l) => l.zoo === true) || any(a.site.coasters, (c) => c.zoo === true)))), could: (g) => 'isle' in g && ((g.isle.isle.gondola !== undefined && mayLine(g)) || (any(g.isle.isle.drawings, (d) => d.zoo === true) && mayCoaster(g))) },
  // His first seat of his own is offered only after the night, though he sits there by day.
  { id: 'ride:seat', name: 'The front seat of his own ride', group: 'ride', half: 'isle', met: onIsle((i) => i.sat !== undefined), could: onIsle((i) => i.sat === undefined && i.big?.came != null && rideToTell(i) !== null) },
  // The cable from zone to zone is not looked for (one search is a second and more): two of his zones, and ground for a station in each.
  { id: 'ride:far', name: 'A gondola from zone to zone', group: 'ride', half: 'isle', met: onIsle((i) => any(i.far, () => true)), could: (g) => 'isle' in g && sites(g).filter((p) => once(p, 'station', () => stationSpots(p).length > 0)).length >= 2 },

  // ------------------------------ evenings
  // An evening put on in the zoo is not told of on the island, but as a moment of the animal's.
  { id: 'evening:lamplight', name: 'A night by lamplight', group: 'evening', half: 'zoo', met: on((r) => any(r.evenings, () => true), (i) => i.areas.some((a) => a.site.pens.some((p) => any(p.had, (h) => h.what === 'posters'))) || i.crates.some((c) => any(c.had, (h) => h.what === 'posters'))), could: inZoo((r) => { const p = r.park.pens[0]; return p !== undefined && [0, 1, 2].some((ahead) => [null, 'cash'].includes(eveningRefused(r, { pen: p.id, ride: null, ahead }))) }) },
  { id: 'evening:ride', name: 'A ride that runs late by lamplight', group: 'evening', half: 'zoo', met: inZoo((r) => any(r.evenings, (e) => e.ride !== null)), could: inZoo((r) => { const p = r.park.pens[0], q = ridesOpen(r.park)[0]; return p !== undefined && q !== undefined && [0, 1, 2].some((ahead) => [null, 'cash'].includes(eveningRefused(r, { pen: p.id, ride: q.id, ahead }))) }) },
  { id: 'evening:goodbye', name: 'The town told goodbye', group: 'evening', half: 'zoo', met: inZoo((r) => r.goodbye !== null), could: or(inZoo((r) => r.goodbye === null && closing(r) && leased(r)), lastDay(() => ({ walk: [] }))) },
  { id: 'evening:lastWalk', name: 'The town\'s last day, with his animals walking round', group: 'evening', half: 'zoo', met: inZoo((r) => (r.lastDay?.walk.length ?? 0) > 0), could: lastDay(() => ({})) },
  { id: 'evening:float', name: 'One of them on a float', group: 'evening', half: 'both', met: or(inZoo((r) => any(r.lastDay?.walk, (w) => w.float)), ownDays((d) => d.walk.some((w) => w.float))), could: or(lastDay((r) => ({ walk: [{ pen: r.park.pens[0]!.id, float: true }] })), onIsle((i, r) => ownDay(i, () => ({}), r.tick))) },
  { id: 'evening:rockets', name: 'Rockets over a pen or a ride', group: 'evening', half: 'both', met: or(inZoo((r) => (r.lastDay?.sky.length ?? 0) > 0), ownDays((d) => d.sky.length > 0)), could: or(lastDay((r) => ({ sky: [r.park.pens[0]!.id] })), onIsle((i, r) => ownDay(i, (a) => ({ sky: [a.site.pens[0]!.id] }), r.tick))) },
  { id: 'evening:lastRide', name: 'The ride that goes last', group: 'evening', half: 'both', met: or(inZoo((r) => r.lastDay != null && r.lastDay.ride !== null), ownDays((d) => d.ride !== null)), could: or(lastDay((r) => { const q = ridesOpen(r.park)[0]; return q ? { ride: q.id } : null }), onIsle((i, r) => ownDay(i, (a) => { const q = ridesOpen(a.site)[0]; return q ? { ride: q.id } : null }, r.tick))) },
  { id: 'evening:ownDay', name: 'A day of his own on the island', group: 'evening', half: 'isle', met: ownDays(() => true), could: onIsle((i, r) => mayHaveDays(i) && ownDay(i, () => ({}), r.tick)) },
  { id: 'evening:lanterns', name: 'Lanterns on the water', group: 'evening', half: 'isle', met: ownDays((d) => d.water.length > 0), could: onIsle((i, r) => ownDay(i, (a) => { const c = a.site.terrain.findIndex((t, k) => t === 'water' && a.site.kind[k] === KIND.free); return c < 0 ? null : { water: [c] } }, r.tick)) },

  // ------------------------------ letters of the zoo
  ...[['founders', 'The founders\' letter'], ['welfare', 'The Animal Welfare Board\'s letter'], ['investors', 'The investors\' letter']].map(([id, name], round): Content => ({ id: `letter:${id}`, name: name!, group: 'letter', half: 'zoo', met: asked(round), could: asks(round) })),
  { id: 'letter:closure', name: 'The Ministry\'s letter that closes the zoo', group: 'letter', half: 'zoo', met: on((r) => r.stage !== 'rounds', () => true), could: inZoo((r) => r.stage === 'closing' || (r.endsAt !== null && r.park.record.length >= r.endsAt)) },
  { id: 'letter:bridge', name: 'A goal missed, and money lent to go on', group: 'letter', half: 'zoo', met: inZoo((r) => r.park.bridged || r.park.late || r.park.record.some((x) => x.bridged || x.late || !x.met)), could: inZoo((r) => askOf(r) !== null && r.park.day + 1 >= r.park.deadline) },
  // It is gone from the state once it is paid.
  { id: 'letter:further', name: 'Those who wrote, asked to come and look', group: 'letter', half: 'zoo', trace: 'now', met: inZoo((r) => r.further?.goes === true), could: inZoo((r) => r.stage === 'rounds' && ((r.further !== undefined && !r.further.goes && r.letterAt !== null) || (askOf(r) !== null && furtherFor(r) !== null))) },
  { id: 'letter:paper', name: 'One of his on the first page of the town\'s paper', group: 'letter', half: 'zoo', met: inZoo((r) => r.page !== undefined), could: inZoo((r) => (r.page !== undefined && r.page.printed === undefined) || (r.page === undefined && quiet(r) && r.park.pens.length > 0)) },
  ...offers,
  { id: 'offer:yes', name: 'Yes said to one of those who asked in the last year', group: 'letter', half: 'zoo', met: on((r) => r.offered.some((o) => o.taken !== undefined), (i) => any(i.given, (x) => isFriend(x) || x.kind === 'buyer' || x.kind === 'company')), could: inZoo((r) => r.offer !== null || any(r.waiting, () => true)) },
  { id: 'letter:lobby', name: 'Lobbyists paid against the closing', group: 'letter', half: 'zoo', met: inZoo((r) => r.move?.paid != null), could: inZoo((r) => closing(r) && r.move!.paid === null && !leased(r)) },
  { id: 'letter:lease', name: 'The assistant finds the island', group: 'letter', half: 'zoo', met: on(leased, () => true), could: inZoo((r) => closing(r) && r.move!.month + 1 >= (r.move!.paid === null ? 7 : Math.max(4, r.move!.paid + 1))) },
  { id: 'letter:moved', name: 'The gate shut, and everything in crates to the island', group: 'letter', half: 'zoo', met: on((r) => r.stage === 'moved', () => true), could: inZoo((r) => closing(r) && mayLeave(r.move!)) },
  // ------------------------------ letters of the island
  { id: 'letter:council', name: 'The island council\'s letter', group: 'letter', half: 'isle', met: onIsle(() => true), could: onIsle(() => true) },
  { id: 'letter:guests', name: 'The next letters that count guests', group: 'letter', half: 'isle', met: onIsle((i) => i.letter.decided.some((d) => d.id !== 'council' && d.id !== 'record') || (i.letter.open > 0 && i.letter.open < LETTERS.length - 1 && i.letter.at === undefined)), could: onIsle((i) => i.letter.decided.length > 0 && i.letter.open < LETTERS.length - 1) },
  { id: 'letter:record', name: 'The Book of Records', group: 'letter', half: 'isle', met: onIsle((i) => i.letter.decided.some((d) => d.id === 'record') || (i.letter.open === LETTERS.length - 1 && !i.letter.waits && i.letter.at === undefined)), could: onIsle((i) => i.letter.open === LETTERS.length - 1 && i.guests >= LETTERS.at(-1)!.ask * LETTER_ONCE.share) },
  { id: 'letter:late', name: 'A letter of the island\'s missed, or met too late', group: 'letter', half: 'isle', met: onIsle((i) => i.letter.late || i.letter.decided.some((d) => d.how !== 'met')), could: onIsle((i) => i.letter.at === undefined && !i.letter.waits && i.letter.open < LETTERS.length && i.day + 1 >= i.letter.by) },
  sees('rail', 'Somebody who wants two of his seen from one rail', (i) => i.areas.some((a) => new Set(a.site.pens.map((p) => p.species)).size > 1)),
  sees('water', 'Somebody who wants an animal and water from one window', (i) => i.areas.some((a) => a.site.pens.length > 0 && a.site.terrain.some((t, c) => t === 'water' && a.site.owner[c] !== 9900))),
  sees('loop', 'Somebody who wants to ride past one of his', (i) => i.areas.some((a) => a.ride !== null)),
  sees('window', 'Somebody who wants two of his from one window', (i) => i.areas.some((a) => new Set(a.site.pens.map((p) => p.species)).size > 1)),
  { id: 'party:day', name: 'Somebody who wants a rail for himself for a month', group: 'letter', half: 'isle', met: onIsle((i) => i.party?.kind === 'rail' || any(i.parties, (p) => p.kind === 'rail')), could: onIsle((i) => writes(i) && nextWho(i, 'day') !== null && (i.letter.at !== undefined || isLate(i) || i.letter.by <= i.day + 1 + 4)) },
  { id: 'party:quiet', name: 'Somebody who wants a quiet island', group: 'letter', half: 'isle', met: onIsle((i) => i.party?.kind === 'quiet' || any(i.parties, (p) => p.kind === 'quiet')), could: onIsle((i) => writes(i) && nextWho(i, 'quiet') !== null && i.guests >= 40 && (isLate(i) || (i.letter.at === undefined && i.letter.by >= i.day + 1 + PARTY.quiet.days && i.letter.by <= i.day + 1 + 4))) },
  { id: 'party:again', name: 'One he did a favour writes a second time', group: 'letter', half: 'isle', met: said((s) => s.startsWith('again:')), could: onIsle((i) => writes(i) && isLate(i) && any(i.parties, (p) => p.how === 'met' && p.said !== undefined && p.said in AGAIN && i.day + 1 >= p.day + SETS.after)) },
  { id: 'party:friend', name: 'Somebody he met in the zoo comes to see the animal', group: 'people', half: 'isle', met: onIsle((i) => i.party?.friend !== undefined || any(i.parties, (p) => p.friend !== undefined)), could: onIsle((i) => writes(i) && any(i.given, (x) => isFriend(x) && x.came === true && x.who !== undefined && standing(i, x.who) !== null)) },
  great('television', 'The television people want lamps round a pen'),
  great('airline', 'The airline wants a statue at the arrivals hall'),
  great('cruise', 'The cruise line wants a ride past one of his', ownRide),
  { id: 'people:gift', name: 'Something from those he said yes to in the zoo', group: 'people', half: 'isle', met: onIsle((i) => any(i.given, (x) => isFriend(x) && x.came === true)), could: onIsle((i) => any(i.given, isFriend)) },

  // ------------------------------ guards
  // What the page calls the first is whichever came first; `met` holds the kinds the control screen knows, the zoo's and then the island's.
  { id: 'guards:first', name: 'An animal gets out', group: 'guards', half: 'both', met: (g) => hadOne(g) || outNow(g) !== null, could: (g) => restless(g).length > 0 },
  { id: 'guards:runner', name: 'A runner gets out', group: 'guards', half: 'both', met: metCase('runner'), could: (g) => restless(g).includes('runner') },
  { id: 'guards:hunter', name: 'A hunter gets out', group: 'guards', half: 'both', met: metCase('hunter', 'rain', 'pair'), could: (g) => hadOne(g) && restless(g).includes('hunter') },
  { id: 'guards:two', name: 'Two get out at once', group: 'guards', half: 'both', met: metCase('two', 'pair'), could: (g) => hadOne(g) && restless(g).length > 1 },
  { id: 'guards:tyrant', name: 'The tyrannosaur gets out', group: 'guards', half: 'both', met: metCase('large'), could: (g) => restless(g).includes('tyrant') },
  { id: 'guards:clean', name: 'One that got out is home again and nobody hurt', group: 'guards', half: 'both', met: or(outs((c) => c.killed === 0 && c.hurt === 0), (g) => { const r = ended(g); return r !== undefined && r.killed === 0 && r.menHurt === 0 && r.animals.every((a) => a.fate === 'home' || a.fate === 'carried') }), could: (g) => restless(g).length > 0 },
  { id: 'guards:killed', name: 'Guests killed, and a Maneater on the sign', group: 'guards', half: 'both', met: or(pen((p) => p.killed !== undefined), outs((c) => c.killed > 0), (g) => (ended(g)?.killed ?? 0) > 0), could: (g) => restless(g).some((n) => n !== 'runner') },
  // Only the last escape is kept whole.
  { id: 'guards:dead', name: 'One of his shot dead, or put down', group: 'guards', half: 'both', trace: 'now', met: (g) => any(ended(g)?.animals, (a) => a.fate === 'dead'), could: (g) => restless(g).length > 0 },
  { id: 'guards:named', name: 'The Threat window names who is restless', group: 'guards', half: 'both', trace: 'now', met: on((r) => (r.named?.size ?? 0) > 0, (i) => any(i.unrest, (u) => u.since !== undefined)), could: (g) => restless(g).length > 0 },
  // An animal that got out in one has it written on it. One nobody got out in is not told from one that went by with nothing to fail (`storms.n` counts both).
  { id: 'guards:storm', name: 'A storm in which the fences fail', group: 'guards', half: 'both', trace: 'now', met: (g) => storms(g)?.now !== undefined || metCase('rain')(g) || outs((c) => c.why === 'storm')(g), could: (g) => restless(g).length > 0 && hadOne(g) && sites(g).some((park) => hasCurrent({ park, shut: () => false })) },
  { id: 'guards:stormShut', name: 'The gates closed for a storm', group: 'guards', half: 'both', trace: 'now', met: (g) => storms(g)?.now?.shut === true, could: (g) => storms(g)?.now !== undefined },
  { id: 'guards:station', name: 'A guard station', group: 'guards', half: 'both', met: site((p) => p.buildings.some((b) => b.kind === 'station')), could: site((p) => openTo(p) >= FB_BUILDING.station.round && houseFits(p, 'station')) },
  { id: 'guards:lost', name: 'One that got away through the gate', group: 'guards', half: 'isle', met: onIsle((i) => (i.lostKeys ?? 0) > 0), could: (g) => 'isle' in g && restless(g).length > 0 },
  { id: 'guards:seen', name: 'Somebody has seen the one that got away', group: 'guards', half: 'isle', met: onIsle((i) => any(i.lost, (l) => l.seen !== null || l.sent !== null || l.tries > 0) || (i.lostKeys ?? 0) > (i.lost?.length ?? 0)), could: onIsle((i) => any(i.lost, (l) => l.seen !== null || i.day >= l.due)) },
  { id: 'guards:fetched', name: 'Men sent to fetch it home', group: 'guards', half: 'isle', met: onIsle((i) => any(i.lost, (l) => l.sent !== null || l.tries > 0) || (i.lostKeys ?? 0) > (i.lost?.length ?? 0)), could: onIsle((i) => any(i.lost, (l) => l.seen !== null)) },

  // ------------------------------ people
  { id: 'people:about', name: 'Somebody about a business of his own: a painter, a boy with a kite', group: 'people', half: 'both', trace: 'now', met: on((r) => folkHere(r).length > 0, (i) => folkOnIsle(i).length > 0), could: on((r) => r.park.pens.length > 0, () => true) },
  ...HEARTS.map(([kind, name]): Content => ({ id: `people:${kind}`, name, group: 'people', half: 'isle', met: onIsle((i) => ofKind(i, kind).some((a) => (i.wishes[a.id] ?? 0) > 0)), could: onIsle((i) => { const a = firstOf(i, kind); return a !== undefined && wishNow(i, a.id) !== null }) })),
  // A man of the big night, or before it the head nurse, who was there as one came out of its shell.
  { id: 'people:wasThere', name: 'Somebody who was there stops at what he made of it', group: 'people', half: 'isle', met: onIsle((i) => any(i.seenWhy, () => true)), could: onIsle((i) => any(i.deeds, () => true)) },
  // After the big night, by day.
  { id: 'people:litter', name: 'The wrecks of the night towed away', group: 'people', half: 'isle', trace: 'now', met: onIsle((i) => any(i.litter, () => true)), could: onIsle((i) => any(i.litter, () => true)) },

  // ------------------------------ zones
  ...ZONES.map(([use, name]): Content => ({ id: `zone:${use}`, name, group: 'zone', half: 'isle', met: onIsle((i) => i.areas.some((a) => useOf(kindOf(a.id)) === use)), could: onIsle((i) => landFits(i, use)) })),
  { id: 'zone:twice', name: 'A second zone of a kind he has', group: 'zone', half: 'isle', met: onIsle((i) => USES.some((u) => i.areas.filter((a) => useOf(kindOf(a.id)) === u).length > 1)), could: onIsle((i) => USES.some((u) => i.areas.some((a) => useOf(kindOf(a.id)) === u) && landFits(i, u))) },
  // A zone does not say how many squares it was bought with, nor is anything left of land given back.
  { id: 'zone:more', name: 'Squares added to a zone', group: 'land', half: 'isle', trace: false, met: never, could: onIsle((i) => i.areas.some((a) => moreFor(i, a).length > 0)) },
  { id: 'zone:less', name: 'Land sold again', group: 'land', half: 'isle', trace: false, met: never, could: onIsle((i) => { const rich = richIsle(i); return i.areas.some((a) => a.squares !== undefined && [...a.squares.map((q) => [q]), a.squares].some((squares) => areaAct(rich, { do: 'lessLand', area: a.id, squares }).ok)) }) },
  { id: 'zone:joined', name: 'People who walk over from zone to zone', group: 'zone', half: 'isle', met: onIsle((i) => crossingsOn(i).length > 0), could: onIsle((i) => landFits(i, 'resort')) },
  { id: 'zone:name', name: 'A zone with a name of his own', group: 'free', half: 'isle', met: onIsle((i) => i.areas.some((a) => a.name !== undefined)), could: onIsle(() => true) },
  // By the kin's road: nothing says in which zone one stood before; only the nurse counts those of hers that went (wish:away).
  { id: 'zone:carried', name: 'An animal taken by road to another zone', group: 'zone', half: 'isle', trace: 'now', met: onIsle((i) => i.crates.some((c) => c.at !== undefined) || i.areas.some((a) => (a.brood?.away ?? 0) > 0)), could: onIsle((i) => i.areas.length > 1 && i.areas.some((a) => a.site.pens.length > 0)) },
  { id: 'zone:town', name: 'The town bought', group: 'zone', half: 'isle', met: onIsle((i) => i.town), could: onIsle(() => true) },
  { id: 'zone:townIs', name: 'The town named, its roofs painted, a statue on its square', group: 'free', half: 'isle', met: onIsle((i) => i.townIs !== undefined && Object.keys(i.townIs).length > 0), could: onIsle((i) => i.town) },

  // ------------------------------ hotels
  { id: 'hotel:house', name: 'A hotel of his own', group: 'hotel', half: 'isle', met: onIsle((i) => hisHouses(i).length > 0), could: onIsle((i) => houseFitsIsle(i, 'resort')) },
  wish('hotel', 'landing', 'quietBeds', 'A hotel away from the noise of the planes', (a) => hisRooms(a).some((r) => r.loud === null && !r.spotters), (i) => houseFitsIsle(i, 'resort')),
  wish('hotel', 'landing', 'roomView', 'Rooms that look out on two things', (a) => hisRooms(a).some((r) => r.views.length >= WISH.views), (i) => hisHouses(i).length > 0 || houseFitsIsle(i, 'resort')),
  wish('hotel', 'landing', 'threeViews', 'Rooms that look out on three things', (a) => hisRooms(a).some((r) => r.views.length >= WISH.viewsMore), (i) => hisHouses(i).length > 0 || houseFitsIsle(i, 'resort')),
  { id: 'hotel:spotters', name: 'Rooms by the runway let to people who love planes', group: 'hotel', half: 'isle', met: onIsle((i) => i.areas.some((a) => a.resorts.some((r) => r.spotters === true))), could: onIsle((i) => read(i).some((a) => a.resorts.some((r) => r.loud === 'strip' || r.spotters))) },
  // The names houses come with are known: any other is his.
  { id: 'hotel:name', name: 'A hotel named by him', group: 'free', half: 'isle', met: onIsle((i) => i.areas.some((a) => a.resorts.some((r) => r.name !== undefined && (r.given || !RESORT_NAMES.includes(r.name.replace(/ \d+$/, '')))))), could: onIsle(() => true) },
  { id: 'hotel:planes', name: 'Larger planes', group: 'hotel', half: 'isle', met: onIsle((i) => i.planes > 0), could: onIsle((i) => i.planes < PLANES.bigger.length) },
  { id: 'hotel:planesAll', name: 'The largest planes there are', group: 'hotel', half: 'isle', met: onIsle((i) => i.planes >= PLANES.bigger.length), could: onIsle((i) => i.planes === PLANES.bigger.length - 1) },
  { id: 'hotel:host', name: 'The hotel manager offers to see to beds and seats', group: 'hotel', half: 'isle', met: onIsle((i) => i.host !== undefined), could: onIsle((i) => hostMayAsk(i)) },
  { id: 'hotel:hostYes', name: 'The hotel manager sees to them', group: 'hotel', half: 'isle', met: onIsle((i) => i.host?.says === 'yes'), could: onIsle((i) => i.host !== undefined || hostMayAsk(i)) },
  // Paid back, a loan leaves no more than the bank's line in the books of the last twelve months.
  { id: 'hotel:loan', name: 'Money from the bank', group: 'hotel', half: 'isle', met: onIsle((i, r) => i.loanM > 0 || i.nights.some((n) => (n.by?.bank ?? 0) > 0) || (r.by?.bank ?? 0) > 0), could: onIsle((i) => i.loanM + 10 <= loanMostM(i)) },

  // ------------------------------ the stables' loop
  { id: 'ride:loop', name: 'A riding trail', group: 'ride', half: 'isle', met: onIsle((i) => i.areas.some((a) => a.ride !== null)), could: onIsle((i) => i.areas.some((a) => rideGates(a) !== null)) },
  wish('ride', 'stables', 'saddles', 'Three of his animals under saddle', (a) => (a.ride?.saddled.length ?? 0) >= WISH.saddled, (i) => ofKind(i, 'stables').some((a) => a.ride !== null)),
  wish('ride', 'stables', 'loopWater', 'A trail along the water', sight('water')),
  wish('ride', 'stables', 'loopHunter', 'A trail past a hunter', sight('hunt', 'velociraptor', 'dilophosaurus', 'tyrannosaurus')),
  wish('ride', 'stables', 'loopClear', 'A trail no path crosses, with four things to see', (a) => a.ride !== null && a.ride.crossings === 0 && a.ride.sights.length >= WISH.loopSights),
  wish('ride', 'stables', 'grandLoop', 'A trail past seven things', (a) => (a.ride?.sights.length ?? 0) >= WISH.grandSights),

  // ------------------------------ open range
  { id: 'range:field', name: 'A field fenced in for a herd', group: 'land', half: 'isle', met: ranges(() => true), could: onIsle((i) => i.areas.some((a) => rangeFits(a))) },
  { id: 'range:jeeps', name: 'A field the jeeps drive into', group: 'land', half: 'isle', met: ranges((r, a) => atJeepGate(a, groundOf(a, r.id)!)), could: onIsle((i) => i.areas.some((a) => { const gate = jeepGateCells(a), takes = rangeTakes(a); return gate.length > 0 && a.ranges.length < RANGE.most && gate.some(takes) && rangeFits(a) })) },
  { id: 'range:herd', name: 'A herd on a field', group: 'animal', half: 'isle', met: ranges((r) => r.prey !== null), could: ranges((r) => r.prey === null || r.prey.n >= 0) },
  { id: 'range:pack', name: 'Hunters loose among a herd', group: 'animal', half: 'isle', met: ranges((r) => r.pack !== null), could: ranges((r) => r.prey !== null) },
  { id: 'range:hunt', name: 'A field where guests hunt', group: 'animal', half: 'isle', met: or(ranges((r) => r.hunted), onIsle((i) => i.areas.some((a) => a.shot !== undefined))), could: ranges((r, a) => atJeepGate(a, groundOf(a, r.id)!)) },
  { id: 'range:heads', name: 'The first heads on the hunter\'s wall', group: 'animal', half: 'isle', met: onIsle((i) => i.areas.some((a) => Object.values(a.shot ?? {}).some((n) => n > 0))), could: ranges((r) => r.hunted && r.pack !== null) },
  { id: 'range:keep', name: 'How many hunters are kept on a field', group: 'animal', half: 'isle', met: ranges((r) => r.keep !== null), could: ranges((r) => r.pack !== null) },
  wish('animal', 'safari', 'breeding', 'A second field where the pack has its young', (a) => a.ranges.some((r) => !r.jeeps && r.range.pack !== null && r.range.prey !== null), (i) => i.areas.some((a) => a.ranges.length > 0)),
  wish('land', 'safari', 'greatRange', 'A field of 150 squares', (a) => a.ranges.some((r) => r.jeeps && r.land.cells >= WISH.greatCells), (i) => ofKind(i, 'safari').some((a) => a.site.kind.reduce((n, k, c) => n + Number(k === KIND.free || a.ranges.some((r) => a.site.owner[c] === r.id)), 0) >= WISH.greatCells)),
  wish('animal', 'safari', 'rexHead', 'A tyrannosaur for the big game hunter', (a) => (a.area.shot?.tyrannosaurus ?? 0) > 0, (i) => ofKind(i, 'safari').some((a) => a.ranges.some((r) => atJeepGate(a, groundOf(a, r.id)!)))),
  { id: 'range:named', name: 'One of his own loose among the herd', group: 'animal', half: 'isle', met: ranges((r) => any(r.named, () => true)), could: onIsle((i) => i.areas.some((a) => a.ranges.length > 0) && ownedOf(i, HATCHERY.growDays).some((o) => !FB_SPECIES[o.species].tags.includes('hunter') || i.areas.some((a) => a.ranges.some((r) => r.prey !== null)))) },
  { id: 'range:calf', name: 'A calf born on the range to one of his', group: 'breeding', half: 'isle', met: or(ranges((r) => any(r.young, () => true)), onIsle((i) => i.areas.some((a) => a.ranges.some((r) => any(r.named, (n) => (kinBy(i.bred, n.who)?.of ?? null) !== null))))), could: ranges((r) => any(r.named, () => true)) },

  // ------------------------------ the cliffs
  { id: 'net:mast', name: 'The great net made larger with another mast', group: 'zone', half: 'isle', met: onIsle((i) => i.areas.some((a) => a.sky !== null && a.sky.masts.length > givenMasts(a).length)), could: onIsle((i) => i.areas.some((a) => a.sky !== null && a.sky.masts.length < NET.mastsMost && rocksInReach(a).length > 0)) },
  { id: 'net:lookout', name: 'A lookout beside the net', group: 'zone', half: 'isle', met: onIsle((i) => i.areas.some((a) => (a.sky?.lookouts.length ?? 0) > 0)), could: onIsle((i) => { const rich = richIsle(i); return rich.areas.some((a) => a.sky !== null && a.sky.lookouts.length < NET.lookoutsMost && tried(a, { lookout: true }, (corner, turn) => areaAct(rich, { do: 'lookout', area: a.id, corner, turn }).ok)) }) },
  wish('zone', 'aviary', 'dive', 'The net over water, where they dive', (a) => a.sky?.water === true, (i) => ofKind(i, 'aviary').some((a) => a.site.terrain.includes('water'))),
  wish('zone', 'aviary', 'flock', 'Ten that fly as a flock', (a) => (a.area.sky?.flyers.length ?? 0) >= NET.flock),
  wish('hotel', 'aviary', 'cliffBeds', 'Hotel rooms that look out on those that fly', (a) => hisRooms(a).some((r) => r.views.includes('flyers'))),
  wish('zone', 'aviary', 'greatNet', 'A net of 150 squares', (a) => (a.sky?.cells.length ?? 0) >= WISH.netCells),
  wish('zone', 'aviary', 'allShows', 'All five things they do in the air', (a) => (a.sky?.shows.length ?? 0) >= WISH.shows),

  // ------------------------------ breeding
  { id: 'breed:nursery', name: 'A nursery', group: 'breeding', half: 'isle', met: onIsle((i) => i.areas.some((a) => a.nursery !== undefined)), could: onIsle((i) => houseFitsIsle(i, 'nursery')) },
  { id: 'breed:pair', name: 'A pair that nests', group: 'breeding', half: 'isle', met: onIsle((i) => i.bred.clutches > 0 || layingNow(i)), could: onIsle((i) => pairable(i) || (i.areas.some((a) => a.brood && a.site.pens.length > 0))) },
  { id: 'breed:eggs', name: 'Three eggs under the lamp, and one to keep', group: 'breeding', half: 'isle', met: onIsle((i) => i.bred.clutches > 0), could: onIsle(layingNow) },
  { id: 'breed:hatched', name: 'A young one out of its shell', group: 'breeding', half: 'isle', met: onIsle((i) => i.bred.kin.some((k) => k.of !== null)), could: broods((b) => b.clutches.length > 0) },
  { id: 'breed:trait', name: 'Something an animal was born with, met for the first time', group: 'breeding', half: 'isle', met: onIsle((i) => i.bred.met.length > 0), could: onIsle(layingNow) },
  { id: 'breed:named', name: 'A young one given its name', group: 'free', half: 'isle', trace: 'now', met: broods((b) => b.young.some((y) => y.named === true)), could: broods((b) => b.young.length > 0) },
  { id: 'breed:grown', name: 'One raised here in a pen of its own', group: 'breeding', half: 'isle', met: onIsle((i) => i.areas.some((a) => a.site.pens.some((p) => (kinBy(i.bred, p.who)?.of ?? null) !== null)) || i.crates.some((c) => c.raised === true)), could: broods((b) => b.young.some(isGrown)) },
  { id: 'breed:grandchild', name: 'A grandchild', group: 'breeding', half: 'isle', met: onIsle((i) => i.bred.kin.some((k) => k.of !== null && generationOf(i.bred, k.who) >= 2 && k.of.some((w) => (kinBy(i.bred, w)?.of ?? null) !== null))), could: onIsle((i) => i.areas.some((a) => a.brood && a.site.pens.some((p) => (kinBy(i.bred, p.who)?.of ?? null) !== null))) },
  { id: 'breed:sold', name: 'A grown young one sold', group: 'breeding', half: 'isle', trace: 'now', met: broods((b) => b.sold.length > 0), could: broods((b) => b.young.some(isGrown)) },
  { id: 'breed:homes', name: 'The nurse finds them good homes', group: 'breeding', half: 'isle', met: onIsle((i) => (i.bred.homes?.n ?? 0) > 0), could: onIsle((i) => i.bred.looks?.homes === true && i.areas.some((a) => any(a.brood?.young, isGrown))) },
  { id: 'breed:looks', name: 'The nurse told what he looks for', group: 'breeding', half: 'isle', met: onIsle((i) => i.bred.looks != null), could: onIsle((i) => i.bred.clutches > 0) },
  { id: 'breed:rest', name: 'A pair told to rest', group: 'breeding', half: 'isle', trace: 'now', met: broods((b) => b.courting.some((c) => c.rests === true)), could: broods((b) => b.courting.length > 0) },
  { id: 'breed:hatchNow', name: 'A young one let into the full yard', group: 'breeding', half: 'isle', trace: 'now', met: broods((b) => b.clutches.some((c) => c.now === true)), could: broods((b, a) => b.clutches.length > 0 && yardFull(a)) },
  { id: 'breed:want', name: 'The animal he wants, drawn and named', group: 'breeding', half: 'isle', met: onIsle((i) => i.bred.want !== null || i.bred.got.length > 0), could: onIsle((i) => i.areas.some((a) => a.brood !== undefined)) },
  { id: 'breed:got', name: 'The animal he had drawn is here', group: 'breeding', half: 'isle', met: onIsle((i) => i.bred.got.length > 0), could: onIsle((i) => i.bred.want !== null && (broodRead(i).some((b) => b.pairs.some((p) => p.species === i.bred.want!.species && p.lays)) || i.areas.some((a) => any(a.brood?.clutches, (c) => c.species === i.bred.want!.species)))) },
  { id: 'breed:board', name: 'Orders on the board', group: 'breeding', half: 'isle', met: onIsle((i) => i.bred.lastOrder > 0), could: onIsle((i) => i.bred.clutches >= BOARD.after) },
  { id: 'breed:filled', name: 'An animal sent to somebody who ordered it', group: 'breeding', half: 'isle', met: onIsle((i) => i.bred.filled > 0), could: onIsle((i) => i.bred.orders.some((o) => mayGo(i, o).length > 0)) },
  { id: 'breed:dealer', name: 'The dealer asked to find one', group: 'breeding', half: 'isle', trace: 'now', met: onIsle((i) => i.bred.asked !== null), could: onIsle(() => true) },
  { id: 'breed:breed', name: 'A breed of his own, with a name', group: 'breeding', half: 'isle', met: onIsle((i) => i.bred.breeds.length > 0), could: onIsle((i) => i.bred.met.length > 0 && ownedOf(i, HATCHERY.growDays).length >= BREED.animals && breedToName(i, HATCHERY.growDays) !== null) },
  wish('breeding', 'hatchery', 'calls', 'Two parents that call to their young over the fence', (a) => new Set((a.brood?.young ?? []).filter((y) => y.calls !== null).map((y) => y.young.species)).size >= WISH.callers),
  wish('breeding', 'hatchery', 'teeth', 'Hunters and plant-eaters that nest side by side', (a) => [true, false].every((hunts) => any(a.brood?.pairs, (p) => p.lays && FB_SPECIES[p.species].tags.includes('hunter') === hunts))),
  wish('breeding', 'hatchery', 'away', 'Three raised here that live in other zones', (a) => (a.area.brood?.away ?? 0) >= WISH.away, (i) => i.areas.length > 1 && i.areas.some((a) => (a.brood?.young.length ?? 0) > 0 || (a.brood?.away ?? 0) > 0)),
  wish('breeding', 'hatchery', 'fullYard', 'Six young ones in the yard', (a) => (a.area.brood?.young.length ?? 0) >= WISH.young, layingNow),
  wish('breeding', 'hatchery', 'rexEgg', 'A tyrannosaur\'s egg', (a) => [...(a.area.brood?.clutches ?? []), ...(a.area.brood?.young ?? [])].some((y) => y.species === 'tyrannosaurus'), (i) => ofKind(i, 'hatchery').some((a) => (a.squares?.length ?? 0) >= 6)),
  { id: 'lab:jar', name: 'A sample in the laboratory\'s drawer', group: 'breeding', half: 'isle', met: onIsle((i) => i.bred.jars.length > 0), could: onIsle((i) => i.areas.some((a) => any(a.brood?.young, () => true)) || any(i.bred.orders, (o) => o.gives !== undefined)) },
  // What the laboratory wrote is kept with the egg, and of a young one nothing says so any more.
  { id: 'lab:write', name: 'Something written into an egg', group: 'breeding', half: 'isle', trace: 'now', met: broods((b) => b.clutches.some((c) => c.eggs.some((e) => e.wrote !== undefined))), could: onIsle((i) => hasLab(i) && i.areas.some((a) => any(a.brood?.clutches, (c) => c.eggs.some((e) => e.wrote === undefined)))) },
  { id: 'lab:nudge', name: 'A pair\'s next eggs nudged', group: 'breeding', half: 'isle', trace: 'now', met: broods((b) => b.courting.some((c) => c.nudge !== undefined)), could: onIsle((i) => hasLab(i) && i.areas.some((a) => any(a.brood?.courting, (c) => { const of = [c.a, c.b].map((id) => a.site.pens.find((p) => p.id === id)?.genes ?? {}); return mayNudge(of[0]!, of[1]!, i.bred.met).length > 0 }))) },
  { id: 'lab:twin', name: 'A twin of one of his', group: 'breeding', half: 'isle', met: onIsle((i) => i.bred.kin.some((k) => k.of !== null && k.of[0] > 0 && k.of[0] === k.of[1]) || i.areas.some((a) => any(a.brood?.clutches, (c) => c.of[0] > 0 && c.of[0] === c.of[1]))), could: onIsle((i) => hasLab(i) && read(i).some((a) => a.brood !== null && a.area.site.pens.length > 0 && a.brood.clutches.length < a.brood.holds.lamps)) },
]

/** Small things: a turn of something that has an entry of its own, a step on the way to one, or what comes by itself beside it. Kept out of CONTENT, so that one thing counts once. */
const SMALL: ReadonlySet<string> = new Set([
  'free:card', 'free:colours', 'free:crate', 'free:unsell', 'free:ride', 'pen:walkPiece', 'pen:sign', 'pen:mendNow', 'pen:broken', 'pen:empty', 'land:dig', 'land:plot2', 'animal:word', 'animal:kin', 'animal:moved',
  'garden:spot', 'garden:lit', 'garden:play', 'garden:replant', 'garden:brought', 'ride:fare', 'ride:theme', 'ride:trains', 'ride:camera', 'ride:brake', 'ride:blinds', 'ride:drawing', 'ride:fromZoo', 'evening:ride', 'evening:float', 'evening:lastRide', 'evening:goodbye',
  'letter:late', 'letter:bridge', 'letter:council', 'letter:lease', 'letter:moved', 'offer:yes', 'guards:runner', 'guards:clean', 'guards:dead', 'guards:named', 'guards:seen', 'people:wasThere', 'people:litter', 'people:about', 'people:gift',
  'breed:eggs', 'breed:trait', 'breed:named', 'breed:sold', 'breed:rest', 'breed:hatchNow', 'breed:dealer', 'breed:grandchild', 'breed:looks', 'lab:jar', 'lab:nudge', 'range:keep', 'range:heads', 'net:mast',
  'zone:less', 'zone:more', 'zone:twice', 'zone:carried', 'zone:joined', 'zone:townIs', 'zone:name', 'hotel:name', 'hotel:planesAll', 'hotel:host',
  'wish:roomView', 'wish:threeViews', 'wish:loopWater', 'wish:loopClear', 'wish:loopHunter', 'wish:grandLoop', 'wish:breeding', 'wish:greatRange', 'wish:dive', 'wish:flock', 'wish:greatNet', 'wish:allShows', 'wish:teeth', 'wish:away', 'wish:fullYard',
])
for (const id of SMALL) if (!ALL.some((c) => c.id === id)) throw new Error(`no entry ${id}`)
/** Whether he has it, or has had it. */
export const hasHad = (g: Game, id: string): boolean => ALL.find((c) => c.id === id)!.met(g)
/** What there is to meet. */
export const CONTENT: readonly Content[] = ALL.filter((c) => !SMALL.has(c.id))
/** And the small things, asked the same way. */
export const SMALL_THINGS: readonly Content[] = ALL.filter((c) => SMALL.has(c.id))
