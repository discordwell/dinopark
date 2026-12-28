/**
 * R118 (1): the core names a refusal, a need and a lack as values; the screen owns one table of the
 * picture and the few words for each value, here. fbWords.test.ts fails when a value the core exports
 * has no entry. "There's way too much text": a refusal is first a picture on the ground (the hand's red
 * ticket), a lack is the gate sign's pennant, and the words are as few as will do.
 */
import type { SpeciesId } from '../../contract/park.ts'
import type { PartyId, SectionId, Tag } from '../data/frontBack.ts'
import { BRIDGE, NEAR_MISS, ROUNDS, SCENE_BONUS, SECTIONS } from '../data/frontBack.ts'
import { RUN_MENDS } from '../data/running.ts'
import { SPECIES } from '../data/species.ts'
import { KEY } from './keyNames.ts'
import type { Refusal } from '../frontback/actions.ts'
import type { Need } from '../frontback/players.ts'
import { STAR_ROUND, type Lack } from '../frontback/rules.ts'
import type { FbPark, Kind } from '../frontback/park.ts'
import { KIND } from '../frontback/park.ts'

/** The hand's red ticket for a refusal (art/signs: kit capitals, at most about 14 characters). */
export const REFUSAL_TICKET: Readonly<Record<Refusal['code'], (r: Refusal) => string>> = {
  'not-yet': () => 'NOT YET',
  'off-site': () => 'OFF THE SITE',
  'parcel-closed': () => 'NOT OURS YET',
  ground: () => 'NEEDS CLEAR LAND',
  occupied: () => 'TAKEN',
  'touches-pen': () => 'TOO CLOSE',
  'front-blocked': () => 'FRONT BLOCKED',
  'back-blocked': () => 'BACK BLOCKED',
  'door-blocked': () => 'DOOR BLOCKED',
  'no-path': () => 'NO WAY THERE',
  'no-lane': () => 'NO LANE THERE',
  cash: (r) => (r.code === 'cash' ? `NEED $${r.priceM.toFixed(1)}M` : 'NEED CASH'),
  fixed: () => 'STAYS PUT',
  unknown: () => 'GONE',
  'not-a-station': () => 'NOT A STATION',
  same: () => 'NO CHANGE',
  name: () => '8 LETTERS MAX',
  over: () => 'BUILD IS OVER',
  out: () => 'IT IS OUT',
  // Core (round eight, R136 (2)): a mend refused; the words are the builder's to change.
  'not-broken': () => 'NOT BROKEN',
  lacks: (r) => (r.code === 'lacks' && r.lack === 'path' ? 'NO WAY THERE' : 'NOT FED'),
  // R142 (1): an Ice Age part here would leave the next one no place beside the ground.
  'walls-in': () => 'LEAVES NO ROOM',
  // Core (round eleven, R148): a tower with no pack of its own in view, or no five for the second tier; the words are the builder's to change.
  'no-view': (r) => (r.code === 'no-view' && r.want === 5 ? 'NEEDS FIVE' : 'NEEDS THREE'),
  // R288: a gondola's own; the hand has said each in its words before the click (lineWords.ts).
  span: () => 'TOO FAR',
  house: () => 'TOO LOW HERE',
  tall: () => 'NOT OVER THAT',
  'half-line': () => 'NOT A LINE YET',
  'under-line': () => 'UNDER THE LINE',
  // R324: a coaster's (coasterWords.ts).
  low: () => 'TOO LOW HERE',
  post: () => 'NO POST FITS',
  steep: () => 'TOO STEEP',
  'half-track': () => 'NOT HOME YET',
  'under-track': () => 'UNDER THE TRACK',
  // R351: a glass tunnel's (tunnelWords.ts).
  turn: () => 'TOO SHARP A TURN',
  glass: (r) => (r.code === 'glass' && r.why === 'home' ? 'A RIDE GOES IN' : 'NO GLASS HERE'),
  way: () => 'PEOPLE WALK HERE',
  wants: (r) => (r.code !== 'wants' ? '' : r.what === 'walk' ? 'OVER A WALK' : r.what === 'works' ? 'OVER A YARD' : 'IN A PEN'),
}

