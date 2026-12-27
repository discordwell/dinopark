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

/** What each party says as its letter opens, under its ask. */
export const LETTER_SAYS: Readonly<Record<LetterId, string>> = {
  council: 'Show us the island can fill its beds.',
  tourism: 'People need a reason to come this far.',
  paper: 'Is it worth the flight? We are sending somebody.',
  investors: 'We were told this would be big.',
  airline: 'Fill our planes and we send larger ones.',
  television: 'We go live from your island. Look busy.',
  cruise: 'Our ship is two days out. Is there anybody there?',
  record: 'No park on earth has had this many at once.',
}

/** The strip: what is counted, and what it says once every letter is answered. */
export const STRIP = { counts: 'on the island', done: 'The island', doneSays: 'Nobody wants anything today. Build what you like.', waitsSays: 'More post in the morning.',
  /** Under a letter whose number is only passed by those who have come for a day of his own (D324; the coordinating session's words, 2026-12-27). */
  homeTonight: 'They go home tonight. We count who sleeps here.',
  /** Before the first of them has a place (R421). */
  cameSays: (n: number): string => (n === 1 ? 'One of yours came over with you.' : `${n} of yours came over with you.`) } as const
/** Under a letter's stamp. */
export const STAMPED: Readonly<Record<'met' | 'late' | 'more' | 'missed', (paid: string, day: number) => string>> = {
  met: (paid) => `${paid}. More post in the morning.`,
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
    const was = n.struck ? 'You shot at it, and it lived.' : n.held ? 'It stood before you, and you did not shoot.' : n.met ? 'It stood before you.' : ''
    return n.out ? `Out in the night of day ${n.day}.${was ? ` ${was}` : ''}` : `In its pen in the night of day ${n.day}. ${was}`
  },
  coat: 'Nobody has seen a coat like it: it draws as a first.',
  look: 'No other of its kind here looks like this: it draws as a first.',
  pair: 'They come to see the two of them.',
  drawn: 'You drew it, and nobody else has one: half as many more come for it.',
  breed: (name: string): string => `They come to see ${ONE_OF(name)}: it draws as a first.`,
  sees: (what: string): string => `A tower here would see ${what}.`,
  near: (names: readonly string[]): string => `From its platform you also see ${names.slice(0, 3).join(', ')}. With three kinds that go together, like three hunters, a button here raises a viewing tower: more guests for all three.`,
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
export const SAFER = (now: number, then: number, more: number): string => `Safety here from ${now} to ${then} of 10: ${more < 0 ? `guests like 3 to 7, and ${-more} fewer would come` : `${more} more would come`}`
/** THREAT, pointed at and clicked (R332): who, where, and what to do about it. */
export const THREAT_NEXT = (names: readonly string[], area: string, rest: boolean, cure: Cure, m: number, untried: boolean, wired: readonly string[] = names, safe: SafetyIs | null = null): string => {
  const strong = untried ? 'The fence is electric, and the first try it stops.' : 'The fence is electric, and stops one try in two.'
  const many = names.length > 1, lead = rest ? `Nothing will try the fence for a while. ${two(names)} would be the first, at ${area.replace(/^The /, 'the ')}.` : `Next to try the fence: ${two(names)}, at ${area.replace(/^The /, 'the ')}.`
  return `${lead} ${cure === 'feed' ? `${many ? 'They are' : 'It is'} hungry: a keepers’ yard nearer, or a pen nearer to one.` : cure === 'fence' ? `Plain wire is all that holds ${wired.length < names.length ? two(wired) : many ? 'them' : 'it'}, and it stops nothing. An electric fence stops the first try, and after that one in two: ${money(m)}, on ${wired.length > 1 ? 'their cards' : 'its card'}.`
    : cure === 'thrill' ? `Plain wire is all that holds ${wired.length < names.length ? two(wired) : many ? 'them' : 'it'}. But ${area.replace(/^The /, 'the ')} is as safe as guests like it, ${safe?.now} of 10. With a strong fence it would be ${safe?.then}, too safe to be a thrill, and ${safe?.fewer} fewer would come.`
    : cure === 'station' ? `${strong} No station stands there: with one, men are on the spot if it gets out.` : `${strong} Our men are near.`}`
}
/** Whoever looks after it, aloud, once, as it begins. */
export const THREAT_WARNS = (all: readonly string[], cure: Exclude<Cure, 'thrill'>, fenceM: number, wired: readonly string[] = all): string => {
  // Who has a strong fence already is not told off for its wire (day-3, D94).
  const names = cure === 'fence' ? wired : all, many = names.length > 1, who = two(names)
  return cure === 'feed' ? `${who} ${many ? 'have' : 'has'} not been fed, and ${many ? 'they are' : 'it is'} leaning on the fence. No keeper gets there. Give ${many ? 'them' : 'it'} a yard nearer, or ${many ? 'they' : 'it'} will come and ask for one.`
    : cure === 'fence' ? `${who} ${many ? 'keep' : 'keeps'} trying the fence, and it is only wire. An electric one stops the first try, and every other one after that: ${money(fenceM)}, on ${many ? 'each card' : 'the card'}. Click THREAT and you are there.`
      : cure === 'station' ? `${who} ${many ? 'are' : 'is'} at the fence again, and it is electric already. I would want men near while that lasts: we have no guard station here.` : `${who} ${many ? 'are' : 'is'} at the fence again. It is electric, and our men know.`
}
/** Why fewer want to come than this morning, where one thing is most of it (breeds-1: from 255 to 247 in a day, "I never learned why"). */
export const WANT_LESS: Readonly<Record<'young' | 'hungry' | 'gone' | 'rating' | 'worse', (n: number, name: string) => string>> = {
  young: (n) => `${n} fewer than this morning want to come: they came for the young, who have grown or gone`, hungry: (n, name) => `${n} fewer than this morning want to come: ${name} is hungry`,
  gone: (n, name) => `${n} fewer than this morning want to come: ${name} is not in its pen`, rating: (n, name) => `${n} fewer than this morning want to come: ${name.replace(/^The /, 'the ')} has changed how safe it is`,
  worse: (n, name) => `${n} fewer than this morning want to come: ${name} is seen less well`,
}

