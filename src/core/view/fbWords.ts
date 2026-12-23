/**
 * R118 (1): the core names a refusal, a need and a lack as values; the screen owns one table of the
 * picture and the few words for each value, here. fbWords.test.ts fails when a value the core exports
 * has no entry. "There's way too much text": a refusal is first a picture on the ground (the hand's red
 * ticket), a lack is the gate sign's pennant, and the words are as few as will do.
 */
import type { SpeciesId } from '../../contract/park.ts'
import type { PartyId, SectionId, Tag } from '../data/frontBack.ts'
import { BRIDGE, FB_SPECIES, NEAR_MISS, ROUNDS, SCENE_BONUS, SECTIONS } from '../data/frontBack.ts'
import { SPECIES } from '../data/species.ts'
import type { Refusal } from '../frontback/actions.ts'
import type { DayReport, NearMiss } from '../frontback/day.ts'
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
  'under-track': () => 'UNDER THE COASTER',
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
export const BOWL_MOVE = (name: string): string => `${name} is hungry, and no yard spot reaches it. Click ${name} to move it.`
/**
 * Round twenty-three: no new pen opens a themed tower, and moving one of the park's own does (7 parks of 20 at the
 * investors' letter, round twenty-two); the advisor names the pen to move and the scene it completes.
 */
export const TOWER_MOVE = (name: string, tag: Tag): string => `Move ${name} by the ${SCENE_NAME[tag]}: three of a kind, and a platform there can become a themed tower. Click ${name} to move it.`
/** The same where the move is a turn where it stands: its platform to the side that sees the other two. */
export const TOWER_TURN = (name: string, tag: Tag): string => `Turn ${name} where it stands: three of a kind by the ${SCENE_NAME[tag]}, and a platform there can become a themed tower. Click ${name} to move it.`
/** Where s.11's armoury is made, said after the section. */
export const ARMOURY_WHERE = 'Click a station to certify it.'

/** The advisor's one line for the one need (04 10). `{name}` is a pen's animal's name. */
export const NEED_LINE: Readonly<Record<Need['kind'], (need: Need, penName: (pen: number) => string) => string>> = {
  // s.11's armoury is certified from a station's own card: the line says where (stranger I, 278, 280).
  section: (n) => (n.kind !== 'section' ? '' : n.section === 's11' ? `${SECTIONS.s11.text} ${ARMOURY_WHERE}` : SECTIONS[n.section as SectionId].text),
  // The words lane's item 13: the gold line in the hand, named where the yard is asked for.
  bowl: (n, name) => (n.kind === 'bowl' ? `${name(n.pen)} is hungry. Put a keeper yard beside its lane: the gold line shows whom it feeds.` : ''),
  // Core (round five, the builder's ask (b)): a broken pen with no path to its front; the words are the builder's to change.
  path: (n, name) => (n.kind === 'path' ? `Guests cannot reach ${name(n.pen)}’s front. Turn or move the pen.` : ''),
  // Core (round eight, R136 (2)): a broken pen whose turn comes after the bell; the words are the builder's to change.
  // R136 (2): the advisor names a mend when the bell's day falls short counting only the pens whose turn comes first.
  mend: (n, name) => (n.kind === 'mend' ? `${name(n.pen)}’s turn to mend comes after the bell. Mend it now on its card.` : ''),
  // Core (13:59Z): where the animal completes a scene, the advisor names the scene.
  animal: (n) => (n.kind !== 'animal' ? '' : n.scene
    // R144: the player never reads "scene"; R148: three of a kind in a platform's view let it be upgraded to a tower.
    ? `A ${speciesName(n.species).toLowerCase()} by the ${SCENE_NAME[n.scene.tag]} makes three of a kind: a platform there can become a themed tower.`
    : `Guests want more. A ${speciesName(n.species).toLowerCase()} would pull them in.`),
  'no-room': () => 'No room left here. Move a pen, or wait for more land.',
  save: () => 'Save up: run a day and the gate pays.',
  eye: (n, name) => (n.kind === 'eye' ? `Guests at ${name(n.pen)}’s front can see the works. Click the pen to move it.` : ''),
  open: () => 'That should do. Run the day.',
  // Core (round eleven, R148): the advisor names the land for sale, and where it is bought: its sign (round nineteen).
  // Round twenty-one: said at both of core's moments (no room for the animal it would name; the parcel two thirds full).
  land: () => 'We need more room. Click the sale sign next door to buy more land.',
  // Core (round eleven, R148): the advisor names a tower, and says where it is made: the platform's card (round nineteen).
  tower: (n, name) => (n.kind !== 'tower' ? '' : n.tier === 3
    ? `Guests on ${name(n.pen)}’s platform see three ${SCENE_NAME[n.tag]}. Click it to upgrade it to a themed tower.`
    : `Guests on ${name(n.pen)}’s tower could see five ${SCENE_NAME[n.tag]}. Click it to upgrade it again.`),
}

