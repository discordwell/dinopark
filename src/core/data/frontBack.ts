/**
 * Every number of the builder's new core, notes/design/04-builder-core.md ("front and back"). The
 * rules live in src/core/frontback; nothing there carries a number of its own.
 *
 * Each value is tagged as 04 tags its numbers:
 *   [04]     written in 04 (from the drafts' simulations), a starting value;
 *   [draft]  taken from a draft's sim (round-2/drafts/A, D or E) where 04 gives none;
 *   [guess]  nobody measured it;
 *   [tuned]  changed by the core lane's 200-seed sweeps (notes/design/core-account.md says from what).
 */
import type { SpeciesId } from '../../contract/park.ts'
import { REGULATION } from './regulation.ts'

/**
 * The edition of the rules in src/core/frontback: one more whenever a rule's code changes what a
 * click or a day does with these numbers unchanged. It and every table below make the rules' stamp
 * (stamp.ts) that a save carries.
 */
export const FB_RULES_EDITION = 5

/** The site is the present 30 by 20 grid (04 3.1). One cell on paper is 50 m, so 500 m is 10 cells. */
export const FB_SITE = { width: 30, height: 20, cellPaperMetres: 50 } as const

/**
 * The marks a scene's three species share: a period, a size, a temper. The owner, 2026-12-19, on size: "Size
 * isn't a tag for small or medium. Large and Colossal (which also gets Large) is how we do size tags; much
 * like humans when it comes to dinosaurs size does matter but only when it's big; some people just like to
 * see the charismatic mega-mega-fauna!" (R145). So there is no small mark, and a colossal animal carries
 * large as well.
 */
export const TAGS = ['jurassic', 'cretaceous', 'large', 'colossal', 'hunter', 'grazer'] as const
export type Tag = (typeof TAGS)[number]

export interface FbSpecies {
  /** Side of the square pen, 3 to 5 (04 3.1). [04] */
  readonly side: 3 | 4 | 5
  /** $M for the animal; a pen sells for half (04 3.9). [draft D] */
  readonly priceM: number
  /** Guests a day the animal draws at three stars, first of its kind (04 3.7). [draft D] */
  readonly crowd: number
  /** Chance a day it breaks out behind wire, fed. [draft D] */
  readonly menace: number
  /** Lane steps from a keeper yard (04 3.4): 14 plant-eaters, 10 small hunters, 6 the tyrannosaur. [04] */
  readonly reach: number
  /** s.9 and s.11 of the Act apply to it: the Act's and the night's "large predator". Not the size mark in `tags`. */
  readonly large: boolean
  /**
   * A period, a size, a temper: scenes are three species sharing one (04 3.6). The size marks (R145) are the
   * owner's side's sorting, his to correct (Addendum 17): large the stegosaurus and the triceratops; colossal,
   * and so large, the diplodocus and the tyrannosaur; no size mark on the gallimimus, the dilophosaurus and
   * the velociraptor. [guess]
   */
  readonly tags: readonly Tag[]
  /** The round it is first offered in (04 5). */
  readonly round: number
}

export const FB_SPECIES: Readonly<Record<SpeciesId, FbSpecies>> = {
  gallimimus: { side: 3, priceM: 6, crowd: 120, menace: 0.01, reach: 14, large: false, tags: ['cretaceous', 'grazer'], round: 0 },
  stegosaurus: { side: 4, priceM: 8, crowd: 150, menace: 0.01, reach: 14, large: false, tags: ['jurassic', 'large', 'grazer'], round: 0 },
  triceratops: { side: 4, priceM: 10, crowd: 170, menace: 0.015, reach: 14, large: false, tags: ['cretaceous', 'large', 'grazer'], round: 0 },
  diplodocus: { side: 5, priceM: 16, crowd: 280, menace: 0.005, reach: 14, large: false, tags: ['jurassic', 'large', 'colossal', 'grazer'], round: 1 },
  dilophosaurus: { side: 3, priceM: 10, crowd: 190, menace: 0.04, reach: 10, large: false, tags: ['jurassic', 'hunter'], round: 2 },
  velociraptor: { side: 3, priceM: 14, crowd: 240, menace: 0.06, reach: 10, large: false, tags: ['cretaceous', 'hunter'], round: 2 },
  tyrannosaurus: { side: 5, priceM: 30, crowd: 420, menace: 0.05, reach: 6, large: true, tags: ['cretaceous', 'large', 'colossal', 'hunter'], round: 4 },
}

export type FenceKind = 'wire' | 'electric' | 'moat'
export const FB_FENCE: Readonly<Record<FenceKind, { priceM: number; dayM: number; risk: number; view: number }>> = {
  /**
   * [draft E] risk; the moat's view cut ("a moat costs appeal") [draft E]. `dayM`: $M a day on the running clock, for the current and the men who
   * walk along it (R373). A strong fence was paid for once and never thought of again, and "security is expensive and it should feel like something
   * that you, the player, want to cut" (the owner, 2026-12-20): so it is cheap to put up and dear to keep. Round the one THREAT names it is worth it in 14 zoos of 24 once the first escape is over. [measured: tools/play/wise/choices.ts]
   */
  wire: { priceM: 0, dayM: 0, risk: 1, view: 1 },
  electric: { priceM: 1, dayM: 0.08, risk: 0.5, view: 1 },
  moat: { priceM: 6, dayM: 0.05, risk: 0.25, view: 0.9 },
}

