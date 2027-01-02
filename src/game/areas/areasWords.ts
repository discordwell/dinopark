/** Every word the areas' screen says. No coined word stands without the thing it names; the people who run a heart speak for it. */
import type { Says } from '../app/gameSave.ts'
import { BEST_PLACE, CARD_WORDS, HAND_SAYS } from '../../core/view/runWords.ts'
import { KEY } from '../../core/view/keyNames.ts'
import { emptyOf } from '../../core/areas/empty.ts'
import type { Found } from '../../core/areas/places.ts'
import { COSTS_M } from '../../core/areas/faults.ts'
import type { NoRoomHere } from '../../core/areas/roomHere.ts'
import { windowSees, type IsleReading, type ResortReading } from '../../core/areas/reading.ts'
import { BROUGHT_TO } from '../../core/view/lineWords.ts'
import { FITS_ASIDE, NO_WHY } from '../../core/view/refusals.ts'
import { crossingsCost, type RideReading, type Sight } from '../../core/areas/ride.ts'
import type { Shy } from '../../core/areas/rideHere.ts'
import type { IsleRun } from '../../core/areas/run.ts'
import type { Show } from '../../core/areas/net.ts'
import { PIECE_ID } from '../../core/areas/site.ts'
import { looseBy } from '../../core/areas/roamers.ts'
import { houseName } from '../../core/areas/resortNames.ts'
import { inWords, type Area, type Range } from '../../core/areas/state.ts'
import { HOLD, LOUD, NET, RIDE, WISH, heartOf, kindOf, type HeartId, type LetterId, type PieceKind, type Speaker, type WishId, type Kind } from '../../core/data/areas.ts'
import type { Tag } from '../../core/data/frontBack.ts'
import type { NightReport } from '../../core/frontback/morning.ts'
import type { Shelf, Where } from '../../core/areas/where.ts'
import { isSolid, linesHere, type FbPen } from '../../core/frontback/park.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { roomLacks, type BroodReading } from '../../core/areas/hatchery.ts'
import { THREAT_WORDS } from '../../core/view/threatRows.ts'
import { BREEDS_IN } from './breedWords.ts'
import { TAKEN, nestsFull } from './broodWords.ts'
import { monthNamed } from '../../core/running/clock.ts'
import { isleDate } from '../../core/areas/state.ts'
import { YARD_DOES, animalName } from '../../core/view/fbWords.ts'
import { WHY_FEW } from '../../core/view/whyWords.ts'
import { SOONER_SAYS, secondsSay } from '../../core/view/outWords.ts'
import { LIKED, type IsleWhy } from '../../core/areas/whyFew.ts'
import { esc, money, moneyDelta, undoes } from '../builder/panels.ts'
import { small } from '../../core/view/gardenView.ts'

export const LETTER_FROM: Readonly<Record<LetterId, string>> = { council: 'Island council', tourism: 'Tourist Board', paper: 'The Sunday paper', investors: 'The investors', airline: 'The airline', television: 'The TV station', cruise: 'The cruise line', record: 'The Book of Records' }

/** The first screen's Continue card for an island. */
export const WHERE_ISLE = ({ isle }: Pick<IsleRun, 'isle' | 'tick'>): string => {
  const zones = isle.areas.length
  return `The island, ${isleDate(isle, isle.day)}, ${zones === 1 ? 'one zone' : `${zones} zones`}`
}
/** Where a game left in the night stands. */
export const WHERE_NIGHT = ({ isle }: Pick<IsleRun, 'isle'>): string => `The island at night, ${isleDate(isle, isle.day)}`
/** What the title and the list of games say of either. */
export const SAYS_ISLE = (r: Pick<IsleRun, 'isle' | 'tick'>): Says => ({ where: WHERE_ISLE(r), ...(r.isle.guests > 0 ? { guests: `${r.isle.guests} guests` } : {}) })
export const SAYS_NIGHT = (r: Pick<IsleRun, 'isle'>): Says => ({ where: WHERE_NIGHT(r) })

/** Under a letter's stamp; `month`: the one they wait for, from 1 of the calendar. */
export const STAMPED: Readonly<Record<'met' | 'late' | 'more' | 'missed', (paid: string, month: number) => string>> = {
  met: (paid) => `${paid}.`,
  late: (paid) => `${paid}, late.`,
  more: (_, month) => `New deadline: end of ${monthNamed(month)}.`,
  missed: () => 'Missed.',
}
/** What a letter's number counts. */
export const GUESTS_AT_ONCE = 'guests at once'

/** What an animal's card says besides, on the island. */
export const ANIMAL_NOTE = {
  saddle: 'Can be ridden',
  /** For some months after the big night: whether it was out, and what it and he had with each other. */
  thatNight: (n: NonNullable<FbPen['thatNight']>): string => {
    const was = n.struck ? ', and you shot at it' : n.held ? ', and you did not shoot it' : n.met ? ', and you met it' : ''
    return `That night it ${n.out ? 'escaped' : 'stayed in its pen'}${was}.`
  },
  drawn: 'Your design: +50% guests',
  loud: (by: 'strip' | 'guns'): string => (by === 'strip' ? '40% fewer: too close to the airstrip' : '40% fewer: too close to hunting'),
  walk: (back: number): string => `${Math.round(back * 100)}% fewer: too far from hotel rooms`,
  /** Behind either, where other ground spares it that. */
  move: (what: string): string => `${what}. Move the pen.`,
} as const

