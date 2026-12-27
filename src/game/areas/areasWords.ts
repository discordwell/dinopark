/** Every word the areas' screen says. No coined word stands without the thing it names; the people who run a heart speak for it. */
import type { Says } from '../app/gameSave.ts'
import { KEY } from '../../core/view/keyNames.ts'
import type { AreaRefusal } from '../../core/areas/acts.ts'
import { emptyOf } from '../../core/areas/empty.ts'
import type { Found } from '../../core/areas/places.ts'
import type { NoRoomHere } from '../../core/areas/roomHere.ts'
import { windowSees, type IsleReading, type ResortReading } from '../../core/areas/reading.ts'
import type { Better } from '../../core/view/betterRide.ts'
import { BROUGHT_TO } from '../../core/view/lineWords.ts'
import type { Sight } from '../../core/areas/ride.ts'
import type { Shy } from '../../core/areas/rideHere.ts'
import type { IsleRun } from '../../core/areas/run.ts'
import type { Show } from '../../core/areas/net.ts'
import { PIECE_ID } from '../../core/areas/site.ts'
import { looseBy } from '../../core/areas/roamers.ts'
import { houseName } from '../../core/areas/resortNames.ts'
import type { Area, Range } from '../../core/areas/state.ts'
import { HEART, HOLD, NET, RATING, areaSpec, type AreaId, type HeartId, type LetterId, type PieceKind, type WishId } from '../../core/data/areas.ts'
import type { Tag } from '../../core/data/frontBack.ts'
import type { NightReport } from '../../core/frontback/morning.ts'
import type { Shelf, Tile, Where } from '../../core/areas/where.ts'
import { KIND, isPath, type FbPen } from '../../core/frontback/park.ts'
import { daysAt } from '../../core/running/clock.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { PLATE } from '../../core/view/gardenWords.ts'
import { esc, money, moneyDelta } from '../builder/panels.ts'
import { ONE_OF } from './breedWords.ts'

export const LETTER_FROM: Readonly<Record<LetterId, string>> = { council: 'Island council', tourism: 'Tourist Board', paper: 'The Sunday paper', investors: 'The investors', airline: 'The airline', television: 'The television people', cruise: 'The cruise line', record: 'The Book of Records' }

/** The first screen's Continue card for an island. */
export const WHERE_ISLE = ({ isle, tick }: Pick<IsleRun, 'isle' | 'tick'>): string => {
  const areas = isle.areas.length
  // Once the night is over the clock stands a tick before the next dawn.
  return `The island, day ${daysAt(tick + 1) + 1}, ${areas === 1 ? 'one area' : `${areas} areas`}`
}
/** Where a game left in the night stands. */
export const WHERE_NIGHT = ({ isle }: Pick<IsleRun, 'isle'>): string => `The island, the night of day ${isle.day + 1}`
/** What the title and the list of games say of either. */
export const SAYS_ISLE = (r: Pick<IsleRun, 'isle' | 'tick'>): Says => ({ where: WHERE_ISLE(r), ...(r.isle.guests > 0 ? { guests: `${r.isle.guests} guests` } : {}) })
export const SAYS_NIGHT = (r: Pick<IsleRun, 'isle'>): Says => ({ where: WHERE_NIGHT(r) })

/** The strip: what is counted, and whose it is while nobody asks. */
export const STRIP = { counts: 'on the island', done: 'The island',
  /** Under a letter whose number is only passed by those who have come for a day of his own (D324). */
  homeTonight: 'They go home tonight: we count who sleeps here.',
  /** Before the first of them has a place (R421). */
  cameSays: (n: number): string => (n === 1 ? 'One of yours came over with you.' : `${n} of yours came over with you.`) } as const
/** Under a letter's stamp. */
export const STAMPED: Readonly<Record<'met' | 'late' | 'more' | 'missed', (paid: string, day: number) => string>> = {
  met: (paid) => `${paid}.`,
  late: (paid) => `${paid}, for being late.`,
  more: (_, day) => `They wait till day ${day}.`,
  missed: () => 'They stopped waiting.',
}
/** What a letter's number counts. */
export const GUESTS_AT_ONCE = 'guests at once'

/** What an animal's card says besides, on the island. */
export const ANIMAL_NOTE = {
  zoo: 'Came with us from the zoo.',
  saddle: 'The grooms can saddle it.',
  /** For some days after the big night: whether it was out, and what it and he had with each other. */
  thatNight: (n: NonNullable<FbPen['thatNight']>): string => {
    const was = n.struck ? ', and you shot at it' : n.held ? ', and you did not shoot it' : n.met ? ', and it stood before you' : ''
    return `${n.out ? 'Out' : 'In its pen'} in the night of day ${n.day}${was}.`
  },
  coat: 'Nobody has seen a coat like it: it draws as a first.',
  look: 'No other here looks like this: it draws as a first.',
  pair: 'They come to see the two of them.',
  drawn: 'You drew it: half as many more come for it.',
  breed: (name: string): string => `They come to see ${ONE_OF(name)}: it draws as a first.`,
  sees: (what: string): string => `A tower here would see ${what}.`,
  near: (names: readonly string[]): string => `From here you also see ${names.slice(0, 3).join(', ')}: three of a kind make a viewing tower.`,
  loud: (by: 'strip' | 'guns'): string => (by === 'strip' ? 'The planes scare it off its front.' : 'The guns scare it off its front.'),
  walk: (back: number): string => `${Math.round(back * 100)}% turn back: too far from their beds and from the road.`,
} as const

/** On the card of one that runs loose on a range (R425). */
export const LOOSE_SAYS = {
  does: { walks: 'Out for a walk', runs: 'Running', eats: 'Grazing', looks: 'Looking about' },
  where: (jeeps: boolean, others: number): string => `Runs free on the ${jeeps ? 'jeep range' : 'range'}${others > 1 ? `, with ${others} others` : others === 1 ? ', with one other' : ''}.`,
  seen: (guests: number, jeeps: boolean): string => (guests > 0 ? `${guests} ${guests === 1 ? 'guest' : 'guests'} a day ${jeeps ? (guests === 1 ? 'drives by it in a jeep' : 'drive by it in the jeeps') : guests === 1 ? 'looks over that fence' : 'look over that fence'}.` : jeeps ? 'No jeep has driven by it yet.' : 'Nobody comes by that range yet.'),
  led: 'The herd takes after it.',
  /** Whose young it is, where anybody knows. */
  of: (parents: readonly string[]): string => `The young of ${inARow(parents)}.`,
} as const