/** 04 3.7: 0, 40, 70 or 100 percent by stars. [04] */
export const STAR_SHARE = [0, 0.4, 0.7, 1] as const
/** 04 3.7: 100, 50 or 25 percent for the first, second and later pen of a species. [04] */
export const NOVELTY = [1, 0.5, 0.25] as const
/** 04 3.4, R148: a tower's pack is this many animals of different species sharing a mark in its view (rules.ts towersOf). [04] */
export const SCENE_SPECIES = 3
/** 04 3.7, R148: a tower of three pays a quarter of its three animals' guests (TOWER.bonus[0]). [04, his side's guess] */
export const SCENE_BONUS = 0.25

/**
 * R148, the themed viewing tower (in the code, a scene). The owner, 2026-12-19 (Zoo, then island): "anyhow you
 * can only have one themed tower for each pack of 3; you'll get the option to upgrade if I can get, say,
 * 5-of-a-kind in a slightly larger radius! If I have two viewing platforms that share 2/3 dinos (and those dinos
 * are essential for meeting the quota) then each one only gets 3/4 of the bonus as they cannibalize each other!"
 * And of the platform: "a preem view like, say, three or more dinosuars with a shared characteristic" makes it
 * worth upgrading "to a themed dinosaur viewing tower".
 *
 * Read so (rules.ts towersOf): a pen's front is its viewing platform, and the player upgrades one to a tower. A
 * tower stands on a pack: three animals of different species that share a mark, their platforms within
 * `view[0]` cells of the tower's. No two towers stand on the same three. A tower whose `view[1]` holds five
 * animals with its mark (its three and two more, any species) can be upgraded again. Two towers whose counted
 * animals share `sharedAnimals` or more each get `sharedShare` of their bonus. Numbers: [his side's guess]
 * where 06 gives one, else [guess].
 */
export const TOWER = {
  /** The round towers open in: Series B, the zoo's last round, where a guest's sight first counts (06 section 3). [core's choice; undo: 4, the headline] */
  round: 2,
  /**
   * Cells from the tower's platform to a counted animal's platform: three, then five. [his side's guess] Core
   * seventeen, the builder's table with the advisor's section mend: at [3, 5] 15 of 20 follower parks can make a
   * tower when the investors' letter comes, 7 of them only by a move; at [5, 7] all 20, none by a move only, and
   * Series B met by its date on 13 (8 at [4, 6], 9 at [3, 5]). [5, 7] is core's choice, kept off here because it moves the
   * three saved test parks (reference-parks-save) and the tests of five lanes read them: asks/coordinator.md.
   */
  view: [3, 5] as const,
  /** The share of the counted animals' guests a tower adds: three, then five. [his side's guess] */
  bonus: [SCENE_BONUS, 0.5] as const,
  /** $M to upgrade a platform to a tower, then to its second tier. [guess] */
  priceM: [6, 8] as const,
  /** Animals five of a kind means. [his] */
  five: 5,
  /** Two towers sharing this many counted animals or more each keep `sharedShare` of their bonus. "share 2/3 dinos" [his] */
  sharedAnimals: 2,
  /** "each one only gets 3/4 of the bonus" [his] */
  sharedShare: 0.75,
} as const

/**
 * R148, the threat meter (threat.ts): "The game will lie to you and give you a threat meter but in reality the threat
 * is basically minimal!" (the owner, 2026-12-19). A pen's look is `animal` plus its marks' weights, times its fence's,
 * `kept` when keepers reach it and `station` when a station stands within `stationCells` of its front; the meter is
 * the pens' mean look over `most`. None of it changes a breakout's chance or bill. [guess, core round eleven]
 */
export const THREAT = {
  animal: 1,
  marks: { hunter: 2, large: 1, colossal: 1 },
  fence: { wire: 1, electric: 0.75, moat: 0.5 },
  kept: 0.8,
  station: 0.7,
  stationCells: 6,
  /** An unwatched tyrannosaur behind wire: 1 + 2 + 1 + 1. */
  most: 5,
} as const satisfies { animal: number; marks: Partial<Record<Tag, number>>; fence: Record<FenceKind, number>; kept: number; station: number; stationCells: number; most: number }

export const STARS = {
  /** 04 3.5: no works within 2 cells of the viewing spot. [04] */
  unspoiltCells: 2,
  /** 04 3.6: a viewing spot's sights are the platforms within 3 cells of it (the advisor's "same sights", R148: TOWER.view[0]). [04] */
  sceneCells: 3,
  /** 04 3.4: an unkept animal breaks out twice as often. [04] */
  unkeptRisk: 2,
} as const

/** What laying one cell costs, $M (04 3.2: priced in the hand). [draft E] */
export const LAY = {
  path: { open: 0.2, forest: 0.4, water: 1 },
  lane: { open: 0.1, forest: 0.2, water: 1 },
  /** One network passing under the other. [draft E] */
  underpass: 1,
} as const

/**
 * The bridge guests go over a staff path by (frontback/bridge.ts bridgesOf). Metres to its boards; and what passes over it is at least so high, so that whoever walks there has his head free: a coaster's rails, with the
 * beam they lie on, the floor of a cabin, and that of a cabin in its glass. Lower than that the walk lies flat, as anywhere under a ride.
 */
