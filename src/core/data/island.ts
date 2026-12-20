/**
 * The island's numbers (docs/design/07-island.md, R155): the day on the island as rules, read by src/core/island only.
 * Each number carries one word for where it comes from:
 *   [owner]  his words in docs/owner-notes.md ("Zoo, then island", "Corrections to 06"), quoted where it is a sentence;
 *   [built]  the game as built (a constant of src/core/data/frontBack.ts, named);
 *   [sim]    measured: set by docs/design/round-5/synthesis/sim.mjs against a target 07 section 20 prints;
 *   [guess]  07's guess (or a draft's guess it kept), not measured against anything.
 * 07 section 18's open decisions (the owner's to overturn) each sit behind one constant or one function, named there.
 */
import type { SpeciesId } from '../../contract/park.ts'

/**
 * The island rules' edition: bump it when a rule's code (not a number here) changes what a saved island plays, so a
 * save made under the old rules is refused (src/core/island/save.ts; the stamp also covers every table here).
 */
export const ISLAND_RULES_EDITION = 4

/** The plant-eaters a zone's herd can be, and the meat-eaters its pack can be (07 rule 4: one herd and one pack a zone). */
export type PreyKind = 'gallimimus' | 'stegosaurus' | 'triceratops' | 'diplodocus'
export type HunterKind = 'velociraptor' | 'dilophosaurus' | 'tyrannosaurus'
export const PREY_KINDS: readonly PreyKind[] = ['gallimimus', 'stegosaurus', 'triceratops', 'diplodocus']
export const HUNTER_KINDS: readonly HunterKind[] = ['velociraptor', 'dilophosaurus', 'tyrannosaurus']
export const isHunterKind = (k: SpeciesId): k is HunterKind => (HUNTER_KINDS as readonly SpeciesId[]).includes(k)

export type IslandTerrain = 'grass' | 'forest' | 'scrub' | 'beach' | 'high'
/** A zone's setting (07 rule 4). [owner] "completely locked down, vehicle tours only, free to roam, free to hunt" */
export type Setting = 'locked' | 'tours' | 'roam' | 'hunt'
export const SETTINGS: readonly Setting[] = ['locked', 'tours', 'roam', 'hunt']
export type OpenSetting = Exclude<Setting, 'locked'>

/** 07 rules 1 and 2, and section 4: the grid, the town, the landing. */
export const ISLAND_MAP = {
  /** 8 by 6 zones. [guess, 06's] */
  w: 8,
  h: 6,
  /** A zone is 15 by 10 cells, a quarter of the zoo's 30 by 20 site: 360 by 240 m at the night's 24 m a cell. [sim; built: SITE] */
  zoneCells: { w: 15, h: 10 },
  /** The landing's column, counted from 0 (07's "column 2"). [owner] "you basically start 3/4 of the way across the island from the one town" */
  landingX: 1,
  /** The town's column, counted from 0 (07's "column 8"), on row 2 or 3. [owner, as above] */
  townX: 7,
  /** Two zones of high land in the middle columns (from 0: 3 to 5), the Ice Age's ground. [guess] */
  highZones: 2,
  highColumns: [3, 5],
  /** A rim zone turns to beach this often. [guess] */
  rimBeach: 0.3,
  /**
   * The land by zones from the town: from `from` zones out, each kind up to its share of a draw (in order); the last
   * kind takes the rest. [guess: sim.mjs's island]
   */
  terrainByDistance: [
    { from: 5, kinds: [['scrub', 0.45], ['forest', 0.85], ['grass', 1]] },
    { from: 3, kinds: [['grass', 0.5], ['forest', 0.78], ['scrub', 1]] },
    { from: 0, kinds: [['grass', 0.5], ['forest', 0.7], ['beach', 1]] },
  ] as readonly { readonly from: number; readonly kinds: readonly (readonly [IslandTerrain, number])[] }[],
} as const

/** 07 rule 2: what taking a zone costs. [guess] */
export const LAND_PRICE = {
  takeM: 4,
  perPersonM: 1.5,
  /** People by zones from the town (Chebyshev): 400 in it, 30 next to it, 10 two off, 3 three off, none beyond. [guess] */
  people: [400, 30, 10, 3, 0],
} as const