/** On the card of one that runs loose on a range (R425). */
export const LOOSE_SAYS = {
  where: (jeeps: boolean): string => `Lives in the ${jeeps ? 'safari field' : 'field'}.`,
  /** `path`: guests can get to it. */
  seen: (guests: number, path: boolean): string => (path || guests > 0 ? `${guests} ${guests === 1 ? 'guest' : 'guests'} a month` : 'No guests: no path'),
  /** Whose young it is, where anybody knows. */
  of: (parents: readonly string[]): string => `Parents: ${inARow(parents)}`,
} as const

/** What would hold an animal that is about to try its fence. */
/** 'thrill': a strong fence would, and make the place so safe that fewer come: it is said, and nobody presses for it (day-3, D93: "the game itself had asked for the fences"). */
export type Cure = 'feed' | 'fence' | 'thrill' | 'station' | 'none'
const two = (names: readonly string[]): string => names.join(' and ')
/** Under what makes a place safer, before the click: guests like it from 3 to 7 (RATING.comfort). `more`: guests more or fewer for the safety alone; a station costs guests for its place as well, and says the rating and no more. */
export const SAFER = (now: number, then: number, more = 0): string => `Safety ${now} → ${then}/10${more ? `: ${Math.abs(more)} ${more < 0 ? 'fewer' : 'more'} ${Math.abs(more) === 1 ? 'guest' : 'guests'}` : ''}`
/** A storm that is told, aloud once: in which zone. */
export const STORM_WARNS = (area: string): string => `Storm coming at ${area.replace(/^The /, 'the ')}. Click the shield.`
/** The button in the warning where a fence is what holds them, for as many as go behind wire (31 of the strangers' pictures, 2026-12-29: both wanted to press the sentence that named it). */
export const FENCE_BUYS = (n: number, m: number): string => `${CARD_WORDS.fence}${n > 1 ? 's' : ''} ${money(m)}`
/** Whoever looks after it, aloud, once, as it begins. */
export const THREAT_WARNS = (all: readonly string[], cure: Exclude<Cure, 'thrill'>, wired: readonly string[] = all): string => {
  // Who has a strong fence already is not told off for its wire (day-3, D94).
  const names = cure === 'fence' ? wired : all, who = two(names)
  return cure === 'feed' ? `${who} ${names.length > 1 ? 'are' : 'is'} hungry and may escape: build a keeper yard${names.length > 1 ? '' : ' nearer'}.`
    : `${who} may escape soon${cure === 'station' ? ': no security station in the zone' : ''}.`
}

/** Where a jeep range is opened for hunting, with somebody on it who has a name: before anything else (day-7, D395: "'Hunting: guests come to shoot' under the names of Basil's children: shuddered"). */
export const HUNT_SPARES = 'Named animals and plant-eaters are never shot.'
/** Under the two buttons of a jeep range: what hunting is (breeds-4 left the button alone for seventeen days). `pack`: the predators on it, in its plural, and how many he keeps; `headM`: what a hunter pays for one. "Above 13" was read as an age (30 of the strangers' pictures, 2026-12-29). */
export const HUNT_SAYS = (on: boolean, pack: { readonly names: string; readonly keep: number } | null, headM: number): string =>
  !pack ? 'Hunting needs predators here.'
    : `Hunters ${on ? '' : 'would '}shoot all ${pack.keep === 0 ? '' : `but ${pack.keep} `}${pack.keep === 1 ? pack.names.replace(/s$/, '') : pack.names}, ${money(headM)} each. ${HUNT_NOISE}`
/** The same right under "Keep at most", while they do. */
export const HUNT_REST = (headM: number): string => `Hunters shoot the rest, ${money(headM)} each. ${HUNT_NOISE}`
/** What it costs besides. */
const HUNT_NOISE = `The noise keeps guests ${LOUD.guns} squares away.`

/** Who speaks for a heart, and what each asks for. */
export const HEAD: Readonly<Record<Kind, string>> = { landing: 'Hotel manager', stables: 'Stable manager', safari: 'Safari guide', aviary: 'Pteranodon keeper', hatchery: 'Head nurse', high: 'Head keeper', woods: 'Head keeper', townroad: 'Head keeper', resort: 'Hotel manager' }
/** A wish somebody else asks for, though it is that heart's: the big game hunter who comes by the lodge (the owner's, 2026-12-19). */
const ASKS: Partial<Readonly<Record<WishId, string>>> = { raptorHeads: 'Big game hunter', rexHead: 'Big game hunter' }
export const askerOf = (heart: Speaker, wish: WishId | null): string => (wish && ASKS[wish]) || HEAD[kindOf(heart)]
/** What is said aloud as a wish comes: this one alone, for its words are the owner's. Every other stands in its row (WISH_SHORT), and is not said as well (R442). */
export const WISH_SAYS: Readonly<Partial<Record<WishId, string>>> = {
  // Owner's wording, 2026-12-19, and stays as it is.
  rexHead: "Man, I sure would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge.",
}
/** Beside the purse as somebody pays (day-3, D82: "+$7.0M, and I could not find the money"). */
export const PAID_BY = (who: string, m: number): { readonly m: string; readonly for: string } => ({ m: moneyDelta(m), for: `from ${who.charAt(0).toLowerCase()}${who.slice(1)}` })
/** What a tower sees three of. */
export const KIND_SEEN: Readonly<Record<Tag, string>> = {
  jurassic: '3 different Jurassic animals', cretaceous: '3 different Cretaceous animals', large: '3 different large animals', colossal: '3 different colossal animals', hunter: '3 different predators', grazer: '3 different plant-eaters',
}
/** A wish in the few words of its card, for one who has never heard of it: it stands alone among the goals, so nothing in it points at what is not said there. `here` becomes the zone's name (WISH_SHORT_NOW). */
export const WISH_SHORT: Readonly<Record<WishId, string>> = {
  quietBeds: 'A hotel away from the airstrip', roomView: 'Different views from one hotel', threeStars: 'Animals here with 3 stars',
  tower: 'A viewing tower', threeViews: 'Different views from one hotel', sixStars: 'Animals here with 3 stars', manySaddles: 'Riders your animals can carry', grandLoop: 'Sights along the riding trail', station: 'Safety here, with predators in a field', greatRange: 'Squares in one safari field',
  loop: 'Squares of riding trail', saddles: 'Animals that can be ridden', loopWater: 'A riding trail past water', loopClear: `A trail with ${WISH.loopSights} sights and no path crossings`, loopHunter: 'A riding trail past a predator',
  range: 'Squares in one safari field', prey: 'Plant-eaters in one safari field', hunters: 'A safari field with predators, hunting on', breeding: 'Predators and plant-eaters in one field, no jeeps', lodgeBeds: 'A hotel here, away from hunting',
  raptorHeads: 'Raptors shot by hunters', rexHead: 'A tyrannosaur shot by hunters',
  lookout: 'A lookout with a view of the pteranodons', dive: 'Water under the pteranodons’ net', flock: 'Pteranodons under the net', cliffBeds: 'A hotel with a view of the pteranodons', greatNet: 'Squares under the pteranodons’ net', allShows: 'Things guests see pteranodons do',
  pair: 'A pair that lays eggs', calls: 'Parents in view of their babies', teeth: 'Get eggs from a predator and a plant-eater', away: 'Animals raised here, living in other zones', fullYard: 'Babies in the nursery at once', rexEgg: 'A tyrannosaur’s egg',
}