/**
 * The advisor's line the first time each lack hangs on a sign, after the pennant's picture: what it is
 * and what mends it (round thirteen: stranger G "acted on the man's sentences and the +N on the ghost"
 * and never on a sign, and read the crossed eye as "unfed" for a round).
 */
export const LACK_FIRST: Readonly<Record<Exclude<Lack, null>, (penName: string) => string>> = {
  path: (name) => `On ${name}’s sign: no path to its front. Turn or move the pen.`,
  bowl: (name) => `On ${name}’s sign: hungry. Put a keeper yard beside its lane.`,
  eye: (name) => `On ${name}’s sign: guests see the works. Keep lanes and yards two cells off its front.`,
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
    ? `Shut: armoury needs $${p.armouryM.toFixed(1)}M. Run the day to earn it.`
    : `Shut: armoury ${p.short} weapon${p.short === 1 ? '' : 's'} short. Click a station: Armoury.`),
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
/** A missed or bridged card's word for what was missing when nothing shut the park: the guests short. */
export const SHORT_BY = (n: number): string => `${n} guests a day short.`
/** The advisor's line with a station in hand when no spot on our land would reach the red path. */
export const NO_STATION_SPOT = 'No spot on our land reaches the red path yet.'

/**
 * The words lane's list (docs/design/words.md), each said at the moment it first matters, once, by the advisor:
 * the first pen's star and what earns the other two (item 5: "not sure what the 1 star means")
 */
/**
 * Round twenty-three (stranger Y): the line promised a clear-view star from the first minute, which counts only from
 * the investors' round (STAR_ROUND), and Y hunted two rounds for a view that was not scored. It says when each counts.
 */
export const FIRST_STAR = (penName: string, round: number): string =>
  `${STAR_EARNED[1](penName)}. ${round >= STAR_ROUND.unspoilt ? 'Fed and a clear view earn the other two.' : round >= STAR_ROUND.kept ? 'Fed earns the second; the next letter adds a clear view.' : 'The next two letters bring stars for fed and a clear view.'}`
/** Item 14: the first part in hand with a good spot lit: the two tints of the ground (stranger G never learned them). */
export const LIT_GROUND = 'Lit ground takes it. The gold square is a good spot.'
/**
 * Round twenty-three (stranger Y): a second animal of a kind drew +30 to +56 guests against the first's +112, and
 * nothing said why. Said once, when an animal the park already has is first in hand. `share`: NOVELTY's.
 */
export const REPEAT_KIND = (species: string, nth: number, share: number): string =>
  `A ${nth === 2 ? 'second' : 'third'} ${species} draws ${Math.round(share * 100)}% of the first's guests: people come for new kinds.`
/** Item 2: the first red line in the hand (stranger I lost about 15 minutes; N read them as lane crosses). */
export const RED_LINE = 'Red line: those works would spoil the view.'
/**
 * Item 4: the first breakout, on its card (G and I never learned what happened or why). `fed`: from the round
 * keepers feed the pens, when hunger is the cause the core counts (breakoutChance's unkeptRisk).
 */
export const SIREN_FIRST = (penName: string, fed: boolean): string => `${penName}’s out. Stun puts it back.${fed ? ' Hungry ones get out more.' : ''}`