/** What would hold an animal that is about to try its fence. */
/** 'thrill': a strong fence would, and make the place so safe that fewer come: it is said, and nobody presses for it (day-3, D93: "the game itself had asked for the fences"). */
export type Cure = 'feed' | 'fence' | 'thrill' | 'station' | 'none'
const two = (names: readonly string[]): string => names.join(' and ')
/** How safe an area is, how safe it would be, and how many fewer would come for it. */
export interface SafetyIs { readonly now: number; readonly then: number; readonly fewer: number }
/** Under what makes a place safer, before the click: guests like it from 3 to 7 (RATING.comfort). `more`: guests more, or fewer. */
export const SAFER = (now: number, then: number, more: number): string => `Safety here from ${now} to ${then} of 10: ${more < 0 ? `${-more} fewer would come` : `${more} more would come`}`
/** THREAT, pointed at and clicked (R332): who, where, and what to do about it. */
export const THREAT_NEXT = (names: readonly string[], area: string, rest: boolean, cure: Cure, m: number, untried: boolean, wired: readonly string[] = names, safe: SafetyIs | null = null): string => {
  const strong = untried ? 'Its electric fence stops the first try.' : 'Its electric fence stops one try in two.', at = area.replace(/^The /, 'the ')
  const lead = rest ? `Nothing tries the fence for a while; ${two(names)} would be first, at ${at}.` : `Next to try the fence: ${two(names)}, at ${at}.`, wire = wired.length < names.length ? ` for ${two(wired)}` : ''
  return `${lead} ${cure === 'feed' ? `${names.length > 1 ? 'They are' : 'It is'} hungry: put a keepers’ yard nearer.` : cure === 'fence' ? `An electric fence${wire} stops the first try, then one in two: ${money(m)}.`
    : cure === 'thrill' ? `With an electric fence ${safe?.fewer} fewer would come: guests like some danger.`
    : cure === 'station' ? `${strong} No guard station is near.` : strong}`
}
/** Whoever looks after it, aloud, once, as it begins. */
export const THREAT_WARNS = (all: readonly string[], cure: Exclude<Cure, 'thrill'>, fenceM: number, wired: readonly string[] = all): string => {
  // Who has a strong fence already is not told off for its wire (day-3, D94).
  const names = cure === 'fence' ? wired : all, many = names.length > 1, who = two(names)
  return cure === 'feed' ? `${who} ${many ? 'are' : 'is'} hungry and at the fence: put a keepers’ yard nearer.`
    : cure === 'fence' ? `${who} ${many ? 'keep' : 'keeps'} trying the wire: an electric fence costs ${money(fenceM)}.`
      : `${who} ${many ? 'are' : 'is'} at the electric fence${cure === 'station' ? ', and no guard station is near' : ''}.`
}
/** Why fewer want to come than this morning, where one thing is most of it (breeds-1: from 255 to 247 in a day, "I never learned why"). */
export const WANT_LESS: Readonly<Record<'young' | 'hungry' | 'gone' | 'rating' | 'worse', (n: number, name: string) => string>> = {
  young: (n) => `${n} fewer want to come: the young have grown or gone`, hungry: (n, name) => `${n} fewer want to come: ${name} is hungry`,
  gone: (n, name) => `${n} fewer want to come: ${name} is not in its pen`, rating: (n, name) => `${n} fewer want to come: the safety of ${name.replace(/^The /, 'the ')} has changed`,
  worse: (n, name) => `${n} fewer want to come: ${name} is seen less well`,
}

/** Where a jeep range is opened for hunting, with somebody on it who has a name: before anything else (day-7, D395: "'Hunting: guests come to shoot' under the names of Basil's children: shuddered"). */
export const HUNT_SPARES = 'No animal with a name is shot, and none of the herd.'
/** Under the two buttons of a jeep range: what hunting is (breeds-4 left the button alone for seventeen days). `pack`: the hunters on it, by name, and how many he keeps; `headM`: what a guest pays for one. */
export const HUNT_SAYS = (on: boolean, pack: { readonly name: string; readonly keep: number } | null, headM: number): string =>
  !pack ? 'Hunting: guests pay to shoot raptors, but nothing here hunts yet.'
    : `${on ? 'Guests' : 'Hunting: guests'} shoot the ${pack.name} over the ${pack.keep} you keep, for ${money(headM)} each. ${HUNT_NOISE}`
/** What it costs besides. */
const HUNT_NOISE = 'Fewer come to look, and beds and pens near mind the guns.'

/** Some days before a herd is as many as its ground feeds, what comes then (D396). It is so (range.ts herdNight): they breed toward that number, reach it, and nobody has to go. */
export const HERD_FULL = (n: number): string => `There is grass here for ${n}: then they stop having young.`