/** 07 rule 3: what a zone's plants feed in small prey, its cover (prey the meat-eaters cannot reach) and its view. [guess; forest's view sim: 0.5 -> 0.4] */
export const TERRAIN: Readonly<Record<IslandTerrain, { readonly feeds: number; readonly cover: number; readonly view: number }>> = {
  grass: { feeds: 80, cover: 4, view: 1.0 },
  forest: { feeds: 48, cover: 12, view: 0.4 },
  scrub: { feeds: 32, cover: 6, view: 0.7 },
  beach: { feeds: 16, cover: 0, view: 0.8 },
  high: { feeds: 24, cover: 8, view: 1.2 },
}

/** 07 rule 3: a field. [guess] (his "introduce certain plants": one kind of field) */
export const FIELD = { priceM: 2, feeds: 16, most: 2, months: 2 } as const

/**
 * Core sixteen, step 2: what the build bar and the top bar light so that a month with something worth doing says so
 * (the coordinator rules on each; one not taken comes out here). [mine: measured, tools/island-idle.ts and
 * tools/island-first-hour.ts --idle]
 *   fieldWhilePreyDoubles: the field is lit on a zone whose herd waits for its first raptors (a herd, no pack, not
 *     locked): the month the prey double in has something to plant. Undo: false (lit only after a crash or a falling herd).
 *   stallFlatMonths: the letter's count is stalled (the assistant's next idea, 07 section 7) when it has not risen
 *     over this many month's ends, short of the ask, with beds and seats to spare. Undo: 3 (sim.mjs's three months).
 */
export const ISLAND_LIGHTS = { fieldWhilePreyDoubles: true, stallFlatMonths: 2 } as const

/**
 * The kinds on the island (07 rules 6, 8, 13 and section 6). draw: sightseers a month a head; eggM: the price a head
 * ("Egg prices stay as listed", rule 8); b: births a head a month; weight: small heads of plants a head eats; eats: the
 * size of prey a meat-eater eats, n a month a head; young: young a fed head a month; killM: a hunter's kill pays.
 * [guess, all; T. rex's eats 0.5 a month is sim.mjs's (R158; 07 had written one large a month, its undo)]
 */
export interface PreySpec { readonly draw: number; readonly eggM: number; readonly b: number; readonly weight: number; readonly killM: number; readonly large: boolean }
export interface HunterSpec { readonly draw: number; readonly eggM: number; readonly eats: 'small' | 'large'; readonly n: number; readonly young: number; readonly killM: number }
export const PREY: Readonly<Record<PreyKind, PreySpec>> = {
  gallimimus: { draw: 1, eggM: 1, b: 0.5, weight: 1, killM: 0.5, large: false },
  stegosaurus: { draw: 3, eggM: 4, b: 0.35, weight: 3, killM: 8, large: true },
  triceratops: { draw: 3, eggM: 5, b: 0.35, weight: 3, killM: 10, large: true },
  /** killM 15: 07 rule 13 names no price for it; sim.mjs's. [sim] */
  diplodocus: { draw: 6, eggM: 8, b: 0.25, weight: 5, killM: 15, large: true },
}
export const HUNTER: Readonly<Record<HunterKind, HunterSpec>> = {
  velociraptor: { draw: 5, eggM: 2, eats: 'small', n: 1, young: 0.5, killM: 4 },
  dilophosaurus: { draw: 3, eggM: 2.5, eats: 'small', n: 1, young: 0.3, killM: 5 },
  tyrannosaurus: { draw: 25, eggM: 30, eats: 'large', n: 0.5, young: 0, killM: 60 },
}
export const drawOfKind = (k: SpeciesId): number => (isHunterKind(k) ? HUNTER[k].draw : PREY[k as PreyKind].draw)
export const eggOfKind = (k: SpeciesId): number => (isHunterKind(k) ? HUNTER[k].eggM : PREY[k as PreyKind].eggM)
export const killOfKind = (k: SpeciesId): number => (isHunterKind(k) ? HUNTER[k].killM : PREY[k as PreyKind].killM)
export const isLargeKind = (k: SpeciesId): boolean => (isHunterKind(k) ? k === 'tyrannosaurus' : PREY[k as PreyKind].large)

