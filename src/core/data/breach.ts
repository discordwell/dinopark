/**
 * The breach (docs/design/01-mechanics.md rules 61 to 94 and tables 3.5 and 3.7). Cells are paper
 * cells; speeds are world metres a second. Numbers marked [contract J] are the contract's
 * judgment for the walked world where the document gives none; the referee may change any of them.
 */
import type { PackSpecies, SpeciesId } from '../../contract/park.ts'

/** r62 to r65 and table 3.5's cull note, as amended by R52: you leave alone. */
export const DETAIL_BREACH = {
  /** r63: the cull kills this many by the headline's strength, one fewer with a bolt hole. */
  cullPerStrength: 1,
  boltHoleSaves: 1,
  /** R52: the claw always takes the member in the room, so the cull is never fewer than one. */
  cullAtLeast: 1,
  /** r64: the first this many risky acts scatter a member. */
  scatteredActs: 2,
  /** r84 */
  dieTakingHit: { fodder: 0.65, large: 0.85 },
} as const

/** r67, r83, R17; 05 rules 1 and 2 */
export const AMMO = {
  /**
   * 05 rule 1 (over R53 and R122): the dead man's rifle lies by the map, part loaded; taking the map takes
   * it. No flare comes with it.
   */
  startRounds: 6,
  startFlares: 0,
  /** 05 rule 1: what the rifle holds (was 24); a rack gives what it has room for. */
  stationRounds: 12,
  /**
   * 05 rule 2: "a first shot at a raptor that has not seen you never misses": a shot fired within this many
   * degrees of a one-hit animal that has not yet seen you (its sight clock at nothing, ignoring you), in
   * the rifle's range with nothing between, drops it. [guess] About a raptor's width at 24 m.
   */
  sureDegrees: 2,
  /** R17: each station holds one flare, which you take the first time you come in without one. */
  stationFlares: 1,
  /** R17: you carry one flare at most. */
  maxFlares: 1,
  /** [contract J] */
  fireSeconds: 0.3,
  rangeCells: 3,
  /** [contract J] r82: a flare lands this far ahead where you look, or at the first wall. */
  flareThrowMetres: 12,
} as const

/** [contract J] How wide a target the rifle's ray meets, world metres, by what the actor is. */
export const SHOT_RADIUS: Readonly<Record<SpeciesId | PackSpecies, number>> = {
  compy: 0.4,
  dilophosaurus: 0.7,
  velociraptor: 0.7,
  gallimimus: 0.9,
  stegosaurus: 2,
  triceratops: 2,
  diplodocus: 3,
  tyrannosaurus: 2.2,
}

/**
 * R45, R53: "As yourself, you are slower and your vision is blurrier." The screen draws the breach
 * sharp to `blurMetres` and blurred beyond it. The rules do not read it.
 */
export const VISION = {
  blurMetres: 18,
} as const

/**
 * R44, R55, R62: the companion rule. Members walk your trail `followMetres` apart while you walk and
 * close to `stillMetres` while you stand still, at up to `memberSpeed` m/s; a trail point is dropped
 * every `trailStepMetres` you walk, the newest `trailPoints` kept. A member closer than
 * `closeMetres` (between the two, so walking on keeps you apart and standing still brings you
 * together) while one of `watchers` sees you both, within the sight a hunter has of you (R59:
 * HUNTER_SIGHT's dark, crouched, lit and sprinting ranges), runs the clock; apart or unseen, it runs
 * back at `backRate` a second. At `warnSeconds` the watchers that see you shadow you `shadowMetres`
 * off and hiss; at `breakSeconds` every animal within `breakCells` is hostile for `hostileSeconds`.
 * (R55 had members 6 m back, close at 3 m and any animal within 3 cells: the clock fired once in 348
 * runs, R62.) The coordinator's ruling of 2026-12-17 13:15Z on the truce's art: `responders`, the
 * watchers and the three plant-eaters, turn, shadow and warn when the warning comes (the plant-eaters
 * never start the clock). A warned pack fans its shadow spots `fanDegrees` apart round you, the middle
 * one on the line, so a person counts them.
 * R77 (2026-12-17): at the first break the first leap that would land on you is taken by the member
 * who has been with you longest, who steps in `stepInMetres` in front of you toward it and dies; every
 * other leap at you that tick is spent, and the animals the break turned within `breakCells` of the
 * body, and every one crouched or leaping at you, fall on the member for `fallOnSeconds` before they
 * come for you.
 * R108 (2026-12-18) retired all of the above: you do not see the detail, nobody walks your trail and no
 * clock runs. The rules still read `stepInMetres` (where a member who dies for you falls, `Hit.fell`)
 * and `fanDegrees` and `shadowMetres` (a warned pack's shadow spots); the rest stay only while the
 * look lane's view and look pages still name them, and go when they do.
 */
