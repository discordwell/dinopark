/**
 * The scripted players' own numbers (unit `scripted`): how the breach bot aims, steers and judges.
 * None is a rule; each is a judgment about a plausible player, so a person can tune them here.
 */
export const BOT = {
  /**
   * Round twenty-two (R172 (3)): with rounds in hand, short of what a job asks, a scripted player goes for a rack only
   * when the way through it is no more than this many metres (weighted as its way is) longer than its way to the job:
   * the rack is on its way, as a person who reads the racks' marks sees it. Dry, it goes to the nearest. [guess] Undo:
   * Infinity (the nearest rack, wherever it is).
   */
  rackDetourMetres: 120,
  /** Round nineteen (RACK): at a rack, the scripted players ask for its rounds when the rifle has room for all of them, or holds this many or fewer. [guess] */
  rackTakeAtMost: 3,
  /** Round nineteen, step 6: a scripted player stays on the animal it aims at unless another as pressing is this much nearer. [guess] */
  keepAimMetres: 3,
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
  /** A large animal charging or swinging within this many cells is a threat to react to. */
  largeNearCells: 1.5,
  /** Stand this share of the use range from a relay or gate before holding use. */
  useRangeShare: 0.6,
  /** The walking cost of a nav cell the bot keeps out of (the headline's pen on the contain walk). */
  avoidCost: 20,
  /** Outnumbered, it makes for a station within this many cells before fighting. */
  refugeCells: 3,
  /** On ground with heights: how long it knows where a place is after a bank has come between. */
  knowsSeconds: 40,
  /** Round sixteen: in a station, it stays in while the big one searching for it stands this near (breachBot.ts). */
  bigOneWaitMetres: 40,
  /** On the one night, where the big one may stand about for as long as it likes, it waits for it no longer than this and goes on. */
  bigOneWaitSeconds: 40,
  /** World metres beyond a charge's reach it steps off the charge's line. */
  dodgeMarginMetres: 1.5,
  /** A loose large animal within this many cells is walked round (the cells within 1 of it cost `avoidCost`). */
  largeAvoidCells: 4,
  /** Distance fields kept per level for walks round moving animals (each is a nav grid of floats). */
  fieldMemoMax: 48,
  /** Of all fields, the most a level keeps, the last asked for: 0.7 MB each. */
  fieldsKept: 64,
  /** R51: in the dome it makes for the tunnel's mouth until it is this close to the tunnel's axis, metres. */
  openingAxisMetres: 0.3,
  /** R87: armed and this near the relay it came to hold, it stands its ground when a hunter warns it. */
  standAtRelayMetres: 6,
  /** R59: warned by a hunter's sight, it backs off toward a point this many metres away from it. */
  backOffMetres: 4,
  /** R62: a gawker stops to look at small ones feeding once they are this near, world metres, well inside a hunter's dark sight (18 m). */
  gawkMetres: 12,
  /**
   * R154: what a profile that does not see behind it (`seesBehind` false) sees: this many degrees either side of its
   * look, the screen's half width (the frame's 52 degrees high at 16:9 is 82 wide); and it hears an animal this near.
   */
  screenHalfDegrees: 41,
  hearMetres: 5,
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
    /** R62: seconds it stops to look (map up) the first time each pack of small ones feeds in plain view within `BOT.gawkMetres`, until they first hiss at it with a member beside it. */
    gawkSeconds: 0,
    /** R54, R62, R87: deaths before it opens fire from range on the packs feeding at a relay (where no hold goes unseen) rather than walk in among them. */
    openFireAfterDeaths: 0,
    /** Round eleven (R129 (5), stranger H ran because the opening taught Shift and W): it sprints wherever it walks, as a frightened person does. */
    sprintsEverywhere: false,
    /** 05 rule 3, Addendum 15: hurt and nothing coming, it walks into a lit station to mend when one is this many seconds' walk away or nearer (0: never). */
    mendWithinSeconds: 40,
    /** R154: it turns to face what comes at it (to shoot it, back off from it or step off its line). */
    facesAnimals: true,
    /** R154: it knows where every animal is, behind it too; without, only what is on its screen, near enough to hear, or has told where it is (breachBot `noticed`). */
    seesBehind: true,
    /** R154: seconds from one of its shots to the next at the soonest, settling the sights again (0: as fast as the rifle fires, AMMO.fireSeconds). */
    settleSeconds: 0,
    /**
     * Round eighteen (stranger S: "each look through the hand cost about 3 s of night"): it takes in the animals round it
     * only once this many seconds, and between looks knows only those it saw at the last (0: every tick).
     */
    lookSeconds: 0,
    /**
     * lane/pack, 2026-12-19 (the second fight, notes/design/round-6/pack.md): with turned pairs following it, it goes for rounds
     * before the rifle holds fewer than this, so the followers never see it empty (0: it does not think of them).
     */
    keepsForFollowers: 2,
    /**
     * lane/pack, 2026-12-19 (R162; under the second fight): a pack hunter it has wounded it shoots only when it comes, as
     * any other (`asComes`); or it finishes it with a second round while it limps away or follows (`finish`); or it holds
     * and lets the pair go, sparing the wounded one even when it comes, unless it leaps (`spare`).
     */
    wounded: 'asComes' as WoundedShot,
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
    gawkSeconds: 8,
    openFireAfterDeaths: 1,
    sprintsEverywhere: false,
    mendWithinSeconds: 15,
    facesAnimals: true,
    seesBehind: false,
    settleSeconds: 0.8,
    lookSeconds: 0,
    keepsForFollowers: 0,
    wounded: 'asComes' as WoundedShot,
  },
  /**
   * Round eight (the two strangers of 2026-12-18 and the coordinator's 06:59Z ask): a first-timer who
   * knows only what the screen shows. It fights, aims and learns as the first-timer does, but its goal
   * is never read from the rules: it walks at the nearest dead relay beacon, lit station or lit lamp
   * in view, reads the map only as the view draws it, and holds use only where the prompt shows
   * (SCREEN_PLAYER). It reads the map its own way, so it never stops at a waypoint to read it.
   */
  screen: {
    reactionSeconds: 1.2,
    waypointPauseSeconds: 0,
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
    gawkSeconds: 8,
    openFireAfterDeaths: 1,
    sprintsEverywhere: false,
    mendWithinSeconds: 0,
    facesAnimals: true,
    seesBehind: true,
    settleSeconds: 0,
    lookSeconds: 0,
    keepsForFollowers: 0,
    wounded: 'asComes' as WoundedShot,
  },
  /**
   * Round eleven (R129 (5), the coordinator's measure from stranger H): the screen player, frightened. It
   * reads only the screen as `screen` does, and sprints wherever it walks (the opening taught Shift and W).
   */
  frightened: {
    reactionSeconds: 1.2,
    waypointPauseSeconds: 0,
    fightPauseSeconds: 5,
    hitShare: 0.5,
    missRadians: 0.35,
    shootsFeeding: false,
    sprintOnlyInStrike: false,
    offWalkCost: 2.5,
    learnPerDeath: 0.34,
    drySeconds: 1,
    retreatAfterDeaths: 1,
    sneaksAfterDeaths: 1,
    gawkSeconds: 8,
    openFireAfterDeaths: 1,
    sprintsEverywhere: true,
    mendWithinSeconds: 0,
    facesAnimals: true,
    seesBehind: true,
    settleSeconds: 0,
    lookSeconds: 0,
    keepsForFollowers: 0,
    wounded: 'asComes' as WoundedShot,
  },
  /**
   * Round eighteen, step 3 (stranger S, a person on the build before R154: hurt five times and five men lost in sixteen
   * minutes against the first-timer's 0.67 hurts and 0.20 men a night): the first-timer as slow as S. It takes in the
   * animals once every 3 s of night (a look through the hand) and shoots 2 s after it decides.
   */
  slow: {
    reactionSeconds: 2,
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
    gawkSeconds: 8,
    openFireAfterDeaths: 1,
    sprintsEverywhere: false,
    mendWithinSeconds: 15,
    facesAnimals: true,
    seesBehind: false,
    settleSeconds: 0.8,
    lookSeconds: 3,
    keepsForFollowers: 0,
    wounded: 'asComes' as WoundedShot,
  },
  /**
   * lane/pack, 2026-12-19 (R162's measure): the first-timer that finishes every animal it has wounded, a second round while
   * it limps away or follows.
   */
  finisher: {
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
    gawkSeconds: 8,
    openFireAfterDeaths: 1,
    sprintsEverywhere: false,
    mendWithinSeconds: 15,
    facesAnimals: true,
    seesBehind: false,
    settleSeconds: 0.8,
    lookSeconds: 0,
    keepsForFollowers: 0,
    wounded: 'finish' as WoundedShot,
  },
  /**
   * lane/pack, 2026-12-19 (R162's measure): the first-timer that fires once and holds while the pair leaves: it never shoots
   * a wounded one unless it leaps at it.
   */
  holder: {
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
    gawkSeconds: 8,
    openFireAfterDeaths: 1,
    sprintsEverywhere: false,
    mendWithinSeconds: 15,
    facesAnimals: true,
    seesBehind: false,
    settleSeconds: 0.8,
    lookSeconds: 0,
    keepsForFollowers: 0,
    wounded: 'spare' as WoundedShot,
  },
  /**
   * R154 (round seventeen's measure): a player who never turns to face an animal. It walks the lead (the screen's next
   * place, `leadOf`) looking only where it walks, holds E where the lead's job is in reach, never fires, never backs
   * off and never steps off a charge's line. Running with your back to them must be neither safety nor a hit from
   * nowhere: this is the player that shows which.
   */
  backTurner: {
    reactionSeconds: 1.2,
    waypointPauseSeconds: 0,
    fightPauseSeconds: 0,
    hitShare: 0.5,
    missRadians: 0.35,
    shootsFeeding: false,
    sprintOnlyInStrike: true,
    offWalkCost: 2.5,
    learnPerDeath: 0,
    drySeconds: 0,
    retreatAfterDeaths: 99,
    sneaksAfterDeaths: 99,
    gawkSeconds: 0,
    openFireAfterDeaths: 99,
    sprintsEverywhere: false,
    mendWithinSeconds: 0,
    facesAnimals: false,
    seesBehind: true,
    settleSeconds: 0,
    lookSeconds: 0,
    keepsForFollowers: 0,
    wounded: 'asComes' as WoundedShot,
  },
} as const

