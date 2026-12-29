/**
 * R118 (1): the core names a refusal, a need and a lack as values; the screen owns one table of the
 * picture and the few words for each value, here. fbWords.test.ts fails when a value the core exports
 * has no entry. "There's way too much text": a refusal is first a picture on the ground (the hand's red
 * ticket), a lack is the gate sign's pennant, and the words are as few as will do.
 */
import type { SpeciesId } from '../../contract/park.ts'
import type { PartyId, SectionId, Tag } from '../data/frontBack.ts'
import { BRIDGE, NEAR_MISS, ROUNDS, SECTIONS } from '../data/frontBack.ts'
import { RUN_MENDS } from '../data/running.ts'
import { SPECIES } from '../data/species.ts'
import { KEY } from './keyNames.ts'
import type { Refusal } from '../frontback/actions.ts'
import type { Need } from '../frontback/players.ts'
import type { Lack } from '../frontback/rules.ts'

/** A scene's name in the advisor's words, by the tag its three species share (04 3.6). */
/** R145 (the owner, 2026-12-19): "large" and "colossal" are the two size words; no mark says small. */
export const SCENE_NAME: Readonly<Record<Tag, string>> = { hunter: 'predators', grazer: 'plant-eaters', large: 'large animals', colossal: 'colossal animals', jurassic: 'Jurassic animals', cretaceous: 'Cretaceous animals' }

/** On the hand's red ticket, beside its cross: the sum that is missing, and nothing else. The line at the pointer has the reason, and what is in the way is red (2026-12-28). */
export const ticketOf = (r: Refusal): string => (r.code === 'cash' ? `NEED $${r.priceM.toFixed(1)}M` : '')

const speciesName = (s: SpeciesId): string => SPECIES[s].name

/**
 * A hungry pen no keeper yard on our land can reach: the advisor's click is to move the pen, and his line says so
 * (stranger R, Marrow: "Put a keeper yard beside its lane" could not be followed; every yard ghost said +0).
 */
export const BOWL_MOVE = (name: string): string => `${name} is hungry: move the pen near a keeper yard.`
/**
 * Round twenty-three: no new pen opens a themed tower, and moving one of the park's own does (7 parks of 20 at the
 * investors' letter, round twenty-two); the advisor names the pen to move and the scene it completes.
 */
export const TOWER_MOVE = (name: string, tag: Tag): string => `Viewing tower: move ${name} by the ${SCENE_NAME[tag]}.`
/** The same where the move is a turn where it stands: its platform to the side that sees the other two. */
export const TOWER_TURN = (name: string, tag: Tag): string => `Viewing tower: turn ${name} to the ${SCENE_NAME[tag]}.`
/** Where s.11's armoury is made, said after the section. */
export const ARMOURY_WHERE = 'Click a station to certify it.'

const HUNGRY = (name: string): string => `${name} is hungry: build a keeper yard nearby.`
const SEES_STAFF = (name: string): string => `${name}’s guests see staff areas: move the pen.`
/** The advisor's one line for the one need (04 10). `{name}` is a pen's animal's name. */
export const NEED_LINE: Readonly<Record<Need['kind'], (need: Need, penName: (pen: number) => string) => string>> = {
  // s.11's armoury is certified from a station's own card: the line says where (stranger I, 278, 280).
  section: (n) => (n.kind !== 'section' ? '' : n.section === 's11' ? `${SECTIONS.s11.text} ${ARMOURY_WHERE}` : SECTIONS[n.section as SectionId].text),
  // The words lane's item 13: the gold line in the hand, named where the yard is asked for.
  bowl: (n, name) => (n.kind === 'bowl' ? HUNGRY(name(n.pen)) : ''),
  // Core (round five, the builder's ask (b)): a broken pen with no path to its front; the words are the builder's to change.
  path: (n, name) => (n.kind === 'path' ? `Guests cannot reach ${name(n.pen)}’s front: turn or move the pen.` : ''),
  // Core (round eight, R136 (2)): a broken pen whose turn comes after the bell; the words are the builder's to change.
  // R136 (2): the advisor names a mend when the bell's day falls short counting only the pens whose turn comes first.
  mend: (n, name) => (n.kind === 'mend' ? `Repair ${name(n.pen)}’s fence now, or you may miss your goal.` : ''),
  // Core (13:59Z): where the animal completes a scene, the advisor names the scene.
  animal: (n) => (n.kind !== 'animal' ? '' : n.scene
    // R144: the player never reads "scene"; R148: three of a kind in a platform's view let it be upgraded to a tower.
    ? `Viewing tower: put a ${speciesName(n.species).toLowerCase()} by the ${SCENE_NAME[n.scene.tag]}.`
    : `A ${speciesName(n.species).toLowerCase()} would bring more guests.`),
  'no-room': () => 'No room left here: move a pen, or wait for more land.',
  save: () => 'Save up: run a day and the gate pays.',
  eye: (n, name) => (n.kind === 'eye' ? SEES_STAFF(name(n.pen)) : ''),
  open: () => 'That should do: run the day.',
  // Core (round eleven, R148): the advisor names the land for sale, and where it is bought: its sign (round nineteen).
  // Round twenty-one: said at both of core's moments (no room for the animal it would name; the parcel two thirds full).
  land: () => 'No room left: buy the plot next door.',
  // Core (round eleven, R148): the advisor names a tower, and says where it is made: the platform's card (round nineteen).
  tower: (n, name) => (n.kind !== 'tower' ? '' : n.tier === 3
    ? `Build a viewing tower at ${name(n.pen)}’s pen: 3 ${SCENE_NAME[n.tag]} in view.`
    : `Upgrade ${name(n.pen)}’s viewing tower to show 5 ${SCENE_NAME[n.tag]}.`),
}

