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
/** Why the closing year is worth playing: on its notice, and the advisor's line through its first month. The packing list has all of it by name. */
export const CLOSING_LINE = 'The animals, their pens’ look, statues, garden and money go with us.'
/** The closing year after that, when nothing presses: something that can still be made for the crossing, and then that all is ready. */
export const PACK_SAYS = {
  plain: (name: string): string => `The look you choose for ${name}’s pen comes to the island.`,
  statue: (name: string): string => `A statue of ${name} would come along in its crate.`,
  ready: 'We can go whenever you say.',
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
  saleDoes: 'Straight into a crate: it needs no pen here.',
  take: (m: string): string => `Take it ${m}`,
  /** A coaster: what of it goes along by itself, and what the money does. */
  shipDoes: 'Its drawing comes anyway; paid for, all of it stands again free.',
  ship: (m: string): string => `All of it ${m}`,
  shipped: 'all of it comes',
  rest: (gondola: string | null, garden: boolean): string => `The looks of the pens${gondola ? `${garden ? ',' : ' and'} the cabins of ${gondola}` : ''}${garden ? ' and the garden' : ''} come too.`,
  /** One with his own words on it. */
  crated: 'in a crate',
} as const

/** Asked once before he goes (day-3, D80): what stays behind, and that nothing is done by the first of two clicks. */
export const LEAVE = {
  stays: 'This would stay behind',
  nothing: 'The animals come with you, and how their pens look',
  comes: 'All of it comes, and stands again for nothing.',
  hangs: (gondola: string): string => `It stays where it hangs; the cabins of ${gondola} come.`,
  /** `early`: what stays of the ground is said with the gate's own words; `also`: something else that stays stands over it. (day-5, D211: "What you made comes with you" and right under it "the garden stays too".) */
  rest: ({ statues, garden, early, also }: { readonly statues: boolean; readonly garden: boolean; readonly early: boolean; readonly also: boolean }): string => [...(statues || garden ? [`Your ${[...(statues ? ['statues'] : []), ...(garden ? ['garden'] : [])].join(' and your ')} ${statues ? 'come' : 'comes'} along.`] : []), ...(early ? [] : [`The houses and the walks stay here${also ? ' too' : ''}.`])].join(' '),
  stay: 'Not yet',
} as const

/** Those who have an animal's rail for a month (offers.ts), heard at it once: the crew, and the band; the class, and the old couple. */
export const AT_THE_RAIL: Readonly<Record<'film' | 'class', readonly [(name: string) => string, (name: string) => string]>> = {
  film: [(n) => `Quiet please, ${n} is working.`, () => 'One more for the cover!'],
  class: [() => 'I need more green.', (n) => `Good morning, ${n}.`],
}

/** What a guest thinks. */
export const GUEST_SAYS = {
  came: (pen: string): string => `We came to see ${pen}.`,
  next: (pen: string): string => `${pen} next!`,
  lovely: (pen: string): string => `Look at ${pen}!`,
  hungry: (pen: string): string => `${pen} is hungry and won’t come out.`,
  works: 'All I can see is the works.',
  same: (kind: string): string => `Another ${kind}?`,
  waiting: (pen: string): string => `Is there room to see ${pen} yet?`,
  far: (pen: string): string => `${pen} is too far, my feet hurt.`,
  full: (pen: string): string => `We never got near ${pen}.`,
  shut: (pen: string): string => (pen ? `${pen}’s pen is shut.` : 'The pen we came for is gone.'),
  scared: 'It’s out! Run!',
  home: (seen: number): string => (seen < 2 ? 'Home now.' : `Home now, we saw ${seen}.`),
} as const