/** Where a jeep range is opened for hunting, with somebody on it who has a name: before anything else (day-7, D395: "'Hunting: guests come to shoot' under the names of Basil's children: shuddered"). */
export const HUNT_SPARES = 'Nobody with a name is ever shot, and nobody of the herd.'
/** Under the two buttons of a jeep range: what hunting is (breeds-4 left the button alone for seventeen days). `pack`: the hunters on it, by name, and how many he keeps; `headM`: what a guest pays for one. */
export const HUNT_SAYS = (on: boolean, pack: { readonly name: string; readonly keep: number } | null, headM: number): string =>
  !pack ? 'Hunting: guests shoot raptors, or whatever hunts here, and pay for each. Nothing here hunts yet.'
    : on ? `Guests shoot the ${pack.name} over the ${pack.keep} you keep, ${money(headM)} each. Fewer come to look, and beds and pens near by mind the guns.`
      : `Hunting: guests shoot the ${pack.name} over the ${pack.keep} you keep, and pay ${money(headM)} for each. Fewer come to look, and beds and pens near by mind the guns.`

/**
 * Some days before a herd is as many as its ground feeds, what comes then (D396; home/door, 2026-12-27): by whoever looks after the first of those with a name on it, in the order of ROSTER, or by the guide.
 * All of it is so (range.ts herdNight): they breed toward that number, reach it, and nobody has to go.
 */
export const HERD_FULL: readonly ((n: number) => string)[] = [
  (n) => `There is grass out there for ${n}. When they are that many they stop having young. Nobody goes without dinner.`,
  (n) => `I have told them that there is grass for ${n}, and then no more young. They took it better than I did.`,
  (n) => `Nobody has to be sent away. There is grass for ${n}, and when it is full they stop having young by themselves.`,
  (n) => `${n}, and then no more young. The grass has decided it, not I. It is in the book.`,
  (n) => `When there are ${n} of them out there, no more are born. Then they wait. So do I.`,
  (n) => `There is grass for ${n}, and then they stop having young. I asked twice, to be sure.`,
]
export const HERD_FULL_GUIDE = (n: number): string => `There is grass here for ${n}. When they are that many they stop having young, and nobody goes hungry.`