/** Who speaks for a heart, and what each asks for. */
export const HEAD: Readonly<Record<HeartId, string>> = { landing: 'Hotel manager', stables: 'Head groom', safari: 'Safari guide', aviary: 'Falconer', hatchery: 'Head nurse', high: 'Head keeper', woods: 'Head keeper', townroad: 'Head keeper' }
/** A wish somebody else asks for, though it is that heart's: the big game hunter who comes by the lodge (the owner's, 2026-12-19). */
const ASKS: Partial<Readonly<Record<WishId, string>>> = { raptorHeads: 'Big game hunter', rexHead: 'Big game hunter' }
export const askerOf = (heart: HeartId, wish: WishId | null): string => (wish && ASKS[wish]) || HEAD[heart]
/** What is said aloud as a wish comes: this one alone, for its words are the owner's. Every other stands in its row (WISH_SHORT), and is not said as well (R442). */
export const WISH_SAYS: Readonly<Partial<Record<WishId, string>>> = {
  // The owner's words, 2026-12-19: "man, I sure would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge."
  rexHead: "Man, I sure would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge.",
}
/** Beside the purse as somebody pays (day-3, D82: "+$7.0M, and I could not find the money"). */
export const PAID_BY = (who: string, m: number): { readonly m: string; readonly for: string } => ({ m: moneyDelta(m), for: `from ${who.charAt(0).toLowerCase()}${who.slice(1)}` })
/** What a tower sees three of. */
export const KIND_SEEN: Readonly<Record<Tag, string>> = {
  jurassic: 'three kinds from the Jurassic', cretaceous: 'three kinds from the Cretaceous', large: 'three big kinds', colossal: 'three giant kinds', hunter: 'three kinds of hunter', grazer: 'three kinds of plant-eater',
}
/** A wish in the few words of its card. */
export const WISH_SHORT: Readonly<Record<WishId, string>> = {
  quietBeds: 'A resort out of earshot of the planes', roomView: 'A resort with two things to look at', threeStars: 'Animals here with three stars',
  tower: 'A tower that sees three that go together', threeViews: 'One resort, things to look at', sixStars: 'Animals here with three stars', manySaddles: 'Riders the animals can carry', grandLoop: 'Things to see on the loop', station: 'Safety on the open range', greatRange: 'Squares of range at the jeep gate',
  loop: 'A riding loop, squares long', saddles: 'Animals the grooms can reach', loopWater: 'The loop past water', loopClear: 'Sights on a loop nothing crosses', loopHunter: 'The loop past a hunter',
  range: 'Squares of range at the jeep gate', prey: 'Plant-eaters on the jeep range', hunters: 'Raptors on it, and hunting open', breeding: 'Hunters and plant-eaters on a second range', lodgeBeds: 'A resort here, away from the guns',
  raptorHeads: 'Raptors shot on the range', rexHead: 'A tyrannosaur shot on the jeep range',
  lookout: 'A lookout that sees them fly', dive: 'Water under the net', flock: 'Pteranodons under the net', cliffBeds: 'A resort that looks out on them', greatNet: 'Squares under the net', allShows: 'Things guests see them do',
  pair: 'Two of a kind that can see each other', calls: 'Kinds of young with a grown one in sight of the yard', teeth: 'Hunters and plant-eaters both laying', away: 'Raised here, standing in other areas', fullYard: 'Young in the yard at once', rexEgg: 'A tyrannosaur’s egg',
}

/** The rule a wish hangs on, for whoever clicks its row; null where its row says all of it. The tower's is by what stands there, so that nobody hunts for one that cannot be (isle-4b: ten clicks, and none to be found). */
export const WISH_RULE = (wish: WishId, at: Where | null, toothed = false): string | null => {
  if (wish === 'prey' && toothed) return 'What hunts there goes hungry without two dozen plant-eaters.'
  if (wish === 'breeding') return 'Guests shoot them faster than they breed on one range.'
  if (wish === 'flock') return 'Ten fly as a flock, which takes a larger net.'
  if (wish === 'teeth') return 'None lays in sight of a hunter: houses hide it.'
  if (at?.on !== 'tower') return null
  const { tower: t } = at, three = KIND_SEEN[t.tag]
  return t.with ? `With ${t.with.name ?? `a ${animalName(t.with.species).toLowerCase()}`} there one platform sees ${three}: a tower fits.` : `From ${t.sees[0]}’s platform they see ${three}: its card has the tower.`
}
export const WISH_SHORT_NOW = (wish: WishId, at: Where): string => (at.on === 'tower' ? `A tower that sees ${KIND_SEEN[at.tower.tag]}` : WISH_SHORT[wish])
/** The tools' shelves, as their tabs say. */
export const SHELF_NAME: Readonly<Record<Shelf | 'garden' | 'rides', string>> = { animals: 'Animals', build: 'Build', range: 'Range', loop: 'Loop', net: 'Net', young: 'Young', garden: 'Garden', rides: 'Rides' }
const TILE_NAME = (t: Tile): string => (t.startsWith('lot:') ? (ANIMAL_PLURAL[t.slice(4)] ?? t.slice(4)) : { resort: 'a resort', station: 'a guard station', fence: 'a new range', hunting: 'open it for hunting', loop: 'draw a loop', mast: 'a mast', lookout: 'a lookout', flyer: 'a pteranodon' }[t as Exclude<Tile, `lot:${string}`>])
/** Under an ask, where it is done: a click leads there. */
export const WHERE_SAYS = (at: Where, area: Area): string =>
  at.on === 'shelf' ? (at.tile ? `${SHELF_NAME[at.shelf]}: ${TILE_NAME(at.tile)}` : SHELF_NAME[at.shelf])
    : at.on === 'range' ? 'On the range’s sign'
      : at.on === 'pen' ? `On ${area.site.pens.find((p) => p.id === at.pen)?.name ?? 'its'}’s card`
        : at.tower.with ? 'Show me where' : `On ${at.tower.sees[0]}’s card`
/** What is in hand is the one that makes the tower asked for: whose ground the gold is. */
export const FOR_TOWER = (at: Extract<Where, { on: 'tower' }>, area: Area): string => {
  const { pen, tag, with: w } = at.tower, whose = pen === null || (w?.act.do === 'site' && w.act.action.type === 'move' && w.act.action.id === pen) ? 'its own' : `${area.site.pens.find((p) => p.id === pen)?.name ?? ''}’s`
  return `On the gold, ${whose} platform sees ${KIND_SEEN[tag]}: ${whose === 'its own' ? 'its' : whose} card then has the tower.`
}