/** What takes more people, after "no room": said only where it can be had. */
export const ROOM_HELPS = {
  tower: 'A viewing tower there holds more: the button is on its card.',
  towerLater: 'Where three of a kind are seen, a viewing tower holds more.',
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
    coming === null ? `${today} came to look today${yesterday === null ? '' : `, ${yesterday} yesterday`}.` : `${today} so far today${coming > 0 ? `, ${coming} on their way` : ''}${yesterday === null ? '' : `, ${yesterday} in all yesterday`}.`,
  shut: 'Shut while its keepers settle it.',
  filmed: 'The film crew has its platform this month.',
  path: 'No path to its front.',
  bowl: `Hungry: no keeper reaches it, and the vet costs $${RUN_KEEPERS.vetM.toFixed(1)}M a day.`,
  down: 'Its fence is down, and the keepers will mend it.',
  downHungry: 'Its fence is down, and no keeper reaches it to mend it.',
  downUnseen: 'Its fence is down, and no guest gets to its front.',
  eye: 'Guests can see lanes or yards from its front.',
  rising: (now: number, promise: number): string => `Word is getting round: ${now} a day now, ${promise} to come.`,
  same: (kind: string, share: number): string => `We have another ${kind}, so it draws ${Math.round(share * 100)}%.`,
  // "Nothing holds it back" under a raptor read as: no fence holds her (zoo-1, step 651).
  nothing: 'It draws all the guests it can.',
  /** Fewer than three stars, and no more to be had yet. */
  nothingYet: 'The second star needs keepers, who come with a later letter.',
  /** With keepers, and no letter yet that asks for clear views: what the third star is for, and whether this rail will have it, for he can see to it before (day-3: "a lid I could do nothing about"). */
  clearYet: 'The third star comes with a later letter: this view is clear.',
  worksYet: 'The third star needs a view without our lanes and yards.',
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
  grazes: [(p) => `Look at ${p}!`, (p) => `${p}, over here!`],
  prowls: [() => 'Is that fence high enough?', () => 'Don’t lean over.'],
  drinks: [() => 'It’s drinking!', (p) => `Thirsty, ${p}?`],
  eats: [() => 'So that is what they feed it.'],
  rests: [() => 'Is it asleep?'],
  scratches: [(p) => `${p} has an itch!`],
  shows: [() => 'It looked right at me!', (p) => `Hello, ${p}!`],
  paces: [(p) => `When did ${p} last eat?`],
  tramps: [(p) => `${p} doesn’t like us.`],
  hails: [(p) => `Who is ${p} calling?`],
  gazes: [() => 'What is it looking at?', (p) => `${p}, over here!`],
  knows: [(p) => `Look at ${p}!`, (p) => `${p}, over here!`],
  sleeps: [() => 'Shh.', () => 'It snores!'],
  hides: [(p) => `Where is ${p}?`],
  tries: [() => 'Is it meant to do that?', (p) => `${p}, no!`],
  stung: [(p) => `Did you hear ${p}?`],
  beside: [(p) => `Go on, ${p}!`, () => 'Did you see that?'],
}

/** Two of a kind, a pen each, in sight of one another (R387; day-5 had bought a second for company: "small disappointment: they live alone, each of them"). */
export const KIN = {
  /** In the hand, where one that stands would see it, and where none would. */
  near: (names: string): string => `${names} would see it, and they would call to each other.`,
  far: (name: string): string => `${name} would not see it from here.`,
  /** On its card: what it is about, and that they do. */
  calls: (name: string): string => `Calling to ${name}`,
  goes: (name: string): string => `Off to its fence, for ${name}`,
  sees: (names: string): string => `It sees ${names} from here, and they call to each other.`,
} as const

/** The first star of the first animal, once: what it is for, and that there are two more (three players did not know what a letter was). */
export const FIRST_STAR_IS = (pen: string): string => `${pen} has a star; feeding and a clear view bring two more.`

