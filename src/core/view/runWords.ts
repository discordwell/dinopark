/**
 * The running zoo's words (R245 to R247), each a table of the values the core names. Few, and plain: what a guest
 * thinks is what a guest would say; what a pen or a path lacks names the thing and nothing else.
 */
import { KEY } from './keyNames.ts'
import { BRIDGE, FB_FENCE, NEAR_MISS, SCENE_BONUS, type Tag } from '../data/frontBack.ts'
import { RUN_KEEPERS } from '../data/running.ts'
import type { GoneTo } from '../frontback/left.ts'
import type { Need } from '../frontback/players.ts'
import { livesNow } from './givenWords.ts'
import type { Brought } from '../areas/hunt.ts'
import { broughtHome } from './crewWords.ts'
import type { Evacuated } from '../control/evacuated.ts'
import type { EscapeResult } from '../control/result.ts'
import type { Fate } from '../control/state.ts'
import type { Restless } from '../running/escapes.ts'
import type { GaveUp, Offer, Thought } from '../running/state.ts'
import type { SceneryKind } from '../data/scenery.ts'
import { SCENE_NAME, TOWER_KIND } from './fbWords.ts'
import { PIECE_NAME, SCREENS } from './gardenWords.ts'
import type { Screen } from '../frontback/screen.ts'
import type { Doing, WhyKind } from './runView.ts'

