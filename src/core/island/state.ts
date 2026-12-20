/**
 * The island's state (docs/design/07-island.md sections 3 to 9; R155): plain data, the month and every count it holds,
 * with nothing that follows from them stored (a zone's rating, its plants, its sign, its sightseers are functions of
 * the state, in rating.ts, herd.ts and guests.ts). Nothing here reaches a screen yet (07's build order, step 7).
 *
 * Illegal states are left out where the types can: a wild zone or the town has no animals, buildings or setting; a
 * locked zone has no track and no keep (the keep acts where the month's step runs, rule 5, and a hunt zone shows it
 * before its pack lands, 07 section 6); a tours zone always has its track; a zone holds at most two fields and two
 * stations; only a hunt zone holds animals ticked "Can be hunted"; a herd or a pack of none is no herd or pack.
 */
import type { SpeciesId } from '../../contract/park.ts'
import type { BudgetKind, BudgetSetting, HunterKind, IslandReadings, IslandTerrain, LetterId, PreyKind, Setting } from '../data/island.ts'

/** A zone's place on the 8 by 6 grid: index = y * ISLAND_MAP.w + x. */
export type ZoneIndex = number

/** What every zone has, ours or not: where it is, its land, its people and its price (07 rules 1 to 3). */
export interface ZonePlace {
  readonly x: number
  readonly y: number
  readonly terrain: IslandTerrain
  /** Zones from the town, Chebyshev: 0 is the town's own zone. */
  readonly fromTown: number
  readonly people: number
  /** What taking it costs, $M (rule 2). */
  readonly priceM: number
}

export interface WildZone extends ZonePlace { readonly land: 'wild' }
export interface TownZone extends ZonePlace { readonly land: 'town' }

/** One herd of plant-eaters (rule 4): `n` is at least 1; a herd of none is `null`. */
export interface Herd { readonly kind: PreyKind; readonly n: number }
/** One pack of meat-eaters (rule 4): `n` is at least 1; a pack of none is `null`. */
export interface Pack { readonly kind: HunterKind; readonly n: number }

/** A pen and its animal: the zoo's crates penned, or one bought (07 section 5). Penned animals never breed. */
export interface Pen {
  readonly species: SpeciesId
  /** Heads as the night counts them (a velociraptor pen from the zoo holds 6). */
  readonly heads: number
  readonly name: string
  /** Units of attention on this animal (rule 15), the zoo's count carried in its crate included. */
  readonly attention: number
  readonly fromZoo: boolean
  /** The zoo's coat, carried from its crate; absent: as it came. */
  readonly coat?: string
  /** Its pen's stars at the zoo, carried from its crate (0 to 3); absent: bought on the island. */
  readonly stars?: number
  /** Broken in the night: it draws nothing at a month's end before this month (ISLAND_MEND); absent: whole. */
  readonly mendsAt?: number
}

/** A field of plants, planted in `planted` (months from the landing); it feeds once FIELD.months have passed. */
export interface Field { readonly planted: number }
export type Fields = readonly [] | readonly [Field] | readonly [Field, Field]

/** A zone's setting, with what only an open zone has. The track stays when tours turns to roam or hunt (07 section 21, frame 6). */
export type ZoneUse =
  | { readonly setting: 'locked' }
  | { readonly setting: 'tours'; readonly track: true; readonly keep: number | null }
  | { readonly setting: 'roam'; readonly track: boolean; readonly keep: number | null }
  | {
      readonly setting: 'hunt'
      readonly track: boolean
      readonly keep: number | null
      /** Large animals bought singly and ticked "Can be hunted" (rule 13, section 8), each the hunter's next step. */
      readonly singles: readonly SpeciesId[]
    }

/** What stands in a zone of ours (rules 7 and 10). The airstrip and the control room stand in the landing's zone only (`Island.landing`). */
export interface ZoneBuildings {
  readonly resorts: number
  /** A first station adds 3 to the rating and a second 1; a third adds nothing and cannot be built. */
  readonly stations: 0 | 1 | 2
  readonly fence: boolean
  readonly moat: boolean
  readonly armoury: boolean
  readonly restaurant: boolean
  readonly stable: boolean
  readonly guestShelter: boolean
  readonly guestEscape: boolean
}

