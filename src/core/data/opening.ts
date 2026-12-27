/**
 * The breach's opening scene (rulings R41, R51, R52; docs/design/01-mechanics.md rules 61 to 67 as
 * amended). Every park's command center has the same inside: a domed room with the console, and a
 * tunnel at the back that ends in a door. The plan is in metres in its own frame: `v` runs inward
 * from the door along the tunnel's axis, `u` to the right of a person walking in. The level places
 * the door on the edge between the command center's cell and the cell outside it, facing out.
 *
 *     door (v 0) ---- tunnel, 24 m ---- mouth (v 24) ( dome, radius 8, centre v 32 ) console (v 37)
 *
 * R64: the timings are set so that a player who runs for the door the moment the claw has its man,
 * and sprints, shuts the door with the raptor well behind; one who hesitates up to about three
 * seconds still makes it with the raptor at the doorway; walking the tunnel never does
 * (src/core/breach/opening.test.ts plays all three). At the door you step out through the doorway
 * and shut it on what follows, so the raptor has you only if it reaches the doorway first.
 */
import type { PackSpecies, SpeciesId } from '../../contract/park.ts'

export const OPENING_PLAN = {
  tunnel: { lengthMetres: 24, widthMetres: 2.4 },
  /** The dome's centre is on the axis at v = tunnel length + radius. */
  domeRadiusMetres: 8,
  /** Where you stand at the cut, facing the console (inward). */
  spawn: { u: 0, v: 35.5 },
  /** The member of the detail who is in the room with you (R52), between you and the console, where the cut's view shows him (asked by the opening's screens). */
  inRoom: { u: 0.8, v: 37.4 },
  /** R71: the console desk, across the axis between you and the front of the dome, its middle and its half width (u) and half depth (v); you cannot walk through it (bunker.console, 3 m by 1.2 m). */
  console: { u: 0, v: 38.9, halfWidth: 1.5, halfDepth: 0.6 },
  /** Where the claw tears through the dome, above the console, and where the raptor drops in. */
  hole: { u: 0, v: 39.5 },
  /** Where you stand once the door is shut behind you: outside, in the cell beyond the door. */
  outside: { u: 0, v: -2 },
  /** Where the map lies (R51 `map`): on the ground 3.5 m ahead of you along the view the game turned you to, so you see it after the bite. */
  map: { u: 0, v: -5.5 },
  /** R41 beat 5: where the bite lands, 13 m beyond where you stand outside, so the night's fog (black by 30 m) shows it. */
  bite: { u: 0, v: -15 },
} as const

/**
 * R82 (2026-12-17): "a large dino chomps a small dino". The bite outside is always the animal that
 * tore the dome (the headline), taking something smaller than itself: the first of `prey` whose
 * `lengthMetres` is under the headline's (the gallimimus reads in the night's fog; the compy is for a
 * raptor or a dilophosaurus, which a gallimimus would be as big as or bigger than). Body lengths, metres.
 */
export const BITE = {
  lengthMetres: { compy: 1, velociraptor: 2, dilophosaurus: 6, gallimimus: 6, stegosaurus: 9, triceratops: 9, tyrannosaurus: 12, diplodocus: 26 },
  prey: ['gallimimus', 'compy'],
} as const

/** R82: what the large animal of the opening's bite takes: the first prey smaller than it. */
export function biteOf(breaker: SpeciesId): SpeciesId | PackSpecies {
  const length = BITE.lengthMetres[breaker]
  return BITE.prey.find((p) => BITE.lengthMetres[p] < length) ?? 'compy'
}