/** The rule a wish hangs on, for whoever clicks its row; null where its row says all of it. The tower's is by what stands there, so that nobody hunts for one that cannot be (isle-4b: ten clicks, and none to be found). */
export const WISH_RULE = (wish: WishId, at: Where | null, area: Area | undefined): string | null => {
  if (wish === 'teeth') return 'No eggs in sight of a different predator: put a building between.'
  // With an animal to be set down or moved first, the panel under it says so (FOR_TOWER).
  const pen = at?.on === 'tower' && !at.tower.with ? area?.site.pens.find((p) => p.id === at.tower.pen) : undefined
  return pen ? `${pen.name}’s pen can have a viewing tower.` : null
}
/** `zone`: what the zone is called, for a page that does not stand in it. */
export const WISH_SHORT_NOW = (wish: WishId, at: Where, zone: string): string => (at.on === 'tower' ? `Build a viewing tower in view of ${KIND_SEEN[at.tower.tag].replace('different', 'kinds of')}` : WISH_SHORT[wish].replace(/\bhere\b/, `at ${inWords(zone)}`))
/** How much of it there is, behind it. Of a trail that is to have sights and no crossings each has its own count: "0 of 4" stood there for either (49 of the strangers' pictures, 2026-12-29). */
export const WISH_HAS = (wish: WishId, have: number, need: number | null, trail: Pick<RideReading, 'sights' | 'crossings'> | null): string =>
  need === null ? '' : wish === 'loopClear' && trail ? `: ${Math.min(need, trail.sights.length)} of ${need} sights, ${SAY.crossings(trail.crossings)}` : `: ${Math.floor(have)} of ${need}${wish === 'calls' ? ' kinds' : ''}`
/** The tools' shelves, as their tabs say. */
export const SHELF_NAME: Readonly<Record<Shelf | 'garden' | 'rides', string>> = { animals: 'Animals', build: 'Buildings', range: 'Fields', loop: 'Trail', net: 'Net', young: 'Babies', garden: 'Garden', rides: 'Rides' }
/** What is in hand is the one that makes the tower asked for: whose ground the gold is. */
export const FOR_TOWER = (at: Extract<Where, { on: 'tower' }>, area: Area): string => {
  const { pen, with: w } = at.tower, whose = pen === null || (w?.act.do === 'site' && w.act.action.type === 'move' && w.act.action.id === pen) ? 'its' : `${area.site.pens.find((p) => p.id === pen)?.name ?? ''}’s`
  return `On the gold squares, ${whose} pen can have a viewing tower.`
}

/** Beside what is in hand: how many more or fewer it would bring to the island; more of them may want to than there are rooms and seats for. */
export const COME = (n: number): string => (n < 0 ? `${-n} fewer ${n === -1 ? 'guest' : 'guests'}` : `+${n} ${n === 1 ? 'guest wants' : 'guests want'} to come`)
/** Of a house: how many more find a room. */
export const STAY = (n: number): string => `+${n} ${n === 1 ? 'guest' : 'guests'}`
/** Why rooms of a house stand empty, the reason with the most of them, and how many; null where none does for a fault of its place. */
export const EMPTY_ROOMS = (area: Area, h: ResortReading): { readonly n: number; readonly why: string } | null => {
  if (!h.joined) return { n: h.beds, why: 'no path' }
  const { noise, voice } = h.emptied, name = area.site.pens.find((p) => p.id === h.bellows)?.name ?? 'an animal'
  return noise <= 0 && voice <= 0 ? null : noise >= voice ? { n: noise, why: h.loud === 'guns' ? 'too close to hunting' : 'too close to the airstrip' } : { n: voice, why: `too close to ${name}’s deep voice` }
}
/** On its sign and beside the hand, as a line of its own; null: nothing is wrong there. */
export const ROOMS_EMPTY_OF = (area: Area, h: ResortReading): string | null => { const e = EMPTY_ROOMS(area, h); return !e ? null : h.joined ? `${e.n} of ${h.beds} rooms empty: ${e.why}` : 'No path' }