/** Units of attention (rule 15) on a zone, on its herd's eldest and on its pack's eldest. */
export interface ZoneAttention { readonly zone: number; readonly herd: number; readonly pack: number }

export interface OurZone extends ZonePlace {
  readonly land: 'ours'
  readonly use: ZoneUse
  readonly herd: Herd | null
  readonly pack: Pack | null
  readonly pens: readonly Pen[]
  readonly fields: Fields
  readonly buildings: ZoneBuildings
  readonly attention: ZoneAttention
  /** The month this zone was first set to tours (the Ice Age's safari, rule 14), or null. */
  readonly toursSince: number | null
  /** The pack's highest count since it last fell by a cut, a hunt or a move (a crash is a pack that starves to half of it). */
  readonly peak: number
  /** How many times its pack starved to half its peak (07 section 6). */
  readonly crashes: number
  /** R187 (ISLAND_COSTS): a budget cut below full, by the kind of building it pays (all of that kind in the zone); absent: every budget full. */
  readonly budget?: Readonly<Partial<Record<BudgetKind, Exclude<BudgetSetting, 'full'>>>>
}

export type Zone = WildZone | TownZone | OurZone

/** An animal of the zoo's on the plane, not yet penned (07 section 2: "the zoo's crates sit by the plane"). */
export interface Crate {
  readonly species: SpeciesId
  readonly heads: number
  readonly name: string
  /** The zoo's count for it (rule 15): its pen's stars and what the player did with it at the zoo. */
  readonly attention: number
  /** Its pen's stars at the zoo, 0 to 3. */
  readonly stars: number
  /** The coat the player painted it at the zoo (FbPen.coat, R150); absent: as it came. */
  readonly coat?: string
}

/**
 * What a letter came to: met by its date, met in the bridge's two months, missed, or closed by the night (R166 (4): a
 * letter still open at the cut is closed at the morning, `month` the cut's).
 */
export interface LetterOutcome {
  readonly id: LetterId
  readonly month: number
  readonly how: 'first' | 'bridge' | 'missed' | 'night'
}

/** The letters (rule 9): one open at a time, on the top bar. */
export interface Letters {
  /** The open letter's place in LETTERS, or LETTERS.length when all three are decided. */
  readonly open: number
  /** The open letter's date, months from the landing (the bridge's two months added once taken). */
  readonly by: number
  /** True once the open letter has had its bridge. */
  readonly bridged: boolean
  /** The month each letter opened (months from the landing), or null while it has not. */
  readonly openedAt: Readonly<Record<LetterId, number | null>>
  readonly decided: readonly LetterOutcome[]
}

/** The hunter's quest (rule 12, section 8): `comes` is the month he came, `step` how many of his four he has had. */
export interface Quest { readonly comes: number | null; readonly step: 0 | 1 | 2 | 3 | 4 }

/**
 * The Ice Age (rule 14): not yet asked, or asked with its hidden N, its zone once marked (a high zone), the parts so far
 * (the marking the first) and the stakes made this month (at most ISLAND_ICE.partsAMonth).
 */
export type IceAge =
  | { readonly asked: null }
  | {
      readonly asked: number
      readonly n: number
      readonly zone: ZoneIndex | null
      readonly parts: number
      readonly stakedThisMonth: number
      /** The month the mammoths landed on its zone (after the morning, 07 step 11); absent or null before. */
      readonly landed?: number | null
    }

/** How the day ended: the click on the Ice Age's Nth part, or the last letter's bell. */
export interface IslandCut { readonly month: number; readonly by: 'part' | 'bell' }

/** Money in, by where it came from, landing to now ($M). */
export interface Ledger {
  readonly tours: number
  readonly roam: number
  readonly locked: number
  readonly hunt: number
  readonly kitchen: number
  readonly sales: number
  readonly quest: number
}