/** The animal's card: its window, the people now at its rail, and the fence that can be bought for it. */
export const CARD_WORDS = {
  closer: 'Closer',
  unpaint: 'Its own colours again',
  /** The card's two leaves: this and PEN_WORDS.open. */
  itself: 'The animal',
  rail: (now: number, looked: string): string => (now > 0 ? `${count(now, 'guest')} at the rail. ${looked}` : looked),
  fence: 'Electric fence',
  /** Said where it is bought, and true to the throw (core/running/escapes.ts): two strangers paid for it again and again, and saw the very animal get out. */
  fenceDoes: `${sum(FB_FENCE.electric.dayM)} a day: it stops the first try, then one in two.`,
  /** Under THREAT's own words, where they say what it does already; where they do not, `fenceDoes` stands by the button that buys it (day-5, 2026-12-26: she read "one try in two" only once it had failed; D198). */
  fenceKeeps: `An electric fence costs ${sum(FB_FENCE.electric.dayM)} a day for as long as it stands.`,
  /** Once it has done so. */
  fenceHeld: (n: number): string => `${sum(FB_FENCE.electric.dayM)} a day, and it has stopped ${n === 1 ? 'one try' : `${n} tries`} so far.`,
  /** Beside the guests a second tower brings: the pen whose tower it takes from. */
  towerShares: (pen: string): string => `It shares two animals with ${pen}’s tower, which loses a quarter.`,
  towerDoes: (guests: number): string => (guests > 0 ? `${guests} more guests a day, who see them all at once.` : 'No more guests for it.'),
  crate: 'Crate it up',
  crateDoes: 'To stand in another area.',
  /** R425: one that runs on a range, off it and into the hand. */
  home: 'Fetch it home',
  homeDoes: 'Into a pen, or onto another range.',
  /** With an electric fence round it (breeds-2: $3M gone without a word). */
  crateFenced: 'To another area, its fence with it.',
  /** R376: shade, post, rack and pool set at once, once he has furnished two rails by hand. */
  furnish: 'Furnish its rail',
  furnishDoes: (what: string, guests: number): string => `${what.charAt(0).toUpperCase()}${what.slice(1)}, as last time${guests > 0 ? `: ${guests} more guests a day` : ''}.`,
  furnished: 'They stand by its rail, and each can be moved.',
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
  hungry: 'Hungry here: keepers only reach the light ground.',
  /** D299: a yard is near enough, and `thing` lies between. */
  across: (thing: string): string => `Hungry here: ${thing} is in the lane’s way.`,
  tooFar: (steps: number, reach: number): string => `Hungry here: ${steps} squares from the keepers, who go ${reach}.`,
  /** The gold square, where it would be fed. */
  toGold: (m: number, clear: boolean): string => `Hungry here, fed on the gold square${clear ? ', with a clear view' : ''}: $${m.toFixed(1)}M in all.`,
  /** Where a yard would have to stand for it to be fed just here (yardSpot.ts, D314): marked in blue. */
  yardHere: (m: number): string => `Another keepers’ yard on the blue ground would feed it here: $${m.toFixed(1)}M.`,
  yardThere: (m: number): string => `It needs a keepers’ yard on the blue ground: $${m.toFixed(1)}M.`,
  clear: 'A clear view.',
  /** The red lines on the ground are named with it (stranger I lost about 15 minutes over them; N read them as lane crosses). */
  works: 'Guests would see the works, crossed out in red.',
  /** Where no turn helps: what does. */
  worksAll: 'Guests would see the works; three squares off they would not.',
  /** Turned by the player so, and another way would do. */
  get turnFed() { return `Hungry this way round: turn it (${KEY.turn}).` },
  get turnClear() { return `Guests would see the works: turn it (${KEY.turn}).` },
  again: (animal: string, share: number): string => `We have a ${animal}: another draws ${Math.round(share * 100)}%.`,
  feeds: (names: string): string => `Feeds ${names}.`,
  /** A yard that feeds nobody it finds hungry: whom it is still too far from, or that nobody is; and what the gold ground round it is (yardReach.ts). */
  short: (name: string, steps: number, reach: number): string => `${name} is ${steps} squares off, they walk ${reach}: the gold feeds one more.`,
  noLane: (name: string): string => `No lane reaches ${name}: the gold feeds one more.`,
  allFed: 'All are fed: the gold feeds one more.',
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
  get 'front-blocked'() { return `No room for guests at its front: turn it (${KEY.turn}).` },
  get 'back-blocked'() { return `No room for keepers at its back: turn it (${KEY.turn}).` },
  get 'door-blocked'() { return `No room before its door: turn it (${KEY.turn}).` },
  'no-path': 'No way for a path to its front.',
  'no-lane': 'No way for a keepers’ lane to its back.',
}
/** The same where no way round will do, and the hand has tried them all (R312). */
export const REFUSED_ALL: Readonly<Partial<Record<keyof typeof REFUSED_WHY, string>>> = {
  'front-blocked': 'It wants a free square before it and one behind.',
  'back-blocked': 'It wants a free square before it and one behind.',
  'door-blocked': 'It wants a free square before its door.',
}
/** The gold steps back (R407): the assistant, once, and what stands on his button from then on. */
export const OWN_WAY = {
  get says() { return `Press ${KEY.ask} to ask me.` },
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
  return `$${needM.toFixed(few)}M with the way to it, and we have $${haveM.toFixed(few)}M.`
}

/** The ground a tower's kind is lit in (fbLook.ts TOWER_MARK_COLOUR), by name. */
const TOWER_GROUND: Readonly<Record<Tag, string>> = { hunter: 'orange', grazer: 'green', large: 'blue', colossal: 'violet', jurassic: 'yellow', cretaceous: 'pink' }
/**
 * Everything the zoo says of a themed tower (view/towerSays.ts): never but where some lit ground makes it, and then whose
 * platform, what it sees and what is missing (R328). An empty name is what is in hand. It is called a viewing tower, as the owner
 * also does, and what people see from it is said: "themed tower" and "three of a kind can be a tower" were understood by nobody (day-2, 2026-12-24).
 */
