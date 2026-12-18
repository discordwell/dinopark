/**
 * The scripted players' own numbers (unit `scripted`): how the breach bot aims, steers and judges.
 * None is a rule; each is a judgment about a plausible player, so a person can tune them here.
 */
export const BOT = {
  /**
   * R97 (economy's measure of 2026-12-18 02:43Z and 04:45Z): a contain is finished by 24 of 39 arrivals
   * with two or more of the detail, 3 of 38 with one, 0 of 60 with none; at R97's prices contain is the
   * right choice with two or more. The scripted players choose it with at least this many.
   */
  containWithMembers: 2,
  /** Nav cells down the distance field to aim the walk at. */
  lookaheadNavCells: 4,
  /** Packs still feeding are shot from this many cells, inside the rifle's reach (table 3.7: they notice at 2). */
  shootFeedingCells: 1.9,
  /** Section 9's script opens fire on a relay's packs from this many cells before it holds use; and past a shot's carry, a fight at a relay wakes another pack this near (the bot counts its rounds before it goes). */
  openFireCells: 2.5,
  /** The widest aim error, radians, at skill 0; it shrinks as skill rises. */
  aimErrorRadians: 0.03,
  /** A flare goes at a large animal charging or swinging within this many cells (r82). */
  flareLargeCells: 1.5,
  /** Stand this share of the use range from a relay or gate before holding use. */
  useRangeShare: 0.6,
  /** Facing within this, radians, counts as aimed for a throw. */
  aimToleranceRadians: 0.05,
  /** The walking cost of a nav cell the bot keeps out of (the headline's pen on the contain walk). */
  avoidCost: 20,
  /** Outnumbered, it makes for a station within this many cells before fighting. */
  refugeCells: 3,
  /** World metres beyond a charge's reach it steps off the charge's line. */
  dodgeMarginMetres: 1.5,
  /** A loose large animal within this many cells is walked round (the cells within 1 of it cost `avoidCost`). */
  largeAvoidCells: 4,
  /** Distance fields kept per level for walks round moving animals (each is a nav grid of floats). */
  fieldMemoMax: 48,
  /** R51: in the dome it makes for the tunnel's mouth until it is this close to the tunnel's axis, metres. */
  openingAxisMetres: 0.3,
  /** R87: armed and this near the relay it came to hold, it stands its ground when a hunter warns it. */
  standAtRelayMetres: 6,
  /** R59: warned by a hunter's sight, it backs off toward a point this many metres away from it. */
  backOffMetres: 4,
  /** R62: a gawker stops to look at small ones feeding once they are this near, world metres, well inside a hunter's dark sight (18 m). */
  gawkMetres: 12,
  /** R62: walking off the companion clock, it walks on until the clock has run back to this many seconds. */
  crowdedUntilSeconds: 0.5,
} as const

/**
 * R27: how a breach profile plays. `skilled` is the scripted player as it was: it reacts at once,
 * never stops, shoots feeding packs before they notice it and sprints whenever packs come.
 * `firstTimer` plays like someone who has not seen the level: it reacts late, stops to read the
 * map at every waypoint and after every fight, sprints only in a strike, hits with about half its
 * rounds, and keeps to the lit walk. Dying teaches it the level: it reacts and aims better
 * after each death, as a person does on a retry.
 */
export const BREACH_PROFILES = {
  skilled: {
    /** Seconds from seeing a threat to answering it. */
    reactionSeconds: 0,
    /** Seconds standing still to read the map on reaching a relay or a station. */
    waypointPauseSeconds: 0,
    /** Seconds standing still once the last animal coming at it is down. */
    fightPauseSeconds: 0,
    /** The share of rounds aimed true; the rest go wide by `missRadians`. */
    hitShare: 1,
    missRadians: 0.35,
    /** Shoots packs still feeding within reach, before they notice. R54: under the truce a shot is the loudest act, so no profile does. */
    shootsFeeding: false,
    /** Sprints only while the headline strikes (otherwise also to a station with packs coming). R54: a sprint is loud, so every profile keeps it for a strike. */
    sprintOnlyInStrike: true,
    /** How much dearer than its slowness the bot counts ground off the firm walk (1: just its slowness). */
    offWalkCost: 1,
    /** Each death closes this share of the gap to the skilled profile's reaction and aim: the level is no longer unseen. */
    learnPerDeath: 0,
    /** Seconds it keeps pulling the trigger on an empty rifle before it runs for rounds. */
    drySeconds: 0,
    /** Deaths before it runs for a near station when more is coming than it can shoot. */
    retreatAfterDeaths: 0,
    /** R59: deaths before it sneaks: walks round hunters' feeding grounds and backs off when one warns. */
    sneaksAfterDeaths: 0,
    /** R55, R62: it steps away from a member once the companion clock passes this share of its first mark (1: once the animals hiss). */
    companionShare: 0.5,
    /** R62: seconds it stops to look (map up) the first time each pack of small ones feeds in plain view within `BOT.gawkMetres`, until they first hiss at it with a member beside it. */
    gawkSeconds: 0,
    /** R54, R62, R87: deaths before it opens fire from range on the packs feeding at a relay (where no hold goes unseen) rather than walk in among them. */
    openFireAfterDeaths: 0,
  },
  firstTimer: {
    reactionSeconds: 1.2,
    waypointPauseSeconds: 8,
    fightPauseSeconds: 5,
    hitShare: 0.5,
    missRadians: 0.35,
    shootsFeeding: false,
    sprintOnlyInStrike: true,
    offWalkCost: 2.5,
    learnPerDeath: 0.34,
    drySeconds: 1,
    retreatAfterDeaths: 1,
    sneaksAfterDeaths: 1,
    companionShare: 1,
    gawkSeconds: 8,
    openFireAfterDeaths: 1,
  },
} as const

export type BreachProfile = keyof typeof BREACH_PROFILES