/** The zoo's side of the move: what lands on the island (07 rule 11, section 4). */
export interface ZooAtTheMove {
  /** The zoo's money when it moves, before the landing is paid. */
  readonly cashM: number
  readonly crates: readonly Crate[]
  /** The clock's month the lease came (7, or 4 with the lobbyists), and the month the player moved (lease to 12). */
  readonly leaseMonth: number
  readonly movedMonth: number
}

export interface Island {
  readonly seed: number
  /** Which reading of a rule 07 and sim.mjs read differently the rules play by (data/island.ts ISLAND_READINGS, R158). */
  readonly readings: IslandReadings
  /** Months since the landing: 0 is the month the player lands in. */
  readonly month: number
  readonly cashM: number
  /** ISLAND_MAP.w x ISLAND_MAP.h zones, row by row. */
  readonly zones: readonly Zone[]
  readonly town: ZoneIndex
  /** The first zone: the airstrip runs along it, the control room at its near end (rule 1). */
  readonly landing: ZoneIndex
  readonly runway: boolean
  readonly crates: readonly Crate[]
  readonly lease: { readonly leaseMonth: number; readonly movedMonth: number }
  readonly letters: Letters
  readonly quest: Quest
  readonly ice: IceAge
  readonly cut: IslandCut | null
  /** Attention by view (rule 15): the zone of each click this month, in order, and the zone last clicked before it. */
  readonly clicks: readonly ZoneIndex[]
  readonly lastClicked: ZoneIndex | null
  /**
   * What the month's end measured, the newest last: guests in beds, guests who wanted to come, the month's net, and
   * what happened in each zone of ours (MonthReport's zones).
   */
  readonly history: readonly { readonly filled: number; readonly wanted: number; readonly netM: number; readonly kitchenM: number; readonly zones: readonly ZoneMonth[]; readonly lead?: StatementLead }[]
  readonly ledger: Ledger
  /** The month the first red head showed, and the month a pack first crashed, or null. */
  readonly firstRed: number | null
  readonly firstCrash: number | null
  /** The morning after the night (morning.ts), once it has come; null before the night. */
  readonly morning: IslandMorning | null
  /**
   * R187 (ISLAND_COSTS, 06 section 10 target 5): month's ends in a row with cash below zero, the month the investors'
   * bridge paid the debt, and the month of the forced sale (the day is over). Absent while costs are off or nothing is owed.
   */
  readonly debt?: { readonly below: number; readonly rescued: number | null; readonly sold: number | null }
}

/**
 * The morning after the night on the island (07 section 9, rule 19): how the night ended (the plane mended, or the run
 * for the town), the month the strip opens again (the town shuts it two months; the plane leaves it open), and what
 * the night cost: the men lost, by name, and the heads lost from each pen, herd and pack.
 */
export interface IslandMorning {
  readonly ending: 'plane' | 'town'
  /** The month the strip lands guests again: the morning's own after the plane, two months on after the town. */
  readonly stripOpens: number
  readonly fallen: readonly string[]
  readonly lost: readonly { readonly zone: ZoneIndex; readonly from: 'pen' | 'herd' | 'pack'; readonly species: SpeciesId; readonly heads: number }[]
}

/**
 * One click's worth of change on the island (07 sections 2 and 21). Each names the zone it is made in; `islandAct`
 * refuses what cannot be paid or is not allowed and changes nothing then.
 */
