/**
 * The island's screen (07's build order, steps 7 and 8; R158), as values: `islandView` is everything the screen draws
 * and `islandClick` every click it makes, as `fbView` and `act` are for the six rounds' screen. The screen computes no
 * rule and the core gives it no words: a refusal is an id (`IslandRefusal['code']`), and the screen's lane owns the
 * words and pictures for each. The screen is reached only from the test door, never from the plain address
 * (plainAddress.test.ts).
 *
 * Step 7 drew locked land: the map, the landing, taking zones, crates as pens, the letters and the bridge. Step 8 opens
 * it (07 section 21): each zone of ours has its switch, with every setting's price now and its pay a month before the
 * click, and what hovering it would show (what it builds, the guests next month, the chip's new number); its sign (the
 * heads by kind in rows, the arrows, red heads, "+N", the keep with its suggestion); its fields; its rating chip and
 * card; its build bar, each piece with its price and what it would add now; the stable and riding; the hunt zone's
 * "Can be hunted" ticks; and the herd's month as it last ran. The animal bar offers each kind by the dozen or the crate.
 * Every preview is the rules' own: the click made on a copy and the month's end played on it (`endMonth`).
 */
import type { SpeciesId } from '../../contract/park.ts'
import {
  ISLAND_TOWN, ANIMAL_BAR, BEDS, FEES, FIELD, HUNT, ISLAND_BRIDGE, ISLAND_ICE, ISLAND_MAP, KEEP, LETTERS, PREY, SECURITY, SETTINGS, SIGN, SINGLE_KINDS, TERRAIN, ISLAND_LIGHTS, ISLAND_MAMMOTHS,
  isHunterKind, killOfKind, type HunterKind, type IslandTerrain, type LetterId, type PreyKind, type Setting,
} from '../data/island.ts'
import { cutReading } from './cut.ts'
import { farDrawOf, ridden } from './guests.ts'
import { holdsOf, type Holds } from './holds.ts'
import { eggPriceM, islandAct, onCoast, priceOfAct, roamRaisesStable } from './acts.ts'
import { fieldRipe, forecast, keepOf, redOf, signMonth, starvesIn, suggestedKeep } from './herd.ts'
import { letterDate, letterStalled, endMonth } from './month.ts'
import { bedsOf, coversOf } from './costs.ts'
import { ratingOf, ratingParts, type RatingPart } from './rating.ts'
import type { Island, IslandAct, IslandCut, IslandMorning, IslandRefusal, LetterOutcome, MonthReport, OurZone, StatementLead, Zone, ZoneBuildings, ZoneIndex, ZoneMonth } from './state.ts'
import { islandThreat } from './threat.ts'
import { asksTown, besideTown, isOurs, oursOf, resortNear, touchesOurs, zoneIndexOf } from './zones.ts'

/** A click the screen can make, or why it cannot now, with its price before the click (07 section 21). */
export type Offer = { readonly ok: true; readonly priceM: number } | { readonly ok: false; readonly refusal: IslandRefusal }

/** A button: the click it makes and its offer now. */
export interface Button { readonly click: IslandClick; readonly offer: Offer }

/** A pen standing in a zone of ours: the animal, its heads as the night counts them, its zoo name. */
export interface PenView {
  readonly species: SpeciesId
  readonly heads: number
  readonly name: string
  readonly fromZoo: boolean
  /** The zoo's coat (R150), carried from its crate; absent: as it came. */
  readonly coat?: string
  /** Its pen's stars at the zoo; absent: bought on the island. */
  readonly stars?: number
  /** Broken in the night and not yet mended: it draws nothing until the end of this month (ISLAND_MEND). */
  readonly mendsAt?: number
}

/** One setting on a zone's switch (07 rule 4, section 21 frames 2, 4 and 6): its button and what hovering it shows. */
export interface SettingView {
  readonly setting: Setting
  /** The zone is in it now: the lit button. */
  readonly lit: boolean
  /** The click `{ do: 'set', zone, to }`: its price now (the change, its track, its resort), or why not ('same' when lit, 'cash'). */
  readonly offer: Offer
  /** What the click raises (the hover's "Builds a track", "... and a resort"); none for the lit setting. */
  readonly builds: readonly ('track' | 'resort')[]
  /** The click raises the stable too (core seventeen, ISLAND_RIDING.raisesStable: Roam on a herd that can be ridden), its price in the offer and its riders in the pay. */
  readonly stable: boolean
  /** What the zone would take at the next month's end in this setting, nothing else done: the switch's "+$4M a month". */
  readonly payM: number
  /** The top bar's guests in beds at that month's end (the hover's preview). */
  readonly guests: number
  /**
   * R161 (3): the guests who would come at that month's end, beds or not, and the beds there would be (the click's
   * resort counted), so that a full resort reads as the limit: guests in beds are the lesser of the two (and of the seats).
   */
  readonly wanted: number
  readonly beds: number
  /** The chip's number in it, now (the hover's dashed chip). */
  readonly rating: number
  /** Core eighteen, step 3: Hunt's reason before the click; null on the other three settings and while the night is ahead. */
  readonly hunt: HuntShown | null
}

/**
 * What Hunt would do at the next month's end, nothing else done (core eighteen, step 3; 07 rules 8 and 13): what it pays,
 * what it costs the pack, what it does to the zone's safety, and who comes.
 */
export interface HuntShown {
  /** The pack shot at: its kind, its heads now and after the month (shot down to the keep, the young born first). */
  readonly kind: SpeciesId | null
  readonly heads: number
  readonly left: number
  /** Heads shot, and what the kills pay, $M (the hunter's own shot counted, when he has asked for it here). */
  readonly shot: number
  readonly killsM: number
  /** The guns who come (HUNT.party for each head shot), booking beds before the sightseers (their rooms are in `payM`). */
  readonly guns: number
  /** The zone's chip after the month's end in Hunt, beside `rating` (the chip now). */
  readonly ratingAfter: number
}