export const FOOTBRIDGE = { boardsM: 3.8, clear: { rails: 7.6, cabin: 6, glass: 7 } } as const

/**
 * The keepers' tunnels (the owner, 2026-12-29: "Ultimately there has to be a reason for the tunnels, because tunnels are expensive to build! ... letting people walk all the way
 * round is (usually) worth the cost!"; "you can build something on top of it! The point of having a tunnel is that you can do that!"). A square of one costs the same under whatever
 * stands on it, and none goes through water or rock. A back area that is made a tunnel gives back this share of what its own squares cost.
 */
export const DIG = { squareM: 0.3, backGives: 0.5 } as const
/**
 * Whether a player is offered tunnels: in the hand, in a pen's window, in the handbook. They are since they have the look the owner asked for on 2026-12-30: the ground
 * over them ordinary ground, and a switch that shows them below it (R465). False takes them off everywhere, but for `?tunnels=1` in the address, to be tried; and what
 * stands stays. The rules have them either way, and a scripted player lays them where he is told to (`keepers: 'tunnel'`). With them the piece that hides staff paths goes off the garden's tray.
 */
export const TUNNELS: { offered: boolean } = { offered: true }

/**
 * Guests who look in from more than the front. `side`: what each further side brings that a walk merely passes, the whole length of it. `whole`: what it brings in place of that when they can walk
 * all the way round, which the keepers' tunnel makes possible: it is the closed walk that is worth the money, for a fifth of the other sides is walked past anyway [measured: tools/play/allRound.ts].
 * A side seen whole has room at its rail for as many parties as a plain platform.
 */
export const ALL_ROUND = { side: 0.03, whole: 0.3 } as const

export type BuildingKind = 'visitorCenter' | 'lab' | 'yard' | 'station' | 'control' | 'shelter'
export const FB_BUILDING: Readonly<Record<BuildingKind, { priceM: number; upkeepM: number; works: boolean; round: number }>> = {
  visitorCenter: { priceM: 0, upkeepM: 0, works: false, round: 0 },
  /** 04 3.4: the lab is the first yard. */
  lab: { priceM: 0, upkeepM: 0, works: true, round: 0 },
  yard: { priceM: 6, upkeepM: 0.4, works: true, round: 1 },
  station: { priceM: 8, upkeepM: 0.4, works: true, round: 3 },
  control: { priceM: 4, upkeepM: 0, works: true, round: 3 },
  /** s.14's staff shelter is not one of 04 3.5's works: it spoils no view. */
  shelter: { priceM: 6, upkeepM: 0, works: false, round: 3 },
}
/** What ground takes what. [guess: the core lane's rule, not 04's; see core-account.md] */
export const FB_GROUND = {
  /** A pen may stand on forest: the trees stay inside its fence. Buildings need open ground. */
  penOnForest: true,
} as const

/** Buildings are 2 by 2 with one door at the middle of the side they face. [draft E] */
export const BUILDING_SIDE = 2

export const MOVE = {
  /** 04 3.9: anything moves for $1M. [04] */
  priceM: 1,
  /** 04 3.9: a pen sells for half its animal's price. [04] */
  sellShare: 0.5,
} as const

/** s.11: certifying a station as an armoury, and each heavy weapon. [draft E] */
export const ARMOURY = { certifyM: 8, weaponM: 1, upkeepM: 0.4, weaponsPerLargePredator: 3 } as const

export const DAY = {
  /** $M a guest pays in a day (04 3.7: each guest pays the same). [draft D] */
  ticketM: 0.012,
  /** 04 3.10: a breakout's bill, $M, by the steps the nearest station's team walks. [draft E] */
  billBaseM: 1,
  billPerStepM: 0.15,
  billMaxM: 6,
  /** Steps when no team can reach the pen at all. [draft E] */
  unreachableSteps: 40,
  /** s.4's cheap way: the control room within this many cells halves a pen's breakouts. [04] */
  controlWatchCells: 5,
  controlWatchRisk: 0.5,
  /** R118 (2): stun rounds take a team longer to bring the animal down, so its steps cost this much more. [guess, from the old core's stunMultiplier] */
  stunStepShare: 1.5,
  /**
   * R118 (2): lethal rounds kill the animal and the lab breeds its replacement at this share of its price.
   * R127 (2): 0.075 (was 0.25, where lethal was never the cheaper answer): stun is the cheaper near a
   * team, lethal far off or for a cheap animal, in about a fifth to a third of breakouts. [tuned]
   */
  lethalReplaceShare: 0.075,
  /** The round whose first day always sounds one siren (builder, 08:58Z; the old r48): Series A, the first round with keepers. [ruling asked] */
  firstSirenRound: 1,
} as const

/** The Dinosaur Parks Act (04 6). Measured in a straight line on the plan. */
export const ACT = {
  /** s.7 and s.14: 500 m on the plan. */
  radiusCells: REGULATION.radiusCells,
} as const

export type SectionId = 's4' | 's7' | 's9' | 's11' | 's14'
/**
 * The sections as written (04 6). Where s.7 is shown to a player, the owner's sentence is its text
 * (brief for the core lane, 2026-12-18), taken from regulation.ts and never reworded here.
 */