/** Why not more guests come, as the Guests window says it (core/areas/whyFew.ts); what each costs stands beside it. */
const areIn = (who: readonly string[], is: string): string => (who.length === 1 ? `${who[0]!.charAt(0).toUpperCase()}${who[0]!.slice(1)} is ${is}` : `${who.length} zones are ${is}`)
export const WHY_FEWER: Readonly<Record<IsleWhy, (who: readonly string[]) => string>> = {
  ...WHY_FEW,
  loud: (who) => `Too noisy: ${who.length === 1 ? who[0]! : `${who.length} pens`}`,
  beds: () => 'Too few hotel rooms', empty: () => 'Empty rooms in noisy hotels', seats: () => 'Too few plane seats',
  road: (who) => areIn(who, 'far from hotels'), danger: (who) => areIn(who, 'too dangerous'), dull: (who) => areIn(who, 'too safe to thrill'),
  crossed: () => 'Paths cross the trail',
}

/** Why a zone's safety keeps guests away, behind a colon: they like it from 3 to 7 of 10 (RATING.comfort, the owner's band). */
export const NOT_SAFE_SO = (rating: number): string => `safety ${rating}/10, they like ${LIKED[0]} to ${LIKED[1]}`

/** What stands in a heart, as somebody points at it. */
const PIECE: Readonly<Record<PieceKind, string>> = {
  strip: 'the airstrip', hotel: 'the hotel', barn: 'the barn', treats: 'the treat store', rideYard: 'the riding yard', lodge: 'the lodge', jeepYard: 'the jeep yard', gunRoom: 'the gun room', gorge: 'the gorge',
  nestHouse: 'the nursery', incubator: 'the nursery', nursery: 'the nursery', silo: 'the silo',
}
/** A range of his by who runs on it: "the open range" is an area of the island, and was said of his own meadow at the landing (day-7, D365). */
export const RANGE_OF = (r: Pick<Range, 'prey' | 'pack' | 'named'>): string => { const of = r.prey ?? r.pack; return r.named?.length ? `${r.named[0]!.name}’s field` : of ? `the ${animalName(of.kind).toLowerCase()} field` : 'your empty field' }
/** A thing of an area by its name: "Fig’s pen", "Late Breakfast", "the hotel" (R330: "Something stands in the way" never said what). */
export function THING(area: Area, id: number): string {
  const { site } = area, pen = site.pens.find((p) => p.id === id), empty = emptyOf(site, id), house = site.buildings.find((b) => b.id === id)
  if (pen) return `${pen.name}’s pen`
  if (empty) return `${empty.name}’s empty pen`
  if (house) return house.kind === 'station' ? 'the security station' : house.kind === 'lab' || house.kind === 'yard' ? 'the keeper yard' : house.kind === 'control' ? 'the command center' : 'the arrivals hall'
  if (area.nursery?.id === id) return 'the nursery'
  const hotel = area.resorts.find((r) => r.id === id), range = area.ranges.find((r) => r.id === id)
  if (hotel) return houseName(hotel)
  if (range) return RANGE_OF(range)
  if (area.sky?.lookouts.some((l) => l.id === id)) return 'the lookout'
  if (linesHere(site).some((l) => l.id === id)) return 'the gondola'
  if (site.coasters?.some((l) => l.id === id)) return 'the coaster'
  const piece = heartOf(area).pieces[id - PIECE_ID]
  return piece ? PIECE[piece.what] : 'a building'
}
/** Why no trail runs onto a square: what stands there, by its name, or that no way leads to it. */
export function trailNo(area: Area, c: number): string {
  const { terrain, kind, owner } = area.site
  return terrain[c] === 'ridge' ? NO_WHY.ground : isSolid(kind[c]!) ? NO_WHY.inTheWay(THING(area, owner[c]!)) : SAY.noWay
}
export const capped = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1)
const low = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1)
/** On the row of what fits nowhere in the area in view: where it would, and that a press goes there. "Room in the Stables zone" said the good half only (25, 27, 53 of the strangers' pictures, 2026-12-29). */
export const NO_ROOM_HERE = (no: NoRoomHere, called: (id: HeartId) => string): string => ('nextM' in no ? `No room here: more land costs ${money(no.nextM)}` : no.in ? `No room here.\n${SAY.goTo(called(no.in))}` : 'No room here')
/** What stands under a thing in hand of its place here: a line, or none where the button says all of it; `good`: the gold squares are lit, and the button takes the view there. */
const UNFED_HERE = (it: string): string => `Keepers cannot feed ${it} here.`
/** Behind the price of a place that costs more a month than it brings, where every other does as well. */
/** Of whom a sale hurts most. */
export const HURTS = (name: string, share: number): string => `${name} ${Math.round(share * 100)}% fewer guests`
/** Less than is written as a tenth is said in thousands: "+$0.0M a month" would be no reason to sell anything. */
export const LOSES = (netM: number): string => `: ${Math.abs(netM) < 0.05 ? `${netM < 0 ? '-' : '+'}${small(Math.abs(netM))}` : moneyDelta(netM)} a month`
/** No ground for a second one that it would breed with: beside the hand, and where a design names two that nothing brings together. */
export const NO_MATE = 'No room for a mate.'
/** Why none would breed with it there: too little land for its kind, a nursery that has its pairs, or no ground. */
export const noMate = (area: Area, species: SpeciesId, b: BroodReading | null): string => ((plots) => (plots !== null ? `${capped(BREEDS_IN(plots))}.` : b && nestsFull(b) ? `${capped(TAKEN(b))}.` : NO_MATE))(roomLacks(area, species))
export interface RoomSays { readonly text: string; readonly button: string | null; /** What the button does, where that is not to lead there. */ readonly act?: 'buildBest'; /** What a press on it does, as it is said there (areasGame.ts `Deed`). */ readonly deed?: number; readonly good: boolean; /** The place costs more a month than it brings, as every other does: the button says so, and is as plain as any (H 1, 2026-12-29). */ readonly poor?: boolean }
/**
 * Under what is in hand, for as long as it is there (R330): its best place, or the one click that would make it one. `it`: who or what is in hand; `area`: the ground looked over;
 * `mates`: its kind, where he breeds that, or brought it here himself, and would know whether a second one has room beside it. `whom`: the one a house is for, by name.
 */