/** A row of heads on the sign: how many, and how many of them are red (meat-eaters only). */
export interface SignRow { readonly heads: number; readonly red: number }

/** One count on the sign: the kind, its heads now, next month's by the same arithmetic (the keep applied), its arrow, and its heads in rows. */
export interface SignCount {
  readonly kind: PreyKind | HunterKind
  readonly n: number
  readonly next: number
  /** One size, its direction only (07 section 6). */
  readonly arrow: 'up' | 'down' | 'flat'
  /** At most SIGN.perRow heads a row; the kind's rows share the sign's SIGN.rows. */
  readonly rows: readonly SignRow[]
  /** Heads beyond its rows: the sign's "+N" (0: none). */
  readonly more: number
  /**
   * Core eighteen (the island lane's 19:23Z; the owner: "if you spent forever painting a dinosaur, then that painted
   * dinosaur should show up a lot."): the coat the zoo painted its kind (coatOfKind), worn by a loose herd or pack of that
   * kind bought or bred on the island; absent: as it came. [core's reading]
   */
  readonly coat?: string
}

/** The keep beside the meat-eaters (rule 8, 07 section 6): "Keep off − +", the suggestion marked; after a click, the number. */
export interface KeepView {
  /** The keep, or null: off. */
  readonly n: number | null
  readonly suggested: number
  /** − and + from the keep, or from the suggestion while off; − is null at 0. */
  readonly minus: Button | null
  readonly plus: Button
  /** The keep set to the suggestion. */
  readonly suggest: Button
  /** The keep turned off; null while off. */
  readonly off: Button | null
}

/** A zone's sign at its corner (07 section 6): no plants count; a field shows as a field. */
export interface SignView {
  readonly prey: SignCount | null
  /**
   * The meat-eaters, with the heads that are red (raptors the herd cannot breed for) and, R161, "too soon": in how many
   * months one would first starve with the keep at the suggestion from its first red head (0: at this month's end), or
   * null when none would within SIGN.ahead months (herd.ts starvesIn). A drop made too soon shows it at the drop.
   */
  readonly pack: (SignCount & { readonly red: number; readonly starvesIn: number | null }) | null
  /** Shown from the zone's first red head or its first month on Hunt, whichever came first, or once a keep is set; else null. */
  readonly keep: KeepView | null
}

/** A field: the month it was planted, whether it feeds at this month's end, and the month it first does. */
export interface FieldView { readonly planted: number; readonly ripe: boolean; readonly feedsFrom: number }

/** The rating chip and its card (07 rule 10, section 10): the number and each term of the sum. */
export interface ChipView {
  readonly rating: number
  /** Where the number sits against the owner's band ("most comfortable between 3 and 7"). */
  readonly band: 'under' | 'in' | 'over'
  readonly parts: readonly { readonly part: RatingPart; readonly points: number }[]
}

export type BuildWhat = Extract<IslandAct, { readonly do: 'build' }>['what']
/** A piece on the zone's build bar: its price or why not, the points it would add to the chip now ("Station +3 $8M"), and whether the bar lights it. */
export interface PieceView {
  readonly what: BuildWhat
  readonly offer: Offer
  /** 0 for a piece that is not security, or one that would add nothing now. */
  readonly adds: number
  /** The bar lights it now (07 sections 2 and 15): the station, fence, guest shelter and escape under the band once the chip shows; the resort when the beds are full; the stable in a roam zone; the restaurant the month after a pack was cut to its keep. */
  readonly lit: boolean
}

/** What a zone of ours has besides its pens: everything section 21 draws on it. */
export interface OpenView {
  readonly setting: Setting
  /** The switch: Locked, Tours, Roam and Hunt, in that order. */
  readonly switch: readonly SettingView[]
  /** Null with no herd and no pack. */
  readonly sign: SignView | null
  readonly fields: readonly FieldView[]
  /** The click `{ do: 'plant', zone }`: a field's price, or why not ('most' at two). */
  readonly plant: Offer
  /** The build bar lights the field: after the zone's crash, when its prey arrow has pointed down two months running, or (ISLAND_LIGHTS) while a safari's prey wait for their first raptors. */
  readonly plantLit: boolean
  /** Null until the end of the first month the zone held animals. */
  readonly chip: ChipView | null
  readonly build: readonly PieceView[]
  /** Guests ride: a roam zone with a stable and FEES.rideHeads or more large plant-eaters. */
  readonly riding: boolean
  /** A hunt zone's animals ticked "Can be hunted", each the hunter's (rule 13). */
  readonly singles: readonly SpeciesId[]
  /** In a hunt zone, the tick for each kind that can have one: free for an animal already ours, else its egg price; empty elsewhere. */
  readonly tick: readonly { readonly species: SpeciesId; readonly offer: Offer }[]
  /**
   * A hunt zone's hunters (rule 13, step 10): how many they shoot at most a month (more for each step of the hunter's
   * quest), what a kill of its pack pays, and last month's shots and kill money; null outside a hunt zone.
   */
  readonly hunt: { readonly most: number; readonly killM: number; readonly shot: number; readonly killsM: number } | null
  /** The zone's last month's end (the herd's step, the cut, the guests, the crash), or null before its first. */
  readonly lastMonth: ZoneMonth | null
  /** Its guests last month less the month before's: the "−12" over its sign (0 before two months). */
  readonly guestsChange: number
}

/** What stands in a zone of ours, each piece and how many, and its track (the screen draws it; core sixteen). */
export type ZoneBuilt = ZoneBuildings & { readonly track: boolean }

/**
 * What a zone adds once taken, as the rules read it (R163 (1): land held "with price and what it adds"; core sixteen):
 * its plants (small prey they feed a month, a herd's C before fields) and its cover (prey the meat-eaters cannot reach),
 * its view (what a head of the same animals draws here against grass by the town's neighbour: the land's view times
 * the far-draw), whether a guest escape can stand on it (the coast), whether it is high land (the Ice Age's ground),
 * and whether a resort stands next to it (it opens without one). Nothing else of a zone is read by the rules.
 */
