/**
 * The breach (notes/design/01-mechanics.md rules 61 to 94 and tables 3.5 and 3.7). Cells are paper
 * cells; speeds are world metres a second. Numbers marked [contract J] are the contract's
 * judgment for the walked world where the document gives none; the referee may change any of them.
 */
import type { PackSpecies, SpeciesId } from '../../contract/park.ts'
import { BAND_05 } from './frontBack.ts'
import { GUARD_SCENE } from './look.ts'

/** r62 to r65 and table 3.5's cull note, as amended by R52: you leave alone. */
export const DETAIL_BREACH = {
  /** r63: the cull kills this many by the headline's strength, one fewer with a bolt hole. */
  cullPerStrength: 1,
  boltHoleSaves: 1,
  /** R52: the claw always takes the member in the room, so the cull is never fewer than one. */
  cullAtLeast: 1,
  /** r64, 05 rule 3: the first this many risky acts cut a member off; he waits at a station the player built. */
  scatteredActs: 2,
} as const

/** r67, r83, R17; 05 rules 1 and 2 */
export const AMMO = {
  /**
   * 05 rule 1 (over R53 and R122; the owner, 2026-12-19: "Agreed with giving you the rifle early and keeping a low ammo count."):
   * the dead man's rifle lies by the map with `rounds`, part loaded, and holds `holds`; taking the map takes it;
   * a rack gives what it has room for.
   * One source with the band's (BAND_05.rifleStart, BAND_05.rifleHolds), so its racks and the rifle agree.
   */
  doorRifle: { rounds: BAND_05.rifleStart, holds: BAND_05.rifleHolds },
  /**
   * 05 rule 2: "a first shot at a raptor that has not seen you never misses": a shot fired within this many
   * degrees of a one-hit animal that has not yet seen you (its sight clock at nothing, ignoring you), in
   * the rifle's range with nothing between, drops it. [guess] About a raptor's width at 24 m.
   */
  sureDegrees: 2,
  /**
   * R135 (2) (the coordinator's ruling of 2026-12-18, reversible; not the owner's words): "A shot also hits a raptor where it stood at any moment of the quarter
   * second before the press, so that a person who put the sight on a crossing animal and pressed is not told they
   * missed." Set by the feel lane's measure (tools/feel/late.ts).
   */
  trailSeconds: 0.25,
  /** [contract J] */
  fireSeconds: 0.3,
  rangeCells: 3,
} as const

/**
 * Round nineteen, step 5 (stranger T: "the night ended while I ran at the stairs, with no helicopter on screen"; look's
 * 12:45Z ask, option 1): from the moment you reach the helicopter's pad (the strongpoint, its door open) with the escape
 * chosen, your input is ignored for `seconds` while the view shows the climb and the helicopter; then the night ends. Undo: 0.
 */
export const HELI_BOARD = { seconds: 4 } as const

/**
 * Round twenty (stranger W lost 391 s circling the way out, which was up a stair the pointer never reached; look's 16:45Z
 * ask): the lead home ends at the foot of the shelter's flight, this many metres in from the shelter's middle toward its
 * door (building.strongpoint.ts stair(): the first tread at 7.01 m, the door's face at 9.8 m). Undo: lead to the middle.
 */
export const SHELTER_STAIR = { footMetres: 7.6 } as const

/**
 * Round nineteen (the coordinator after stranger T: "a station handed back four rounds each time T walked past it, five
 * times, with nothing seen or heard"): a rack gives its rounds when you ask at it (use), once, and not as you walk in. You
 * ask within PLAYER.useRangeMetres of its locker, which stands `besideMetres` out from the station's left side (look's
 * LOOK.lockerBeside), or from inside the station. What the rifle has no room for is left behind: the rack is spent.
 * Undo: `onEntering` true (a rack's rounds come as you enter, R121, as before round nineteen).
 */