/**
 * Whose a taken cell is, for its ticket (round thirteen: stranger G met 'TAKEN' on open grass, a pen's
 * own ground, and could not tell why). No apostrophe: the ticket's letters have none.
 */
export const TAKEN_BY: Readonly<Record<Kind, string>> = {
  [KIND.free]: 'TAKEN',
  [KIND.path]: 'PATH HERE',
  [KIND.lane]: 'LANE HERE',
  [KIND.under]: 'PATH HERE',
  [KIND.pen]: 'PEN HERE',
  [KIND.building]: 'BUILDING HERE',
  [KIND.plot]: 'STAKED HERE',
}

/** A scene's name in the advisor's words, by the tag its three species share (04 3.6). */
/** R145 (the owner, 2026-12-19): "large" and "colossal" are the two size words; no mark says small. */
export const SCENE_NAME: Readonly<Record<Tag, string>> = { hunter: 'hunters', grazer: 'grazers', large: 'large ones', colossal: 'colossal ones', jurassic: 'Jurassic ones', cretaceous: 'Cretaceous ones' }

/**
 * The ticket for a part of the Ice Age staked apart from the parts already staked (R128 (1): the zone is
 * one place; the core refuses it as 'off-site', which read OFF THE SITE on open ground inside the site).
 * What to do, not where it is: stranger L read "BESIDE A STAKE" under the red cross as "not beside a stake".
 */
export const APART_TICKET = 'JOIN A STAKE'

/** A pen too close to another, named (stranger I, 087, 090: "TOO CLOSE" never said to what). */
export const TOUCHES = (name: string): string => `TOUCHES ${name}`

/** The pen a refusal's cell belongs to, if it is a pen's. */
const penAt = (park: FbPark, cell: number) => park.pens.find((p) => p.id === park.owner[cell])

/** The hand's ticket for a refusal; `staking`: the Ice Age's next part is in hand. */
export const ticketOf = (r: Refusal, park: FbPark, staking = false): string =>
  // The words lane's item 12: before the keepers' round the lab's lane is not named (LANE HERE a round before "Brown lanes are for keepers").
  r.code === 'occupied' && park.kind[r.cell] === KIND.lane && park.round < STAR_ROUND.kept ? TAKEN_BY[KIND.free]
  : r.code === 'occupied' ? TAKEN_BY[park.kind[r.cell] as Kind]
  : r.code === 'off-site' && staking && park.plots.length > 0 ? APART_TICKET
  : r.code === 'touches-pen' && penAt(park, r.cell) ? TOUCHES(penAt(park, r.cell)!.name)
  : REFUSAL_TICKET[r.code](r)

const speciesName = (s: SpeciesId): string => SPECIES[s].name

/**
 * A hungry pen no keeper yard on our land can reach: the advisor's click is to move the pen, and his line says so
 * (stranger R, Marrow: "Put a keeper yard beside its lane" could not be followed; every yard ghost said +0).
 */
export const BOWL_MOVE = (name: string): string => `${name} is hungry, and no yard would reach it: move ${name}.`
/**
 * Round twenty-three: no new pen opens a themed tower, and moving one of the park's own does (7 parks of 20 at the
 * investors' letter, round twenty-two); the advisor names the pen to move and the scene it completes.
 */
export const TOWER_MOVE = (name: string, tag: Tag): string => `Move ${name} by the ${SCENE_NAME[tag]}: three make a viewing tower.`
/** The same where the move is a turn where it stands: its platform to the side that sees the other two. */
export const TOWER_TURN = (name: string, tag: Tag): string => `Turn ${name} to the ${SCENE_NAME[tag]}: three make a viewing tower.`
/** Where s.11's armoury is made, said after the section. */
export const ARMOURY_WHERE = 'Click a station to certify it.'

