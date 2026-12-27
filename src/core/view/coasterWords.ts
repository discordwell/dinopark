/**
 * The coaster's words (11 section 2b, R324): few, and each naming the animal and the place. What the hand says before a click,
 * the test ride's one sentence, what a mark on its strip is, and what its riders say.
 */
import { KEY } from './keyNames.ts'
import { COASTER, COASTER_CROWDS, type AnswerKind } from '../data/coaster.ts'
import type { Refusal } from '../frontback/actions.ts'
import type { Silent } from '../frontback/answers.ts'
import { guestsADay, nth, of } from './lineWords.ts'
import { GLASS_DOES, GLASS_NOT, GLASS_RODE, GLASS_WILL } from './tunnelWords.ts'

const sum = (m: number): string => `$${m.toFixed(1)}M`
const more = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n).toFixed(1)}`

/** The assistant, once: on the first morning nobody asks for anything, or once the money lies about; and to whoever comes to such a zoo later. */
export const COASTER_COMES = 'There is room for something loud. A coaster, say. It is under Rides, and you lay it piece by piece.'
/** Once more, to somebody who has laid none and has the money for one lying about. */
export const COASTER_AGAIN = (m: number, closing: boolean): string => `We have $${Math.floor(m)}M lying about. A coaster is about $40M${closing ? ', and its drawing comes with us' : ''}. It is under Rides.`

export const COASTER_TILES = {
  start: 'Coaster',
  more: 'One more',
  go: 'Go on laying',
  home: 'Bring it home',
  join: 'Join it up',
  nextToo: 'Take out the next one too',
  build: 'Build it',
  set: 'Set it down',
  thrill: (n: number): string => `Thrill ${n.toFixed(1)}`,
  /** The wheel is the view's here as everywhere (day-7, D381: "The wheel over the map while a track is laid changes its height and not the view"). */
  get keys() { return `${KEY.trackUp} and ${KEY.trackDown}: higher and lower. So do the arrows at its end.` },
  back: 'Right click takes the last piece back.',
  turn: 'R sends the train the other way.',
  get turnPaper() { return `${KEY.turn} turns it. What does not fit is red: you lay that yourself.` },
  paper: 'On paper',
  /** Over one that was taken apart in the zoo and sent. */
  pieces: 'In pieces',
  half: 'half its price', came: 'came along',
} as const

export const COASTER_HAND = {
  first: 'Its station: beside a path. R sends the train the other way.',
  /** Over land without a ring. */
  notOurs: { sale: 'This land is not ours. It is for sale: click its sign.', later: 'This land is not ours.' },
  shutIn: 'No train could come home here. It wants more room.',
  get next() { return `Point where the next piece should end. ${KEY.trackUp} lifts it, ${KEY.trackDown} lets it down.` },
  high: (m: number, kmh: number): string => `${m} m up, ${kmh} km/h`,
  chain: (m: number): string => `A chain pulls it up: ${sum(m)}`,
  lifted: (over: string): string => `As low as it goes over ${over}`,
  soFar: (m: number): string => `${sum(m)} so far`,
  inAll: (m: number, guests: number): string => `${sum(m)} in all, ${guestsADay(guests)}`,
  short: (m: number, have: number): string => `${sum(m)} in all. We have ${sum(have)}: it stays drawn till then.`,
  far: (n: number): string => `${n} pieces to there`,
  home: 'Home again.',
  joins: 'Back on the track.',
  /** Where the click that closes it lies under the pointer; asked for by *Bring it home* a button says it. */
  click: 'Click, and it is whole, still only drawn. You build it on its card.',
  /** The buttons under *Bring it home*: yes with its price, or drawn until there is enough; and no. */
  build: (m: number): string => `Build it, ${sum(m)}`,
  mend: (m: number): string => (m > 0.005 ? `Do it, ${sum(m)}` : 'Do it'),
  leave: 'Leave it drawn',
  /** `glass`: a tunnel of his goes with them (day-4, D124: "I thought it was thrown away"). */
  goes: (n: number, glass: boolean): string => (glass ? `${n} pieces have to go for it, the glass with them. “${COASTER_TILES.go}” has them back.` : n === 1 ? 'One piece has to go for it.' : `${n} pieces have to go for it.`),
  rough: (worth: number, over: number): string => `Too fast for so tight a curve, by ${over} km/h: Thrill ${more(worth)}. Take it wider or higher up, or press ${KEY.brake} for a brake there.`,
  stirs: (name: string): string => `${name} will try the fence sooner for it`,
  tooDear: (m: number, have: number): string => `${sum(m)} for this change. We have ${sum(have)}.`,
  change: (m: number): string => (m > 0 ? `${sum(m)} for this change` : m < 0 ? `${sum(-m)} back` : 'It costs nothing'),
  /** The piece pointed at would be the last that can be laid: why, and what would do. */
  dead: (why: string): string => `Nothing could follow this one: ${why}.`,
  deadBut: { get higher() { return `Higher, it could go on. Press ${KEY.trackUp}.` }, get lower() { return `Lower, it could go on. Press ${KEY.trackDown}.` }, ends: 'The rings are where it can go on.' },
  stuck: (why: string): string => `Nothing can follow the last piece: ${why}.`,
  wayBack: (n: number): string => (n === 0 ? 'Right click takes a piece back.' : n === 1 ? 'Click a ring: the last piece goes, and one that goes on comes instead.' : `Click a ring: the last ${n} pieces go, and one that goes on comes instead.`),
  instead: (n: number): string => (n === 1 ? 'In place of the last piece.' : `In place of the last ${n} pieces.`),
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
  'off-site': { what: 'the edge of our land', says: 'Our land ends here' },
  'parcel-closed': { what: 'land that is not ours yet', says: 'This land is not ours yet' },
  tall: { what: 'something too high to go over', says: 'This is too high to go over' },
  post: { what: 'ground that takes no post', says: `No ground for a post within ${COASTER.post} squares` },
  station: { what: 'its own station', says: 'Its own station is in the way' },
  own: { what: 'its own track', says: 'Its own track is in the way' },
  steep: { what: 'a piece too steep to lay', says: 'Too steep' },
  other: { what: 'something that stands there', says: 'Something is in the way' },
} as const

/** What is in the way of every piece that could come next. */
export const COASTER_BLOCKED = {
  'off-site': 'our land ends there',
  'parcel-closed': 'the land beyond is not ours yet',
  post: `it finds no ground for a post within ${COASTER.post} squares`,
  low: (what: string): string => `it is too low there to go over ${what}`,
  tall: 'nothing goes over what stands there',
  station: 'its own station stands there',
  own: 'its own track is there',
  track: (name: string): string => `the track of ${name} is there`,
  other: 'there is no room for it',
} as const

/** Before the click: what an animal will do, and what that adds. */
export const WILL_SAY: Readonly<Record<AnswerKind, (name: string, worth: number) => string>> = {
  races: (n, w) => `${n} will run beside this: Thrill ${more(w)}`,
  roars: (n, w) => `${n} will come and roar at this: Thrill ${more(w)}`,
  charges: (n, w) => `${n} will charge along with this: Thrill ${more(w)}`,
  swings: (n, w) => `${n} will swing its tail at this: Thrill ${more(w)}`,
  peers: (n, w) => `${n} will look in at the riders: Thrill ${more(w)}`,
  runs: (n, w) => `${n} will run along with this: Thrill ${more(w)}`,
  flies: (n, w) => `${n} will fly beside this: Thrill ${more(w)}`,
  looks: (n, w) => `${n} will look up: Thrill ${more(w)}`,
  ...GLASS_WILL,
}
/** One that is close by and will do nothing, and what would change that. */
export const WILL_NOT: Readonly<Record<Silent, (name: string) => string>> = {
  hungry: (n) => `${n} is hungry and will not come`,
  broken: (n) => `${of(n)} pen is broken`,
  far: (n) => `${n} stands too far in. A rack or a pool by this fence would bring it.`,
  high: (n) => `Too high for ${n}. Lower, it would come.`,
  low: (n) => `Too low for ${n}. Higher, it would look in.`,
  ...GLASS_NOT,
}
/** The same once it is there, for the marks and the sentence. */
export const DOES_SAY: Readonly<Record<AnswerKind, (name: string, squares: number) => string>> = {
  races: (n, s) => (s >= 2 ? `${n} racing the train for ${Math.round(s)} squares` : `${n} racing the train`),
  roars: (n) => `${n} roaring at the train`,
  charges: (n) => `${n} charging along with it`,
  swings: (n) => `${n} swinging its tail at it`,
  peers: (n) => `${n} looking in at the riders`,
  runs: (n) => `${n} running along with it`,
  flies: (n) => `${n} flying beside it`,
  looks: (n) => `${n} looking up`,
  ...GLASS_DOES,
}

export const COASTER_REFUSED: Readonly<Partial<Record<Refusal['code'], string>>> = {
  'off-site': 'Off our land.',
  'parcel-closed': 'This land is not ours yet.',
  ground: 'A station wants flat, dry ground.',
  occupied: 'Something stands here.',
  tall: 'No track goes over that. Go round it.',
  'door-blocked': 'No room before its stairs.',
  'no-path': 'No way for a path to its stairs.',
  low: 'Too low over what stands there.',
  steep: 'Too steep for a train.',
  post: `No ground for a post: it wants one every ${COASTER.post} squares.`,
  'half-track': 'No way home from here. Right click takes a piece back.',
  'under-track': 'A train would hit that.',
  glass: 'No glass goes through there.',
}

/** Before why a whole track cannot be built: which of its pieces it is, that is marked on the map too. */
export const COASTER_PIECE = (n: number): string => `Its ${nth(n)} piece from the station, marked red. `
/** On the card of a whole track that is only drawn, when something has come to stand in its way since. */
export const COASTER_STUCK = (what: string | null, why: string): string => (what ? `Its track is in the way of ${what} now. It has to go round.` : why)

/** The test ride's one sentence. */
export const COASTER_SAYS = {
  best: (what: string): string => `Best: ${what}.`,
  worst: (what: string): string => `Worst: ${what}.`,
  clean: 'Nothing spoils it.',
  nothing: 'It goes round, and that is all it does yet.',
  fall: (m: number, over: string): string => (over ? `the ${m} m drop over ${over}` : `the ${m} m drop`),
  speed: (kmh: number): string => `${kmh} km/h at the bottom`,
  lift: 'the hill that lifts them out of their seats',
  press: 'the curve that presses them down',
  rough: (after: string): string => `a tight curve${after}, taken too fast`,
  works: (what: string): string => `${what} in plain sight`,
  long: (n: number): string => `${n} squares with nothing to scream at`,
  after: (what: string): string => ` after ${what}`,
} as const

export const THRILL_SAYS = {
  fall: (m: number, w: number): string => `A drop of ${m} m: ${more(w)}`,
  speed: (kmh: number, w: number): string => `${kmh} km/h: ${more(w)}`,
  lift: (w: number): string => `Out of their seats: ${more(w)}`,
  press: (w: number): string => `A curve that presses: ${more(w)}`,
  rough: (w: number, over: number): string => `Too fast for this curve by ${over} km/h: ${more(w)}. A brake there, or wider, or higher.`,
} as const
/** What holds a train that is too fast (day-7, D380: a ride set up anew "wrote 'Too fast' all over"): on the curve itself, on its card for all of them at once, and of one that is there. */
export const COASTER_BRAKE = {
  over: (kmh: number): string => `${kmh} km/h too fast`,
  set: 'Brake',
  does: 'A brake there: no faster than the curve bears. It costs nothing.',
  all: (n: number): string => (n === 1 ? 'A brake where it is too fast' : `Brakes on ${n === 2 ? 'both' : `all ${n}`} curves that are too fast`),
  here: 'A brake here',
  off: 'Take the brake off',
  goes: 'It gets a brake.',
} as const
/** The height of the next piece, or of the one that is picked, at the track's end: two arrows beside it. */
export const COASTER_HEIGHT = {
  next: (m: number): string => `Next: ${m} m`, up: '▲', down: '▼',
  get higher() { return `Higher (${KEY.trackUp})` }, get lower() { return `Lower (${KEY.trackDown})` },
} as const

export const COASTER_CARD = {
  /** One sent along from the zoo, before it is paid for: which part of it costs (day-4, D139: "stands again for nothing", and then $17.9M). */
  came: (n: number, glass: number, m: number): string => `What came along costs nothing. New: ${n === 1 ? 'one piece' : `${n} pieces`}${glass === 0 ? '' : glass === n ? ' with glass' : `, ${glass} with glass`}, ${sum(m)}.`,
  trains: 'Trains',
  look: 'Built of',
  timber: 'Timber',
  steel: 'Steel',
  partTrain: 'Train',
  partRails: 'Rails',
  partPosts: 'Posts',
  head: 'In front',
  nobody: 'Nobody',
  hint: 'Click a piece to change it.',
  take: 'Take it out',
  lower: 'Lower',
  higher: 'Higher',
  dressing: 'Its colours',
  draw: 'Keep a drawing',
  drawn: 'Drawn',
  families: 'Families love it. Too tame for the bold.',
  bold: 'The bold love it. Too much for families.',
  between: `A little wild for families, a little tame for the bold. Families like it under ${COASTER_CROWDS.families}, the bold over ${COASTER_CROWDS.bold}.`,
  few: 'Only the very brave get on.',
  best: (v: number): string => `Best Thrill it ever had: ${v.toFixed(1)}`,
  stirred: (names: string): string => `Stirred up by it: ${names}`,
  camera: 'The camera',
  here: 'Take it here',
  /** Under the riders' photograph. */
  photo: (name: string, animal: string): string => (animal ? `${name}, with ${animal}` : name),
  only: 'Only drawn yet',
  open: 'Open it',
  notOpen: 'Not open yet',
} as const

/** What guests say of it. */
export const COASTER_RIDER = {
  waits: (name: string): string => `Hands up the whole way, promise! ${name}.`,
  up: ['AAAAAH!', 'I can see our house!', 'I want to get off. No I don’t!'] as readonly string[],
  by: [(n) => `${n} is RIGHT THERE!`, (n) => `Faster! Faster! ${n} is catching up!`, (n) => `${n}! LOOK! ${n}!`] as readonly ((name: string) => string)[],
  rode: {
    races: (n) => `${n} raced us! ${n} RACED us!`, roars: (n) => `I screamed, and ${n} screamed back.`, charges: (n) => `${n} nearly had us!`, swings: (n) => `Did you duck? I ducked. ${of(n)} tail!`,
    peers: (n) => `${n} looked me right in the eye.`, runs: (n) => `${n} came the whole way with us!`, flies: (n) => `${n} flew right beside us!`, looks: (n) => `Again! I want ${n} on my side.`, ...GLASS_RODE,
  } as Readonly<Record<AnswerKind, (name: string) => string>>,
  plain: ['My legs are still shaking.', 'Again! Again!', 'I kept my eyes shut.'] as readonly string[],
} as const