/** The profiles that read only what the screen shows (screenEye.ts). */
export const SCREEN_PROFILES: readonly BreachProfile[] = ['screen', 'frightened']

/**
 * The screen-only player's eye (BREACH_PROFILES.screen), judgments about a person, not rules. A dead
 * relay's beacon is seen this far where nothing that blocks sight stands between (the strangers ran
 * 25 s, about 100 m, at a diamond); a lit station as far as its lamp's glow carries (MOVING_REACH), a lit lamp within `lampMetres`.
 * It looks round (`scanSeconds`, standing) when it reaches what it walked at or gives up on it after
 * `giveUpSeconds`; walking, it sees `fovDegrees` ahead every `glanceSeconds`. A lamp or station within
 * `visitedMetres` of where it has stood counts as seen to and is not walked at again. With nothing in
 * view it raises the map for `mapSeconds` and walks `mapLegMetres` at the nearest relay still dark the
 * map draws, off by up to `mapErrorDegrees` (the strangers took minutes to read which way the arrow
 * faced); with no relay left on the map, at the strongpoint the map draws.
 */
export const SCREEN_PLAYER = {
  beaconMetres: 110,
  scanSeconds: 4,
  giveUpSeconds: 60,
  glanceSeconds: 2,
  fovDegrees: 85,
  reachedMetres: 4,
  lampMetres: 48,
  visitedMetres: 12,
  mapSeconds: 4,
  mapLegMetres: 72,
  mapErrorDegrees: 35,
} as const

