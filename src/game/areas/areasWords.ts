/** Every word the areas' screen says. No coined word stands without the thing it names; the people who run a heart speak for it. */
import type { AreaRefusal } from '../../core/areas/acts.ts'
import type { IsleReading } from '../../core/areas/reading.ts'
import type { Sight } from '../../core/areas/ride.ts'
import type { IsleLog } from '../../core/areas/run.ts'
import type { Show } from '../../core/areas/net.ts'
import { NET, RATING, type AreaId, type HeartId, type LetterId, type WishId } from '../../core/data/areas.ts'
import type { Tag } from '../../core/data/frontBack.ts'
import type { NightReport } from '../../core/frontback/morning.ts'
import { KIND, isPath, type FbPark } from '../../core/frontback/park.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { money } from '../builder/panels.ts'

export const LETTER_FROM: Readonly<Record<LetterId, string>> = { council: 'Island council', tourism: 'Tourist Board', paper: 'The Sunday paper', investors: 'The investors', airline: 'The airline', television: 'The television people', cruise: 'The cruise line', record: 'The Book of Records' }

/** The first screen's Continue card for an island. */
export const WHERE_ISLE = (log: IsleLog): string => {
  const areas = log.began.areas.length + log.entries.filter((e) => e.kind === 'act' && e.act.do === 'buy').length
  // A log is of one day; once the night is over it is the next one's morning.
  const day = log.began.day + (log.entries.at(-1)?.kind === 'morning' ? 2 : 1)
  return `The island, day ${day}, ${areas === 1 ? 'one area' : `${areas} areas`}`
}
/** Where a game left in the night stands. */
export const WHERE_NIGHT = (log: IsleLog): string => `The island, the night of day ${log.began.day + 1}`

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
export const STRIP = { counts: 'on the island', done: 'The island', doneSays: 'Every letter is answered.' } as const
/** Under a letter's stamp. */
export const STAMPED: Readonly<Record<'met' | 'late' | 'more' | 'missed', (paid: string, day: number) => string>> = {
  met: (paid) => `${paid}, and the next letter.`,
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
  coat: 'Nobody has seen a coat like it: it draws as a first.',
  breed: (name: string): string => `They come to see a ${name}: it draws as a first.`,
  sees: (what: string): string => `A tower here would see ${what}.`,
  near: (names: readonly string[]): string => `From its platform you also see ${names.slice(0, 3).join(', ')}. With three kinds that go together, like three hunters, a button here makes it a themed tower: more guests for all three.`,
  loud: (by: 'strip' | 'guns'): string => (by === 'strip' ? 'The planes scare it off its front.' : 'The guns scare it off its front.'),
  walk: (back: number): string => `${Math.round(back * 100)}% turn back: too far from their beds and from the road.`,
} as const