export const COMPANION = {
  closeMetres: 2.5,
  stillMetres: 2,
  watchers: ['velociraptor', 'dilophosaurus', 'tyrannosaurus', 'compy', 'gallimimus'],
  responders: ['velociraptor', 'dilophosaurus', 'tyrannosaurus', 'compy', 'gallimimus', 'stegosaurus', 'triceratops', 'diplodocus'],
  fanDegrees: 15,
  /** 3.5 (was 1, asked by look 2026-12-17 15:40Z): where a standing player sees the body in the frame. */
  stepInMetres: 3.5,
  /**
   * R123 (2026-12-18, the owner: "a life is spent in front of you, one at a time"): the member steps in
   * and the moment holds `sceneSeconds` (about two: who he was and what took him); for `busySeconds`
   * after it nothing else lands on you and the animal that struck is busy with him, `busyMetres` beyond
   * where he falls (on his far side from you), time to shoot it or run. No second life inside that time.
   */
  sceneSeconds: 2,
  busySeconds: 4,
  busyMetres: 1,
  fallOnSeconds: 4,
  warnSeconds: 6,
  breakSeconds: 12,
  backRate: 1,
  shadowMetres: 10,
  breakCells: 6,
  hostileSeconds: 45,
  followMetres: 3,
  memberSpeed: 6,
  trailStepMetres: 1,
  trailPoints: 96,
} as const

/**
 * R80 (asked by look 2026-12-17 15:05Z): after a death the screen holds the last sight for
 * `holdSeconds`, turned to the animal, then a red beat of `redSeconds` over the restart. For both the
 * rules ignore move, look and use, and no pack or large animal comes for you, as in the door's grace.
 * Round ten, asked by look (R126 (f), "your own death is seen as a member's is"): the hold lasts as
 * long as a member's scene (COMPANION.sceneSeconds), 2 s.
 */
export const WAKE = {
  holdSeconds: 2,
  redSeconds: 0.6,
} as const

/**
 * R42, R56: the map. Held up without a break for `circleAfterSeconds`, a circle `circleStartMetres`
 * across shows round you and closes to `circleEndMetres` over `circleCloseSeconds`. A note is made
 * the first time a changed place is within sight: within `noteCells` of its cell centre with nothing
 * that blocks sight between, or within `besideCells` of it whatever stands between (you see a
 * building you stand beside, though its own walls hide its centre).
 */
export const MAP = {
  /** 1.5 (was 3, asked by look 2026-12-17 15:40Z, the stranger's F11: a stranger let go before it came). */
  circleAfterSeconds: 1.5,
  circleCloseSeconds: 2,
  circleStartMetres: 120,
  circleEndMetres: 24,
  noteCells: 2,
  besideCells: 1,
  /**
   * R81 (2026-12-17): "with the map up the player still hears, and a warning within reach lowers the
   * map": an animal this near that begins to warn knocks the map down until you let go of the key.
   */
  warningLowersMetres: 36,
} as const

/** r80, R53: you walk slower than every animal that hunts (the slowest, the T. rex, runs 5 m/s). */
export const PLAYER = {
  walk: 3,
  sprint: 6,
  sprintSeconds: 6,
  crouch: 1.5,
  /** [contract J] */
  radius: 0.35,
  eyeHeight: 1.65,
  useRangeMetres: 3,
  /** Look's ask of 14:27Z (R95(b), R126 (d)): a relay's hold is in reach this far from the drawn box's faces (LEVEL_WORLD.relayBox), from every side. */
  relayReachMetres: 2.5,
  sprintRecoverPerSecond: 1,
  /** [contract J] Looking up or down stops short of straight up or down. */
  pitchLimit: 1.4,
  /** [contract J] World metres between footstep sounds. */
  strideMetres: 0.8,
} as const

/**
 * r74, R21: at night the walk, the service roads, glass, gates, buildings, viewing points and the
 * ground at a station's door are firm; meadow and pen ground slow you to 70%, forest to 50%.
 */
export const GROUND = {
  firm: 1,
  meadow: 0.7,
  forest: 0.5,
} as const

/**
 * R30: the door is not a killing floor. No pack begins within `clearCells` of the door (straight line,
 * cell centre to cell centre, as R22 measures), and at the opening and on every restart there none
 * hunts you until you leave the door's cell or `graceSeconds` pass.
 */
export const DOOR = {
  clearCells: 4,
  graceSeconds: 10,
  /**
   * R89 over R30 (round seven, a reading for the owner): the compies R89 spreads along the route may feed
   * this near the door, never in its cell or the next; they do not hunt (R72). The thrill-seeker's park,
   * seed 1, held two relays inside the door's 4 cells with nothing alive in sight for 150 s.
   */
  feedingClearCells: 2,
  /**
   * 05 rule 1, section 10 (2) (in place of R30's empty ground): the door's pair. `count` raptors feed
   * just past the door: `alongMetres` down the night's walk from the door (the first of these that has
   * room), `asideMetres` to its side, so that a player walking upright past them in the dark is seen
   * (HUNTER_SIGHT.darkMetres 18) and one crouching is not (9): passing them is the sneaking part.
   * [guess] 36 m: about ten seconds' walk, where 05 section 6's first-timer is seen.
   */
  pair: { count: 2, alongMetres: [36, 30, 42, 48, 60], asideMetres: 12 },
} as const

