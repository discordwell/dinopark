/**
 * The coaster's words (11 section 2b, R324): few, and each naming the animal and the place. What the hand says before a click,
 * the test ride's one sentence, what a mark on its strip is, and what its riders say.
 */
import { KEY } from './keyNames.ts'
import { COASTER_CROWDS } from '../data/coaster.ts'
import type { Silent } from '../frontback/answers.ts'
import { guestsAMonth } from './lineWords.ts'
import { GLASS_NOT } from './tunnelWords.ts'

const sum = (m: number): string => `$${m.toFixed(1)}M`
const more = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n).toFixed(1)}`

/** The assistant, once: on the first morning nobody asks for anything, or once the money lies about; and to whoever comes to such a zoo later. */
export const COASTER_COMES = 'New under Rides: a coaster.'
/** Once more, to somebody who has laid none and has the money for one lying about. */
export const COASTER_AGAIN = (closing: boolean): string => `You can afford a coaster, about $40M. ${closing ? 'You keep its blueprint.' : 'See Rides.'}`

export const COASTER_TILES = {
  start: 'Roller coaster',
  go: 'Keep editing',
  home: 'Finish the track',
  join: 'Close the gap',
  nextToo: 'Remove next piece',
  build: 'Build',
  back: 'Right click: undo',
  turn: 'R: turn the train around',
  get turnPaper() { return `${KEY.turn}: turn the coaster` },
  paper: (m: string): string => `blueprint, ${m}`,
  from: (m: number): string => `from ${sum(m)}`,
  /** One that was taken apart in the zoo and sent: it stands again for nothing. */
  pieces: 'packed, free',
} as const

export const COASTER_HAND = {
  first: 'Click beside a path to start.',
  /** Over land without a ring. */
  notOurs: { sale: 'Not your land. Click its sign to buy it.', later: 'This land is not for sale yet.' },
  shutIn: 'No room here for a track.',
  get next() { return `Point where the next piece should end. ${KEY.trackUp}, ${KEY.trackDown}: higher, lower.` },
  high: (m: number, kmh: number): string => `${m} m high, ${kmh} km/h`,
  chain: (m: number): string => `Chain lift: ${sum(m)}`,
  lifted: (over: string): string => `Lowest possible over ${over}`,
  /** From the first piece on: what it will cost brought home the shortest way, which the game knows (the fifth jobs, 2026-12-30: "from $18M" became $30.1M, and only the last click said so). */
  finished: (m: number, have = Infinity): string => `Finished: ${sum(m)}${m > have + 1e-9 ? `, you have ${sum(have)}` : ''}`,
  /** Before that, and where it finds no way home: the least. */
  least: (m: number, have: number): string => `From ${sum(m)}${m > have + 1e-9 ? `, you have ${sum(have)}` : ''}`,
  inAll: (m: number, guests: number): string => `${sum(m)}, ${guestsAMonth(guests)}`,
  short: (m: number, have: number): string => `Costs ${sum(m)}, you have ${sum(have)}. The plan is kept.`,
  far: (n: number): string => `${n} pieces`,
  /** Where the click that closes it lies under the pointer; asked for by *Finish the track* a button says it. Of one that stands already the click pays. */
  click: 'Click to finish the plan. Nothing is paid yet.',
  builds: 'Click to build.',
  /** The buttons under *Bring it home*: yes with its price, or drawn until there is enough; and no. */
  build: (m: number): string => `Build ${sum(m)}`,
  mend: (m: number): string => (m > 0.005 ? `Build ${sum(m)}` : 'Build'),
  leave: 'Keep the plan',
  /** `glass`: a tunnel of his goes with them (day-4, D124: "I thought it was thrown away"). */
  goes: (n: number, glass: boolean): string => (glass ? `Removes ${n} pieces, glass tunnel included. “${COASTER_TILES.go}” keeps them.` : n === 1 ? 'Removes 1 piece.' : `Removes ${n} pieces.`),
  rough: (worth: number, over: number): string => `${over} km/h too fast: Thrill ${more(worth)}. ${KEY.brake}: brake`,
  stirs: (name: string): string => `${name} may escape sooner`,
  tooDear: (m: number, have: number): string => `Costs ${sum(m)}, you have ${sum(have)}.`,
  change: (m: number): string => (m > 0 ? `Costs ${sum(m)}` : m < 0 ? `${sum(-m)} back` : 'Free'),
  /** The piece pointed at would be the last that can be laid: why, and what would do. */
  dead: (why: string): string => `Dead end: ${why}.`,
  deadBut: { get higher() { return `Go higher (${KEY.trackUp}).` }, get lower() { return `Go lower (${KEY.trackDown}).` }, ends: 'Click a ring instead.' },
  stuck: (why: string): string => `Dead end: ${why}.`,
  wayBack: (n: number): string => (n === 0 ? 'Right click: undo.' : n === 1 ? 'Click a ring to replace the last piece.' : `Click a ring to replace the last ${n} pieces.`),
  instead: (n: number): string => (n === 1 ? 'Replaces the last piece.' : `Replaces the last ${n} pieces.`),
  /** What is in the way of each stands on the map, beside it. */
  misfit: (n: number): string => `${n === 1 ? '1 piece does' : `${n} pieces do`} not fit. Click, then close the gap.`,
} as const

/** One that is close by and will do nothing, and what would change that. */
export const WILL_NOT: Readonly<Record<Silent, (name: string) => string>> = {
  hungry: (n) => `${n} is too hungry to react`,
  broken: (n) => `${n} cannot react: broken pen`,
  far: (n) => `Too far for ${n} to react. Go closer for more Thrill.`,
  high: (n) => `Too high for ${n} to react. Go lower for more Thrill.`,
  low: (n) => `Too low for ${n} to react. Go higher for more Thrill.`,
  ...GLASS_NOT,
}
/** The test ride's one sentence. */
export const COASTER_SAYS = {
  best: (what: string): string => `Best: ${what}.`,
  worst: (what: string): string => `Worst: ${what}.`,
  nothing: 'No thrills yet: add drops or pass close to animals.',
  fall: (m: number, over: string): string => (over ? `the ${m} m drop over ${over}` : `the ${m} m drop`),
  speed: (kmh: number): string => `top speed ${kmh} km/h`,
  lift: 'riders lifted off their seats',
  press: 'a fast curve',
  rough: 'a curve taken too fast',
  works: (what: string): string => `${what} in view`,
  long: (n: number): string => `${n} squares without a thrill`,
} as const

export const THRILL_SAYS = {
  fall: (m: number, w: number): string => `${m} m drop: ${more(w)}`,
  speed: (kmh: number, w: number): string => `${kmh} km/h: ${more(w)}`,
  lift: (w: number): string => `Riders lifted off their seats: ${more(w)}`,
  press: (w: number): string => `Fast curve: ${more(w)}`,
  rough: (w: number, over: number): string => `${over} km/h too fast: ${more(w)}`,
} as const
/** What holds a train that is too fast (day-7, D380: a ride set up anew "wrote 'Too fast' all over"): on the curve itself, on its card for all of them at once, and of one that is there. */
export const COASTER_BRAKE = {
  over: (kmh: number): string => `${kmh} km/h too fast`,
  set: 'Brake',
  does: 'Free',
  all: (n: number): string => (n === 1 ? 'Brake the fast curve' : `Brake ${n} fast curves`),
  here: 'Brake here',
  off: 'Remove brake',
  goes: 'Adds a brake',
} as const
/** The height of the piece that is picked: two arrows beside it. */
export const COASTER_HEIGHT = {
  up: '▲', down: '▼',
  get higher() { return `Higher (${KEY.trackUp})` }, get lower() { return `Lower (${KEY.trackDown})` },
} as const

export const COASTER_CARD = {
  /** One sent along from the zoo, before it is paid for: which part of it costs (day-4, D139: "stands again for nothing", and then $17.9M). */
  came: (n: number, m: number): string => `New: ${n === 1 ? '1 piece' : `${n} pieces`}, ${sum(m)}. The rest is free.`,
  trains: 'Trains',
  look: 'Material',
  timber: 'Timber',
  steel: 'Steel',
  partTrain: 'Train',
  partRails: 'Rails',
  partPosts: 'Supports',
  head: 'Dinosaur head',
  nobody: 'None',
  hint: 'To change the ride, click its track.',
  take: 'Remove',
  lower: 'Lower',
  higher: 'Higher',
  dressing: 'Colors',
  draw: 'Save blueprint',
  drawn: 'Saved',
  /** Both limits, whatever his has: under the lower one it said "Too tame for thrill-seekers" alone, and three of four built theirs into the gap (2027-01-01). */
  crowd: `Families like Thrill under ${COASTER_CROWDS.families}, thrill-seekers over ${COASTER_CROWDS.bold}.`,
  few: 'Too wild for most guests.',
  /** More want to ride than there are seats: a longer track goes fewer times a month, and of a thrill of 6.1 for $26M came 155 where there had been 196. */
  full: (more: boolean): string => `No free seats${more ? ': add a train' : ''}.`,
  stirred: (names: string): string => `${names} may escape sooner: too close to this ride.`,
  camera: 'Photo here',
  here: 'Take it here',
  only: 'Not built yet',
  open: 'Open',
  notOpen: 'Not open yet',
} as const

/** What guests say of it. */
export const COASTER_RIDER = {
  up: 'AAAAAH!',
  by: (name: string): string => `${name} is RIGHT THERE!`,
  rode: 'Again! Again!',
} as const
