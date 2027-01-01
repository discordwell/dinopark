/**
 * Every click on the island, as a pure function from an island to the next or to a refusal with its reason, and what
 * a click would do before it is made (`tryAct`), which the screen's hand and the scripted players both read.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { landedM } from '../frontback/move.ts'
import { DEARER, HATCHERY, LAB, LETTERS, LOAN, LOTS, MARKET, MOVE_IN, NET, NURSERY, PLANES, RANGE, RESORT, RIDE, TOWN, type HeartId } from '../data/areas.ts'
import { FB_SPECIES, MOVE, NAME_MAX, type FenceKind } from '../data/frontBack.ts'
import { bornCoat, genesOf, givesOf, ofItsKind, statsOf, type Genes } from '../data/genes.ts'
import { HUNTER, PREY, isHunterKind, type HunterKind, type PreyKind } from '../data/island.ts'
import { act, servedAs, type Action, type Laid, type Put, type Refusal, type Served } from '../frontback/actions.ts'
import { lastSold } from '../frontback/sold.ts'
import type { Furnished } from '../frontback/packing.ts'
import { DAY_TICKS } from '../running/clock.ts'
import { stormShut } from '../running/storm.ts'
import { KIND, inParcel, isSolid, penById, squareCells, type FbGround, type FbPark, type FbPen, type FbPiece, type Turn } from '../frontback/park.ts'
import { isDearToHim } from '../frontback/left.ts'
import { cornerSpot, isBound, settled, spotAt, sxOf, syOf } from '../frontback/pieces.ts'
import { layGates } from '../frontback/grounds.ts'
import { coastersClear } from '../frontback/coasterAct.ts'
import { fromCrate, linesClear, type LineAction } from '../frontback/lineAct.ts'
import { BREED, type Asked } from '../data/breeding.ts'
import { NO_BRED, enrolled, forSale, ownedOf, renamed, type Owned } from './bred.ts'
import { emptyOf, fenceM, fitsIn, housed, movedIn, theirs, type Mover } from './empty.ts'
import { derived, tellsAnew } from './farGround.ts'
import { farDone, farOff, type FarAct, type FarRefusal } from './farLine.ts'
import { hasJar, hasLab, mayNudge, twinM, writeEgg, writeM, written } from './laboratory.ts'
import { saidWhy, type DeedKind } from './deeds.ts'
import { hostTold, withPlanes, withSeats } from './host.ts'
import { christened } from './calves.ts'
import { coupleOf, type LooksFor } from './looksFor.ts'
import { animalIn, fetchM } from './lost.ts'
import { fills, orderPaysM } from './orders.ts'
import { givenHere, goneBefore, goneFrom } from './given.ts'
import { goodName, isGrown, isGreat, isHunter, mayPair, settledWith, withYoung, yardFull, youngPriceM } from './hatchery.ts'
import { goneInZoo, namesWorn } from './names.ts'
import { coveredBy, givenMasts, roomOf, ropeTo, shadeOf, stairOf, takesMast } from './net.ts'
import { RANGE_FENCE, atJeepGate, fenceSides, huntsIn, rectCells, reshaped, touching } from './range.ts'
import { readIsle, type IsleReading } from './reading.ts'
import { freeResortName, houseNamed } from './resortNames.ts'
import { isLoop, rideGates } from './ride.ts'
import { LENT_M, dropGround, freeName, fromDraft, groundOf, layPath, lent, theLanding, noneLaid, onSite, resortDoor, gateCells, siteDraft } from './site.ts'
import { ZONE_NAME } from '../data/squares.ts'
import { joined } from './joins.ts'
import { withLess, withMore, withoutZone, zoneFrom, type LandAct, type LandNo } from './landActs.ts'
import { asksNow } from './ask.ts'
import { allHome, asPen, changed, fetchedHome, grazes, letLoose, looseBy, makesRoom, namelessIn, offRange, settledRange } from './roamers.ts'
import { carersHere } from './carers.ts'
import { answered } from './parties.ts'
import { itsUnrest, withItsUnrest } from './itsUnrest.ts'
import { ownDayAhead, ownDayM, ownDayNamed, ownDayOff, ownDayOpen, ownDayRefused, type OwnDayAsked, type OwnDayRefused } from './ownDay.ts'
import { townAfter, type TownAct } from './ourTown.ts'
import { roadAfter, type RoadAct } from './roadThings.ts'
import { seatSaid } from './seatTold.ts'
import { withBrought } from './brought.ts'
import { STONE_BOX, stoneAnswered, stoneStands, withStone } from './stone.ts'
import { NO_BROOD, areaOf, mostEver, withArea, type Area, type Courting, type Crate, type Flyer, type Isle, type Jar, type Nursery, type Order, type Range, type Resort, type Want, type ZooLeft } from './state.ts'

export type AreaAct =
  /** Land by the square: a zone, more of one, less of one, its name (landActs.ts). */
  | LandAct
  /** A gondola from zone to zone: laid or changed, dressed, sold, the last of it taken back (farLine.ts). */
  | FarAct
  /** One of the zoo's own acts on an area's site: a pen, a building, a move, a sale, a fence, a name, a coat, a tower. */
  | { readonly do: 'site'; readonly area: HeartId; readonly action: Action }
  /** An animal of the zoo's out of its crate and into a pen. */
  | { readonly do: 'uncrate'; readonly area: HeartId; readonly crate: number; readonly corner: number; readonly turn: Turn } & Served
  /** A pen's animal crated up, to stand in another area. */
  | { readonly do: 'crate'; readonly area: HeartId; readonly pen: number }
  | { readonly do: 'resort'; readonly area: HeartId; readonly corner: number; readonly turn: Turn; readonly moving?: number }
  | { readonly do: 'pullDown'; readonly area: HeartId; readonly resort: number }
  /** A house beside the runway let to people who love planes, at half the price, or as any other again (D352). */
  | { readonly do: 'spotters'; readonly area: HeartId; readonly resort: number; readonly on: boolean }
  /** A resort, or the hotel, given a name (D363). */
  | { readonly do: 'nameHouse'; readonly area: HeartId; readonly resort: number; readonly name: string }
  /** Open range: the rectangle from cell `from` to `to` fenced in (or given back), to a range or as a new one. */
  | { readonly do: 'range'; readonly area: HeartId; readonly range: number | null; readonly from: number; readonly to: number; readonly give?: true }
  | { readonly do: 'openUp'; readonly area: HeartId; readonly range: number }
  /** What lives on a range sold off it, for half its price: another kind can then be let loose there. */
  | { readonly do: 'clear'; readonly area: HeartId; readonly range: number; readonly what: 'prey' | 'pack'; /** So many of them; absent: all. */ readonly n?: number }
  /** Those sold off it today had back, for what they brought (the page offers it while the day lasts, as a single animal is). */
  | { readonly do: 'herdBack'; readonly area: HeartId; readonly range: number; readonly kind: PreyKind | HunterKind; readonly n: number }
  /** A lot of animals let loose on a range. */
  | { readonly do: 'lot'; readonly area: HeartId; readonly range: number; readonly kind: PreyKind | HunterKind }
  /** One of the island's own out of its crate and loose on a range, as itself (R425): its herd's kind or the first there, and the herd takes after it. */
  | { readonly do: 'found'; readonly area: HeartId; readonly range: number; readonly crate: number }
  /** And off it again, whoever it is (its number on the site): into its crate, by that area's road. */
  | { readonly do: 'fetchHome'; readonly area: HeartId; readonly id: number }
  /** A young one born on a range to somebody given its name: it is somebody too (calves.ts). */
  | { readonly do: 'nameCalf'; readonly area: HeartId; readonly range: number; readonly key: number; readonly name: string }
  | { readonly do: 'keep'; readonly area: HeartId; readonly range: number; readonly n: number | null }
  | { readonly do: 'hunt'; readonly area: HeartId; readonly range: number; readonly on: boolean }
  /** The riding loop, whole, from gate to gate; null takes it up. */
  | { readonly do: 'ride'; readonly area: HeartId; readonly line: readonly number[] | null }
  /** The hatchery's young: one grown is sold or crated up to stand in any area; a name and a coat at any age. */
  | { readonly do: 'young'; readonly area: HeartId; readonly key: number; readonly to: 'sell' | 'crate' | { readonly name: string } | { readonly coat: string } }
  /** A nursery built (R291), or one that stands moved: one to an area, and none where the hatchery is. `pullDown` takes it away. */
  | { readonly do: 'nursery'; readonly area: HeartId; readonly corner: number; readonly turn: Turn; readonly moving?: number }
  /** Two of a kind that see each other put together: each leaves the mate it had. */
  | { readonly do: 'pair'; readonly area: HeartId; readonly a: number; readonly b: number }
  /** An egg on the lamp kept; with as many kept as may be, the others go to other parks. */
  | { readonly do: 'egg'; readonly area: HeartId; readonly clutch: number; readonly egg: number }
  /** One that is ready and waits for room let into the place in the yard the nurse keeps for the animal he wants (R363). */
  | { readonly do: 'hatch'; readonly area: HeartId; readonly clutch: number }
  /** A grown young one, or one in its crate, into the pen of another of its kind, beside that one's mate; the other goes into a crate. Or into a pen that stands empty (R331), of whatever kind it is. */
  | { readonly do: 'swap'; readonly area: HeartId; readonly pen: number; readonly from: Exclude<Owned['at'], { readonly kind: 'pen' | 'range' }> }
  /** The one of a kind that is for sale, into a pen that stands empty. */
  | { readonly do: 'refill'; readonly area: HeartId; readonly pen: number; readonly species: SpeciesId }
  /** A pen's animal by road from one area to a new pen in another, in one click: crated up there and let out here. */
  | { readonly do: 'rehouse'; readonly area: HeartId; readonly from: HeartId; readonly pen: number; readonly corner: number; readonly turn: Turn } & Served
  /** The same into a field, or into a pen that stands empty. */
  | { readonly do: 'carry'; readonly area: HeartId; readonly from: HeartId; readonly pen: number; readonly into: { readonly range: number } | { readonly empty: number } }
  /** One of his that runs in a field (its number on the site) sold from there, as one out of its crate is. */
  | { readonly do: 'sellLoose'; readonly area: HeartId; readonly id: number }
  /** A piece of the garden taken up in one area and set down in another, in one click: what the two cost one after the other. */
  | { readonly do: 'replant'; readonly area: HeartId; readonly from: HeartId; readonly piece: number; readonly put: Put }
  /** Men sent for one that got away and has been seen (R331): they are back the morning after, with it or without. */
  | { readonly do: 'fetch'; readonly lost: number }
  /** The zone the storm is told for closed while it lasts, or open again (running/storm.ts). */
  | { readonly do: 'storm'; readonly shut: boolean }
  /** One in its crate sold, for what a pen's animal sells for. */
  | { readonly do: 'sellCrate'; readonly crate: number }
  /** The dealer asked for one of a kind that shows a thing it has by nature (MARKET.askM); he looks for one at a time. */
  | { readonly do: 'ask'; readonly species: SpeciesId; readonly what: Asked }
  /** An order told no: its letter comes off the board, and whoever wrote does not write again for a good while. */
  | { readonly do: 'noOrder'; readonly order: number }
  /** An animal sent away to whoever asked for one like it (orders.ts): out of its pen, its crate or the yard, for good. */
  | { readonly do: 'send'; readonly order: number; readonly from: Owned['at'] }
  /** The laboratory (R293): a copy from the drawer written into an egg on a lamp; a trait of a pair's next clutch nudged; a twin of an animal in a pen. */
  | { readonly do: 'write'; readonly area: HeartId; readonly clutch: number; readonly egg: number; readonly what: Asked }
  | { readonly do: 'nudge'; readonly area: HeartId; readonly a: number; readonly b: number; readonly what: Asked }
  | { readonly do: 'twin'; readonly area: HeartId; readonly pen: number }
  /** A breed named: every animal of the kind that shows these is one. */
  | { readonly do: 'breed'; readonly species: SpeciesId; readonly shows: readonly Asked[]; readonly name: string; /** The name it had: it is only called anew. */ readonly was?: string }
  /** What he looks for among the eggs, told to the nurse (R393); null: every clutch is his to choose from. */
  | { readonly do: 'looks'; readonly looks: LooksFor | null }
  /** Two that lay together let rest, or no longer: by their numbers among the kin, the lower first. */
  | { readonly do: 'rest'; readonly who: readonly [number, number]; readonly on: boolean }
  /** The animal he wants, drawn and named (R292); null: none. */
  | { readonly do: 'want'; readonly want: Want | null }
  | { readonly do: 'planes' }
  /** The hotel manager's question, which the page puts, and what he is told (host.ts, R422). */
  | { readonly do: 'host'; readonly says: Parameters<typeof hostTold>[1] }
  /** The town bought out. */
  | { readonly do: 'town' }
  | TownAct
  /** R432: something for those who sit by a road. */
  | RoadAct
  /** One who was there has said so (R399). The page's own, and nobody clicks it. */
  | { readonly do: 'seenWhy'; readonly what: DeedKind }
  /** One of them has told him of the front seat (seatTold.ts, D326). The page's own too. */
  | { readonly do: 'toldSeat' }
  /** The cliffs' net (R275): a mast on a rock or off it, a pteranodon bought, sold, named or painted, a lookout set or moved. */
  | { readonly do: 'mast'; readonly area: HeartId; readonly cell: number; readonly down?: true }
  | { readonly do: 'flyer'; readonly area: HeartId }
  | { readonly do: 'dressFlyer'; readonly area: HeartId; readonly flyer: number; readonly name?: string; readonly coat?: string }
  | { readonly do: 'sellFlyer'; readonly area: HeartId; readonly flyer: number }
  | { readonly do: 'lookout'; readonly area: HeartId; readonly corner: number; readonly turn: Turn; readonly moving?: number }
  /** A step of LOAN taken from the bank, or paid back. */
  | { readonly do: 'loan'; readonly take: boolean }
  /** Yes or no to one who asks for a day (parties.ts). */
  | { readonly do: 'party'; readonly yes: boolean }
  /** And to the mason, for the stone (stone.ts). */
  | { readonly do: 'stone'; readonly yes: boolean }
  /** A day of his own named, or named anew; and called off (ownDay.ts). */
  | { readonly do: 'ownDay'; readonly asked: OwnDayAsked }
  | { readonly do: 'noOwnDay' }
  /** He sits in a ride of his own for the first time (frontSeat.ts, R405). */
  | { readonly do: 'sits' }