/** The first yard or station built that stays in hand for the next (stranger R: the tool stayed, Esc was never taught). */
export const ESC_PUTS_DOWN = 'Still in hand for the next. Esc puts it down.'
/** The advisor's line while the held part fits nowhere on our land, and the way out. */
export const FITS_NOWHERE = (partName: string): string => `No room for a ${partName.toLowerCase()} on our land. Click a pen to move it.`
/** Round twenty-three, stranger Y (047): 'save' on the round's last day, when no day is left to buy in before the verdict. */
export const SAVE_LAST = 'Nothing on offer fits the cash before the round ends. Run the day.'
/** Round twenty-three, stranger Y (025, 062): the money a round's party sent, under the cash at the round's first build. */
export const GRANT_LINE = (from: string, grantM: number): string => `${from} sent $${grantM.toFixed(1)}M.`
/** Round twenty-three, stranger Y (044): what an answer to a breakout took from the cash, beside it, for a few seconds. */
export const SPENT = (m: number): string => `−$${m.toFixed(1)}M`
/** Round twenty-three, stranger Y (042): the held part is more than the cash, said as money, not as land. */
export const FITS_CASH = (partName: string, priceM: number, cashM: number): string => `A ${partName.toLowerCase()} costs $${priceM.toFixed(1)}M, and we have $${cashM.toFixed(1)}M.`
/** The part is within the cash and the way to it is not (whole-4, 2026-12-22). */
export const FITS_WAY_CASH = (partName: string, cashM: number): string => `A ${partName.toLowerCase()} and the path to it cost more than our $${cashM.toFixed(1)}M.`
/** The held part fits nowhere this way round, but does turned (stranger I, 227 to 266). */
export const FITS_TURNED = (partName: string): string => `A ${partName.toLowerCase()} fits turned another way: press R.`

/** The verdict card's stamp, by what the day decided; a bridge's says the days it gives. */
/** Round twenty-three, stranger Y (055): 'A DAY LATE' was stamped before the late day ran and read as final; the stamp says the round goes on. */
export const STAMP: Readonly<Record<'met' | 'missed' | 'bridge' | 'late', string>> = { met: 'MET', missed: 'MISSED', bridge: `+${BRIDGE.days} DAYS`, late: 'ONE MORE DAY' }

/**
 * R127 (1), core's words for the card: a deadline short by under NEAR_MISS.share runs one day more, met
 * then for the fee, with the bridge's columns open for that day.
 */
export const DAY_LATE = (r: Pick<DayReport, 'day' | 'counted' | 'nearMiss'>, demand: number): string => {
  // The land only where the day late opens some (stranger L: the IPO's '2 more columns' never came). Said as land,
  // not columns (stranger R, day 7: "2 more columns are ours for the day", never understood).
  const columns = r.nearMiss?.columns ?? 0
  return `Day ${r.day}: ${r.counted} of ${demand}, under ${Math.round(NEAR_MISS.share * 100)}% short. Tomorrow ${nearMissNeeds(demand)} will do, for $${NEAR_MISS.feeM}M${columns > 0 ? '; more land is ours for that day' : ''}.`
}

/** Under a bridge's or a near miss's stamp, before the round's new date. */
export const BY_DAY = 'by day'

/** The guests a day that meet a round on its day late (R127 (1): short by under NEAR_MISS.share). */
export const nearMissNeeds = (demand: number): number => Math.ceil(demand * (1 - NEAR_MISS.share))

/**
 * Under MET on the card the day after a near miss, and the day's line: the number it took and what it
 * cost (stranger L: "MET, a day late, $3M" stamped on 1484 of 1500 with no word of why).
 */
export const MET_LATE = (n: Pick<NearMiss, 'demand' | 'feeM'>): string => `needed ${nearMissNeeds(n.demand)}, you paid $${n.feeM}M`
/**
 * The small line under a verdict's stamp: a bridge's or a day late's new date, or what a met-late round needed and
 * paid. One function for the screen and the words lane's eye (src/core/view/shown.ts), so the two cannot drift.
 */
