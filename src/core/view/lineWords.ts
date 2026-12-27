/**
 * The gondola's words (11 section 2, R288): few, and each naming the thing and the place. What the hand says before a
 * click, the test ride's one sentence, what a mark on its strip is, and what its riders say.
 */
import { LINE, RIDE_CROWDS, RIDE_THRILL, type CabinKind, type LineTune } from '../data/gondola.ts'
import type { BuildingKind, Tag } from '../data/frontBack.ts'
import type { Refusal } from '../frontback/actions.ts'
import type { SightKind } from '../frontback/rideSight.ts'
import type { SceneryKind } from '../data/scenery.ts'

const sum = (m: number): string => `$${m.toFixed(1)}M`
/** With its own sign either way: it said "+-21 guests a day" of a ride that loses some (day-4, 2026-12-26). */
export const guestsADay = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n)} guests a day`
/** $M a ride, as a board prints it: "$6K". */
export const fareSum = (m: number): string => (m <= 0 ? 'Free' : `$${Math.round(m * 1000)}K`)
export const of = (name: string): string => (name.endsWith('s') ? `${name}’` : `${name}’s`)
const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']
export const nth = (n: number): string => NTH[n - 1] ?? `${n}th`

/** The assistant, once, with the second letter's first quiet moment. */
export const LINE_COMES = 'If you have a minute: we could hang a gondola over all this. I put it under Rides.'

/** The same where a pen stands further than people's legs last: the line answers what turned them back. */
export const LINE_FOR_FAR = (pen: string): string => `${pen} is a long walk, and some turn back. A gondola would carry them there: its station fits on the gold ground. It is under Rides.`

/** The same, once, with the third letter, where a line is open: its other cabins. */
export const CHAIRS_COME = 'The investors sent open chairs for the gondola. Wilder than cabins. They are on its card.'

export const LINE_TILES = {
  start: 'Gondola',
  more: 'One more line',
  go: 'Go on drawing',
  /** A line that is whole and only drawn: the tile opens its card, and there a button builds it, with its price. */
  drawn: 'Your drawing', toBuild: (m: string): string => `${m} to build`,
  shows: (view: number): string => `View ${view.toFixed(1)}`,
  low: 'Low tower',
  high: 'High tower',
  station: 'Station',
  glass: 'Glass tunnel',
} as const
/** What each post is good for, under its tile's name. */
export const POST_SAYS = { low: 'close by, not over roofs', high: 'sees far, and everything', station: 'on and off', glass: 'right through where they live' } as const

/** What the hand says, first line first. */
export const LINE_HAND = {
  first: 'The first station: beside a path.',
  far: (n: number): string => `${n} more ${n === 1 ? 'tower' : 'towers'} on the way: too far for one cable.`,
  ring: 'Back where it began: a ring.',
  soFar: (m: number): string => `${sum(m)} so far`,
  inAll: (m: number, guests: number): string => `${sum(m)} in all, ${guestsADay(guests)}`,
  short: (m: number, have: number): string => `${sum(m)} in all. We have ${sum(have)}: it stays drawn till then.`,
  /** By the day, before it is paid for (co-new-2: the bills went from $200K to $920K and nothing had said so). */
  runs: (m: number): string => `${sum(m)} a day to run`,
  path: (m: number): string => `${sum(m)} of it is a path to its stairs`,
  loses: (names: string): string => `It takes what hides the works from ${names}`,
  back: 'Right click takes the last one back.',
  /** Under the pointer, before the press: what it would take up, or that it adds a tower (day-6 pulled at a tower and had a second one). */
  takes: (station: boolean): string => `Pull it, and the ${station ? 'station' : 'tower'} goes along.`,
  takesCable: (m: number): string => `Pull the cable here for one more tower: ${sum(m)}.`,
  /** Where a tower is in hand over a path: what would stand there is a station, and it has no room (zoo-3: "No room for a station here", placing a tower). */
  onPath: 'No tower stands on a path, and a last station has no room here. The lit squares take a tower.',
  /** Over a path, before the first press and before the second (day-7, D372: "a press near a path ends the line as a station"). */
  beside: 'A tower beside the path. Press here twice for the last station.',
  /** Where none stands as he points: the nearest that would, shown there; or that none would. */
  gold: 'The gold tower is the nearest that would do.',
  nowhere: 'Nothing in reach takes a tower now. Right click takes the last one back.',
  /** Why no station stands here, and where the nearest does (R330; co-new-2 was refused eight times without a reason). */
  noStation: (why: string, gold: boolean): string => `${why} ${gold ? 'The gold squares are the nearest that take one.' : 'No ground of ours takes one now.'}`,
  inTheWay: (what: string): string => `${what.charAt(0).toUpperCase()}${what.slice(1)} is in the way: a station takes ${LINE.side} by ${LINE.side} squares.`,
  itself: 'the line itself',
  /** What the click that ends a new line does, and that ends what is added to a standing one: the first is still only drawn. */
  whole: 'A last station: the line ends here, still only drawn.',
  builds: 'This click builds it.',
  moves: (m: number): string => (m > 0 ? `${sum(m)} to set it here` : m < 0 ? `${sum(-m)} back` : 'It costs nothing here'),
  more: (n: number): string => `with ${n} more ${n === 1 ? 'tower' : 'towers'}`,
  hides: (names: string): string => `Trees or roofs hide ${names}`,
  dull: 'Nothing new for a while',
} as const

/** Why one cable cannot go so far; `herd`: there is one here, over which it goes further. */
export const TOO_FAR = (herd: boolean): string => `Too far: a cable reaches ${LINE.reach} squares${herd ? `, and ${LINE.overHerd} over a herd, from one high tower to another` : ''}.`
/** Why a post cannot stand there, and what would do. */
export const LINE_REFUSED: Readonly<Partial<Record<Refusal['code'], string>>> = {
  'off-site': 'Off our land.',
  'parcel-closed': 'This land is not ours yet.',
  ground: 'A station wants flat, dry ground.',
  occupied: 'Something stands here.',
  'door-blocked': 'No room before its stairs.',
  'no-path': 'No way for a path to its stairs.',
  span: TOO_FAR(false),
  house: 'Too low to pass over that roof. A high tower would clear it.',
  tall: 'No cable goes over that. Go round it.',
  'half-line': `A ride goes from one station to another, ${LINE.least} squares off at the least.`,
  low: 'Too low over what stands there.',
  turn: 'No cabin turns as sharply as that. Another tower on the way round would do.',
  glass: 'No glass goes through there.',
}

/** The same where none of these is the reason. */
export const CANNOT_STAND = 'It cannot stand like this.'

/** On the card of a ride that is only drawn, when something has come to stand in its way since: it says which post, what is there and what to do. */
export const LINE_STUCK = {
  first: 'Its first station', station: 'Its station', tower: (n: number): string => `Tower ${n}`,
  says: (who: string, what: string | null, why: string): string => (what ? `${who} is in the way of ${what} now. Drag it aside.` : `${who}: ${why.charAt(0).toLowerCase()}${why.slice(1)}`),
} as const

export const SIGHT_CALLED: Readonly<Record<Exclude<SightKind, 'animal' | 'statue'>, string>> = { herd: 'the mammoths', pack: 'the pack', hunt: 'the chase', flock: 'the pteranodons', young: 'the young ones', riders: 'the riders', water: 'water', woods: 'treetops', rocks: 'rocks', fountain: 'the fountain', arch: 'the arch', topiary: 'the topiary', garden: 'the garden' }
/** What the mark says of the hunt between a range's pack and its herd: nobody is caught by day. */
export const HUNT_SAYS = 'The pack after the herd'
export const STATUE_CALLED = (name: string): string => `the statue of ${name}`
export const WORKS_CALLED: Readonly<Record<BuildingKind | 'lane', string>> = {
  lane: 'the keepers’ lane', yard: 'the keeper yard', lab: 'the back of the lab', station: 'the guard station', control: 'the control room', shelter: 'the shelter', visitorCenter: 'the gate',
}

/** The test ride's one sentence. */
export const RIDE_SAYS = {
  best: (what: string): string => `Best: ${what}.`,
  worst: (what: string): string => `Worst: ${what}.`,
  clean: 'Nothing spoils it.',
  nothing: 'There is nothing to see from it yet.',
  over: (name: string): string => `low over ${name}`,
  within: (name: string): string => `right through ${name}, in glass`,
  past: (name: string): string => `close past ${name}`,
  above: (name: string): string => `${name} from up there`,
  water: (whose: string): string => (whose ? `low over the water at ${of(whose)}` : 'low over the water'),
  end: (what: string): string => `${what}, right at the end`,
  start: (what: string): string => `${what}, first thing`,
  dull: 'nothing new',
  after: (what: string, n: number): string => `${what} after the ${nth(n)} tower`,
  leaving: (what: string): string => `${what} on the way out of the station`,
} as const

/** Where the player's own things have it, as the cabin passes. */
export const BROUGHT_TO: Readonly<Partial<Record<SceneryKind, (name: string) => string>>> = {
  rack: (n) => `${n} at its rack`, pool: (n) => `${n} at its pool`, shade: (n) => `${n} under its tree`, post: (n) => `${n} at its post`,
}

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
/** A mark of the strip, pointed at. */
export const MARK_SAYS = {
  /** The line itself, pointed at beside its marks and bars: of a gondola, and of a coaster. */
  line: 'The ride from end to end. Grey: nothing new to see. Red: our works.',
  track: 'The ride from end to end: how high it is, and by its colour how fast. Orange under it: an animal goes along.',
  sight: (name: string, worth: number): string => `${capital(name)}: +${worth.toFixed(1)}`,
  /** Of a herd whose ground the ride only goes past, or cuts the corner of. */
  past: 'right over their ground you would see more of them', glimpse: 'longer over their ground you would see more of them',
  again: 'the second of a kind counts half',
  sold: 'another gondola shows it too, so it counts half',
  works: (name: string, worth: number): string => `${capital(name)}: −${Math.abs(worth).toFixed(1)}`,
  dull: (squares: number, worth: number): string => `Nothing new for ${Math.round(squares)} squares: −${Math.abs(worth).toFixed(1)}`,
  finale: (name: string, worth: number): string => `It ends on the best of them, ${name}: +${worth.toFixed(1)}`,
} as const

/** What a line's Thrill is made of: beside the hand as a tower brings it, and whole on the number itself, pointed at. */
export const LINE_THRILL = {
  over: (name: string, w: number): string => `Low over ${name}: Thrill +${w.toFixed(1)}`,
  long: (w: number): string => `A long way between two high towers: Thrill +${w.toFixed(1)}`,
  fall: (w: number): string => `From a high tower to a low one: Thrill +${w.toFixed(1)}`,
  cabin: { closed: '', chair: 'Open chairs', glass: 'Glass floors' } satisfies Readonly<Record<CabinKind, string>>,
  times: (text: string, n: number): string => (n > 1 ? `${text}, ${n} times` : text),
  made: (parts: readonly string[]): string => `Every ride has a Thrill of ${RIDE_THRILL.base.toFixed(1)}. ${parts.length ? `${parts.join('. ')}.` : 'Low over an animal it has more, most over a hunter; so it has on long ways between high towers, and in open chairs.'}`,
} as const
export const LINE_CARD = {
  view: 'View', thrill: 'Thrill', riders: 'Riders an hour',
  ride: 'Ride it', again: 'Ride it again', skip: 'Skip', open: 'Open it', notOpen: 'Not open yet',
  drag: 'Drag a tower to move it, or the cable to add one.', extend: 'Click its last station to go on from there.', drawn: 'Only drawn yet',
  fare: 'Fare', cabins: 'Cabins', tune: 'Tune',
  fair: 'Fair', good: 'Good value!', dear: 'A bit dear', refused: 'Nobody pays that', free: 'Everybody rides',
  best: (v: number): string => `Best View it ever had: ${v.toFixed(1)}`,
  sell: 'Sell', sure: 'Sure? Sell', back: 'Take it back',
  partCabins: 'Cabins', partTowers: 'Towers', partLamps: 'Lamps',
  brings: (n: number): string => `${n} guests a day want to ride it`,
  /** And how many did: yesterday, if it ran the whole of it, and today up to now. */
  rode: (yesterday: number | null, today: number): string => (yesterday === null ? `Today ${today} have so far` : `Yesterday ${yesterday} did, today ${today} so far`),
  would: (n: number): string => guestsADay(n),
  carries: (n: number, whom: string): string => (whom ? `It took ${n} on their way to ${whom} yesterday` : `It took ${n} home yesterday`),
  families: 'Families love it. Too tame for the bold.', bold: 'The bold love it. Too much for families.',
  /** Between the two few get on, and it says on which side more would (day-1 flew one there: "learned there is a dead middle"). */
  between: `Too much for families, too tame for the bold: few get on. Families like it under ${RIDE_CROWDS.families}, the bold over ${RIDE_CROWDS.bold}.`,
  /** What the theme does, before it is pressed and after: "Name it for the large ones" had been pressed by three players, and none saw a change; "Theme it: the Cretaceous ones" said nothing to a fourth. */
  theme: (name: string | null, tag: string, more: number): string => `${name === null ? `Hang up their pictures: three ${tag} in one ride` : `Call it ${name}, and hang up their pictures`}${more > 0 ? `, +${more} guests a day` : ''}`,
  themed: (tag: string, more: number): string => `Their pictures are up: three ${tag} in one ride ✓${more > 0 ? ` +${more} guests a day` : ''}`,
  /** Under a name that takes no more letters. */
  full: 'That is all the board has room for.',
  down: 'Take it down', low: 'Low', high: 'High', onward: 'Go on from here',
} as const

export const TUNE_NAME: Readonly<Record<LineTune, string>> = { none: 'No tune', waltz: 'A waltz', march: 'A march', lullaby: 'A lullaby', calypso: 'A calypso' }
export const CABIN_NAME: Readonly<Record<CabinKind, string>> = { closed: 'Closed cabins', chair: 'Open chairs', glass: 'Glass floors' }
export const THEME_LINE: Readonly<Record<Tag, string>> = { hunter: 'The Hunters’ Line', grazer: 'The Grazers’ Line', large: 'The Giants’ Line', colossal: 'The Colossal Line', jurassic: 'The Jurassic Line', cretaceous: 'The Cretaceous Line' }

/** Other cabins chosen in the list, before they are paid for: who stays away for them and who comes (day-4, D115: "it really draws fewer guests than before"). */
export const SWAP = {
  says: (s: { readonly families: number; readonly bold: number; readonly all: number; readonly riders: readonly [number, number] }): string => {
    const part = (n: number, who: string): string[] => (Math.abs(n) < 1 ? [] : [`${Math.abs(n)} ${n < 0 ? 'fewer' : 'more'} ${who}`]), who = [...part(s.families, 'from families'), ...part(s.bold, 'of the bold')]
    return `${who.length ? `${who.join(', ')}: ` : ''}${s.all === 0 ? 'as many guests as now' : `${Math.abs(s.all)} ${s.all < 0 ? 'fewer' : 'more'} guests a day in all`}.${s.riders[0] === s.riders[1] ? '' : ` It carries ${s.riders[1]} an hour, now ${s.riders[0]}.`}`.replace(/^./, (c) => c.toUpperCase())
  },
  yes: (m: string): string => `Hang them, ${m}`,
  no: 'Leave it as it is',
} as const

/** What guests say of it: waiting, up there, and once they are down. */
export const RIDER_SAYS = {
  waits: (line: string): string => `Next one is ours! ${line}.`,
  waitsTo: (pen: string): string => (pen ? `This one goes to ${pen}.` : 'My feet hurt. We ride back.'),
  over: [(p) => `${p}! Straight down!`, (p) => `Look, look, it’s ${p}!`, (p) => `${p} looks so small from here.`, (p) => `Don’t drop your hat on ${p}.`] as readonly ((pen: string) => string)[],
  up: ['You can see everything.', 'It swings!', 'Hold on to your hat.'],
  rode: [(p) => `We flew over ${p}!`, (p) => `Again! ${p} was right there.`, (p) => `The best bit was ${p}.`] as readonly ((pen: string) => string)[],
  nothing: 'It was a nice sit down.',
  /** On the island, of one that came over from the zoo (R358). */
  known: (ride: string): string => `We rode ${ride} at the old zoo. We came for it.`,
  works: 'From up there it’s all lanes and yards.',
  tame: 'Too tame for me.',
  wild: 'Too wild for the little one.',
  dear: 'All that money for a ride?',
} as const