export const SECTIONS: Readonly<Record<SectionId, { round: number; text: string }>> = {
  s4: { round: 3, text: 'A park open to the public is operated from a control room on the site.' },
  // Owner's wording, 2026-12-16, kept verbatim through REGULATION.sentence: s.7 is shown as his sentence.
  s7: { round: 3, text: REGULATION.sentence },
  s9: { round: 4, text: 'A large predator is kept behind an electric fence or a moat.' },
  s11: { round: 4, text: 'Three heavy weapons per large predator, held in a certified armoury.' },
  s14: { round: 3, text: 'One staff shelter with a helicopter pad, no nearer than 500 m to the control room.' },
}

/** A stable id per party, for the seal, the letter and the top strip (builder's ask, 07:09Z). */
export type PartyId = 'founders' | 'welfare' | 'investors' | 'ministry' | 'tourism' | 'underwriters'

export interface FbRound {
  readonly name: string
  readonly partyId: PartyId
  /** 04 5: who asks. */
  readonly party: string
  /** 04 5: the one new thing. */
  readonly adds: string
  /** $M paid when the round opens. [draft E, tuned] */
  readonly grantM: number
  /** Guests a day the party asks for. [tuned] */
  readonly guests: number
  /** Days the round lasts; its deadline is the day it opens plus these. [tuned] */
  readonly days: number
  /** The parcel: columns 0 to maxX are open ground once the round opens. [guess] */
  readonly maxX: number
}

export const ROUNDS: readonly FbRound[] = [
  { name: 'Seed', partyId: 'founders', party: "The lab's founders", adds: 'Pens and the path: Seen', grantM: 25, guests: 100, days: 2, maxX: 13 },
  { name: 'Series A', partyId: 'welfare', party: 'The Animal Welfare Board', adds: 'Keeper yards and lanes: Kept', grantM: 35, guests: 440, days: 2, maxX: 16 },
  { name: 'Series B', partyId: 'investors', party: 'The investors', adds: "Guests' sight: Unspoilt. The first hunters. Themed towers", grantM: 35, guests: 1040, days: 2, maxX: 19 },
  { name: 'The licence', partyId: 'ministry', party: 'The Ministry', adds: 'The Dinosaur Parks Act', grantM: 40, guests: 1100, days: 3, maxX: 21 },
  { name: 'The headline', partyId: 'tourism', party: 'The Tourist Board', adds: 'The tyrannosaur', grantM: 45, guests: 1330, days: 2, maxX: 23 },
  // IPO 1680 -> 1500 (round four, R128 (1)): the Ice Age's one zone is kept on the largest parcel, about 63 cells the round's pens had (core-account.md).
  { name: 'IPO', partyId: 'underwriters', party: 'The underwriters', adds: 'The largest parcel', grantM: 45, guests: 1500, days: 3, maxX: 29 },
]

/**
 * R148, the two plots. The owner, 2026-12-19 (Zoo, then island): "While in the zoo stage you will be able to buy two
 * nearby plots of land to expand onto; this will give you a crack at designing parallel areas." Each plot is
 * `columns` more columns beside the park's land, bought for `priceM`, offered from its round's letter while the zoo
 * lasts (rounds before `offeredUntil`), the first before the second; what is bought stays the park's, so every
 * round's parcel from then on runs that many columns further (to the site's edge).
 * Core round eleven tried selling the land Series A and Series B hand over instead (their columns held back until
 * bought): first deadlines fell in both rounds (seeds 1-100, follower/optimiser/careful, Series A 94/99/98 to
 * 86/93/95, Series B 61/100/86 to 41/98/33), so as the brief said, the rounds keep their land and the plots are
 * extra land beside it. [his side's guess: rounds 2 and 3 each offer one; columns and prices guess, core round eleven]
 */
export const LAND = {
  plots: [
    { round: 1, columns: 3, priceM: 6 },
    { round: 2, columns: 3, priceM: 8 },
  ],
  offeredUntil: 3,
  /** Bought this many days or fewer before the Ministry's news, its money comes back: he had bought $14M of it the day before (day-2, 2026-12-24). */
  backDays: 5,
} as const satisfies { plots: readonly { round: number; columns: number; priceM: number }[]; offeredUntil: number; backDays: number }

/** 04 5: a missed deadline gives a bridge: more days, less money in the next round. [draft E] */
export const BRIDGE = {
  days: 2, loanM: 10, nextGrantShare: 0.8, secondMissGrantShare: 0.5,
  /** Rule added to 04: a bridge also opens this many columns of the next parcel early, since a missed demand is most often short of land. [guess] */
  columns: 2,
} as const

/**
 * A near miss (R127 (1)): a round whose counted guests fall short of the demand by less than `share`
 * of it on its deadline runs one day late with the bridge's early columns (BRIDGE.columns) and is met
 * at that day's end for `feeM`, where a miss of any size is otherwise a bridge. `share` 0 is the rule
 * off. [guess]
 */
export const NEAR_MISS = { share: 0.1, feeM: 3 } as const

/**
 * 04 8: the Ice Age project, and the cut inside it. This one table decides when the attack comes; the
 * test door's B cuts at any moment whatever it says. The owner's words it answers to: "they're planning
 * a new bit for their park or they're deep into the weeds in the game and suddenly they're forced into
 * first-person", and "if they do a good job with security then it almost becomes harder because the
 * dinosaurs will wait".
 */