export const VERDICT_UNDER = (v: { readonly stamp: 'met' | 'missed' | 'bridge' | 'late'; readonly byDay: number; readonly late: boolean; readonly nearMiss: Pick<NearMiss, 'demand' | 'feeM'> | null }): string =>
  v.stamp === 'bridge' || v.stamp === 'late' ? `${BY_DAY} ${v.byDay}` : v.late && v.nearMiss ? MET_LATE(v.nearMiss) : ''
export const MET_LATE_LINE = (r: Pick<DayReport, 'day' | 'counted'>, demand: number): string => `Day ${r.day}: ${r.counted} guests of ${demand}. A day late ${nearMissNeeds(demand)} was enough, for $${NEAR_MISS.feeM}M.`

/**
 * 04 8.1: the Ice Age project's sentence when it opens (core: "the words are yours to place"): the
 * advisor's line until the first part is staked. Nothing counts down (04 8: "never N").
 */
export const ICE_AGE_LETTER = 'The Ice Age. Mammoths land in ten days. Mark out their ground.'
/** The project's tile and a staked part's name. */
export const ICE_AGE_PART = 'Mammoth ground'

/**
 * The advisor's one line on the first frame of the morning after (round fourteen, step 2), and only while
 * a pen is broken: the one thing of the night the park cannot show by itself, that a broken pen mends by
 * the needs its stars already taught ("seen", "fed"), at the day's end, with no click on it. The broken
 * board shows that it broke and the wreath who was lost; no card explains the night.
 */
export const MORNING_LINE = 'Morning. Each keeper yard mends one broken pen a day; the hammer counts the days. A pen’s card mends it now.'

/** R136 (1): the day's line names the pens the yards mended at its end (stranger L: "I caused none of it"). */
export const MENDED = (names: readonly string[]): string => (names.length === 0 ? '' : ` Mended: ${names.join(', ')}.`)

/** R136 (2): a broken pen's card button. */
export const MEND_NOW = 'Mend'

/**
 * Round twenty-one, stranger U: a broken pen's card says what its hammer's number is, the days till the keepers mend
 * it (she paid about $13M to mend five pens that would have mended themselves).
 */
export const MENDS_IN = (days: number): string => `Keepers mend it in ${days} ${days === 1 ? 'day' : 'days'}.`

/** Round twenty-one, stranger U: the advisor's word when a pen is mended now: mended, not "is fed" or "view is clear". */
export const MENDED_NOW = (name: string, stars: number): string => `${name} is mended ${'★'.repeat(stars)}`

/** The advisor's need for a broken pen no keeper reaches (R128 (3): his first need on the morning after). */
export const MEND_BOWL = (name: string): string => `${name}’s fence is down and no keeper reaches it. Put a keeper yard beside its lane.`
/** R128 (3), core's 'path' need on a broken pen (round fifteen): no guest reaches its front, so it is not seen and cannot mend. */
export const MEND_PATH = (name: string): string => `${name}’s fence is down and no guest reaches its front. Turn or move the pen.`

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
 * R138: the open park's strip, after the last card: the Ice Age the night cut into (what is left to mark
 * out, then the day the mammoths land), and once they have landed the guests a day and the park's best day.
 * The number is the strip's own mark; these are its few words.
 */
export const OPEN_STRIP = {
  title: 'The Ice Age',
  left: (n: number): string => `Mark out ${n} more ${n === 1 ? 'part' : 'parts'} of their ground.`,
  lands: 'The mammoths land at the end of day',
  partsLeft: 'PARTS LEFT',
  landsDay: 'LANDS DAY',
  /** Every part staked, and no next part fits beside the ground (core, round eight: exposed after the bell). */
  noRoom: 'No room beside their ground.',
  /** R142 (2): the project closed with the parts staked, one mammoth a part. */
  closed: (n: number): string => `No room for more: ${n} mammoths come.`,
  landedTitle: 'Your park',
  landedSays: 'The mammoths are in.',
  best: 'BEST DAY',
} as const