export const HELD_BY = (r: IsleReading): string => {
  const want = Math.round(r.wanted)
  if (r.heldBy === 'beds') {
    if (r.rooms >= r.beds) return `${want} want to come, for ${r.rooms} rooms`
    // Why the rest are not let: breeds-2 read "180 rooms let, of 200", took it for the planes' seats and paid $28M for larger ones.
    const empty = new Map<string, number>(), at = new Map<string, string>()
    for (const a of r.areas) for (const h of a.resorts) {
      const name = a.area.site.pens.find((p) => p.id === h.bellows)?.name ?? 'somebody'
      for (const [why, n] of h.joined ? [[h.loud === 'guns' ? 'the guns are too loud' : 'the planes are too loud', h.emptied.noise], [`${name} is too loud`, h.emptied.voice]] as const : [['no path to the door', h.beds]] as const) {
        if (n <= 0) continue
        empty.set(why, (empty.get(why) ?? 0) + n)
        if (!at.has(why)) at.set(why, `${houseName(h.resort)} at ${areaSpec(a.area.id).name.replace(/^The /, 'the ')}`)
      }
    }
    const why = [...empty].sort((p, q) => q[1] - p[1])[0]?.[0]
    // Which house it is (day-4, D223: "which hotel, and what to do, never understood"); what would help is on its card, one click on this away.
    return `${want} want to come, for ${r.rooms} rooms, and ${r.beds - r.rooms} stand empty${why ? `: ${why} for ${at.get(why)}` : ''}`
  }
  if (r.heldBy === 'seats') return `${want} want to come: the planes seat ${r.seats}`
  return `${want} want to come, and we have ${r.rooms} rooms`
}

/** Guests an area's safety keeps from coming: they like it from 3 to 7 of 10 (RATING.comfort, the owner's band). */
export const KEPT_AWAY = (area: string, guests: number, rating: number): string => `${guests} guests keep away: ${area.replace(/^The /, 'the ')} is ${rating < 5 ? 'not safe enough' : 'too safe to be a thrill'}, ${rating} of 10`

/** What stands in a heart, as somebody points at it. */
const PIECE: Readonly<Record<PieceKind, string>> = {
  strip: 'the runway', hotel: 'the hotel', barn: 'the barn', treats: 'the treat store', rideYard: 'the riding yard', lodge: 'the lodge', jeepYard: 'the jeep yard', gunRoom: 'the gun room', gorge: 'the gorge',
  nestHouse: 'the house of nests', incubator: 'the egg hall', nursery: 'the young ones’ yard', silo: 'the silo',
}
/** A range of his by who runs on it: "the open range" is an area of the island, and was said of his own meadow at the landing (day-7, D365). */
export const RANGE_OF = (r: Pick<Range, 'prey' | 'pack' | 'named'>): string => { const of = r.prey ?? r.pack; return r.named?.length ? `${r.named[0]!.name}’s range` : of ? `the ${animalName(of.kind).toLowerCase()} range` : 'your empty range' }
/** A thing of an area by its name: "Fig’s pen", "Late Breakfast", "the hotel" (R330: "Something stands in the way" never said what). */
export function THING(area: Area, id: number): string {
  const { site } = area, pen = site.pens.find((p) => p.id === id), empty = emptyOf(site, id), house = site.buildings.find((b) => b.id === id)
  if (pen) return `${pen.name}’s pen`
  if (empty) return `${empty.name}’s empty pen`
  if (house) return house.kind === 'station' ? 'the guard station' : house.kind === 'lab' || house.kind === 'yard' ? 'the keepers’ yard' : house.kind === 'control' ? 'the command center' : 'the way in'
  if (area.nursery?.id === id) return 'the nursery'
  const hotel = area.resorts.find((r) => r.id === id), range = area.ranges.find((r) => r.id === id)
  if (hotel) return houseName(hotel)
  if (range) return RANGE_OF(range)
  if (area.sky?.lookouts.some((l) => l.id === id)) return 'the lookout'
  if (site.lines?.some((l) => l.id === id)) return 'the gondola'
  if (site.coasters?.some((l) => l.id === id)) return 'the coaster'
  const piece = HEART[area.id].pieces[id - PIECE_ID]
  return piece ? PIECE[piece.what] : 'a house'
}
const capped = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1)
const low = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1)
/** What stands on a square of an area, as a sentence. */
const STANDS_IN_WAY = (area: Area, cell: number): string => { const k = area.site.kind[cell]!; return isPath(k) ? "On the guests' path" : k === KIND.lane ? "On the keepers' lane" : `${capped(THING(area, area.site.owner[cell]!))} is in the way` }

/** What a refusal says at the pointer: a few words. `area` names what is in the way; `anyWay`: the hand has tried every way round there (R312). */
export const REFUSED = (r: AreaRefusal, area?: Area, anyWay = false): string => {
  if (anyWay && (r.code === 'front-blocked' || r.code === 'back-blocked')) return 'It wants a free square before it and one behind'
  if (anyWay && r.code === 'door-blocked') return 'It wants a free square before its door'
  if (area && r.code === 'ground') { const t = area.site.terrain[r.cell]; return t === 'water' ? 'In the water' : t === 'ridge' ? 'On the rocks' : t === 'forest' ? 'In the trees' : 'Not on this ground' }
  if (area && r.code === 'occupied') return STANDS_IN_WAY(area, r.cell)
  if (area && r.code === 'touches-pen') return `Leave one free square beside ${THING(area, area.site.owner[r.cell]!)}`
  switch (r.code) {
    case 'cash': return `Needs ${money(r.priceM)}`
    case 'occupied': case 'touches-pen': return r.code === 'occupied' ? 'Taken' : 'Leave one free square between two pens'
    case 'ground': return 'Not on this ground'
    case 'front-blocked': return `No free square before it for guests: turn it (${KEY.turn})`
    case 'back-blocked': return `No free square behind it for keepers: turn it (${KEY.turn})`
    case 'door-blocked': return `No free square before its door: turn it (${KEY.turn})`
    case 'no-path': return 'No path can reach it'
    case 'no-lane': return 'No keeper can reach it'
    case 'off-site': case 'parcel-closed': return 'Not our land'
    case 'ride': return 'On the riding loop'
    case 'gate': return 'In front of a gate'
    case 'small': return `${r.have} of ${r.least} squares`
    case 'most': return 'No more here'
    case 'bank': return 'The bank says no'
    case 'out': return 'It is out: first it comes home'
    case 'other': return `${animalName(r.kind)} live here`
    case 'open-loop': return 'Bring it home to the blue arch'
    case 'no-jeeps': return 'Only at the jeep gate'
    case 'nothing-to-eat': return 'Nothing here for it to eat'
    case 'net': return 'Under the net'
    case 'rock': return 'A mast stands on rock'
    case 'rope': return r.squares > NET.reach ? `Rope for ${NET.reach} squares, and this is ${r.squares}` : 'Another mast hangs from it'
    case 'covers': return r.what === 'resort' ? 'It would cover the resort' : 'It would cover the range'
    case 'room': return `The net has room for ${r.room}`
    case 'young': return 'Still too small'
    case 'lived-in': return 'Somebody lives in it'
    case 'other-size': return 'It wants a pen of another size'
    case 'has-nursery': return 'One nursery to an area'
    case 'unseen': return 'They cannot see each other'
    case 'no-lab': return 'The laboratory is in the hatchery'
    case 'no-jar': return 'There is no sample of it'
    case 'no-lamp': return 'No lamp is free'
    case 'not-it': return 'Not what they asked for'
    case 'not-for-sale': return 'Not for sale yet'
    case 'no-view': return r.want === 3 ? 'It would see no three that go together' : 'It would see no five that go together'
    case 'fixed': return 'It came with the land'
    default: return NOT_HERE_YET
  }
}