/** What each building costs and its upkeep a month (07 rules 4, 7, section 7). [guess; station 8 and 0.4 built: FB_BUILDING.station; control 4 built] */
export type IslandBuilding = 'airstrip' | 'runway' | 'resort' | 'control' | 'station' | 'armoury' | 'track' | 'restaurant' | 'pen' | 'fence' | 'moat' | 'stable' | 'guestShelter' | 'guestEscape'
export const BUILD: Readonly<Record<IslandBuilding, { readonly priceM: number; readonly upkeepM: number }>> = {
  airstrip: { priceM: 15, upkeepM: 1 },
  runway: { priceM: 20, upkeepM: 0 },
  resort: { priceM: 12, upkeepM: 0.6 },
  control: { priceM: 4, upkeepM: 0 },
  station: { priceM: 8, upkeepM: 0.4 },
  armoury: { priceM: 11, upkeepM: 0.4 },
  track: { priceM: 3, upkeepM: 0.2 },
  restaurant: { priceM: 6, upkeepM: 0.3 },
  pen: { priceM: 1, upkeepM: 0.1 },
  fence: { priceM: 4, upkeepM: 0 },
  moat: { priceM: 10, upkeepM: 0 },
  stable: { priceM: 10, upkeepM: 0.4 },
  guestShelter: { priceM: 3, upkeepM: 0.1 },
  guestEscape: { priceM: 6, upkeepM: 0.2 },
}
/**
 * Core seventeen, step 2 ("one right answer"; stranger X set ten zones of ten to Tours "because Tours wins on every
 * number shown"): riding as the switch shows it. Roam is for riding (his "They want to, like, tame and ride dinos";
 * "Tame and ride does have a building, a dinosaur stable!"), and as built it was the setting with nothing to show: the
 * stable could be built only once the zone was Roam, and riders paid a fee but drew no one. On, the player who takes
 * the best number shown sets two settings or more on 20 seeds of 20 (6 undone). [mine: measured,
 * tools/island-settings.ts; the coordinator rules on it]
 *   raisesStable: setting Roam on a zone whose herd can be ridden (FEES.rideHeads large plant-eaters or more) raises
 *     the stable with it, at its price, as Tours raises its track, so the switch shows the riders before the click.
 *   draw: in a roam zone where guests ride, its large plant-eaters draw this many times what they draw on foot (riders
 *     come for them). [guess]
 * Undo: { raisesStable: false, draw: 1 } (the stable a piece of the build bar only, riding a fee only).
 */
export const ISLAND_RIDING = { raisesStable: true, draw: 1.5 } as const

/**
 * Core seventeen, step 3 ("money that buys nothing"; stranger X ended the day with $301M): an egg's price rises with the
 * heads of its kind the island already keeps loose, in herds and packs. His: "dinosaur eggs are expensive and you're not
 * the only dinosaur park around! You may find yourself wanting to start a breeding operation". A head bought costs its
 * list price (PREY, HUNTER eggM) times 1 + the heads of its kind held loose over `perList`: a first dozen gallimimus
 * $12M, the next lot with 24 of them on the island $24M. What sells above a keep sells at the list price's share
 * (KEEP.sellShare), as before. The animal bar shows the price now. Measured (node tools/island-money.ts, with and
 * --undo): the money held at the cut, median of 20, follower $269M -> $161M, no-safari $444M -> $310M, and on every
 * player more still worth buying than the money pays for; the council's grant unmoved (its first safari buys at list).
 * [mine: measured, tools/island-money.ts; perList guess]
 * Undo: { rises: false } (eggs at their list price whatever is held).
 */
export const ISLAND_EGGS = { rises: true, perList: 24 } as const

/** A zone of ours, a month. [guess] */
export const ZONE_UPKEEP_M = 0.3
/** Changing a zone's setting (07 rule 4). [guess] */
export const SET_M = 1

/**
 * The animal bar (07 section 21, frame 3: "Gallimimus 12 $12M", "Velociraptor 6 $12M"): what one lot of each kind
 * holds, the plant-eaters by the dozen where they are small and the meat-eaters by the crate. A lot dropped on a zone of
 * ours joins its herd or pack, or opens into a pen. [gallimimus 12 and velociraptor 6: 07; the rest guess, the large
 * plant-eaters at FEES.rideHeads so that one lot lets guests ride]
 */
export const ANIMAL_BAR: readonly { readonly kind: PreyKind | HunterKind; readonly heads: number }[] = [
  { kind: 'gallimimus', heads: 12 },
  { kind: 'stegosaurus', heads: 4 },
  { kind: 'triceratops', heads: 4 },
  { kind: 'diplodocus', heads: 4 },
  { kind: 'velociraptor', heads: 6 },
  { kind: 'dilophosaurus', heads: 6 },
  { kind: 'tyrannosaurus', heads: 1 },
]

/** The animals a hunt zone's card can tick "Can be hunted" one at a time (07 rule 13, section 8: the hunter's singles, and the large plant-eaters). [owner] "can toggle individual dinos on/off" */
export const SINGLE_KINDS: readonly SpeciesId[] = ['dilophosaurus', 'stegosaurus', 'triceratops', 'diplodocus', 'tyrannosaurus']