const count = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`
/** $M in the words of the advisor and the letters: "$26M", "$7.8M", and under one "$150K", as the control screen counts it. */
const sum = (m: number): string => (m < 0.995 ? `$${Math.round(m * 100) * 10}K` : `$${Number.isInteger(Math.round(m * 10) / 10) ? m.toFixed(0) : m.toFixed(1)}M`)

/** A name as typed, written as names are: the signs print capitals, and "daisybel is home" read as a slip (hand play, 2026-12-22). */
export const asName = (typed: string): string => { const s = typed.trim(); return s === s.toLowerCase() || s === s.toUpperCase() ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s }

/** "Rook", "Rook and Tansy", "Rook, Tansy and 3 more". */
export const namesOf = (names: readonly string[]): string =>
  names.length <= 1 ? (names[0] ?? '') : names.length === 2 ? `${names[0]} and ${names[1]}` : `${names[0]}, ${names[1]} and ${names.length - 2} more`

/** The one thing that made today what it is, beside the sign of better or worse. */
/** What they talk about when fewer come: with how many were hurt, or that it was the big night (far-8, D273: "nobody ever tells me what Sorrel did or who was hurt"). */
export const TALK_OF = (t: { readonly name: string; readonly hurt?: number; readonly night?: true }): string =>
  t.night ? `They talk about the night ${t.name} got out` : t.hurt ? `They talk about ${t.name}, who got out: ${t.hurt === 1 ? 'one guest was' : `${t.hurt} guests were`} hurt` : WHY_LINE.hurt(t.name)
export const WHY_LINE: Readonly<Record<WhyKind, (pen: string, squares?: number) => string>> = {
  new: (p) => `${p} is new`,
  fed: (p) => `${p} is fed`,
  clear: (p) => `${p}’s view is clear`,
  tower: (p) => `${p}’s new tower`,
  hungry: (p) => `${p} is hungry`,
  works: (p) => `Lanes in ${p}’s view`,
  gone: (p) => `${p} is gone`,
  again: (p) => `${p} can be seen again`,
  /** The way, not the pen: she may stand beside the gate with the walk going round (co-new-2). */
  far: (p, squares) => `The way round to ${p} is ${squares ? `${squares} squares` : 'long'}: some turn back`,
  full: (p) => `No room to see ${p}`,
  cabins: (p) => `${p} is full: it wants more cabins`,
  trains: (p) => `${p} is full: it wants one more train`,
  shut: (p) => `${p}’s pen was shut`,
  hurt: (p) => `They talk about ${p} and the hurt`,
  /** "Bramble is in the papers" told nobody that it is why more come (day-3). */
  calm: (p) => `They read about ${p} in the papers`,
  star: (p) => `They come for ${p}, from the films`,
  goodbye: () => 'They come to say goodbye',
  lamps: (p) => `They come for ${p}’s night`,
}

/** Why fewer come each month, once the island is named and the zoo stays on. */
export const LEAVING = 'They hear we are leaving'
/** "a", "a and b", "a, b and c". */
const listed = (all: readonly string[]): string => all.join(', ').replace(/, ([^,]*)$/, ' and $1')
/** What comes along beside the animals, by the packing list (R329): the cabins of a gondola, coasters on paper (R325), and those that were taken apart for it. */
const besides = (gondola: string | null, drawings: readonly string[], shipped: readonly string[] = []): string[] => [...(gondola ? [`the cabins of ${gondola}`] : []), ...(shipped.length ? [`all of ${listed(shipped)}`] : []), ...(drawings.length ? [`the drawing of ${listed(drawings)}`] : [])]
/** Why the closing year is worth playing: on its notice, and the advisor's line through its first month. */
export const CLOSING_LINE = (gondola: string | null, drawings: readonly string[], shipped: readonly string[] = []): string =>
  `The animals and the money go with us, and all you made: the look of their pens, their statues, the garden.${besides(gondola, drawings, shipped).length ? ` ${listed(besides(gondola, drawings, shipped)).replace(/^[a-z]/, (c) => c.toUpperCase())} too.` : ''} Only the houses and the walks stay, and the town keeps them.`
/** The closing year after that, when nothing presses: something that can still be made for the crossing, and then that all is ready. */
export const PACK_SAYS = {
  plain: (name: string): string => `${name}’s pen is as it came. What you choose for it now goes up again on the island, and costs nothing.`,
  statue: (name: string): string => `${name} has no statue. One would come along in its crate.`,
  ready: 'Everybody has something of their own to take. We can go whenever you say.',
} as const
/** The packing list, opened from the strip. */
export const PACK_WORDS = {
  open: 'List',
  title: 'What goes with us',
  plain: 'a pen as it came',
  noStatue: 'no statue',
  /** The small crate at the end of a row: a click paints it the next colour. */
  paint: 'Paint its crate',
  /** One bought straight into a crate. */
  ahead: 'in its crate already',
  sale: (animal: string): string => `DinoTopia’s ${animal}, half price`,
  saleDoes: 'Straight into a crate. It needs no pen here.',
  take: (m: string): string => `Take it ${m}`,
  /** A coaster: what of it goes along by itself, and what the money does. */
  shipDoes: 'Its drawing comes with us anyway. Taken apart, all of it comes, and stands again for nothing.',
  ship: (m: string): string => `All of it ${m}`,
  shipped: 'all of it comes',
  rest: (gondola: string | null, garden: boolean): string => `${gondola ? `The cabins of ${gondola} come too. ` : ''}A pen looks as it does here, with what stands in it, as soon as its animal has its first pen on the island. From then on its statue waits in the Garden there${garden ? ', and all of your garden with it' : ''}.`,
  /** One with his own words on it. */
  crated: 'in a crate',
} as const

/** Asked once before he goes (day-3, D80): what stays behind, and that nothing is done by the first of two clicks. */
export const LEAVE = {
  stays: 'This would stay behind',
  nothing: 'The animals come with you, and how their pens look',
  comes: 'All of it comes, and stands again for nothing.',
  hangs: (gondola: string): string => `It stays where it hangs. The cabins of ${gondola} come.`,
  /** `early`: what stays of the ground is said with the gate's own words; `also`: something else that stays stands over it. (day-5, D211: "What you made comes with you" and right under it "the garden stays too".) */
  rest: ({ statues, garden, early, also }: { readonly statues: boolean; readonly garden: boolean; readonly early: boolean; readonly also: boolean }): string => [...(statues || garden ? [`Your ${[...(statues ? ['statues'] : []), ...(garden ? ['garden'] : [])].join(' and your ')} ${statues ? 'come' : 'comes'} along.`] : []), ...(early ? [] : [`The houses and the walks stay here${also ? ' too' : ''}.`])].join(' '),
  stay: 'Not yet',
} as const

/** Those who have an animal's rail for a month (offers.ts), heard at it: the crew, and the band; the class, and the old couple. */
export const AT_THE_RAIL: Readonly<Record<'film' | 'class', readonly (readonly ((name: string) => string)[])[]>> = {
  film: [[(n) => `Quiet, please! ${n} is working.`, (n) => `That was lovely, ${n}. Once more, with teeth.`], [(n) => `Nobody move. ${n} is looking at the singer.`, () => 'One more for the cover!']],
  class: [[(n) => `Miss! ${n} looked at my drawing!`, () => 'I need more green.'], [(n) => `Good morning, ${n}. It is only us.`, () => 'We came every day, you know.']],
}

/** What a guest thinks. */
export const GUEST_SAYS = {
  came: (pen: string): string => `We came to see ${pen}.`,
  next: (pen: string): string => `${pen} next!`,
  lovely: (pen: string): string => `Look at ${pen}!`,
  hungry: (pen: string): string => `${pen} won’t come out. Hungry, I think.`,
  works: 'All I can see is the works.',
  same: (kind: string): string => `Another ${kind}?`,
  waiting: (pen: string): string => `Is there room to see ${pen} yet?`,
  far: (pen: string): string => `${pen} is too far. My feet hurt.`,
  full: (pen: string): string => `We never got near ${pen}.`,
  shut: (pen: string): string => (pen ? `${pen}’s pen is shut.` : 'The pen we came for is gone.'),
  scared: 'It’s out! Run!',
  home: (seen: number): string => (seen === 0 ? 'Home, then.' : seen === 1 ? 'Home now. Worth it.' : `Home now. We saw ${seen}!`),
} as const

/** What takes more people, after "no room": said only where it can be had. */
export const ROOM_HELPS = {
  tower: 'A viewing tower there holds more: the button is on its card.',
  towerLater: 'Only a viewing tower holds more, where people see three of a kind at once.',
  cabins: 'More cabins would carry them.',
  trains: 'One more train would carry them.',
} as const
/** What sent guests away, with how many. */
export const HELD_BY: Readonly<Record<GaveUp, (n: number) => string>> = {
  far: (n) => `${count(n, 'guest')} turned back today: too far to walk.`,
  full: (n) => `${count(n, 'guest')} gave up today: no room on the platform.`,
  shut: (n) => `${count(n, 'guest')} found it shut today.`,
}

/** What a pen's card says of its day. */
export const PEN_SAYS = {
  /** While the gate is open, whoever is still on the way to it counts too: at one o'clock a far pen has seen hardly anybody (day-1: "19 came to look today, 447 yesterday", with 988 in). */
  looked: (today: number, coming: number | null, yesterday: number | null): string =>
    coming === null ? `${today} came to look today${yesterday === null ? '' : `, ${yesterday} yesterday`}.` : `${coming > 0 ? `${coming} on their way. ` : ''}${today} so far today${yesterday === null ? '' : `, ${yesterday} in all yesterday`}.`,
  shut: 'Shut while its keepers settle it.',
  filmed: 'The film crew has its platform this month.',
  path: 'No path to its front.',
  bowl: `Hungry: no keeper reaches its back gate. The vet costs $${RUN_KEEPERS.vetM.toFixed(1)}M a day.`,
  down: 'Its fence is down since it got out. The keepers will mend it.',
  downHungry: 'Its fence is down, and no keeper reaches it to mend it.',
  downUnseen: 'Its fence is down, and no guest gets to its front.',
  eye: 'Guests can see lanes or yards from its front.',
  rising: (now: number, promise: number): string => `Word is getting round: ${now} a day now, ${promise} to come.`,
  same: (kind: string, share: number): string => `We have another ${kind}, so it draws ${Math.round(share * 100)}%.`,
  // "Nothing holds it back" under a raptor read as: no fence holds her (zoo-1, step 651).
  nothing: 'It draws all the guests it can.',
  /** Fewer than three stars, and no more to be had yet. */
  nothingYet: 'As good as it can be for now. The second star is for one that keepers feed. They come with a later letter.',
  /** With keepers, and no letter yet that asks for clear views: what the third star is for, and whether this rail will have it, for he can see to it before (day-3: "a lid I could do nothing about"). */
  clearYet: 'As good as it can be for now. The third star is for a clear view, once a letter asks for one, and this rail has it.',
  worksYet: 'The third star is for a clear view, once a letter asks for one. From this rail they will see our lanes or yards.',
} as const

/** What an animal is about, on its card and in the window onto it (R270). */
export const DOING_SAYS: Readonly<Record<Doing, string>> = {
  grazes: 'Grazing',
  prowls: 'Sniffing about',
  drinks: 'Having a drink',
  eats: 'Eating',
  rests: 'Resting in the shade',
  scratches: 'Having a good scratch',
  shows: 'Looking at the people',
  paces: 'Pacing the back fence, hungry',
  tramps: 'Up and down its fence, head low',
  gazes: 'Looking out over its fence',
  // R389, 332: at him, since the night. It is not said.
  knows: 'Standing by its fence',
  hails: 'Calling to another of its kind',
  sleeps: 'Asleep',
  hides: 'Keeping away from everybody',
  beside: 'Off after the train!',
  tries: 'Going for the fence!',
  stung: 'Keeping off the wire',
}

/** The same while it is still on its way there. */
export const GOING_SAYS: Readonly<Partial<Record<Doing, string>>> = {
  drinks: 'Off for a drink',
  eats: 'Coming for its food',
  rests: 'Off to the shade',
  scratches: 'Off for a scratch',
  shows: 'Coming over to look',
  gazes: 'Off to its fence',
  knows: 'Off to its fence',
  sleeps: 'Off to bed',
}

/** What one of those at its rail says, by what the animal is about. They take turns. */
export const RAIL_SAYS: Readonly<Record<Doing, readonly ((pen: string) => string)[]>> = {
  grazes: [(p) => `Look at ${p}!`, () => 'It eats all day.', (p) => `${p}, over here!`],
  prowls: [() => 'Is that fence high enough?', (p) => `${p} is looking for something.`, () => 'Don’t lean over.'],
  drinks: [() => 'It’s drinking! Quick, a picture.', (p) => `Thirsty, ${p}?`],
  eats: [() => 'So that is what they feed it.', () => 'Look at it go!'],
  rests: [() => 'Is it asleep?', () => 'It does nothing. I love it.'],
  scratches: [() => 'Oh, that’s the spot.', (p) => `${p} has an itch!`],
  shows: [() => 'It looked right at me!', (p) => `Hello, ${p}!`, () => 'It waved! With its tail.'],
  paces: [() => 'Up and down, up and down.', (p) => `Poor ${p}. When did it eat?`],
  tramps: [() => 'I would not go in there.', (p) => `${p} doesn’t like us.`],
  hails: [() => 'Listen! There is an answer.', (p) => `Who is ${p} talking to?`, () => 'They know each other.'],
  gazes: [() => 'What is it looking at?', (p) => `${p}! We are over here!`, () => 'There is nothing over there.'],
  knows: [(p) => `Look at ${p}!`, (p) => `${p}, over here!`],
  sleeps: [() => 'Shh.', () => 'It snores!'],
  hides: [(p) => `Where is ${p}?`, () => 'It doesn’t want to come out.'],
  tries: [() => 'Is it meant to do that?', (p) => `${p}, no!`],
  stung: [(p) => `Did you hear ${p}?`, () => 'So that is what the sign is for.'],
  beside: [(p) => `Go on, ${p}! Get them!`, () => 'It wants to win.', () => 'Did you see that?'],
}

/** Two of a kind, a pen each, in sight of one another (R387; day-5 had bought a second for company: "small disappointment: they live alone, each of them"). */
export const KIN = {
  /** In the hand, where one that stands would see it, and where none would. */
  near: (names: string): string => `${names} would see it from here, and they would call to each other.`,
  far: (name: string): string => `${name} would not see it from here.`,
  /** On its card: what it is about, and that they do. */
  calls: (name: string): string => `Calling to ${name}`,
  goes: (name: string): string => `Off to its fence, for ${name}`,
  sees: (names: string): string => `It sees ${names} from here, and they call to each other.`,
  /** Aloud, once, as the first two do it where he can see them. */
  first: (a: string, b: string): string => `${a} has seen ${b}. Now they call to each other over the rail.`,
} as const

/** The first star of the first animal, once: what it is for, and that there are two more (three players did not know what a letter was). */
export const FIRST_STAR_IS = (pen: string): string => `Guests can see ${pen}: ★. Fed, and with a clear view, it will have three.`

/** The animal's card: its window, the people now at its rail, and the fence that can be bought for it. */
export const CARD_WORDS = {
  closer: 'Closer',
  unpaint: 'Its own colours again',
  /** The card's two leaves: this and PEN_WORDS.open. */
  itself: 'The animal',
  rail: (now: number, looked: string): string => (now > 0 ? `${count(now, 'guest')} at the rail. ${looked}` : looked),
  fence: 'Electric fence',
  /** Said where it is bought, and true to the throw (core/running/escapes.ts): two strangers paid for it again and again, and saw the very animal get out. */
  fenceDoes: `${sum(FB_FENCE.electric.dayM)} a day. It stops the first try, and after that one in two. Wire stops none.`,
  /** Under THREAT's own words, where they say what it does already; where they do not, `fenceDoes` stands by the button that buys it (day-5, 2026-12-26: she read "one try in two" only once it had failed; D198). */
  fenceKeeps: `An electric fence costs ${sum(FB_FENCE.electric.dayM)} a day for as long as it stands.`,
  /** Once it has done so. */
  fenceHeld: (n: number): string => `${sum(FB_FENCE.electric.dayM)} a day. It stops one try in two. ${n === 1 ? 'Once' : n === 2 ? 'Twice' : `${n} times`} so far.`,
  /** Beside the guests a second tower brings: the pen whose tower it takes from. */
  towerShares: (pen: string): string => `It shares two animals with ${pen}’s tower, which loses a quarter.`,
  towerDoes: (guests: number): string => (guests > 0 ? `A storey higher, to see them all at once. ${guests} more guests a day.` : 'No more guests for it.'),
  crate: 'Crate it up',
  crateDoes: 'To stand in another area.',
  /** R425: one that runs on a range, off it and into the hand. */
  home: 'Fetch it home',
  homeDoes: 'Into a pen, or onto another range.',
  /** With an electric fence round it (breeds-2: $3M gone without a word). */
  crateFenced: 'To another area, its fence with it.',
  /** R376: shade, post, rack and pool set at once, once he has furnished two rails by hand. */
  furnish: 'Furnish its rail',
  furnishDoes: (what: string, guests: number): string => `${what.charAt(0).toUpperCase()}${what.slice(1)}, as you had them last.${guests > 0 ? ` ${guests} more guests a day.` : ''}`,
  furnished: 'By its rail. Each of them can be moved, or taken up again.',
  unfence: 'Take it down?',
  /** Under the price of an animal whose fence was paid for. */
  withFence: 'With its fence',
} as const

/**
 * Beside what is in hand, before the click (R259): what the click costs in all, what it brings a day, whether a keeper gets
 * there and what guests would see.
 */
export const HAND_SAYS = {
  costs: (m: number): string => `$${m.toFixed(1)}M in all`,
  // Under a million in thousands: "+$0.0M a day" on a rock or a fountain read as nothing (zoo-1, zoo-2). In words: of "$200K, +$90K a day" nobody could say whether it cost or brought (day-5, D179).
  brings: (m: number): string => (m < 0 ? `and we take ${sum(-m)} a day less` : `and it brings ${sum(m)} a day`),
  /** The same while the purse is short of it. */
  would: (m: number): string => (m < 0 ? `We would take ${sum(-m)} a day less with it here.` : `It would bring ${sum(m)} a day here.`),
  fed: 'Keepers can feed it here.',
  /** What is wrong and what mends it: the light ground is what the keepers reach. */
  hungry: 'Hungry here: no keeper gets to it. The light ground they reach.',
  /** D299: a yard is near enough, and `thing` lies between. */
  across: (thing: string): string => `Hungry here: ${thing} is in the lane’s way. The light ground they reach.`,
  tooFar: (steps: number, reach: number): string => `Hungry here: ${steps} squares from the keepers, who go ${reach}. The light ground they reach.`,
  /** The gold square, where it would be fed. */
  toGold: (m: number, clear: boolean): string => `Hungry here. On the gold square they feed it${clear ? ', with a clear view' : ''}: $${m.toFixed(1)}M in all.`,
  /** Where a yard would have to stand for it to be fed just here (yardSpot.ts, D314): marked in blue. */
  yardHere: (m: number): string => `Another keepers’ yard on the blue ground would feed it here: $${m.toFixed(1)}M.`,
  yardThere: (m: number): string => `And it would go hungry here, unless a keepers’ yard stood on the blue ground: $${m.toFixed(1)}M.`,
  clear: 'A clear view.',
  /** The red lines on the ground are named with it (stranger I lost about 15 minutes over them; N read them as lane crosses). */
  works: 'Guests would see the works, crossed out in red.',
  /** Where no turn helps: what does. */
  worksAll: 'Guests would see the works, crossed out in red. Three squares off they do not.',
  /** Turned by the player so, and another way would do. */
  get turnFed() { return `Hungry this way round. Turned another way it is fed (${KEY.turn}).` },
  get turnClear() { return `Guests would see the works. Turned another way they do not (${KEY.turn}).` },
  again: (animal: string, share: number): string => `We have a ${animal}: another draws ${Math.round(share * 100)}%.`,
  feeds: (names: string): string => `Feeds ${names}.`,
  /** A yard that feeds nobody it finds hungry: whom it is still too far from, or that nobody is; and what the gold ground round it is (yardReach.ts). */
  short: (name: string, steps: number, reach: number): string => `${name} is too far from here: ${steps} squares, and they walk ${reach}. On the gold ground they would feed one more.`,
  noLane: (name: string): string => `No lane gets from here to ${name}. On the gold ground they would feed one more.`,
  allFed: 'Everybody is fed already. On the gold ground they would feed one more.',
  spoils: (names: string): string => `Spoils the view of ${names}.`,
} as const

/** What a click takes up of his own planting, the kind there is most of first. */
const YOURS = (kinds: readonly SceneryKind[]): string => { const [a, b] = kinds.map((k) => `your ${PIECE_NAME[k].toLowerCase()}`); return b === undefined ? a! : kinds.length > 2 ? `${a}, ${b} and more` : `${a} and ${b}` }
/** One's own planting, by name. */
export const YOUR_PLANTS = YOURS
export const CUTS = {
  walk: (kinds: readonly SceneryKind[]): string => `The walk to it cuts ${YOURS(kinds)}.`,
  lane: (kinds: readonly SceneryKind[]): string => `The keepers’ lane cuts ${YOURS(kinds)}.`,
  self: (kinds: readonly SceneryKind[]): string => `It takes the ground of ${YOURS(kinds)}.`,
} as const

/** An animal in hand over the pen of one of its own kind (day-2 wanted a friend for Bramble, and was never told). */
export const ONE_A_PEN = (name: string): string => `${name} does not share: every animal has a pen of its own.`

/** Why a place is refused, and what would do (R259). The ticket on the ground has its three words (REFUSAL_TICKET). */
export const REFUSED_WHY: Readonly<Record<'off-site' | 'parcel-closed' | 'ground' | 'occupied' | 'touches-pen' | 'front-blocked' | 'back-blocked' | 'door-blocked' | 'no-path' | 'no-lane', string>> = {
  'off-site': 'Off our land.',
  'parcel-closed': 'This land is not ours yet.',
  ground: 'It wants flat, dry ground.',
  occupied: 'Something stands here.',
  'touches-pen': 'Leave a row of ground between two pens.',
  get 'front-blocked'() { return `No room for guests at its front. Turn it (${KEY.turn}).` },
  get 'back-blocked'() { return `No room for keepers at its back. Turn it (${KEY.turn}).` },
  get 'door-blocked'() { return `No room before its door. Turn it (${KEY.turn}).` },
  'no-path': 'No way for a path to its front.',
  'no-lane': 'No way for a keepers’ lane to its back.',
}
/** The same where no way round will do, and the hand has tried them all (R312). */
export const REFUSED_ALL: Readonly<Partial<Record<keyof typeof REFUSED_WHY, string>>> = {
  'front-blocked': 'It wants a free square before it for guests, and one behind for keepers.',
  'back-blocked': 'It wants a free square before it for guests, and one behind for keepers.',
  'door-blocked': 'It wants a free square before its door.',
}
/** The gold steps back (R407): the assistant, once, and what stands on his button from then on. */
export const OWN_WAY = {
  get says() { return `You do not need me for this. Call me (${KEY.ask}).` },
  where: 'Where would you put it?',
  which: 'Which would you buy?',
  /** Once he has been asked: from now on without being asked. */
  always: 'Show me every time',
} as const
/** What is in the way of what is in hand, by name, and the nearest ground that takes it (view/nearFit.ts). */
export const IN_THE_WAY = {
  stands: (thing: string): string => `${thing} is in the way.`,
  touches: (thing: string): string => `Leave a row of ground between it and ${thing}.`,
} as const
export const NEAR_FIT = {
  at: (off: number, ink: 'white' | 'gold'): string => `The nearest ground for it is ${ink}: ${count(off, 'square')} from here.`,
  none: 'No ground here takes it now.',
} as const
export const TOO_DEAR = (needM: number, haveM: number): string => {
  // "$11.5M with the way to it. We have $11.5M." (day-3)
  const few = needM.toFixed(1) === haveM.toFixed(1) ? 2 : 1
  return `$${needM.toFixed(few)}M with the way to it. We have $${haveM.toFixed(few)}M.`
}

/** The ground a tower's kind is lit in (fbLook.ts TOWER_MARK_COLOUR), by name. */
const TOWER_GROUND: Readonly<Record<Tag, string>> = { hunter: 'orange', grazer: 'green', large: 'blue', colossal: 'violet', jurassic: 'yellow', cretaceous: 'pink' }
/**
 * Everything the zoo says of a themed tower (view/towerSays.ts): never but where some lit ground makes it, and then whose
 * platform, what it sees and what is missing (R328). An empty name is what is in hand. It is called a viewing tower, as the owner
 * also does, and what people see from it is said: "themed tower" and "three of a kind can be a tower" were understood by nobody (day-2, 2026-12-24).
 */
export const TOWER_WORDS = {
  here: (platform: string | null, sees: readonly string[], tag: Tag, gain: number): string => `From ${platform === null ? 'here' : `${platform}’s rail`} people would see ${sees.map((n) => n || 'this one').join(', ').replace(/, ([^,]*)$/, ' and $1')} at once: three ${SCENE_NAME[tag]}. A viewing tower there: +${gain} guests a day.`,
  there: (platform: string | null, tag: Tag): string => `On the ${TOWER_GROUND[tag]} ground people ${platform === null ? 'here' : `at ${platform}’s rail`} would see three ${SCENE_NAME[tag]} at once: a viewing tower pays.`,
  next: (sees: readonly string[], animal: string, tag: Tag): string => `From here people see ${sees.join(' and ')}. With a ${animal} on the ${TOWER_GROUND[tag]} ground they would see three ${SCENE_NAME[tag]} at once, and a viewing tower can go up here.`,
  // Three lines on the sheet (FB_VIEW.tallNoteChars): a longer one ran under its button.
  note: (take: string, tag: Tag): string => `New: viewing towers, where people see three ${SCENE_NAME[tag]} at once. ${take.charAt(0).toUpperCase()}${take.slice(1)} on ground lit ${TOWER_GROUND[tag]} does it: +${Math.round(SCENE_BONUS * 100)}% guests.`,
  /** Only one he has named, painted or dressed could stand where it makes one: that is his to think of (day-4, D118). */
  noteBare: `New: viewing towers, where people see three of a kind at once: +${Math.round(SCENE_BONUS * 100)}% guests.`,
  /** Its round sign, pointed at (day-5, D183: a green leaf over Rook, "clicked three ways, nothing happens, not understood"). */
  sign: (pen: string, tag: Tag): string => `${pen}’s viewing tower: from up there people see three ${SCENE_NAME[tag]} at once.`,
  noteUp: (pen: string): string => `New: viewing towers, where people see three of a kind at once: +${Math.round(SCENE_BONUS * 100)}% guests. At ${pen}’s rail they do. Click it.`,
  need: (animal: string, platform: string | null, tag: Tag): string => `With a ${animal} on the ${TOWER_GROUND[tag]} ground people ${platform === null ? 'at its rail' : `at ${platform}’s rail`} would see three ${SCENE_NAME[tag]} at once: a viewing tower could go up there.`,
  moved: (name: string, platform: string | null, tag: Tag, turned: boolean): string => `${turned ? 'Turned the way the arrow goes' : 'Moved to where the arrow points'}, ${name} would be the third ${TOWER_KIND[tag]} people see at once from ${platform === null ? 'its own' : `${platform}’s`} rail: a viewing tower could go up there. Click ${name} to move it.`,
} as const

/** What a path or the gate says. */
export const PATH_SAYS = {
  passed: (n: number, to: string): string => (to ? `${count(n, 'guest')} this way today, to ${to}.` : `${count(n, 'guest')} this way today.`),
  far: (n: number, pen: string): string => `${count(n, 'guest')} turned back here today: ${pen} is too far.`,
  gate: (today: number, inside: number): string => `${count(today, 'guest')} in today, ${inside} here now.`,
  closed: 'Closed for the night.',
} as const

/** With an animal in hand whose food keepers could bring nowhere: what comes first (zoo-1 looked for ground for three days). */
export const YARD_FIRST = (animal: string, reach: number): string => `Keepers carry a ${animal}’s food ${reach} squares, and no free ground is that near. Another keeper yard first.`

/** The advisor's needs that spoke of the day's button, on a clock that runs. The rest are fbWords.ts's. */
export const RUN_NEED: Readonly<Partial<Record<Need['kind'], string>>> = {
  save: 'Save up: the gate pays as they come in.',
  open: 'That should do. Now let them come.',
}
/** Nothing more fits: land only while some is for sale (R328: nothing he says cannot be done). */
export const NO_ROOM = (landForSale: boolean): string => `No room left here. Move a pen, or ${landForSale ? 'buy the land next door' : 'sell one'}.`


/** The advisor, with a pen in hand where few could walk to it: the share who would turn back, and what answers it once there is one (`ride`: gondolas have come). */
export const LONG_WALK = (turnBack: number, ride = false): string => `${turnBack > 0.85 ? 'Hardly anyone would walk that far.' : `A long walk: 1 in ${Math.max(2, Math.round(1 / turnBack))} would turn back before it.`}${ride ? ' A gondola would carry them.' : ''}`

/** The advisor when the ask is not in reach and no click he knows would bring it: the draw, and the one pen that loses most. */
export const SHORT_DRAW = (draws: number, ask: number, why: string): string => `We draw ${draws} a day of the ${ask} they ask.${why ? ` ${why}.` : ''}`
/** The same past noon, where the pens promise enough and the day does not keep it: what tonight's count will be, and why. */
export const SHORT_TODAY = (by: number, ask: number, why: string, shut: boolean): string => `${shut ? `${by} came today` : `About ${by} will have come by tonight`}. They ask ${ask}.${why ? ` ${why}.` : ''}`
/** After it, the animal that would make it up (running/advice.ts). */
export const WOULD_BRING = (kind: string, gain: number): string => `A ${kind} would bring ${gain} more`

/** "Fig", "Fig and Juno". */
const both = (names: readonly string[]): string => names.join(' and ')

/** The advisor as the siren goes. */
export const IS_OUT = (names: readonly string[]): string => `${both(names)} ${names.length > 1 ? 'are' : 'is'} out!`
/**
 * The advisor as the chair turns back: what became of each animal, who was hurt and what it cost (three strangers looked
 * for a stun's price in the day's sum). `newcomer`: the name of the animal that has a lost one's pen now; null on the island, where it stands empty (R331).
 * `by`: whom the four brought home, by their names (R412, areas/hunt.ts).
 */
export const BACK_HOME = (r: EscapeResult, newcomer: (pen: number) => string | null, out: Evacuated | null = null, by: readonly Brought[] = [], before: Before = { nth: 0, named: null }): string => {
  const named = new Set(by.flatMap((b) => b.animals))
  const of = (fates: readonly Fate[]): string[] => r.animals.filter((a) => fates.includes(a.fate)).map((a) => a.name)
  const are = (names: readonly string[]): string => (names.length > 1 ? 'are' : 'is')
  const home = of(['home', 'carried']).filter((n) => !named.has(n)), shot = of(['shot'])
  const hurt = r.hurt + r.menHurt
  return [
    ...broughtHome(by),
    ...(home.length ? [`${both(home)} ${are(home)} home${hurt || by.length ? '.' : ', and nobody was hurt.'}`] : []),
    ...(by.length && !hurt ? ['Nobody was hurt.'] : []),
    ...(shot.length ? [`${both(shot)} ${are(shot)} home, with a bullet in it.`] : []),
    ...r.animals.filter((a) => a.fate === 'dead' || a.fate === 'gone').map((a) => { const now = newcomer(a.pen); return `${a.name} ${a.fate === 'dead' ? 'is dead' : 'got away'}. ${now === null ? 'Its pen stands empty.' : `${now} has the pen now.`}` }),
    ...(r.hurt ? [`${count(r.hurt, 'guest was', 'guests were')} hurt.`] : []),
    ...(r.menHurt ? [`${count(r.menHurt, 'of ours was', 'of ours were')} hurt.`] : []),
    `That cost ${sum(r.billM)}.`,
    ...(out ? [SENT_OUT(out, r.hurt, before)] : []),
  ].join(' ')
}
/**
 * After an escape in which he sent everybody out: what that was for, and whether it was needed (R387; day-5: "nobody told me whether it was needed"), as the escape played again without it
 * has it. No fault of anybody's: at "This time it changed nothing" far-8 felt it had sent them into its way (D293, 2026-12-26).
 */
const SENT_OUT = ({ billM, spared, fewer }: Evacuated, hurt: number, { nth, named }: Before): string => {
  if (spared > 0) return (SPARED[nth] ?? SPARED.at(-1)!)(count(spared, 'guest'))
  // Said once each in a game: "Nobody could have known which way it would run", word for word the same the second time, and after a tip that had said who would try it (day-7, D340).
  const after = !hurt ? AFTER.none[nth] : fewer > 0 ? (named ? AFTER.known[nth]?.(named) : AFTER.way[nth]) : hurt > 1 ? AFTER.many[nth] : AFTER.one[nth]
  return [`Everybody was sent out${billM >= 0.05 ? ` for ${sum(billM)} of it` : ''}, to be out of its way.`, after].filter(Boolean).join(' ')
}
/** What came before this escape: how many there had been, the zoo's before the island's, and the name of one of these that somebody had said would try its fence; null for none. */
export interface Before { readonly nth: number; readonly named: string | null }
const SPARED: readonly ((guests: string) => string)[] = [
  (n) => `Sending everybody out was right: it kept ${n} from being hurt.`, (n) => `They were out of its way because you sent them: ${n} more would be hurt.`,
  (n) => `You shut the gate in time. ${n.charAt(0).toUpperCase()}${n.slice(1)} would have been in its way.`, (n) => `It ran where they had stood. Sending them out kept ${n} whole.`,
]
/** By the number of the escape in the game. Past the last there is nothing new to say of it, and nothing is said. */
const AFTER = {
  none: ['This time nobody needed it.', 'It never came near where they had been.', 'As it went, they could have stayed.', 'They grumbled at the gate, and all of them are well.', 'It kept to itself this time.'],
  way: ['Which way one of them runs, nobody can say.', 'It turned where nobody would have.', 'Once they are out they go where they like.', 'It took the one way that had people on it.', 'A step to the left, and it would have met nobody.'],
  known: [(n) => `We had seen ${n} at the fence. Which way it would run we had not.`, (n) => `${n} we had been expecting. The way it took we had not.`, (n) => `It was ${n}, as we had thought, and it went where nobody had thought.`, (n) => `That ${n} would try it was no news. Where it went was.`, (n) => `${n} had been at that fence for days. It never looked that way.`],
  many: ['It would have caught as many without that.', 'It was too quick for the gate, too.', 'As many stood in its way before the bell.', 'It was among them before anybody could walk.', 'They were on their way out when it came.'],
  one: ['It would have caught somebody without that too.', 'One of them was slower than the rest.', 'Somebody always stops to look.', 'One had gone back for a hat.', 'It was one, and it might have been more.'],
} as const satisfies { readonly none: readonly string[]; readonly way: readonly string[]; readonly known: readonly ((name: string) => string)[]; readonly many: readonly string[]; readonly one: readonly string[] }

/**
 * The THREAT needle, said when it is clicked: which animal gets out next as the zoo stands, and what would change that. The
 * needle is how near that is (R259, R268: four players could not say what it promised; R283: two more were told one
 * animal and met another).
 */
export const THREAT_SAYS: Readonly<Record<Restless | 'none' | 'rest' | 'both' | 'untried', (pens: readonly string[]) => string>> & { readonly fenced: string; readonly there: string } = {
  /** The assistant's, aloud: where one is to be had. */
  there: ' Click THREAT to put one up.',
  /** After an animal behind wire: what an electric fence round it would change (zoo-3 wired Clover and met Juniper; zoo-2: "what did the electric fence do for me?"). */
  fenced: ' An electric one stops the first try, and after that one in two.',
  hungry: (p) => `Next to try the fence: ${both(p)}. Hungry ones do: a keeper yard in reach would settle ${p.length > 1 ? 'them' : 'it'}.`,
  stirred: (p) => `Next to try the fence: ${both(p)}. The trains have ${p.length > 1 ? 'them' : 'it'} all stirred up.`,
  cabins: (p) => `Next to try the fence: ${both(p)}. The cabins that go through its glass have ${p.length > 1 ? 'them' : 'it'} all stirred up.`,
  hunter: (p) => `Next to try the fence: ${both(p)}. ${p.length > 1 ? 'They hunt' : 'It hunts'}, and plain wire is all that holds ${p.length > 1 ? 'them' : 'it'}.`,
  wire: (p) => `Next to try the fence: ${both(p)}. Plain wire is all that holds ${p.length > 1 ? 'them' : 'it'}.`,
  strong: (p) => `Next to try the fence: ${both(p)}. It is electric, and stops one try in two.`,
  /** The same while nothing has tried that fence. */
  untried: (p) => `Next to try the fence: ${both(p)}. It is electric, and the first try it stops.`,
  rest: (p) => `Nothing will try the fence for a while. ${both(p)} would be the first.`,
  /** Two that go for two reasons. */
  both: (p) => `Next to try the fence: ${both(p)}.`,
  none: () => 'Nothing to get out yet.',
}
/** Who goes after the one THREAT names, on a day on which its new fence holds it (R387). */
export const THREAT_THEN = (pens: readonly string[]): string => ` After that it would be ${pens.length > 1 ? `${pens.slice(0, -1).join(', then ')} and then ${pens.at(-1)}` : pens[0]}.`
/**
 * 2026-12-26, R387: "She is well. She wants to see the other side." What a keeper says of two that go for their fence together where nothing is wrong with them, and no more than
 * that. Of one alone each keeper has his own words (carerWords.ts `wellSays`, D304).
 */
export const WELL = {
  wants: (p: readonly string[], by = 'A keeper'): string => `${by}: “${both(p)} are well. They want to see the other side.”`,
  /** Once they have tried. */
  wanted: (p: readonly string[], by = 'A keeper'): string => `${by}: “${both(p)} are well. They only wanted to see the other side.”`,
}
/** The needle in its own few words: pointed at, and the advisor's once, on the first day it stands there. */
export const THREAT_IS = 'THREAT is how near the next animal is to getting out. Click it.'
/** The dial pointed at (R332): what it is, who is next and what would hold it. */
export const THREAT_POINTED = (says: string): string => `How near the next animal is to getting out. ${says}`

/** $M as a button says it, with its sign. */
const signed = (m: number): string => `${m < 0 ? '−' : '+'}$${Math.abs(m).toFixed(1)}M`

/**
 * What the closing year asks each month (R269, R329): who asks for what of an animal and why, what taking it does, and the two
 * buttons. `who`: its name; `animal`: its kind; `nth`: how many of this kind asked before, so that it is somebody else the
 * second time; `sure`: what the first button asks before it does what cannot be undone.
 */
export const OFFER_SAYS: Readonly<Record<Offer['kind'], (o: { readonly who: string; readonly animal: string; readonly m: number; readonly nth: number }) => { readonly says: string; readonly yes: string; readonly sure?: string; readonly no: string }>> = {
  buyer: ({ who, m, nth }) => ({
    says: nth ? `A shipping man has a garden by the sea with nobody in it. He asks for ${who}, and pays more than we did.` : `A rancher up north lost his whole herd to the winter. He asks for ${who}, and pays more than we did.`,
    yes: `Sell ${who} ${signed(m)}`, sure: `Sell ${who}?`, no: `${who} comes with us`,
  }),
  company: ({ who, animal, m, nth }) => ({
    says: nth ? `Twins with a farm park bought a ${animal} by post, and it will not eat. They ask for ${who}, to show it how.` : `A small zoo upstate has one ${animal}, and it sits by itself all day. They ask for ${who}, to keep it company.`,
    yes: `Let ${who} go ${signed(m)}`, sure: `${who} goes?`, no: `${who} comes with us`,
  }),
  sign: ({ who, m }) => ({ says: `Two people got engaged at ${who}’s rail. They ask for the sign on its pen, to hang over their door. ${who} would have a plain one.`, yes: `It is theirs ${signed(m)}`, no: 'It comes with us' }),
  museum: ({ who, m }) => ({ says: `The town museum asks for the statue of ${who}, for its hall, so that somebody remembers us.`, yes: `It stays here ${signed(m)}`, no: 'It comes with us' }),
  film: ({ who, m, nth }) => ({ says: `${nth ? `A band wants ${who} behind them on the cover of their record.` : `A film crew wants ${who} for the lead.`} The rail is theirs all month, and after it more come to see the star.`, yes: `Let them ${signed(m)}`, no: 'No' }),
  class: ({ who, nth }) => ({ says: `${nth ? `An old couple came to see ${who} every day we were open.` : `Class 3b has drawn ${who} every Friday.`} They ask for the rail to themselves this month, to say goodbye. They have nothing to pay with. The town would hear of it, and more come to ${who} after.`, yes: 'It is theirs', no: 'No' }),
  camp: ({ who, m, nth }) => ({ says: `${nth ? 'A choir wants to practise' : 'Forty people with tents want to sleep'} by ${who}’s fence, every night this month. Singing makes every animal here restless.`, yes: `Let them ${signed(m)}`, no: 'No' }),
}
/** A gift that was promised, on the same card till the month is out, with the one button that takes it back; and the assistant as it has been fetched (D199). */
export const GIFT_SAYS: Readonly<Record<'sign' | 'museum', { readonly promised: (who: string) => string; readonly fetched: (who: string, m: number) => string }>> = {
  sign: { promised: (who) => `${who}’s sign is theirs. They fetch it as the month goes out, and ${who} gets a plain one.`, fetched: (who, m) => `They have fetched ${who}’s sign, and paid ${sum(m)}. It hangs over their door now.` },
  museum: { promised: (who) => `The statue of ${who} stays here. The museum fetches it as the month goes out.`, fetched: (who, m) => `The statue of ${who} is in the museum’s hall now. They paid ${sum(m)}.` },
}
export const GIFT_BACK = 'No, it comes with us'
/** Whoever asked in a month gone by and waits yet, on a small button under the purse; and who asked for one month and no other, once it is over without a word (D339). */
export const WAITS_YET: Readonly<Record<'buyer' | 'company' | 'sign' | 'museum', (who: string, nth: number) => string>> = {
  buyer: (who, nth) => `${nth ? 'The shipping man' : 'The rancher'} still asks for ${who}`,
  company: (who, nth) => `${nth ? 'The twins still ask' : 'The small zoo still asks'} for ${who}`,
  sign: (who) => `The two still ask for ${who}’s sign`,
  museum: (who) => `The museum still asks for the statue of ${who}`,
}
export const OFFER_OVER: Readonly<Record<'film' | 'class' | 'camp', (who: string, nth: number) => string>> = {
  film: (who, nth) => `${nth ? 'The band' : 'The film crew'} waited a month for a yes or a no about ${who}, and has gone home.`,
  class: (who, nth) => `${nth ? 'The old couple have' : 'Class 3b has'} not heard from us about ${who}. The month they asked for is over.`,
  camp: (who, nth) => `${nth ? 'The choir' : 'The people with the tents'} never heard from us about ${who}’s fence. They have found another field.`,
}
/** "On to next month" with a yes pressed once and not again. */
export const STILL_ASKS = 'They still wait for a yes or a no.'
/** The assistant, as the month goes out over an offer he has hardly had before him (day-6, D267: "do not let a cheap offer pass unread"). */
export const OFFER_GOES = 'Somebody has been waiting for a yes or a no all month, and goes home tonight.'
/** Under the price of what goes for half of it, in the list. */
export const SALE_TILL = 'this month'
/** The advisor, at the first of DinoTopia's animals. */
export const SALE_FIRST = (animal: string): string => `DinoTopia is selling its animals. A ${animal}, half price, this month. It can go straight into a crate and come with us: it is in the list of what goes.`
/** The advisor, at each of DinoTopia's animals after the first: the one that goes for half its price now. */
export const SALE_SAYS = (animal: string): string => `DinoTopia has a ${animal} left. Half price, this month only, and it would go with us.`
/** The same when none of them has room on our land, and what would make some: the land next door while it is for sale, else one of ours sold. */
export const SALE_FULL = (landForSale: boolean): string => `DinoTopia is selling its animals at half price, but we have no room. ${landForSale ? 'The land next door is for sale.' : 'Selling one of ours would make some.'}`
/** The lobbyists, by their name: as they are paid (day-1: "a bit flat for ten million"), and their answer, which is the owner's own line (`says`) and which three players did not know was about them. */
export const LOBBY_SAYS = {
  paid: 'The lobbyists have the ten million, and are at the Ministry’s door. They write to us in a month.',
  from: 'From the lobbyists',
  answer: (says: string): string => `“${says}”. They lost, so the zoo still has to close.`,
} as const
/** A month passed with one click (R329): the button, while it goes by, and what it brought. */
/** The row the cards are folded to while something is in his hand (D311): whose they are. */
export const FOLDED = { who: (from: readonly string[]): string => (from.length > 2 ? `${from[0]!}, and ${from.length - 1} more` : from.join(', and ').replace(/, and (An?|The|Two|Somebody)\b/g, (s) => s.toLowerCase())), when: 'When your hands are free.' } as const
export const PASS = { button: 'On to next month', brought: (guests: number, month: number): string => `and ${count(guests, 'guest')} in month ${month}` } as const

/** A letter that lies there, not opened (R308): on the strip, and the assistant's words as the first one comes. */
export const SEALED = {
  says: 'A letter. Open it when you are ready.',
  open: 'Open',
  first: 'Another letter. It asks for nothing until you open it, so take your time.',
} as const
/** A morning that brings no letter, once the zoo's last ask is met: the strip, with the best day there has been. */
export const NO_LETTER = {
  from: 'No letter today',
  best: (guests: number): string => `Our best day: ${guests} guests.`,
} as const
/** The strip while the closure's news is read out. */
export const NEWS = 'News with the post.'
/** The advisor while nobody asks for anything: on the evening an ask was met, while a letter lies there, and on a day without one. */
export const NOBODY_ASKS = {
  met: 'They have what they asked for.',
  missed: 'They go without, and take their money back. The next will ask again.',
  sealed: 'The letter can wait. What else would you like here?',
  none: 'Nobody wants anything today. Build what you like.',
} as const

/** The strip while no party asks. */
export const RUN_STRIP = {
  today: 'today',
  between: 'More post in the morning.',
  /** The closing year: whose strip it is, and what the year is for (two players of 2026-12-22 asked "Keep earning for what?"). */
  closed: 'Closing within the year',
  closing: (animals: number): string => (animals === 0 ? 'The money goes with us.' : `${count(animals, 'animal')}, all that is theirs, and the money go with us.`),
} as const

/** The next of the day's bills, under the clock before it goes (R327; zoo-3: "every morning at 08:00 -$200k, I think it is food. No one said"). */
export const BILL_NEXT = {
  is: (hour: number, rides: boolean): string => `${String(hour).padStart(2, '0')}:00 food, wages${rides ? ', rides' : ''}`,
  /** Their own row, so that whoever wants money back finds it (R373). */
  fences: (hour: number): string => `${String(hour).padStart(2, '0')}:00 electric fences`,
  fencesWhy: 'The current, and the men who walk along it. A fence comes down again on its animal’s card.',
  m: (m: number): string => `−${sum(m)}`,
  why: 'The keepers’ yards, the food, the vet for any animal no keeper feeds, and once a day what each gondola and coaster costs to run.',
  /** While an ask runs on money lent, or on a day late: what goes, and when. */
  loan: (day: number): string => `Loan, if missed on day ${day}`,
  late: 'For the day late, if met',
} as const
/** On the letter that brings the keepers: what their first lanes cost comes out of its money, not the purse (R327). */
export const LANES_PAID = (pens: string, m: number, ofM: number, seen: string): string => (seen ? `Of our ${sum(ofM)}, ${sum(m)} has gone into keepers’ lanes. Guests at ${seen}’s rail can see one.` : `Of our ${sum(ofM)}, ${sum(m)} has gone into keepers’ lanes to ${pens}. They are laid.`)
/** Before that letter is opened, while the lanes that come with it stand on the ground in chalk: what they take and what they spoil. */
export const LANES_COME = (m: number, seen: string, cuts: string | null): string =>
  (seen || cuts ? `This letter lays the brown lanes, one ${seen ? `in sight of ${seen}’s guests` : `of them through ${cuts}`}. You could move a pen first.` : `Keepers come with this letter. The brown squares will be their lanes: ${sum(m)} of its money.`)

/** A stamp's few words under it, on the note that comes with it. */
export const STAMP_UNDER: Readonly<Record<'met' | 'late' | 'bridge' | 'missed', (day: number, needs: number, paysM: number) => string>> = {
  met: (_day, _needs, paysM) => (paysM > 0 ? `${sum(paysM)} comes with the next post.` : 'More post in the morning.'),
  late: (_day, needs) => `Tomorrow ${needs} will do, for $${NEAR_MISS.feeM}M.`,
  bridge: (day, _needs, paysM) => `$${BRIDGE.loanM}M lent till day ${day}. Met by then, it pays ${sum(paysM)}. If not, they want the loan back.`,
  missed: (_day, _needs, paysM) => `They take $${BRIDGE.loanM}M back and pay ${sum(paysM)}.`,
}

/** A fence that held (R332): said aloud as it does, and by THREAT for the rest of that day. */
export const FENCE_HELD = (name: string): string => `${name} went for the fence, and it held.`
export const HELD_AT = (name: string, at: string): string => `${name} went for the fence at ${at}, and it held.`
export const HELD_TODAY = (name: string, at: string): string => `${HELD_AT(name, at)} Nobody will try again for a while.`

/** On a letter: what its party pays, and when. */
export const PAYS = (m: number): string => `+${sum(m)} when met`

/** After the Ministry's news, of land bought in the last days before it. */
/** Nothing is sold: what was paid for land in the last days comes back, and the land stays (rounds.ts landBackM). "They sold my yellow strip behind my back, then 'that sale was not through yet'" (day-7, D332): one thing, said once and as it is. */
export const LAND_BACK = (m: number): string => `What we paid for the land next door has come back to us, ${sum(m)}. The land stays ours till we go.`
/** The lab clicked: where they come from, and what to do about it (day-2 hoped to hatch something there, and had a line of text). */
export const LAB_CLICKED = 'They all hatch in here. Choose the next one on the left, and set it down.'

/** Money that came with the post, beside the purse for a while: the sum, and whose. */
export const WITH_THE_POST = {
  land: (m: number) => ({ m: `+${sum(m)}`, for: 'back: what the land cost us' }),
  party: (from: string, m: number) => ({ m: `+${sum(m)}`, for: `from ${from.charAt(0).toLowerCase()}${from.slice(1)}` }),
} as const

/** What was just sold, and taken back (D68). */
/** One he made something of goes (R391): said as its van comes; and the card of the place it leaves. */
export const FETCHED = (name: string, to: GoneTo): string => `${name} goes to live ${livesNow(to)}. The van is on its way to the back of the pen. Whoever wants to wave can.`
export const PLACE = {
  of: (name: string): string => `${name}’s place`,
  says: (name: string, to: GoneTo | null): string => `${name} lives ${to ? livesNow(to) : 'somewhere else'} now. Nothing else here changes until you take it up.`,
  /** The sign that came down with the van (D341): one press has it up again, and one more down. */
  signUp: 'Hang its sign up again',
  signDown: 'Take its sign down',
  up: 'Take the place up',
  sure: 'Sure? Then it is grass',
} as const
export const SOLD = {
  says: (name: string, m: string): string => `${name} is sold, for ${m}.`,
  house: 'The house',
  back: 'Take it back',
  until: (key: string): string => `Until the day is over. The key ${key} does it too.`,
  again: (name: string): string => `${name} is back, as it was.`,
  taken: (name: string): string => `${name} has no room any more: something else stands there now.`,
  cash: (name: string, m: string): string => `${name} brought ${m}, and that is what it costs to have it back.`,
} as const

/** What a thing on the plan means, said while it is pointed at (three pictures nobody could read, 2026-12-22). */
export const POINTED = {
  lab: 'The lab. The purple light shows which building the zoo is run from.',
  /** A square crossed out in red ("never understood": day-2, by the lab). */
  crossed: (pen: string, by: Screen | null): string => `Crossed out: guests at ${pen}’s rail can see this. ${by ? `Behind ${SCREENS[by]} they would not.` : 'Only its pen turned or moved would mend that.'}`,
  /** The crossed eye over a guest who has been at a rail. */
  works: (pen: string, by: Screen | null): string => `They came to see ${pen}, and all they saw from its rail was our lanes and yards.${by ? ` ${SCREENS[by].charAt(0).toUpperCase()}${SCREENS[by].slice(1)} between would hide them.` : ''}`,
  tower: (sees: string): string => `The coin and the arrow: this tower earns less than it could. ${sees}`,
  thoughts: {
    lovely: 'They liked what they saw.',
    hungry: 'The animal is hungry and stays at the back.',
    works: 'All they saw was lanes and yards.',
    same: 'They have seen one of these already.',
    far: 'Too far to walk. They turned back.',
    full: 'No room at the rail. They gave up.',
    fullRide: 'They waited too long for a seat, and gave up.',
    shut: 'The pen was shut.',
    scared: 'They are running from the animal that is out.',
    pretty: 'They stopped for something by the walk.',
    home: '',
    rode: 'They liked the ride.',
    tame: 'They want a wilder ride than this one.',
    wild: 'Too wild a ride for the little ones.',
    dear: 'The ride cost more than they thought it worth.',
  } satisfies Readonly<Record<Thought | 'fullRide', string>>,
} as const

export const clockText = (hour: number): string => {
  // By five minutes: a clock that can be read while it runs.
  const m = Math.floor((hour * 60) / 5) * 5
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}
/** The clock's buttons, read aloud and on hover. */
export const CLOCK_WORDS = {
  /** Beside a button that was pressed once and gives something away for good. */
  again: 'Not done yet. Press again to give it.',
 pause: 'Pause (Space)', paused: 'Paused', speeds: ['Play (1)', 'Faster (2)', 'Fastest (3)'], day: (n: number): string => `Day ${n}`, monthOf: (n: number): string => `Month ${n}` } as const

/** The day's money, under the cash. */
export const TODAY_MONEY = (inM: number, outM: number): string => `Today +$${inM.toFixed(1)}M${outM >= 0.05 ? ` −$${outM.toFixed(1)}M` : ''}`

/** The advisor, once each: what the clock changes for a player, when they first meet it. */
export const RUN_FIRST = {
  /** The purse under nothing (day-1 waited for something bad to come of it): what it stops, and what ends it. */
  debt: 'The bills took more than we had. We can build nothing until the guests have brought it back. That is all it does.',
  gate: 'The gate is open. They come for what we build.',
  heart: 'A heart over a guest: they liked what they saw.',
  night: 'Closing time. The gate opens again at dawn.',
  click: 'Click a guest, a pen or a path to hear what they think.',
  /** R387: once, where he first needs it (src/game/builder/slides.ts). */
  slide: 'The arrow keys slide the map. So does pulling the ground with the mouse, with nothing in hand.',
} as const

/** The first screen's Continue card for a run saved on this clock. */
export const WHERE_RUN = {
  zoo: (day: number, animals: number): string => `The zoo, day ${day}, with ${count(animals, 'animal')}`,
  /** In the closing year the clock counts months, and so does this. */
  closing: (month: number, animals: number): string => `The zoo, month ${month} of its last year, with ${count(animals, 'animal')}`,
  guests: (n: number): string => `${count(n, 'guest')} yesterday`,
} as const