/**
 * Under what is in hand, for as long as it is there (R330): the gold ground is its place, or the one click that would make
 * it one, and what that click is on its button. `it`: who or what is in hand; `area`: the ground looked over.
 */
/** On the row of what fits nowhere in the area in view: where it would. */
export const NO_ROOM_HERE = (no: NoRoomHere): string => ('nextM' in no ? `No room here. More land: ${money(no.nextM)}` : no.in ? `No room here, but in ${areaSpec(no.in).name.replace(/^The /, 'the ')}` : 'No room here')
/** `mates`: he breeds its kind, or brought it here himself, and would know whether a second one has room beside it. */
/** A refusal these words do not know: isleNo.ts handNo has a sentence for each, and says that. */
export const NOT_HERE_YET = 'Not here'
export const ROOM_SAYS = (it: string, area: Area, areaName: string, f: Found, needs: number | null, mates = false, runs: string | null = null, asked: { readonly from: string; /** Neither here nor by one click: what is said of the rest of the ground stands after it. */ readonly none: boolean; readonly other: string } | null = null): { readonly text: string; readonly button: string | null; readonly good: boolean } => {
  if (asked?.none) {
    const rest = ROOM_SAYS(it, area, areaName, f, needs, mates, runs), no = `No ground here is as ${low(asked.from)} wants it.`
    return f.both ? { text: `${no} ${capped(areaSpec(f.both).name.replace(/^The /, 'the '))} has room for both: ${it} first, then ${asked.other} on the violet.`, button: null, good: false } : { ...rest, text: `${no} ${rest.text}` }
  }
  const { best, makes } = f, unfed = best !== null && needs !== null && best.way.fed === 0
  if (best && !unfed && asked) return { text: `On the gold ${low(asked.from)} would have it: ${money(best.way.priceM)}.`, button: null, good: true }
  if (best && !unfed) return { text: `Gold is the best place here for ${it}, ${money(best.way.priceM)}.${!mates ? '' : best.way.mate === 1 ? ' Another of its kind fits in its sight.' : best.way.mate === 0 ? ' No mate fits in its sight.' : ''}`, button: null, good: true }
  const lead = runs && !asked ? `${unfed ? `No keeper reaches a place for ${it} here.` : `No pen for ${it} fits here yet.`} ${runs}` : asked ? `${unfed ? `No keeper reaches ground here that ${low(asked.from)} would have.` : `No ground here is as ${low(asked.from)} wants it yet.`}` : unfed ? `No keeper reaches a place for ${it} here.` : `${capped(it)} fits nowhere here yet.`
  if (makes) {
    const what = makes.what === 'yard' ? 'A keepers’ yard' : makes.what === 'crate' ? null : THING(area, makes.id), m = money(makes.priceM)
    // An animal that has room then, and nobody more who comes for it all: said before he pays (day-3, D205).
    const nobody = needs !== null && Math.round(makes.brings) < 1 ? ' It brings no more guests.' : ''
    return makes.what === 'crate' ? { text: `${lead} With ${area.site.pens.find((p) => p.id === makes.id)?.name ?? 'somebody'} in a crate there is room on the gold.${nobody}`, button: `Crate up ${area.site.pens.find((p) => p.id === makes.id)?.name ?? ''} ${m}`, good: false }
      : makes.what === 'yard' ? { text: `${lead} ${what} on the blue ground would do it.${nobody}`, button: `Build the yard there ${m}`, good: false }
        : { text: `${lead} With ${what} on the blue ground it has the gold.${nobody}`, button: `Move ${what} there ${m}`, good: false }
  }
  if (f.elsewhere) return { text: `${lead} ${f.elsewhere.ours ? 'It has a place in' : 'It would have one in'} ${areaSpec(f.elsewhere.area).name.replace(/^The /, 'the ')}.`, button: f.elsewhere.ours ? 'Go there' : 'Have a look', good: false }
  if (runs && !asked) return { text: lead, button: null, good: false }
  return { text: `${lead}${needs === null ? '' : ` It wants ${needs} squares each way and one free round them.`}`, button: null, good: false }
}

/** What he was refused for last, as something the ground he is shown is free of. */
const FREE_OF = (r: AreaRefusal, area: Area): string => {
  if (r.code === 'occupied' || r.code === 'touches-pen') {
    const k = area.site.kind[r.cell]!
    return isPath(k) ? 'clear of the guests’ path' : k === KIND.lane ? 'clear of the keepers’ lane' : `${r.code === 'touches-pen' ? 'a free square away from' : 'clear of'} ${THING(area, area.site.owner[r.cell]!)}`
  }
  if (r.code === 'front-blocked' || r.code === 'back-blocked') return 'with a free square before and behind'
  return r.code === 'door-blocked' ? 'with a free square before its door' : 'and nothing is in its way'
}
/** To somebody refused again and again with the same thing in the hand (D350): the nearest ground to there that would do, and why it does. */
export const NEAREST_SAYS = (it: string, r: AreaRefusal, area: Area): string => `Gold is the nearest ground to there for ${it}: ${FREE_OF(r, area)}.`