/**
 * The sign (07 section 6): heads in rows, at most `rows` rows of `perRow`, then "+N". [rows 07's; perRow art's: its sign
 * draws heads in sixes (core sixteen, the island lane's ask; it was 12, a guess nothing else read)]
 */
export const SIGN = {
  perRow: 6,
  rows: 4,
  /**
   * R161: how far the sign's "too soon" looks, in months: the pack is projected with the keep at the suggestion from its
   * first red head (the assistant's teaching), and the sign says in how many months a raptor would first starve. 7 months
   * is the longest a too-soon drop took to starve on grass, forest and scrub (tools/island-too-soon.ts); a red head
   * looked ahead by any number of months cannot tell those drops from ones that hold. [mine: measured]
   */
  ahead: 12,
} as const

/** 07 rule 7: beds and seats. [guess] */
export const BEDS = { resort: 40, airstripSeats: 150, runwaySeats: 400 } as const

/**
 * 07 rule 6: sightseers. A zone's sightseers = view x far-draw x (each kind's draw x its heads, at most `countMost` of a
 * kind) x the rating's share. [guess; penView sim] Pens draw `penView` of the same animals loose, land and distance
 * included (07: "A penned animal draws 0.75 of the same loose"; sim.mjs leaves the land's view off pens and multiplies
 * them by the zoo's median star share, which 07 does not). A zone with a resort and `zooPens` pens or more draws
 * `zooBonus` times [guess, 06's]. In a roam zone the meat-eaters draw `roamHunterShare` (07 section 5). [guess]
 */
export const SIGHTSEERS = {
  countMost: 12,
  /** By zones from the town (Chebyshev): 1.2, 1.2, 1.1, 1.0, 0.9, then 0.8. [guess] */
  farDraw: [1.2, 1.2, 1.1, 1.0, 0.9, 0.8, 0.8, 0.8],
  penView: 0.75,
  zooPens: 3,
  zooBonus: 1.25,
  roamHunterShare: 0.5,
  /** Pens within this many zones of the town also draw day visitors, who need no bed. [guess] */
  gateZones: 2,
} as const

/**
 * Where 07's words and sim.mjs's code read a rule differently (asks/coordinator.md 10:24Z, core round twelve). R158: the
 * simulation's reading is the design, and 07's text says so in each place. READINGS_07 is kept only as R158's undo, one
 * switch a rule, so that undoing it is one change (ISLAND_READINGS) and tools/island-table.ts --07 still plays it.
 *   pens:        sim.mjs: a pen draws 0.75 of the same animals loose x the far-draw x the zoo's median star share, and
 *                the land's view does not apply. 07's old words: the land's view and the far-draw, nothing else.
 *   guestEscape: sim.mjs: an escape stands only in a zone on the coast. 07's old words: any zone.
 *   stakeView:   sim.mjs: a stake made in the month the Ice Age's zone is marked counts as a click on the landing's
 *                zone. 07's old words: staking the zone looks at it.
 *   signFields:  sim.mjs: the sign, and the player who reads it, counts a field from the month after it first feeds
 *                (the plants as the last month's end fed them). 07's old words: from the month it first feeds.
 *   armouryRex:  sim.mjs: building an armoury is a unit of attention to a T. rex in a pen (the zone's, else the first
 *                on the island). 07's old words list no such unit.
 * The other six of the eleven were always played as sim.mjs reads them and need no switch: a T. rex eats 0.5 large a
 * month (HUNTER, below); the hungry rule with fewer than 2 prey (herd.ts); section 6's raptors-first case on bare grass;
 * beds pooled over the island (month.ts); the bridge once a letter on its own date; the Ice Age's zone left wild.
 */
export interface IslandReadings {
  readonly pens: '07' | 'sim'
  readonly guestEscape: '07' | 'sim'
  readonly stakeView: '07' | 'sim'
  readonly signFields: '07' | 'sim'
  readonly armouryRex: '07' | 'sim'
}
export const READINGS_07: IslandReadings = { pens: '07', guestEscape: '07', stakeView: '07', signFields: '07', armouryRex: '07' }
export const READINGS_SIM: IslandReadings = { pens: 'sim', guestEscape: 'sim', stakeView: 'sim', signFields: 'sim', armouryRex: 'sim' }
/** The reading every island plays (R158, 2026-12-19: "the rules play the simulation's reading"). Undo: READINGS_07. */
export const ISLAND_READINGS: IslandReadings = READINGS_SIM
/** The zoo's star share by stars (built: STAR_SHARE), for sim.mjs's reading of pens only. */
export const ZOO_STAR_SHARE = [0, 0.4, 0.7, 1] as const