export type IslandAct =
  | { readonly do: 'take'; readonly zone: ZoneIndex }
  | { readonly do: 'set'; readonly zone: ZoneIndex; readonly to: Setting }
  | { readonly do: 'build'; readonly zone: ZoneIndex; readonly what: 'resort' | 'station' | 'fence' | 'moat' | 'armoury' | 'restaurant' | 'stable' | 'guestShelter' | 'guestEscape' | 'track' }
  | { readonly do: 'runway' }
  | { readonly do: 'plant'; readonly zone: ZoneIndex }
  /** A crate of the zoo's penned in a zone of ours. */
  | { readonly do: 'pen'; readonly zone: ZoneIndex; readonly crate: number }
  /** An animal bought into a pen. */
  | { readonly do: 'buyPen'; readonly zone: ZoneIndex; readonly species: SpeciesId; readonly heads: number }
  /** Plant-eaters bought loose into the zone's herd. */
  | { readonly do: 'herd'; readonly zone: ZoneIndex; readonly kind: PreyKind; readonly n: number }
  /** Meat-eaters into the zone's pack: bought, or moved from another zone's pack. */
  | { readonly do: 'pack'; readonly zone: ZoneIndex; readonly kind: HunterKind; readonly n: number; readonly from?: ZoneIndex }
  /** The keep on the sign: a number, or off. */
  | { readonly do: 'keep'; readonly zone: ZoneIndex; readonly n: number | null }
  /** One large animal bought singly into a hunt zone and ticked "Can be hunted". */
  | { readonly do: 'single'; readonly zone: ZoneIndex; readonly species: SpeciesId }
  /** Naming or painting a pen's animal: a unit of attention to it. */
  | { readonly do: 'paint'; readonly zone: ZoneIndex; readonly pen: number }
  /** The Ice Age's zone marked out, then one part staked. */
  | { readonly do: 'ice'; readonly zone: ZoneIndex }
  | { readonly do: 'stake' }
  /** R187 (ISLAND_COSTS): a budget set full, half or shut, for every building of the kind in the zone. */
  | { readonly do: 'budget'; readonly zone: ZoneIndex; readonly what: BudgetKind; readonly to: BudgetSetting }

/** Why an act was refused: the screen's words for these are 07 section 15's (NOT NEXT TO OURS, NOT OURS YET, NEED $N). */
export type IslandRefusal =
  | { readonly code: 'not-next-to-ours' }
  /** Taking a zone already ours, or the town (rule 2's $604M is for after the morning, 07 section 4). */
  | { readonly code: 'ours' }
  | { readonly code: 'town' }
  | { readonly code: 'not-ours' }
  | { readonly code: 'cash'; readonly priceM: number; readonly cashM: number }
  /** The zone is already in this setting (the switch's lit button). */
  | { readonly code: 'same' }
  /** It stands already (the runway too), or the zone has the most it can hold (two stations, two fields). */
  | { readonly code: 'most' }
  /** The zone's herd (or pack) is another kind, `kind` the one living there: one herd and one pack a zone (rule 4; core seventeen: the screen can name it). */
  | { readonly code: 'other-kind'; readonly kind: SpeciesId }
  /** The day is cut and its night is ahead: nothing is bought or set until the morning (core seventeen; it was 'not-allowed'). */
  | { readonly code: 'night' }
  /** A stable stands only in a roam zone (07 section 5). */
  | { readonly code: 'needs-roam' }
  /** "Can be hunted" is ticked only in a hunt zone (rule 13). */
  | { readonly code: 'needs-hunt' }
  /** A guest escape stands only on the coast (R158, sim.mjs's reading). */
  | { readonly code: 'not-coast' }
  /** A locked zone has no keep: its animals neither breed nor eat (rule 5). */
  | { readonly code: 'locked' }
  /** Nothing to do it with: an opened crate, no heads, a pack too small to move from. */
  | { readonly code: 'none' }
  /** The Ice Age's letter has not come (rule 14), or its zone is not marked yet (a stake). */
  | { readonly code: 'not-asked' }
  /** The Ice Age's zone is marked out on high land only (rule 14). */
  | { readonly code: 'not-high' }
  | { readonly code: 'not-allowed' }