export interface LandAdds {
  readonly feeds: number
  readonly cover: number
  readonly view: number
  readonly guestEscape: boolean
  readonly high: boolean
  readonly resortNear: boolean
  /** Core eighteen (the island lane's 19:23Z): the zone is on the coast, the island's rim or beach (acts.ts onCoast), for art's coast mark. */
  readonly coast: boolean
}
/** The take's offer, with what the zone adds (the held tip's second line). */
export type TakeOffer = Offer & { readonly adds: LandAdds }

/** One square of the 8 by 6 map. */
export interface ZoneView {
  readonly zone: ZoneIndex
  readonly x: number
  readonly y: number
  readonly land: 'wild' | 'town' | 'ours'
  readonly terrain: IslandTerrain
  /** Zones from the town (0: the town's own). */
  readonly fromTown: number
  /** What taking it costs, $M (rule 2), shown on hover whether or not it can be taken now. */
  readonly priceM: number
  /** The click `{ do: 'take', zone }` now: its price, or why not ('ours', 'not-next-to-ours', 'cash'; the town: 'cash' while short of its price, else 'town'), and what the zone adds. */
  readonly take: TakeOffer
  /** Ours: its pens, in the order they were dropped; empty for wild land and the town. */
  readonly pens: readonly PenView[]
  readonly resorts: number
  /** Ours: what stands in it, each piece and how many, and its track; null for wild land and the town. */
  readonly built: ZoneBuilt | null
  /** Guests the zone sent to the beds at the last month's end (0 before the first). */
  readonly guests: number
  /** Ours: its switch, sign, fields, chip and build bar; null for wild land and the town. */
  readonly open: OpenView | null
}

/** The first zone as the player lands on it (rule 1): the airstrip along it, the control room, the resort beside it. */
export interface LandingView {
  readonly zone: ZoneIndex
  readonly airstrip: true
  readonly control: true
  readonly runway: boolean
  /** Beds in resorts over the island, and the seats the airstrip (or the runway) lands a month (rule 7). */
  readonly beds: number
  readonly seats: number
  /** The beds were full at the last month's end (guests in beds reached them): the resort's line and button come then (07 section 2). */
  readonly bedsFull: boolean
  /** More guests wanted to come last month than the seats land: the build bar lights the runway (07 section 2, minute 37). */
  readonly seatsFull: boolean
  /** The click `{ do: 'runway' }`: its price, or why not ('most' once built; 'night' while the night is ahead). */
  readonly buildRunway: Offer
}

/** A crate of the zoo's by the plane, and what it opens as: a pen of this animal, these heads, this name. */
export interface CrateView {
  readonly crate: number
  readonly species: SpeciesId
  readonly heads: number
  readonly name: string
  /** Its pen's stars at the zoo, 0 to 3. */
  readonly stars: number
  /** The pen it opens into when dropped on a zone of ours. */
  readonly opensAs: PenView
  /** The click `{ do: 'pen', zone, crate }` on each zone of ours, by zone: its price or why not ('cash'). */
  readonly drop: readonly { readonly zone: ZoneIndex; readonly offer: Offer }[]
}

/** A lot on the animal bar (07 section 21, frame 3: "Gallimimus 12 $12M"): dropped loose into a zone's herd or pack, or into a new pen. */
export interface LotView {
  readonly kind: PreyKind | HunterKind
  readonly heads: number
  /** Loose, the lot's price; penned, BUILD.pen's more. */
  readonly priceM: number
  /** On each zone of ours: loose (`{ do: 'herd' | 'pack', zone, kind, n }`: 'other-kind' where another kind lives) and penned (`{ do: 'buyPen', ... }`). */
  readonly drop: readonly { readonly zone: ZoneIndex; readonly loose: Button; readonly pen: Button }[]
}

/** The open letter on the top bar (rule 9): who asks, for how many guests in beds a month, by which month, and the count. */
export interface LetterView {
  readonly id: LetterId
  readonly ask: number
  /** Guests in beds at the last month's end (0 before the first). */
  readonly count: number
  /** The month it is due, months from the landing (the bridge's two months added once taken). */
  readonly by: number
  /** The bridge has been taken for this letter: its date moved by `ISLAND_BRIDGE.months`, `ISLAND_BRIDGE.loanM` paid in. */
  readonly bridged: boolean
  /** The count is stalled short with beds and seats to spare (month.ts letterStalled): the assistant's next idea is due (07 section 7). */
  readonly stalled: boolean
  /**
   * Core eighteen (ISLAND_TOWN): the investors' letter asks for a zone of ours beside the town as well as its guests;
   * `met` once one is ours, and the zones touching ours that would be (each one's price is its zone's offer). Null:
   * the letter asks for guests alone.
   */
  readonly town: { readonly met: boolean; readonly within: number; readonly zones: readonly ZoneIndex[] } | null
}

/**
 * The top bar (rule 9, R163 (4); core sixteen). While the day runs a letter is always open: deciding the third (the
 * investors', met or missed) rings the last bell, which is the cut (month.ts bellRung), so the bar goes from the
 * investors' letter straight to the night. Beside the letter, what the rules ask next within it: the Ice Age's ground
 * once its letter has come, else the T. rex the investors' guests ask for on the drive, else nothing. After the morning
 * (07 step 11) the day runs on with every letter closed (a letter open at the cut is closed by the night, R166 (4),
 * morning.ts): the mammoths until they land, then the town.
 */
export type TopBar =
  | { readonly kind: 'letter'; readonly letter: LetterView; readonly next: 'ice' | 'rex' | null }
  | { readonly kind: 'night' }
  /** After the morning, no letter open (07 step 11): the mammoths, their parts staked so far and the month they land, once every part is. */
  | { readonly kind: 'mammoths'; readonly zone: ZoneIndex | null; readonly parts: number; readonly of: number; readonly landsAt: number }
  /** After the mammoths (or with no Ice Age): the town, the goal left (07 section 9), at its price. */
  | { readonly kind: 'town'; readonly zone: ZoneIndex; readonly priceM: number }

