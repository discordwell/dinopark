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
export const guestsAMonth = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n)} guests a month`
/** $M a ride, as a board prints it: "$6K". */
export const fareSum = (m: number): string => (m <= 0 ? 'Free' : `$${Math.round(m * 1000)}K`)
export const of = (name: string): string => (name.endsWith('s') ? `${name}’` : `${name}’s`)
export const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']
export const nth = (n: number): string => NTH[n - 1] ?? `${n}th`

/** The assistant, once, with the second letter's first quiet moment. */
export const LINE_COMES = 'New under Rides: a gondola.'

/** The same where a pen stands further than people's legs last: the line answers what turned them back. */
export const LINE_FOR_FAR = (pen: string): string => `${pen} is too far to walk: put a gondola station on the gold squares.`

/** The same, once, with the third letter, where a line is open: its other cabins. */
export const CHAIRS_COME = 'New for gondolas: open chairs. More Thrill.'

/** The two groups under Rides (the coordinator, 2026-12-28: what he had and what he could buy looked the same). */
export const RIDE_GROUPS = { his: 'Yours', fresh: 'New' } as const

export const LINE_TILES = {
  start: 'Gondola',
  go: 'Keep editing',
  /** A line that is whole and only drawn: the tile opens its card, and there a button builds it, with its price. */
  drawn: 'Your plan', toBuild: (m: string): string => `${m} to build`,
  low: 'Low pylon',
  high: 'High pylon',
  station: 'Station',
  glass: 'Glass tunnel',
} as const
/** What each post is good for, under its tile's name. */
export const POST_SAYS = { low: 'Close view. Cannot cross roofs.', high: 'Wide view, staff areas too.', station: 'on and off', glass: 'Goes through a pen.' } as const

/** What the hand says, first line first. */
export const LINE_HAND = {
  first: 'Click beside a path to start.',
  far: (n: number): string => `${n} more ${n === 1 ? 'tower' : 'towers'} on the way: too far for one cable.`,
  ring: 'Click for a round trip.',
  soFar: (m: number): string => `${sum(m)} so far, not paid yet`,
  inAll: (m: number, guests: number): string => `${sum(m)} in all, ${guestsAMonth(guests)}`,
  short: (m: number, have: number): string => `Costs ${sum(m)}, you have ${sum(have)}.`,
  /** By the day, before it is paid for (co-new-2: the bills went from $200K to $920K and nothing had said so). */
  runs: (m: number): string => `Upkeep ${sum(m)} a month`,
  path: (m: number): string => `Includes ${sum(m)} for a path`,
  loses: (names: string): string => `${names}’s guests will see staff areas`,
  back: 'Right click: undo',
  /** Under the pointer, before the press: what it would take up, or that it adds a tower (day-6 pulled at a tower and had a second one). */
  takes: (station: boolean): string => `Pull it, and the ${station ? 'station' : 'pylon'} goes along.`,
  takesCable: (m: number): string => `Drag to add a pylon here: ${sum(m)}.`,
  /** Where a tower is in hand over a path: what would stand there is a station, and it has no room (zoo-3: "No room for a station here", placing a tower). */
  onPath: 'No room here.',
  /** Over a path, before the first press and before the second (day-7, D372: "a press near a path ends the line as a station"). */
  beside: 'Click twice to end with a station here.',
  /** Where none stands as he points: the nearest that would, shown there; or that none would. */
  gold: 'Click the gold pylon instead.',
  nowhere: 'No pylon fits within reach. Right click: undo.',
  /** Why no station stands here, and where the nearest does (R330; co-new-2 was refused eight times without a reason). */
  noStation: (why: string, gold: boolean): string => `${why} ${gold ? 'Click the gold squares instead.' : 'No station fits on your land.'}`,
  inTheWay: (what: string): string => `${what.charAt(0).toUpperCase()}${what.slice(1)} is in the way: a station takes ${LINE.side} by ${LINE.side} squares.`,
  itself: 'this gondola',
  /** What the click that ends a new line does, and that ends what is added to a standing one: the first is still only drawn. */
  whole: 'Click to finish the plan. Nothing is paid yet.',
  builds: 'Click to build.',
  moves: (m: number): string => (m > 0 ? `Costs ${sum(m)}` : m < 0 ? `${sum(-m)} back` : 'Free'),
  more: (n: number): string => `with ${n} more ${n === 1 ? 'tower' : 'towers'}`,
  hides: (names: string): string => `Trees or roofs hide ${names}`,
  dull: 'Nothing new',
} as const

/** Why one cable cannot go so far; `herd`: there is one here, over which it goes further. */
export const TOO_FAR = (herd: boolean): string => `Too far: a cable reaches ${LINE.reach} squares${herd ? `, or ${LINE.overHerd} between high pylons over a herd` : ''}.`
/** Why a post cannot stand there, and what would do. */
export const LINE_REFUSED: Readonly<Partial<Record<Refusal['code'], string>>> = {
  'off-site': 'Off our land.',
  'parcel-closed': 'Not your land yet.',
  ground: 'A station wants flat, dry ground.',
  occupied: 'Something stands here.',
  'door-blocked': 'No room for the stairs.',
  'no-path': 'No path can reach this station.',
  span: TOO_FAR(false),
  house: 'Too low over that roof: use a high pylon.',
  tall: 'No cable can cross here: go around.',
  'half-line': `Stations must be at least ${LINE.least} squares apart.`,
  low: 'The cabins would hit something here.',
  turn: 'Turn too sharp: add a pylon.',
  glass: 'No glass tunnel fits there.',
}


/** On the card of a ride that is only drawn, when something has come to stand in its way since: it says which post, what is there and what to do. */
export const LINE_STUCK = {
  first: 'The first station', station: 'The last station', tower: (n: number): string => `Pylon ${n}`,
  says: (who: string, what: string | null, why: string): string => (what ? `${who} is in the way of ${what} now: drag it aside.` : `${who}: ${why.charAt(0).toLowerCase()}${why.slice(1)}`),
} as const

export const SIGHT_CALLED: Readonly<Record<Exclude<SightKind, 'animal' | 'statue'>, string>> = { herd: 'the mammoths', pack: 'the pack', hunt: 'the chase', flock: 'the pteranodons', young: 'the babies', riders: 'the riding trail', water: 'water', woods: 'treetops', rocks: 'rocks', fountain: 'the fountain', arch: 'the arch', topiary: 'the topiary', garden: 'the garden' }
/** What the mark says of the hunt between a range's pack and its herd: nobody is caught by day. */
export const HUNT_SAYS = 'Predators chasing the herd'
export const STATUE_CALLED = (name: string): string => `the statue of ${name}`
export const WORKS_CALLED: Readonly<Record<BuildingKind | 'lane', string>> = {
  lane: 'the staff path', yard: 'the keeper yard', lab: 'the lab', station: 'the security station', control: 'the command center', shelter: 'the shelter', visitorCenter: 'the entrance',
}

/** The test ride's one sentence. */
export const RIDE_SAYS = {
  best: (what: string): string => `Best: ${what}.`,
  worst: (what: string): string => `Worst: ${what}.`,
  clean: 'Nothing spoils it.',
  nothing: 'Nothing to see yet.',
  over: (name: string): string => `low over ${name}`,
  within: (name: string): string => `glass tunnel at ${name}`,
  past: (name: string): string => `close past ${name}`,
  above: (name: string): string => `${name} from above`,
  water: (whose: string): string => (whose ? `low over the water at ${of(whose)}` : 'the water'),
  end: (what: string): string => `${what} at the end`,
  start: (what: string): string => `${what} at the start`,
  dull: 'nothing new',
  after: (what: string, n: number): string => `${what} after the ${nth(n)} pylon`,
  leaving: (what: string): string => `${what} at the start`,
} as const

/** Where the player's own things have it, as the cabin passes. */
export const BROUGHT_TO: Readonly<Partial<Record<SceneryKind, (name: string) => string>>> = {
  rack: (n) => `${n} at its feeder`, pool: (n) => `${n} at its pool`, shade: (n) => `${n} under its tree`, post: (n) => `${n} at its scratching post`,
}

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
/** A mark of the strip, pointed at. */
export const MARK_SAYS = {
  /** The line itself, pointed at beside its marks and bars: of a gondola, and of a coaster. */
  line: 'Gray: nothing new. Red: staff areas.',
  track: 'Height of the track. Color: speed. Orange: an animal.',
  sight: (name: string, worth: number): string => `${capital(name)}: +${worth.toFixed(1)}`,
  /** Of a herd whose ground the ride only goes past, or cuts the corner of. */
  past: 'more from right above', glimpse: 'more if the ride stays longer',
  again: 'same kind seen already: counts less',
  sold: 'another gondola shows it: counts half',
  works: (name: string, worth: number): string => `${capital(name)}: −${Math.abs(worth).toFixed(1)}`,
  dull: (squares: number, worth: number): string => `Nothing new for ${Math.round(squares)} squares: −${Math.abs(worth).toFixed(1)}`,
  finale: (name: string, worth: number): string => `It ends on the best of them, ${name}: +${worth.toFixed(1)}`,
} as const

/** What a line's Thrill is made of: beside the hand as a tower brings it, and whole on the number itself, pointed at. */
export const LINE_THRILL = {
  over: (name: string, w: number): string => `Low over ${name}: Thrill +${w.toFixed(1)}`,
  long: (w: number): string => `Long cable between high pylons: Thrill +${w.toFixed(1)}`,
  fall: (w: number): string => `Drop from a high pylon: Thrill +${w.toFixed(1)}`,
  cabin: { closed: '', chair: 'Open chairs', glass: 'Glass floors' } satisfies Readonly<Record<CabinKind, string>>,
  times: (text: string, n: number): string => (n > 1 ? `${text}, ${n} times` : text),
  made: (parts: readonly string[]): string => `Base Thrill ${RIDE_THRILL.base.toFixed(1)}. ${parts.length ? `${parts.join('. ')}.` : 'Fly low over animals for more.'}`,
} as const
export const LINE_CARD = {
  view: 'View', thrill: 'Thrill', riders: 'Max riders a month',
  ride: 'Test ride', again: 'Test again', skip: 'Skip', open: 'Open', notOpen: 'Not open yet',
  drag: 'Drag a pylon to move it, the cable to add one.', extend: 'Click an end station to extend the gondola.', drawn: 'Not built yet',
  fare: 'Price', cabins: 'Cabins', tune: 'Tune',
  fair: 'Fair', good: 'Good value!', dear: 'A bit expensive', refused: 'Nobody pays that', free: 'Everybody rides',
  best: (v: number): string => `Best View it ever had: ${v.toFixed(1)}`,
  sell: 'Sell', sure: 'Sure? Sell', back: 'Take it back',
  partCabins: 'Cabins', partTowers: 'Pylons', partLamps: 'Lamps',
  brings: (n: number): string => `${n} guests want to ride each month`,
  /** And how many did: last month, if it ran the whole of it, and this one up to now. */
  rode: (before: number | null, now: number): string => (before === null ? `${now} have this month so far` : `${before} did last month, ${now} so far this month`),
  would: (n: number): string => guestsAMonth(n),
  carries: (n: number, whom: string): string => (whom ? `It took ${n} on their way to ${whom} last month` : `It took ${n} home last month`),
  families: 'Too tame for thrill-seekers.', bold: 'Too wild for families.',
  /** Between the two few get on, and it says on which side more would (day-1 flew one there: "learned there is a dead middle"). */
  between: `Families like Thrill under ${RIDE_CROWDS.families}, thrill-seekers over ${RIDE_CROWDS.bold}.`,
  /** What the theme does, before it is pressed and after: "Name it for the large ones" had been pressed by three players, and none saw a change; "Theme it: the Cretaceous ones" said nothing to a fourth. */
  theme: (name: string | null, tag: string, more: number): string => `${name === null ? `Hang up their pictures: three ${tag} in one ride` : `Name it ${name}`}${more > 0 ? `: +${more} guests a month` : ''}`,
  themed: (tag: string, more: number): string => `Their pictures are up: three ${tag} in one ride ✓${more > 0 ? ` +${more} guests a month` : ''}`,
  /** Under a name that takes no more letters. */
  full: 'That is all the board has room for.',
  down: 'Remove', low: 'Low', high: 'High', onward: 'Extend from here',
} as const

export const TUNE_NAME: Readonly<Record<LineTune, string>> = { none: 'No tune', waltz: 'A waltz', march: 'A march', lullaby: 'A lullaby', calypso: 'A calypso' }
export const CABIN_NAME: Readonly<Record<CabinKind, string>> = { closed: 'Closed cabins', chair: 'Open chairs', glass: 'Glass floors' }
export const THEME_LINE: Readonly<Record<Tag, string>> = { hunter: 'The Predator Line', grazer: 'The Plant-Eater Line', large: 'The Large Animal Line', colossal: 'The Colossal Line', jurassic: 'The Jurassic Line', cretaceous: 'The Cretaceous Line' }

/** Other cabins chosen in the list, before they are paid for: who stays away for them and who comes (day-4, D115: "it really draws fewer guests than before"). */
export const SWAP = {
  says: (s: { readonly families: number; readonly bold: number; readonly all: number; readonly riders: readonly [number, number] }): string => {
    const part = (n: number, who: string): string[] => (Math.abs(n) < 1 ? [] : [`${Math.abs(n)} ${n < 0 ? 'fewer' : 'more'} ${who}`]), who = [...part(s.families, 'family guests'), ...part(s.bold, 'thrill-seekers')]
    return `${who.length ? `${who.join(', ')}: ` : ''}${s.all === 0 ? 'same number of guests' : `${Math.abs(s.all)} ${s.all < 0 ? 'fewer' : 'more'} guests a month`}.${s.riders[0] === s.riders[1] ? '' : ` It carries ${s.riders[1]} a month, now ${s.riders[0]}.`}`.replace(/^./, (c) => c.toUpperCase())
  },
  yes: (m: string): string => `Hang them, ${m}`,
  no: 'Cancel',
} as const

/** What guests say of it: waiting, up there, and once they are down. */
export const RIDER_SAYS = {
  waits: (line: string): string => `Waiting for ${line}.`,
  waitsTo: (pen: string): string => (pen ? `This one goes to ${pen}.` : 'My feet hurt. We ride back.'),
  over: [(p) => `Look, it’s ${p}!`, (p) => `${p} looks so small from here.`] as readonly ((pen: string) => string)[],
  up: ['You can see everything.', 'It swings!', 'Hold on to your hat.'],
  rode: [(p) => `We flew over ${p}!`, (p) => `The best part was ${p}.`] as readonly ((pen: string) => string)[],
  nothing: 'There was nothing to see.',
  /** On the island, of one that came over from the zoo (R358). */
  known: (ride: string): string => `We rode ${ride} at the old zoo.`,
  works: 'We saw too many staff areas.',
  tame: 'Too tame for me.',
  wild: 'Too wild for the kids.',
  dear: 'The ride is too expensive.',
} as const