/** 07 rule 7: what a guest pays a month. [guess; ride 0.25 and gate 0.3 sim] */
export const FEES = {
  roomM: 0.2,
  toursM: 0.3,
  roamM: 0.1,
  rideM: 0.25,
  /** Riding needs a stable and this many large plant-eaters in the roam zone. [guess] */
  rideHeads: 4,
  penM: 0.03,
  gateM: 0.3,
} as const

/**
 * 07 rule 10: the security rating, 0 to 10 a zone. [owner] "a 0-10 Security Rating for each zone"; "people will be most
 * comfortable between 3 and 7 (this is accurate and has gameplay consequences)". The parts and the curve are guesses
 * (07 section 18, decision 6: `comfort` and `bill` are the band, typed in).
 */
export const SECURITY = {
  base: { locked: 4, tours: 2, roam: 1, hunt: 1 } as Readonly<Record<Setting, number>>,
  /** [owner] "people will be most comfortable between 3 and 7": under `bandLow` the build bar lights the security pieces (07 section 2, minute 10.5). */
  bandLow: 3,
  bandHigh: 7,
  /** Meat-eaters loose, and 1 more over `bigPackOver`. */
  loose: -2,
  bigPack: -1,
  bigPackOver: 12,
  rex: -2,
  /** A first station 3, a second 1. */
  station: [3, 1] as const,
  fence: 2,
  moat: 3,
  /** An armoury in or touching the zone. */
  armoury: 1,
  guestShelter: 1,
  guestEscape: 1,
  control: 1,
  /** Sightseers who come, by rating 0 to 10. [guess] */
  comfort: [0.35, 0.55, 0.8, 0.95, 1, 1, 1, 0.95, 0.8, 0.7, 0.6] as const,
  /** Breakouts billed a month where meat-eaters run loose, by rating; half with a guest shelter. [guess, a draft's] */
  bill: [4, 3, 2, 1, 0.75, 0.5, 0.25, 0, 0, 0, 0] as const,
  shelterBillShare: 0.5,
} as const

/** 07 rule 8 and section 6: the keep and what goes above it. */
export const KEEP = {
  /** The sign's suggestion: one raptor for every `div` heads the zone's plants feed, at least `least`. [sim: C/8 held 3 starts of 12 on bare grass] */
  div: 10,
  least: 2,
  /** A restaurant serves this many heads a month; a head pays small or large. [guess] */
  restaurantCovers: 6,
  restaurantSmallM: 0.8,
  restaurantLargeM: 2,
  /** Above the keep and past the hunts and the restaurant, sold at this share of the egg price. [built: MOVE.sellShare] */
  sellShare: 0.5,
} as const

/** 07 rules 12 and 13 and section 8: hunting and the hunter's quest. [guess] */
export const HUNT = {
  /** Hunters a month a hunt zone shoot at most, and 2 more for each step of the quest. */
  most: 6,
  perStep: 2,
  /**
   * Core eighteen, step 3: the guns who come for each head a hunt zone shoots, each in a bed and paying for his room
   * (07 rule 13's "hunters book beds first"). [guess; owner: "Rich people will pay a premium to go on dino safari!"; undo: 1]
   */
  party: 3,
  /** The hunter comes this many months into the Tourist Board's letter if no zone is set to tours. */
  comesAfter: 3,
  /** His ladder, and what each step pays on top of the kill, $M. [owner] "progressively larger game to hunt" */
  quest: [
    { kind: 'velociraptor', payM: 8 },
    { kind: 'dilophosaurus', payM: 12 },
    { kind: 'triceratops', payM: 20 },
    { kind: 'tyrannosaurus', payM: 50 },
  ] as readonly { readonly kind: SpeciesId; readonly payM: number }[],
} as const