export type AreaRefusal =
  | FarRefusal
  | { readonly code: 'ride' | 'gate'; readonly cell: number }
  /** Why there is no such day (ownDay.ts). */
  | { readonly code: 'day'; readonly why: OwnDayRefused }
  | { readonly code: 'not-ours' }
  | { readonly code: 'not-for-sale' }
  /** Why such squares are no zone of that kind, or no more or less of one (landActs.ts); `least`: how many it wants. */
  | { readonly code: 'land'; readonly why: LandNo; readonly least?: number }
  /** A range too small, or one more than the area may have. */
  | { readonly code: 'small'; readonly least: number; readonly have: number }
  | { readonly code: 'most' }
  /** Another kind lives there. */
  | { readonly code: 'other'; readonly kind: SpeciesId }
  /** The loop is not closed, or too short. */
  | { readonly code: 'open-loop' }
  /** The bank lends no more, or nothing is owed. */
  | { readonly code: 'bank' }
  /** Hunting only where the jeeps go. */
  | { readonly code: 'no-jeeps' }
  /** Nothing on that range that this hunter takes (R425). */
  | { readonly code: 'nothing-to-eat' }
  /** Still too small to leave the yard. */
  | { readonly code: 'young' }
  /** The nursery has eggs or young ones in it; or there is one here already. */
  | { readonly code: 'lived-in' }
  | { readonly code: 'has-nursery' }
  /** It wants a pen of another size. */
  | { readonly code: 'other-size' }
  /** The laboratory is in the hatchery, and that is not ours; or its drawer has no sample of it. */
  | { readonly code: 'no-lab' }
  | { readonly code: 'no-jar' }
  /** It is not what was asked for. */
  | { readonly code: 'not-it' }
  /** No lamp is free for an egg. */
  | { readonly code: 'no-lamp' }
  /** The two cannot see each other. */
  | { readonly code: 'unseen' }
  /** Under the cliffs' net, where it may not stand; a mast off the rocks, or past the rope's reach of every other. */
  | { readonly code: 'net'; readonly cell: number }
  | { readonly code: 'rock' }
  | { readonly code: 'rope'; readonly squares: number }
  /** The net would come down over a resort or a range, or be too small for who flies in it. */
  | { readonly code: 'covers'; readonly what: 'resort' | 'range' }
  | { readonly code: 'room'; readonly room: number; readonly have: number }

export type AreaOutcome =
  | { readonly ok: true; readonly isle: Isle; readonly priceM: number; readonly laid: Laid }
  | { readonly ok: false; readonly refusal: AreaRefusal }

const no = (refusal: AreaRefusal): AreaOutcome => ({ ok: false, refusal })

/** What stood in its pen in the zoo stands in its first pen here, each where it was; what has no ground there is left out. */
function furnished(area: Area, pen: number, own: readonly Furnished[]): Area {
  const corner = cornerSpot(area.site.pens.find((p) => p.id === pen)!.corner)
  let { site } = area
  for (const { dx, dy, ...piece } of own) {
    const out = act({ ...lent({ ...area, site }), cashM: LENT_M }, { type: 'decor', take: [], put: [{ ...piece, spot: spotAt(sxOf(corner) + dx, syOf(corner) + dy) }] })
    if (out.ok) site = { ...site, decor: out.park.decor!, nextPiece: out.park.nextPiece! }
  }
  return { ...area, site }
}

/** The landing: the island as the player finds it,
 the zoo's animals in crates by the plane. */
/** The landing with what came in crates and is no animal's here. */
const landingWith = (area: Area, kept: readonly FbPiece[]): Area =>
  (kept.length ? { ...area, site: { ...area.site, crated: kept.map((p, i) => ({ ...p, id: i + 1 })), nextPiece: kept.length + 1 } } : area)
export function landIsle(seed: number, zoo: ZooLeft): Isle {
  let bred = NO_BRED
  const crates = zoo.crates.map((c, i) => {
    const genes = genesOf(c, seed, c.name), k = enrolled(bred, { name: c.name, species: c.species, genes, of: null, born: 0 })
    bred = k.bred
    return { key: i + 1, species: c.species, name: c.name, zoo: true as const, ...(c.coat ? { coat: c.coat } : {}), genes, who: k.who, ...(c.care ? { care: c.care } : {}), ...theirs(c), ...(c.own ? { own: c.own } : {}), ...(c.strong ? { strong: true as const } : {}) }
  })
  return asksNow({
    seed, day: 0, cashM: landedM(zoo.cashM, zoo.councilM), loanM: 0, guests: 0, planes: 0, town: false,
    areas: [landingWith(theLanding(seed), zoo.kept ?? [])], ...(zoo.garden?.length ? { brought: zoo.garden } : {}), ...(zoo.asked?.length ? { asked: zoo.asked } : {}),
    crates, nextCrate: crates.length + 1, ...(zoo.given?.length ? { given: givenHere(zoo.given, crates) } : {}), ...(zoo.gondola ? { gondola: zoo.gondola } : {}), ...(zoo.drawings ? { drawings: zoo.drawings.map((d) => ({ ...d, zoo: true as const })) } : {}), ...((g) => (g.length ? { gone: g } : {}))(goneInZoo(zoo)),
    letter: { open: 0, by: LETTERS[0]!.days, late: false, decided: [] },
    wishes: { landing: 0 }, asks: {}, since: zoo.month ?? 0, nights: [], shut: [], talk: null, met: zoo.met ?? [], outs: 0, lastOut: null, lastOver: 0, big: null, bred,
  })
}

/** The most the bank lends now: more for each letter met, and for each number of guests there have been that the first four letters used to ask. */
export function loanMostM(isle: Isle): number {
  const most = mostEver(isle)
  return LOAN.mostM[Math.min(LOAN.mostM.length - 1, Math.max(isle.letter.decided.filter((d) => d.how !== 'missed').length, LOAN.guests.filter((n) => most >= n).length))]!
}