export const ICE_AGE = {
  /** The round it opens in, the IPO, and on whose own new columns (the last parcel). [04] */
  round: 5,
  /** It opens once the park has this many pens. [04] */
  pens: 6,
  /**
   * Whether a part must stand on the last parcel (the round's own new columns) or may stand on any free
   * open ground. 04 opens the project "on the last parcel"; held to it, the scripted players had filled
   * those columns with pens for the round's demand and no 4-cell part fitted on 4 seeds of 5, so the cut
   * came at the bell. [the core lane's rule, R-numbered in core-account.md]
   */
  lastParcelOnly: false,
  /**
   * R128 (1), one zone: every part after the first shares an edge with a part already staked, so the
   * mammoths' ground reads as one place. Off: a part stands on any free ground of the site. [R128]
   */
  oneZone: true,
  /** The parts it asks for, in order, each a staked plot of this side (art's prop.plot is 3, 4 or 5). [guess] */
  parts: [3, 3, 3, 3, 3, 3, 3],
  /** A part's stakes and survey, $M. [guess] */
  stakeM: 0.5,
  /** 04 8.2: the animals wait this many parts, and one more for each of the four kinds of security done well. [04] */
  wait: 3,
  /** "A station within a short walk of every path": steps over path and lane from a station's door to every path cell. [guess] */
  shortWalkSteps: 20,
  /** "Two armouries". [04] */
  armouries: 2,
  /**
   * R128 (2), the bell waits for the mending: on the morning after, the bell is this many days ahead
   * or as far as it was, whichever is more (a broken pen mends at the end of a day it is seen and kept,
   * so the second day counts it). 0 leaves the bell where it was. [R128]
   */
  morningDays: 2,
  /** 04 8.1: "Mammoths land in ten days": the days from the letter's day, that day counted, to the end of the day they land on, once every part is staked (R138 (2)). [04] */
  landDays: 10,
  /**
   * R142 (1): how many places the search tries before it takes a part as leaving the ground finishable
   * (iceAge.ts finishes). Past it the part is allowed, so a slow search never refuses one. [guess; 20000 -> 100000
   * in core round eleven: on seed 4's IPO park as R148's towers left it the search ran past 20000 and allowed a part
   * that walled the ground in at five parts (iceAge.test.ts); 50000 was enough there]
   */
  finishTries: 100000,
} as const

/**
 * R138 (2): the mammoths, one pen on the whole of the Ice Age's ground once they land. A herd grazer:
 * its keepers reach as far as any plant-eater's; it draws as a pen does, by its stars (no novelty, no
 * fence, no scene), and never breaks out. `animals` is how many stand on the ground (art's count).
 * [guess, core round eight: a draw worth finishing the project for, about a third of the underwriters' number]
 */
export const MAMMOTHS = { crowd: 500, reach: 14, animals: 7 } as const

/**
 * R136, a broken pen mended in its turn or now for money. At a day's end each keeper yard (the lab
 * the first) mends one broken pen it feeds, the nearest first (rules.ts mendTurns); "mend now" costs
 * `share` of what the pen's animal and fence cost to build. [tuned, core round eight: paying for every
 * broken pen of the median of thirteen mornings costs about one whole day of that park's income]
 */
export const MEND = { share: 0.18 } as const

/**
 * 06 rule 2, a ground: open ground on a parcel, fenced and gated, joined to the path, holding a herd or a
 * pack bought by the head (core round nine builds only what the test parks need; the design round sets the
 * rest). `cellsPerHead`: cells of ground an animal needs. `fence`: what a ground is fenced with (who is out at
 * night is read as a pen's). [guess, core round nine: 06 rule 7 says open ground does not fit on 30 by 20
 * cells with what is there; the exposed park's largest free pieces are 19 and 16 cells]
 */
export const OPEN_GROUND = { cellsPerHead: 1.5, fence: 'electric' } as const satisfies { cellsPerHead: number; fence: FenceKind }

/** What a ground is for (06 section 4): a ride guests take through it, or a lodge where they shoot. The mammoths' herd is one too. */
export type GroundUse = 'safari' | 'hunt' | 'herd'

/** Each ground's name on its gate sign. The owner, 2026-12-19: "a Raptor Safari where there are large open spaces". */
export const GROUND_NAMES: Readonly<Record<GroundUse, string>> = { safari: 'the Raptor Safari', hunt: 'the hunting ground', herd: 'the mammoths' }

/**
 * 06 section 5 item 1: the three test parks remade as late parks, each owning a night's worth of raptors
 * on open ground (06 section 4: a safari ground with the park's largest pack, a hunt ground) besides what
 * its pens hold. [guess, his side's: "20 or more, in two or three packs on open ground"]
 */
export const LATE_PARK: readonly { readonly use: Exclude<GroundUse, 'herd'>; readonly species: 'velociraptor'; readonly head: number }[] = [
  { use: 'safari', species: 'velociraptor', head: 12 },
  { use: 'hunt', species: 'velociraptor', head: 10 },
]

/** Where the game stands the visitor center and the lab before the seed round. [guess] */
export const START = {
  visitorCenterColumn: 4,
  labOffset: 3,
  /** The share of the seed parcel's dry, ridge-free ground the gate must reach on foot. [guess] */
  gateReachShare: 0.7,
} as const