/** What happened in one zone at the month's end (07 section 6), for the sign's arrows and the tables. */
export interface ZoneMonth {
  readonly zone: ZoneIndex
  readonly setting: Setting
  /** It holds animals: a herd, a pack or a pen. */
  readonly holds: boolean
  readonly born: number
  readonly hungry: number
  readonly eaten: number
  readonly young: number
  readonly starved: number
  /** Above the keep: moved to a hunt zone, served, sold; and shot by hunters. */
  readonly moved: number
  readonly served: number
  readonly sold: number
  readonly shot: number
  /** What its kills paid, $M: the hunters' shots and the hunter's own (in `takingsM` too). */
  readonly killsM: number
  readonly crashed: boolean
  readonly rating: number
  readonly guests: number
  readonly billM: number
  /** What the zone took at the month's end, $M: its guests' rooms and fees, its day visitors, its kills, what its cut served and sold. */
  readonly takingsM: number
  /** Its herd and pack after the month (the keep applied), and the red heads its sign shows for the month that opens. */
  readonly prey: number
  readonly hunters: number
  readonly red: number
}

/** The month's end, as the top bar and the tables read it. */
export interface MonthReport {
  readonly month: number
  readonly zones: readonly ZoneMonth[]
  /** Guests in beds this month (hunters in resort beds counted), and how many wanted to come. */
  readonly filled: number
  readonly wanted: number
  readonly netM: number
  readonly letter: LetterOutcome | { readonly id: LetterId; readonly how: 'bridged' } | null
  /** What the letter met this month paid in (R161: a letter met pays), $M; 0 in a month no letter was met. */
  readonly grantM: number
  readonly hunterCame: boolean
  readonly questPaidM: number
  /** What the restaurants served (heads) and took ($M) this month. */
  readonly served: number
  readonly kitchenM: number
  readonly iceAsked: boolean
  /** The first red head showed at this month's end. */
  readonly firstRed: boolean
  /** R187 (ISLAND_COSTS on): the month's statement, its running costs by kind and its takings by what took them; absent while costs are off. */
  readonly costs?: CostStatement
}

/**
 * Core twenty, step 5: the one sentence a month's statement would lead with, as data (no words: the screen's). Written
 * at each month's end while ISLAND_COSTS is on (month.ts), so a player whose cash sits near zero is told why.
 */
export interface StatementLead {
  /** The largest line of the month's running costs: the lease, the food, or one kind of building's budget. */
  readonly largest: { readonly line: 'lease' | 'food' | BudgetKind | 'airstrip' | 'runway' | 'control'; readonly m: number }
  /**
   * The building that lost most: the zone whose resorts took least against what they cost, by their card (06 section
   * 10's two numbers), where any took less than it cost; null where none did. Only a resort has a card's takings; the
   * pieces that earn nothing (security) are in `largest` when they lead.
   */
  readonly lost: { readonly zone: ZoneIndex; readonly building: 'resort'; readonly m: number } | null
  /** The cash at this month's end, and how it stands against the last month's end ('level' when equal; null on the first month the statement is written). */
  readonly cashM: number
  readonly ended: 'above' | 'below' | 'level' | null
}

/**
 * R187, 06 section 10: the month's running costs, the lease first, and what each kind of building took against them
 * ("A building's card shows two numbers, what it took and what it cost"; "The month's statement lists costs by kind,
 * and security is its own line"). $M.
 */
export interface CostStatement {
  readonly leaseM: number
  /** Each kind's budget this month, as its settings pay it (0 where none stands). */
  readonly budgetM: Readonly<Record<BudgetKind | 'airstrip' | 'runway' | 'control', number>>
  /** Food a head, less what the zones' fields grow. */
  readonly foodM: number
  /** Of the budgets, the ones that buy security (SECURITY_BUDGETS). */
  readonly securityM: number
  /** Lease, budgets and food: what replaced 07's upkeep (the breakout bill is apart, as before). */
  readonly totalM: number
  /** The month's takings by what took them: the resorts' rooms, the pens' fees, the tracks' and the roam's fees, the hunts, the kitchens, what was sold, the day visitors at the gate. */
  readonly tookM: { readonly rooms: number; readonly pens: number; readonly loose: number; readonly hunt: number; readonly kitchen: number; readonly sales: number; readonly gate: number }
  /** Each zone's resorts, as their card would show them: what their beds took this month and what they cost. */
  readonly resorts: readonly { readonly zone: ZoneIndex; readonly tookM: number; readonly costM: number }[]
}