/** What the bank would lend for a price that is more than he has, $M, by its own steps; null where he can pay it, or it does not lend so much. */
export function lendsM(isle: Isle, priceM: number): number | null {
  const m = Math.ceil((priceM - isle.cashM) / LOAN.stepM - 1e-9) * LOAN.stepM
  return m > 0 && isle.loanM + m <= loanMostM(isle) ? m : null
}

/** What a lot costs: the egg's price a head. */
export const lotPriceM = (kind: PreyKind | HunterKind): number => LOTS.find((l) => l.kind === kind)!.heads * (isHunterKind(kind) ? HUNTER[kind].eggM : PREY[kind].eggM)

/** What an animal costs now, and a resort: dearer for each the island has (DEARER). */
export const animalPriceM = (isle: Isle, species: SpeciesId): number =>
  Math.round(FB_SPECIES[species].priceM * (1 + DEARER.animal * (isle.areas.reduce((n, a) => n + a.site.pens.filter((p) => p.species === species).length, 0) + isle.crates.filter((c) => c.species === species).length)))
export const resortPriceM = (isle: Isle): number => RESORT.priceM + DEARER.resortM * isle.areas.reduce((n, a) => n + a.resorts.filter((r) => !r.given).length, 0)

/** What the next pteranodon costs: dearer for each there is (NET.flyerDearer). */
export const flyerPriceM = (isle: Isle): number => Math.round(NET.flyerM * (1 + NET.flyerDearer * isle.areas.reduce((n, a) => n + (a.sky?.flyers.length ?? 0), 0)))

const NO_CASH = (priceM: number, cashM: number): AreaRefusal => ({ code: 'cash', priceM, cashM })

/** The one of a kind that is for sale, bought: who it is, by a name no other on the island wears, and what is known of breeding with it among ours. */
function newcomer(isle: Isle, species: SpeciesId, from: number): { readonly who: Mover; readonly bred: Isle['bred'] } {
  const genes = forSale(isle, species), name = freeName(namesWorn(isle), isle.seed + from), coat = bornCoat(genes)
  const k = enrolled(isle.bred, { name, species, genes, of: null, born: isle.day + 1 })
  const { asked } = isle.bred, found = asked?.species === species && isle.day >= asked.on
  return { who: { species, name, genes, who: k.who, ...(coat ? { coat } : {}) }, bred: { ...k.bred, asked: found ? null : asked, bought: { ...isle.bred.bought, [species]: (isle.bred.bought[species] ?? 0) + 1 } } }
}

/** The island with one more area; whoever came with it is named as no other on the island is. */
function withNew(isle: Isle, got: Area): Isle {
  const worn = namesWorn(isle)
  let { bred } = isle, area = got
  area = { ...area, site: { ...area.site, pens: area.site.pens.map((p, i) => {
    const name = freeName(worn, isle.seed + i * 7 + 11), genes = genesOf(p, isle.seed, `${area.id}:${p.id}`), k = enrolled(bred, { name, species: p.species, genes, of: null, born: isle.day })
    worn.add(name)
    bred = k.bred
    return { ...p, name, genes, who: k.who }
  }) } }
  if (area.sky) area = { ...area, sky: { ...area.sky, flyers: area.sky.flyers.map((f, i) => { const name = freeName(worn, isle.seed + i * 5 + 17); worn.add(name); return { ...f, name } }) } }
  return { ...isle, bred, areas: [...isle.areas, area], wishes: { ...isle.wishes, [area.id]: 0 } }
}