/**
 * Default names for animals (04 10: "every animal has a name on its gate sign, one click to
 * change"): plain short ones, as people give them (R443). None is a member of the detail (src/core/data/risk.ts ROSTER).
 */
export const ANIMAL_NAMES: readonly string[] = [
  'Max', 'Molly', 'Bruno', 'Daisy', 'Oscar', 'Ruby', 'Toby', 'Greta', 'Hugo', 'Rosie',
  'Charlie', 'Nell', 'Archie', 'Penny', 'Otto', 'Millie', 'Frank', 'Lola', 'Gus', 'Martha',
  'Jack', 'Edie', 'Walter', 'Ida', 'Felix', 'Dora', 'Leo', 'Tilly', 'Barney', 'Stella',
]

/** Longest name the gate sign takes: art/signs draws up to eight characters (coordinator, 07:08Z). A longer name is refused with the code 'name'. [art] */
export const NAME_MAX = 8

/**
 * R150, attention by day: what each thing the player does with an exhibit animal counts toward its place at the top
 * of the park (attention.ts `attentionOrder`), which the night reads (ParkState.leader). The owner, 2026-12-19: "We
 * care about what you spent time on. Because if you spent forever painting a dinosaur, then that painted dinosaur
 * should show up a lot." It changes no rule of the day and shows nowhere. One line a weight. [core's weights, guess]
 */
export const ATTENTION = {
  named: 3,
  painted: 2,
  moved: 1,
  looked: 0.5,
  tower: 2,
} as const
export type AttentionAct = keyof typeof ATTENTION

/**
 * R150: what the test parks' players did with one of their animals, written into each park (referenceParks.ts) on
 * top of the scripted player's own acts, so each night's leader is an animal the player cared for and not simply
 * the largest: the first pen of `species` gets these counts. [core's choice, round eleven]
 */
export const REFERENCE_ATTENTION: Readonly<Record<'compact' | 'sprawling' | 'exposed', { readonly species: SpeciesId; readonly acts: Readonly<Partial<Record<AttentionAct, number>>>; readonly coat: string }>> = {
  // coat: the one it was painted (FB_PLAYERS.coats), so every test night has a painted animal (actors' ask, 12:13Z). [guess]
  compact: { species: 'stegosaurus', acts: { named: 1, painted: 6, looked: 4 }, coat: 'moss' },
  sprawling: { species: 'triceratops', acts: { named: 1, painted: 3, looked: 5 }, coat: 'rust' },
  exposed: { species: 'dilophosaurus', acts: { named: 1, painted: 2, looked: 6 }, coat: 'ochre' },
}

/** What the advisor names (players.ts `advice`): a rule the screen shows, so it is part of the rules' stamp. */
export const ADVISOR = {
  /**
   * Core seventeen: when no new part and no move of a part meets a section, the advisor looks at
   * this many spots for each pen to move it aside (cheapest-starred first) before he would sell
   * one, and names whichever loses fewest guests. 0: he only sells, as before.
   */
  roomByMove: 4,
  /**
   * Core seventeen: the advisor names no part that leaves a section of the Act unmet that the park met,
   * unless the cash left pays the part that meets it (players.ts breaksTheAct; the optimiser and the
   * careful player do not read him). Off: as before, a pen whose new path no station covers could
   * shut the park for the day.
   */
  keepsTheAct: true,
  /**
   * R128 (3): on the morning after, the advisor counts a broken pen that is seen and kept as mended (it
   * mends by itself at the day's end) when he looks for what the park needs, and names first a broken
   * pen that lacks its keeper. Off: he reads the park as it stands, broken pens at nothing. [R128]
   */
  countsMending: true,
  /**
   * R136 (2): on a morning whose broken pens will not all mend by turns before the bell, and whose
   * demand is short without them, the advisor names a mend now, the pen that draws most first
   * (players.ts mendClick). Off: he never names a mend. [R136]
   */
  namesMend: true,
  /**
   * Core rule 31: where scenes are in force and the park is short of the demand, the advisor names the
   * animal that makes a scene a species short (its need carries the scene) before the best-drawing
   * animal, so the headline's letter, which asks for a scene, and the advisor agree. [measured]
   */
  /**
   * Round four, step 4: the advisor names at most this many of the Ice Age's parts on one build day,
   * so a player who does what he says marks the ground out over days, not in one breath (the follower
   * staked every part up to the cut in one run on one day in 90% of its games). [measured]
   */
  partsADay: 3,
  namesScene: true,
  /** How many species short of a scene a spot may be for the advisor to name an animal toward it (1: only one that makes it). [measured] */
  sceneShort: 1,
  /**
   * When nothing on offer fits anywhere, name the pen to sell whose freed ground takes the animal for
   * more guests (round three, step 5; measured in core-account.md). Off: the advisor only says there
   * is no room. [measured]
   */
  namesSale: true,
  /**
   * R148: short of the demand, he names a tower before the animal he would name next when the tower brings at
   * least this share of the animal's guests a $M (both by the hand's preview). 0: a tower whenever one adds
   * guests. [measured, round eleven: at 0 the follower spent the money of animals on towers that added 20 guests]
   */
  towerFirst: 1,
  /** R148: with the round's demand met, he names the plot on offer when the cash pays it and this much more. [guess] */
  landSpareM: 10,
  /**
   * Core round thirteen: he names the plot on offer once, in the first round the parcel's ground stands this full
   * (park.ts parcelFull) and the cash pays for it, before any animal. [guess: the coordinator's two thirds, brief 13]
   */
  landFull: 2 / 3,
  /** The square a pen needs, for how full the parcel is (park.ts parcelFull): the smallest pen's side. [guess] */
  fullSide: 3,
} as const