export const ROOM_SAYS = (it: string, area: Area, called: (id: HeartId) => string, f: Found, needs: number | null, mates: SpeciesId | null = null, runs: string | null = null, asked: { readonly from: string; /** Neither here nor by one click: what is said of the rest of the ground stands after it. */ readonly none: boolean; readonly other: string } | null = null, whom: { readonly name: string; /** What it is for: guards that are there sooner, and no food. */ readonly guards: boolean } | null = null): RoomSays => {
  const nothing = asked && `No place here suits ${low(asked.from)}.`
  if (asked?.none) {
    if (f.both) return { text: `${capped(inWords(called(f.both)))} has room for both ${it} and ${asked.other}.`, button: null, good: false }
    const rest = ROOM_SAYS(it, area, called, f, needs, mates, runs)
    return { ...rest, text: rest.good ? nothing! : `${nothing} ${rest.text}` }
  }
  const { best, makes } = f, unfed = best !== null && (needs !== null || whom !== null) && best.way.fed === 0, { netM = 0 } = best?.way.tried ?? {}, poor = netM <= -COSTS_M
  if (best && !unfed) return { ...(poor ? { poor } : {}), text: asked ? `Right for ${low(asked.from)}.` : !mates ? '' : best.way.mate === 1 ? 'Room for a mate.' : best.way.mate === 0 ? noMate(area, mates, best.way.tried.after.areas.find((a) => a.area.id === area.id)?.brood ?? null) : '', button: `${BEST_PLACE(money(best.way.priceM))}${poor ? LOSES(netM) : ''}`, good: true }
  if (makes) {
    const m = money(makes.priceM), n = Math.round(makes.brings), nobody = n < 0 ? `, ${THREAT_WORDS.fewer(-n)}` : needs !== null && n < 1 ? ', no extra guests' : '', lives = runs && !asked ? `${capped(it)} ${runs}. ` : ''
    // An animal that has room then, and nobody more who comes for it all: said before he pays (day-3, D205), and where he does.
    const name = makes.what === 'crate' ? area.site.pens.find((p) => p.id === makes.id)?.name ?? 'it' : '', does = makes.what === 'crate' ? `Pack ${name} in a crate` : makes.what === 'yard' ? 'Build a keeper yard' : SAY.moves(THING(area, makes.id))
    return { text: `${lives}${asked ? `To suit ${low(asked.from)}:` : makes.what === 'yard' ? `To feed ${it} here:` : `To make room for ${it}:`}`, button: `${does} ${m}${nobody}`, good: false }
  }
  if (f.elsewhere) return { text: `${capped(it)} ${runs && !asked ? `${runs}, or ` : ''}fits in ${inWords(called(f.elsewhere.area))}.`, button: 'Show me', good: false }
  if (runs && !asked) return { text: `No room for a pen, but ${it} ${runs}.`, button: null, good: false }
  if (nothing) return { text: nothing, button: null, good: false }
  // No yard does it: then she has to come to one.
  if (whom !== null) return { text: whom.guards ? `${SAY.noSooner}.` : UNFED_HERE(whom.name), button: SAY.moves(whom.name), good: false }
  return { text: unfed ? UNFED_HERE(it) : needs === null ? `No room for ${it} here.` : `No room: ${it} needs ${needs} by ${needs} free squares.`, button: null, good: false }
}
/** To somebody refused again and again with the same thing in the hand (D350): the nearest ground to there that would do. */
export const NEAREST_SAYS: RoomSays = { text: '', button: 'Nearest place', good: true }