/** `tick`: the island's clock, for what can be done until an hour of the day; without it, the day's dawn. */
export function areaAct(isle: Isle, a: AreaAct, tick = isle.day * DAY_TICKS): AreaOutcome {
  const out = acted(isle, a, tick)
  if (!out.ok || a.do === 'far' || (isle.far === undefined && out.isle.far === undefined)) return out
  // Every zone knows of the lines from zone to zone as they are now; and what was last done to one can be taken back until anything else is done.
  const next = tellsAnew(isle, out.isle) ? derived(out.isle) : out.isle, { farBack, ...rest } = next
  return next === out.isle && (farBack === undefined || next.areas === isle.areas) ? out : { ...out, isle: next.areas === isle.areas ? next : rest }
}
function acted(isle: Isle, a: AreaAct, tick: number): AreaOutcome {
  const pay = (next: Isle, priceM: number, laid: Laid = noneLaid): AreaOutcome =>
    priceM > isle.cashM + 1e-9 && priceM > 0 ? no(NO_CASH(priceM, isle.cashM)) : { ok: true, isle: { ...next, cashM: isle.cashM - priceM }, priceM, laid }
  if (a.do === 'loan') {
    if (a.take ? isle.loanM + LOAN.stepM > loanMostM(isle) : isle.loanM < LOAN.stepM) return no({ code: 'bank' })
    return pay({ ...isle, loanM: isle.loanM + (a.take ? LOAN.stepM : -LOAN.stepM) }, a.take ? -LOAN.stepM : LOAN.stepM)
  }
  if (a.do === 'ownDay') {
    const why = ownDayRefused(isle, tick, a.asked)
    return why ? no({ code: 'day', why }) : pay(ownDayNamed(isle, a.asked), ownDayM(isle, a.asked) - (ownDayAhead(isle)?.paidM ?? 0))
  }
  if (a.do === 'sits') return isle.sat === undefined && isle.big?.came != null ? pay({ ...isle, sat: isle.day }, 0) : no({ code: 'same' })
  if (a.do === 'noOwnDay') return ownDayOpen(isle, tick) ? pay(ownDayOff(isle), -ownDayAhead(isle)!.paidM) : no({ code: 'same' })
  if (a.do === 'stone') { const next = stoneAnswered(isle, a.yes); return next ? pay(next, 0) : no({ code: 'same' }) }
  if (a.do === 'party') { const next = answered(isle, a.yes); return next ? pay(next, 0) : no({ code: 'same' }) }
  if (a.do === 'planes') {
    const next = PLANES.bigger[isle.planes]
    return next ? pay(withPlanes(isle), next.priceM) : no({ code: 'most' })
  }
  if (a.do === 'host') { const next = hostTold(isle, a.says); return next ? pay(next, 0) : no({ code: 'same' }) }
  if (a.do === 'send') return send(isle, a, pay)
  if (a.do === 'noOrder') return isle.bred.orders.some((o) => o.key === a.order) ? pay({ ...isle, bred: { ...isle.bred, orders: isle.bred.orders.filter((o) => o.key !== a.order) } }, 0) : no({ code: 'unknown', id: a.order })
  if (a.do === 'ask') {
    if (!ofItsKind(a.species, a.what[0]).includes(a.what[1]) || a.what[0] === 'coat') return no({ code: 'not-for-sale' })
    const { asked } = isle.bred
    if (asked && asked.species === a.species && asked.what[1] === a.what[1]) return no({ code: 'same' })
    return pay({ ...isle, bred: { ...isle.bred, asked: { species: a.species, what: a.what, on: isle.day + MARKET.askDays } } }, MARKET.askM)
  }
  if (a.do === 'sellCrate') {
    const c = isle.crates.find((x) => x.key === a.crate)
    return c ? pay({ ...isle, crates: isle.crates.filter((x) => x !== c) }, -crateSellsM(c)) : no({ code: 'unknown', id: a.crate })
  }
  if (a.do === 'fetch') {
    const l = isle.lost?.find((x) => x.key === a.lost)
    if (!l || !l.seen) return no({ code: 'unknown', id: a.lost })
    if (l.sent !== null) return no({ code: 'same' })
    return pay({ ...isle, lost: isle.lost!.map((x) => (x === l ? { ...l, sent: isle.day + 1 } : x)) }, fetchM(l.animal.species))
  }
  if (a.do === 'rehouse') {
    const key = isle.nextCrate, crated = a.from === a.area ? null : areaAct({ ...isle, cashM: LENT_M }, { do: 'crate', area: a.from, pen: a.pen }, tick)
    if (!crated) return no({ code: 'same' })
    if (!crated.ok) return crated
    const out = areaAct({ ...crated.isle, cashM: LENT_M }, { do: 'uncrate', area: a.area, crate: key, corner: a.corner, turn: a.turn, ...servedAs(a) }, tick)
    // One opening of one crate: it is packed and unpacked in the same hour.
    return out.ok ? pay({ ...out.isle, cashM: isle.cashM }, crated.priceM + out.priceM - MOVE_IN.crateM, out.laid) : out
  }
  if (a.do === 'carry') {
    const key = isle.nextCrate, crated = areaAct({ ...isle, cashM: LENT_M }, { do: 'crate', area: a.from, pen: a.pen }, tick)
    if (!crated.ok) return crated
    const out = areaAct({ ...crated.isle, cashM: LENT_M }, 'range' in a.into ? { do: 'found', area: a.area, range: a.into.range, crate: key } : { do: 'swap', area: a.area, pen: a.into.empty, from: { kind: 'crate', key } }, tick)
    return out.ok ? pay({ ...out.isle, cashM: isle.cashM }, crated.priceM + out.priceM - ('range' in a.into ? 0 : MOVE_IN.crateM), out.laid) : out
  }
  if (a.do === 'replant') {
    const piece = areaOf(isle, a.from)?.site.decor?.find((p) => p.id === a.piece)
    if (a.from === a.area) return no({ code: 'same' })
    if (!piece || isBound(piece)) return no({ code: 'unknown', id: a.piece })
    const up = areaAct({ ...isle, cashM: LENT_M }, { do: 'site', area: a.from, action: { type: 'decor', put: [], take: [a.piece] } })
    if (!up.ok) return up
    const out = areaAct({ ...up.isle, cashM: LENT_M }, { do: 'site', area: a.area, action: { type: 'decor', put: [a.put], take: [] } })
    return out.ok ? pay({ ...out.isle, cashM: isle.cashM }, up.priceM + out.priceM, out.laid) : out
  }
  if (a.do === 'breed') {
    const name = goodName(a.name, BREED.nameMax)
    if (!name || !a.shows.length || isle.bred.breeds.some((b) => b.name === name)) return no({ code: 'name' })
    if (a.was !== undefined) return isle.bred.breeds.some((b) => b.name === a.was) ? pay({ ...isle, bred: { ...isle.bred, breeds: isle.bred.breeds.map((b) => (b.name === a.was ? { ...b, name } : b)) } }, 0) : no({ code: 'name' })
    return pay({ ...isle, bred: { ...isle.bred, breeds: [...isle.bred.breeds, { name, species: a.species, shows: a.shows }] } }, 0)
  }
  if (a.do === 'looks') return pay({ ...isle, bred: { ...isle.bred, looks: a.looks } }, 0)
  if (a.do === 'rest') {
    for (const x of isle.areas) {
      const kin = (id: number): number => x.site.pens.find((p) => p.id === id)?.who ?? -1, is = (c: Courting): boolean => { const [p, q] = coupleOf(kin(c.a), kin(c.b)); return p === a.who[0] && q === a.who[1] }
      const c = x.brood?.courting.find(is)
      if (!c) continue
      // To lay again in a full yard, where others rest by themselves, is said for these two (hatchery.ts restsNow).
      const full = yardFull(x), { rests: _, lays: _l, ...rest } = c, now: Courting = a.on ? { ...rest, rests: true } : full ? { ...rest, lays: true } : rest
      if (a.on ? c.rests : !c.rests && (!full || c.lays)) return no({ code: 'same' })
      return pay(withArea(isle, { ...x, brood: { ...x.brood!, courting: x.brood!.courting.map((o) => (o === c ? now : o)) } }), 0)
    }
    return no({ code: 'same' })
  }
  if (a.do === 'want') {
    const name = a.want && goodName(a.want.name)
    if (a.want && !name) return no({ code: 'name' })
    // One he pins he looks for, whatever he told the nurse before.
    const { looks } = isle.bred
    return pay({ ...isle, bred: { ...isle.bred, ...(looks && a.want ? { looks: { ...looks, drawn: true } } : {}), want: a.want && { ...a.want, name: name! } } }, 0)
  }
  if (a.do === 'town') return isle.town ? no({ code: 'same' }) : pay({ ...isle, town: true }, TOWN.priceM)
  if (a.do === 'storm') { const storms = stormShut(isle.storms, a.shut, tick); return storms ? pay({ ...isle, storms }, 0) : no({ code: 'same' }) }
  if (a.do === 'seenWhy') { const said = saidWhy(isle, a.what); return said ? pay(said, 0) : no({ code: 'same' }) }
  if (a.do === 'toldSeat') { const said = seatSaid(isle); return said ? pay(said, 0) : no({ code: 'same' }) }
  if (a.do === 'byRoad') { const set = roadAfter(isle, a); return set ? pay(set.isle, set.priceM) : no({ code: 'same' }) }
  if (a.do === 'ourTown') { const townIs = townAfter(isle, a); return townIs ? pay({ ...isle, townIs }, 0) : no({ code: 'same' }) }
  if (a.do === 'far') { const out = farDone(isle, a); return out.ok ? pay(out.isle, out.priceM, out.laid) : no(out.refusal) }
  if (a.do === 'zone') { const out = zoneFrom(isle, a); return 'why' in out ? no({ code: 'land', ...out }) : pay(joined(withNew(isle, out.area), out.area.id), out.priceM) }
  if (a.do === 'moreLand' || a.do === 'lessLand' || a.do === 'nameZone') {
    const was = areaOf(isle, a.area)
    if (!was) return no({ code: 'not-ours' })
    if (a.do === 'nameZone') { const name = goodName(a.name, ZONE_NAME); return name === null ? no({ code: 'name' }) : name === was.name ? no({ code: 'same' }) : pay(withArea(isle, { ...was, name }), 0) }
    if (a.do === 'moreLand') { const out = withMore(isle, was, a.squares); return 'why' in out ? no({ code: 'land', ...out }) : pay(joined(withArea(isle, out.area), a.area), out.priceM) }
    const out = withLess(isle, was, a.squares)
    return 'why' in out ? no({ code: 'land', ...out }) : pay(out.area === null ? withoutZone(farOff(isle, a.area).isle, a.area) : withArea(isle, out.area), -out.backM)
  }
  const area = areaOf(isle, a.area)
  if (!area) return no({ code: 'not-ours' })
  const done = (next: Area, priceM: number, laid?: Laid): AreaOutcome => {
    // A house of the area's own under a standing gondola or a coaster, as one of the zoo's (lineAct.ts linesClear).
    const struck = (next.site.lines?.length || next.site.farLines?.length ? linesClear(lent(next), lent(area)) : null) ?? (next.site.coasters?.length ? coastersClear(lent(next), lent(area)) : null)
    if (struck) return no(struck)
    // What stood where it is laid gives way, as under one of the zoo's (pieces.ts settled).
    const { site } = next, left = settled({ ...site, day: isle.day })
    return pay(withArea(isle, left.decor && left.decor !== site.decor ? { ...next, site: { ...site, decor: left.decor, ...(left.crated ? { crated: left.crated } : {}) } } : next), priceM - left.backM, laid)
  }
  switch (a.do) {
    case 'site': {
      // Whoever did not come back from the night looks after nobody (R410).
      if (a.action.type === 'carer' && !carersHere(isle).includes(a.action.who)) return no({ code: 'unknown', id: a.action.id })
      if ('id' in a.action && a.action.id !== null && looseBy(area, a.action.id)) return dressed(isle, area, a.action, pay)
      // What he keeps on paper is the island's, whichever area he looks at.
      if (a.action.type === 'coaster') {
        const out = onSite({ ...area, site: { ...area.site, ...(isle.drawings ? { drawings: isle.drawings } : {}) } }, a.action, isle.day)
        if (!out.ok) return no(out.refusal)
        const { drawings, ...site } = out.area.site
        return pay({ ...withArea(isle, { ...out.area, site }), ...(drawings ? { drawings } : {}) }, out.priceM, out.laid)
      }
      if (a.action.type === 'decor') {
        // The zoo's garden is the whole island's, and so is the stone while it waits (R420, R390).
        const stone = a.action.put.some((p) => p.crate === STONE_BOX), site = withBrought(isle, area.site)
        const out = onSite({ ...area, site: stone ? withStone(isle, site) : site }, a.action, isle.day)
        if (!out.ok) return no(out.refusal)
        if (!stone) return done(out.area, out.priceM, out.laid)
        const set = stoneStands(isle, out.area.site)
        return pay(withArea(set.isle, { ...out.area, site: set.site }), out.priceM, out.laid)
      }
      // The first gondola on the island hangs the cabins that came over from the zoo, in their colours, by their name (R288).
      const crate = isle.gondola, first = crate && a.action.type === 'line' && a.action.do === 'lay' && a.action.id === null && !isle.far?.length && !isle.areas.some((q) => q.site.lines?.length)
      const action = first ? { ...a.action, set: { ...fromCrate(crate), ...(a.action as Extract<LineAction, { do: 'lay' }>).set } } as LineAction : a.action
      // The next of its kind for sale is somebody already (bred.ts): it brings what it was born with, and its pen is as large as it needs.
      const genes = action.type === 'pen' ? forSale(isle, action.species) : undefined
      const out = onSite(area, action.type === 'pen' ? { ...action, genes: genes! } : action, isle.day)
      if (!out.ok) return no(out.refusal)
      if (action.type === 'pen') {
        const id = area.site.nextId, { who, bred } = newcomer(isle, action.species, id * 3 + a.area.length)
        const next = { ...out.area, site: { ...out.area.site, pens: out.area.site.pens.map((p) => (p.id === id ? { ...p, name: who.name, who: who.who!, ...(who.coat ? { coat: who.coat } : {}) } : p)) } }
        return pay({ ...withArea(isle, next), bred }, out.priceM + animalPriceM(isle, action.species) - FB_SPECIES[action.species].priceM, out.laid)
      }
      // Those who rode in them at home come for them (R358).
      if (first) return pay(withArea(isle, { ...out.area, site: { ...out.area.site, lines: out.area.site.lines!.map((l) => (l.id === area.site.nextId ? { ...l, zoo: true as const } : l)) } }), out.priceM, out.laid)
      // Open, they are hung for good.
      if (crate && action.type === 'line' && action.do === 'set' && action.set.open) { const { gondola: _hung, ...rest } = isle; return pay({ ...withArea(rest, out.area) }, out.priceM, out.laid) }
      const was = 'id' in action ? area.site.pens.find((p) => p.id === action.id) : undefined
      if (action.type === 'rename' && was) return pay({ ...withArea(isle, out.area), bred: renamed(isle.bred, was.who, action.name.trim()) }, 0)
      // A fence that is taken down, or whose animal is sold, brings back what it cost; a stout one sells for more.
      if (action.type === 'fence' && was) return done(out.area, fenceM(action.fence) - fenceM(was.fence))
      // One that is taken back costs what it brought, and its name is worn again.
      const again = action.type === 'unsell' ? lastSold({ sold: area.site.sold, day: isle.day })?.pen : undefined
      // Its fence stands yet where its place does, and nobody writes of one that did not go.
      const stood = again && emptyOf(area.site, again.id), wrote = stood ? isle.given?.findLastIndex((g) => !g.came && g.name === again.name && g.kind === stood.empty.to?.kind) ?? -1 : -1
      if (stood) return pay({ ...withArea(isle, out.area), ...(wrote >= 0 ? { given: isle.given!.filter((_, i) => i !== wrote) } : {}), ...(isle.gone ? { gone: isle.gone.filter((n) => n !== again!.name) } : {}) }, out.priceM * statsOf(again!.species, again!.genes, isHunter(again!.species)).sells, out.laid)
      if (again) return pay({ ...withArea(isle, out.area), ...(isle.gone ? { gone: isle.gone.filter((n) => n !== again.name) } : {}) }, out.priceM * statsOf(again.species, again.genes, isHunter(again.species)).sells + fenceM(again.fence), out.laid)
      if (action.type === 'sell' && was && action.to && emptyOf(out.area.site, was.id)) return pay(goneFrom(withArea(isle, out.area), was, action.to), out.priceM * statsOf(was.species, was.genes, isHunter(was.species)).sells, out.laid)
      return done(out.area, action.type === 'sell' && was ? out.priceM * statsOf(was.species, was.genes, isHunter(was.species)).sells - fenceM(was.fence) : out.priceM, out.laid)
    }
    case 'uncrate': {
      const crate = isle.crates.find((c) => c.key === a.crate)
      if (!crate) return no({ code: 'unknown', id: a.crate })
      // A fence that was paid for round its last pen stands round this one.
      const fence = crate.fence ?? 'wire'
      const out = onSite(area, { type: 'pen', species: crate.species, corner: a.corner, turn: a.turn, fence, ...(crate.genes ? { genes: crate.genes } : {}), ...servedAs(a) }, isle.day)
      if (!out.ok) return no(out.refusal)
      const id = area.site.nextId
      const next: Area = { ...out.area, site: { ...out.area.site, pens: out.area.site.pens.map((p) => (p.id === id ? { ...p, name: crate.name, ...(crate.coat ? { coat: crate.coat } : {}), ...(crate.who === undefined ? {} : { who: crate.who }), ...(crate.zoo ? { zoo: true as const } : {}), ...theirs(crate) } : p)), ...(crate.care ? { attention: { ...out.area.site.attention, [id]: crate.care } } : {}) } }
      // Its animal is ours already: only the pen's ways and the crate's opening are paid for.
      const priceM = out.priceM - FB_SPECIES[crate.species].priceM - fenceM(fence) + MOVE_IN.crateM
      const placed = withArea(countedAway(isle, crate, a.area), next)
      const stands = crate.own ? withArea(placed, furnished(areaOf(placed, a.area)!, id, crate.own)) : placed
      return pay({ ...withItsUnrest(stands, a.area, id, crate.unrest, tick), crates: isle.crates.filter((c) => c.key !== crate.key) }, priceM, out.laid)
    }
    case 'crate': {
      const pen = area.site.pens.find((p) => p.id === a.pen)
      if (!pen) return no({ code: 'unknown', id: a.pen })
      const out = onSite(area, { type: 'sell', id: pen.id }, isle.day)
      if (!out.ok) return no(out.refusal)
      const unrest = itsUnrest(isle, area.id, pen.id, tick)
      const crate: Crate = { key: isle.nextCrate, ...animalIn(area, pen), ...(unrest ? { unrest } : {}), ...(area.id === 'landing' ? {} : { at: area.id }) }
      return pay({ ...withItsUnrest(withArea(isle, out.area), area.id, pen.id, null, tick), crates: [...isle.crates, crate], nextCrate: isle.nextCrate + 1 }, MOVE_IN.crateM)
    }
    case 'swap': {
      const was = area.site.pens.find((p) => p.id === a.pen), stands = emptyOf(area.site, a.pen), { from } = a
      const y = from.kind === 'young' ? areaOf(isle, from.area)?.brood?.young.find((q) => q.key === from.key) : isle.crates.find((q) => q.key === from.key)
      if (!y || (!stands && y.species !== was?.species)) return no({ code: 'unknown', id: a.pen })
      if ('days' in y && !isGrown(y)) return no({ code: 'young' })
      // A pen is as large as its animal needs: one smaller all over, or no longer so, wants a pen of its own.
      if (!fitsIn(stands?.empty.pen ?? was!, y)) return no({ code: 'other-size' })
      const comes = (next: Isle): Isle => withItsUnrest(next, a.area, a.pen, 'unrest' in y ? y.unrest : null, tick)
      const gone = (next: Isle): Isle => comes(from.kind === 'young' ? withArea(next,{ ...areaOf(next, from.area)!, brood: { ...areaOf(next, from.area)!.brood!, young: areaOf(next, from.area)!.brood!.young.filter((q) => q.key !== from.key) } }) : { ...next, crates: next.crates.filter((q) => q.key !== from.key) })
      if (stands) { const m = movedIn(area, stands, y, isle.day); return pay(gone(withArea(isle, m.area)), MOVE_IN.crateM - m.backM) }
      // The fence stays with the pen; whoever comes with a better one brings it.
      const now = housed(was!, y, isle.day), { [was!.id]: _care, ...attention } = area.site.attention, mine = 'care' in y ? y.care : undefined
      const next = gone(withArea(isle, { ...area, site: { ...area.site, attention: mine ? { ...attention, [was!.id]: mine } : attention, pens: area.site.pens.map((p) => (p === was ? now.pen : p)) } }))
      const { fence: _fence, ...animal } = animalIn(area, was!), unrest = itsUnrest(isle, a.area, was!.id, tick)
      // It leaves without it, and is offered the like where it is set down (day-4, D224: MOSS stood behind bare wire again).
      const crate: Crate = { key: isle.nextCrate, ...animal, ...(unrest ? { unrest } : {}), ...(was!.fence === 'electric' && now.pen.fence === 'electric' ? { strong: true as const } : {}), ...(area.id === 'landing' ? {} : { at: area.id }) }
      return pay({ ...next, crates: [...next.crates, crate], nextCrate: isle.nextCrate + 1 }, MOVE_IN.crateM - now.backM)
    }
    case 'refill': {
      const stands = emptyOf(area.site, a.pen), genes = forSale(isle, a.species)
      if (!stands) return no({ code: 'unknown', id: a.pen })
      if (!fitsIn(stands.empty.pen, { species: a.species, genes })) return no({ code: 'other-size' })
      const n = newcomer(isle, a.species, area.site.nextId * 3 + a.area.length)
      return pay({ ...withItsUnrest(withArea(isle, movedIn(area, stands, n.who, isle.day).area), a.area, a.pen, null, tick), bred: n.bred }, animalPriceM(isle, a.species))
    }
    case 'young': {
      const y = area.brood?.young.find((q) => q.key === a.key)
      if (!y) return no({ code: 'unknown', id: a.key })
      if (typeof a.to === 'object') {
        const to = a.to
        if ('name' in to) { const name = goodName(to.name); return name ? pay({ ...withArea(isle, withYoung(area, y.key, (q) => ({ ...q, name, named: true as const }))!), bred: renamed(isle.bred, y.who, name) }, 0) : no({ code: 'name' }) }
        return to.coat === (y.coat ?? '') ? no({ code: 'same' }) : done(withYoung(area, y.key, (q) => ({ ...q, coat: to.coat }))!, 0)
      }
      if (!isGrown(y)) return no({ code: 'young' })
      const brood = area.brood!, left = { ...brood, young: brood.young.filter((q) => q !== y) }
      if (a.to === 'sell') return done({ ...area, brood: { ...left, sold: [...brood.sold, { species: y.species, days: 0 }] } }, -youngPriceM(brood, y.species, y.genes))
      const crate = { key: isle.nextCrate, species: y.species, name: y.name, ...(y.coat ? { coat: y.coat } : {}), genes: y.genes, who: y.who, at: area.id, raised: true as const, ...(y.knows ? { knows: true as const } : {}), ...(y.named ? { care: { named: 1, painted: 0, moved: 0, looked: 0, tower: 0 } } : {}) }
      return pay({ ...withArea(isle, { ...area, brood: left }), crates: [...isle.crates, crate], nextCrate: isle.nextCrate + 1 }, 0)
    }
    case 'nursery': return nursery(area, a, done)
    case 'pair': {
      const { brood } = area, read = readIsle(isle).areas.find((q) => q.area.id === a.area)!.brood
      const p = area.site.pens.find((q) => q.id === a.a), q = area.site.pens.find((x) => x.id === a.b)
      if (!brood || !read || !p || !q || p === q || p.species !== q.species) return no({ code: 'unknown', id: a.b })
      if (!mayPair(area, p, q)) return no({ code: 'unseen' })
      if (read.pairs.some((x) => x.pens.includes(p.id) && x.pens.includes(q.id))) return no({ code: 'same' })
      const left = brood.courting.filter((c) => ![c.a, c.b].some((id) => id === p.id || id === q.id))
      return done({ ...area, brood: { ...brood, courting: [{ a: Math.min(p.id, q.id), b: Math.max(p.id, q.id), days: HATCHERY.soonDays }, ...left] } }, 0)
    }
    case 'egg': {
      const c = area.brood?.clutches.find((x) => x.key === a.clutch)
      if (!c || !c.eggs[a.egg]) return no({ code: 'unknown', id: a.clutch })
      if (c.settled) return no({ code: 'same' })
      // A click on one already kept lets it go again.
      const kept = c.kept.includes(a.egg) ? c.kept.filter((i) => i !== a.egg) : [...c.kept, a.egg], full = kept.length >= c.keep
      const s = full ? settledWith(c, kept) : { clutch: { ...c, kept }, paidM: 0 }
      return done({ ...area, brood: { ...area.brood!, clutches: area.brood!.clutches.map((x) => (x === c ? s.clutch : x)) } }, -s.paidM)
    }
    case 'hatch': {
      const c = area.brood?.clutches.find((x) => x.key === a.clutch)
      if (!c) return no({ code: 'unknown', id: a.clutch })
      if (c.now) return no({ code: 'same' })
      return done({ ...area, brood: { ...area.brood!, clutches: area.brood!.clutches.map((x) => (x === c ? { ...c, now: true } : x)) } }, 0)
    }
    case 'write': {
      const c = area.brood?.clutches.find((x) => x.key === a.clutch), e = c?.eggs[a.egg]
      if (!c || !e) return no({ code: 'unknown', id: a.clutch })
      if (!hasLab(isle)) return no({ code: 'no-lab' })
      if (!hasJar(isle.bred, a.what)) return no({ code: 'no-jar' })
      if (e.wrote || written(e.genes, a.what) === e.genes) return no({ code: 'same' })
      // It lies longer for it, and the rest of its clutch with it.
      const eggs = c.eggs.map((x) => (x === e ? writeEgg(isle.seed, c, e, a.what) : x))
      return done({ ...area, brood: { ...area.brood!, clutches: area.brood!.clutches.map((x) => (x === c ? { ...c, eggs, needs: Math.max(c.needs, c.days) + LAB.writeDays } : x)) } }, writeM(c.species, a.what))
    }
    case 'nudge': {
      const { brood } = area, read = readIsle(isle).areas.find((q) => q.area.id === a.area)!.brood
      const p = read?.pairs.find((x) => x.pens.includes(a.a) && x.pens.includes(a.b)), of = [a.a, a.b].map((id) => givesOf(area.site.pens.find((x) => x.id === id) ?? {})) as [Genes, Genes]
      if (!brood || !read || !p) return no({ code: 'unknown', id: a.a })
      if (!hasLab(isle)) return no({ code: 'no-lab' })
      if (!mayNudge(...of, [a.what[0]]).some((w) => w[1] === a.what[1])) return no({ code: 'no-jar' })
      const was = brood.courting.find((c) => c.a === p.pens[0] && c.b === p.pens[1])
      if (was?.nudge) return no({ code: 'same' })
      const now = { a: p.pens[0], b: p.pens[1], days: was?.days ?? HATCHERY.soonDays, nudge: a.what }
      return done({ ...area, brood: { ...brood, courting: was ? brood.courting.map((c) => (c === was ? now : c)) : [...brood.courting, now] } }, LAB.nudgeM)
    }
    case 'twin': {
      const { brood } = area, p = area.site.pens.find((x) => x.id === a.pen), read = readIsle(isle).areas.find((q) => q.area.id === a.area)!.brood
      if (!p) return no({ code: 'unknown', id: a.pen })
      if (!hasLab(isle)) return no({ code: 'no-lab' })
      if (!brood || !read || brood.clutches.length >= read.holds.lamps) return no({ code: 'no-lamp' })
      const c = { key: brood.next, species: p.species, parents: [p.name, p.name] as const, of: [p.who ?? 0, p.who ?? 0] as const, eggs: [{ genes: p.genes ?? {} }], keep: 1, kept: [0], settled: true, days: 0, needs: LAB.twinDays }
      return done({ ...area, brood: { ...brood, clutches: [...brood.clutches, c], next: brood.next + 1 } }, twinM(p.species))
    }
    case 'resort': {
      const out = resort(area, a, resortPriceM(isle), freeResortName(isle), done)
      if (!out.ok || a.moving !== undefined) return out
      // With the seats it needs in the same click, where the hotel manager sees to them (R422).
      const seated = withSeats(out.isle)
      return seated.priceM ? pay(seated.isle, out.priceM + seated.priceM, out.laid) : out
    }
    case 'spotters': {
      const was = area.resorts.find((r) => r.id === a.resort)
      if (!was) return no({ code: 'unknown', id: a.resort })
      if ((was.spotters === true) === a.on) return no({ code: 'same' })
      const { spotters: _, ...plain } = was
      return done({ ...area, resorts: area.resorts.map((r) => (r === was ? (a.on ? { ...plain, spotters: true as const } : plain) : r)) }, 0)
    }
    case 'nameHouse': {
      const named = houseNamed(area, a.resort, a.name)
      return named ? done(named, 0) : no({ code: a.name.trim() ? 'same' : 'name' })
    }
    case 'mast': return mast(area, a, done)
    case 'lookout': return lookout(area, a, done)
    case 'flyer': {
      if (!area.sky) return no({ code: 'unknown', id: -1 })
      const room = roomOf(area.sky.masts), have = area.sky.flyers.length
      if (have >= room) return no({ code: 'room', room, have })
      const flyer: Flyer = { id: area.site.nextId, name: freeName(namesWorn(isle), isle.seed + area.site.nextId * 3) }
      return done({ ...area, site: { ...area.site, nextId: area.site.nextId + 1 }, sky: { ...area.sky, flyers: [...area.sky.flyers, flyer] } }, flyerPriceM(isle))
    }
    case 'dressFlyer': {
      const was = area.sky?.flyers.find((f) => f.id === a.flyer)
      if (!was) return no({ code: 'unknown', id: a.flyer })
      // A name as the zoo takes one (frontback/actions.ts): its letters, cut to what a sign holds.
      const name = a.name?.trim().slice(0, NAME_MAX).trim() || was.name, coat = a.coat ?? was.coat
      if (name === was.name && coat === was.coat) return no({ code: 'same' })
      return done({ ...area, sky: { ...area.sky!, flyers: area.sky!.flyers.map((f) => (f.id === was.id ? { ...f, name, ...(coat ? { coat } : {}) } : f)) } }, 0)
    }
    case 'sellFlyer': {
      if (!area.sky?.flyers.some((f) => f.id === a.flyer)) return no({ code: 'unknown', id: a.flyer })
      return done({ ...area, sky: { ...area.sky, flyers: area.sky.flyers.filter((f) => f.id !== a.flyer) } }, -NET.flyerM * NET.flyerBack)
    }
    case 'pullDown': {
      const stands = emptyOf(area.site, a.resort)
      if (stands) {
        // An empty pen taken down: its fence and its furniture bring back what they do.
        const draft = siteDraft(area)
        dropGround(draft, stands.id)
        return done({ ...area, site: fromDraft(area, draft) }, -fenceM(stands.empty.pen.fence))
      }
      const deck =area.sky?.lookouts.find((l) => l.id === a.resort)
      if (deck) {
        const draft = siteDraft(area)
        dropGround(draft, deck.id)
        return done({ ...area, site: fromDraft(area, draft), sky: { ...area.sky!, lookouts: area.sky!.lookouts.filter((l) => l.id !== deck.id) } }, -NET.lookoutM / 2)
      }
      if (area.nursery?.id === a.resort) {
        if (area.brood && (area.brood.clutches.length || area.brood.young.length)) return no({ code: 'lived-in' })
        const draft = siteDraft(area), { nursery: _gone, brood: _empty, ...rest } = area
        dropGround(draft, a.resort)
        return done({ ...rest, site: fromDraft(area, draft) }, -NURSERY.priceM * NURSERY.back)
      }
      const r = area.resorts.find((x) => x.id === a.resort)
      if (!r) return no({ code: 'unknown', id: a.resort })
      if (r.given) return no({ code: 'fixed' })
      const draft = siteDraft(area)
      dropGround(draft, r.id)
      return done({ ...area, site: fromDraft(area, draft), resorts: area.resorts.filter((x) => x.id !== r.id) }, -RESORT.priceM / 2)
    }
    case 'range': return fence(area, a, done)
    case 'openUp': {
      const r = area.ranges.find((x) => x.id === a.range)
      if (!r) return no({ code: 'unknown', id: a.range })
      const draft = siteDraft(area)
      dropGround(draft, r.id)
      // Whoever has a name goes into its crate, for nothing (R425); the rest are sold.
      const back = (r.prey ? namelessIn(r, 'prey') * PREY[r.prey.kind].eggM : 0) + (r.pack ? namelessIn(r, 'pack') * HUNTER[r.pack.kind].eggM : 0)
      const out = done({ ...area, site: fromDraft(area, draft), ranges: area.ranges.filter((x) => x.id !== r.id) }, -back / 2)
      return out.ok ? { ...out, isle: allHome(out.isle, area, r) } : out
    }
    case 'lot': {
      const r = area.ranges.find((x) => x.id === a.range)
      if (!r) return no({ code: 'unknown', id: a.range })
      const what = isHunterKind(a.kind) ? 'pack' : 'prey', was = r[what]?.kind === a.kind ? r : makesRoom(r, what), lot = LOTS.find((l) => l.kind === a.kind), lives = was[what]
      if (!lot || (lot.led && lives?.kind !== a.kind)) return no({ code: 'unknown', id: a.range })
      if (lives && lives.kind !== a.kind) return no({ code: 'other', kind: lives.kind })
      if (a.kind === 'tyrannosaurus' && !atJeepGate(area, groundOf(area, r.id)!)) return no({ code: 'no-jeeps' })
      // Of those with a name that ran along with the others some may be of this kind.
      const n = (lives?.n ?? (r.named ?? []).filter((q) => q.species === a.kind).length) + lot.heads
      return done(withRange(area, settledRange({ ...was, [what]: { kind: a.kind, n } })), lotPriceM(a.kind))
    }
    case 'found': {
      const r = area.ranges.find((x) => x.id === a.range), c = isle.crates.find((x) => x.key === a.crate)
      if (!r) return no({ code: 'unknown', id: a.range })
      if (!c || !(grazes(c.species) || isHunterKind(c.species))) return no({ code: 'unknown', id: a.crate })
      // A hunter wants something of its size to hunt there that nobody knows by name.
      if (isHunterKind(c.species) && !(huntsIn(c.species, r.prey) && namelessIn(r, 'prey') > 0)) return no({ code: 'nothing-to-eat' })
      if (c.species === 'tyrannosaurus' && !atJeepGate(area, groundOf(area, r.id)!)) return no({ code: 'no-jeeps' })
      // A field has a fence of its own: the one that was paid for round its pen brings back what it cost, and it is offered the like when it has a pen again.
      const { fence, ...animal } = c
      return pay({ ...withArea(countedAway(isle, c, a.area), letLoose(area, r, fence === 'electric' ? { ...animal, strong: true } : animal, isle.day)), crates: isle.crates.filter((x) => x !== c) }, -fenceM(fence))
    }
    case 'sellLoose': { const off = offRange(area, a.id); return off ? pay(withArea(isle, off.area), -crateSellsM(off.animal)) : no({ code: 'unknown', id: a.id }) }
    case 'nameCalf': {
      const name = goodName(a.name)
      if (!name) return no({ code: 'name' })
      const next = christened(isle, area, a.range, a.key, name)
      return next ? pay(next, 0) : no({ code: 'unknown', id: a.key })
    }
    case 'fetchHome': { const next = fetchedHome(isle, area, a.id); return next ? pay(next, 0) : no({ code: 'unknown', id: a.id }) }
    case 'clear': {
      const r = area.ranges.find((x) => x.id === a.range), lives = r?.[a.what]
      // Nobody with a name is sold with the herd (R425).
      const most = r ? namelessIn(r, a.what) : 0
      if (!r || !lives || !most) return no({ code: 'unknown', id: a.range })
      const n = Math.min(most, Math.max(1, Math.floor(a.n ?? most))), left = lives.n - n
      return done(withRange(area, settledRange({ ...r, [a.what]: left ? { ...lives, n: left } : null })), -(n * (isHunterKind(lives.kind) ? HUNTER[lives.kind] : PREY[lives.kind]).eggM) / 2)
    }
    case 'herdBack': {
      const r = area.ranges.find((x) => x.id === a.range), what = isHunterKind(a.kind) ? 'pack' : 'prey', lives = r?.[what], n = Math.floor(a.n)
      if (!r || n < 1) return no({ code: 'unknown', id: a.range })
      if (lives && lives.kind !== a.kind) return no({ code: 'other', kind: lives.kind })
      return done(withRange(area, settledRange({ ...r, [what]: { kind: a.kind, n: (lives?.n ?? 0) + n } })), (n * (isHunterKind(a.kind) ? HUNTER[a.kind] : PREY[a.kind]).eggM) / 2)
    }
    case 'keep': {
      const r = area.ranges.find((x) => x.id === a.range)
      if (!r) return no({ code: 'unknown', id: a.range })
      const n = a.n === null ? null : Math.max(0, Math.floor(a.n))
      return n === r.keep ? no({ code: 'same' }) : done(withRange(area, { ...r, keep: n }), 0)
    }
    case 'hunt': {
      const r = area.ranges.find((x) => x.id === a.range)
      if (!r) return no({ code: 'unknown', id: a.range })
      if (r.hunted === a.on) return no({ code: 'same' })
      if (a.on && !atJeepGate(area, groundOf(area, r.id)!)) return no({ code: 'no-jeeps' })
      return done(withRange(area, { ...r, hunted: a.on }), 0)
    }
    case 'ride': {
      if (!rideGates(area)) return no({ code: 'unknown', id: -1 })
      if (a.line === null) return area.ride ? done({ ...area, ride: null }, 0) : no({ code: 'same' })
      const line = a.line
      if (!isLoop(area, line)) return no({ code: 'open-loop' })
      if (line.length < RIDE.least) return no({ code: 'small', least: RIDE.least, have: line.length })
      // Only the new cells are paid for.
      const had = new Set(area.ride ?? [])
      return done({ ...area, ride: line }, line.filter((c) => !had.has(c)).length * RIDE.cellM)
    }
  }
}

