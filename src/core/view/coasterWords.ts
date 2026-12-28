/**
 * The coaster's words (11 section 2b, R324): few, and each naming the animal and the place. What the hand says before a click,
 * the test ride's one sentence, what a mark on its strip is, and what its riders say.
 */
import { KEY } from './keyNames.ts'
import { COASTER, COASTER_CROWDS, type AnswerKind } from '../data/coaster.ts'
import type { Refusal } from '../frontback/actions.ts'
import type { Silent } from '../frontback/answers.ts'
import { guestsAMonth, nth, of } from './lineWords.ts'
import { GLASS_DOES, GLASS_NOT, GLASS_RODE, GLASS_WILL } from './tunnelWords.ts'

const sum = (m: number): string => `$${m.toFixed(1)}M`
const more = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n).toFixed(1)}`

/** The assistant, once: on the first morning nobody asks for anything, or once the money lies about; and to whoever comes to such a zoo later. */
export const COASTER_COMES = 'New under Rides: a coaster.'
/** Once more, to somebody who has laid none and has the money for one lying about. */
export const COASTER_AGAIN = (m: number, closing: boolean): string => `We have $${Math.floor(m)}M lying about. A coaster is about $40M${closing ? ', and its drawing comes with us' : ''}. It is under Rides.`

export const COASTER_TILES = {
  start: 'Roller coaster',
  go: 'Keep editing',
  home: 'Finish the track',
  join: 'Close the gap',
  nextToo: 'Remove next piece',
  build: 'Build',
  /** The wheel is the view's here as everywhere (day-7, D381: "The wheel over the map while a track is laid changes its height and not the view"). */
  get keys() { return `${KEY.trackUp} and ${KEY.trackDown}: higher and lower.` },
  back: 'Right click: undo',
  turn: 'R: turn the train around',
  get turnPaper() { return `${KEY.turn}: turn the coaster` },
  paper: (m: string): string => `blueprint, ${m}`,
  /** One that was taken apart in the zoo and sent: it stands again for nothing. */
  pieces: 'in pieces, free',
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
  soFar: (m: number): string => `${sum(m)} so far, not paid yet`,
  inAll: (m: number, guests: number): string => `${sum(m)} in all, ${guestsAMonth(guests)}`,
  short: (m: number, have: number): string => `Costs ${sum(m)}, you have ${sum(have)}. The plan is kept.`,
  far: (n: number): string => `${n} pieces`,
  home: 'Home again.',
  joins: 'Back on the track.',
  /** Where the click that closes it lies under the pointer; asked for by *Bring it home* a button says it. */
  click: 'Click to finish the plan. Nothing is paid yet.',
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
  /** `what`: everything that is in the way of them, once each, as COASTER_WAY calls it. In one line with their number: of two, where room is short, the second was left out (looked at, 2026-12-27). */
  misfit: (n: number, what: readonly string[]): string => {
    const way = what.length ? ` In the way: ${what.length > 1 ? `${what.slice(0, -1).join(', ')} and ${what.at(-1)}` : what[0]}.` : ''
    return n === 1 ? `One piece does not fit here.${way} You lay it.` : `${n} pieces do not fit here.${way} You lay those.`
  },
  fits: 'All of it fits.',
} as const

/** What is in the way of a piece of a drawing, as it is called in a row of them, and as the mark on that piece says it (D294). */
export const COASTER_WAY = {
  thing: (what: string): { readonly what: string; readonly says: string } => ({ what, says: `${what.charAt(0).toUpperCase()}${what.slice(1)} is in the way` }),
  'off-site': { what: 'the edge of our land', says: 'Your land ends here' },
  'parcel-closed': { what: 'land that is not ours yet', says: 'Not your land yet' },
  tall: { what: 'something too high to go over', says: 'No track can cross this' },
  post: { what: 'ground that takes no post', says: `No ground for a post within ${COASTER.post} squares` },
  station: { what: 'its own station', says: 'Too close to the station' },
  own: { what: 'its own track', says: 'Too close to its own track' },
  steep: { what: 'a piece too steep to lay', says: 'Too steep' },
  other: { what: 'something that stands there', says: 'Something is in the way' },
} as const

/** What is in the way of every piece that could come next. */
export const COASTER_BLOCKED = {
  'off-site': 'your land ends there',
  'parcel-closed': 'the land ahead is not yours yet',
  post: `no room for a support within ${COASTER.post} squares`,
  low: (what: string): string => `too low to go over ${what}`,
  tall: 'no track can cross there',
  station: 'too close to the station',
  own: 'too close to its own track',
  track: (name: string): string => `too close to ${name}`,
  other: 'no room there',
} as const

/** Before the click: what an animal will do, and what that adds. */
export const WILL_SAY: Readonly<Record<AnswerKind, (name: string, worth: number) => string>> = {
  races: (n, w) => `${n} will race the train: Thrill ${more(w)}`,
  roars: (n, w) => `${n} will roar: Thrill ${more(w)}`,
  charges: (n, w) => `${n} will charge alongside: Thrill ${more(w)}`,
  swings: (n, w) => `${n} will swing its tail: Thrill ${more(w)}`,
  peers: (n, w) => `${n} will look at the riders: Thrill ${more(w)}`,
  runs: (n, w) => `${n} will run alongside: Thrill ${more(w)}`,
  flies: (n, w) => `${n} will fly alongside: Thrill ${more(w)}`,
  looks: (n, w) => `${n} will look up: Thrill ${more(w)}`,
  ...GLASS_WILL,
}
/** One that is close by and will do nothing, and what would change that. */
export const WILL_NOT: Readonly<Record<Silent, (name: string) => string>> = {
  hungry: (n) => `${n} is too hungry to react`,
  broken: (n) => `${of(n)} pen is broken`,
  far: (n) => `Too far for ${n} to react. Go closer for more Thrill.`,
  high: (n) => `Too high for ${n} to react. Go lower for more Thrill.`,
  low: (n) => `Too low for ${n} to react. Go higher for more Thrill.`,
  ...GLASS_NOT,
}
/** The same once it is there, for the marks and the sentence. */
export const DOES_SAY: Readonly<Record<AnswerKind, (name: string, squares: number) => string>> = {
  races: (n, s) => (s >= 2 ? `${n} racing the train for ${Math.round(s)} squares` : `${n} racing the train`),
  roars: (n) => `${n} roaring at the train`,
  charges: (n) => `${n} charging alongside`,
  swings: (n) => `${n} swinging its tail`,
  peers: (n) => `${n} looking at the riders`,
  runs: (n) => `${n} running alongside`,
  flies: (n) => `${n} flying alongside`,
  looks: (n) => `${n} looking up`,
  ...GLASS_DOES,
}

export const COASTER_REFUSED: Readonly<Partial<Record<Refusal['code'], string>>> = {
  'off-site': 'Off our land.',
  'parcel-closed': 'Not your land yet.',
  ground: 'A station needs flat, dry ground.',
  occupied: 'Something stands here.',
  tall: 'No track goes over that. Go round it.',
  'door-blocked': 'No room for the stairs.',
  'no-path': 'No path can reach this station.',
  low: 'A gondola hangs too low here.',
  steep: 'Too steep for a train.',
  post: `No room for a support: one needed every ${COASTER.post} squares.`,
  'half-track': 'Cannot finish the track from here. Right click: undo.',
  'under-track': 'Another coaster is too low here.',
  glass: 'No glass goes through there.',
}

/** Before why a whole track cannot be built: which of its pieces it is, that is marked on the map too. */
export const COASTER_PIECE = (n: number): string => `Its ${nth(n)} piece from the station, marked red. `
/** On the card of a whole track that is only drawn, when something has come to stand in its way since. */
export const COASTER_STUCK = (what: string | null, why: string): string => (what ? `${what} is in the way. Build around it.` : why)

/** The test ride's one sentence. */
export const COASTER_SAYS = {
  best: (what: string): string => `Best: ${what}.`,
  worst: (what: string): string => `Worst: ${what}.`,
  clean: 'Nothing spoils it.',
  nothing: 'No thrills yet: add drops or pass close to animals.',
  fall: (m: number, over: string): string => (over ? `the ${m} m drop over ${over}` : `the ${m} m drop`),
  speed: (kmh: number): string => `top speed ${kmh} km/h`,
  lift: 'riders lifted off their seats',
  press: 'a fast curve',
  rough: (after: string): string => `a tight curve${after}, taken too fast`,
  works: (what: string): string => `${what} in view`,
  long: (n: number): string => `${n} squares without a thrill`,
  after: (what: string): string => ` after ${what}`,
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
  goes: (kmh: number): string => `${kmh} km/h too fast: braked`,
} as const
/** The height of the piece that is picked: two arrows beside it. */
export const COASTER_HEIGHT = {
  up: '▲', down: '▼',
  get higher() { return `Higher (${KEY.trackUp})` }, get lower() { return `Lower (${KEY.trackDown})` },
} as const

export const COASTER_CARD = {
  /** One sent along from the zoo, before it is paid for: which part of it costs (day-4, D139: "stands again for nothing", and then $17.9M). */
  came: (n: number, glass: number, m: number): string => `What came along costs nothing. New: ${n === 1 ? 'one piece' : `${n} pieces`}${glass === 0 ? '' : glass === n ? ' with glass' : `, ${glass} with glass`}, ${sum(m)}.`,
  trains: 'Trains',
  look: 'Material',
  timber: 'Timber',
  steel: 'Steel',
  partTrain: 'Train',
  partRails: 'Rails',
  partPosts: 'Supports',
  head: 'Dinosaur head',
  nobody: 'None',
  hint: 'Click the track to change it.',
  take: 'Remove',
  lower: 'Lower',
  higher: 'Higher',
  dressing: 'Colors',
  draw: 'Save blueprint',
  drawn: 'Saved',
  families: 'Too tame for thrill-seekers.',
  bold: 'Too wild for families.',
  between: `Families like Thrill under ${COASTER_CROWDS.families}, thrill-seekers over ${COASTER_CROWDS.bold}.`,
  few: 'Too wild for most guests.',
  best: (v: number): string => `Best Thrill it ever had: ${v.toFixed(1)}`,
  stirred: (names: string): string => `${names} may escape sooner: too close to this ride.`,
  camera: 'Photo here',
  here: 'Take it here',
  /** Under the riders' photograph. */
  photo: (name: string, animal: string): string => (animal ? `${name}, with ${animal}` : name),
  only: 'Only drawn yet',
  open: 'Open',
  notOpen: 'Not open yet',
} as const

/** What guests say of it. */
export const COASTER_RIDER = {
  waits: (name: string): string => `Hands up the whole way, promise! ${name}.`,
  up: ['AAAAAH!', 'I can see our house!', 'I want to get off!'] as readonly string[],
  by: [(n) => `${n} is RIGHT THERE!`, (n) => `Faster! Faster! ${n} is catching up!`, (n) => `${n}! LOOK! ${n}!`] as readonly ((name: string) => string)[],
  rode: {
    races: (n) => `${n} raced us! ${n} RACED us!`, roars: (n) => `${n} roared at us!`, charges: (n) => `${n} nearly got us!`, swings: (n) => `${of(n)} tail nearly hit us!`,
    peers: (n) => `${n} looked me right in the eye.`, runs: (n) => `${n} ran along with us!`, flies: (n) => `${n} flew right beside us!`, looks: (n) => `${n} looked up at us!`, ...GLASS_RODE,
  } as Readonly<Record<AnswerKind, (name: string) => string>>,
  plain: ['My legs are still shaking.', 'Again! Again!', 'I kept my eyes shut.'] as readonly string[],
} as const