/** The advisor's one line for the one need (04 10). `{name}` is a pen's animal's name. */
export const NEED_LINE: Readonly<Record<Need['kind'], (need: Need, penName: (pen: number) => string) => string>> = {
  // s.11's armoury is certified from a station's own card: the line says where (stranger I, 278, 280).
  section: (n) => (n.kind !== 'section' ? '' : n.section === 's11' ? `${SECTIONS.s11.text} ${ARMOURY_WHERE}` : SECTIONS[n.section as SectionId].text),
  // The words lane's item 13: the gold line in the hand, named where the yard is asked for.
  bowl: (n, name) => (n.kind === 'bowl' ? `${name(n.pen)} is hungry: put a keepers’ yard beside its lane.` : ''),
  // Core (round five, the builder's ask (b)): a broken pen with no path to its front; the words are the builder's to change.
  path: (n, name) => (n.kind === 'path' ? `Guests cannot reach ${name(n.pen)}’s front: turn or move the pen.` : ''),
  // Core (round eight, R136 (2)): a broken pen whose turn comes after the bell; the words are the builder's to change.
  // R136 (2): the advisor names a mend when the bell's day falls short counting only the pens whose turn comes first.
  mend: (n, name) => (n.kind === 'mend' ? `${name(n.pen)} is mended too late: mend it now on its card.` : ''),
  // Core (13:59Z): where the animal completes a scene, the advisor names the scene.
  animal: (n) => (n.kind !== 'animal' ? '' : n.scene
    // R144: the player never reads "scene"; R148: three of a kind in a platform's view let it be upgraded to a tower.
    ? `A ${speciesName(n.species).toLowerCase()} by the ${SCENE_NAME[n.scene.tag]} makes three, for a viewing tower.`
    : `A ${speciesName(n.species).toLowerCase()} would bring more guests.`),
  'no-room': () => 'No room left here: move a pen, or wait for more land.',
  save: () => 'Save up: run a day and the gate pays.',
  eye: (n, name) => (n.kind === 'eye' ? `Guests at ${name(n.pen)}’s front see the works, in red: move the pen.` : ''),
  open: () => 'That should do: run the day.',
  // Core (round eleven, R148): the advisor names the land for sale, and where it is bought: its sign (round nineteen).
  // Round twenty-one: said at both of core's moments (no room for the animal it would name; the parcel two thirds full).
  land: () => 'We need more room: click the sale sign next door.',
  // Core (round eleven, R148): the advisor names a tower, and says where it is made: the platform's card (round nineteen).
  tower: (n, name) => (n.kind !== 'tower' ? '' : n.tier === 3
    ? `${name(n.pen)}’s platform sees three ${SCENE_NAME[n.tag]}: click it for a viewing tower.`
    : `${name(n.pen)}’s tower could see five ${SCENE_NAME[n.tag]}: click it to upgrade it.`),
}

/**
 * The same to one who has none of it yet: what a first one is for. The coordinating session, 2026-12-28, of the live page as a new visitor meets it: "A triceratops would
 * bring more guests" was the first thing said, over an empty meadow. From the second on NEED_LINE says it.
 */
export const FIRST_LINE = {
  animal: (species: SpeciesId): string => `Guests come for dinosaurs: start with a ${speciesName(species).toLowerCase()}.`,
  yard: (penName: string): string => `${penName} is hungry: build a keepers’ yard to feed it.`,
  /** Before any letter has been met: he has not read one, and knows nobody who asks. */
  open: 'That is enough for now: let the guests come.',
} as const

/**
 * The advisor's line the first time each lack hangs on a sign, after the pennant's picture: what it is
 * and what mends it (round thirteen: stranger G "acted on the man's sentences and the +N on the ghost"
 * and never on a sign, and read the crossed eye as "unfed" for a round).
 */
export const LACK_FIRST: Readonly<Record<Exclude<Lack, null>, (penName: string) => string>> = {
  path: (name) => `${name}’s sign says no path reaches its front: turn or move it.`,
  bowl: (name) => `${name}’s sign says hungry: put a keepers’ yard beside its lane.`,
  // Said where nothing between would hide them. "Keep lanes and yards two cells off its front" stood under lanes others had laid (day-2, 2026-12-24).
  eye: (name) => `${name}’s sign says guests see the works: turn or move it.`,
}