export const TOWER_WORDS = {
  here: (platform: string | null, tag: Tag, gain: number): string => `A viewing tower ${platform === null ? 'here' : `at ${platform}’s rail`} would show three ${SCENE_NAME[tag]}: +${gain} guests a day.`,
  there: (tag: Tag): string => `On the ${TOWER_GROUND[tag]} ground it makes three ${SCENE_NAME[tag]}: a viewing tower pays.`,
  next: (animal: string, tag: Tag): string => `A ${animal} on the ${TOWER_GROUND[tag]} ground makes three ${SCENE_NAME[tag]}: a viewing tower pays.`,
  // Three lines on the sheet (FB_VIEW.tallNoteChars): a longer one ran under its button.
  note: (take: string, tag: Tag): string => `New: a viewing tower, with ${take} on the ${TOWER_GROUND[tag]} ground: +${Math.round(SCENE_BONUS * 100)}% guests.`,
  /** Only one he has named, painted or dressed could stand where it makes one: that is his to think of (day-4, D118). */
  noteBare: `New: a viewing tower where three of a kind show: +${Math.round(SCENE_BONUS * 100)}% guests.`,
  /** Its round sign, pointed at (day-5, D183: a green leaf over Rook, "clicked three ways, nothing happens, not understood"). */
  sign: (pen: string, tag: Tag): string => `${pen}’s viewing tower: from up there people see three ${SCENE_NAME[tag]} at once.`,
  noteUp: (pen: string): string => `New: a viewing tower fits at ${pen}’s rail, for +${Math.round(SCENE_BONUS * 100)}% guests.`,
  moved: (name: string, tag: Tag, turned: boolean): string => `${turned ? 'Turned by the arrow' : 'Moved to the arrow'}, ${name} makes three ${SCENE_NAME[tag]}: a viewing tower pays.`,
} as const

/** What a path or the gate says. */
export const PATH_SAYS = {
  passed: (n: number, to: string): string => (to ? `${count(n, 'guest')} this way today, to ${to}.` : `${count(n, 'guest')} this way today.`),
  far: (n: number, pen: string): string => `${count(n, 'guest')} turned back here today: ${pen} is too far.`,
  gate: (today: number, inside: number): string => `${count(today, 'guest')} in today, ${inside} here now.`,
  closed: 'Closed for the night.',
} as const

/** With an animal in hand whose food keepers could bring nowhere: what comes first (zoo-1 looked for ground for three days). */
export const YARD_FIRST = (animal: string, reach: number): string => `A ${animal} needs another keepers’ yard: food goes ${reach} squares at most.`

/** The advisor's needs that spoke of the day's button, on a clock that runs. The rest are fbWords.ts's. */
export const RUN_NEED: Readonly<Partial<Record<Need['kind'], string>>> = {
  save: 'Save up: the gate pays as they come in.',
  open: 'That should do: let them come.',
}
/** Nothing more fits: land only while some is for sale (R328: nothing he says cannot be done). */
export const NO_ROOM = (landForSale: boolean): string => `No room left here: move a pen, or ${landForSale ? 'buy the land next door' : 'sell one'}.`


/** The advisor, with a pen in hand where few could walk to it: the share who would turn back, and what answers it once there is one (`ride`: gondolas have come). */
export const LONG_WALK = (turnBack: number, ride = false): string => `${turnBack > 0.85 ? 'Hardly anyone would walk that far' : `1 in ${Math.max(2, Math.round(1 / turnBack))} would turn back before it`}${ride ? ': a gondola would carry them' : ''}.`