/**
 * The same to one who has none of it yet: what a first one is for. The coordinating session, 2026-12-28, of the live page as a new visitor meets it: "A triceratops would
 * bring more guests" was the first thing said, over an empty meadow. From the second on NEED_LINE says it.
 */
/** What a keeper yard is for: on its tile, and in its window, where nothing said it and a flask stood for it: "build one if escaped animals need fetching" (2026-12-29). */
export const YARD_DOES = 'Feeds animals along the brown paths.'
export const FIRST_LINE = {
  animal: (species: SpeciesId): string => `Buy a ${speciesName(species).toLowerCase()} to bring guests.`,
  /** Before any letter has been met: he has not read one, and knows nobody who asks. */
  open: 'Enough for now: wait for guests.',
} as const

/**
 * The advisor's line the first time each lack hangs on a sign, after the pennant's picture: what it is
 * and what mends it (round thirteen: stranger G "acted on the man's sentences and the +N on the ghost"
 * and never on a sign, and read the crossed eye as "unfed" for a round).
 */
export const LACK_FIRST: Readonly<Record<Exclude<Lack, null>, (penName: string) => string>> = {
  path: (name) => `No path reaches ${name}: turn or move the pen.`,
  bowl: HUNGRY,
  // Said where nothing between would hide them. "Keep lanes and yards two cells off its front" stood under lanes others had laid (day-2, 2026-12-24).
  eye: SEES_STAFF,
}

/** The advisor's word when a standing pen earns a star: what the star is for (stranger G could not tell "Bramble: ★★" was a pen's). */
export const STAR_EARNED: Readonly<Record<1 | 2 | 3, (penName: string) => string>> = {
  1: (name) => `Guests can reach ${name} ★`,
  2: (name) => `${name} is fed ★★`,
  3: (name) => `${name}: no staff areas in view ★★★`,
}

/**
 * R146 (2): the strip's line while a section in force shuts the park, in place of the party's sentence: what
 * shuts it, by the pen nearest the place where there is one (stranger N: "Shut: the path by Juniper is
 * unguarded", rather than 0 through three letters). `pen`: that pen's name; `short`: s.11's weapons wanted.
 */
export const SHUT_LINE: Readonly<Record<SectionId, (pen: string | null, park: { readonly short: number; readonly shelter: boolean; readonly armouryM: number | null }) => string>> = {
  s4: () => 'Shut: no control room.',
  s7: (pen) => (pen ? `Shut: path by ${pen} unguarded.` : 'Shut: red path unguarded.'),
  s9: (pen) => (pen ? `Shut: ${pen} is behind wire.` : 'Shut: a large predator behind wire.'),
  // Stranger R (f251, f256): the line gave no way to act, and the Armoury button was found in a station's card after
  // about six minutes; the line says where the button is.
  // Stranger R's seed 1 at the headline, with $3.3M: the line sent him to a button he could not pay. A shut park's
  // guests still pay at the gate, so when the weapons cost more than the cash the line says the way out: a day run.
  s11: (_, p) => (p.armouryM !== null
    ? `Shut: armoury needs $${p.armouryM.toFixed(1)}M, which a month earns.`
    : `Shut: armoury ${p.short} weapon${p.short === 1 ? '' : 's'} short, on a station’s card.`),
  s14: (_, p) => (p.shelter ? 'Shut: shelter too near control room.' : 'Shut: no staff shelter.'),
}
/**
 * The hand's red ticket where a click would newly shut the park (stranger R, f146: "-994" said nothing of why),
 * standing at the place the shut is, as SHUT_LINE says it once the click is made. The hand's lettering has no colon.
 */