/** R22: a reload at a station sends every animal within this many cells of it back where the level put it. */
export const RELOAD = {
  homeCells: 4,
} as const

/**
 * R91 (2026-12-17, the coordinator's ruling for the owner): no death twice the same way. A second
 * death of the player to the same animal (a pack as one) within `sameSpotMetres` of where the first
 * left them leaves that animal fed and uninterested in the player for `fedSeconds` of the night.
 */
/**
 * R89 (2026-12-17, the owner's ruling): "within any minute of walking on the plan's route a player
 * sees or hears something alive". The scripted runs measure it: once a second outside stations, a
 * living animal within `seeMetres` in line of sight, or one that warns, calls or strikes, is a sighting.
 */
export const ROUTE_LIFE = {
  seeMetres: 40,
  emptySeconds: 60,
} as const

/**
 * R129 (2026-12-18), "going down costs a man, and the last man costs the night" (the owner's words in it:
 * "Then you fucking die"; "you don't see the security team unless they're taking a hit for you"). A
 * member with you takes every lethal hit (r84), so the player goes down only with nobody left with them
 * (or two leaps in one tick, R23): then a member waiting at the save, or still with you, is lost for good
 * (R129 (1)); with nobody left at all, the `losesNightAt`-th death since the last of the detail fell loses
 * the night (R129 (2)). R129 (3): 1, unless the scripted first-timer then loses more than one night in
 * five on the three reference parks and twenty seeds; then 2 (a man, the last one, every second death).
 */
export const DEATH_COST = {
  losesNightAt: 2,
} as const

export const SECOND_DEATH = {
  fedSeconds: 180,
  sameSpotMetres: 24,
} as const

/** r77, r93, R19 */
export const HOLDS = {
  /**
   * R19, R28: a relay is a stand, progress kept when you let go. R19 said 30 seconds; the lane's tuning set 90,
   * which made six tenths of a breach holding a key. R28 (coordinator, 2026-12-17) sets 45: long enough
   * for the woken packs to arrive and force you off it once or twice, not long enough to be the level.
   */
  relaySeconds: 45,
  /**
   * R95(a) (2026-12-17): "its hold is short, about ten seconds": the lead relay's, the route's first,
   * seen from where the map is picked up. Later relays keep `relaySeconds`.
   */
  leadSeconds: 10,
  /**
   * R87 (2026-12-17): "Letting go keeps what was held; it runs down slowly, not at once." Seconds of a
   * relay's progress lost for each second nobody holds it. (Tried 0.2: a player walking off the
   * companion clock at a watched relay, hold 2.5 s and step off 4.5, lost half of each hold, and
   * section 9's relay 0 took 325 s with its detail.) R115 (2026-12-18): "letting go of E to shoot or to
   * back away keeps the progress made, and the hold finishes when the player comes back to it": none
   * is lost (was 0.05).
   */
  relayFadePerSecond: 0,
  /** R115: "a hold in which nothing can happen is cut to the few seconds the hand needs" (LevelRelay.quiet). */
  quietSeconds: 5,
  containSeconds: 10,
  /** r93: the headline strikes as you come within this many cells of its pen. */
  containStrikeCells: 3,
} as const

/**
 * r94 and R1: the founder share, only as the ending card's score line. R97 (2026-12-18): contain is a
 * gamble whose stakes are on its card (src/core/ratings/stakes.ts). Priced over the scripted players'
 * nights, seeds 1 to 30, both profiles, each choice played from the same arrival at the strongpoint
 * (`pnpm play:node choice all 1 30 4`, docs/design/economy-account.md round five): a contain is
 * finished by 24 of 39 arrivals with two or more of the detail, 3 of 38 with one and none of 60 with
 * nobody. At these prices contain pays 1.26 times the escape on average with two of the detail and
 * 1.55 with three or more, and 0.25 with one and 0.20 with nobody; at r94's (35, a death the same
 * either way, a failed contain the escape less its deaths) it paid 2.10 and 2.43 with two and three,
 * so the card was a formality for anyone who could finish.
 */
export const FOUNDER_SHARE = {
  /** R97: contain pays the whole value only if it is finished. */
  containPercent: 100,
  /** R97: escape pays what it pays for certain. It was 35 (r94), against which a finished contain paid twice and more. */
  escapePercent: 45,
  perDeathPercent: 10,
  /** R97: each death while containing costs twice what a death costs on the way out. */
  containDeathTimes: 2,
  /** R97: a contain that fails pays less than the escape that was refused: 15 points under it, less its deaths, with no floor. */
  failedPercent: 30,
  floorPercent: 5,
} as const

/** Table 3.5: the cull note (T. rex 3; velociraptor, triceratops, stegosaurus 2; dilophosaurus 1). Equals strength. */
export const CULL_BY_SPECIES: Readonly<Record<SpeciesId, number>> = {
  gallimimus: 1,
  stegosaurus: 2,
  triceratops: 2,
  diplodocus: 1,
  dilophosaurus: 1,
  velociraptor: 2,
  tyrannosaurus: 3,
}