/** R333: about this share of the huts have a dressing in the box on the back wall, straight in from the door: where its lid is, metres from the hut's middle (its front is +z) and over its floor. */
export const AID = { share: 0.45, /** On the journey (R372): a wound lasts there until he has seen to it, and an area has about one; none where there are fewer huts than that. */ journey: 0.2, leastOf: 3, box: { x: -1.9, y: 1.5, z: -1.6 } } as const

/**
 * `front` (2026-12-24, the one night): the case stands before the hut under its counter, two steps from the door, metres from the hut's middle. Out at the hut's
 * side it was behind the open door from its doorstep and behind the hut from its path: one had walked round to it before one saw that it was empty (new-2).
 */
export const RACK = { besideMetres: 0.9, onEntering: false, front: { x: 0.5, z: 3.05 } } as const

/**
 * Round twenty-four (Addendum 25: the owner, "Flares are fine, by the way" and "Flares are totally fine."; R153's removal
 * at b31e6480 is not reverted, the rules are built anew and small). `on`: the named switch, off until the look lane draws
 * a flare (the HUD, the key and its red light are look's, the sound is sound's). A rack gives `atRack` the first time you
 * take from it (09 section 8: two flares in a room), up to `carryMost`; F throws one `throwMetres` ahead where you look
 * (or to the first wall), and it burns `burnSeconds` (r82's 15, the old contract's). A hunter that sees it burning within
 * `seesMetres` (its line to the flare open): under `effect` 'draw' it goes there and searches until the burn ends and
 * `searchAfterSeconds` more (09: "an animal that sees one burning searches there"); under 'hold' it starts no strike and
 * comes no nearer you while it burns. Mine, all of it [guess], measured with the scripted players (round twenty-four's
 * report); undo: `on: false`.
 */