export const SIGHT_NAME: Readonly<Record<Sight, string>> = {
  gallimimus: 'gallimimus', stegosaurus: 'stegosaurus', triceratops: 'triceratops', diplodocus: 'diplodocus', dilophosaurus: 'dilophosaurus', velociraptor: 'velociraptor', tyrannosaurus: 'tyrannosaur',
  herd: 'a herd', hunt: 'hunters loose', water: 'water', woods: 'woods', rocks: 'rocks',
} as Readonly<Record<Sight, string>>
/** What guests see the pteranodons do, as the end of "They ...". */
export const SHOW_SAYS: Readonly<Record<Show, string>> = { circle: 'circle', hang: 'hang from the rocks', dive: 'dive for fish', glide: 'glide the length of it', flock: 'fly as a flock' }
/** `Rook`, `Rook and Moss`, `Rook, Moss and Fig`; nothing for none. */
export const inARow = (names: readonly string[]): string => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? '')
export const showsSay = (shows: readonly Show[]): string => inARow(shows.map((s) => SHOW_SAYS[s]))
export const VIEW_NAME = (v: string): string => (v.startsWith('ride:') ? esc(v.slice(5)) : v === 'herd' ? 'a herd' : v === 'pack' ? 'the pack among it' : v === 'flyers' ? 'the pteranodons' : v === 'water' ? 'water' : v === 'voice' ? 'an animal with a high voice' : `a ${v}`)
/** What a resort has before its windows, each by the name it goes by here: an animal's own, two of a kind together, for a window counts a kind once (day-3, D88: "what counts as a thing to look at?"). */
export const WINDOWS = (area: Area, r: Pick<ResortReading, 'views' | 'sees' | 'sings'>): string[] => r.views.map((v) => {
  const at = windowSees(v)
  if (at) return esc(BROUGHT_TO[at.kind]?.(area.site.pens.find((p) => p.id === at.pen)?.name ?? '') ?? '')
  const who = r.sees.flatMap((id) => area.site.pens.find((p) => p.id === id && p.species === v)?.name ?? []), out = v === 'herd' ? r.sees.flatMap((id) => looseBy(area, id)?.who.name ?? []) : []
  if (out.length) return `${VIEW_NAME(v)} with ${esc(inARow(out))} in it`
  return v === 'voice' ? `${esc(area.site.pens.find((p) => p.id === r.sings)?.name ?? '')}’s high voice` : who.length ? esc(two(who)) : VIEW_NAME(v)
})
/** With a resort in the hand, where a square beside this one gives its windows more (core/areas/windowOver.ts). `names`: as WINDOWS has them, HTML already. */
export const WINDOW_OVER = (has: number, names: string): string => (has ? `One square over it would have ${names} before its windows as well` : `One square over it would look out on ${names}`)
/** Under a resort in the hand and on its card, while there is room for one more: what a window counts and what it does not. */
export const WINDOW_WANTS = (has: number, m: number): string => `${has === 0 ? 'One thing' : has === 1 ? 'A second thing' : 'A third thing'} before its door is ${money(m)} a night more: water, animals, rides.`
/** Why the rooms in the hand would bring nobody: as many as want to come have a bed, or the planes are full (day-3, D92: "-0.5M a day"). */
export const ROOMS_EMPTY = (held: IsleReading['heldBy'], wanted: number, rooms: number, seats: number): string => (held === 'seats' ? `They would stand empty: the planes seat ${seats}, and are full` : `They would stand empty: ${wanted} want to come, for ${rooms} rooms we have`)

/** What stands in each heart, for the card of an area for sale. */
export const HEART_SAYS: Readonly<Record<HeartId, string>> = {
  landing: 'The runway, the hotel, the command center.',
  stables: 'Two barns, a riding yard, a treat store and one gallimimus.',
  safari: 'A lodge, a jeep yard and a gun room on open range.',
  aviary: 'A gorge, a net over it and two pteranodons.',
  hatchery: 'Three houses of nests, a laboratory, a yard and one stegosaurus.',
  high: 'Bare high ground among rocks.',
  woods: 'Bare ground among old trees.',
  townroad: 'Bare ground before the town, the dearest of the three.',
}
/** The areas nobody has built a heart in yet. */
export const WILD_SAYS: Readonly<Record<Exclude<AreaId, HeartId>, string>> = {
  lake: 'Wild.',
}