/**
 * 07 rule 9: the letters, guests in beds a month. The council counts from the landing, the others from the lease.
 * [guess; the Tourist Board's 100 sim: at 95 the follower met it on 19 seeds of 20] (07 section 18, decision 5)
 * Core nineteen: the council's 27 (was 30). 07 section 2 has the zoo's crates alone meet it ("Beds fill: 6, then 34 by
 * month 2. Met."), and pens draw by the zoo's median star share (R158). Since R171's tower view the follower's zoo
 * lands crates whose median is two stars on more seeds, and a landing of crates drew 27 to 29 a month on six seeds of
 * 20, flat, where 30 was asked: the crates-only follower of `pnpm check:island` met it on 10 (07 wants 15). 27 is the
 * least whole ask those crates meet on 16 of 20 (.audit/c19/council.ts). [mine: measured; undo: 30]
 * Its grant, $18M (was 12), by 07 rule 9's own reckoning at the new ask: the lobbied first-timer on seed 9 now meets
 * the council at month 0 with $0.5M after the crates, the largest shortfall for the first safari ($15.48M,
 * tools/island-grant.ts), so the least whole sum that pays for it with $2M to spare. [undo: 12, with the ask's undo]
 */
export type LetterId = 'council' | 'tourism' | 'investors'
export const LETTERS: readonly { readonly id: LetterId; readonly ask: number; readonly by: number; readonly fromLanding: boolean; readonly grantM: number }[] = [
  { id: 'council', ask: 27, by: 4, fromLanding: true, grantM: 18 },
  { id: 'tourism', ask: 100, by: 12, fromLanding: false, grantM: 0 },
  { id: 'investors', ask: 200, by: 20, fromLanding: false, grantM: 0 },
]
/**
 * Core eighteen, step 5 (the first-timer's empty months on a lobbied seed): in a zone set to Tours, with its track, the
 * guests who come for its pens ride the track past them and pay the tour's fee, not the pen's (FEES.toursM, not
 * FEES.penM); so the landing's own Tours, its $3M track, pays on the crates' heads from the month they are penned.
 * [core's choice; undo: pensPayTour false]
 */
export const ISLAND_PEN_TOURS = { pensPayTour: true } as const

/**
 * Core eighteen, step 2 (R170: the money had no goal). The investors' letter asks, beside its guests, for `zones`
 * zones of ours within `from` zones of the town. The owner, of the island's land (2026-12-19, "Zoo, then island"): "you can buy
 * people out but it costs more as the areas become more inhabited and becomes prohibitively expensive if you want to
 * buy out the town's grid itself though there's a cheevo for that. So you get the land away from town super cheap
 * (it's less desirable) to kinda help you bootstrap your way up." Land toward the town is what money buys in his words;
 * that the investors ask for it, and how many zones beside the town they ask, are core's [guess]. Undo:
 * `besideTown: false`.
 */
export const ISLAND_TOWN = { besideTown: true, from: 1, zones: 3 } as const

/**
 * Short at a letter's date: two more months and $10M, once a letter. [built: BRIDGE, days read as months] A letter met in
 * the bridge's months pays `grantShare` of its grant, as a bridged round's next grant does in the zoo. [built: BRIDGE.nextGrantShare]
 */
export const ISLAND_BRIDGE = { months: 2, loanM: 10, grantShare: 0.8 } as const