/**
 * R138: the advisor's first line in the open park, while parts are left (round sixteen: after the IPO he
 * began on Copper's hunger, and only the strip spoke of the Ice Age).
 */
export const OPEN_FIRST = (n: number): string => `The park is yours. Mark out ${n} more ${n === 1 ? 'part' : 'parts'} of the mammoths’ ground and they land.`

/** R138: under the open park's day button, what the days are for while parts are left (the button then counts to the day they land). */
export const OPEN_RUN_LEFT = (n: number): string => `${n} ${n === 1 ? 'part' : 'parts'} of their ground to mark`

/** R138 (2): the mammoths' name on their sign. */
export const HERD_NAME = 'Mammoths'

/** R138 (2): the one card when the mammoths land. */
export const LANDED_CARD = { title: 'The mammoths have landed', says: 'On the ground you marked out, a pen like any other.', button: 'Back to the park' } as const

/** R138 (1): an open park's day's line: no number to meet. */
export const OPEN_DAY = (r: Pick<DayReport, 'day' | 'guests'>): string => `Day ${r.day}: ${r.guests} guests.`

/** R138: the advisor's line when no next part of the Ice Age fits beside the staked ground (core, round eight). */
export const STAKE_NO_ROOM = 'No room beside the mammoths’ ground. Move what stands next to it.'

/** The last card, after the bell on a park whose night is behind it (round fourteen, step 3). */
export const LAST_CARD = { title: 'The float is done', says: 'The park is yours to build on.', button: 'Back to the park' } as const
/**
 * The last card's one line of the night (stranger L: "It did not mention the night, the dead or the pens"):
 * the lost by name, as the map's signs name them.
 */
export const LAST_NIGHT = (names: readonly string[]): string => (names.length === 0 ? 'Nobody was lost in the night.' : `The night took ${names.join(', ')}.`)

/**
 * The advisor's word while the lab's lanes are laid when Series A opens (04 4: "brown lanes are for keepers"), with the
 * animals they reach: it said "your pens’" while two of three went hungry (hand play, 2026-12-22).
 */
export const LANES_LAID = (names: readonly string[]): string => `Brown lanes are for keepers: the lab’s now reach ${namesSaid(names)}.`

/** The ask's unit beside its number (stranger G read 'Keep every animal fed. 440' as two goals and 440 as guests in all). */
export const GUESTS_A_DAY = 'guests a day'
export const PER_DAY = 'a day'

/** Under the strip's guests while the build goes on: what the next day will bring, not what it brought. */
export const FORECAST = 'expected'

/** The gate sign's pennant, as its accessible label and the pen card's one line (the picture says it on the plan). */
export const LACK_LABEL: Readonly<Record<Exclude<Lack, null>, string>> = {
  path: 'No path to its front',
  bowl: 'Hungry: no keeper reaches its back',
  eye: 'Guests can see the works',
}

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

/**
 * A small line under a letter's sentence, where the sentence names something the player has not met (round
 * fifteen: stranger I lost 25 minutes and the round to "a scene", never told what one was: 176 to 255).
 */
export const LETTER_NOTE: Readonly<Partial<Record<PartyId, string>>> = {
  // R148: towers open in Series B (TOWER.round); the letter that opens them says what makes one and where it is made.
  // Round twenty: what three of a kind is (stranger R never found one), and where to look: a platform's card says how near
  // it is (TOWER_SHORT). Round twenty-one: three lines on art's tall sheet (FB_VIEW.tallNoteChars); it took four.
  // Round twenty-three: stranger Y could not read "mark" in "three of one mark"; the kinds are named as the advisor names them.
  investors: `New: a platform that sees three of a kind, like three hunters, can be a themed viewing tower, ${Math.round(SCENE_BONUS * 100)}% more guests. Click a platform to see.`,
}