type Pay = (next: Isle, priceM: number, laid?: Laid) => AreaOutcome
/** An animal gone to whoever asked: its price, and by how fully it is what they wanted, what the order pays. */
function send(isle: Isle, a: Extract<AreaAct, { do: 'send' }>, pay: Pay): AreaOutcome {
  const o = isle.bred.orders.find((x) => x.key === a.order), { from } = a
  const who = ownedOf(isle, HATCHERY.growDays).find((x) => JSON.stringify(x.at) === JSON.stringify(from))
  if (!o || !who) return no({ code: 'unknown', id: a.order })
  if (who.at.kind === 'young' && !who.at.grown) return no({ code: 'young' })
  const share = fills(o, who)
  if (share === 0) return no({ code: 'not-it' })
  let next = isle
  if (from.kind === 'crate') next = { ...isle, crates: isle.crates.filter((c) => c.key !== from.key) }
  else if (from.kind === 'range') next = withArea(isle, offRange(areaOf(isle, from.area)!, from.pen)!.area)
  else {
    const area = areaOf(isle, from.area)!
    const pen = from.kind === 'pen' ? area.site.pens.find((p) => p.id === from.pen) : undefined
    if (from.kind === 'young') next = withArea(isle, { ...area, brood: { ...area.brood!, young: area.brood!.young.filter((y) => y.key !== from.key) } })
    else {
      const to = { kind: 'order', nth: goneBefore(isle, 'order') } as const, out = onSite(area, { type: 'sell', id: from.pen, to }, isle.day)
      if (!out.ok) return no(out.refusal)
      next = withArea(isle, out.area)
      if (pen && emptyOf(out.area.site, pen.id)) next = goneFrom(next, pen, to)
    }
  }
  const jars: readonly Jar[] = o.gives && !hasJar(isle.bred, o.gives) ? [{ trait: o.gives[0], copy: o.gives[1], of: null }] : []
  return pay({ ...next, bred: { ...isle.bred, orders: isle.bred.orders.filter((x) => x !== o), filled: isle.bred.filled + 1, jars: [...isle.bred.jars, ...jars] } }, -sendsM(isle, o, who, share))
}
/** What one in its crate sells for: as one in a pen does, with the fence that came along. */
export const crateSellsM = (c: Pick<Crate, 'species' | 'genes' | 'fence'>): number => FB_SPECIES[c.species].priceM * MOVE.sellShare * statsOf(c.species, c.genes, isHunter(c.species)).sells + fenceM(c.fence)
/** The fence of a pen whose animal goes: it comes back as money, or stands on round a place that stays as it was (frontback/left.ts). */
const goesWith = (site: FbPark, pen: FbPen): FenceKind | undefined => (isDearToHim(site, pen) ? undefined : pen.fence)
/** What one in its pen sells for on its card. */
export const penSellsM = (site: FbPark, pen: FbPen): number => crateSellsM({ species: pen.species, genes: pen.genes, fence: goesWith(site, pen) })
/** What sending an animal brings, $M: what a buyer gives for one of its kind, and what the order pays for its being the one. */
export const sentM = (o: Order, who: Pick<Owned, 'species' | 'genes'>, share: number): number => youngPriceM(NO_BROOD, who.species, who.genes) + orderPaysM(o, share)
/** All that he has of it, with its fence. The board said $9.5M and paid $10.5M (2026-12-29). */
export function sendsM(isle: Isle, o: Order, who: Owned, share: number): number {
  const { at } = who, site = at.kind === 'pen' ? areaOf(isle, at.area)!.site : null, pen = site && at.kind === 'pen' && penById(site, at.pen)
  return sentM(o, who, share) + fenceM(site && pen ? goesWith(site, pen) : at.kind === 'crate' ? isle.crates.find((c) => c.key === at.key)?.fence : at.kind === 'range' ? offRange(areaOf(isle, at.area)!, at.pen)?.animal.fence : undefined)
}