/**
 * R187, 06 section 10 (core nineteen, ADDENDUM 31 (C)): what the island costs to run. His: "you don't just build a hotel
 * and it makes money."; "security is expensive and it should feel like something that you, the player, want to cut."
 * Behind `on`, off on every page and in every check until his side has read docs/design/round-8/costs.md. On, the
 * month's upkeep (07 section 7's one line: ZONE_UPKEEP_M and BUILD's upkeepM) is replaced by these lines, in the
 * statement's order (costs.ts): the lease, each built thing's budget, food a head. The breakout bill (SECURITY.bill)
 * stays as it is. Every number $M a month, a guess tuned against 06's five targets (tools/island-costs.ts); undo of
 * each: `on: false` (07's upkeep back).
 *   leaseM, leasePerZoneM: the lease, owed whether or not a guest has come, and its share for each zone held.
 *     [guess]
 *   budgetM: each building's budget at full (its people and its upkeep): a pen's keepers, a resort's desks, a
 *     restaurant's kitchen, a station's men; the airstrip, runway and control room have one setting only. [guess]
 *   foodSmallM, foodLargeM: food a head by size (PREY large, the T. rex large), bought in. [guess]
 *   foodLoose: loose heads (herds and packs) are billed too, as 06's table has it ("Each animal: Food, imported
 *     unless the island's fields grow it"; his "unless you're really trying to farm with minimal dinos you will be").
 *     Off, only pens and the animals bought singly for the hunt are, since a loose herd grazes its zone's plants and
 *     a pack eats the herd (07 rules 3 and 5). [his side's; undo: false, tools/island-costs.ts --set foodLoose=0]
 *   fieldHeads: a field that feeds (FIELD.months after planting) grows food for this many small heads of its own
 *     zone (a large head eats foodLargeM / foodSmallM of them), taken off its bill. [guess; FIELD.feeds]
 *   half: a budget at half pays this share and does this share of its work (half a station's men: half its rating
 *     points, the rating rounded down; half a resort's desks: half its beds); shut pays nothing and does nothing.
 *     [his side's settings, R187; the share a guess]
 *   comfort: the sightseers who come by rating 0 to 10 with costs on, in place of SECURITY.comfort; null keeps it.
 *     [guess; undo: null]
 *   leaseRises: the lease by the years held (ISLAND_LEASE) in place of leaseM and leasePerZoneM. [guess; undo: false]
 *   Core twenty (docs/design/round-8/costs-2.md, the lane's recommendation, his side's to take or leave): every
 *   security budget 2.5 times the first table's (station 1.5, fence 0.6, moat 1.2, armoury 1.5, shelter 0.4, escape
 *   0.6), so cutting security from 5 to 3 frees the named buy within three months for most players; the lease a zone
 *   0.25 (was 1) to pay for it. A resort stays 2: at 2.5 five resorts more than demand sink a first-timer within a
 *   year, but the neglecter is sold on 8 seeds of 20 (1 at 2). Undo: the first table's numbers, in parentheses.
 *   belowMonths, rescueM: cash below zero at this many month's ends in a row brings the investors' bridge once (the
 *     debt paid and rescueM more); the next time, the forced sale (06 section 10, target 5). [guess]
 */
export type BudgetKind = 'resort' | 'restaurant' | 'pen' | 'station' | 'fence' | 'moat' | 'armoury' | 'guestShelter' | 'guestEscape' | 'track' | 'stable'
export type BudgetSetting = 'full' | 'half' | 'shut'
export const ISLAND_COSTS = {
  on: false as boolean,
  leaseM: 0.5,
  leasePerZoneM: 0.25,
  budgetM: {
    airstrip: 0.6, runway: 2, control: 0.2,
    resort: 2, restaurant: 1, pen: 0.4, track: 0.5, stable: 0.8,
    station: 3.75, fence: 1.5, moat: 3, armoury: 3.75, guestShelter: 1, guestEscape: 1.5,
  } as Readonly<Record<BudgetKind | 'airstrip' | 'runway' | 'control', number>>,
  foodSmallM: 0.03,
  foodLargeM: 0.12,
  foodLoose: true as boolean,
  fieldHeads: FIELD.feeds,
  half: 0.5,
  belowMonths: 3,
  rescueM: ISLAND_BRIDGE.loanM,
  comfort: null as readonly number[] | null,
  leaseRises: false as boolean,
} as const

/**
 * ADDENDUM 33 part 2 (core twenty): the lease rises with the years held. His side's words: "the lease rises with the
 * years", "small at the landing and stepping up each year held, so costs follow the island's takings instead of
 * sitting on its first five months". With `ISLAND_COSTS.leaseRises` on, `years[y]` replaces `ISLAND_COSTS.leaseM` and
 * `leasePerZoneM` in the island's year y from the landing (months `monthsAYear * y` on); the last row holds after it.
 * Each number [guess]; undo: `ISLAND_COSTS.leaseRises` false (the flat lease).
 */
export const ISLAND_LEASE = {
  monthsAYear: 12,
  years: [
    { leaseM: 0.25, perZoneM: 0.25 },
    { leaseM: 1, perZoneM: 2 },
    { leaseM: 2, perZoneM: 3 },
  ] as readonly { readonly leaseM: number; readonly perZoneM: number }[],
} as const
/** The budgets that buy security and earn nothing (06 section 10's table: "Stations, fences, the armoury, guards"). */
export const SECURITY_BUDGETS: readonly BudgetKind[] = ['station', 'fence', 'moat', 'armoury', 'guestShelter', 'guestEscape']

/**
 * 07 rule 14: the Ice Age. Asked `afterLetter` months into the investors' letter once a raptor safari of `safariHeads` or
 * more has run `safariMonths` months, or the hunter has had his raptor (07 section 18, decision 8). Its zone has `parts`
 * parts, at most `partsAMonth` a month; the cut is the click on part N = `wait` + the median rating of the zones with
 * meat-eaters loose divided by `ratingStep`, rounded, at most `moreMost` more. [built: ICE_AGE.wait, parts, stakeM; guess]
 */