/** The advisor when the ask is not in reach and no click he knows would bring it: what would help or what costs most, else the draw. The ask itself stands on the strip. */
export const SHORT_DRAW = (draws: number, ask: number, why: string): string => (why ? `${why}.` : `We draw ${draws} a day of the ${ask} they ask.`)
/** The same past noon, where the pens promise enough and the day does not keep it: why, else what tonight's count will be. */
export const SHORT_TODAY = (by: number, ask: number, why: string, shut: boolean): string => (why ? `${why}.` : shut ? `${by} came today of the ${ask} they ask.` : `About ${by} will have come by tonight, of ${ask}.`)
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
export const BACK_HOME = (r: EscapeResult, newcomer: (pen: number) => string | null, out: Evacuated | null = null, by: readonly Brought[] = []): string => {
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
    ...r.animals.filter((a) => a.fate === 'dead' || a.fate === 'gone').map((a) => { const now = newcomer(a.pen); return `${a.name} ${a.fate === 'dead' ? 'is dead' : 'got away'}, and ${now === null ? 'its pen stands empty' : `${now} has the pen now`}.` }),
    ...(r.hurt ? [`${count(r.hurt, 'guest was', 'guests were')} hurt.`] : []),
    ...(r.menHurt ? [`${count(r.menHurt, 'of ours was', 'of ours were')} hurt.`] : []),
    `That cost ${sum(r.billM)}.`,
    ...(out ? [SENT_OUT(out)] : []),
  ].join(' ')
}
/**
 * After an escape in which he sent everybody out: what it cost, and whom it kept from being hurt (R387), as the escape played again without it has it.
 */
const SENT_OUT = ({ billM, spared }: Evacuated): string =>
  spared > 0 ? `Sending everybody out kept ${count(spared, 'guest')} from being hurt.` : `Everybody was sent out${billM >= 0.05 ? `, for ${sum(billM)} of that` : ''}.`

/**
 * The THREAT needle, said when it is clicked: which animal gets out next as the zoo stands, and what would change that. The
 * needle is how near that is (R259, R268: four players could not say what it promised; R283: two more were told one
 * animal and met another).
 */
export const THREAT_SAYS: Readonly<Record<Restless | 'none' | 'rest' | 'both' | 'untried', (pens: readonly string[]) => string>> & { readonly fenced: string; readonly there: string } = {
  /** The assistant's, aloud: where one is to be had. */
  there: ' Click THREAT to put one up.',
  /** After an animal behind wire: what an electric fence round it would change (zoo-3 wired Clover and met Juniper; zoo-2: "what did the electric fence do for me?"). */
  fenced: ' An electric fence stops the first try, then one in two.',
  hungry: (p) => `Next to try the fence: ${both(p)}, hungry until a keepers’ yard is near.`,
  stirred: (p) => `Next to try the fence: ${both(p)}, stirred up by the trains.`,
  cabins: (p) => `Next to try the fence: ${both(p)}, stirred up by the cabins.`,
  hunter: (p) => `Next to try the fence: ${both(p)}, ${p.length > 1 ? 'hunters' : 'a hunter'} behind plain wire.`,
  wire: (p) => `Next to try the fence: ${both(p)}, behind plain wire.`,
  strong: (p) => `Next to try the electric fence: ${both(p)}. It stops one in two.`,
  /** The same while nothing has tried that fence. */
  untried: (p) => `Next to try the electric fence: ${both(p)}. It stops the first.`,
  rest: (p) => `Nothing tries the fence for a while; ${both(p)} would be first.`,
  /** Two that go for two reasons. */
  both: (p) => `Next to try the fence: ${both(p)}.`,
  none: () => 'Nothing to get out yet.',
}
/** Who goes after the one THREAT names, on a day on which its new fence holds it (R387). */
export const THREAT_THEN = (pens: readonly string[]): string => ` After that it would be ${pens.length > 1 ? `${pens.slice(0, -1).join(', then ')} and then ${pens.at(-1)}` : pens[0]}.`
/**
 * R387: what a keeper says of two that go for their fence together where nothing is wrong with them, and no more than that (R442). Of one alone: carerWords.ts `wellSays`.
 */
export const WELL_BOTH = (p: readonly string[], by = 'A keeper'): string => `${by}: “${both(p)} are well.”`
/** The needle in its own few words: the advisor's once, on the first day it stands there. Pointed at (R332) it says who is next. */
export const THREAT_IS = 'Click THREAT to see which animal may get out next.'

/** $M as a button says it, with its sign. */
const signed = (m: number): string => `${m < 0 ? '−' : '+'}$${Math.abs(m).toFixed(1)}M`

/**
 * What the closing year asks each month (R269, R329): who asks for what of an animal and why, what taking it does, and the two
 * buttons. `who`: its name; `animal`: its kind; `nth`: how many of this kind asked before, so that it is somebody else the
 * second time; `sure`: what the first button asks before it does what cannot be undone.
 */