export const SHUT_TICKET: Readonly<Record<Exclude<SectionId, 's11'>, string>> = {
  s4: 'SHUT. NO CONTROL ROOM',
  s7: 'SHUT. PATH UNGUARDED',
  s9: 'SHUT. BEHIND WIRE',
  s14: 'SHUT. SHELTER TOO NEAR',
}
/**
 * s.11's ticket counts the weapons: 'SHUT. ARMOURY SHORT' stood on the tyrannosaur's ghost however many armouries
 * there were, and stranger U built three ($16M) when the shut was weapons, sold once the predator stands (round
 * twenty-one, docs/play/first-half-u frame 209; her own suggestion, "weapons 0/3").
 */
export const WEAPONS_TICKET = (held: number, needed: number): string => `SHUT. WEAPONS ${held} OF ${needed}`
/** The advisor's line with a station in hand when no spot on our land would reach the red path. */
export const NO_STATION_SPOT = 'No spot on our land reaches the red path yet.'

/**
 * The words lane's list (docs/design/words.md), each said at the moment it first matters, once, by the advisor:
 * the first pen's star and what earns the other two (item 5: "not sure what the 1 star means")
 */
/** Item 14: the first part in hand with a good spot lit: the two tints of the ground (stranger G never learned them). */
export const LIT_GROUND = 'It fits on the light squares, best on the gold ones.'
/**
 * Round twenty-three (stranger Y): a second animal of a kind drew +30 to +56 guests against the first's +112, and
 * nothing said why. Said once, when an animal the park already has is first in hand. `share`: NOVELTY's.
 */
export const REPEAT_KIND = (species: string, nth: number, share: number): string =>
  `A ${nth === 2 ? 'second' : 'third'} ${species} draws ${Math.round(share * 100)}% of the first’s guests.`

/** The advisor's line while the held part fits nowhere on our land, and the way out. */
export const FITS_NOWHERE = (partName: string): string => `No room for a ${partName.toLowerCase()}: move a pen.`
/** Round twenty-three, stranger Y (047): 'save' on the round's last day, when no day is left to buy in before the verdict. */
export const SAVE_LAST = 'Nothing on offer fits the cash: run the day.'
/** Round twenty-three, stranger Y (044): what an answer to a breakout took from the cash, beside it, for a few seconds. */
export const SPENT = (m: number): string => `−$${m.toFixed(1)}M`
/** The held part fits nowhere this way round, but does turned (stranger I, 227 to 266). */
export const FITS_TURNED = (): string => `No room this way: turn it (${KEY.turn}).`

/** The verdict card's stamp, by what the day decided; a bridge's says the days it gives. */
/** Round twenty-three, stranger Y (055): 'A DAY LATE' was stamped before the late day ran and read as final; the stamp says the round goes on. */
export const STAMP: Readonly<Record<'met' | 'missed' | 'bridge' | 'late', string>> = { met: 'MET', missed: 'MISSED', bridge: `+${BRIDGE.days} MONTHS`, late: 'One more month' }

/** The guests a day that meet a round on its day late (R127 (1): short by under NEAR_MISS.share). */
export const nearMissNeeds = (demand: number): number => Math.ceil(demand * (1 - NEAR_MISS.share))

/**
 * 04 8.1: the Ice Age project's sentence when it opens (core: "the words are yours to place"): the
 * advisor's line until the first part is staked. Nothing counts down (04 8: "never N").
 */
export const ICE_AGE_LETTER = 'Mammoths land in ten months: mark out their ground.'
/** The project's tile and a staked part's name. */
export const ICE_AGE_PART = 'Mammoth ground'

/** R136 (2): a broken pen's card button. */
export const MEND_NOW = 'Repair'

/**
 * Round twenty-one, stranger U: a broken pen's card says when the keepers mend it (she paid about $13M to mend five pens
 * that would have mended themselves). `turn`: its place in their queue, the number on its hammer.
 */