export const ISLAND_ICE = { afterLetter: 3, safariHeads: 6, safariMonths: 3, parts: 7, partsAMonth: 3, wait: 3, ratingStep: 2.5, moreMost: 4, stakeM: 0.5 } as const

/**
 * 07 step 11 (core sixteen): after the morning the Ice Age's parts are staked on to the seventh, and the mammoths land
 * on its zone at the end of the month `landMonths` after the letter ("Mammoths land in six months", 07 section 2), once
 * every part is staked; the zone is then ours, locked, and they draw as a pen of `heads` does, a head drawing `draw`.
 * [landMonths 07's line; heads built: MAMMOTHS.animals; draw guess, a diplodocus's]
 */
export const ISLAND_MAMMOTHS = { landMonths: 6, heads: 7, draw: 6 } as const

/**
 * 07 section 9, the morning as built (R136): a pen broken in the night draws nothing (its stars are none) until it is
 * mended, at the end of the `months`-th month after the morning (the island has no keeper's turn of a day). [guess]
 */
export const ISLAND_MEND = { months: 1 } as const

/**
 * 07 rule 1: what stands when the player lands: the first zone ours, the airstrip, the control room and a resort, paid
 * from the zoo's money (07 section 18, decision 1). [guess, E's]
 */
export const LANDING = { resorts: 1 } as const

/**
 * 07 rule 15: attention, in units of about 20 s where no screen shows it. [guess] A crate brings its pen's stars at
 * `crateStar` a star (sim: 2 a star made a zoo animal lead every seed), and the zoo's own count (frontBack's ATTENTION
 * points, one a unit). An act in a zone is a unit to it; an act on an animal a unit to the animal; the month's
 * most-looked-at zone a unit, and its biggest show a unit. (07 section 18, decision 10)
 */
export const ISLAND_ATTENTION = { crateStar: 0.7, zooPoint: 1, act: 1, view: 1, lastClickedTie: 0.5 } as const

/** 07 rule 11: the move. [owner] "You are forced to move once the regulatory clock runs out." (theMove.ts holds the clock) */
export const DAYS_A_MONTH_AT_THE_ZOO = 1

/** 07 rules 16 and 17, for the night (step 2 of 07's build order). [guess] */
export const ISLAND_NIGHT = {
  /** M: the built zones besides the one the player wakes in, at most 5. */
  repairsMost: 5,
  /** The three the day counted most lead and patrol. */
  leaders: 3,
  /** A pen in a zone rated this or more holds, unless its animal leads. */
  heldAt: 7,
  /** A zone rated this or more keeps its pairs home. */
  homeAt: 6,
  /** Of a zone's pairs kept home, this share waits near its repair (rule 17: "half of them near its repair"). */
  homeNearRepair: 0.5,
  /** Of the first zone's pairs, this many feed by the door; the rest stand round the plane (rule 17, section 13). */
  atTheDoor: 1,
  /** A plant-eater that leads walks with this many wild raptors (his "you can always give them a posse"). */
  posse: 2,
  /** The night's zone, at 24 m a cell. [built] */
  zoneM: { w: 360, h: 240 },
  /** Zones across and down the night's site (07 step 2: "2 by 2 zones of 360 by 240 m, the 720 by 480 m site"). [owner] */
  across: 2,
  down: 2,
  /** Rule 19: a run for the town shuts the strip this many months from the morning. [guess, D's] */
  townShutMonths: 2,
} as const

/**
 * A zone's land as the night's cells (core round twelve, step 4): grass, scrub and beach are open ground, forest is
 * forest, and high ground is open with one ridge across its middle row (today's site draws its ridges as lines). [guess]
 */
export const NIGHT_GROUND: Readonly<Record<IslandTerrain, { readonly ground: 'open' | 'forest'; readonly ridgeRow: boolean }>> = {
  grass: { ground: 'open', ridgeRow: false },
  scrub: { ground: 'open', ridgeRow: false },
  beach: { ground: 'open', ridgeRow: false },
  forest: { ground: 'forest', ridgeRow: false },
  high: { ground: 'open', ridgeRow: true },
}

/**
 * A herd's or a pack's ground on the night's site: a ground of OPEN_GROUND.cellsPerHead a head where the zone has room,
 * else shrunk by this share a try, down to one cell a head, and below that thinned to one head a cell, the rest
 * counted as left (core round thirteen). [guess]
 */
export const NIGHT_GROUND_FIT = { shrink: 0.8, leastCellsPerHead: 1 } as const