export const SIGHT_NAME: Readonly<Record<Sight, string>> = {
  gallimimus: 'gallimimus', stegosaurus: 'stegosaurus', triceratops: 'triceratops', diplodocus: 'diplodocus', dilophosaurus: 'dilophosaurus', velociraptor: 'velociraptor', tyrannosaurus: 'tyrannosaur',
  herd: 'a herd', hunt: 'predators', water: 'water', woods: 'woods', rocks: 'rocks',
} as Readonly<Record<Sight, string>>
/** At the most a zone may have, whatever its net: on the animal's tile. "14 is the most" beside a mast for sale was read as this net's own, and one was ready to pay for more of it (32, 45 of the strangers' pictures, 2026-12-29). */
export const FLYERS_LIMIT = `${NET.flyersMost} is the most per zone`
/** On the mast's tile, once the net has room for all there may be: one more brings a view and no animal. It names them, or the number would be read as that of masts. `room`: how many the net holds. */
export const MAST_BRINGS = (room: number): string | null => (room >= NET.flyersMost ? `${NET.flyersMost} pteranodons, the most per zone` : null)
/** Over their list and on a mast's card. The net's size stands there while it is what keeps more out. */
export const FLYERS_SAY = (n: number, room: number, squares: number): string => (n >= NET.flyersMost ? `${n} pteranodons, the most per zone` : `${n} of ${room} pteranodons, ${squares} squares of net`)
/** `Rook`, `Rook and Moss`, `Rook, Moss and Fig`; nothing for none. */
export const inARow = (names: readonly string[]): string => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? '')
/** With a lookout in the hand, and under the pointer over how many come for them: "guests see pteranodons circle" was read as the name of a circle (39 of the strangers' pictures, 2026-12-29). */
export const SHOWS_IN_VIEW = (shows: readonly Show[]): string => { const are: Readonly<Record<Show, string>> = { circle: 'flying', hang: 'hanging from rocks', dive: 'diving for fish', glide: 'gliding', flock: 'in a flock' }; return `In view: pteranodons ${inARow(shows.map((s) => are[s]))}` }
export const VIEW_NAME = (v: string): string => (v.startsWith('ride:') ? esc(v.slice(5)) : v === 'herd' ? 'a herd' : v === 'pack' ? 'predators' : v === 'flyers' ? 'the pteranodons' : v === 'water' ? 'water' : `a ${v}`)
/** What a resort has before its windows, each by the name it goes by here: an animal's own, two of a kind together, for a window counts a kind once (day-3, D88: "what counts as a thing to look at?"). A high voice is nothing one sees: VOICE_SAYS. */
export const WINDOWS = (area: Area, r: Pick<ResortReading, 'views' | 'sees'>): string[] => r.views.filter((v) => v !== 'voice').map((v) => {
  const at = windowSees(v)
  if (at) return esc(BROUGHT_TO[at.kind]?.(area.site.pens.find((p) => p.id === at.pen)?.name ?? '') ?? '')
  const who = r.sees.flatMap((id) => area.site.pens.find((p) => p.id === id && p.species === v)?.name ?? []), out = v === 'herd' ? r.sees.flatMap((id) => looseBy(area, id)?.who.name ?? []) : []
  if (out.length) return `${VIEW_NAME(v)} with ${esc(inARow(out))}`
  return who.length ? esc(two(who)) : VIEW_NAME(v)
})
/** The one with a high voice near it. Four of four took it for something at the window, and one feared for his guests' sleep. */
export const VOICE_SAYS = (area: Area, r: Pick<ResortReading, 'views' | 'sings'>): string => (r.views.includes('voice') ? `Guests like ${esc(area.site.pens.find((p) => p.id === r.sings)?.name ?? '')}’s high voice.` : '')
/** Both, as the hand and its window have them; '' where there is neither. */
export const VIEW_SAYS = (area: Area, r: Pick<ResortReading, 'views' | 'sees' | 'sings'>): string => { const sees = WINDOWS(area, r), voice = VOICE_SAYS(area, r); return `${sees.length ? `View: ${sees.join(', ')}${voice ? '. ' : ''}` : ''}${voice}` }
/** With a resort in the hand, where a square beside this one gives its windows more (core/areas/windowOver.ts). `names`: as WINDOWS has them, HTML already. */
export const WINDOW_OVER = (has: number, names: string): string => (has ? `One square over: view of ${names} too` : `One square over: view of ${names}`)
/** Why the rooms in the hand would bring nobody: as many as want to come have a bed, or the planes are full (day-3, D92: "-0.5M a day"). */
export const ROOMS_EMPTY = (held: IsleReading['heldBy'], wanted: number, rooms: number): string => (held === 'seats' ? 'Would stay empty: not enough plane seats' : `You already have ${rooms} rooms for ${wanted} guests`)