export const MENDS_IN = (turn: number): string => { const n = Math.ceil(turn * RUN_MENDS.months); return n === 1 ? 'Keepers repair it within a month.' : `Keepers repair it in ${n} months.` }

/** The hammer on a pen's board and the number on it, or the crossed boards there, pointed at (day-1 learned what they are after days). `days`: until the keepers mend it; null where the boards hang, since they cannot: then the one thing that is missing, a path to its front (`seen`: there is one) before a yard. Both were named, and which path was asked (13 of the strangers' pictures, 2026-12-29). */
export const HAMMER_SAYS = (name: string, days: number | null, seen: boolean): string =>
  `${name}’s fence is broken: ${days !== null ? MENDS_IN(days).replace(/^K/, 'k') : seen ? 'build a keeper yard nearby.' : 'it needs a path.'}`

/** The advisor's need for a broken pen no keeper reaches (R128 (3): his first need on the morning after). */
export const MEND_BOWL = (name: string): string => `Keepers cannot repair ${name}’s fence: build a keeper yard nearby.`
/** R128 (3), core's 'path' need on a broken pen (round fifteen): no guest reaches its front, so it is not seen and cannot mend. */
export const MEND_PATH = (name: string): string => `No path reaches ${name}’s broken pen: turn or move it.`

/**
 * R137: one line for each of the lost, where they stood: the night's card says it and the map's sign for
 * them says it, word for word. "The cull" is the notes' word, not the player's: each is named at the
 * building the night reported them at (core's R130: the cull's dead at the control room).
 */
export const LOST_LINE = (name: string, place: string): string => `${name} died at the ${place}.`
/** Round twenty-two (R160): a man the cut took before the night began, on no card of the night: when, and where he waited. */
export const LOST_AT_CUT = (name: string, place: string): string => `${name} was lost at the ${place} as the night began.`

/** A broken pen's mark on its card: what the hammer on its board says. */
export const BROKEN_LABEL = 'Broken in the night'

/**
 * R138: the advisor's first line in the open park, while parts are left (round sixteen: after the IPO he
 * began on Copper's hunger, and only the strip spoke of the Ice Age).
 */
export const OPEN_FIRST = (n: number): string => `Mark out ${n} more ${n === 1 ? 'part' : 'parts'} of the mammoths’ ground, and they land.`

/** R138 (2): the mammoths' name on their sign. */
export const HERD_NAME = 'Mammoths'

/** R138: the advisor's line when no next part of the Ice Age fits beside the staked ground (core, round eight). */
export const STAKE_NO_ROOM = 'No room beside the mammoths’ ground: move what stands next to it.'

/**
 * The advisor's word while the lab's lanes are laid when Series A opens (04 4: "brown lanes are for keepers"), with the
 * animals they reach: it said "your pens’" while two of three went hungry (hand play, 2026-12-22). And whom they do not: "Keepers now feed Daisy" was said to one who had waited a month
 * for them to feed Bruno (a36 of the fifteen jobs, 2026-12-29).
 */
export const LANES_LAID = (names: readonly string[], hungry: readonly string[] = []): string => (!hungry.length ? `Keepers now feed ${namesSaid(names)}.` : names.length ? `Keepers feed ${namesSaid(names)}, not ${namesSaid(hungry)}.` : `Too far for keepers: ${namesSaid(hungry)}.`)


/** The party's one sentence in its letter when a round opens; the number and the day are the letter's own marks. */
export const LETTER: Readonly<Record<PartyId, { readonly from: string; readonly says: string }>> = {
  founders: { from: 'The lab’s founders', says: '' },
  welfare: { from: 'The Animal Welfare Board', says: 'Hungry animals bring fewer guests.' },
  // The words lane's item 3, N (115): the letter asked for an unspoilt view and stamped MET with three views
  // spoilt; the round is met by guests, so the letter says what a clear view is worth, in plain words.
  investors: { from: 'The investors', says: 'Pens with staff areas in view bring fewer guests.' },
  ministry: { from: 'The Ministry', says: 'Operate under the Dinosaur Parks Act.' },
  // The headline is met by guests alone (core, 13:04Z). Towers open with the investors since core round eleven, so
  // the Tourist Board's letter speaks of its own round's animal (stranger R: it named a tower nothing showed).
  tourism: { from: 'The Tourist Board', says: 'A tyrannosaur would make the headlines.' },
  underwriters: { from: 'The underwriters', says: 'Fill the park for the float.' },
}