export const OFFER_SAYS: Readonly<Record<Offer['kind'], (o: { readonly who: string; readonly animal: string; readonly m: number; readonly nth: number }) => { readonly says: string; readonly yes: string; readonly sure?: string; readonly no: string }>> = {
  buyer: ({ who, m, nth }) => ({
    says: nth ? `A shipping man would buy ${who} for his garden.` : `A rancher would buy ${who} for his herd.`,
    yes: `Sell ${who} ${signed(m)}`, sure: `Sell ${who}?`, no: `${who} comes with us`,
  }),
  company: ({ who, animal, m, nth }) => ({
    says: `${nth ? 'A farm park' : 'A small zoo'} would buy ${who} as company for its ${animal}.`,
    yes: `Let ${who} go ${signed(m)}`, sure: `${who} goes?`, no: `${who} comes with us`,
  }),
  sign: ({ who, m }) => ({ says: `Two people ask for ${who}’s sign; ${who} would get a plain one.`, yes: `It is theirs ${signed(m)}`, no: 'It comes with us' }),
  museum: ({ who, m }) => ({ says: `The town museum asks for the statue of ${who}.`, yes: `It stays here ${signed(m)}`, no: 'It comes with us' }),
  film: ({ who, m, nth }) => ({ says: `${nth ? 'A band' : 'A film crew'} wants ${who}’s rail all month; more guests come after.`, yes: `Let them ${signed(m)}`, no: 'No' }),
  class: ({ who, nth }) => ({ says: `${nth ? 'An old couple' : 'Class 3b'} wants ${who}’s rail this month for nothing; more guests come after.`, yes: 'It is theirs', no: 'No' }),
  camp: ({ who, m, nth }) => ({ says: `${nth ? 'A choir' : 'A camp of forty'} would sing by ${who}’s fence this month; animals get restless.`, yes: `Let them ${signed(m)}`, no: 'No' }),
}
/** A gift that was promised, on the same card till the month is out, with the one button that takes it back; and the assistant as it has been fetched (D199). */
export const GIFT_SAYS: Readonly<Record<'sign' | 'museum', { readonly promised: (who: string) => string; readonly fetched: (who: string, m: number) => string }>> = {
  sign: { promised: (who) => `${who}’s sign is promised: they fetch it as the month goes out.`, fetched: (who, m) => `They have fetched ${who}’s sign, and paid ${sum(m)}.` },
  museum: { promised: (who) => `The statue of ${who} is promised, till the month goes out.`, fetched: (who, m) => `The museum has fetched the statue of ${who}, and paid ${sum(m)}.` },
}
export const GIFT_BACK = 'No, it comes with us'
/** Whoever asked in a month gone by and waits yet, on a small button under the purse. */
export const WAITS_YET: Readonly<Record<'buyer' | 'company' | 'sign' | 'museum', (who: string, nth: number) => string>> = {
  buyer: (who, nth) => `${nth ? 'The shipping man' : 'The rancher'} still asks for ${who}`,
  company: (who, nth) => `${nth ? 'The twins still ask' : 'The small zoo still asks'} for ${who}`,
  sign: (who) => `The two still ask for ${who}’s sign`,
  museum: (who) => `The museum still asks for the statue of ${who}`,
}
/** "On to next month" with a yes pressed once and not again. */
export const STILL_ASKS = 'They still wait for a yes or a no.'
/** The assistant, as the month goes out over an offer he has hardly had before him (day-6, D267: "do not let a cheap offer pass unread"). */
export const OFFER_GOES = 'Somebody still waits for a yes or a no, till tonight.'
/** Under the price of what goes for half of it, in the list. */
export const SALE_TILL = 'this month'
/** The advisor, at the first of DinoTopia's animals. */
export const SALE_FIRST = (animal: string): string => `DinoTopia sells a ${animal} at half price this month: see the list.`
/** The advisor, at each of DinoTopia's animals after the first: the one that goes for half its price now. */
export const SALE_SAYS = (animal: string): string => `DinoTopia has a ${animal} left, at half price this month.`
/** The lobbyists, by their name: as they are paid (day-1: "a bit flat for ten million"), and their answer, which is the owner's own line (`says`) and which three players did not know was about them. */
export const LOBBY_SAYS = {
  paid: 'The lobbyists have the ten million, and answer in a month.',
  from: 'From the lobbyists',
  answer: (says: string): string => `“${says}”. They lost, so the zoo still has to close.`,
} as const
/** A month passed with one click (R329): the button, while it goes by, and what it brought. */
/** The row the cards are folded to while something is in his hand (D311): whose they are. */
export const FOLDED = { who: (from: readonly string[]): string => (from.length > 2 ? `${from[0]!}, and ${from.length - 1} more` : from.join(', and ').replace(/, and (An?|The|Two|Somebody)\b/g, (s) => s.toLowerCase())), when: 'When your hands are free.' } as const
export const PASS = { button: 'On to next month', brought: (guests: number, month: number): string => `and ${count(guests, 'guest')} in month ${month}` } as const