export const OPENING = {
  /** R41 beat 2: "like a second later" the claw comes through the dome. */
  clawSeconds: 1,
  /** From the claw breaking through to its leaving with the member; it has them halfway through. */
  clawSweepSeconds: 1.2,
  /** You can move from the grab; the restart after a death in the opening puts you back at it (R51). */
  grabShare: 0.5,
  /** R51 `tunnel`: the raptor drops through the hole this long after the grab. R64: at 1.3 s a player who hesitated 1.5 s was caught; at 2.3 s with a speed of 4.5 the raptor, dropping 4 m from where you stand, had a player who hesitated 3 s in the dome. */
  raptorAfterGrabSeconds: 3,
  /**
   * R71: each catch drops the raptor this much later on the next try; the restart also turns you to the tunnel. The
   * coordinator, 2026-12-19 09:16Z (stranger R never left the opening in 249 s): a hesitant player (a look back every 10 to
   * 20 s, keys held 2 to 3 s at a time, 12 fps) is out by the third try, and each try after a catch is kinder in a way the
   * player can feel: the raptor comes 5 s later each time, from the first catch (tools/night-strikes.ts --opening
   * hesitant). Undo: 1 s, from the second catch on (R71 as at 00be0133).
   */
  dropLaterPerCatchSeconds: 5,
  /**
   * Round eighteen (the coordinator after stranger S's "CAUGHT. BACK AT THE EXIT SIGN": "four catches of the same scene
   * before the fifth try lets them out is too many: two at most"): after this many catches the raptor drops only once
   * you reach the door, holds `stillHoldMetres` off and cannot catch you; you shut the door on it. Mine, reversible.
   * Undo: 99 (every try can catch, R71 as at 0f07a913).
   */
  catchesMost: 2,
  /** R51: faster than a walk (3 m/s), slower than a sprint (6 m/s), over the tunnel's length. */
  raptorSpeed: 5,
  /** The raptor's jaws reach this far, world metres. */
  raptorReachMetres: 1.2,
  /** Round twenty-two (sound's 17:12Z): metres between the points at which the line from you to it is tested against the plan's walls. */
  sightStepMetres: 0.1,
  /** R51 `door`: you shut it by holding use within this many metres of it, for this long. */
  doorReachMetres: 1.5,
  doorShutSeconds: 1.5,
  /** R374: how long his own arm takes to it where he holds no key and nothing can take him any more. */
  ownArmSeconds: 3,
  /**
   * Round ten (2026-12-18, the brief's step 5; strangers D, E and F: letting go of the keys at "HOLD E
   * TO SHUT THE DOOR" and pressing E two seconds later had you caught): from the moment you reach the
   * door the raptor reaches its doorway no sooner than this: it comes on down the tunnel behind you,
   * seen on a glance back and heard, slowing as it must. Who reads the prompt and then holds E shuts it.
   */
  doorGraceSeconds: 4,
  /**
   * Round ten, stranger G ("caught before I touched a key", "a calm first second in the dark before
   * anything can catch me"): the raptor drops when R64 says, but until you first move, or for
   * `stillSeconds` after the grab standing still, it comes no nearer than `stillHoldMetres` and stands
   * there facing you; then it comes on. A person who hesitates still runs with it at their heels (R64).
   * The feel lane, round one (strangers local-3 and local-4 at a real frame rate: caught "before I had pressed a
   * key"): the seconds count from your first key (a turn of the head is not one), or from the grab if you pressed
   * one before it, so one who clicks in and reads is not caught; a pause stops the clock they count on.
   */
  stillSeconds: 5,
  stillHoldMetres: 2.5,
  /**
   * Round twenty-one (actors' 17:25Z ask; stranger W, sprawling, turned the view and pressed no key for 17 s while it
   * "stands at your face and never bites or moves"): one who looks round and presses no key is held only this long after
   * the raptor drops or their first look, whichever is later; then it comes on. One who touches nothing is still never
   * caught (the feel lane's reader). Mine, reversible. Undo: Infinity (held for ever, as at 3636c87d).
   */
  lookHoldSeconds: 15,
  /**
   * R154 (2026-12-19, an animal earns the frame before it strikes): come up behind you unseen, the raptor does not wait at
   * your back; it runs past and cuts in this far ahead along your look (or as far as the floor allows), turns and comes,
   * so it catches you seen whichever way you look. Undo: 0 (it held at your back, as at bd493c72).
   */
  cutInMetres: 3,
  /** R51 `outside`: the game turns your view to the pair over this long; you cannot move or look. */
  viewTurnSeconds: 4,
  /**
   * R51 `map`: you pick the map up by holding use within this many metres of it. 4 (was 2, asked by
   * look 2026-12-17 15:40Z, the stranger's F5): the map lies 3.5 m ahead when the view's turn ends, so
   * E works at once with the map still in the frame.
   */
  mapReachMetres: 4,
} as const