/** The bridge (rule 9): what a letter short at its own date gets, once a letter. */
export interface BridgeView {
  readonly months: number
  readonly loanM: number
  /** Still to come for the open letter: short at `by`, it is taken at that month's end. */
  readonly ahead: boolean
}

export interface IslandView {
  /** Months since the landing: the top bar's "Month N". */
  readonly month: number
  /** The clock's month (the zoo's months before the move counted), for the screen that wants the year's calendar. */
  readonly clockMonth: number
  readonly cashM: number
  /** The top bar's threat meter, 0 to 1 (threat.ts; it decides nothing). */
  readonly threat: number
  /** Guests in beds at the last month's end (0 before the first). */
  readonly guests: number
  /** R161 (3): beside it, the guests who wanted to come at the last month's end (0 before the first) and the beds there are now. */
  readonly wanted: number
  readonly beds: number
  readonly map: { readonly w: number; readonly h: number }
  /** Every zone, row by row: index = y * map.w + x. */
  readonly zones: readonly ZoneView[]
  readonly town: ZoneIndex
  readonly landing: LandingView
  /** Crates still by the plane (an opened crate leaves the list). */
  readonly crates: readonly CrateView[]
  /** The animal bar, a lot of each kind (ANIMAL_BAR). */
  readonly animals: readonly LotView[]
  /** The open letter, or null once all three are decided. */
  readonly letter: LetterView | null
  /** What the top bar shows: never empty while the day runs (topBarOf). */
  readonly bar: TopBar
  readonly bridge: BridgeView
  /** How each letter so far came out, oldest first. */
  readonly decided: readonly LetterOutcome[]
  /** Set once the day has ended (the Ice Age's Nth part, or the last letter's bell), with who the day counted most. */
  readonly cut: CutView | null
  /** The Ice Age (rule 14), from its letter on; null before. N is not here: nothing on screen shows it. */
  readonly ice: IceView | null
  /** Core eighteen, step 4: the Ice Age seen coming, from the Tourist Board's letter until it is asked; null otherwise. */
  readonly iceAhead: IceAheadView | null
  /** The hunter (rule 12, section 8), from the month he comes; null before (and for a player who runs a safari, always). */
  readonly hunter: HunterView | null
  /** The restaurants (rule 8, step 10): heads above a keep served, after the hunt zones and before the sale. */
  readonly kitchen: KitchenView
  /** The investors' guests ask for a T. rex on the drive (07 section 8): their letter is open, no hunter came, none is on the island. */
  readonly rexAsked: boolean
  /** The morning after the night, once it has come; the strip shut until `stripOpens` after a run for the town. */
  readonly morning: (IslandMorning & { readonly stripShut: boolean }) | null
  /**
   * Core nineteen, step 1 (holds.ts): what holds the guests at this month's end (the beds, the seats, or the guests who
   * want to come), the animals that draw no one and why, and the one buy that lifts the count most (its click is the
   * screen's own); null while the night is ahead.
   */
  readonly holds: Holds | null
  /**
   * Core twenty, step 5 (R187, ISLAND_COSTS on): what last month's statement leads with: its largest cost, the building
   * that lost most, and whether the cash ended above or below the month before (state.ts StatementLead); null before
   * the first month's end and while the running costs are off. Data only: the words are the screen's.
   */
  readonly statement: StatementLead | null
}

/** The Ice Age on the screen: its letter's month, the high zones it can be marked on, the parts so far of seven, the stake. */
export interface IceView {
  readonly asked: number
  /** The marked zone, or null until it is marked. */
  readonly zone: ZoneIndex | null
  /** Parts so far, the marking the first, of `of` (ISLAND_ICE.parts). */
  readonly parts: number
  readonly of: number
  /** Stakes left this month (ISLAND_ICE.partsAMonth a month). */
  readonly stakesLeft: number
  /** Each high zone, with the marking's offer (its land's price where wild, free where ours; 'most' once one is marked). */
  readonly mark: readonly { readonly zone: ZoneIndex; readonly offer: Offer }[]
  /** The next part: `{ do: 'stake' }`. */
  readonly stake: Button
}

/**
 * Core eighteen, step 4 (a cold player met the investors' letter two months before the day ended and the Ice Age
 * unannounced): rule 14's letter seen a letter early. What is asked: the mammoths' ground, marked on high land in
 * `parts` parts. By when: `afterLetter` months into the investors' letter (`at`, once that letter is open). What stands
 * in its way: the letter not yet that far ('letter'), and no raptor safari of `needs.heads` run `needs.months` months nor
 * the hunter given his raptor ('safari').
 */
export interface IceAheadView {
  readonly parts: number
  /** The month it is asked at the earliest: the investors' letter's opening plus afterLetter; null while that letter is not open. */
  readonly at: number | null
  readonly afterLetter: number
  readonly needs: { readonly heads: number; readonly months: number }
  /** The raptor safari nearest to it now (most months run, then most heads): its zone, heads and months; null: none. */
  readonly safari: { readonly zone: ZoneIndex; readonly heads: number; readonly months: number } | null
  /** The hunter has had his raptor (the quest's first step paid), which asks for it as a safari does. */
  readonly hunterRaptor: boolean
  readonly waits: readonly ('letter' | 'safari')[]
  /** The high zones its ground can be marked on and what marking each costs (its land's price where wild, 0 where ours). */
  readonly ground: readonly { readonly zone: ZoneIndex; readonly priceM: number }[]
}