/** The advisor's word when a standing pen earns a star: what the star is for (stranger G could not tell "Bramble: ★★" was a pen's). */
export const STAR_EARNED: Readonly<Record<1 | 2 | 3, (penName: string) => string>> = {
  1: (name) => `${name} is seen ★`,
  2: (name) => `${name} is fed ★★`,
  3: (name) => `${name}’s view is clear ★★★`,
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
export const LIT_GROUND = 'Lit ground takes it, and the gold square is a good spot.'
/**
 * Round twenty-three (stranger Y): a second animal of a kind drew +30 to +56 guests against the first's +112, and
 * nothing said why. Said once, when an animal the park already has is first in hand. `share`: NOVELTY's.
 */
export const REPEAT_KIND = (species: string, nth: number, share: number): string =>
  `A ${nth === 2 ? 'second' : 'third'} ${species} draws ${Math.round(share * 100)}% of the first’s guests.`

/** The advisor's line while the held part fits nowhere on our land, and the way out. */
export const FITS_NOWHERE = (partName: string): string => `No room for a ${partName.toLowerCase()} on our land: move a pen.`
/** Round twenty-three, stranger Y (047): 'save' on the round's last day, when no day is left to buy in before the verdict. */
export const SAVE_LAST = 'Nothing on offer fits the cash: run the day.'
/** Round twenty-three, stranger Y (044): what an answer to a breakout took from the cash, beside it, for a few seconds. */
export const SPENT = (m: number): string => `−$${m.toFixed(1)}M`
/** Round twenty-three, stranger Y (042): the held part is more than the cash, said as money, not as land. */
export const FITS_CASH = (partName: string, priceM: number, cashM: number): string => `A ${partName.toLowerCase()} costs $${priceM.toFixed(1)}M, and we have $${cashM.toFixed(1)}M.`
/** The part is within the cash and the way to it is not (whole-4, 2026-12-22). */
export const FITS_WAY_CASH = (partName: string, cashM: number): string => `A ${partName.toLowerCase()} and the path to it cost more than our $${cashM.toFixed(1)}M.`
/** The held part fits nowhere this way round, but does turned (stranger I, 227 to 266). */
export const FITS_TURNED = (partName: string): string => `A ${partName.toLowerCase()} fits turned another way: press ${KEY.turn}.`

/** The verdict card's stamp, by what the day decided; a bridge's says the days it gives. */
/** Round twenty-three, stranger Y (055): 'A DAY LATE' was stamped before the late day ran and read as final; the stamp says the round goes on. */
export const STAMP: Readonly<Record<'met' | 'missed' | 'bridge' | 'late', string>> = { met: 'MET', missed: 'MISSED', bridge: `+${BRIDGE.days} MONTHS`, late: 'ONE MORE MONTH' }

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
export const MEND_NOW = 'Mend'

/**
 * Round twenty-one, stranger U: a broken pen's card says when the keepers mend it (she paid about $13M to mend five pens
 * that would have mended themselves). `turn`: its place in their queue, the number on its hammer.
 */
export const MENDS_IN = (turn: number): string => { const n = Math.ceil(turn * RUN_MENDS.months); return n === 1 ? 'Keepers mend it within a month.' : `Keepers mend it in ${n} months.` }

/** The hammer on a pen's board and the number on it, or the crossed boards there, pointed at (day-1 learned what they are after days). `days`: until the keepers mend it; null where the boards hang, since they cannot. */
export const HAMMER_SAYS = (name: string, days: number | null): string => (days === null
  ? `${name}’s fence is down until a keeper and guests can get there.`
  : `${name}’s fence is down: ${MENDS_IN(days).replace(/^K/, 'k')}`)

/** Round twenty-one, stranger U: the advisor's word when a pen is mended now: mended, not "is fed" or "view is clear". */
export const MENDED_NOW = (name: string, stars: number): string => `${name} is mended ${'★'.repeat(stars)}`

/** The advisor's need for a broken pen no keeper reaches (R128 (3): his first need on the morning after). */
export const MEND_BOWL = (name: string): string => `${name}’s fence is down: put a keepers’ yard beside its lane.`
/** R128 (3), core's 'path' need on a broken pen (round fifteen): no guest reaches its front, so it is not seen and cannot mend. */
export const MEND_PATH = (name: string): string => `${name}’s fence is down, and no guest reaches it: move the pen.`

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
 * animals they reach: it said "your pens’" while two of three went hungry (hand play, 2026-12-22).
 */
export const LANES_LAID = (names: readonly string[]): string => `Brown lanes are for keepers: the lab’s now reach ${namesSaid(names)}.`

export const PER_MONTH = 'a month'

/** The party's one sentence in its letter when a round opens; the number and the day are the letter's own marks. */
export const LETTER: Readonly<Record<PartyId, { readonly from: string; readonly says: string }>> = {
  founders: { from: 'The lab’s founders', says: 'Bring guests to see our animals.' },
  welfare: { from: 'The Animal Welfare Board', says: 'Keep every animal fed.' },
  // The words lane's item 3, N (115): the letter asked for an unspoilt view and stamped MET with three views
  // spoilt; the round is met by guests, so the letter says what a clear view is worth, in plain words.
  investors: { from: 'The investors', says: 'A clear view draws more guests.' },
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
  towerAgain: 'Upgrade again',
} as const

/** R148: the threat meter's name, as its picture spells it (art/zoo's threatMeter) and as its label says it. */
export const THREAT_NAME = 'Threat'

/** R148: the advisor's line the first time land is for sale, with its sign on the map. */
/** The sale sign clicked (R327): what the money is for, before it goes (day-1: $6.0M at the first click, and "only a strip of the field"). */
export const LAND_ASKS = (columns: number, m: string): string => `This strip next door, ${columns} squares wide: ${m}.`
/** Which animals would find a place on it, and which not (landSays.ts). */
export const LAND_TAKES = (fits: readonly string[], not: readonly string[]): string => {
  const or = (of: readonly string[]): string => (of.length > 1 ? `${of.slice(0, -1).map((n) => `a ${n}`).join(', ')} or a ${of.at(-1)!}` : `a ${of[0]!}`)
  return !fits.length ? 'With ours beside it, it takes no animal yet.' : !not.length ? 'With ours beside it, it takes any animal we have.' : `With ours beside it, it takes ${or(fits)}, not ${or(not)}.`
}
/** Those that would have a place there and nobody to feed them (yardSpot.ts, D314), of so many that have a place; '' for none. */
export const LAND_HUNGRY = (kinds: readonly string[], of: number): string =>
  (kinds.length && kinds.length === of ? 'No keeper gets there yet: it wants a keepers’ yard beside it.' : kinds.length ? `It wants another keepers’ yard beside it, for ${kinds.length > 1 ? `${kinds.slice(0, -1).map((n) => `a ${n}`).join(', ')} or a ${kinds.at(-1)!}` : `a ${kinds[0]!}`}.` : '')
export const LAND_YES = 'Buy it'
export const LAND_FIRST = 'The land next door is for sale: click its sign.'

/** R148: a list of names as a person says it: "Fig", "Fig and Juno", "Fig, Juno and Otto". */
const namesSaid = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

/** R148: what a tower's card says it sees: its animals and their mark, and three quarters where it shares two with another. */
export const TOWER_SEES = (t: { readonly tag: Tag | null; readonly animals: readonly string[]; readonly sharedWith: string | null }): string =>
  t.tag === null ? 'No three of a kind in view now.'
    : `Sees ${namesSaid(t.animals)}: ${t.animals.length === 5 ? 'five' : 'three'} ${SCENE_NAME[t.tag]}.${t.sharedWith ? ` Two are ${t.sharedWith}’s tower’s too, so each draws three quarters.` : ''}`

/** A mark as the kinds that have it. */
export const TOWER_KIND: Readonly<Record<Tag, string>> = { hunter: 'hunter', grazer: 'plant-eater', large: 'large animal', colossal: 'giant', jurassic: 'Jurassic animal', cretaceous: 'Cretaceous animal' }
/** A plain platform's card where it is one kind short of a tower (R328: not a word of it before). The zoo's says which animal and where instead (view/towerSays.ts). */
export const TOWER_SHORT = (tag: Tag): string => `A third kind of ${TOWER_KIND[tag]} in sight makes a viewing tower here.`

/** A certified station's word on its card, before the heavy weapons it holds (s.11). */
export const ARMOURY_WORD = 'armoury'

/** Names under the palette's pictures. */
export const PART_NAME = {
  yard: 'Keeper yard',
  station: 'Station',
  control: 'Control room',
  shelter: 'Shelter',
} as const

export const animalName = speciesName

/** The cut's name for a round, for the verdict card's title. */
export const roundName = (round: number): string => ROUNDS[Math.min(round, ROUNDS.length - 1)]!.name