export type BreachProfile = keyof typeof BREACH_PROFILES

/** lane/pack, 2026-12-19: what a profile does with a pack hunter it has wounded (BREACH_PROFILES[...].wounded). */
export type WoundedShot = 'asComes' | 'finish' | 'spare'

/**
 * Round eight (rule 141): the band's measures, as R110 and R113 word them, read by tools/night-trace.ts
 * (the measure, not a rule; no rule reads these). (a) An animal in sight within `nearMetres`, ignoring
 * you, inside `firstSightSeconds` of the map; (b) never `quietSeconds` outside with nothing seen within
 * `nearMetres` or heard within `hearMetres` (the view's FEEDING.metres); (d) the detail a night spends and
 * the player's deaths, by profile; the walk in `walkMetres` (BAND's); no point of it more than
 * `refugeSeconds` at a walk from a refuge.
 */
export const BAND_MEASURE = {
  nearMetres: 30,
  hearMetres: 25,
  firstSightSeconds: 120,
  quietSeconds: 90,
  refugeSeconds: 90,
  detailSpent: { firstTimer: [3, 5], skilled: [1, 2] },
  deaths: { firstTimer: [1, 3] },
} as const

/**
 * The native night tool's own numbers (tools/play/perceive.ts, R189 (3)): none is a rule, each the tool's judgment of
 * what a person at the screen would notice, so a lane can tune it here. 2026-12-20, the tool's choice:
 * - `wayMetres`: what stops a walk is named when it stands within this of the eye, in the frame and not behind
 *   something nearer: about three seconds of walking, the most a look's one-second act carries you.
 * - `wayRayDegrees`: the frame is swept for it in steps this fine (a fence post at 10 m is about 2 degrees wide).
 * - `doorFacesDegrees`: a door turned this near toward the eye (or away) is said to face you (or the far side).
 */
export const NATIVE_LOOK = {
  wayMetres: 10,
  wayRayDegrees: 2,
  doorFacesDegrees: 45,
} as const