/** The hunter's quest (07 section 8): his ladder, the step he is on and what he wants next. */
export interface HunterView {
  readonly came: number
  readonly step: number
  /** What he asks for now and what it pays on top of the kill, or null once all four are paid. */
  readonly wants: { readonly species: SpeciesId; readonly payM: number; readonly killM: number } | null
  readonly ladder: readonly { readonly species: SpeciesId; readonly payM: number; readonly paid: boolean }[]
}

/** The restaurants: how many stand, the heads they serve a month together, and last month's served and takings. */
export interface KitchenView { readonly restaurants: number; readonly covers: number; readonly served: number; readonly takeM: number }

/** The cut, with the three the day counted most (rule 17): the first leads. Nothing of it is shown in words (07 section 12). */
export interface CutView extends IslandCut {
  readonly leaders: readonly { readonly species: SpeciesId; readonly name: string; readonly zone: ZoneIndex; readonly attention: number; readonly eldestOf: 'herd' | 'pack' | null }[]
}

/** A click on the island's screen: every act of the day, the Ice Age's marking and stakes included (07 step 10), and the month's end. */
export type IslandClick =
  | IslandAct
  /** The month runs out: its end is played (07 section 6's step, the guests, the letter, the bridge). */
  | { readonly do: 'endMonth' }

export type ClickOutcome =
  | { readonly ok: true; readonly island: Island; readonly priceM: number; readonly month: MonthReport | null }
  | { readonly ok: false; readonly refusal: IslandRefusal }

/** The day is cut and its night not yet played: nothing is clicked until the morning. */
const nightAhead = (island: Island): boolean => island.cut !== null && island.morning === null

const offerOf = (island: Island, a: IslandAct): Offer => {
  const p = priceOfAct(island, a)
  if (!p.ok) return p
  return p.priceM > island.cashM ? { ok: false, refusal: { code: 'cash', priceM: p.priceM, cashM: island.cashM } } : p
}
const button = (island: Island, click: Exclude<IslandClick, { do: 'endMonth' }>): Button => ({ click, offer: offerOf(island, click) })

/** The act made on a copy whatever the cash (a preview shows what a click would do before the player can pay), or null where it is not allowed. */
function tried(island: Island, a: IslandAct): Island | null {
  const p = priceOfAct(island, a)
  if (!p.ok) return null
  const r = islandAct({ ...island, cashM: Math.max(island.cashM, p.priceM) }, a)
  return r.ok ? { ...r.island, cashM: r.island.cashM - Math.max(0, p.priceM - island.cashM) } : null
}


export type Next = { readonly payM: number; readonly guests: number; readonly wanted: number; readonly beds: number; readonly hunt: HuntShown | null }
/** Hunt's numbers off a month's end played on a copy (null when the zone is not in Hunt there). */
function huntShown(before: Island, zone: ZoneIndex, report: MonthReport): HuntShown | null {
  const z = before.zones[zone]
  const row = report.zones.find((r) => r.zone === zone)
  if (!z || !isOurs(z) || z.use.setting !== 'hunt' || !row) return null
  return { kind: z.pack?.kind ?? null, heads: z.pack?.n ?? 0, left: row.hunters, shot: row.shot, killsM: row.killsM, guns: row.shot * HUNT.party, ratingAfter: row.rating }
}
/** The month's end played on a copy: what the zone would take, the guests in beds, the guests who would come, and the beds. */
function nextMonth(island: Island, zone: ZoneIndex): Next {
  if (nightAhead(island)) return { payM: 0, guests: 0, wanted: 0, beds: bedsOf(island), hunt: null }
  const r = endMonth(island).report
  return { payM: r.zones.find((z) => z.zone === zone)?.takingsM ?? 0, guests: r.filled, wanted: r.wanted, beds: bedsOf(island), hunt: huntShown(island, zone, r) }
}

const arrowOf = (d: number): SignCount['arrow'] => (d > 0 ? 'up' : d < 0 ? 'down' : 'flat')

/** The sign's rows: each kind its rows of SIGN.perRow, sharing SIGN.rows; the kind with more rows gives one up while they do not fit. */
function rowsOf(counts: readonly { n: number; red: number }[]): { rows: SignRow[]; more: number }[] {
  const want = counts.map((c) => Math.ceil(c.n / SIGN.perRow))
  while (want.reduce((s, x) => s + x, 0) > SIGN.rows) {
    const i = want.indexOf(Math.max(...want))
    want[i]!--
  }
  return counts.map((c, k) => {
    const shown = Math.min(c.n, want[k]! * SIGN.perRow)
    // Red heads are drawn last: the raptors beyond what the herd breeds for.
    let red = Math.min(c.red, shown)
    const rows: SignRow[] = []
    for (let left = shown; left > 0; left -= SIGN.perRow) rows.push({ heads: Math.min(SIGN.perRow, left), red: 0 })
    for (let r = rows.length - 1; r >= 0 && red > 0; r--) { const take = Math.min(red, rows[r]!.heads); rows[r] = { heads: rows[r]!.heads, red: take }; red -= take }
    return { rows, more: c.n - shown }
  })
}

/** Core eighteen: the coat the zoo painted a kind, read off its pens on the island (in zone order) and then its crates; null: none painted. */
export function coatOfKind(island: Pick<Island, 'zones' | 'crates'>, kind: SpeciesId): string | null {
  for (const z of island.zones) if (z.land === 'ours') for (const p of z.pens) if (p.species === kind && p.coat) return p.coat
  for (const c of island.crates) if (c.species === kind && c.coat) return c.coat
  return null
}

