/**
 * The running zoo's words (R245 to R247), each a table of the values the core names. Few, and plain: what a guest
 * thinks is what a guest would say; what a pen or a path lacks names the thing and nothing else.
 */
import { KEY } from './keyNames.ts'
import { BRIDGE, FB_FENCE, NEAR_MISS, type Tag } from '../data/frontBack.ts'
import { MOVE_CLOCK } from '../data/theMove.ts'
import type { GoneTo } from '../frontback/left.ts'
import type { Need } from '../frontback/players.ts'
import { livesNow } from './givenWords.ts'
import { ANY_TIME, HURT } from './outWords.ts'
import type { Brought } from '../areas/hunt.ts'
import { broughtHome } from './crewWords.ts'
import type { EscapeResult } from '../control/result.ts'
import type { Fate } from '../control/state.ts'
import { dateOf, monthNamed } from '../running/clock.ts'
import type { Restless } from '../running/unrest.ts'
import type { GaveUp, Offer, Thought } from '../running/state.ts'
import type { SceneryKind } from '../data/scenery.ts'
import { SCENE_NAME } from './fbWords.ts'
import { PIECE_NAME, SCREENS } from './gardenWords.ts'
import { NO_WHY } from './refusals.ts'
import type { Screen } from '../frontback/screen.ts'
import type { Doing, HoldsBack } from './runView.ts'