/** A letter that lies there, not opened (R308): on the strip. */
export const SEALED = {
  says: 'A letter: it asks nothing until you open it.',
  open: 'Open',
} as const
/** A morning that brings no letter, once the zoo's last ask is met: the strip, with the best day there has been. */
export const NO_LETTER = {
  from: 'No letter today',
  best: (guests: number): string => `Our best day: ${guests} guests.`,
} as const
/** The strip while no party asks. */
export const RUN_STRIP = {
  today: 'today',
  /** The closing year: whose strip it is, and what the year is for (two players of 2026-12-22 asked "Keep earning for what?"). */
  closed: 'Closing within the year',
  closing: (animals: number): string => (animals === 0 ? 'The money goes with us.' : `${count(animals, 'animal')}, all that is theirs, and the money go with us.`),
} as const

/** The next of the day's bills, under the clock before it goes (R327; zoo-3: "every morning at 08:00 -$200k, I think it is food. No one said"). */
export const BILL_NEXT = {
  is: (hour: number, rides: boolean): string => `${String(hour).padStart(2, '0')}:00 food, wages${rides ? ', rides' : ''}`,
  /** Their own row, so that whoever wants money back finds it (R373). */
  fences: (hour: number): string => `${String(hour).padStart(2, '0')}:00 electric fences`,
  fencesWhy: 'Each electric fence costs this daily; its animal’s card takes it down.',
  m: (m: number): string => `−${sum(m)}`,
  why: 'Keepers’ yards, food, the vet for hungry animals, and rides.',
  /** While an ask runs on money lent, or on a day late: what goes, and when. */
  loan: (day: number): string => `Loan, if missed on day ${day}`,
  late: 'For the day late, if met',
} as const
/** On the letter that brings the keepers: what their first lanes cost comes out of its money, not the purse (R327). */
export const LANES_PAID = (m: number, ofM: number, seen: string): string => `${sum(m)} of our ${sum(ofM)} went into keepers’ lanes${seen ? `, one in sight of ${seen}’s guests` : ''}.`
/** Before that letter is opened, while the lanes that come with it stand on the ground in chalk: what they take and what they spoil. */
export const LANES_COME = (m: number, seen: string, cuts: string | null): string =>
  (seen || cuts ? `This letter lays the brown lanes, one ${seen ? `in sight of ${seen}’s guests` : `through ${cuts}`}.` : `This letter brings keepers and their brown lanes, for ${sum(m)}.`)

/** A stamp's few words under it, on the note that comes with it. */
export const STAMP_UNDER: Readonly<Record<'met' | 'late' | 'bridge' | 'missed', (day: number, needs: number, paysM: number) => string>> = {
  met: (_day, _needs, paysM) => (paysM > 0 ? `${sum(paysM)} comes with the next post.` : ''),
  late: (_day, needs) => `Tomorrow ${needs} will do, for $${NEAR_MISS.feeM}M.`,
  bridge: (day, _needs, paysM) => `$${BRIDGE.loanM}M lent till day ${day}; met by then, it pays ${sum(paysM)}.`,
  missed: (_day, _needs, paysM) => `They take $${BRIDGE.loanM}M back and pay ${sum(paysM)}.`,
}

/** A fence that held (R332): said aloud as it does, and by THREAT for the rest of that day. */
export const FENCE_HELD = (name: string): string => `${name} went for the fence, and it held.`
export const HELD_AT = (name: string, at: string): string => `${name} went for the fence at ${at}, and it held.`
export const HELD_TODAY = (name: string, at: string): string => HELD_AT(name, at)

/** On a letter: what its party pays, and when. */
export const PAYS = (m: number): string => `+${sum(m)} when met`