/** The hatchery keeps count of those it raised that live in another area. */
function countedAway(isle: Isle, crate: Crate, into: HeartId): Isle {
  const home = crate.raised && crate.at && crate.at !== into ? areaOf(isle, crate.at) : undefined
  return home?.brood ? withArea(isle, { ...home, brood: { ...home.brood, away: home.brood.away + 1 } }) : isle
}
/** One loose on a range named, painted, looked at, or given to another keeper: the zoo's own act, done on it as on a pen's animal. */
function dressed(isle: Isle, area: Area, action: Action, pay: Pay): AreaOutcome {
  const l = 'id' in action && action.id !== null ? looseBy(area, action.id) : undefined
  if (!l || !['rename', 'paint', 'look', 'carer'].includes(action.type)) return no({ code: 'unknown', id: l?.who.id ?? -1 })
  const { id, care } = l.who, out = onSite({ ...area, site: { ...area.site, pens: [...area.site.pens, asPen(l)], attention: { ...area.site.attention, ...(care ? { [id]: care } : {}) } } }, action, isle.day)
  if (!out.ok) return no(out.refusal)
  const now = out.area.site.pens.find((p) => p.id === id)!, looked = out.area.site.attention[id]
  const next = changed(area, id, ({ coat: _coat, ...who }) => ({ ...who, name: now.name, ...(now.coat ? { coat: now.coat } : {}), ...(now.carer === undefined ? {} : { carer: now.carer }), ...(now.lately ? { lately: now.lately } : {}), ...(looked ? { care: looked } : {}) }))
  return pay({ ...withArea(isle, next), ...(action.type === 'rename' ? { bred: renamed(isle.bred, l.who.who, now.name) } : {}) }, 0)
}