/** The buttons: run the day, open a letter, the two answers to a siren, the hand's turn. */
export const BUTTON = {
  runDay: 'Run the day',
  /** R148: the land for sale's sign, read aloud with its price. */
  buy: 'Buy',
  letter: 'To work',
  stun: 'Stun',
  lethal: 'Lethal',
  turn: 'Turn',
  certify: 'Armoury',
  /** The Armoury pressed once: the second press certifies (as Sell? and Move). */
  certifySure: 'Armoury?',
  /** The pen card's move, pressed once: a second press lifts the pen (stranger L moved Marrow by accident). */
  moveSure: 'Move',
  /** The pen card's sale (04 3.9, for half its animal's price), pressed twice as the move is (stranger N: "no sell anywhere I could find"). */
  sell: 'Sell',
  sellSure: 'Sell?',
  /** R148: a pen's platform upgraded to a themed tower, from its card; then to its second tier. */
  tower: 'Viewing tower',
  towerAgain: 'Upgrade viewing tower',
} as const

/** R148: the threat meter's name, as its picture spells it (art/zoo's threatMeter) and as its label says it. */
export const THREAT_NAME = 'Threat'

/** R148: the advisor's line the first time land is for sale, with its sign on the map. */
/** Which animals would find a place on it, and which not (landSays.ts). `any`: the largest there is would too, though he cannot buy it yet. */
export const LAND_TAKES = (fits: readonly string[], not: readonly string[], any: boolean): string => {
  const or = (of: readonly string[]): string => (of.length > 1 ? `${of.slice(0, -1).map((n) => `a ${n}`).join(', ')} or a ${of.at(-1)!}` : `a ${of[0]!}`)
  return !fits.length ? 'No animal you can buy now fits here.' : !not.length ? (any ? 'Any animal fits here.' : 'Any animal you can buy fits here.') : `Fits ${or(fits)}, not ${or(not)}.`
}
/** Those that would have a place there and nobody to feed them (yardSpot.ts, D314), of so many that have a place; '' for none. */
export const LAND_HUNGRY = (kinds: readonly string[], of: number): string =>
  (kinds.length && kinds.length === of ? 'Needs a keeper yard nearby.' : kinds.length ? `Needs another keeper yard for ${kinds.length > 1 ? `${kinds.slice(0, -1).map((n) => `a ${n}`).join(', ')} or a ${kinds.at(-1)!}` : `a ${kinds[0]!}`}.` : '')
export const LAND_YES = 'Buy'
export const LAND_FIRST = 'The plot next door is for sale.'

/** R148: a list of names as a person says it: "Fig", "Fig and Juno", "Fig, Juno and Otto". */
const namesSaid = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

/** R148: what a tower's card says it sees: its animals and their mark, and three quarters where it shares two with another. Only one that cannot be finished yet "needs" anything (2026-12-29): said of one that stood, it read as if an animal were missing. */
export const TOWER_SEES = (t: { readonly tag: Tag | null; readonly animals: readonly string[]; readonly sharedWith: string | null }): string =>
  t.tag === null ? 'Viewing tower brings nothing: needs, for example, 3 different plant-eaters in view.'
    : `Viewing tower: ${namesSaid(t.animals)} in view (${t.animals.length} ${SCENE_NAME[t.tag]}).${t.sharedWith ? ` Shares animals with ${t.sharedWith}’s viewing tower: both earn less.` : ''}`

/** A mark as the kinds that have it. */
export const TOWER_KIND: Readonly<Record<Tag, string>> = { hunter: 'predator', grazer: 'plant-eater', large: 'large animal', colossal: 'colossal animal', jurassic: 'Jurassic animal', cretaceous: 'Cretaceous animal' }
/** A plain platform's card where it is one kind short of a tower (R328: not a word of it before). The zoo's says which animal and where instead (view/towerSays.ts). */
export const TOWER_SHORT = (tag: Tag): string => `Viewing tower here: needs 1 more kind of ${TOWER_KIND[tag]} in view`

/** A certified station's word on its card, before the heavy weapons it holds (s.11). */
export const ARMOURY_WORD = 'armoury'

/** Names under the palette's pictures. */
export const PART_NAME = {
  yard: 'Keeper yard',
  station: 'Security station',
  control: 'Command center',
  shelter: 'Shelter',
} as const

export const animalName = speciesName

/** The cut's name for a round, for the verdict card's title. */
export const roundName = (round: number): string => ROUNDS[Math.min(round, ROUNDS.length - 1)]!.name