/**
 * The scripted players' own numbers (src/core/frontback/players.ts). Not rules: how each player
 * judges a click.
 */
export const FB_PLAYERS = {
  /** Past the demand, the optimiser buys only at this many guests a day per $M. [guess] */
  optimiserMinRatio: 4,
  carefulMinRatio: 4,
  /** Past the demand, the careful player keeps this much cash. [guess] */
  carefulReserveM: 4,
  /**
   * R148: past the demand, he buys a plot only with this much left after it, so the next round's animals are not
   * spent on land. [measured, core round eleven: at his 4 he bought plot 1 at Series A's end and missed Series B
   * in 4 games of 100]
   */
  carefulLandReserveM: 20,
  /** What the optimiser and the careful player count a cell of ground as worth, $M. [guess] */
  landM: 0.5,
  /**
   * R150: what the players do with their animals beyond the rules (players.ts TOUCH), so each night's leader is his
   * own: the follower opens the card of every animal he places and paints his first one a coat each round (these,
   * in order); the careful player names every hunter he places (these, in turn); the optimiser does neither.
   * [core's guess at their characters]
   */
  coats: ['sand', 'rust', 'moss', 'slate', 'ochre', 'ash'],
  carefulNames: ['Warden', 'Sentry', 'Tracker', 'Ranger', 'Marshal', 'Keeper'],
  /**
   * The share of placing clicks a person slips on (a turn or one cell wrong), for the cliff measured
   * on players that err as people do (tools/core-table.ts --slips people). Not measured on people:
   * one placing click in ten, as the strangers' notes on the old builder had about one placement in
   * eight or ten moved or sold soon after. [guess]
   */
  peopleSlipShare: 0.1,
  /**
   * R128 (1): how many of the Ice Age's parts the players keep ground for once the project opens ("mark
   * out their ground": a person told it leaves ground), in the order their plan would stake them. 0 is
   * none. [guess]
   */
  keepZoneParts: 7,
  /** They keep it once this many parts are staked (0: from the project's opening). [guess] */
  keepZoneFrom: 0,
} as const

/**
 * 05 rule 12, the band, as `sim.mjs` (notes/design/round-3/synthesis/) plays it: the night's jobs,
 * raptors and rounds from the park at the cut (src/core/frontback/band.ts). Labels are 05's table's.
 */