const withRange = (area: Area, r: Range): Area => ({ ...area, ranges: area.ranges.map((x) => (x.id === r.id ? r : x)) })

interface Stood { readonly id: number; readonly site: Area['site']; readonly priceM: number; readonly laid: Laid }
/** A house of the area's own stood on open ground, its door on the path: a resort, a nursery. `was`: the id of one that moves. */
function standHouse(area: Area, name: string, side: number, a: { readonly corner: number; readonly turn: Turn }, was: number | null): Stood | AreaRefusal {
  const draft = siteDraft(area)
  if (was !== null) dropGround(draft, was)
  const cells = a.corner < 0 ? null : squareCells(a.corner, side)
  const ridden = new Set(area.ride ?? []), gates = new Set(gateCells(area))
  if (!cells) return { code: 'off-site' }
  for (const c of cells) {
    // First of all whose it is: of ground that is not this zone's it was said that something stands there.
    if (!inParcel(draft, c)) return { code: 'parcel-closed', cell: c }
    if (ridden.has(c)) return { code: 'ride', cell: c }
    if (gates.has(c)) return { code: 'gate', cell: c }
    if (area.sky && shadeOf(area)[c]) return { code: 'net', cell: c }
    if (draft.terrain[c] !== 'open') return { code: draft.terrain[c] === 'forest' ? 'wood' : 'ground', cell: c }
    if (draft.kind[c] !== KIND.free) return { code: 'occupied', cell: c }
  }
  const id = was ?? draft.nextId++, door = resortDoor({ corner: a.corner, side, turn: a.turn })
  if (door < 0 || !inParcel(draft, door) || draft.terrain[door] === 'ridge' || isSolid(draft.kind[door]!) || ridden.has(door)) return { code: 'door-blocked', cell: door }
  for (const c of cells) { draft.kind[c] = KIND.building; draft.owner[c] = id }
  const way = layPath(draft, door)
  if (!way) return { code: 'no-path', cell: door }
  draft.grounds.push({ id, use: 'safari', species: 'gallimimus', head: 0, name, cells, fence: 'wire', front: door, back: -1 })
  return { id, site: fromDraft(area, draft), priceM: way.priceM, laid: { path: way.cells, lane: [], pathM: way.priceM, laneM: 0 } }
}

type Done = (next: Area, priceM: number, laid?: Laid) => AreaOutcome
function resort(area: Area, a: Extract<AreaAct, { do: 'resort' }>, buildM: number, name: string, done: Done): AreaOutcome {
  const was = a.moving === undefined ? null : area.resorts.find((r) => r.id === a.moving) ?? null
  if (a.moving !== undefined && !was) return no({ code: 'unknown', id: a.moving })
  if (was?.given) return no({ code: 'fixed' })
  const s = standHouse(area, 'resort', RESORT.side, a, was?.id ?? null)
  if ('code' in s) return no(s)
  const r: Resort = { id: s.id, corner: a.corner, side: RESORT.side, turn: a.turn, given: false, ...(was?.spotters ? { spotters: true as const } : {}), name: was?.name ?? name }
  return done({ ...area, site: s.site, resorts: was ? area.resorts.map((x) => (x.id === r.id ? r : x)) : [...area.resorts, r] }, (was ? 1 : buildM) + s.priceM, s.laid)
}