/** The one line at a day's end, by what the day decided. */
export const DAY_END: Readonly<Record<DayReport['verdict'], (r: DayReport, demand: number) => string>> = {
  // While the Act is breached the guests come and none count: say so (round thirteen's r3 frames: "0 guests of 1100" with 1232 on the paths).
  running: (r, demand) => (r.counted < r.guests ? `Day ${r.day}: ${r.guests} guests came; none count until the park meets the Act.` : `Day ${r.day}: ${r.counted} guests of ${demand}.`),
  met: (r, demand) => `Day ${r.day}: ${r.counted} guests of ${demand}. Done.`,
  bridge: (r, demand) => `Day ${r.day}: ${r.counted} of ${demand}. ${BRIDGE.days} more days, and less money next round.`,
  missed: (r, demand) => `Day ${r.day}: ${r.counted} of ${demand}. Missed; on to the next.`,
}

/** What the day did to the money, after its line (stranger N, 029: "Money jumped from $6.0M to $39.4M behind the card"). */
export const DAY_MONEY = (netM: number): string => (netM >= 0 ? ` The day made $${netM.toFixed(1)}M.` : ` The day cost $${Math.abs(netM).toFixed(1)}M.`)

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
  tower: 'Themed tower',
  towerAgain: 'Upgrade again',
} as const

/** R148: the threat meter's name, as its picture spells it (art/zoo's threatMeter) and as its label says it. */
export const THREAT_NAME = 'Threat'

/** R148: the advisor's line the first time the threat meter moves (twelve words at most). */
export const THREAT_FIRST = 'Threat needle moved. Hunters and big ones push it; keepers calm it.'

/** R148: the advisor's line the first time land is for sale, with its sign on the map. */
export const LAND_FIRST = 'The land next door is for sale. Click its sign to buy it.'

/** R148: a list of names as a person says it: "Fig", "Fig and Juno", "Fig, Juno and Otto". */
const namesSaid = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

/** R148: what a tower's card says it sees: its animals and their mark, and three quarters where it shares two with another. */
export const TOWER_SEES = (t: { readonly tag: Tag | null; readonly animals: readonly string[]; readonly sharedWith: string | null }): string =>
  t.tag === null ? 'No three of a kind in view now.'
    : `Sees ${namesSaid(t.animals)}: ${t.animals.length === 5 ? 'five' : 'three'} ${SCENE_NAME[t.tag]}.${t.sharedWith ? ` Two are ${t.sharedWith}’s tower’s too, so each draws three quarters.` : ''}`

/** A mark as the kinds that have it. */
const TOWER_KIND: Readonly<Record<Tag, string>> = { hunter: 'hunter', grazer: 'plant-eater', large: 'large animal', colossal: 'giant', jurassic: 'Jurassic animal', cretaceous: 'Cretaceous animal' }
/** Round twenty: a plain platform's card, how near it is to a tower: what it sees of the mark it sees most of. */
export const TOWER_SHORT = (have: number, tag: Tag): string =>
  have >= 2 ? `Its platform sees two kinds of ${TOWER_KIND[tag]}. With a third in sight a button here makes it a themed tower: more guests for all three.`
    : `A platform that sees three kinds of ${TOWER_KIND[tag]} can be made a themed tower, with a button here: more guests for all three.`

/** Round twenty: the advisor, while a held pen's spot would let a platform become a tower (null: the held pen's own). */
export const TOWER_OPENS = (name: string | null): string =>
  `Placed here, ${name === null ? 'its own' : `${name}’s`} platform could become a themed tower.`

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

/** Every species the screen names. */
export const NAMED_SPECIES = Object.keys(FB_SPECIES) as SpeciesId[]

/** Where a saved builder run stands, for the first screen: the round, the day, the guests so far; after the night, the morning or the bell. */
export const whereBuilt = (flow: { readonly park: FbPark }): string => {
  const { park } = flow
  const animals = `${park.pens.length === 1 ? 'One animal' : `${park.pens.length} animals`} in the park.`
  const after = park.attack?.ending ? (park.over ? ` ${AFTER_THE_BELL}` : ` ${THE_MORNING_AFTER}`) : ''
  return `${roundName(park.round)}, day ${park.day + 1}. ${animals}${after}`
}

/** The first screen's word for a run whose night is behind it (round fourteen). */
export const THE_MORNING_AFTER = 'The morning after.'
export const AFTER_THE_BELL = 'After the bell.'