/** After the Ministry's news, of land bought in the last days before it. */
/** Nothing is sold: what was paid for land in the last days comes back, and the land stays (rounds.ts landBackM). "They sold my yellow strip behind my back, then 'that sale was not through yet'" (day-7, D332): one thing, said once and as it is. */
export const LAND_BACK = (m: number): string => `We got ${sum(m)} back for the land next door, and keep it.`
/** The lab clicked: where they come from, and what to do about it (day-2 hoped to hatch something there, and had a line of text). */
export const LAB_CLICKED = 'They all hatch in here: choose the next one on the left.'

/** Money that came with the post, beside the purse for a while: the sum, and whose. */
export const WITH_THE_POST = {
  land: (m: number) => ({ m: `+${sum(m)}`, for: 'back: what the land cost us' }),
  party: (from: string, m: number) => ({ m: `+${sum(m)}`, for: `from ${from.charAt(0).toLowerCase()}${from.slice(1)}` }),
} as const

/** What was just sold, and taken back (D68). */
/** One he made something of goes (R391): said as its van comes; and the card of the place it leaves. */
export const FETCHED = (name: string, to: GoneTo): string => `${name} goes to live ${livesNow(to)}.`
export const PLACE = {
  of: (name: string): string => `${name}’s place`,
  says: (name: string, to: GoneTo | null): string => `${name} lives ${to ? livesNow(to) : 'somewhere else'} now.`,
  /** The sign that came down with the van (D341): one press has it up again, and one more down. */
  signUp: 'Hang its sign up again',
  signDown: 'Take its sign down',
  up: 'Take the place up',
  sure: 'Sure? It turns to grass',
} as const
export const SOLD = {
  says: (name: string, m: string): string => `${name} is sold, for ${m}.`,
  house: 'The house',
  back: 'Take it back',
  until: (key: string): string => `Until the day is over, also with ${key}.`,
  again: (name: string): string => `${name} is back, as it was.`,
  taken: (name: string): string => `${name} has no room any more: something else stands there now.`,
  cash: (name: string, m: string): string => `To have ${name} back costs ${m}.`,
} as const

/** What a thing on the plan means, said while it is pointed at (three pictures nobody could read, 2026-12-22). */
export const POINTED = {
  lab: 'The lab, from which the zoo is run.',
  /** A square crossed out in red ("never understood": day-2, by the lab). */
  crossed: (pen: string, by: Screen | null): string => `Guests at ${pen}’s rail can see this: ${by ? `${SCREENS[by]} would hide it` : 'turn or move its pen'}.`,
  /** The crossed eye over a guest who has been at a rail. */
  works: (pen: string, by: Screen | null): string => `At ${pen}’s rail they saw our lanes and yards${by ? `: ${SCREENS[by]} would hide them` : ''}.`,
  tower: (sees: string): string => `This tower earns less than it could. ${sees}`,
  thoughts: {
    lovely: 'They liked what they saw.',
    hungry: 'The animal is hungry and stays at the back.',
    works: 'All they saw was lanes and yards.',
    same: 'They have seen one of these already.',
    far: 'Too far to walk: they turned back.',
    full: 'No room at the rail: they gave up.',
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
  again: 'Press again to give it.',
 pause: 'Pause (Space)', paused: 'Paused', speeds: ['Play (1)', 'Faster (2)', 'Fastest (3)'], day: (n: number): string => `Day ${n}`, monthOf: (n: number): string => `Month ${n}` } as const

/** The day's money, under the cash. */
export const TODAY_MONEY = (inM: number, outM: number): string => `Today +$${inM.toFixed(1)}M${outM >= 0.05 ? ` −$${outM.toFixed(1)}M` : ''}`

/** The advisor, once each: what the clock changes for a player, when they first meet it. */
export const RUN_FIRST = {
  /** The purse under nothing (day-1 waited for something bad to come of it): what it stops, and what ends it. */
  debt: 'We are in debt, and can build nothing until guests repay it.',
  heart: 'A heart over a guest: they liked what they saw.',
  click: 'Click a guest, a pen or a path to hear what they think.',
  /** R387: once, where he first needs it (src/game/builder/slides.ts). */
  slide: 'Slide the map with the arrow keys, or pull it with the mouse.',
} as const

/** The first screen's Continue card for a run saved on this clock. */
export const WHERE_RUN = {
  zoo: (day: number, animals: number): string => `The zoo, day ${day}, with ${count(animals, 'animal')}`,
  /** In the closing year the clock counts months, and so does this. */
  closing: (month: number, animals: number): string => `The zoo, month ${month} of its last year, with ${count(animals, 'animal')}`,
  guests: (n: number): string => `${count(n, 'guest')} yesterday`,
} as const