/** Who speaks for a heart, and what each asks for. */
export const HEAD: Readonly<Record<HeartId, string>> = { landing: 'Hotel manager', stables: 'Head groom', safari: 'Safari guide', aviary: 'Falconer', hatchery: 'Head nurse', high: 'Head keeper', woods: 'Head keeper', townroad: 'Head keeper' }
/** A wish somebody else asks for, though it is that heart's: the big game hunter who comes by the lodge (the owner's, 2026-12-19). */
const ASKS: Partial<Readonly<Record<WishId, string>>> = { raptorHeads: 'Big game hunter', rexHead: 'Big game hunter' }
export const askerOf = (heart: HeartId, wish: WishId | null): string => (wish && ASKS[wish]) || HEAD[heart]
export const WISH_SAYS: Readonly<Record<WishId, string>> = {
  quietBeds: "Nobody sleeps beside the runway. Build me a resort where you can't hear the planes.",
  roomView: 'Give a resort two things to wake up to. Water, an animal, a herd.',
  threeStars: "Three animals with three stars, right where they land, and they'll stay the week.",
  tower: 'Put up a tower that sees three kinds that go together.',
  threeViews: 'One resort with three things out of its windows. They will fight over the rooms.',
  sixStars: 'Six animals here with three stars, and nobody will ask how long the flight was.',
  manySaddles: 'Fifty riders a day want saddles. The long necks carry whole families.',
  grandLoop: 'One great loop with seven things to see. They will come for that alone.',
  station: 'With hunters loose, people look for a station before they look at the view. Safety five of ten, please.',
  greatRange: 'A hundred and fifty squares, and a drive that takes the morning.',
  loop: 'My riders have nowhere to ride. Draw them a long loop, out by the red arch and home by the blue.',
  saddles: 'Three animals my grooms can walk to. Anything that eats plants will take a saddle.',
  loopWater: 'Take the loop past water. They all want the photograph.',
  loopClear: 'A loop with four things to see, and no path or lane across it. People will step in front of a triceratops.',
  loopHunter: 'Somebody always asks to ride past a hunter. Behind a fence. A good one.',
  range: 'I need open ground, fenced, right up to the jeep gate. Forty squares would do.',
  prey: 'Two dozen plant-eaters before anything with teeth. Give them time to breed.',
  hunters: 'Now raptors. Then open the range for hunting.',
  breeding: "They'll be shot faster than they breed. Fence a second range against this one and breed them there.",
  lookout: 'From underneath, all anybody sees is net. Build me a lookout beside it, facing in.',
  dive: "They're fishing birds and I've given them nothing to fish. Hang the net out over water.",
  flock: "Two of them sulk. Ten of them fly together. They'll want a bigger net first.",
  cliffBeds: 'Somebody ought to wake up to this. Build a resort with its front door to the net.',
  greatNet: 'They turn back at the rope before they are properly going. A hundred and fifty squares, and they will show you.',
  allShows: 'Circle, hang, dive, glide, and ten in a flock. All five, over one crowd. Then I can retire.',
  raptorHeads: 'Man, that lodge has room on its walls. Ten raptors would do for a start.',
  // The owner's words, 2026-12-19: "man, I sure would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge."
  rexHead: "Man, I sure would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge.",
  lodgeBeds: "My hunters drive an hour to bed. Build a resort here, where you can't hear the guns.",
  pair: 'Two of a kind, where they can see each other. My nests do the rest.',
  calls: 'A grown one that sees the yard calls to its young, and they come running. Two kinds at once would fill my rail.',
  teeth: 'Now something with teeth. But no mother sits where a hunter can see her, so use my houses for walls.',
  away: 'They grow up, and I shall not cry. Stand three of mine in other parts of the island.',
  fullYard: 'Six bowls, and I have never once filled them all. Six young ones at the same time, please.',
  rexEgg: 'One more, and it is a big one. Two tyrannosaurs who can see each other, and nobody else who can see them.',
}
/** What each says when it stands: of the thing itself, since what stood already is paid for the morning it is asked. */
export const WISH_MET: Readonly<Record<WishId, string>> = {
  quietBeds: 'Not a propeller to be heard from there.', roomView: 'Two things to wake up to. I have put up the price of breakfast.',
  threeStars: 'Three animals, and three stars on every one of them. People are staying the week.', tower: 'They went up it for five minutes, and I have had to fetch them down.',
  threeViews: 'Three things out of one window. They are fighting over the rooms.', sixStars: 'Nobody has asked about the flight all day.',
  loop: 'Out by the red, home by the blue. There is a queue.', saddles: 'Three under saddle, and I have only been bitten the once.',
  loopWater: 'Past the water. Now everybody has the photograph.', loopClear: 'Nothing across the loop. Nobody has been trodden on.',
  loopHunter: 'Past the teeth. They screamed, and they want to go again.', manySaddles: 'Fifty riders. I shall need more boots.', grandLoop: 'Seven things to see. They come home and cannot say which.',
  range: 'Now that is open ground.', prey: 'Two dozen, and they are not waiting to be asked.', hunters: 'Raptors in, guns out. Keep your arms in the jeep.', raptorHeads: 'Ten. That is the dining room done.',
  breeding: 'A good fence. They will fill it by themselves.', lodgeBeds: 'No guns. They can hear themselves snore.', station: 'Men at the gate. People are looking at the view again.', greatRange: 'A whole morning, and never a fence in sight.',
  rexHead: 'Would you look at that. Now it is a lodge.',
  lookout: 'There. Now they look up.', dive: 'Fish! Did you see that? Straight in.', flock: 'Ten, and they all turn at once.', cliffBeds: 'Somebody is waking up to that.', greatNet: 'Look at them go. They have stopped turning back.', allShows: 'All five of them. I may retire.',
  pair: 'They have seen each other. Give them a day.', calls: 'Two of them calling, and my rail is full.', teeth: 'An egg with teeth in it, and nobody frightened off hers.', away: 'Three of mine, out in the world. I am not crying.', fullYard: 'Six bowls, and six heads in them.', rexEgg: 'It takes two of us to turn it over.',
}
/** The same as it is said: a hotel manager's word on what a resort looks on names the resort (day-3, D82: "which hotel?"). */
export function wishMet(id: WishId, read: IsleReading): string {
  const at = id === 'roomView' || id === 'threeViews' ? read.areas.flatMap((a) => a.resorts.filter((r) => !r.resort.given && r.joined).map((r) => ({ a, n: r.views.length, name: r.resort.name }))).sort((x, y) => y.n - x.n)[0] : undefined
  if (!at) return WISH_MET[id]
  const where = at.name === undefined ? `The resort ${at.a.area.id === 'landing' ? 'at the landing' : at.a.area.id === 'safari' ? 'on the open range' : `at ${areaSpec(at.a.area.id).name.replace(/^The /, 'the ')}`} has` : `${at.name} has`
  return id === 'roomView' ? `${where} two things to wake up to now. I have put up the price of breakfast there.` : `${where} three things out of its windows. They are fighting over the rooms.`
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

/** A wish as its heart says it, and in the few words of its card: the tower's by what stands there, so that nobody hunts for one that cannot be (isle-4b: ten clicks, and none to be found). */
export const WISH_ASKED = (wish: WishId, at: Where | null, toothed = false): string => {
  // He had bought his tyrannosaur already (isle-4b): "before anything with teeth" came too late.
  if (wish === 'prey' && toothed) return 'Two dozen plant-eaters, or what you have in there with teeth goes hungry. Give them time to breed.'
  if (at?.on !== 'tower') return WISH_SAYS[wish]
  const { tower: t } = at, three = KIND_SEEN[t.tag]
  if (!t.with) return `From ${t.sees[0]}’s platform they see ${three}: ${inARow(t.sees)}. Put a tower there. It is a button on ${t.sees[0]}’s card.`
  const who = t.with.name ?? `a ${animalName(t.with.species).toLowerCase()}`
  return `Let me show you a place. With ${who} there, one platform sees ${three}, and a tower can go up on it.`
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
  return `On the gold, ${whose} platform sees ${KIND_SEEN[tag]}. Then the tower is a button on ${whose === 'its own' ? 'its' : whose} card.`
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
    return `${want} want to come, for ${r.rooms} rooms. ${r.beds - r.rooms} more stand empty${why ? `: ${why} for ${at.get(why)}` : ''}`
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
  if (anyWay && (r.code === 'front-blocked' || r.code === 'back-blocked')) return 'It wants a free square before it for guests, and one behind for keepers'
  if (anyWay && r.code === 'door-blocked') return 'It wants a free square before its door'
  if (area && r.code === 'ground') { const t = area.site.terrain[r.cell]; return t === 'water' ? 'In the water' : t === 'ridge' ? 'On the rocks' : t === 'forest' ? 'In the trees' : 'Not on this ground' }
  if (area && r.code === 'occupied') return STANDS_IN_WAY(area, r.cell)
  if (area && r.code === 'touches-pen') return `Leave one free square beside ${THING(area, area.site.owner[r.cell]!)}`
  switch (r.code) {
    case 'cash': return `Needs ${money(r.priceM)}`
    case 'occupied': case 'touches-pen': return r.code === 'occupied' ? 'Taken' : 'Leave one free square between two pens'
    case 'ground': return 'Not on this ground'
    case 'front-blocked': return `No free square before it for guests. Turn it (${KEY.turn})`
    case 'back-blocked': return `No free square behind it for keepers. Turn it (${KEY.turn})`
    case 'door-blocked': return `No free square before its door. Turn it (${KEY.turn})`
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
    case 'rope': return r.squares > NET.reach ? `Rope for ${NET.reach} squares. This is ${r.squares}` : 'Another mast hangs from it'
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
    const rest = ROOM_SAYS(it, area, areaName, f, needs, mates, runs), no = `No ground here is as ${low(asked.from)} wants it, and no one click makes some.`
    return f.both ? { text: `${no} ${capped(areaSpec(f.both).name.replace(/^The /, 'the '))} has room for the two of them: first ${it} there, then ${asked.other} on the violet.`, button: null, good: false } : { ...rest, text: `${no} ${rest.text}` }
  }
  const { best, makes } = f, unfed = best !== null && needs !== null && best.way.fed === 0
  if (best && !unfed && asked) return { text: `On the gold ${low(asked.from)} would have it: ${money(best.way.priceM)}.`, button: null, good: true }
  if (best && !unfed) return { text: `Gold is the best place here for ${it}, ${money(best.way.priceM)}.${!mates ? '' : best.way.mate === 1 ? ' There is room in its sight for another of its kind.' : best.way.mate === 0 ? ' There is no room in its sight for a mate.' : ''}`, button: null, good: true }
  const lead = runs && !asked ? `${unfed ? `No keeper gets to any ground a pen for ${it} fits on here.` : `No pen for ${it} fits here yet.`} ${runs}` : asked ? `${unfed ? `No keeper gets to any ground here where ${low(asked.from)} would have it.` : `No ground here is as ${low(asked.from)} wants it yet.`}` : unfed ? `No keeper gets to any ground ${it} fits on here.` : `${capped(it)} fits nowhere here yet.`
  if (makes) {
    const what = makes.what === 'yard' ? 'A keepers’ yard' : makes.what === 'crate' ? null : THING(area, makes.id), m = money(makes.priceM)
    // An animal that has room then, and nobody more who comes for it all: said before he pays (day-3, D205).
    const nobody = needs !== null && Math.round(makes.brings) < 1 ? ' All told no more guests come for it.' : ''
    return makes.what === 'crate' ? { text: `${lead} With ${area.site.pens.find((p) => p.id === makes.id)?.name ?? 'somebody'} in a crate there would be room: the gold.${nobody}`, button: `Crate up ${area.site.pens.find((p) => p.id === makes.id)?.name ?? ''} ${m}`, good: false }
      : makes.what === 'yard' ? { text: `${lead} ${what} on the blue ground would do it, and leaves the gold free for ${it}.${nobody}`, button: `Build the yard there ${m}`, good: false }
        : { text: `${lead} With ${what} on the blue ground it has the gold.${nobody}`, button: `Move ${what} there ${m}`, good: false }
  }
  if (f.elsewhere) return { text: `${lead} ${f.elsewhere.ours ? 'It has a place in' : 'It would have one in'} ${areaSpec(f.elsewhere.area).name.replace(/^The /, 'the ')}.`, button: f.elsewhere.ours ? 'Go there' : 'Have a look', good: false }
  if (runs && !asked) return { text: lead, button: null, good: false }
  return { text: `${lead}${needs === null ? '' : ` It wants ${needs} squares each way and one free round them.`} Nothing one could move in ${areaName.replace(/^The /, 'the ')} would make room.`, button: null, good: false }
}

/** What he was refused for last, as something the ground he is shown is free of. */
const FREE_OF = (r: AreaRefusal, area: Area): string => {
  if (r.code === 'occupied' || r.code === 'touches-pen') {
    const k = area.site.kind[r.cell]!
    return isPath(k) ? 'clear of the guests’ path' : k === KIND.lane ? 'clear of the keepers’ lane' : `${r.code === 'touches-pen' ? 'a free square away from' : 'clear of'} ${THING(area, area.site.owner[r.cell]!)}`
  }
  if (r.code === 'front-blocked' || r.code === 'back-blocked') return 'with a free square before it for guests and one behind it for keepers'
  return r.code === 'door-blocked' ? 'with a free square before its door' : 'and nothing is in its way'
}
/** To somebody refused again and again with the same thing in the hand (D350): the nearest ground to there that would do, and why it does. `steps`: how far its food is carried there; null: it eats nothing. */
export const NEAREST_SAYS = (it: string, r: AreaRefusal, area: Area, steps: number | null): string => `Gold is the nearest ground to there for ${it}: ${FREE_OF(r, area)}${steps === null ? '' : `, and keepers bring its food ${steps} squares`}.`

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
export const WINDOW_WANTS = (has: number, m: number): string => `${has === 0 ? 'One thing' : has === 1 ? 'A second thing' : 'A third thing'} before its door is ${money(m)} a night more: water, an animal, a herd, a ride, or an animal at its own pool, rack, tree or post.`
/** Why the rooms in the hand would bring nobody: as many as want to come have a bed, or the planes are full (day-3, D92: "-0.5M a day"). */
export const ROOMS_EMPTY = (held: IsleReading['heldBy'], wanted: number, rooms: number, seats: number): string => (held === 'seats' ? `They would stand empty: the planes seat ${seats}, and are full` : `They would stand empty: ${wanted} want to come, for ${rooms} rooms we have`)

/** What stands in each heart, for the card of an area for sale. */
export const HEART_SAYS: Readonly<Record<HeartId, string>> = {
  landing: 'The runway, the hotel, the command center.',
  stables: 'Two barns, a riding yard, a treat store and one gallimimus. It wants animals to saddle and a long way round.',
  safari: 'A lodge, a jeep yard and a gun room at the edge of open range. It wants room.',
  aviary: 'A gorge, a net over it and two pteranodons. It wants more rope, and somewhere to watch from.',
  hatchery: 'Three long houses of nests, a laboratory between them, a yard for the young, and one stegosaurus. It wants two of a kind.',
  high: 'Rock, wind and a view. Nobody has built anything here, and nobody will tell you what to.',
  woods: 'Old trees with ground between them. Nothing stands here but what you put here.',
  townroad: 'The last ground before the town, and the dearest of the three. Bare, and all yours.',
}
/** The areas nobody has built a heart in yet. */
export const WILD_SAYS: Readonly<Record<Exclude<AreaId, HeartId>, string>> = {
  lake: 'Wild.',
}

export const SAY = {
  /** On a tile that buys at one click, once it was clicked. */
  buyFor: (m: number): string => `Buy for $${m.toFixed(0)}M?`,

  landed: 'This is us. The animals came over in crates: put each one where you want it.',
  /** The money's panel on the first day, till what a day costs has stood in his way (R421): a press shows all of it. */
  dayCosts: 'What a day costs',
  crates: 'Guests come up the path at the front. Keepers come by the lane at the back.',
  firstBeds: (rooms: number): string => `They sleep where there are rooms, and only ${rooms} are let. Build a resort.`,
  wild: 'That is every place on the island with something on it. The council will sell us the bare ground now: no barn, no net, no nurse. Whatever we like.',
  /** What was made for an animal in the zoo, as its crate is opened (R329): the first pen put up as it was, and the first statue that is in there with it. */
  itsPen: (name: string): string => `They put ${name}’s pen up the way you had it. No charge.`,
  itsStatue: (name: string): string => `${name}’s statue was in the crate too. It is in the Garden, and it costs nothing to stand it up.`,
  /** The crate from the zoo, under the rides' tile until its cabins hang (R288). */
  cabins: (name: string): string => `The cabins of ${name} came over with us. The first line here hangs them.`,
  /** His coaster came over on paper (R325). */
  drawing: (name: string): string => `I saved the drawing of ${name}. We can set it down anywhere here, at half its price. It is under Rides.`,
  /** All of it came: it was paid for in the zoo's last year. */
  shipped: (name: string): string => `${name} came over in pieces, all of it. It stands again wherever you like, for no more than the path to it. It is under Rides.`,
  gondola: 'We could hang a gondola over all this. It carries people to what is too far to walk to. I put it under Rides.',
  gondolaCrate: (name: string): string => `The cabins of ${name} are still in the hold. We could hang them over this. Look under Rides.`,
  /** While he saves, one a day at the most: something of his own that costs little. A click on it goes there. */
  small: {
    /** What it says has been tried on the drawing (view/betterRide.ts): the hump he built on its word made his ride worse (day-6, D347). */
    ride: (name: string, b: Pick<Better, 'kind' | 'was' | 'then'>): string => `While we save: ${name} has a quiet stretch. I drew a ${b.kind} into it, and the Thrill goes from ${b.was.toFixed(1)} to ${b.then.toFixed(1)}.`,
    pen: (name: string): string => `While we save: ${name}’s pen is as pens come. Its fence, its ground, its plants and its sign are yours to choose, and cost nothing.`,
    coat: (name: string): string => `While we save: ${name} still wears the coat it came in. A click on its card gives it another.`,
    plate: PLATE.offer,
    garden: (name: string): string => `While we save: there is nothing to look at on the walk to ${name}. A bed of flowers is $30K.`,
  },
  buy: 'We can afford the next piece of the island. Zoom out and have a look.',
  /** Who answers a siren in an area with no station of its own. */
  farOff: 'No station stands there: ours come by the road.',
  onTheSpot: (road: number): string => `Men on the spot. Now they come by the road, ${road} seconds`,
  mended: (name: string): string => `${name}’s fence stands again.`,
  gate: 'They leave their beds when it is light, and pay as they arrive.',
  night: 'They sleep where there are rooms. The planes bring more in the morning.',
  /** The morning after, once one of those who came home has said good morning; or where none of them lives, and nobody has (R408). */
  mending: 'The keepers are out mending the fences.',
  /** The first words after a night from before the men were kept: who is not there to hear them. Those the cut took were on no card of the night's (R160), so it says when. */
  morning: (fallen: NightReport['fallen']): string => {
    const [died, before] = [fallen.filter((f) => !f.cut), fallen.filter((f) => f.cut)].map((of) => inARow(of.map((f) => f.name)))
    const lost = died && before ? ` We lost ${died} in the night, and ${before} as it began.` : died ? ` We lost ${died}.` : before ? ` We lost ${before} as the night began.` : ''
    return `Morning. The keepers are out mending the fences.${lost}`
  },
  starved: (n: number, what: string): string => `${n} ${what} starved. They ate faster than the herd breeds.`,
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
  leaseFirst: (over: number, share: number): string => `More than $${over}M has come in today. Of the rest ${Math.round(share * 100)}% goes to the lease, until we own the town.`,
  givenStands: 'It came with the island, and stays where it is.',
  crosses: (riders: number): string => (riders > 0 ? `It would cross the loop: ${riders} fewer ${riders === 1 ? 'rider' : 'riders'}` : 'It would cross the riding loop'),
  inView: (names: readonly string[]): string => `Those who come to see ${names.length > 2 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(' and ')} would look at it`,
  /** On the tiles of the build tab, before anything teaches it the hard way. */
  stationDoes: (road: number, have: boolean): string => `Guards who catch an animal that gets out, for ${money(HOLD.station)} a day. ${have ? 'We have one here' : road > 0 ? `None here: they come by road, ${road} seconds` : 'Only the command center’s guards are here'}`,
  planesBring: (seats: number, more: number, rooms: boolean): string => `${seats} seats: ${more >= 1 ? `${more} more would come${rooms ? ', and then the rooms are full' : ''}` : rooms ? 'nobody more, the rooms are full' : 'nobody more wants to come yet'}`,
  rangeCosts: (sideM: number): string => `$${sideM.toFixed(2)}M for each square along the fence, and its gate’s path`,
  /** At the edge of an area, and from too high. */
  offGround: (area: string): string => `Outside ${area.replace(/^The /, 'the ')}`,
  front: (turn: string): string => `Its front looks ${turn}. ${KEY.turn} turns it`,
  noKeepers: 'No keeper yard feeds it here',
  /** D299: a yard is near enough, and `thing` lies between. */
  acrossLane: (thing: string): string => `Not fed: ${thing} is in the lane’s way`,
  farKeepers: (steps: number, reach: number): string => `Not fed: keepers ${steps} squares off, and they carry its food ${reach}`,
  fedFrom: (steps: number, reach: number): string => `Fed from ${steps} squares off. They carry its food ${reach}`,
  /** The one thing that would mend a place (R312). */
  /** Safety, where a hunter in the hand takes from it: which way is good, and what adds to it. */
  lessSafe: (from: number, to: number): string => `Less safe here: ${from} to ${to} of 10. Under 3 guests keep away. A station adds ${RATING.station[0]}`,
  toLight: 'The dark ground is out of their reach, the light is not',
  /** The thing in hand stands beside the pointer, on the nearest ground that takes it (D294). */
  aside: (what: string): string => `${what.charAt(0).toUpperCase()}${what.slice(1)} is in the way there. This is the nearest place.`,
  /** With a hedge, a wall or trees in hand, for every violet spot at once. */
  layRow: 'All of the violet spots',
  toGold: 'The gold ground is in their reach',
  /** The panel at the left has the sentence that says what to move (ROOM_SAYS). */
  atLeft: 'What would help is said at the left',
  intoPen: (name: string): string => `Moves into ${esc(name)}’s pen, as it stands`,
  works: 'Guests see the works from its front',
  worksAll: 'Guests see the works from its front. Three squares off they do not',
  get turnFed() { return `Turned another way it is fed (${KEY.turn})` },
  get turnClear() { return `Turned another way they do not (${KEY.turn})` },
  farGrooms: (steps: number, reach: number): string => `No saddle: ${steps} squares from the grooms, and they walk ${reach}`,
  missesGate: 'The jeeps cannot get in: take in their gate',
  onlyJeeps: 'Only where the jeeps go',
  /** In the hand while a second range is fenced, before it is paid for (day-4, D156: $5.4M for a tyrannosaurus, and then "Only where the jeeps go"). */
  offJeeps: 'For herds and raptors: a tyrannosaurus and hunting only where the jeeps go',
  eatsLarge: 'It eats triceratops',
  /** R425: of one let loose before whoever ran on a range kept its name; its keeper's, once. The coordinating session's own line, 2026-12-27 (named-brief.md). */
  back: (name: string): string => `${name} has been asking for you.`,
  /** R425: true of it, and all of it. The line before this one was read as a kindness, and cost somebody five animals (day-7, 2026-12-27). */
  founds: (name: string, herd: 'none' | 'first' | 'second'): string => `Let ${name} run free here. It stays ${name}, and ${herd === 'none' ? 'a herd you buy here takes after it' : `the herd takes after ${herd === 'second' ? 'them both' : 'it'}`}.`,
  /** Under it: nothing is done that cannot be undone. */
  foundsHome: 'You can fetch it home from its card.',
  /** Under one in the hand for which no pen has ground (D371): a range would take it; `area`: of another area, by its name, or null for one here. */
  runsOn: (area: string | null): string => (area === null ? 'It can run free on the range here.' : `It can run free on the range in ${area}.`),
  /** Over those in the list that hatched or were bought here and run on a range. */
  runFree: 'Running free',
  /** Whose the young one on a range is, and where its name goes (D373); and by its parent's keeper, the first time. */
  calfOf: (parents: readonly string[]): string => `Of ${inARow(parents)}`,
  calfName: 'Name it',
  calf: (parents: readonly string[]): string => `${inARow(parents)} ${parents.length > 1 ? 'have' : 'has'} a young one out there. It has no name yet.`,
  /** Among a herd of another kind; and one that hunts, with what it does there: `n` of them a night. */
  foundsAmong: (name: string, herd: string): string => `Let ${name} run free here. It stays ${name}, among the ${herd}.`,
  foundsHunter: (name: string): string => `Let ${name} run free here. It stays ${name}.`,
  huntsThere: (name: string, herd: string, n: number): string => `${name} will hunt the ${herd}, ${n === 1 ? 'one' : `${n} of them`} a night. Whoever has a name is safe.`,
  wrongMeat: 'It wants triceratops. There is nothing else on that range it will touch.',
  noRooms: 'No rooms for them yet',
  noSeats: 'No seats on the planes for them',
  /** In red before the click: a resort had been set with its back to everything for $22.4M (day-2, 2026-12-24). */
  get blindResort() { return `Looks out on nothing. ${KEY.turn} turns it` },
  /** Of one whose electric fence stayed behind (Crate.strong), at the zoo or round the pen another took over from it here: in the hand, and as it is set down. */
  wireHere: (zoo: boolean): string => `Its electric fence stayed ${zoo ? 'at the zoo' : 'round its old pen'}: plain wire here`,
  wantsFence: (name: string, m: number, zoo: boolean): string => `${name} had an electric fence${zoo ? ' at the zoo' : ''}, and it stayed ${zoo ? 'there' : 'round the old pen'}. This is plain wire. Another is ${money(m)}, on its card.`,
  /** What is said at the rail of the one they all spoke of, so many days after the night. */
  nightAfter: [
    [5, (a: string) => `So that is ${a}. It looks smaller than they said.`], [6, () => 'My brother was here that night. He will not say what he saw.'],
    [8, (a: string) => `They say that ${a} never hurt anybody who stood still.`], [10, () => 'You would not think it, to look at it now.'], [13, (a: string) => `I came to see ${a}. I read about it. But it is only an animal, isn’t it?`],
  ] as readonly (readonly [number, (a: string) => string])[],
  /** On the card of one of his that is out on the riding loop, in place of what it does in its pen. */
  onLoop: 'Out on the loop, with somebody on its back',
  /** Over what was just set down, while the clock stands (R359). */
  /** On the open range's sign (day-4, D147): how many go, what they bring, all of them, and those of today had back. */
  /** What becomes of a herd nothing hunts, under its count (day-7, D396: "I ask myself what I do when it is full"). */
  fills: (n: number): string => `At ${n} they stop having young. Nobody goes hungry.`,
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
      dull: 'Hardly anybody comes: there is little to see from it, and little to feel',
    } satisfies Readonly<Record<Shy, string>>,
    /** On its card, once it stands. */
    looks: (rooms: number): string => `${rooms} rooms look out on it.`,
    known: (n: number, area: string): string => `${n} come the long way to ${area.replace(/^The /, 'the ')} for it.`,
  },
  feeds: (names: readonly string[]): string => `Feeds ${names.join(', ')}`,
  loop: 'Out by the red arch and home by the blue. Click the way it goes. Right-click takes the last click back, Escape all of it.',
  /** In the hand before the first click: he had laid it from the wrong side (day-4, D134). */
  loopFrom: 'Out by the red arch, home by the blue',
  noWay: 'No way round. Right-click takes a stretch back',
  range: 'Drag over the ground to fence it in. Drag again beside it for more.',
  give: 'Drag over what the range should give back.',
  town: 'We own the town. There is nobody left to pay a lease to. Do have a look at it: they would like it to have a name.',
  debtFull: 'We owe money, and the bank has lent all it will. Nothing can be built until the guests pay it back, or something is sold.',
  debt: 'We owe money. Nothing can be built until the guests pay it back, or the bank lends: the plus under the clock.',
  bank: 'We have not the money for a resort. The bank has: the plus under the clock.',
} as const

/** The town he owns (R398): its card, and what is said once of each thing he does there. */
export const SAY_TOWN = {
  none: 'Our town',
  says: 'The council has gone fishing. What the town is called, what its roofs look like and who stands on the square is for you to say.',
  roofs: 'Roofs', asWas: 'As they were', square: 'On the square', nobody: 'Nobody',
  named: (name: string): string => `${name}. The man who paints the signs is up his ladder already.`,
  painted: 'They are up on the roofs with their brushes, all of them. Nobody has cooked dinner.',
  stands: (name: string): string => `${name} is on the square. The pigeons have been told.`,
} as const

export const ANIMAL_PLURAL: Readonly<Record<string, string>> = { velociraptor: 'raptors', dilophosaurus: 'dilophosaurs', tyrannosaurus: 'tyrannosaurs', gallimimus: 'gallimimus', triceratops: 'triceratops', stegosaurus: 'stegosaurs', diplodocus: 'diplodocus' }