function signOf(island: Island, z: OurZone, zone: ZoneIndex, keepShown: boolean): SignView | null {
  if (!z.herd && !z.pack) return null
  const m = signMonth(island)
  const f = forecast(z, m)
  const red = redOf(z, m)
  const [preyRows, packRows] = rowsOf([{ n: z.herd?.n ?? 0, red: 0 }, { n: z.pack?.n ?? 0, red }])
  const coat = (kind: SpeciesId): { coat?: string } => { const c = coatOfKind(island, kind); return c ? { coat: c } : {} }
  const prey: SignCount | null = z.herd ? { kind: z.herd.kind, n: z.herd.n, next: z.herd.n + f.prey, arrow: arrowOf(f.prey), ...preyRows!, ...coat(z.herd.kind) } : null
  const pack = z.pack ? { kind: z.pack.kind, n: z.pack.n, next: z.pack.n + f.hunters, arrow: arrowOf(f.hunters), ...packRows!, red, starvesIn: starvesIn(z, m), ...coat(z.pack.kind) } : null
  let keep: KeepView | null = null
  if (keepShown && z.use.setting !== 'locked') {
    const n = keepOf(z)
    const suggested = suggestedKeep(z, m)
    const from = n ?? suggested
    const k = (to: number | null): Button => button(island, { do: 'keep', zone, n: to })
    keep = { n, suggested, minus: from > 0 ? k(from - 1) : null, plus: k(from + 1), suggest: k(suggested), off: n === null ? null : k(null) }
  }
  return { prey, pack, keep }
}

const SECURITY_PIECES: readonly BuildWhat[] = ['station', 'fence', 'moat', 'armoury', 'guestShelter', 'guestEscape']
/** The pieces the bar lights under the band (07 section 2, minute 10.5: "Station +3 $8M", "Fence +2 $4M", "Guest shelter +1 $3M", "Guest escape +1 $6M"). */
const LIT_UNDER_BAND: readonly BuildWhat[] = ['station', 'fence', 'guestShelter', 'guestEscape']
const BAR: readonly BuildWhat[] = [...SECURITY_PIECES, 'resort', 'track', 'stable', 'restaurant']

/** What the current month's end would bring with nothing more done (the lit setting's numbers), or null while the night is ahead. */
function baseOf(island: Island, zone: ZoneIndex, report: MonthReport | null): Next | null {
  return report && { payM: report.zones.find((r) => r.zone === zone)?.takingsM ?? 0, guests: report.filled, wanted: report.wanted, beds: bedsOf(island), hunt: huntShown(island, zone, report) }
}

/**
 * A zone of ours's switch (07 rule 4, section 21 frames 2, 4 and 6): Locked, Tours, Roam and Hunt, each with its price
 * now and what its hover shows, the click made on a copy and the month's end played on it. `base` is the lit setting's
 * (the month's end as things stand); a scripted player reading the switch passes none and it is played here.
 */
export function switchOf(island: Island, zone: ZoneIndex, base: Next | null = nightAhead(island) ? null : baseOf(island, zone, endMonth(island).report)): readonly SettingView[] {
  const z = island.zones[zone]
  if (!z || !isOurs(z)) return []
  const rating = ratingOf(island, z)
  return SETTINGS.map((to): SettingView => {
    if (to === z.use.setting) return { setting: to, lit: true, offer: { ok: false, refusal: { code: 'same' } }, builds: [], stable: false, payM: base?.payM ?? 0, guests: base?.guests ?? 0, wanted: base?.wanted ?? 0, beds: base?.beds ?? bedsOf(island), rating, hunt: base?.hunt ?? null }
    const after = tried(island, { do: 'set', zone, to })
    const track = z.use.setting !== 'locked' && z.use.track
    const builds: ('track' | 'resort')[] = [...(to === 'tours' && !track ? ['track' as const] : []), ...(to !== 'locked' && !resortNear(island, z) ? ['resort' as const] : [])]
    const next = after ? nextMonth(after, zone) : { payM: 0, guests: 0, wanted: 0, beds: bedsOf(island), hunt: null }
    const az = after?.zones[zone]
    return { setting: to, lit: false, offer: offerOf(island, { do: 'set', zone, to }), builds, stable: roamRaisesStable(z, to), ...next, rating: az && isOurs(az) && after ? ratingOf(after, az) : rating }
  })
}

function openOf(island: Island, z: OurZone, zone: ZoneIndex, base: Next | null, bedsFull: boolean): OpenView {
  const history = island.history
  const mine = (h: (typeof history)[number] | undefined): ZoneMonth | null => h?.zones.find((x) => x.zone === zone) ?? null
  const lastMonth = mine(history[history.length - 1])
  const before = mine(history[history.length - 2])
  const rating = ratingOf(island, z)
  const held = history.some((h) => mine(h)?.holds)
  const chip: ChipView | null = held ? { rating, band: rating < SECURITY.bandLow ? 'under' : rating > SECURITY.bandHigh ? 'over' : 'in', parts: ratingParts(island, z) } : null
  const cutLast = !!lastMonth && lastMonth.moved + lastMonth.served + lastMonth.sold > 0
  const build = BAR.map((what): PieceView => {
    const offer = offerOf(island, { do: 'build', zone, what })
    const after = SECURITY_PIECES.includes(what) ? tried(island, { do: 'build', zone, what }) : null
    const az = after?.zones[zone]
    const adds = after && az && isOurs(az) ? ratingOf(after, az) - rating : 0
    const lit =
      what === 'resort' ? bedsFull :
      what === 'stable' ? z.use.setting === 'roam' && offer.ok :
      what === 'restaurant' ? cutLast && offer.ok :
      LIT_UNDER_BAND.includes(what) ? chip !== null && rating < SECURITY.bandLow && adds > 0 : false
    return { what, offer, adds, lit }
  })
  const m = signMonth(island)
  const keepShown = z.use.setting === 'hunt' || keepOf(z) !== null || history.some((h) => { const x = mine(h); return !!x && (x.red > 0 || x.setting === 'hunt') }) || redOf(z, m) > 0
  const preyDown = !!z.herd && forecast(z, m).prey < 0 && !!lastMonth && !!before && lastMonth.prey < before.prey
  const large = z.herd ? PREY[z.herd.kind].large : false
  // Core sixteen: a safari's small prey waiting for its first raptors (the prey doubling, 07 section 2).
  const waitsForRaptors = !!z.herd && !large && !z.pack && z.use.setting === 'tours'
  return {
    setting: z.use.setting,
    switch: switchOf(island, zone, base),
    sign: signOf(island, z, zone, keepShown),
    fields: z.fields.map((f) => ({ planted: f.planted, ripe: fieldRipe(f, island.month), feedsFrom: f.planted + FIELD.months })),
    plant: offerOf(island, { do: 'plant', zone }),
    plantLit: z.fields.length < FIELD.most && (z.crashes > 0 || preyDown || (ISLAND_LIGHTS.fieldWhilePreyDoubles && waitsForRaptors)),
    chip,
    build,
    riding: ridden(z),
    singles: z.use.setting === 'hunt' ? z.use.singles : [],
    tick: z.use.setting === 'hunt' ? SINGLE_KINDS.map((species) => ({ species, offer: offerOf(island, { do: 'single', zone, species }) })) : [],
    lastMonth,
    guestsChange: lastMonth && before ? lastMonth.guests - before.guests : 0,
    hunt: z.use.setting === 'hunt'
      ? { most: HUNT.most + HUNT.perStep * island.quest.step, killM: z.pack ? killOfKind(z.pack.kind) : 0, shot: lastMonth?.shot ?? 0, killsM: lastMonth?.killsM ?? 0 }
      : null,
  }
}