export const SAY = {
  /** On a tile that buys at one click, once it was clicked. */
  buyFor: (m: number): string => `Buy for $${m.toFixed(0)}M?`,

  landed: 'The animals came in crates: put each one where you want it.',
  /** The money's panel on the first day, till what a day costs has stood in his way (R421): a press shows all of it. */
  dayCosts: 'What a day costs',
  crates: 'Guests come by the path in front, keepers by the lane behind.',
  firstBeds: (rooms: number): string => `Only ${rooms} rooms are let: build a resort for more guests.`,
  wild: 'The council now sells the bare ground of the island too.',
  /** As the first crate with a statue in it is opened (R329). */
  itsStatue: (name: string): string => `${name}’s statue is in the Garden, and costs nothing to stand up.`,
  /** The crate from the zoo, under the rides' tile until its cabins hang (R288). */
  cabins: (name: string): string => `The cabins of ${name} came over: the first line hangs them.`,
  /** His coaster came over on paper (R325). */
  drawing: (name: string): string => `The drawing of ${name} is under Rides, at half its price.`,
  /** All of it came: it was paid for in the zoo's last year. */
  shipped: (name: string): string => `All of ${name} is under Rides, for the price of its path.`,
  gondola: 'A gondola carries people who would not walk: it is under Rides.',
  gondolaCrate: (name: string): string => `The cabins of ${name} are under Rides: a line hangs them.`,
  buy: 'We can afford the next piece of the island: zoom out.',
  /** Who answers a siren in an area with no station of its own. */
  farOff: 'No station stands there: ours come by the road.',
  onTheSpot: (road: number): string => `Men on the spot. Now they come by the road, ${road} seconds`,
  mended: (name: string): string => `${name}’s fence stands again.`,
  night: 'They sleep where there are rooms; planes bring more in the morning.',
  /** The morning after, once one of those who came home has said good morning; or where none of them lives, and nobody has (R408). */
  mending: 'The keepers are out mending the fences.',
  /** The first words after a night from before the men were kept: who is not there to hear them. Those the cut took were on no card of the night's (R160), so it says when. */
  morning: (fallen: NightReport['fallen']): string => {
    const [died, before] = [fallen.filter((f) => !f.cut), fallen.filter((f) => f.cut)].map((of) => inARow(of.map((f) => f.name)))
    const lost = died && before ? ` We lost ${died} in the night, and ${before} as it began.` : died ? ` We lost ${died}.` : before ? ` We lost ${before} as the night began.` : ''
    return `The keepers are out mending the fences.${lost}`
  },
  starved: (n: number, what: string): string => `${n} ${what} starved: they ate faster than the herd breeds.`,
  tooMany: (what: string, nights: number): string => (nights <= 0 ? `Too many ${what} for this herd: some starve tonight.` : `Too many ${what} for this herd: some starve in ${nights} nights.`),
  dearer: (byM: number): string => `Once it is ours the others cost $${byM}M more.`,
  /** Over the purse, until they are paid: three players were in debt by them before they knew there were any (2026-12-22). */
  billsAt: (hour: number): string => `Bills at ${hour}:00`,
  /** Their own row, so that whoever wants money back finds it (R373); and on a station's card, what sends its men away. */
  guards: 'Guards, fences',
  guardsGo: 'Send them home',
  billsTake: (m: number, hour: number): string => `The bills at ${hour}:00 take ${money(m)}, more than this leaves`,
  leaseIs: (m: number, share: number, over: number, rich: number, more: number): string => `$${m}M, ${Math.round(share * 100)}% of what comes in over $${over}M, and ${Math.round(more * 100)}% over $${rich}M`,
  /** Under the bills, once a day has brought so much that the lease has its share (day-4, D145, D150: $17M gone on an afternoon, "do not know where"); and by the assistant, the first time. */
  leaseNow: 'The lease’s share',
  leaseFirst: (over: number, share: number): string => `Of all over $${over}M a day ${Math.round(share * 100)}% goes to the lease.`,
  givenStands: 'It came with the island, and stays where it is.',
  crosses: (riders: number): string => (riders > 0 ? `It would cross the loop: ${riders} fewer ${riders === 1 ? 'rider' : 'riders'}` : 'It would cross the riding loop'),
  inView: (names: readonly string[]): string => `Those who come to see ${names.length > 2 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(' and ')} would look at it`,
  /** On the tiles of the build tab, before anything teaches it the hard way. */
  stationDoes: (road: number, have: boolean): string => `Guards who catch what gets out, for ${money(HOLD.station)} a day: ${have ? 'we have one here' : road > 0 ? `none here, and by road it is ${road} seconds` : 'only the command center’s are here'}`,
  planesBring: (seats: number, more: number, rooms: boolean): string => `${seats} seats: ${more >= 1 ? `${more} more would come${rooms ? ', and then the rooms are full' : ''}` : rooms ? 'nobody more, the rooms are full' : 'nobody more wants to come yet'}`,
  rangeCosts: (sideM: number): string => `$${sideM.toFixed(2)}M for each square along the fence, and its gate’s path`,
  /** At the edge of an area, and from too high. */
  offGround: (area: string): string => `Outside ${area.replace(/^The /, 'the ')}`,
  front: (turn: string): string => `Its front looks ${turn}: ${KEY.turn} turns it`,
  noKeepers: 'No keeper yard feeds it here',
  /** D299: a yard is near enough, and `thing` lies between. */
  acrossLane: (thing: string): string => `Not fed: ${thing} is in the lane’s way`,
  farKeepers: (steps: number, reach: number): string => `Not fed: keepers ${steps} squares off, and they carry its food ${reach}`,
  fedFrom: (steps: number, reach: number): string => `Fed from ${steps} squares off, of ${reach} at most`,
  /** The one thing that would mend a place (R312). */
  /** Safety, where a hunter in the hand takes from it: which way is good, and what adds to it. */
  lessSafe: (from: number, to: number): string => `Less safe here, ${from} to ${to} of 10: a station adds ${RATING.station[0]}`,
  toLight: 'The dark ground is out of their reach, the light is not',
  /** The thing in hand stands beside the pointer, on the nearest ground that takes it (D294). */
  aside: (what: string): string => `${what.charAt(0).toUpperCase()}${what.slice(1)} is in the way there: this is the nearest place.`,
  /** With a hedge, a wall or trees in hand, for every violet spot at once. */
  layRow: 'All of the violet spots',
  toGold: 'The gold ground is in their reach',
  /** The panel at the left has the sentence that says what to move (ROOM_SAYS). */
  atLeft: 'What would help is said at the left',
  intoPen: (name: string): string => `Moves into ${esc(name)}’s pen, as it stands`,
  works: 'Guests see the works from its front',
  worksAll: 'Guests see the works: three squares off they do not',
  get turnFed() { return `Turned another way it is fed (${KEY.turn})` },
  get turnClear() { return `Turned another way they do not (${KEY.turn})` },
  farGrooms: (steps: number, reach: number): string => `No saddle: ${steps} squares from the grooms, and they walk ${reach}`,
  missesGate: 'The jeeps cannot get in: take in their gate',
  onlyJeeps: 'Only where the jeeps go',
  /** In the hand while a second range is fenced, before it is paid for (day-4, D156: $5.4M for a tyrannosaurus, and then "Only where the jeeps go"). */
  offJeeps: 'No tyrannosaurus and no hunting here: only where the jeeps go',
  eatsLarge: 'It eats triceratops',
  /** R425: of one let loose before whoever ran on a range kept its name; its keeper's, once. */
  back: (name: string): string => `${name} is out on the range.`,
  /** R425: true of it, and all of it. The line before this one was read as a kindness, and cost somebody five animals (day-7, 2026-12-27). */
  founds: (name: string, herd: 'none' | 'first' | 'second'): string => `Let ${name} run free here: ${herd === 'none' ? 'a herd you buy here takes after it' : `the herd takes after ${herd === 'second' ? 'them both' : 'it'}`}.`,
  /** Under it: nothing is done that cannot be undone. */
  foundsHome: 'You can fetch it home from its card.',
  /** Under one in the hand for which no pen has ground (D371): a range would take it; `area`: of another area, by its name, or null for one here. */
  runsOn: (area: string | null): string => (area === null ? 'It can run free on the range here.' : `It can run free on the range in ${area}.`),
  /** Over those in the list that hatched or were bought here and run on a range. */
  runFree: 'Running free',
  /** Whose the young one on a range is, and where its name goes (D373); and by its parent's keeper, the first time. */
  calfOf: (parents: readonly string[]): string => `Of ${inARow(parents)}`,
  calfName: 'Name it',
  calf: (parents: readonly string[]): string => `${inARow(parents)} ${parents.length > 1 ? 'have' : 'has'} a young one without a name.`,
  /** Among a herd of another kind; and one that hunts, with what it does there: `n` of them a night. */
  foundsAmong: (name: string, herd: string): string => `Let ${name} run free here, among the ${herd}.`,
  foundsHunter: (name: string): string => `Let ${name} run free here.`,
  huntsThere: (name: string, herd: string, n: number): string => `${name} will hunt the ${herd}, ${n} a night, but none with a name.`,
  wrongMeat: 'It eats only the triceratops on that range.',
  noRooms: 'No rooms for them yet',
  noSeats: 'No seats on the planes for them',
  /** In red before the click: a resort had been set with its back to everything for $22.4M (day-2, 2026-12-24). */
  get blindResort() { return `Looks out on nothing: ${KEY.turn} turns it` },
  /** Of one whose electric fence stayed behind (Crate.strong), at the zoo or round the pen another took over from it here: in the hand, and as it is set down. */
  wireHere: (zoo: boolean): string => `Its electric fence stayed ${zoo ? 'at the zoo' : 'round its old pen'}: plain wire here`,
  wantsFence: (name: string, m: number): string => `${name}’s electric fence stayed behind: another is ${money(m)}, on its card.`,
  /** On the card of one of his that is out on the riding loop, in place of what it does in its pen. */
  onLoop: 'Out on the loop, with somebody on its back',
  /** Over what was just set down, while the clock stands (R359). */
  /** On the open range's sign (day-4, D147): how many go, what they bring, all of them, and those of today had back. */
  /** What becomes of a herd nothing hunts, under its count (day-7, D396: "I ask myself what I do when it is full"). */
  fills: (n: number): string => `At ${n} they stop having young.`,
  herd: { sell: 'Sell', /** Where some on it have a name: they are not in the count (R425). */ named: 'Nobody with a name is sold.', home: (names: string, many: boolean): string => `Taken down, ${names} ${many ? 'go' : 'goes'} into ${many ? 'their crates' : 'its crate'}.`, all: (n: number): string => `All ${n}`, back: (n: number, what: string, m: number): string => `Take the ${n} ${what} back −${money(m)}` },
  justSet: { turn: 'Turn it', back: (m: number): string => (Math.abs(m) >= 0.05 ? `Take it back, ${moneyDelta(m)}` : 'Take it back'), /** Under it, where somebody paid for it as it was set down. */ why: (paidM: number): string => (paidM >= 0.05 ? `The ${money(paidM)} it brought goes back too` : ''), no: 'It can stand no other way here' },
  /** Beside a ride in hand: what it is to the place besides those who ride it (R358), and why hardly anybody would come for it there. */
  ride: {
    windows: (rooms: number, m: number): string => `${rooms} rooms would look out on it: ${moneyDelta(m)} a night`,
    far: (n: number, area: string): string => `${n} more would come the long way to ${area.replace(/^The /, 'the ')} for it`,
    shy: {
      path: 'Nobody comes: no path leads to it from their beds',
      walk: 'Hardly anybody comes: it is too long a walk from their beds',
      safety: 'Hardly anybody comes: people do not feel safe here',
      taste: 'Hardly anybody comes: too much for families, too tame for the bold',
      dull: 'Hardly anybody comes: little to see, and little to feel',
    } satisfies Readonly<Record<Shy, string>>,
    /** On its card, once it stands. */
    looks: (rooms: number): string => `${rooms} rooms look out on it.`,
    known: (n: number, area: string): string => `${n} come the long way to ${area.replace(/^The /, 'the ')} for it.`,
  },
  feeds: (names: readonly string[]): string => `Feeds ${names.join(', ')}`,
  loop: 'Click from the red arch to the blue; right-click takes one back.',
  /** In the hand before the first click: he had laid it from the wrong side (day-4, D134). */
  loopFrom: 'Out by the red arch, home by the blue',
  noWay: 'No way round: right-click takes a stretch back',
  range: 'Drag over the ground to fence it in, and again for more.',
  give: 'Drag over what the range should give back.',
  town: 'We own the town, and pay no more lease.',
  debtFull: 'We are in debt, and can build nothing until guests repay it.',
  debt: 'We are in debt: the bank lends, at the plus under the clock.',
  bank: 'For a resort the bank lends, at the plus under the clock.',
} as const

/** The town he owns (R398): its card, and what is said once of each thing he does there. */
export const SAY_TOWN = {
  none: 'Our town',
  says: 'Its name, its roofs and who stands on the square.',
  roofs: 'Roofs', asWas: 'As they were', square: 'On the square', nobody: 'Nobody',
} as const

export const ANIMAL_PLURAL: Readonly<Record<string, string>> = { velociraptor: 'raptors', dilophosaurus: 'dilophosaurs', tyrannosaurus: 'tyrannosaurs', gallimimus: 'gallimimus', triceratops: 'triceratops', stegosaurus: 'stegosaurs', diplodocus: 'diplodocus' }