/**
 * R334 (the coordinating session's, 2026-12-23, reversible): the first half minute of the one night is its rule in one room. The
 * careful player of four "was caught twice, any move was punished and I learned nothing"; another froze by luck. So the raptor
 * that drops in is a hunter as the night's are (PROWLERS): it sees what moves in front of it, hears what runs, and goes past
 * what is still. The set on the desk asks for the man just taken, by name, and that is what it comes down to. Lifting its head
 * to you it gives you `leastSeconds`; be still `letsGoSeconds` and it goes on. Moved on, it comes, and as it has you there is a gunshot and
 * the guard runs in (the owner; R140): the first mistake costs somebody else, and there is no second: his killer's mate only
 * follows you to the door. Undo: `on` false, the opening of R51 to R154.
 */
export const OPENING_HUNT = {
  on: true as boolean,
  /** The set on the desk asks for him this long after the grab; the raptor drops in as it ends (raptorAfterGrabSeconds). */
  asksAfterGrab: 1.1,
  /** Dropped in, its nose is at the set this long; then its head is up, over the room, this long. */
  sniffsSeconds: 2.2,
  listensSeconds: 1.6,
  /**
   * Its round of the dome, plan points: how long it stands at each, nosing or listening, and the way it faces there (the plan's yaw: 0 looks out through the
   * tunnel, positive to the left of one walking out). Before your face first, where you stood at the cut; after the last it goes on from `again`.
   */
  round: [
    { u: 0.6, v: 37.35, seconds: 2.8, does: 'listens', faces: 'you' },
    { u: 4.8, v: 31.2, seconds: 4.2, does: 'sniffs', faces: -90 },
    { u: 1.4, v: 26.4, seconds: 2, does: 'listens', faces: 0 },
    { u: -4.7, v: 29.6, seconds: 4.4, does: 'sniffs', faces: 100 },
    { u: -5, v: 35.2, seconds: 4.4, does: 'sniffs', faces: 120 },
  ],
  again: 1,
  /** Where it comes down off the desk, to one side of you or the other. */
  lands: { u: 1.5, v: 37.6 },
  pace: 1.6,
  /** It does not walk through you: it goes round you at this distance. */
  asideMetres: 1.35,
  /** Degrees a second it turns at, nosing about and as you caught its eye. */
  turn: { easy: 150, quick: 320 },
  /** How far round it sees (PROWLERS.eyes): whole to `wideDegrees` off its nose, `edgeShare` of it at `blindDegrees`, nothing behind. */
  eyes: { wideDegrees: 55, blindDegrees: 115, edgeShare: 0.35, farMetres: 16, farShare: 0.3 },
  /** How sure it gets of you, a second, by how you move where it sees you; walked near it (`stepsMetres`) or run anywhere, heard behind it; still, it lets go. */
  sure: { run: 4, walk: 1.5, creep: 0.4, hearsRun: 2.4, hearsWalk: 0.5, stepsMetres: 5.5, fades: 0.35, notices: 0.35 },
  /** Its head up at you, it does not come sooner than this; and you still this long, it lets you go. */
  leastSeconds: 1.2,
  letsGoSeconds: 1.7,
  /** Its bark, before it runs. */
  barkSeconds: 0.45,
  /**
   * In the room it comes before your face and nowhere else: round you, `beforeMetres` off along your look; there it rears for `rearsSeconds` in your
   * frame, and then it has you.
   */
  beforeMetres: 2.5,
  rearsSeconds: 0.75,
  /**
   * It has you: a blow that throws you on your back in `seconds`, as far as leaves `roomMetres` of open floor before your eyes for what comes then
   * (`metres`, the least and the most), and keeps you down until `upAfter` from the shot.
   */
  blow: { seconds: 0.6, roomMetres: 6.4, metres: [0.8, 4], upAfter: 1.4 },
  /** After his scene, how long before its mate may come in, and only once you are at the door. */
  mateSeconds: 1.5,
  /**
   * At the door it comes in its own time, and a door pushed late is late (far-7, 2026-12-26: it "never arrives while the door waits half shut"; R64's and R374's grace held it off for as
   * long as he liked). `leastSeconds`: it is in the doorway no sooner after he is; nearer than that, it stands and shows its teeth, and then comes as fast as it can. So whoever pushes as
   * he sees it always makes it (doorShutSeconds). A leaf shut less than `holdsShare` as it comes does not hold it: it flings it
   * back in `flungSeconds` (half shut, the leaf hid all of what came: he sees what has him, R385). Then a guard pays; or, nobody left to, it is at him through the gap (`ajar`, and at the side the leaf leaves, `gap`), by so
   * many metres of its nose (`through`), for `biteSeconds`, and he slams it in `slamSeconds`, hurt. One who has never touched the door has his own arm (R374).
   */
  door: { leastSeconds: 2.7, holdsShare: 0.6, flungSeconds: 0.18, ajar: 0.3, gap: -0.5, biteSeconds: 0.7, through: 2.35, slamSeconds: 0.45 },
} as const