function nursery(area: Area, a: Extract<AreaAct, { do: 'nursery' }>, done: Done): AreaOutcome {
  const was = area.nursery ?? null
  if (isGreat(area) || (was && a.moving === undefined)) return no({ code: 'has-nursery' })
  if (a.moving !== undefined && was?.id !== a.moving) return no({ code: 'unknown', id: a.moving })
  const s = standHouse(area, 'nursery', NURSERY.side, a, was?.id ?? null)
  if ('code' in s) return no(s)
  const n: Nursery = { id: s.id, corner: a.corner, turn: a.turn }
  return done({ ...area, site: s.site, nursery: n, brood: area.brood ?? NO_BROOD }, (was ? 1 : NURSERY.priceM) + s.priceM, s.laid)
}

/** A mast set on a rock, or taken off one: the net is let out over what the new outline takes in, or drawn back. */
function mast(area: Area, a: Extract<AreaAct, { do: 'mast' }>, done: (next: Area, priceM: number, laid?: Laid) => AreaOutcome): AreaOutcome {
  const { sky, site } = area
  if (!sky) return no({ code: 'unknown', id: -1 })
  if (a.cell < 0) return no({ code: 'off-site' })
  if (!a.down && !inParcel(site, a.cell)) return no({ code: 'parcel-closed', cell: a.cell })
  const before = coveredBy(sky.masts)
  if (a.down) {
    if (!sky.masts.includes(a.cell)) return no({ code: 'unknown', id: a.cell })
    if (givenMasts(area).includes(a.cell)) return no({ code: 'fixed' })
    const masts = sky.masts.filter((m) => m !== a.cell), room = roomOf(masts)
    // A mast that held a further one within its rope's reach cannot go before it.
    if (masts.some((m) => masts.length > 1 && ropeTo(masts.filter((x) => x !== m), m) > NET.reach)) return no({ code: 'rope', squares: NET.reach })
    if (room < sky.flyers.length) return no({ code: 'room', room, have: sky.flyers.length })
    return done({ ...area, sky: { ...sky, masts } }, -NET.mastM * NET.mastBack)
  }
  if (sky.masts.length >= NET.mastsMost) return no({ code: 'most' })
  if (site.terrain[a.cell] !== 'ridge') return no({ code: 'rock' })
  if (!takesMast(area, a.cell)) return no({ code: 'occupied', cell: a.cell })
  const rope = ropeTo(sky.masts, a.cell)
  if (rope > NET.reach) return no({ code: 'rope', squares: Math.ceil(rope) })
  const masts = [...sky.masts, a.cell], after = coveredBy(masts)
  // It is let down over open ground, woods, water, paths and pens; a resort's windows and a range's herd want the sky.
  const under = new Set(after)
  if (area.resorts.some((r) => squareCells(r.corner, r.side)!.some((c) => under.has(c)))) return no({ code: 'covers', what: 'resort' })
  if (area.ranges.some((r) => groundOf(area, r.id)!.cells.some((c) => under.has(c)))) return no({ code: 'covers', what: 'range' })
  return done({ ...area, sky: { ...sky, masts } }, NET.mastM + (after.length - before.length) * NET.cellM)
}

/** A lookout set on open ground beside the net, or moved: guests come up its stairs, which are behind it. */
function lookout(area: Area, a: Extract<AreaAct, { do: 'lookout' }>, done: (next: Area, priceM: number, laid?: Laid) => AreaOutcome): AreaOutcome {
  if (!area.sky) return no({ code: 'unknown', id: -1 })
  const was = a.moving === undefined ? null : area.sky.lookouts.find((l) => l.id === a.moving) ?? null
  if (a.moving !== undefined && !was) return no({ code: 'unknown', id: a.moving })
  if (!was && area.sky.lookouts.length >= NET.lookoutsMost) return no({ code: 'most' })
  const draft = siteDraft(area)
  if (was) dropGround(draft, was.id)
  const cells = a.corner < 0 ? null : squareCells(a.corner, NET.lookoutSide)
  const ridden = new Set(area.ride ?? []), gates = new Set(gateCells(area)), shade = shadeOf(area)
  if (!cells) return no({ code: 'off-site' })
  for (const c of cells) {
    if (!inParcel(draft, c)) return no({ code: 'parcel-closed', cell: c })
    if (ridden.has(c)) return no({ code: 'ride', cell: c })
    if (gates.has(c)) return no({ code: 'gate', cell: c })
    if (shade[c]) return no({ code: 'net', cell: c })
    if (draft.terrain[c] !== 'open') return no({ code: draft.terrain[c] === 'forest' ? 'wood' : 'ground', cell: c })
    if (draft.kind[c] !== KIND.free) return no({ code: 'occupied', cell: c })
  }
  const id = was?.id ?? draft.nextId++, l = { id, corner: a.corner, turn: a.turn }, stair = stairOf(l)
  if (stair < 0 || !inParcel(draft, stair) || draft.terrain[stair] === 'ridge' || isSolid(draft.kind[stair]!) || ridden.has(stair)) return no({ code: 'door-blocked', cell: stair })
  for (const c of cells) { draft.kind[c] = KIND.building; draft.owner[c] = id }
  const way = layPath(draft, stair)
  if (!way) return no({ code: 'no-path', cell: stair })
  draft.grounds.push({ id, use: 'safari', species: 'gallimimus', head: 0, name: 'lookout', cells, fence: 'wire', front: stair, back: -1 })
  const lookouts = was ? area.sky.lookouts.map((x) => (x.id === id ? l : x)) : [...area.sky.lookouts, l]
  return done({ ...area, site: fromDraft(area, draft), sky: { ...area.sky, lookouts } }, (was ? 1 : NET.lookoutM) + way.priceM, { path: way.cells, lane: [], pathM: way.priceM, laneM: 0 })
}

function fence(area: Area, a: Extract<AreaAct, { do: 'range' }>, done: (next: Area, priceM: number, laid?: Laid) => AreaOutcome): AreaOutcome {
  const was = a.range === null ? null : area.ranges.find((r) => r.id === a.range) ?? null
  if (a.range !== null && !was) return no({ code: 'unknown', id: a.range })
  if (!was && area.ranges.length >= RANGE.most) return no({ code: 'most' })
  if (a.from < 0 || a.to < 0) return no({ code: 'off-site' })
  const rect = rectCells(a.from, a.to)
  const before = was ? groundOf(area, was.id)!.cells : []
  const cells = a.give ? reshaped(area, a.range, [], rect) : reshaped(area, a.range, rect)
  if (cells.length < RANGE.least) return no({ code: 'small', least: RANGE.least, have: cells.length })
  if (was && cells.length === before.length && cells.every((c, i) => c === before[i])) return no({ code: 'same' })
  const draft = siteDraft(area)
  if (was) dropGround(draft, was.id)
  const id = was?.id ?? draft.nextId++
  for (const c of cells) { draft.kind[c] = KIND.pen; draft.owner[c] = id }
  const cash = draft.cashM
  // At the jeep yard's gate the guests come by jeep; any other range has a gate of its own on the path.
  const kind0 = draft.kind.slice()
  const front = atJeepGate(area, { cells }) ? -1 : layGates(draft, cells, false).front
  const pathM = cash - draft.cashM
  const laidCells = draft.kind.reduce<number[]>((out, k, c) => (k !== kind0[c] ? [...out, c] : out), [])
  const ground: FbGround = { id, use: was?.hunted ? 'hunt' : 'safari', species: 'gallimimus', head: 0, name: 'range', cells, fence: RANGE_FENCE, front, back: -1 }
  draft.grounds.push(ground)
  const jeeps = atJeepGate(area, ground)
  const next: Range = was ? { ...was, hunted: was.hunted && jeeps } : { id, prey: null, pack: null, keep: null, named: [], young: [], hunted: false }
  const priceM = Math.max(0, fenceSides(cells) - fenceSides(before)) * RANGE.fenceM + pathM
  return done({ ...area, site: fromDraft(area, draft), ranges: was ? area.ranges.map((r) => (r.id === id ? next : r)) : [...area.ranges, next] }, priceM, { path: laidCells, lane: [], pathM, laneM: 0 })
}

/** Whether another range shares a fence with this one. */
export const hasNeighbour = (area: Area, id: number): boolean => {
  const g = groundOf(area, id)
  return !!g && area.ranges.some((r) => r.id !== id && touching(g, groundOf(area, r.id)!))
}

/** What a click would do, before it is made: the hand's numbers (04 3.8, for the island). */
export type Tried =
  | {
      readonly ok: true
      readonly isle: Isle
      readonly priceM: number
      readonly laid: Laid
      readonly before: IsleReading
      readonly after: IsleReading
      /** Guests a day who would want to come, more or fewer; who would come; rooms; and the day's money. */
      readonly wanted: number
      readonly guests: number
      readonly rooms: number
      readonly netM: number
    }
  | { readonly ok: false; readonly refusal: AreaRefusal }

export function tryAct(isle: Isle, a: AreaAct): Tried {
  const out = areaAct(isle, a)
  if (!out.ok) return out
  const before = readIsle(isle), after = readIsle(out.isle)
  return {
    ok: true, isle: out.isle, priceM: out.priceM, laid: out.laid, before, after,
    wanted: after.wanted - before.wanted, guests: after.guests - before.guests, rooms: after.rooms - before.rooms,
    netM: after.takesM - after.costsM - (before.takesM - before.costsM),
  }
}

const tries = new WeakMap<AreaAct, { readonly on: Isle; readonly tried: Tried }>()
const sameIsle = (a: Isle, b: Isle): boolean => a === b || (Object.keys(a).length === Object.keys(b).length && (Object.keys(a) as (keyof Isle)[]).every((k) => a[k] === b[k]))
/** What an act came to on an island, for whoever asks it of the same one next (`tryKnown`): each place in a search was tried both ways it can be served, and the better of them once more, a sixth of all its time (2026-12-31). */
export function keepTry(on: Isle, a: AreaAct, tried: Tried): void { tries.set(a, { on, tried }) }
/** The same as `tryAct`, and not worked out again where this very act has been tried on this very island. */
export function tryKnown(isle: Isle, a: AreaAct): Tried { const known = tries.get(a); return known && sameIsle(known.on, isle) ? known.tried : tryAct(isle, a) }