export function islandView(island: Island): IslandView {
  const last = island.history[island.history.length - 1]
  const sent = new Map((last?.zones ?? []).map((s) => [s.zone, s.guests]))
  const beds = bedsOf(island)
  const seats = island.runway ? BEDS.runwaySeats : BEDS.airstripSeats
  const bedsFull = beds > 0 && (last?.filled ?? 0) >= beds
  const first = nightAhead(island) ? null : endMonth(island)
  const base = first?.report ?? null
  const zones: ZoneView[] = island.zones.map((z, zone) => ({
    zone,
    x: z.x,
    y: z.y,
    land: z.land,
    terrain: z.terrain,
    fromTown: z.fromTown,
    priceM: z.priceM,
    take: { ...offerOf(island, { do: 'take', zone }), adds: addsOf(island, z) },
    pens: isOurs(z) ? z.pens.map((p) => ({ species: p.species, heads: p.heads, name: p.name, fromZoo: p.fromZoo, ...(p.coat ? { coat: p.coat } : {}), ...(p.stars !== undefined ? { stars: p.stars } : {}), ...(p.mendsAt !== undefined && island.month < p.mendsAt ? { mendsAt: p.mendsAt } : {}) })) : [],
    resorts: isOurs(z) ? z.buildings.resorts : 0,
    built: isOurs(z) ? { ...z.buildings, track: z.use.setting !== 'locked' && z.use.track } : null,
    guests: sent.get(zone) ?? 0,
    open: isOurs(z) ? openOf(island, z, zone, baseOf(island, zone, base), bedsFull) : null,
  }))
  const oursAt = island.zones.flatMap((z, i) => (isOurs(z) ? [i] : []))
  const crates: CrateView[] = island.crates.flatMap((c, crate) =>
    c.heads > 0
      ? [{
          crate, species: c.species, heads: c.heads, name: c.name, stars: c.stars,
          opensAs: { species: c.species, heads: c.heads, name: c.name, fromZoo: true, stars: c.stars, ...(c.coat ? { coat: c.coat } : {}) },
          drop: oursAt.map((zone) => ({ zone, offer: offerOf(island, { do: 'pen', zone, crate }) })),
        }]
      : [])
  const animals: LotView[] = ANIMAL_BAR.map(({ kind, heads }) => {
    const loose = (zone: ZoneIndex): Button => button(island, isHunterKind(kind) ? { do: 'pack', zone, kind, n: heads } : { do: 'herd', zone, kind: kind as PreyKind, n: heads })
    // What the bar charges wherever the lot goes: the T. rex penned (07: "A T. rex from the bar, penned"), the rest loose
    // at the egg price. Priced once on the landing, a lot read $0M whenever the landing refused it (another kind lives
    // there) and then charged its full price on the zone it went to (island round four; docs/play/island-aa: "$0M" then
    // −$16M to −$32M).
    const priced = kind === 'tyrannosaurus' ? priceOfAct(island, { do: 'buyPen', zone: island.landing, species: kind, heads }) : { ok: true as const, priceM: heads * eggPriceM(island, kind) }
    return {
      kind, heads,
      priceM: priced.ok ? priced.priceM : 0,
      drop: oursAt.map((zone) => ({ zone, loose: loose(zone), pen: button(island, { do: 'buyPen', zone, species: kind, heads }) })),
    }
  })
  const L = LETTERS[island.letters.open]
  const town = L && asksTown(L.id) ? { met: besideTown(island), within: ISLAND_TOWN.from, zones: island.zones.flatMap((z, i) => (z.land === 'wild' && z.fromTown <= ISLAND_TOWN.from && touchesOurs(island, z) ? [i] : [])) } : null
  const letter: LetterView | null = L ? { id: L.id, ask: L.ask, count: last?.filled ?? 0, by: island.letters.by, bridged: island.letters.bridged, stalled: letterStalled(island), town } : null
  const rexAsked = L?.id === 'investors' && island.quest.comes === null && !island.zones.some((z) => isOurs(z) && (z.pens.some((p) => p.species === 'tyrannosaurus') || z.pack?.kind === 'tyrannosaurus'))
  return {
    month: island.month,
    clockMonth: island.lease.movedMonth + island.month,
    cashM: island.cashM,
    threat: islandThreat(island),
    guests: last?.filled ?? 0,
    wanted: last?.wanted ?? 0,
    beds,
    map: { w: ISLAND_MAP.w, h: ISLAND_MAP.h },
    zones,
    town: island.town,
    landing: {
      zone: island.landing, airstrip: true, control: true, runway: island.runway,
      beds,
      seats,
      bedsFull,
      seatsFull: !island.runway && (last?.wanted ?? 0) > seats,
      buildRunway: offerOf(island, { do: 'runway' }),
    },
    crates,
    animals,
    letter,
    bar: topBarOf(island, letter, rexAsked),
    bridge: {
      months: ISLAND_BRIDGE.months,
      loanM: ISLAND_BRIDGE.loanM,
      ahead: L !== undefined && !island.letters.bridged && island.letters.by === letterDate(island, island.letters.open),
    },
    decided: island.letters.decided,
    cut: island.cut ? { ...island.cut, leaders: cutReading(island).leaders.map((e) => ({ species: e.species, name: e.name, zone: e.zone, attention: e.attention, eldestOf: e.eldestOf })) } : null,
    ice: iceOf(island),
    iceAhead: iceAheadOf(island),
    hunter: hunterOf(island),
    kitchen: {
      restaurants: oursOf(island).filter((z) => z.buildings.restaurant).length,
      covers: coversOf(island),
      served: last?.zones.reduce((s, z) => s + z.served, 0) ?? 0,
      takeM: last?.kitchenM ?? 0,
    },
    rexAsked,
    morning: island.morning ? { ...island.morning, stripShut: island.month < island.morning.stripOpens } : null,
    holds: first && holdsOf(island, first),
    statement: island.history.at(-1)?.lead ?? null,
  }
}