/**
 * 531 (2026-12-27, far-11, who mends lifts: "the game turned me round and put my hand on it; the wheel was not turned by me, hand only lay on it; I would have wanted to dog it"): the wheel turns under his hand.
 * It comes `pull` of a turn round as he draws the leaf to by it; and shut, he winds it `turns` farther, which drives its bolts home: as long as he holds E in `seconds`, and once he has let go his own arm does it, in
 * `ownArmSeconds`. Nothing can reach him any more, and what followed him has its face at the little window meanwhile. `rim`: how far out from the hub his hand has it, metres.
 */
export const DOGS = { pull: 1 / 6, turns: 0.5, seconds: 1.1, ownArmSeconds: 1.7, rim: 0.29 } as const

/**
 * 445 (2026-12-27, far-10: "my hand hangs frozen on the wheel 6 s like a glove", and "4 s not knowing the wheel waits for me"): while he stands at the open door and E is not held, his hand tries the
 * wheel by itself, over and over, and it is not enough: it closes on the rim, he throws his weight on it, the leaf comes a hand's breadth and groans, his grip slides off and the leaf falls back, and his hand
 * shakes till it has it again. So it is seen what is to be done and that it wants him. Seconds into each try of `every`: `grips` closed, `heaves` at its farthest, `slips` off the rim, `again` near it once more.
 * `leaf`: how far the leaf comes (as `doorShut`, which stays 0: only holding E shuts it, or his own arm, R374). A guard in the doorway for him he only clings to it, and flinches `flinch` seconds
 * after each of his shots begins; `afterHim`: he tries again so long after both have fallen. Undo: `every` 0.
 * 461: `tells` seconds into it the key is named (data/ownHands.ts `doorSays`), and stands there till the door is on its way. Whoever clicks there has it shut as well (`OpeningState.tapped`).
 */
export const DOOR_TRIES = { every: 2.3, grips: 0.38, heaves: 1.05, slips: 1.25, again: 1.7, leaf: 0.17, flinch: 0.35, afterHim: -0.6, tells: 0.7 } as const

/**
 * R41 beat 5: "a large dino just chomps a small dino in front of you". The bite lands at
 * `OPENING_PLAN.bite`, in the cell outside the door. The small one runs across in front of the large
 * one, which lunges and takes it. Times are seconds into the `outside` beat. `biteSeconds` starts the
 * large one's attack clip, whose jaws come down 0.6 s in (the apex's strike), so the small one falls
 * at 3.7 s, just before the 4 s turn ends, and the turning view has the pair in it. (First placed
 * three cells out, 84 m, past the night's fog, with the bite at 2.4 s before the view reached it;
 * then the attack at 3.8 s, which put the jaws after the turn and the fall off the beat.)
 */
export const CHOMP = {
  /** The small one runs from this far to the left of the bite point, across the door's line. */
  smallRunMetres: 9,
  /** The large one starts this far behind the bite point, seen from the door, and lunges. */
  largeLungeMetres: 6,
  /** When the large one starts its lunge, and when the bite lands. */
  lungeSeconds: 2.3,
  biteSeconds: 3.1,
  /**
   * R89 (2026-12-17, the owner's ruling): "That animal lifts its head, looks straight at the player for
   * a long second, and goes back to eating." It lifts its head this long after the bite (the apex's
   * strike brings its head down about 0.7 s into the attack, and check:opening waits for that), as the
   * game gives your view back, looks at you for `lookSeconds`, then eats.
   */
  lookAfterSeconds: 0.9,
  lookSeconds: 1.6,
} as const

/** At the door you have stepped out and turned to face back in, clear of the leaf's swing: your eye's place on the plan (drawn by view/opening.ts). */
export const DOOR_EYE_V = -3.4