export const SAY = {
  /** On a tile that buys at one click, once it was clicked. */
  buyFor: (m: number): string => `Buy for $${m.toFixed(0)}M?`,

  landed: 'Your animals are in crates: place each one.',
  /** The money's panel in the first month, till what a month costs has stood in his way (R421): a press shows all of it. */
  monthCosts: 'Monthly costs',
  crates: 'Guests come to the front, keepers to the back.',
  firstBeds: 'Not enough rooms: build a hotel.',
  /** As the first crate with a statue in it is opened (R329). */
  itsStatue: (name: string): string => `${name}’s statue is under Garden, free to place.`,
  /** The crate from the zoo, under the rides' tile until its cabins hang (R288). */
  cabins: (name: string): string => `Your first gondola here uses ${name}’s cabins.`,
  /** His coaster came over on paper (R325). */
  drawing: (name: string): string => `${name}’s blueprint is under Rides, at half price.`,
  /** All of it came: it was paid for in the zoo's last year. */
  shipped: (name: string): string => `${name} is under Rides: pay only for its path.`,
  gondola: 'A gondola saves guests long walks. See Rides.',

  buy: 'You can afford more land.',
  /** Of a station in the hand (outWords.ts), over each pen it changes. */
  nowThen: SOONER_SAYS.nowThen, sooner: SOONER_SAYS.at, noSooner: SOONER_SAYS.none,
  /** On its card, and on the command center's: whom its truck reaches, and how soon. */
  reaches: (all: readonly { readonly name: string; readonly seconds: number }[]): string => `Guards reach ${all.map((a) => `${a.name} in ${secondsSay(a.seconds)} s`).join(', ')}.`,
  mended: (name: string): string => `${name}’s fence is repaired.`,

  /** After the big night, once one of those who came home has said good morning; or where none of them lives, and nobody has (R408). */
  mending: 'Keepers are repairing the fences.',
  /** The first words after a night from before the men were kept: who is not there to hear them. Those the cut took were on no card of the night's (R160), so it says when. */
  morning: (fallen: NightReport['fallen']): string => {
    const [died, before] = [fallen.filter((f) => !f.cut), fallen.filter((f) => f.cut)].map((of) => inARow(of.map((f) => f.name)))
    return `${SAY.mending}${died && before ? ` ${died} died in the night, and ${before} as it began.` : died ? ` ${died} died.` : before ? ` ${before} died as the night began.` : ''}`
  },
  starved: (n: number, what: string): string => `${n} ${what} starved: too few plant-eaters.`,
  tooMany: (what: string, months: number): string => `Too many ${what} for this herd: some starve ${months <= 0 ? 'this month' : months === 1 ? 'next month' : `in ${months} months`}.`,
  /** On a station's card, what sends its men away. */
  guardsGo: 'Sell',
  /** Of a price that leaves less than a month takes. */
  billsTake: 'Leaves money for less than a month',
  /** Once, as a month has brought so much that the lease has its share (day-4, D145, D150: $17M gone on an afternoon, "do not know where"). "Lease" is the owner's word. */
  leaseFirst: (over: number, share: number): string => `The lease now takes ${Math.round(share * 100)}% of income over $${over}M a month.`,
  givenStands: 'Cannot be moved or sold.',
  crosses: (riders: number): string => `Crosses the riding trail: ${riders} fewer ${riders === 1 ? 'rider' : 'riders'}`,
  /** On the tiles of the build tab, before anything teaches it the hard way. */
  stationDoes: `Guards catch escaped animals. ${HAND_SAYS.monthly(HOLD.station, null)}.`,
  planesBring: (seats: number, more: number, rooms: boolean): string => `${seats} seats: ${more >= 1 ? `+${more} guests${rooms ? ', then all rooms are full' : ''}` : rooms ? 'no use yet, all rooms are full' : 'no use yet, planes are not full'}`,
  /** How many hunters he keeps in a field: over the two small buttons, and with the number on the one that sets what its herd feeds. */
  keepMost: 'Keep at most',
  fieldFeeds: (squares: number, feeds: number): string => `${squares} ${squares === 1 ? 'square' : 'squares'}, food for ${feeds} small ${feeds === 1 ? 'plant-eater' : 'plant-eaters'}`,
  rangeCosts: (sideM: number): string => `$${sideM.toFixed(2)}M per square of fence`,
  /** Safety, where a predator in the hand takes from it. */
  lessSafe: (to: number): string => `Safety drops to ${to}/10: build a security station`,
  toLight: 'Place it on the light squares.',
  /** What is in his hand is for this zone, and he holds it over the line into another of his: a ride or a field he has begun there, a house that is moved, a pen that sticks out. */
  inside: (zone: string): string => `Must be inside ${inWords(zone)}.`,
  /** Over a zone of his that has no house for it (handZone.ts): a trail and a net. */
  noneIn: (tab: 'loop' | 'net', zone: string): string => `No ${SHELF_NAME[tab].toLowerCase()} in ${inWords(zone)}.`,
  /** On the tile of what only one kind of zone has a house for, when he has none of the kind: a press opens the land, with it picked. */
  needsZone: (kind: string): string => `Needs ${low(kind)} ▸`,
  /** On a tile whose things are in another zone of his. */
  goTo: (zone: string): string => `Go to ${zone.replace(/^The /, 'the ')} ▸`,
  /** Its tile, its window and the button that leads there; and the tile of the planes. */
  trail: 'Riding trail', planes: 'Larger planes',
  /** What is wrong with a lookout, on its sign and in its window: what helps are the buttons under it. */
  underNet: 'No view: under the net', noNet: 'No view of the net',
  /** With a new one in the hand, over a zone where another lies half laid: a zone has one at a time. */
  rideBegun: (zone: string): string => `Finish the ride in ${inWords(zone)} first.`,
  /** The thing in hand stands beside the pointer, on the nearest ground that takes it (D294). */
  aside: FITS_ASIDE,
  /** With a hedge, a wall or trees in hand, for every violet spot at once. */
  layRow: 'Fill all marked squares',

  intoPen: (name: string): string => `Moves into ${esc(name)}’s empty pen`,

  farGrooms: (steps: number, reach: number): string => `Cannot be ridden: keeper yard ${steps} squares away, limit ${reach}`,
  missesGate: 'Jeeps cannot get in: include the marked gate',
  onlyJeeps: 'Needs a field with jeeps',
  /** In the hand while a second range is fenced, before it is paid for (day-4, D156: $5.4M for a tyrannosaurus, and then "Only where the jeeps go"). */
  offJeeps: 'No jeeps here: no tyrannosaurs, no hunting',
  eatsLarge: 'Needs triceratops',
  /** R425: true of it, and all of it. The line before this one was read as a kindness, and cost somebody five animals (day-7, 2026-12-27). */
  founds: (name: string): string => `Release ${name} into this field`,
  /** Under it: nothing is done that cannot be undone. */
  foundsHome: 'It can go back to a pen later.',
  /** Under one in the hand for which no pen has ground (D371): a range would take it; `area`: of another area, by its name, or null for one here. */
  runsOn: (area: string | null): string => (area === null ? 'can live in a field' : `can live in a field in ${area}`),

  /** Whose the young one on a range is, and where its name goes (D373); and by its parent's keeper, the first time. */
  calfOf: (parents: readonly string[]): string => `Baby of ${inARow(parents)}`,
  calfName: 'Name it',
  calf: (parents: readonly string[]): string => `${inARow(parents)} ${parents.length > 1 ? 'have' : 'has'} a new baby. Name it!`,
  /** One that hunts, with what it does there: `n` of the herd a month. */
  huntsThere: (herd: string, n: number): string => `Eats ${n} ${herd} a month, never a named one.`,
  wrongMeat: 'Tyrannosaurs eat only triceratops: this field has none.',
  noRooms: 'Not enough hotel rooms',
  noSeats: 'Not enough plane seats',
  /** In red before the click: a resort had been set with its back to everything for $22.4M (day-2, 2026-12-24). */
  get blindResort() { return `No view: turn it (${KEY.turn}) or move it` },
  /** Of one whose electric fence stayed behind (Crate.strong), at the zoo or round the pen another took over from it here: as it is set down. */
  wantsFence: (name: string, m: number): string => `${name} has only a wire fence: an electric one costs ${money(m)}.`,
  /** Of a trail, on its sign, in its window and as it is drawn. */
  riders: (n: number): string => `${n} ${n === 1 ? 'rider' : 'riders'}`,
  yardDoes: YARD_DOES,
  crossings: (n: number): string => `${n} path ${n === 1 ? 'crossing' : 'crossings'}`,
  /** Beside a new trail in his hand from its first square, where one runs there: it was gone, and no word had said so, before or after; and "Finished: $1.7M" had become "$0.5M" (a newcomer, 2026-12-31). */
  replaces: 'Replaces the old trail; its squares are free',
  /** What they cost, in one wording on its sign, in its window, as it is drawn and where a ride would cross it. They are counted by the squares crossed, and one path may cross it three times: not "6 paths cross it". */
  fewRiders: (r: Parameters<typeof crossingsCost>[0], more?: number): string => ((n) => `${SAY.crossings(more ?? r.crossings)}${n < 1 ? '' : `: ${n}% fewer riders`}`)(Math.round(crossingsCost(r, more) * 100)),
  /** On the card of one of his that is out on the riding loop, in place of what it does in its pen. */
  onLoop: 'Out on the riding trail',
  /** Over what was just set down, while the clock stands (R359). */
  /** On the open range's sign (day-4, D147): how many go, what they bring, all of them, and those of today had back. */

  herd: { sell: 'Sell', /** Where some on it have a name: they are not in the count (R425). */ named: 'Named animals are never sold.', home: (names: string, many: boolean): string => `Removing the field puts ${names} in ${many ? 'crates' : 'a crate'}.`, all: (n: number): string => `All ${n}`, back: (n: number, what: string, m: number): string => `Undo sale of ${n} ${what} −${money(m)}` },
  openUp: 'Remove field',
  justSet: { turn: 'Turn', back: (m: number): string => undoes(m), /** Under it, where somebody paid for it as it was set down. */ why: (paidM: number): string => (paidM >= 0.05 ? `Includes paying back the ${money(paidM)} goal` : '') },
  /** Beside a ride in hand: what it is to the place besides those who ride it (R358), and why hardly anybody would come for it there. */
  ride: {
    windows: (rooms: number, m: number): string => `View from ${rooms} rooms: ${moneyDelta(m)} a month`,

    shy: {
      path: 'No guests: no path',
      walk: 'Few guests: too far from hotel rooms',
      safety: 'Few guests: this zone is not safe',
      taste: 'Few guests. Raise or lower its Thrill.',
      dull: 'Few guests: View and Thrill too low',
    } satisfies Readonly<Record<Shy, string>>,
    /** On its card, once it stands. */
    looks: (rooms: number): string => `Seen from ${rooms} rooms.`,

  },
  feeds: (names: readonly string[]): string => `Feeds ${names.join(', ')}`,
  loop: 'Right click to undo.',
  /** In the hand before the first click: he had laid it from the wrong side (day-4, D134). */
  loopFrom: 'From the red arch to the blue',
  /** On the sign over what stands on the place marked for it: a click sets it down there. */
  buildHere: (m: string): string => `Build here ${m}`,
  /** The bank's two buttons: one press, and what there is still to be had. */
  repay: (stepM: number): string => `Pay back $${stepM}M`, borrow: (stepM: number, leftM: number): string => `Borrow $${stepM}M<small>$${Math.max(0, leftM)}M left</small>`,
  /** What a press takes into the hand, for whoever is in need of it. */
  moves: (name: string): string => `Move ${name}`,
  buys: (kind: string): string => `Buy a ${kind}`,
  /** The squares of a trail so far, and, for as long as they are too few, how many it takes; that was told only at its end, after three routes laid for one, and "8 of 14" said not whether 14 was the least or the most (2026-12-29). */
  trailCount: (n: number): string => `${n < RIDE.least ? `${n} of at least ${RIDE.least}` : n} squares`,
  noWay: 'No way through',
  /** While the ring at the arch home is red (player d, 2026-12-30: it turned red without a word). */
  noHome: 'No way to the blue arch from here.',
  ownWay: 'Your trail is in the way.',

  give: 'Drag over the squares to remove.',
  town: 'You own the town: no more lease.',
  debtFull: 'In debt: sell something or wait for income.',
  debt: 'In debt: take a loan under Money.',
  bank: 'Take a loan under Money to build a hotel.',
} as const

/** The town he owns (R398): its card, and what is said once of each thing he does there. */
export const SAY_TOWN = {
  none: 'Your town',

  roofs: 'Roofs', asWas: 'Original', square: 'Statue', nobody: 'Nobody',
} as const

export const ANIMAL_PLURAL: Readonly<Record<string, string>> = { velociraptor: 'raptors', dilophosaurus: 'dilophosaurs', tyrannosaurus: 'tyrannosaurs', gallimimus: 'gallimimus', triceratops: 'triceratops', stegosaurus: 'stegosaurs', diplodocus: 'diplodocus' }