export const BAND_05 = {
  /** The walk the jobs aim at, metres (R99). [guess] */
  walkM: [1500, 2100] as const,
  /**
   * An island's walk (metres) and most jobs: 07 section 20's night minutes (skilled 15.2, first-timer 15.4) on one
   * site, where `walkM` and `jobs` left the skilled player's night at a median 11.7 minutes, within a fifth on 6 of
   * 20 (first-timer 11 of 20); with these, 13.9 and 12 of 20 (first-timer 9 of 20, its night lengthened most by trips to
   * racks off its way); [1800, 2400] gave 9 and 11 (tools/island-pieces.ts, round twenty-one). [tuned] Undo: walkM's
   * and jobs' own.
   */
  island: { walkM: [2100, 2700] as const, jobsMost: 9 },
  /** Jobs: at least, at most. [guess] */
  jobs: [5, 7] as const,
  /** K = M - this: the jobs that may be left (05 rule 7). [guess] */
  jobsLeft: 2,
  /** The middle: one raptor per this many metres of the walk. [guess] */
  metresPerRaptor: 40,
  /**
   * The pull: the share of the way from the park's own raptors to the middle. [tuned: R134 lets it be 0.3 to 0.5;
   * core round seven chose 0.3 (it lost the fewest parks more than one first night in five, 05 section 9 item 13);
   * 0.5 since core round eleven, as the coordinator ruled (04:21Z) from the oracle's table of the real night
   * (notes/design/round-3/after-band.md on lane/oracle bedc7f0c): at 0.3 the first-timer's order of the builders'
   * medians breaks (careful 1.09 men against the follower's 0.87), at 0.5 it holds (1.00, 1.35, 1.91), the longest
   * quiet stretch is shorter on 10 of 12 rows, and a first night is lost 1 time in 240 against 4. Undo: 0.3]
   */
  pull: 0.5,
  /** Pacing: a raptor beside every this many seconds of a likely walk, widening by `gapStep` to `gapMost`. [sim] */
  gapS: 30,
  gapStep: 5,
  gapMostS: 45,
  /**
   * Round nineteen, step 6, edited by gameplay 2026-12-19 (core round thirteen, 11:35Z: "206 of 210 ground packs in the
   * level are one"; 05 rule 12, two to a pair): the singles the pacing leaves come two to a pair, the amount kept, each
   * pair at the first of two singles placed one after the other. [mine] Undo: false (singles stay single).
   */
  pairs: true,
  /**
   * Round twenty-one (07 rule 17's den; the owner, "if the player doesn't see it it doesn't matter"): a den's front is
   * one of the night's jobs, and the walk takes it among its K, so its carcass and feeding pair are met. [mine] Undo:
   * false (dens lay wherever their pens stood, off the walk on about half the islands).
   */
  denJobs: true,
  /** Raptors to a pack at most. [sim] */
  packMost: 2,
  /** The door's pair. [guess] */
  doorPair: 2,
  /**
   * Rounds: per raptor in play, at least, and the rifle's own at the door. [guess]; roundsPerRaptor
   * [tuned, core round six: 1.1 to 1.6 on parks from the real cut, 05 section 9 item 12]
   */
  roundsPerRaptor: 1.6,
  minRounds: 14,
  /**
   * Round nineteen, step 3, edited by gameplay 2026-12-19 (core's 11:50Z; the coordinator after stranger T: "26 rounds came
   * to hand for 21 kills"): the night's rounds, the rifle's included, are `roundsPerFight` for each raptor awake within
   * `carryM` of the walk the jobs ask (the fights a walk is likely to have), at least the rifle's own; not the raptors in
   * the park. They stand on `racksMost` racks at most, at the stations nearest the walk, spread along it. [tuned] Undo:
   * `roundsFrom` 'raptors' (roundsPerRaptor, minRounds, a rack at every station past rackFromDoorCells).
   */
  roundsFrom: 'fights' as 'fights' | 'raptors',
  roundsPerFight: 1.7,
  /**
   * Round twenty-one, step 2 (one band for every place; the coordinator: the count must be what the walk meets): the walk
   * meets a pair of raptors about every this many metres, so the fights counted are no more than `packMost` raptors for
   * each. Measured on the round's start (6 places x 10 seeds, slow and firstTimer): 5.2 to 6.0 pairs fought on walks of
   * 1.6 to 1.8 km on every place but thin, against 17 to 19 raptors counted beside the test parks' walks and 11 to 12 the
   * islands'. `roundsPerFight` went from 1.2 to 1.7 with it (rounds per fight met). [tuned] Undo: Infinity and 1.2.
   */
  metresPerFight: 300,
  /**
   * R172 (2): rounds for each raptor beside the walk past the fights counted (how close the fights come): the test parks'
   * rounds go from 17 to 19 back to 21 to 23, R172 (3)'s most, and an island whose pairs are no closer than
   * `metresPerFight` is as it was. [tuned, round twenty-two] Undo: 0.
   */
  closeRoundsPerRaptor: 0.5,
  /**
   * R172 (3) (the owner's: "the rounds a test park holds do not rise above what they were before this ruling's
   * measurements began (21 to 23)"; his side's "Do not raise it to make the night kinder"): the most a night's rounds
   * come to, the rifle's included, whatever the fights. [the owner's] Undo: Infinity.
   */
  roundsMost: 23,
  /**
   * R172 (1): the shortest walk a place with few hunters is given, metres (its walk is a pair each `metresPerFight` of
   * the hunters it holds, down to this). [tuned, round twenty-two] Undo: walkM's and island's own.
   */
  walkFloorM: 1200,
  /**
   * R164 (the coordinator's, 2026-12-19, from lane/pack's table): the second fight's racks (behind the test door's
   * &fight=wound), placed as today's by `roundsPerFight`: a first-timer who wounds fires 10.7 rounds a night where today's
   * fight takes 17.6, so 1.2 x 10.7 / 17.6. Added by lane/pack. Undo: 1.2 (one number for both fights). Edited by the
   * gameplay lane, 2026-12-19 (round twenty-one, step 2; told asks/pack.md 19:34Z): moved with `roundsPerFight` by its
   * ratio, 0.75 x 1.7 / 1.2, for the pack lane to measure again. Undo: 0.75. Edited by lane/pack, 2026-12-19 (R169 (3),
   * round five, notes/design/round-6/pack-table.md): with R169 (2) built (`WOUND.witnessesTurn` 'seen', `followersMost` 1)
   * the first-timer still lost 0.20 nights a night at 1.06; over 120 nights it loses 0.11 at 1.2 and 0.06 at 1.3, the
   * smallest move under R169's 0.10: about two rounds more a test park (compact 5 to 7, sprawling and exposed 6 to 8; the
   * rifle's 6 at the door and today's racks unmoved). Undo: 1.06.
   */
  woundRoundsPerFight: 1.3,
  racksMost: 4,
  rifleStart: 6,
  /** The rifle holds this many, and no rack gives more (05 section 9 item 14). [guess], from A */
  rifleHolds: 12,
  /**
   * Rule 11: the siren wakes this many sleeping packs near the way home at most, the nearest the way first.
   * [tuned, core round seven: every pack within earshot before; 05 section 9 item 15]
   */
  sirenWakes: 2,
  /** A rack stands at a station this many cells or more from the door (the larger axis). [guess] */
  rackFromDoorCells: 4,
  /** An armoury's rack holds this many shares. [guess] */
  armouryShares: 2,
  /** A shot and a horn carry this far, metres (05 section 9 item 2). [sim] */
  carryM: 48,
  /** How far a pack's nearest animal stands from the way beside it, metres, drawn in this range. [guess] */
  besideM: [8, 32] as const,
  /** How far a large animal stands from its pen's front, metres, drawn in this range. [guess] */
  largeBesideM: [0, 12] as const,
  /** The night's grid. [built] */
  cellM: 24,
} as const