export const FLARE = {
  on: false,
  atRack: 2,
  carryMost: 2,
  throwMetres: 12,
  burnSeconds: 15,
  seesMetres: 30,
  effect: 'draw' as 'draw' | 'hold',
  searchAfterSeconds: 5,
}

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
 * R135 (1), the feel lane's round two (src/core/breach/shot.ts): a round meets an animal's body from its feet to the
 * top of it as drawn (its asset's height). While it leaps the body is that share of its height higher: the
 * raptor's leap clip lifts its hips 0.47 m of its 1.52 m.
 */
export const SHOT_BODY = {
  leapLiftShare: 0.31,
  /**
   * R135 (3): the body is taken this much taller than it is drawn. Across, the shot's width already reaches about
   * 0.3 m past a raptor seen from the front; up, it reached nothing, so the sight held level (the eye is 1.65 m up, a
   * raptor's back 1.52 m) missed every raptor on level ground by 0.13 m, in the dark. With it a level sight meets a
   * raptor and the sky half a metre over its back still misses.
   */
  overMetres: 0.25,
} as const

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
/**
 * 05 rule 3 (the owner, 2026-12-19: "yes you can take a hit yourself."): two states and no bar (his side's reading,
 * Addendum 15). A hit that lands on you well hurts you; a hit on you hurt brings a man's scene (SAVE), or with no man
 * left ends the night.
 */
export const YOU_HURT = {
  /** Mine within Addendum 15, the coordinator's, reversible: the striker and its pack cannot land another this long after a hit that hurt (undo: 0). [guess] */
  spellSeconds: 2,
  /** His side's guess: hurt mends after this long with nothing landing (and at once in a lit station). [guess] */
  mendQuietSeconds: 60,
  /**
   * Round nineteen, step 4 (stranger T: "the blood ring mended in about 55 s. Being hurt cost me nothing lasting"; hurt at
   * 29 to 38 s and again at 734 s, a fight about every minute between): the quiet that mends counts from the last moment
   * an animal minded you (came at you, or was awake to you), not from the hurt, so a hurt is carried through the fights
   * of the walk into the next one, and only a quiet stretch (or a lit station) mends it. Undo: false (from the hurt).
   */
  mendQuietFromMinded: true,
  /** A pack hunter that hurt you springs back this far and comes again (stalk, a new window). [guess] */
  recoilMetres: 4,
  /**
   * Gameplay round twenty-four, R191 (4) (the owner: "you shouldn't be losing guard very often"; Addendum 33 item 4: a man
   * died 5 to 10 s after each hurt, the hurt's pack coming straight again): under the map's night (level.way; today's night
   * keeps the spring back, its first-timer at 0.88 men a night already), a pack that hurt you has had its blood and goes
   * back to its food, leaving you be this long (FODDER's stand-off, given up at once), so one pack's fight costs a hurt and
   * a man only when a second pack finds you hurt. Mine, by the first-timer's men lost on the map's night (tools/play).
   * Undo: 0 (it springs back `recoilMetres` and comes again).
   */
  packLetsBeSeconds: 45,
  /** R372: those that know his gun (PROWLERS.learns) are back so much sooner: he bleeds, and they have been waiting for it. */
  learnedShare: 0.25,
  /**
   * Round twenty-four (R190's doorway): a hurt lasts at least this long, a lit station included, so a hurt taken at a
   * station's door and carried in the next tick is on the screen (BreachState.hurt) for a moment, not one frame. Mine. Undo: 0.
   */
  leastSeconds: 3,
} as const

/**
 * Round twenty (actors' 14:38Z; their frames .audit/r15/frames/save-sprawling-0/038.png: "a second dilophosaurus of the
 * pack stands warning 1 to 2 m off on your right for the whole of the man's scene, reading as the next hit, not as his
 * rescue"): while a man's scene plays, the striker's pack and any hunter within `nearMetres` of you stand off: at
 * `standMetres` or more, out of the middle of your look (`middleDegrees` either side), not striking, facing the man.
 */
export const SCENE_HOLD = {
  nearMetres: 6,
  standMetres: 4,
  middleDegrees: 15,
} as const

/**
 * 05 rule 3 (the owner, 2026-12-19: "if a dinosaur is about to claw you to death or eat you there's a sudden gunshot and
 * the guard runs in. The dinosaur turns and jumps on him instead. Both die"; and "Larger threats are stunned and damaged
 * but not killed."): a man's scene. The places and seconds are the actors lane's (asks/gameplay.md 02:00Z, 02:20Z; its
 * save.ts and SAVE_SCENE) and Astra's (art/guard, docs/art/looks/brochure.md, "The guard who saves you").
 */
export const SAVE = {
  /**
   * Lane/actors round twelve, step 3: the stun and its rise are the scene's (GUARD_SCENE.stunSeconds, riseSeconds), and so are
   * the seconds until both are down and the scene's length (src/core/guardScene.ts guardDown, guardSceneSeconds). These two
   * name them for the sound lane's readers until they read GUARD_SCENE (asks/sound.md, round twelve).
   */
  stunSeconds: GUARD_SCENE.stunSeconds,
  riseSeconds: GUARD_SCENE.riseSeconds,
  /** Addendum 15, "damaged": after a stun its pace is this share of its own; the big one also turns home on one hit fewer. [guess] */
  damagedPace: 0.75,
  /** Where he falls: a pack hunter's scene `stepInMetres` toward it; a large animal's `large.ahead` ahead of you and `large.aside` to the side he came from (actors 02:00Z). */
  stepInMetres: 3.5,
  large: { ahead: 4.2, aside: 3.2 },
  /**
   * R160 (2026-12-19, "a face crosses only for a man who died in the frame"): where he falls is turned in toward your look
   * until it is at most this many degrees off it, inside the narrowest frame a window shows (NIGHT_PRINT.fovDegrees / 2 is
   * 26). A large animal's man fell 37 degrees off (4.2 ahead, 3.2 aside): 2 of the slow player's 22 men fell out of frame
   * (tools/night-strikes.ts --who slow, seeds 1-10, 794f13b8). Undo: 180.
   */
  fallInFrameDegrees: 20,
  /** The raptor's body: `beyond` past where he falls, along the line from you, `aside` to the side he came from (actors 02:20Z). */
  raptorBody: { beyond: 0.9, aside: 0.35 },
  /** Actors 02:20Z: from the left or right when a run of `runMetres` to that side of where he falls, `nearerMetres` nearer you, is open. */
  runMetres: 4.5,
  nearerMetres: 1,
  /** From behind when `behind.back` is open behind you and `behind.left` to your left (he passes your left shoulder). */
  behind: { back: 1.2, left: 0.5 },
  /** The ground measured for the staging, each way from where you stand, to this many metres at most (Astra's deepest, the apex's 16.2 ahead). */
  clearCapMetres: 20,
  clearStepMetres: 0.5,
  /**
   * Gameplay round twenty-four, R191 (4) (the owner: "you shouldn't be losing guard very often"; Addendum 33 item 4, "a man
   * died every time the player was hurt", four in 80 seconds on exposed): under the map's night (level.way; today's night as
   * it was), his shot and his death end the fight with his
   * killer's pack. Its others go back to their food and let you be this long (FODDER's stand-off, given up at once), so a
   * pack costs one man at most. Mine, by the first-timer's men lost on the map's night (tools/play). Undo: 0.
   */
  packLetsBeSeconds: 90,
} as const

export const COMPANION = {
  closeMetres: 2.5,
  stillMetres: 2,
  watchers: ['velociraptor', 'dilophosaurus', 'tyrannosaurus', 'compy', 'gallimimus'],
  responders: ['velociraptor', 'dilophosaurus', 'tyrannosaurus', 'compy', 'gallimimus', 'stegosaurus', 'triceratops', 'diplodocus'],
  fanDegrees: 15,
  /** Actors' ask (19:52Z, 05 rule 4): a risen pack held at its ground stands this far apart across your line, so its pairs of eyes count true. */
  fanSpreadMetres: 1.5,
  /** 3.5 (was 1, asked by look 2026-12-17 15:40Z): where a standing player sees the body in the frame. */
  stepInMetres: 3.5,
  /** R126 (f): your own death's hold, as long as a member's scene once was. */
  sceneSeconds: 2,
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
 * R385 (2026-12-26): in those seconds what took him is seen over him (TAKEN); then it is black for `darkSeconds`, with nothing in it but
 * the sound it went black on, and what he wakes to is seen and heard only after that.
 */
export const WAKE = {
  holdSeconds: 2,
  darkSeconds: 0.7,
  redSeconds: 0.6,
} as const

/**
 * R436 (src/core/breach/reached.ts): he wakes at the last thing he came to that he can name. `near`: how close he has to have come to each kind, metres; the first six are what a night is told by, and where one of them stands
 * none of the others counts within `apart` of it. The others (a house, a footbridge, an ice-cream stall, an area's or a road's own tall thing, a lamp that burns, a signpost, flags, a table under its parasol) are what stands between: over
 * 16 scripted nights of two players on foot the six alone left half of all moments over 54 s and one in four over 100, with them it is 30 s and one in twenty-five. With nothing new for `wide.after` seconds, a new one that he sees `wide.times`
 * as far off counts too, and he wakes where he was then; the longer there was none, the farther off. `keeps`: so many are kept, `apart` from each other. None nearer than `least` to where he fell; and fallen again within `same` of where he fell before he last woke there, he wakes one further back. He stands `stands` metres before it, the first of them he can, with no fewer than `rounds` in his guns and his coat, or what
 * the gate would give him if that is less. Undo: `on` false.
 */
export const REACHED = {
  on: true as boolean,
  near: { hut: 7, camp: 8, jeep: 5, fork: 10, gate: 7, hatch: 4, house: 14, bridge: 8, stall: 6, mark: 10, lamp: 7, sign: 6, flags: 5, table: 5 },
  wide: [{ after: 70, times: 8 }, { after: 45, times: 2.5 }],
  keeps: 4,
  apart: 15,
  least: 25,
  same: 30,
  stands: [6, 5, 7, 4, 3],
  rounds: 6,
  /**
   * Those that killed him come from `past` metres beyond where he fell to look for him there, no nearer to where he wakes than `off`, and half sure of him already (`sure`). What walks a round is `clear` metres off or as far as its round goes;
   * with a hunter nearer than `tooNear` a place is none to wake at.
   */
  past: 10,
  off: 42,
  sure: 0.45,
  clear: 45,
  tooNear: 18,
  /** The big one, on the road to the town, is no nearer than this. */
  big: 70,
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
  /**
   * The feel lane, round one (strangers local-3 and local-4: "snagging on a lamp post, a palm trunk, a pillar and rope
   * posts"): a round thing that stops you no wider than this radius (a platform's leg, a forest trunk) is a post: a step
   * into it is turned along its edge at its full length, so a runner slides round it.
   */
  postMetres: 0.6,
  /**
   * The feel lane, round two (step 4): a run stopped against a wall or box within this many metres of its end is turned
   * along it toward the end, so a runner slides round an outside corner (a relay's case, a fence's end) as round a post.
   */
  cornerMetres: 0.6,
  /**
   * Round sixteen, Addendum 21 (f): a step stopped by a wall's or a box's face that leans along it by more than this
   * from straight at it is turned along the face at its full length (player.ts slideAlong). Mine, reversible: undo by
   * deleting it and the slide (a step then keeps only the share along the face, as moveCircle gives).
   */
  slideLeanDegrees: 15,
  eyeHeight: 1.65,
  useRangeMetres: 3,
  /**
   * Look's ask of 14:27Z (R95(b), R126 (d)): a relay's hold is in reach this far from the drawn box's faces (LEVEL_WORLD.relayBox), from every side.
   * Round sixteen, Addendum 21 (e) ("Holding E from one step away does nothing"): a person stops where the job's cap
   * shows, 2.8 to 3.2 m off the box (look's measure), and presses E there or a stride further out; 4 m answers both
   * (3.2 + `strideMetres`). Mine, reversible: undo 2.5.
   */
  relayReachMetres: 4,
  sprintRecoverPerSecond: 1,
  /**
   * The coordinating session's ruling R224 (2026-12-22; night-step-53: "I held Shift to run away and my feet only walked. I
   * was out of breath and nothing had told me"): run right out, you walk until this many seconds of breath are back, and
   * they come back as you walk whether the run key is held or not; held, you run again as they are. It came back only with
   * the key let go, so a player who held it walked for the rest of the night, and one who tapped it ran a tick at a time.
   * [guess] Undo: 0 (as before).
   */
  secondWindSeconds: 2,
  /** [contract J] Looking up or down stops short of straight up or down. */
  pitchLimit: 1.4,
  /** [contract J] World metres between footstep sounds. */
  strideMetres: 0.8,
  /** Asked for and not gone, metres, before a stop is a knock (a night with heights). */
  knockMetres: 0.14,
} as const

/**
 * R224: how the breath left (PlayerState.sprintLeft, seconds of running) is breathed (src/core/breach/breath.ts): heard from `heard` seconds
 * left and rising; from `short` on it is short, `shortShare` of the heaviest, and it is heaviest with none. One breath in and out is
 * `cycleSeconds`, `inShare` of it in, on the night's clock, for the sound and the hands alike. No rule reads it. Every number [guess].
 */
export const BREATH_LEFT = { heard: 5, short: 2, shortShare: 0.45, cycleSeconds: 0.74, inShare: 0.42 } as const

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
 * Round twenty (07 section 11: the airstrip overrun): the first zone's pairs that wait round the plane stand where the
 * door's pair would on the way back from the shelter (DOOR.pair), each this many cells of the walk further out than the
 * one before. [guess]
 */
export const PLANE_NIGHT = { walkCellsApart: 2 } as const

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

/**
 * lane/pack, 2026-12-20 (09 section 14 step 1): how tools/night-thirds.ts counts a night's fights by third. A group of
 * hunters (a pack, or a loose hunter alone) that turns hostile again within `fightGapSeconds` of last being hostile is
 * still in the same fight (hostility runs out and comes back while a hunter loses and finds the player). [guess]
 */
export const NIGHT_THIRDS = {
  fightGapSeconds: 20,
  /** A pair a job woke is at its new place within this many metres of it (FODDER.feedSpreadMetres and some). [guess] */
  atPlaceMetres: 8,
  /**
   * tools/wound-stays.ts (the coordinator's 04:47Z ask, after cold player B): a wounded animal that stands within
   * `woundNearMetres` of the player for more than `woundNearSeconds` of the `woundWatchSeconds` after its wound stayed. [the ask's]
   */
  woundNearMetres: 30,
  woundNearSeconds: 10,
  woundWatchSeconds: 60,
} as const

/**
 * R89 (2026-12-17, the owner's ruling): "within any minute of walking on the plan's route a player
 * sees or hears something alive". The scripted runs measure it: once a second outside stations, a
 * living animal within `seeMetres` in line of sight, or one that warns, calls or strikes, is a sighting.
 */
export const ROUTE_LIFE = {
  seeMetres: 40,
  emptySeconds: 60,
} as const

/** r77, r93, R19 */
/**
 * 05 rules 6 and 7 (step 5): the night's one kind of job. Every job is pulled the same way: hold use within
 * `PLAYER.relayReachMetres` of its lever, from any side, for `pullSeconds`. The relays' long holds (R19's 45 s,
 * R95(a)'s lead 10 s, R115's quiet 5 s) are gone with them. R115 kept: letting go keeps what was pulled.
 */
export const JOB = {
  /** 05 rule 6, section 7's table: a job's pull. [guess] */
  pullSeconds: 3,
  /** 05 rule 7: the shelter's door opens at K of M jobs, K = M - `leftOver`, in any order (at least one). */
  leftOver: 2,
  /** 05 rule 6, section 7's table: a job's red lamps count the packs with a hunter this near its lever, and its horn carries as far. [sim] */
  earshotMetres: 48,
  /** 05 rule 6: "the horn calls them, one at a time": a blast calls one pack, the next this many seconds later. [guess] */
  callGapSeconds: 4,
  /**
   * 09 section 14 step 1 and rule 10, "the island worsens", on today's night (lane/pack, 2026-12-20; R188 (1)): each job
   * done but the last the night needs wakes this many of the sleeping pairs nearest the jobs not yet done, all but the
   * one nearest you (the one you are likely making for: what worsens lies ahead, later in the night, and nothing moves
   * toward where you are about to look, R182), of the pairs not already within `earshotMetres` of one, nearest first; each walks to the job left nearest it and feeds there,
   * `wokenFeedMetres` short of its lever on the side it came from, asleep to you as before (the truce, R182's growl and
   * the second fight hold as for any pair). So the jobs left gain hunters as the night goes on, and their red lamps count
   * them. It adds no animal (Addendum 15): the pairs are the night's own. A pair that has turned (following, sent home,
   * gone for good) is not asleep and is never woken, and one that turns later goes to its own home. Under the map's night
   * a job done is the same: a ringed sensor pulled (`MAP_LIE`), since 08 section 4's way out waits on those and nothing
   * else that night asks is done at a place. One number per night, today's and the map's (`BreachState.way`).
   * [tuned, notes/design/round-8/worsens.md] Undo: both 0 (no job wakes any pair).
   *
   * R193 (the coordinator, 2026-12-20): the map's night lands at 0 too. The lane measured it at 1 (last-third fights
   * +0.68 for a first-timer, +0.97 for a skilled player), and with it a first-timer's men lost went from 2.73 to 3.62 a
   * night, where the owner's target is one or two and his side's three players lost a man at every hurt (Addendum 33
   * item 4). It goes on when men lost is inside the target without it. Undo: `map: 1`.
   */
  wakes: { today: 0, map: 0 },
  /** Where a pair a job woke feeds: this many metres from the job's lever, toward where it came from. [guess: past a crouching player's sight of 18 m under a lamp] */
  wokenFeedMetres: 20,
  /**
   * The pairs this near the way out (the shelter's step; under the map's night the town's gate) are never woken by a job:
   * they are what the night's end meets (05 rule 11: the siren wakes them; measured, notes/design/round-8/worsens.md: the
   * siren's pairs stood 18 to 62 m from the step on the islands, and moved away the last third emptied). [guess]
   */
  wakeSparesOutMetres: 96,
  /**
   * 05 rule 6: the lead turns to the nearest rack with rounds once the rifle holds this many or fewer. Round sixteen
   * (stranger P: "the arrow took me to a rack when I was low, so maybe it points at whatever I need most, not at the
   * job"; at 4, with racks giving 2 or 3, the first-timer was led from rack to rack for 3 to 11 minutes a night):
   * only once the rifle is dry. Round twenty (the brief's step 2: "a careful player on a thin island is led to a rack before
   * the rifle is dry"; the rounds table: the skilled player on the thin island ended at 0 rounds on 5 nights of 10 with
   * both its racks never visited): at the last round, so the rack comes before the rifle is dry; a rack now keeps what the
   * rifle has no room for, so one visit is enough and nobody is led from rack to rack. Mine, reversible; undo: 0. [guess]
   */
  leadRackAtRounds: 1,
  /**
   * Round sixteen (stranger P: "the arrow flips left, right, behind at a barrier and fence for four minutes"): the
   * lead keeps the rack it named, and the turn of the way it aimed at, until the other is shorter by this many metres
   * of the way. [guess]
   */
  leadHoldMetres: 12,
  /** Round sixteen: a held turn of the way is reached, and the lead aims afresh, this near it. [guess] */
  leadReachedMetres: 3,
  /**
   * Stranger K ("the edge-arrow points through fences and water"): the lead goes by the walkable way, and counts
   * ground off the night's firm walk this much dearer (over its slowness, r74), so it keeps to the park's paths. [guess]
   */
  leadOffWalkCost: 2,
  /**
   * Stranger O ("the white pointer swings from ahead to behind after every run, so I circle"; look's ask of
   * 2026-12-19): the lead aims at the farthest point of the way a straight walk reaches, up to this far, not the
   * scripted player's few metres ahead, which a few seconds' run passes. [look's measure: 25]
   */
  leadAimMetres: 25,
  /**
   * Round twenty-two (look's 16:59Z, stranger W f173: "the pointer flips as you near a turn"): the lead never aims
   * nearer you than this, a person's stride, while the way goes on past it; a point a metre off swings the arrow
   * through tens of degrees at each step. [look's measure: about 1.5]
   */
  leadNearestMetres: 1.5,
  /** Round twenty-two: metres between the points tried past a turn the way makes within `leadNearestMetres`. */
  leadPastStepMetres: 0.25,
  /**
   * Round twenty-two (the hitch): the work a rules tick spends ahead of time on the fields the lead will ask for, in nav
   * cells weighed or settled (a field on one site is about 0.67 million of them; this machine does about 9 a microsecond,
   * so about 2 ms a tick). [measured, round twenty-two]
   */
  warmUnitsPerTick: 20_000,
  /**
   * R157 (2) (stranger S, notes/play/breach-s: "red barriers and pillars I couldn't see the ends of"): the lead's way keeps
   * to ground a person can see is open. Off the park's paths and gates, ground narrower than `metres` (the clear width
   * between what blocks either side) costs `cost` times as much to the lead, so its way goes by the path or round by a
   * wide gap. Only with `LEAD_WORLD`. Mine, reversible. [guess]
   */
  leadNarrow: { metres: 4, cost: 6 },
  /** R157 (2): off the park's lit paths, a lamp stands on the lead's way every this many metres (`Lead.marks`). [guess] */
  leadMarkMetres: 15,
} as const

/**
 * R215 (the coordinating session's, 2026-12-21, reversible; notes/design/round-9/quiet.md): the quiet sends a pair. Three
 * agent playtesters lost on the map's night heard nothing for 19 and 11 minutes on two parks ("After 358 nothing made a
 * sound"): the pairs feed where they fed all night, and nothing brings one to a player off the short way. Now, once
 * `afterSeconds` have gone with no hunter within `nearMetres` of you, nothing awake to you or searching and the big one
 * not coming (the clock stands still in a station or below), the nearest sleeping pair (every one of it feeding, ignoring
 * you, not turned, not a held pen's; nearest by the way it must walk) is roused as a shot rouses one: it hisses where it
 * stands (heard far, with its side), walks toward where you stood as far as `shortMetres` short of it, searches round
 * there for `searchSeconds`, its eyes on you when it faces you, and goes back to its food. It finds you only by its own sight (R59:
 * its warning first; R182: its growl before any bite). Each pair the quiet sends searches nearer you than the last. No
 * animal is added. One number per night, today's and the map's (as `JOB.wakes`): 0 sends nothing and the state carries no
 * clock. Undo: `afterSeconds: { today: 0, map: 0 }`. Not `as const`, so a tool can turn it for a run (as `FLARE`).
 */
export const QUIET_SENDS = {
  afterSeconds: { today: 0, map: 100 },
  /** A pack hunter this near is heard (an animal eating is heard to 48 m: FEED.metres, src/core/data/sound.ts). */
  nearMetres: 48,
  /**
   * How far short of you each pair searches, the first the quiet sends, then the next, the last for every one after: each
   * nearer than the last, and none inside a hunter's sight of you in the dark (HUNTER_SIGHT.darkMetres, 18 m), so it finds
   * you when one of you goes to the other. With 18 and 12 m at the end a lost player lost three men in one night of 30 and
   * died in one, and the first-timer took 58 blows in 30 nights for 51 (notes/design/round-9/quiet.md).
   */
  shortMetres: [30, 26, 22, 20] as readonly number[],
  /** As a horn's search (RELAY_SEARCH.seconds), with its walk there `RELAY_SEARCH.travelSlack` times the straight line. */
  searchSeconds: 20,
  /** With no sleeping pair that can walk to you, it looks again this many seconds later. */
  againSeconds: 5,
  /**
   * The way to you over the nav grid takes about 80 ms to find whole (measured, one core of a loaded laptop), a hitch as the
   * pair is sent: so where it will be sent is fixed this long before, and its field built `JOB.warmUnitsPerTick` a tick
   * (way.ts `warmField`); its way home likewise while it searches.
   */
  aheadSeconds: 3,
  /** Searching, its feet are heard this far off, past the fog's sight of about 30 m, where a raptor's own carry 12 (FOOTFALLS, look.ts). [guess] */
  stepsHeardMetres: 40,
}

/**
 * R157 (1) and (2), mine, 2026-12-19, reversible: the way is shown in the world. The lead carries the path lamps
 * along its way (`Lead.lamps`: look burns those and darkens the rest, and raises a light over each job not yet done)
 * and its way keeps off squeezes (`JOB.leadNarrow`). Undo: false (every lamp lit, the way as round sixteen had it).
 */
export const LEAD_WORLD = true

/** r93: the contain at the headline's gate. */
export const HOLDS = {
  /** A job's pull (`JOB.pullSeconds`), under its old name while look's firstPersonView.test names it; it goes when that test reads JOB. */
  relaySeconds: JOB.pullSeconds,
  containSeconds: 10,
  /** r93: the headline strikes as you come within this many cells of its pen. */
  containStrikeCells: 3,
} as const

/**
 * r94 and R1: the founder share, only as the ending card's score line. R97 (2026-12-18): contain is a
 * gamble whose stakes are on its card (src/core/ratings/stakes.ts). Priced over the scripted players'
 * nights, seeds 1 to 30, both profiles, each choice played from the same arrival at the strongpoint
 * (`pnpm play:node choice all 1 30 4`, notes/design/economy-account.md round five): a contain is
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