/** What a zone adds once taken (LandAdds): the rules' own readings of its land, its place and its neighbours. */
function addsOf(island: Island, z: Zone): LandAdds {
  const t = TERRAIN[z.terrain]
  return {
    feeds: t.feeds,
    cover: t.cover,
    view: Math.round(t.view * farDrawOf(z.fromTown) * 100) / 100,
    guestEscape: island.readings.guestEscape !== 'sim' || onCoast(z),
    high: z.terrain === 'high',
    resortNear: resortNear(island, z),
    coast: onCoast(z),
  }
}

/** The top bar (TopBar): the open letter and what is asked next within it, or the night once the day is cut. */
function topBarOf(island: Island, letter: LetterView | null, rexAsked: boolean): TopBar {
  if (nightAhead(island)) return { kind: 'night' }
  if (letter) return { kind: 'letter', letter, next: island.ice.asked !== null && island.ice.landed == null ? 'ice' : rexAsked ? 'rex' : null }
  const ice = island.ice
  if (ice.asked !== null && ice.landed == null) return { kind: 'mammoths', zone: ice.zone, parts: ice.parts, of: ISLAND_ICE.parts, landsAt: ice.asked + ISLAND_MAMMOTHS.landMonths }
  return { kind: 'town', zone: island.town, priceM: island.zones[island.town]!.priceM }
}

function iceOf(island: Island): IceView | null {
  const ice = island.ice
  if (ice.asked === null) return null
  return {
    asked: ice.asked,
    zone: ice.zone,
    parts: ice.parts,
    of: ISLAND_ICE.parts,
    stakesLeft: Math.max(0, ISLAND_ICE.partsAMonth - ice.stakedThisMonth),
    mark: island.zones.flatMap((z, zone) => (z.terrain === 'high' ? [{ zone, offer: offerOf(island, { do: 'ice', zone }) }] : [])),
    stake: button(island, { do: 'stake' }),
  }
}

function iceAheadOf(island: Island): IceAheadView | null {
  const investors = LETTERS.findIndex((L) => L.id === 'investors')
  if (island.ice.asked !== null || island.cut || island.letters.open < investors - 1 || island.letters.open > investors) return null
  const opened = island.letters.openedAt.investors ?? null
  const at = island.letters.open === investors && opened !== null ? opened + ISLAND_ICE.afterLetter : null
  const safaris = oursOf(island).flatMap((z) =>
    z.use.setting === 'tours' && z.pack?.kind === 'velociraptor' && z.toursSince !== null ? [{ zone: zoneIndexOf(z), heads: z.pack.n, months: island.month - z.toursSince }] : [])
  const safari = [...safaris].sort((a, b) => b.months - a.months || b.heads - a.heads || a.zone - b.zone)[0] ?? null
  const hunterRaptor = island.quest.step >= 1
  const ready = hunterRaptor || safaris.some((x) => x.heads >= ISLAND_ICE.safariHeads && x.months >= ISLAND_ICE.safariMonths)
  const waits: ('letter' | 'safari')[] = [...(at === null || island.month < at ? ['letter' as const] : []), ...(ready ? [] : ['safari' as const])]
  return {
    parts: ISLAND_ICE.parts, at, afterLetter: ISLAND_ICE.afterLetter, needs: { heads: ISLAND_ICE.safariHeads, months: ISLAND_ICE.safariMonths },
    safari, hunterRaptor, waits,
    ground: island.zones.flatMap((z, zone) => (z.terrain === 'high' && z.land !== 'town' ? [{ zone, priceM: z.land === 'wild' ? z.priceM : 0 }] : [])),
  }
}

function hunterOf(island: Island): HunterView | null {
  const q = island.quest
  if (q.comes === null) return null
  const want = HUNT.quest[q.step]
  return {
    came: q.comes,
    step: q.step,
    wants: want ? { species: want.kind, payM: want.payM, killM: killOfKind(want.kind) } : null,
    ladder: HUNT.quest.map((s, i) => ({ species: s.kind, payM: s.payM, paid: i < q.step })),
  }
}

/** One click: refused (nothing changed) when it cannot be made; the month's end returns its report. */
export function islandClick(island: Island, click: IslandClick): ClickOutcome {
  if (click.do === 'endMonth') {
    if (nightAhead(island)) return { ok: false, refusal: { code: 'night' } }
    const end = endMonth(island)
    return { ok: true, island: end.island, priceM: 0, month: end.report }
  }
  const r = islandAct(island, click)
  return r.ok ? { ok: true, island: r.island, priceM: r.priceM, month: null } : r
}