const count = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`
/** $M in the words of the advisor and the letters: "$26M", "$7.8M", and under one "$150K", as the control screen counts it. */
const sum = (m: number): string => (m < 0.995 ? `$${Math.round(m * 100) * 10}K` : `$${Number.isInteger(Math.round(m * 10) / 10) ? m.toFixed(0) : m.toFixed(1)}M`)

/** A name as typed, written as names are: the signs print capitals, and "daisybel is home" read as a slip (hand play, 2026-12-22). */
export const asName = (typed: string): string => { const s = typed.trim(); return s === s.toLowerCase() || s === s.toUpperCase() ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s }

/** "Rook", "Rook and Tansy", "Rook, Tansy and 3 more". */
export const namesOf = (names: readonly string[]): string =>
  names.length <= 1 ? (names[0] ?? '') : names.length === 2 ? `${names[0]} and ${names[1]}` : `${names[0]}, ${names[1]} and ${names.length - 2} more`

/** The one thing that made today what it is, beside the sign of better or worse. */
/** The owner, 2026-12-27: "it gains a tag 'Maneater / Maneater x <number of people it's killed>' and a very high danger rating". On its card, on its sign and on the control screen. */
export const MANEATER_TAG = (people: number): string => (people > 1 ? `Maneater x ${people}` : 'Maneater')
export const MANEATER_DANGER = 'Danger: very high'
/** What keeps them away, as one thing with a name and a size (weight.ts): who killed how many, and the share that stays at home for it today; or that it was the big night (far-8, D273: "nobody ever tells me what Sorrel did or who was hurt"). */
export const TALK_OF = (t: { readonly name: string; readonly hurt?: number; readonly night?: true }, away?: number): string =>
  t.night ? `Guests fear ${t.name} since that night` : t.hurt ? `${t.name} killed ${t.hurt === 1 ? '1 guest' : `${t.hurt} guests`}${away !== undefined && away >= 0.01 ? `: ${Math.round(away * 100)}% stay at home` : ''}` : WHY_LINE.hurt(t.name)
/** What a good end of an escape brings, for as long as it does (weight.ts): looked for in the guests' window by a player who had got both back with nobody hurt (2026-12-31). `more`: the share it is now. */
export const TOLD_OF = (name: string, more: number): string | null => (more >= 0.005 ? `They talk about ${name}: +${Math.round(more * 100)}% guests` : null)
/** Only what keeps people away: what brings more of them stands nowhere as a reason ("Daisy is new" was read as why not more come, a54 of the fifteen jobs, 2026-12-29). */
export const WHY_LINE: Readonly<Record<HoldsBack, (pen: string) => string>> = {
  hungry: (p) => `${p} is hungry`,
  works: (p) => `${p}: staff areas in view`,
  gone: (p) => `${p} is gone`,
  /** The way, not the pen: she may stand beside the gate with the walk going round (co-new-2). */
  far: (p) => `The path to ${p} is too long`,
  full: (p) => `${p} has too many guests`,
  cabins: (p) => `${p} is full`,
  trains: (p) => `${p} is full`,
  shut: (p) => `${p} could not be visited`,
  hurt: (p) => `They talk about ${p} and the dead`,
}

/** Why fewer come each month, once the island is named and the zoo stays on. */
export const LEAVING = 'The zoo is closing soon'
/** Why the closing year is worth playing: on its notice, and the advisor's line through its first month. The packing list has all of it by name. */
export const CLOSING_LINE = 'You keep your animals, pen styles, statues, garden and money.'
/** The closing year after that, when nothing presses. */
export const PACK_READY = 'You can leave at any time.'
/** The packing list, opened from the strip. */
export const PACK_WORDS = {
  /** The button that opens it as well. */
  title: 'What you keep',
  /** The small crate at the end of a row: a click paints it the next colour. */
  paint: 'Crate color',
  sale: (animal: string): string => `DinoTopia’s ${animal}, half price`,
  /** `early`: the assistant has found no island yet, and nothing speaks of one. */
  saleDoes: (early: boolean): string => (early ? 'Goes straight into a crate.' : 'Goes straight to the island.'),
  take: (m: string): string => `Buy ${m}`,
  /** A coaster: what the money does now, and what the same costs from its blueprint afterwards. */
  shipDoes: (later: string, early: boolean): string => `Building it ${early ? 'again after the move' : 'on the island'}: ${later}, or free if packed.`,
  ship: (m: string): string => `Pack it ${m}`,
  shipped: 'packed',
  rest: (gondola: string | null, garden: boolean): string => `Also: pen styles${gondola ? `${garden ? ',' : ' and'} the cabins of ${gondola}` : ''}${garden ? ' and the garden' : ''}.`,
} as const

/** Asked once before he goes (day-3, D80): what stays behind, and that nothing is done by the first of two clicks. */
export const LEAVE = {
  stays: 'Left behind',
  nothing: 'You keep the animals and their pen styles',
  comes: 'Comes along, free to rebuild.',
  /** `early`: what stays of the ground is said with the gate's own words. */
  rest: ({ statues, garden, early }: { readonly statues: boolean; readonly garden: boolean; readonly early: boolean }): string => [...(statues || garden ? [`Your ${[...(statues ? ['statues'] : []), ...(garden ? ['garden'] : [])].join(' and ')} ${statues ? 'come' : 'comes'} along.`] : []), ...(early ? [] : ['Buildings and paths stay here.'])].join(' '),
  stay: 'Not yet',
} as const

/** What a guest thinks: what is wrong, and beside that some dozen lines in the whole zoo, each of an animal or of what stands by the walk (2026-12-28). */
export const GUEST_SAYS = {
  came: (pen: string): string => `We came to see ${pen}.`,
  /** Who came for a Maneater and nothing else (R451), on the way to it and at its rail. */
  thrill: (pen: string): string => `Is ${pen} the maneater?`,
  next: (pen: string): string => `${pen} next!`,
  lovely: (pen: string): string => `Look at ${pen}!`,
  hungry: (pen: string): string => `${pen} looks hungry.`,
  works: 'You can see the staff areas from here.',
  same: (kind: string): string => `Another ${kind}?`,
  waiting: (pen: string): string => `Still waiting to see ${pen}.`,
  far: (pen: string): string => `${pen} is too far to walk.`,
  full: (pen: string): string => `Too crowded at ${pen}.`,
  shut: (pen: string): string => (pen ? `Closed? We came for ${pen}.` : 'What we came for is gone.'),
  scared: 'It’s out! Run!',
  home: 'Going home.',
} as const

/** What takes more people, after "no room": said only where it can be had. */
export const ROOM_HELPS = {
  tower: 'Add a viewing tower.',
  cabins: 'Add cabins.',
  trains: 'Add a train.',
} as const
/** What sent guests away, with how many. */
export const HELD_BY: Readonly<Record<GaveUp, (n: number) => string>> = {
  far: (n) => `${count(n, 'guest')} turned back: too far to walk.`,
  full: (n) => `${count(n, 'guest')} gave up: too crowded.`,
  shut: (n) => `${count(n, 'guest')} gave up: pen was closed.`,
}

/** On a pen's card, while a party is to come that would not see all it comes for there (running/further.ts missingAt). */
export const VISIT_LACKS = (what: string): string => `Missing for the visit: ${what}.`
/** What a pen's card says of its month. */
export const PEN_SAYS = {
  /** First on the card of every animal, always. */
  fed: 'Fed',
  /** How many there are now the bar says, beside its goal: said here as well it was another number by a moment (2026-12-31). `add`: those he has draw fewer than that. It is no fault of his, and what helps stands with it: three first players lost five to nine clicks looking for a way to feed it (2026-12-30). */
  notYet: (guests: number, add: boolean): string => `Not fed yet: keepers come at ${guests} guests.${add ? ' Add an animal.' : ''}`,
  tooFar: (yards: boolean): string => (yards ? 'Not fed: too far from the keeper yard. Build another.' : 'Not fed: build a keeper yard.'),
  /** `long`: a staff path comes to its hut, and is too long for it (2026-12-31: "the track runs right up to the hut, feeds the neighbour and not him, and nobody says why"). */
  dig: (long: boolean, m: number): string => `Not fed: ${long ? 'staff path too long' : 'no staff path'}. Lay a tunnel, $${m.toFixed(1)}M.`,
  shutIn: 'Not fed: no room for a keeper yard near it. Move it.',
  noPath: 'Not fed: no path to its front. Move it.',
  shut: 'Closed briefly after the escape.',
  filmed: 'Closed to guests this month.',
  path: 'No path to its front. Move it.',
  down: 'Keepers will repair its fence.',
  downHungry: 'Fence not repaired: keepers cannot reach it.',
  downUnseen: 'Fence not repaired: no path to its front.',
  /** `by`: what would hide them there with its price, or null where nothing would; `digs`: the tunnels that take them out of sight. Moving is the advice only where neither can be (jobs-4, 2026-12-30), and where a move helps (`moves`): else nothing is. */
  eye: (by: { readonly says: string; readonly priceM: number } | null, digs: { readonly ids: readonly number[]; readonly priceM: number } | null, moves = true): string => !by && !digs && !moves ? 'Staff areas in view.' : `Staff areas in view: ${by ? `put ${by.says} between, ${by.priceM < 5e-4 ? 'free' : sum(by.priceM)}` : digs ? `lay ${digs.ids.length === 1 ? 'a tunnel' : `${digs.ids.length} tunnels`}, $${digs.priceM.toFixed(1)}M` : 'move the pen'}.`,
  same: (kind: string, share: number): string => `Another ${kind}: ${Math.round(share * 100)}% as many guests.`,
  starLater: '★★★ after the second goal',
} as const

/** What an animal is about, on its card (R270): what one sees it do is not said, only what may cost him something. */
export const DOING_SAYS: Readonly<Partial<Record<Doing, string>>> = {
  gazes: 'Restless',
  tries: 'Attacking the fence!',
}

/** What one of those at its pen says, by what the animal is about. */
export const RAIL_SAYS: Readonly<Partial<Record<Doing, string>>> = {
  shows: 'It looked right at me!',
  rests: 'Is it asleep?',
  sleeps: 'Is it asleep?',
}

/** The first star of the first animal, once: what it is for, and that there are two more (three players did not know what a letter was). */
export const FIRST_STAR_IS = (pen: string): string => `${pen}’s first star. More stars bring more guests.`

/** The animal's card: its window, the people now at its rail, and the fence that can be bought for it. */
/** How keepers come to a pen, and the walk round it: on the plates by the hand (their pictures say it, this is for who rests on one) and on the button of a pen that stands. */
export const WAY_NAMES = { tunnel: 'Tunnel', back: 'Staff path', round: 'Walk all round' } as const
/** The walk round a pen by how far it goes (core/frontback/ways.ts roundSides), before he pays and after it. */
export const ROUND_SAYS = (sides: 3 | 'all' = 'all'): string => (sides === 'all' ? WAY_NAMES.round : `Walk on ${sides} sides`)
export const CARD_WORDS = {
  closer: 'Closer',
  unpaint: 'Original color',
  /** The card's two leaves: this and PEN_WORDS.open. */
  itself: 'Animal',
  colour: 'Color',
  fence: 'Electric fence',
  /** Said where it is bought, and true to the rule (running/unrest.ts stirsAt): two strangers paid for it again and again, and saw the very animal get out. */
  fenceDoes: `${sum(FB_FENCE.electric.dayM)} a month. Holds fed animals, but not in a storm.`,
  /** Beside its price where it would do no more than the wire does. */
  wireDoes: (kind: string): string => `Wire holds a fed ${kind}`,
  crate: 'Move to another zone', here: 'Move within this zone',
  /** Of its price: the ways to its new pen come to it. "$1.0M" stood here and "$1.2M" on the next button (2026-12-29). */
  from: (m: string): string => `from ${m}`,
  /** It is in the hand at the press, and no more in a crate at once (2026-12-29). */
  /** R425: one that runs on a range, off it and into the hand. */
  home: 'Move',
  homeDoes: 'To a pen or another field.',
  /** R376: shade, post, rack and pool set at once, once he has furnished two rails by hand. */
  furnish: 'Furnish the pen',
  /** Under the pointer; how many come for it stands on the button. */
  furnishDoes: (what: string): string => `${what.charAt(0).toUpperCase()}${what.slice(1)}.`,
  unfence: 'Remove it?',
  /** Under the price of an animal whose fence was paid for, and before what is said of its move (breeds-2: $3M gone without a word). */
  withFence: 'Fence included',
} as const

/**
 * Beside what is in hand, before the click (R259): what the click costs in all, what it brings a day, whether a keeper gets
 * there and what guests would see.
 */
/** Under a walk or a tunnel he lays or takes up himself. */
export const LAY_SAYS = {
  round: (names: string, guests: number): string => `${WAY_NAMES.round}: ${names}${guests > 0 ? `, +${guests} guests` : ''}`,
  unfed: (names: string): string => `Leaves ${names} unfed.`,
  /** jobs-4, 2026-12-30 (c 71, c 74): "$2.0M" for a path beside the yard where it was $200K elsewhere, and no word why. */
  bridge: (m?: string): string => `Bridge over a staff path${m === undefined ? '' : `: ${m}`}`,
  over: (m: string): string => `Over a staff path: ${m}`,
  /** Of a pull along what is walk already. */
  lies: 'A path is here already.',
} as const
export const HAND_SAYS = {
  /** What it is stands before its price, whatever is in the hand (jobs-4, 2026-12-30: "$300K" alone was taken for the way to a yard). */
  costs: (name: string, m: number): string => `${name} $${m.toFixed(1)}M`,
  // Under a million in thousands: "+$0.0M a day" on a rock or a fountain read as nothing (zoo-1, zoo-2). In words: of "$200K, +$90K a day" nobody could say whether it cost or brought (day-5, D179).
  brings: (m: number): string => (m < 0 ? `you earn ${sum(-m)} less a month` : `earns ${sum(m)} a month`),
  /** Of a price, what of it is not for the thing itself: "from $6.0M", and $9.0M at its best place, and no word for what the rest was (a newcomer, 2026-12-31). */
  includes: (m: number, what: string): string => `Includes ${sum(m)} for ${what}`,
  /** What it costs by the month, and what the month then comes to in all, where that is another sum: "-$0.1M a month" in the hand, "$0.5M a month" on its card (the same). */
  monthly: (costsM: number, inAllM: number | null): string => `Costs ${sum(costsM)} a month${inAllM === null ? '' : `, ${inAllM < 0 ? '−' : '+'}${sum(Math.abs(inAllM))} in all`}`,
  /** The same while the purse is short of it. */
  would: (m: number): string => (m < 0 ? `You would earn ${sum(-m)} less a month here.` : `Would earn ${sum(m)} a month here.`),
  /** With the first animal in the hand, before it is paid for. */
  first: (guests: number): string => `Keepers come at ${guests} guests.`,
  /** What is wrong, and by that what mends it: the light ground is what the keepers reach. Word for word from jobs-4, J 5, 2026-12-30. */
  hungry: 'Hungry here: too far from a keeper yard.',
  /** Where a yard would have to stand for it to be fed just here (yardSpot.ts, D314): marked in blue. */
  yardHere: (m: number): string => `A keeper yard on the blue squares feeds it here: $${m.toFixed(1)}M.`,
  yardThere: (m: number): string => `Needs a keeper yard on the blue squares: $${m.toFixed(1)}M.`,
  /** The red lines on the ground are named with it (stranger I lost about 15 minutes over them; N read them as lane crosses). */
  works: 'Guests would see staff areas (red): ★★ at most.',
  /** Where no turn helps: what does. And what it costs, for a best place beside a yard was praised without a word of it (2026-12-31). */
  worksAll: 'Staff areas within 3 squares: ★★ at most.',
  /** Turned by the player so, and another way would do. */
  get turnFed() { return `Keepers cannot reach it: turn it (${KEY.turn}).` },
  get turnClear() { return `Guests would see staff areas: turn it (${KEY.turn}).` },
  /** Set down beside a coaster that runs: how long its fence holds it there, and how long it would without the trains (running/unrest.ts disturbedAt). */
  trains: (months: number, calm: number): string => `Trains disturb it here: may escape ${whenSays(months)}, else ${calm === Infinity ? 'never' : whenSays(calm)}.`,
  again: (animal: string, share: number): string => `Another ${animal} brings only ${Math.round(share * 100)}% as many guests.`,
  feeds: (names: string): string => `Feeds ${names}.`,
  /** A yard that feeds nobody it finds hungry: whom it is still too far from, or that nobody is; and what the gold ground round it is (yardReach.ts). */
  short: (name: string, steps: number, reach: number): string => `Too far from ${name}: ${steps} squares, limit ${reach}.`,
  noLane: (name: string): string => `No staff path can reach ${name} from here.`,
  allFed: 'Not needed yet: all animals are fed.',
  /** `house`: a staff building is in the hand; else it is a pen, and what they would see is the staff path to it. */
  spoils: (names: readonly string[], house: boolean): string => `${house ? 'In view' : 'Staff path in view'} of guests at ${names.slice(0, 2).map((n) => `${n}’s`).join(names.length === 2 ? ' and ' : ', ')}${names.length > 2 ? ` and ${names.length - 2} more` : ''} ${names.length > 1 ? 'pens' : 'pen'}`,
} as const

/** What a click takes up of his own planting, the kind there is most of first. */
const YOURS = (kinds: readonly SceneryKind[]): string => { const [a, b] = kinds.map((k) => `your ${PIECE_NAME[k].toLowerCase()}`); return b === undefined ? a! : kinds.length > 2 ? `${a}, ${b} and more` : `${a} and ${b}` }
/** One's own planting, by name. */
export const YOUR_PLANTS = YOURS
export const CUTS = {
  walk: (kinds: readonly SceneryKind[]): string => `Removes ${YOURS(kinds)}.`,
  lane: (kinds: readonly SceneryKind[]): string => `Removes ${YOURS(kinds)}.`,
  self: (kinds: readonly SceneryKind[]): string => `Removes ${YOURS(kinds)}.`,
} as const

/** An animal in hand over the pen of one of its own kind (day-2 wanted a friend for Bramble, and was never told). */
export const ONE_A_PEN = 'One animal per pen.'

/** On the mark that points to the gold squares while they are off the page: a click goes there. `m`: what it costs there. */
export const BEST_PLACE = (m: string | null = null): string => `Best place${m === null ? '' : ` ${m}`}`
/** The gold steps back (R407): the assistant, once, and what stands on his button from then on. */
export const OWN_WAY = {
  get says() { return `Hold ${KEY.ask} to see the best spot.` },
  where: 'Show best spot',
  which: 'Show best animal',
  /** Once he has been asked: from now on without being asked. */
  always: 'Always show',
} as const
/** The nearest ground that takes what is in hand (view/nearFit.ts). */
export const NEAR_FIT = {
  /** No colour in it: "on the gold squares", and those under the pen were white (player a of 2026-12-30). */
  at: (off: number): string => `Fits ${count(off, 'square')} away.`,
  none: NO_WHY.nowhere,
} as const
export const TOO_DEAR = (needM: number, haveM: number): string => {
  // "$11.5M with the way to it. We have $11.5M." (day-3)
  const few = needM.toFixed(1) === haveM.toFixed(1) ? 2 : 1
  return `Costs $${needM.toFixed(few)}M with paths, you have $${haveM.toFixed(few)}M.`
}

/** The ground a tower's kind is lit in (fbLook.ts TOWER_MARK_COLOUR), by name. */
const TOWER_GROUND: Readonly<Record<Tag, string>> = { hunter: 'orange', grazer: 'green', large: 'blue', colossal: 'violet', jurassic: 'yellow', cretaceous: 'pink' }
/**
 * Everything the zoo says of a themed tower (view/towerSays.ts): never but where some lit ground makes it, and then whose
 * platform, what it sees and what is missing (R328). An empty name is what is in hand. It is called a viewing tower, as the owner
 * also does, and what people see from it is said: "themed tower" and "three of a kind can be a tower" were understood by nobody (day-2, 2026-12-24).
 */
export const GUESTS_MORE = (n: number): string => `+${n} guests a month`
export const TOWER_WORDS = {
  here: (platform: string | null, tag: Tag, gain: number): string => `A viewing tower ${platform === null ? 'here' : `at ${platform}’s pen`} would see 3 ${SCENE_NAME[tag]}: ${GUESTS_MORE(gain)}.`,
  there: (tag: Tag): string => `Put it on the ${TOWER_GROUND[tag]} squares for a viewing tower: 3 ${SCENE_NAME[tag]} in view.`,
  next: (animal: string, tag: Tag): string => `Viewing tower: add a ${animal}, for 3 ${SCENE_NAME[tag]} in view.`,
  note: (tag: Tag): string => `New: viewing tower. Needs 3 different ${SCENE_NAME[tag]} in view.`,
  /** Only one he has named, painted or dressed could stand where it makes one: that is his to think of (day-4, D118). */
  noteBare: 'New: viewing tower. Needs, for example, 3 different predators in view.',
  /** Its round sign, pointed at (day-5, D183: a green leaf over Rook, "clicked three ways, nothing happens, not understood"). */
  sign: (pen: string, tag: Tag): string => `${pen}’s viewing tower: 3 ${SCENE_NAME[tag]} in view.`,
  noteUp: (pen: string): string => `New: viewing tower. Fits at ${pen}’s pen.`,
  moved: (name: string, tag: Tag, turned: boolean): string => `${turned ? 'Turn' : 'Move'} ${name} as shown for a viewing tower: 3 ${SCENE_NAME[tag]} in view.`,
} as const

/** What a path or the gate says. */
export const PATH_SAYS = {
  passed: (n: number, to: string): string => (to ? `${count(n, 'guest')} passed here this month, heading to ${to}.` : `${count(n, 'guest')} passed here this month.`),
  far: (n: number, pen: string): string => `${count(n, 'guest')} turned back this month: ${pen} is too far.`,
  gate: (inside: number): string => `Guests inside: ${inside}`,
} as const

/** The advisor's needs that spoke of the day's button, on a clock that runs. The rest are fbWords.ts's. */
export const RUN_NEED: Readonly<Partial<Record<Need['kind'], string>>> = {
  save: 'Save up for the next animal or plot.',
  open: 'Enough for this goal: just wait.',
}
/** Nothing more fits: land only while some is for sale (R328: nothing he says cannot be done). */
export const NO_ROOM = (landForSale: boolean): string => `No room left: move a pen or ${landForSale ? 'buy the plot next door' : 'sell one'}.`


/** The advisor, with a pen in hand where few could walk to it: the share who would turn back, and what answers it once there is one (`ride`: gondolas have come). */
export const LONG_WALK = (turnBack: number, ride = false): string => `${turnBack > 0.85 ? 'Too far for almost all guests' : `Too far for 1 in ${Math.max(2, Math.round(1 / turnBack))} guests`}${ride ? ': a gondola would help' : ''}.`

/** The advisor when the ask is not in reach and no click he knows would bring it: what would help or what costs most, else the draw. The ask itself stands on the strip. */
export const SHORT_DRAW = (draws: number, ask: number, why: string): string => (why ? `${why}.` : `Your animals bring ${draws} guests a month. Goal: ${ask}.`)
/** The same where the pens promise enough and fewer come: why, or nothing: the bar has how many. */
export const SHORT_COMES = (why: string): string => (why ? `${why}.` : '')
/** After it, the animal that would make it up (running/advice.ts). */
export const WOULD_BRING = (kind: string, gain: number): string => `Buy a ${kind}: +${gain} guests`

/** "Fig", "Fig and Juno". */
const both = (names: readonly string[]): string => names.join(' and ')

/**
 * The advisor as the chair turns back: what became of each animal, who died and what it cost (three strangers looked
 * for a stun's price in the day's sum). A lost one's pen stands empty.
 * `by`: whom the four brought home, by their names (R412, areas/hunt.ts). The owner, 2026-12-27, of one that killed in two separate escapes: "once the incident is resolved your advisor will straight up tell you
 * 'we had to put <dinosaur name> down'": then that, and nothing beside it. Facts and counts: no line of it praises him, and none scolds (the coordinating session's, 2026-12-27).
 * One that got away can be found again on the island, and in the `zoo` never.
 */
export const BACK_HOME = (r: EscapeResult, by: readonly Brought[] = [], zoo = false): string => {
  const down = r.animals.filter((a) => a.putDown).map((a) => a.name)
  if (down.length) return PUT_DOWN(both(down))
  // That nobody was hurt is what he wants to hear first, and stood nowhere once the card had gone (2026-12-30).
  const named = new Set(by.flatMap((b) => b.animals)), whole = r.killed + r.menHurt === 0 ? { killed: 0, hurt: 0 } : null
  const home = r.animals.filter((a) => a.fate !== 'dead' && a.fate !== 'gone' && !named.has(a.name)).map((a) => a.name)
  return [
    ...broughtHome(by),
    ...(home.length ? [`${both(home)} ${home.length > 1 ? 'are' : 'is'} home${whole ? `: ${HURT(whole)}` : ''}.`] : []),
    ...r.animals.filter((a) => a.fate === 'dead' || a.fate === 'gone').map((a) => `${a.name} ${a.fate === 'dead' ? 'died' : zoo ? 'escaped for good' : 'is missing'}.`),
    ...(r.killed ? [`${count(r.killed, 'guest')} died: fewer guests for months.`] : []),
    ...(r.menHurt ? [`${count(r.menHurt, 'guard', 'guards')} hurt.`] : []),
  ].join(' ')
}

/** In how many months, as THREAT says it. */
export const whenSays = (months: number): string => (months < 0.75 ? ANY_TIME : months < 1.5 ? 'in about a month' : months <= 11.5 ? `in about ${count(Math.round(months), 'month')}` : 'in over a year')
/** The owner's own words, 2026-12-27: "we had to put <dinosaur name> down". The adviser's, and he says nothing beside it. */
const PUT_DOWN = (who: string): string => `We had to put ${who} down.`
/** The same to be said aloud once, in the two rows of the bar: who, why where it is hunger, and what holds it. */
export const THREAT_ALOUD = {
  hungry: (p: readonly string[]): string => `${both(p)} ${p.length > 1 ? 'are' : 'is'} hungry and may escape: build a keeper yard${p.length > 1 ? '' : ' nearby'}.`,
  /** Of two, whose names leave no room for the fence. */
  fence: (p: readonly string[]): string => `${both(p)} may escape soon. Click the shield ${p.length > 1 ? 'to stop them' : 'for a stronger fence'}.`,
  /** Of the first of all, and in a storm: no fence stops them, and the shield's window says what does. */
  soon: (p: readonly string[]): string => `${both(p)} may escape soon.`,
} as const
/** A storm that is told, aloud once (running/storm.ts); the island's names the zone (areasWords.ts STORM_WARNS). */
export const STORM_ALOUD = 'Storm coming. Click the shield.'
/** The shield in its own few words: the advisor's once, on the first day it stands there. */
export const THREAT_IS = 'Click the shield to see which animals may escape.'

/** $M as a button says it, with its sign. */
const signed = (m: number): string => `${m < 0 ? '−' : '+'}$${Math.abs(m).toFixed(1)}M`

const ALONE_WITH = (from: string, who: string, self = 'itself'): string => `${from} wants ${who}’s pen to ${self} for a month. More guests after that.`
/**
 * What the closing year asks each month (R269, R329): who asks for what of an animal and why, what taking it does, and the two
 * buttons. `who`: its name; `animal`: its kind; `nth`: how many of this kind asked before, so that it is somebody else the
 * second time; `sure`: what the first button asks before it does what cannot be undone.
 */
export const OFFER_SAYS: Readonly<Record<Offer['kind'], (o: { readonly who: string; readonly m: number; readonly nth: number }) => { readonly says: string; readonly yes: string; readonly sure?: string; readonly no: string }>> = {
  buyer: ({ who, m, nth }) => ({
    says: nth ? `A shipping man wants to buy ${who}.` : `A rancher wants to buy ${who}.`,
    yes: `Sell ${who} ${signed(m)}`, sure: `Sell ${who}?`, no: `Keep ${who}`,
  }),
  company: ({ who, m, nth }) => ({
    says: `${nth ? 'A farm park' : 'A small zoo'} wants to buy ${who}.`,
    yes: `Sell ${who} ${signed(m)}`, sure: `Sell ${who}?`, no: `Keep ${who}`,
  }),
  sign: ({ who, m }) => ({ says: `Two fans want to buy the sign on ${who}’s pen.`, yes: `Sell ${signed(m)}`, no: 'Keep it' }),
  museum: ({ who, m }) => ({ says: `The town museum wants to buy ${who}’s statue.`, yes: `Sell ${signed(m)}`, no: 'Keep it' }),
  // How many more come after it stands on the button (runView.ts visitBrings): the class pays nothing else, and nobody could weigh it (17, 18 of the strangers' pictures, 2026-12-29).
  film: ({ who, m, nth }) => ({ says: ALONE_WITH(nth ? 'A band' : 'A film crew', who), yes: `Yes ${signed(m)}`, no: 'No' }),
  class: ({ who, nth }) => ({ says: nth ? ALONE_WITH('An old couple', who, 'themselves') : ALONE_WITH('A school class', who), yes: 'Yes', no: 'No' }),
  camp: ({ who, m, nth }) => ({ says: `${nth ? 'A choir' : 'A youth camp'} wants to sing at ${who}’s pen: all animals may escape sooner.`, yes: `Yes ${signed(m)}`, no: 'No' }),
}
/** A gift that was promised, on the same card till the month is out, with the one button that takes it back; and the assistant as it has been fetched (D199). */
export const GIFT_SAYS: Readonly<Record<'sign' | 'museum', { readonly promised: (who: string) => string; readonly fetched: (who: string, m: number) => string }>> = {
  sign: { promised: (who) => `Sold: ${who}’s sign goes at month’s end.`, fetched: (who, m) => `${who}’s sign was picked up: +${sum(m)}.` },
  museum: { promised: (who) => `Sold: ${who}’s statue goes at month’s end.`, fetched: (who, m) => `The museum picked up ${who}’s statue: +${sum(m)}.` },
}
export const GIFT_BACK = 'Keep it after all'
/** Whoever asked in a month gone by and waits yet, on a small button under the purse. */
export const WAITS_YET: Readonly<Record<'buyer' | 'company' | 'sign' | 'museum', (who: string, nth: number) => string>> = {
  buyer: (who, nth) => `${nth ? 'The shipping man' : 'The rancher'} still asks for ${who}`,
  company: (who, nth) => `${nth ? 'The twins still ask' : 'The small zoo still asks'} for ${who}`,
  sign: (who) => `The two still ask for ${who}’s sign`,
  museum: (who) => `The museum still asks for the statue of ${who}`,
}
/** Under the price of what goes for half of it, in the list. */
export const SALE_TILL = 'this month'
/** The advisor, at each of DinoTopia's animals: the one that goes for half its price now. */
export const SALE_SAYS = (animal: string): string => `DinoTopia sells a ${animal} at half price this month.`
/** The lobbyists, by their name: as they are paid (day-1: "a bit flat for ten million"), and their answer, which is the owner's own line (`says`) and which three players did not know was about them. */
export const LOBBY_SAYS = {
  paid: 'The lobbyists answer in a month.',
  from: 'The lobbyists',
  answer: (says: string): string => `“${says}”. The lobbyists failed: the zoo must close.`,
} as const
/** A month passed with one click (R329): the button, while it goes by, and what it brought. */
/** The row the cards are folded to while something is in his hand (D311): whose they are. */
export const FOLDED = { who: (from: readonly string[]): string => (from.length > 2 ? `${from[0]!}, and ${from.length - 1} more` : from.join(', and ').replace(/, and (An?|The|Two|Somebody)\b/g, (s) => s.toLowerCase())), when: 'When your hands are free.' } as const
export const PASS = { button: 'Skip to next month', brought: (month: number): string => `in ${monthNamed(month)}` } as const

/** A letter that lies there, not opened (R308): on the strip. */
export const SEALED = {
  /** `months`: until it opens by itself (rounds.ts). `last`: it is the Ministry's, which has no goal in it and closes the zoo: as one more goal it was left shut for three to five months of "No goals" (2027-01-01). */
  says: (months: number, last: boolean): string => `${last ? `Open it, and the zoo’s last ${MOVE_CLOCK.months} months begin. It opens` : 'Its goal starts when you open it, or'} by itself in ${count(Math.max(1, months), 'month')}.`,
  open: 'Open',
} as const
/** The strip while no party asks. */
export const RUN_STRIP = {
  closing: (animals: number): string => (animals === 0 ? 'You keep the money.' : `You keep your ${count(animals, 'animal')} and the money.`),
} as const

/** What a month costs, under the clock (R327; zoo-3: "every morning at 08:00 -$200k, I think it is food. No one said"). */
export const BILL_NEXT = {
  is: (keepers: boolean, rides: boolean): string => `${keepers ? `Bills${rides ? ', rides' : ''}` : 'Rides'} a month`,
  /** Their own row, so that whoever wants money back finds it (R373). */
  fences: 'Fences a month',
  fencesWhy: 'An animal’s card removes its fence.',
  m: (m: number): string => `−${sum(m)}`,
  why: 'Keepers’ yards, food, the vet for hungry animals, and rides.',
  /** While an ask runs on money lent, or a month late: what goes, and when. */
  loan: (month: number): string => `Repay if goal missed by the end of ${monthNamed(month)}`,
  late: 'Late fee if goal reached',
} as const
/** Before the letter that brings the keepers is opened, while the staff paths that come with it stand on the ground in chalk: what they spoil and what they take. Their price comes off its money, not the purse (R327). */
export const LANES_COME = (seen: string, cuts: string | null): string =>
  `Open the letter: keepers come. ${seen ? `Their path spoils ${seen}’s view.` : cuts ? `Their path removes ${cuts}.` : 'Staff paths go on the brown squares.'}`

/** A stamp's few words under it, on the note that comes with it. */
export const STAMP_UNDER: Readonly<Record<'met' | 'late' | 'bridge' | 'missed', (month: number, needs: number, paysM: number) => string>> = {
  // True whenever it is read: it lies there for months after the money came (a32, a36 of the fifteen jobs, 2026-12-29).
  met: (_month, _needs, paysM) => (paysM > 0 ? `${sum(paysM)}, paid half a month later.` : ''),
  late: (month, needs) => `Reach ${needs} guests by the end of ${monthNamed(month)}. Late fee: $${NEAR_MISS.feeM}M.`,
  // By when, and for how much, stands in the goal's own letter.
  bridge: () => `Goal missed: $${BRIDGE.loanM}M and ${BRIDGE.days} more months. Miss it again and you repay the $${BRIDGE.loanM}M.`,
  missed: (_month, _needs, paysM) => `You repay $${BRIDGE.loanM}M and get ${sum(paysM)}.`,
}

/** On a letter: what its party pays, and when. */
export const PAYS = (m: number): string => `+${sum(m)}`

/** The lab clicked: where they come from, and what to do about it (day-2 hoped to hatch something there, and had a line of text). */
export const LAB_CLICKED = 'Buy new animals under Animals.'

/** Money that came with the post, beside the purse for a while: the sum, and whose. */
/** Nothing is sold: what was paid for land in the last days comes back, and the land stays (rounds.ts landBackM). "They sold my yellow strip behind my back, then 'that sale was not through yet'" (day-7, D332): said once, beside the money. */
export const WITH_THE_POST = {
  land: (m: number) => ({ m: `+${sum(m)}`, for: 'land refund, the land stays yours' }),
  party: (from: string, m: number) => ({ m: `+${sum(m)}`, for: `from ${from.charAt(0).toLowerCase()}${from.slice(1)}` }),
} as const

/** What was just sold, and taken back (D68). */
/** The card of the place one leaves that he made something of (R391). */
export const PLACE = {
  of: (name: string): string => `${name}’s pen`,
  /** Without a new home it is one that died, or that got away. */
  says: (name: string, to: GoneTo | null): string => (to ? `${name} lives ${livesNow(to)} now.` : ''),
  /** The sign that came down with the van (D341): one press has it up again, and one more down. */
  signUp: 'Put the sign back',
  signDown: 'Remove the sign',
  up: 'Remove the pen',
  sure: 'Sure?',
} as const
export const SOLD = {
  says: (name: string, m: string): string => `${name} sold for ${m}.`,
  house: 'The building',
  back: 'Buy back',
  until: (key: string): string => `This month only (key ${key}).`,
  taken: 'Something else stands there now.',
} as const

/** What a thing on the plan means, said while it is pointed at (three pictures nobody could read, 2026-12-22). */
export const POINTED = {
  lab: 'Lab: animals hatch here.',
  /** A square crossed out in red ("never understood": day-2, by the lab). */
  crossed: (pen: string, by: Screen | null): string => `Guests at ${pen}’s pen see this: ${by ? `${SCREENS[by]} hides it` : 'move the pen'}.`,
  /** The crossed eye over a guest who has been at a rail. */
  works: (pen: string, by: Screen | null): string => `Guests at ${pen}’s pen saw staff areas${by ? `: ${SCREENS[by]} hides them` : ''}.`,
  thoughts: {
    lovely: 'Liked the animal.',
    hungry: 'The animal is hungry.',
    works: 'Saw staff areas.',
    same: 'Already saw one like it.',
    far: 'Too far to walk.',
    full: 'The pen was too crowded.',
    fullRide: 'Waited too long for a seat.',
    shut: 'The pen was closed.',
    scared: 'Running from an escaped animal.',
    pretty: 'Liked your decorations.',
    home: '',
    rode: 'Liked the ride.',
    tame: 'The ride is too tame.',
    wild: 'The ride is too wild.',
    dear: 'The ride is too expensive.',
  } satisfies Readonly<Record<Thought | 'fullRide', string>>,
} as const

/** The clock's buttons, read aloud and on hover. */
export const CLOCK_WORDS = {
  /** Beside a button that was pressed once and gives something away for good. */
  again: 'Press again to give it.',
  pause: 'Pause (Space)', paused: 'Paused', speeds: ['Play (1)', 'Faster (2)', 'Fastest (3)'],
} as const


/** The advisor, once each: what the clock changes for a player, when they first meet it. */
export const RUN_FIRST = {
  /** The purse under nothing (day-1 waited for something bad to come of it): what it stops, and what ends it. */
  debt: 'In debt: you cannot build until guests pay it off.',
  /** R387: once, where he first needs it (src/game/builder/slides.ts). */
  slide: 'Move the map: arrow keys or drag.',
} as const

/** The first screen's Continue card for a run saved on this clock. */
export const WHERE_RUN = {
  zoo: (month: number, animals: number): string => `Zoo, ${dateOf(month)}, ${count(animals, 'animal')}`,
  closing: (month: number, animals: number): string => `Closing zoo, ${dateOf(month)}, ${count(animals, 'animal')}`,
  guests: (n: number): string => `${count(n, 'guest')} last month`,
} as const