/** Who speaks for a heart, and what each asks for. */
export const HEAD: Readonly<Record<HeartId, string>> = { landing: 'Hotel manager', stables: 'Head groom', safari: 'Safari guide', aviary: 'Falconer', hatchery: 'Head nurse', high: 'Head keeper', woods: 'Head keeper', townroad: 'Head keeper' }
/** A wish somebody else asks for, though it is that heart's: the big game hunter who comes by the lodge (the owner's, 2026-12-19). */
const ASKS: Partial<Readonly<Record<WishId, string>>> = { raptorHeads: 'Big game hunter', rexHead: 'Big game hunter' }
export const askerOf = (heart: HeartId, wish: WishId | null): string => (wish && ASKS[wish]) || HEAD[heart]
export const WISH_SAYS: Readonly<Record<WishId, string>> = {
  quietBeds: "Nobody sleeps beside the runway. Build me a resort where you can't hear the planes.",
  roomView: 'Give a resort two things to wake up to. Water, an animal, a herd.',
  threeStars: "Three animals with three stars, right where they land, and they'll stay the week.",
  tower: 'Put up a tower that sees three kinds that go together. Three kinds of hunter. Three big ones. Click an animal to see what a tower there would look at.',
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
  threeStars: 'Three stars, three times over. They are staying the week.', tower: 'They went up it for five minutes, and I have had to fetch them down.',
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
/** What a tower sees three of. */
export const KIND_SEEN: Readonly<Record<Tag, string>> = {
  jurassic: 'three kinds from the Jurassic', cretaceous: 'three kinds from the Cretaceous', large: 'three big kinds', colossal: 'three giant kinds', hunter: 'three kinds of hunter', grazer: 'three kinds of plant-eater',
}
/** A wish in the few words of its card. */
export const WISH_SHORT: Readonly<Record<WishId, string>> = {
  quietBeds: 'A resort out of earshot of the planes', roomView: 'A resort with two things to look at', threeStars: 'Animals here with three stars',
  tower: 'A tower that sees three hunters, or three big kinds', threeViews: 'One resort, things to look at', sixStars: 'Animals here with three stars', manySaddles: 'Riders the animals can carry', grandLoop: 'Things to see on the loop', station: 'Safety on the open range', greatRange: 'Squares of range at the jeep gate',
  loop: 'A riding loop, squares long', saddles: 'Animals the grooms can reach', loopWater: 'The loop past water', loopClear: 'Sights on a loop nothing crosses', loopHunter: 'The loop past a hunter',
  range: 'Squares of range at the jeep gate', prey: 'Plant-eaters on the jeep range', hunters: 'Raptors on it, and hunting open', breeding: 'Hunters and plant-eaters on a second range', lodgeBeds: 'A resort here, away from the guns',
  raptorHeads: 'Raptors shot on the range', rexHead: 'A tyrannosaur shot on the jeep range',
  lookout: 'A lookout that sees them fly', dive: 'Water under the net', flock: 'Pteranodons under the net', cliffBeds: 'A resort that looks out on them', greatNet: 'Squares under the net', allShows: 'Things guests see them do',
  pair: 'Two of a kind that can see each other', calls: 'Kinds of young with a grown one in sight of the yard', teeth: 'Hunters and plant-eaters both laying', away: 'Raised here, standing in other areas', fullYard: 'Young in the yard at once', rexEgg: 'A tyrannosaur’s egg',
}

export const HELD_BY = (r: IsleReading): string => {
  const want = Math.round(r.wanted)
  if (r.heldBy === 'beds') return r.rooms < r.beds ? `${want} want to come: ${r.rooms} rooms let, of ${r.beds}` : `${want} want to come, for ${r.rooms} rooms`
  if (r.heldBy === 'seats') return `${want} want to come: the planes seat ${r.seats}`
  return `${want} want to come, and we have ${r.rooms} rooms`
}

/** Guests an area's safety keeps from coming: they like it from 3 to 7 of 10 (RATING.comfort, the owner's band). */
export const KEPT_AWAY = (area: string, guests: number, rating: number): string => `${guests} guests keep away: ${area.replace(/^The /, 'the ')} is ${rating < 5 ? 'not safe enough' : 'too safe to be a thrill'}, ${rating} of 10`

/** What a refusal says at the pointer: a few words. `site` names what is in the way; `anyWay`: the hand has tried every way round there (R312). */
export const REFUSED = (r: AreaRefusal, site?: FbPark, anyWay = false): string => {
  if (anyWay && (r.code === 'front-blocked' || r.code === 'back-blocked')) return 'It wants a free square before it for guests, and one behind for keepers'
  if (anyWay && r.code === 'door-blocked') return 'It wants a free square before its door'
  if (site && r.code === 'ground') { const t = site.terrain[r.cell]; return t === 'water' ? 'In the water' : t === 'ridge' ? 'On the rocks' : t === 'forest' ? 'In the trees' : 'Not on this ground' }
  if (site && r.code === 'occupied') { const k = site.kind[r.cell]!; return isPath(k) ? "On the guests' path" : k === KIND.lane ? "On the keepers' lane" : 'Something stands in the way' }
  switch (r.code) {
    case 'cash': return `Needs ${money(r.priceM)}`
    case 'occupied': case 'touches-pen': return r.code === 'occupied' ? 'Something stands here' : 'Leave one free square between two pens'
    case 'ground': return 'Not on this ground'
    case 'front-blocked': return 'No free square before it for guests. Turn it (R)'
    case 'back-blocked': return 'No free square behind it for keepers. Turn it (R)'
    case 'door-blocked': return 'No free square before its door. Turn it (R)'
    case 'no-path': return 'No path can reach it'
    case 'no-lane': return 'No keeper can reach it'
    case 'off-site': case 'parcel-closed': return 'Not our land'
    case 'ride': return 'On the riding loop'
    case 'gate': return 'In front of a gate'
    case 'small': return `${r.have} of ${r.least} squares`
    case 'most': return 'No more here'
    case 'bank': return 'The bank says no'
    case 'other': return `${animalName(r.kind)} live here`
    case 'open-loop': return 'Bring it home to the blue arch'
    case 'no-jeeps': return 'Only at the jeep gate'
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
    default: return 'Not here'
  }
}

export const SIGHT_NAME: Readonly<Record<Sight, string>> = {
  gallimimus: 'gallimimus', stegosaurus: 'stegosaurus', triceratops: 'triceratops', diplodocus: 'diplodocus', dilophosaurus: 'dilophosaurus', velociraptor: 'velociraptor', tyrannosaurus: 'tyrannosaur',
  herd: 'a herd', hunt: 'hunters loose', water: 'water', woods: 'woods', rocks: 'rocks',
} as Readonly<Record<Sight, string>>
/** What guests see the pteranodons do, as the end of "They ...". */
export const SHOW_SAYS: Readonly<Record<Show, string>> = { circle: 'circle', hang: 'hang from the rocks', dive: 'dive for fish', glide: 'glide the length of it', flock: 'fly as a flock' }
/** `Rook`, `Rook and Moss`, `Rook, Moss and Fig`; nothing for none. */
const inARow = (names: readonly string[]): string => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? '')
export const showsSay = (shows: readonly Show[]): string => inARow(shows.map((s) => SHOW_SAYS[s]))
export const VIEW_NAME = (v: string): string => (v === 'herd' ? 'a herd' : v === 'flyers' ? 'the pteranodons' : v === 'water' ? 'water' : v === 'voice' ? 'somebody who sings' : `a ${v}`)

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
  landed: 'This is us. The animals came over in crates: put each one where you want it.',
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
  gondola: 'We could hang a gondola over all this. It carries people to what is too far to walk to. I put it under Rides.',
  gondolaCrate: (name: string): string => `The cabins of ${name} are still in the hold. We could hang them over this. Look under Rides.`,
  buy: 'We can afford the next piece of the island. Zoom out and have a look.',
  /** Who answers a siren in an area with no station of its own. */
  farOff: 'No station stands there: ours come by the road.',
  onTheSpot: (road: number): string => `Men on the spot. Now they come by the road, ${road} seconds`,
  mended: (name: string): string => `${name}’s fence stands again.`,
  gate: 'They leave their beds when it is light, and pay as they arrive.',
  night: 'They sleep where there are rooms. The planes bring more in the morning.',
  /** The first words after the night: who is not there to hear them. Those the cut took were on no card of the night's (R160), so it says when. */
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
  billsTake: (m: number, hour: number): string => `The bills at ${hour}:00 take ${money(m)}, more than this leaves`,
  leaseIs: (m: number, share: number, over: number): string => `$${m}M, and ${Math.round(share * 100)}% of what comes in over $${over}M: it moves with every guest`,
  givenStands: 'It came with the island, and stays where it is.',
  crosses: (riders: number): string => (riders > 0 ? `It would cross the loop: ${riders} fewer ${riders === 1 ? 'rider' : 'riders'}` : 'It would cross the riding loop'),
  inView: (names: readonly string[]): string => `Those who come to see ${names.length > 2 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(' and ')} would look at it`,
  noKeepers: 'No keeper yard feeds it here',
  farKeepers: (steps: number, reach: number): string => `Not fed: keepers ${steps} squares off, and they carry its food ${reach}`,
  fedFrom: (steps: number, reach: number): string => `Fed from ${steps} squares off. They carry its food ${reach}`,
  /** The one thing that would mend a place (R312). */
  /** Safety, where a hunter in the hand takes from it: which way is good, and what adds to it. */
  lessSafe: (from: number, to: number): string => `Less safe here: ${from} to ${to} of 10. Under 3 guests keep away. A station adds ${RATING.station[0]}`,
  toLight: 'The dark ground is out of their reach, the light is not',
  yardNearer: 'No free ground here is in their reach. A keeper yard nearer would do',
  works: 'Guests see the works from its front',
  worksAll: 'Guests see the works from its front. Three squares off they do not',
  turnFed: 'Turned another way it is fed (R)',
  turnClear: 'Turned another way they do not (R)',
  farGrooms: (steps: number, reach: number): string => `No saddle: ${steps} squares from the grooms, and they walk ${reach}`,
  missesGate: 'The jeeps cannot get in: take in their gate',
  onlyJeeps: 'Only where the jeeps go',
  eatsLarge: 'It eats triceratops',
  founds: (name: string, second: boolean): string => (second ? `Let ${name} loose here: the herd takes after both` : `Let ${name} loose here: the whole herd takes after it`),
  /** Said while the range is empty: what comes first keeps it. */
  oneHerd: 'No other kind can join it there',
  noHerd: 'No herd takes after one of these',
  wrongMeat: 'It wants triceratops. There is nothing else on that range it will touch.',
  noRooms: 'No rooms for them yet',
  noSeats: 'No seats on the planes for them',
  feeds: (names: readonly string[]): string => (names.length ? `Feeds ${names.join(', ')}` : 'Feeds no one yet'),
  loop: 'Click the way it goes, and end at the blue arch. Right-click takes a stretch back.',
  noWay: 'No way round. Right-click takes a stretch back',
  range: 'Drag over the ground to fence it in. Drag again beside it for more.',
  give: 'Drag over what the range should give back.',
  town: 'We own the town. There is nobody left to pay a lease to.',
  debtFull: 'We owe money, and the bank has lent all it will. Nothing can be built until the guests pay it back, or something is sold.',
  debt: 'We owe money. Nothing can be built until the guests pay it back, or the bank lends: the plus under the clock.',
  bank: 'We have not the money for a resort. The bank has: the plus under the clock.',
} as const

export const ANIMAL_PLURAL: Readonly<Record<string, string>> = { velociraptor: 'raptors', dilophosaurus: 'dilophosaurs', tyrannosaurus: 'tyrannosaurs', gallimimus: 'gallimimus', triceratops: 'triceratops', stegosaurus: 'stegosaurs', diplodocus: 'diplodocus' }
