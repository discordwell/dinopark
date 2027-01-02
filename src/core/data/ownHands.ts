/**
 * lane/no-screen, 2026-12-22: the numbers of the night with no screen (R237), its revolver (R238) and what is spoken
 * (R239). Read only where `BreachState.hands` is (the test door's `&night=one` on the map's night). The owner, 2026-12-22:
 * "You don't ever get a GUI when you're in 1st person mode as the park founder. Yes this means you have to count bullets.
 * I'm inclined to say that your pistol is a dirty harry magnum revolver." The gun, its six and its .44 are his; every number
 * is the coordinating session's branch's [guess] unless it says it was measured, and reversible.
 */

/**
 * R238. A heavy double-action .44 with a long barrel, six chambers. `Gun` 'pistol' is this gun while `BreachState.hands`
 * is there, so every table that asks which gun is in hand goes on asking.
 */
export const REVOLVER = {
  /** The owner's "count bullets", a revolver's six. All six loaded as it is taken from the guard post. */
  chambers: 6,
  /** Seconds a double-action pull takes from the finger to the fall of the hammer: the trigger lifts the hammer and turns the cylinder. */
  pullSeconds: 0.17,
  /** From one fall of the hammer to the next at the soonest: the gun has to come down again. A pistol's was 0.3 (AMMO.fireSeconds). */
  againSeconds: 0.62,
  /** A press this long before the gun is down again still counts, seconds; an earlier one is lost. Undo: 1. */
  earlySeconds: 0.13,
  /** 465: a press that waits for the gun, coming down from a shot or up to the eye, waits so long and no longer; and not once he has turned so far from where he pressed it. */
  kept: { seconds: 0.2, degrees: 5 },
  /** Held at the eye this long with nothing pulled, the thumb draws the hammer back, in `cockSeconds`: the next pull falls at once and does not drag the sights. */
  cockAfterSeconds: 0.35,
  cockSeconds: 0.22,
  /**
   * How loud it is to the park: site cells a shot is heard (the rifle's and the old pistol's: TRUCE.noise.shot, 2 cells, 48 m):
   * 2.75 cells is 66 m. One shot still wakes one pack, the nearest asleep in earshot: this one reaches a pack the rifle
   * would have left asleep. Undo: 2.
   */
  heardCells: 2.75,
  /** The kick: how far a shot throws the sights, radians up and to the left or right, and the share of it left after each tick (0.83: a thirtieth of it by the next shot). */
  kick: { up: 0.16, side: 0.03, keepsATick: 0.83 },
} as const

/**
 * R238: raising the gun, and where it points. At the eye the round goes where the sights stand (src/core/breach/ownHands.ts
 * `aimOf`, which the picture draws); from the hip it is a guess.
 */
export const AIM = {
  /** Seconds from the hip to the eye, and back down. */
  raiseSeconds: { pistol: 0.42, rifle: 0.36 },
  lowerSeconds: 0.3,
  /** At the eye from this share of the way: below it a shot is a hip shot. */
  atEye: 0.92,
  /**
   * The sway at the eye, radians each way, standing still: 0.0055 is 0.3 degrees, 5 cm at 10 m. Times each of: crouched, walking,
   * hurt, and run out of breath (by how heavy it is, `breathless` at the worst).
   */
  sway: { pistol: 0.0055, rifle: 0.004, crouched: 0.55, walking: 2.4, hurt: 1.7, breathless: 3 },
  /** Its two slow beats a second, across and up; no whole ratio, so it never repeats. */
  swayHz: { across: 0.31, up: 0.47 },
  /** A double-action pull at the eye drags the sights down and to the left by this much as the hammer falls, radians. */
  drag: { down: 0.011, left: 0.007 },
  /** From the hip a round goes this far off the look at most, radians, across and up or down: 0.1 is 5.7 degrees, a raptor's width at 7 m. */
  hip: { pistol: { across: 0.1, up: 0.055 }, rifle: { across: 0.075, up: 0.045 } },
  /** 2026-12-24: fired from the hip, the barrel is seen thrown to where the round went, this many times as far, held so long and then let come back over as long again: what says that the hip is a guess. */
  thrown: { times: 1.6, seconds: 0.2 },
} as const

/**
 * R238: the cylinder looked into. The key held (R): it swings out in `openSeconds`, is looked at for `lookSeconds`, and then
 * loading begins by itself, as long as the key is held, there is a round in the coat and a chamber for it. Let go at any time and it
 * shuts in `shutSeconds` with what is in it. Both hands: no run, no use meanwhile. The rifle's magazine is drawn and looked at the same way, and never loads (a rack does).
 *
 * The owner, 2026-12-27: "loading bullets into the revolver being off ... the FPS needs to be a polished game that works as a standalone". It is done as a man does it with a
 * swing-out magnum. Fired cases in it: the muzzle goes up, his palm strikes the rod once at `strikeAt`, those that are spent fall out, the muzzle comes down and his hand is back
 * from the coat with a palm of rounds, `casesSeconds` in all. Then a round every so many seconds (`round`), always into the one chamber before his thumb, heard to slide `slideSeconds` before
 * it is home, and the cylinder is turned on by one, a click, in `turnSeconds`. A shot wanted shuts it in `snapSeconds`, whatever he is at. A whole reload is seven seconds, as it was:
 * 0.55 + 0.7 + 1.1 + 6 x (0.56 + 0.16) + 0.35. In that the first round takes him a little longer, and the last two he hurries (the coordinating session, 2026-12-27); six come to what six
 * of `usual` do.
 */
export const LOOK_IN = {
  openSeconds: 0.55,
  lookSeconds: 0.7,
  casesSeconds: 1.1,
  strikeAt: 0.44,
  round: { first: 0.66, second: 0.59, usual: 0.56, hurried: 0.49 },
  slideSeconds: 0.1,
  turnSeconds: 0.16,
  shutSeconds: 0.35,
  snapSeconds: 0.2,
  /**
   * Nothing to put in and nothing put in (2027-01-01; three of four players took the clap of it for a reload, and died trusting it): what is spent falls out all the same, so that no brass is left
   * but what is live; he looks so long, and lets it slowly to, unless he wants his hands or his legs.
   */
  none: { lookSeconds: 1.2, shutSeconds: 0.8 },
  /** The cylinder is back in its frame, and turns no more, from this share of open down. */
  closedAt: 0.3,
  /** So many of the lots of cases he has dropped still lie there, the oldest gone first. */
  lots: 8,
} as const

/**
 * R381 (playtest day-3, 2026-12-26: two cartridges lay half a night in his coat and the revolver clicked six times in two fights, "no word ever told me"): rounds taken up
 * with nothing near him go straight into a revolver that is empty, by his own hands. Whatever he wants his hands or his legs for comes first, and so does what comes near; they
 * go back to it after so many seconds of neither, as long as it is empty. Undo: `againSeconds` Infinity and `on` false.
 */
export const FILLS = { on: true as boolean, againSeconds: 1.5 } as const

/**
 * R271: at the guard post the gun lies on the counter with its cylinder out and its six rounds beside it, and taking it up is seen once, in
 * your own hands: brought up open, a round into each chamber, shut, the sights to the eye and down again. So a player has seen that it opens,
 * that it holds six and that it can be raised, and nothing is written. Quicker than you load it afterwards (LOOK_IN.round): there
 * is nothing near yet. Undo: `on` false (the scene's hands take it up shut and loaded, and the scene is as long as it was).
 */
export const TAKING_UP = { on: true as boolean, liftSeconds: 0.5, roundSeconds: 0.42, /** Of that, a round is home at this share, and the cylinder is turned on by one in the rest. */ home: 0.76, shutSeconds: 0.35, raiseSeconds: 0.45, heldSeconds: 0.55, lowerSeconds: 0.45 } as const
/** From the hand's closing on it to its being free again. */
export const takingUpSeconds: number = TAKING_UP.liftSeconds + REVOLVER.chambers * TAKING_UP.roundSeconds + TAKING_UP.shutSeconds + TAKING_UP.raiseSeconds + TAKING_UP.heldSeconds + TAKING_UP.lowerSeconds

/** R238: the hands change guns in this long, the old one down for the first half: on the swap key, at a rack, or by themselves when the hammer falls on nothing and the other gun has rounds. */
export const SWAP = { seconds: 0.8 } as const

/**
 * R237: what the hand can reach. The hand goes out to the one thing E works, when it is within an arm of you and you look at
 * it (src/core/breach/usable.ts), and E works only that: so the hand is the whole of what tells you, and it is never wrong.
 * `metres`: from you to the nearest point of the thing's working part, by kind. `lookDegrees`: off your look, across.
 * `heldDegrees`: once worked, it is kept until you look this far away. Undo: none of it read, the distances of PLAYER.
 */
export const ARM = {
  metres: { lever: 1.9, rack: 1.8, radio: 1.8, rounds: 1.9, locked: 1.7, aid: 2 },
  lookDegrees: 34,
  /** Rounds come to hand so far under his feet and over them, metres: on a floor, a table, a tower's platform. */
  rounds: { under: 0.6, over: 1.9 },
  heldDegrees: 75,
  /** The keeper rooms' things are as wide as you: worked with any of them in the frame. */
  roomDegrees: 48,
  /** And how wide each is to either side of its middle, metres. */
  half: { wheel: 0.45, terminal: 0.55, ladder: 0.35, gate: 0.5, trolley: 0.4 },
} as const

/**
 * R237: a job's lever fights back. Its bar sticks at each of `sticks` (shares of the pull) and gives only after `stickSeconds` of
 * leaning on it; let go, it springs back to the last stick it passed at `backPerSecond` seconds of pull a second. A pull is
 * JOB.pullSeconds and the sticks: 3.8 s in all. Undo: `sticks` empty and `backPerSecond` 0 (R115: it stays where you left it).
 */
export const LEVER_FIGHTS = {
  sticks: [0.34, 0.7] as readonly number[],
  stickSeconds: 0.4,
  backPerSecond: 2.4,
} as const

/** R377: from so many rounds on that he carries, a hut's crate he comes to, seen from `near` metres off, has been robbed, and so many are left in it (breach/crates.ts). */
export const CRATES = { plenty: 7, near: 18, leaves: 1 } as const

/**
 * R238: rounds for the revolver, found in the world and taken by hand (src/core/breach/looseRounds.ts): loose, 1 to 3 where somebody dropped
 * them, or a small carton of `box`. `perJob` and the rest are how many a night holds, set by the balance (notes/design/round-12/no-screen.md).
 */
export const LOOSE = {
  /** Rounds in a carton. */
  box: 6,
  /** The most the coat holds. */
  coat: 24,
  /** By the guard post, on the ground of the first walk: how many lie there. */
  firstWalk: 2,
  /** At each job's box, by turns: loose rounds, or a carton (0: nothing at that job). In the order of the level's jobs. */
  atJobs: [3, 0, 6, 2, 0, 3] as readonly number[],
  /** At the airfield's wreck and by the town's gate. */
  atWreck: 6,
  atGate: 3,
  /** By the gate he comes out on a road by (R372: 3 until then). */
  atRoad: 1,
  /** At the top of the tower by the stables' road (land/stair.ts). */
  onStair: 2,
  /**
   * On a keepers' trolley or a table in an area's houses: so many of those there are have some, so many each (far-4, 92: in the barns he searched a trolley and shelves with one round left: "a pity, I
   * searched well").
   */
  onTops: { places: 2, each: 2, /** R372: and in this share of the areas a roll of dressing. */ rolls: 0.5 },
  /** By the hand of a man who has died for you, as many as he had in it (far-3, 2026-12-24: "did not learn whether he carries rounds"). Undo: 0. */
  byTheFallen: 2,
  /** Metres off the thing they lie by. */
  offMetres: [1.5, 2.4] as readonly [number, number],
} as const

/**
 * R374 (far-6, 1870: "The lit kiosks with the dark handprint: I went to one after another for an hour. Nothing was ever in them"; 228's ruling: "a light that is lit promises. A third of the
 * kiosks hold something small (a roll, a round or two out of the same number as now); the others are not lit"): where on its counter, in its own frame, it lies, and how far
 * before its middle one stands to take it. What lies there is taken from the area's other rounds, the largest heaps first, down to `leaves` each.
 */
export const KIOSKS = { share: 1 / 3, on: { x: 0.45, y: 1.2, z: 1.4 }, before: 2.15, leaves: 2 } as const

/**
 * The deafness of it: a revolver's shot leaves your ears ringing (src/game/sound): the world drops by `db` and comes back over `backSeconds`.
 * That is what it costs you; `REVOLVER.heardCells` is what it tells the park.
 */
export const EARS_RING = { db: -13, holdSeconds: 0.5, backSeconds: 2.6 } as const

/**
 * What his hand has just taken up is looked at in it, and a roll of bandage nearly twice as long as rounds are: from the seat of a jeep he had one with nothing but the clap of
 * its box, and drove on bleeding with it in his coat (playtest day-3, 2026-12-26).
 */
export const tookFor = (what: string, own = false): number => (what === 'pen' ? PEN_OUT.seconds : own ? OWN_ROLL.seconds : what === 'roll' || what === 'lamp' || what === 'treats' ? 1.8 : /* 609 (day-6: what a box had given it was not seen): long enough to be counted. It was 1. */ 1.6)
/** 430 (far-9, twice: "I now think: I carry one already. Would be plain if it told me"): at a dressing he has no room for, his hand goes into his coat and comes up with his own, and that one stays where it lies. In shares of so many seconds: in, up, down again. */
export const OWN_ROLL = { seconds: 2.8, in: 0.2, up: 0.42, down: 0.76 } as const
/** R445 ("his pen comes out by itself for a second"): out of his coat, to and fro over the folded map, and away: shares of `seconds`; `strokes` of it there. */
export const PEN_OUT = { seconds: 1.5, up: 0.2, down: 0.82, strokes: 5 } as const

/**
 * R381: the hand lamp (breach/handLamp.ts): `asks`: from its being in his coat its key stands on the picture so long, or till he presses it; `hand`: his left hand is at it as he does, and it
 * lights or dies at the press. `beam`: over the light every eye carries (src/game/horror/storm.ts), its strength in the middle, how quickly that falls off to the side, and where it begins to fail
 * and is gone, metres.
 */
export const LAMP = { /** 442 (far-9: it stood there till he pressed it): a few seconds, and once a night. */ asks: { after: 1.9, seconds: 6 }, handSeconds: 0.7, /** Whoever stands within this of where he points it sees him as in a lamp's light, degrees to either side; to the others he is as dark as he was. */ shinesDegrees: 50, beam: { power: 2.1, spread: 15, from: 7, by: 21 } } as const

/**
 * R333 (2026-12-23; two of the four fresh players never knew that a hut had mended them, and one looked for a box in four): a dressing is seen and felt going on. The gun is let
 * down and the right hand winds it round the left forearm, `turns` times in `seconds`; at `tightAt` of that the end is pulled tight, and the blood goes from your eyes. It is
 * done once begun: you may walk, not run, and nothing else, so it wants a quiet place.
 */
export const BINDING = { seconds: 3, turns: 4, from: 0.2, to: 0.78, tightAt: 0.84, /** With nothing after him that he could know of for so long, his hand goes to his arm. */ quietSeconds: 3.5,
  /**
   * R372, 2026-12-25 (far-5: "I never knew how my bandage worked. It winds itself, at some huts, at some gates, and once on an open path"): a wound lasts until he has seen to it. E held on his
   * arm winds the dressing he carries, so long, the gun down and his eyes on it; let go of, it is undone. Without one the hand only presses on it, and no drop falls meanwhile.
   */
  own: { seconds: 6, /** His look comes down to it, radians and how quickly, and turns so much less. */ pitch: -0.5, comes: 0.07, turns: 0.3, /** On its feet and so near, one of them is heard. */ hearsMetres: 14,
    /**
     * 486, 624 (playtests far-10 and far-11, 2026-12-27: "I let go of E half a second early, the winding starts again from nothing"; the whole of it once more 45 s later: "fair, and rather good; the second full scene too much"):
     * let go of with no more than its last pull left, so long, it stays round his arm till he has seen to it, and that pull is what is left to do.
     */
    pullSeconds: 1.5 },
  /** While he bleeds a drop lies at every so many metres of his way; so many metres of it are kept, and drawn so near. */
  drops: { every: 2, points: 96, seenMetres: 26 } } as const

/** R404: how long, seconds in all, the line that names the wound's key stands before him in a night (breach/aid.ts `asksToBind`). Undo: 0. */
export const BIND_ASKS = 14
/** R404: that line (playtest far-8, 2026-12-27, who had carried a bandage for three hours: "found by guessing"). */
export const bindSays = (key: string): string => `Hold ${key} to bandage yourself.`
/**
 * 461 (2026-12-27, far-10, who believed that a click had shut the night's first door, clicked at the next thing with a wheel, and "FIRED THE GUN through the bars"): the key that works everything is named
 * where it is first wanted, for as long as he stands at that door and does not hold it (DOOR_TRIES.tells).
 */
export const doorSays = (key: string): string => `Hold ${key} to shut the door.`
/**
 * R426 (2026-12-27, playtest day-6, thirteen hours into the park and three minutes into its night: his own voice said "Get down. It hasn't seen me", he did not know the key,
 * walked on and was bitten): the key is named once, as the voice says it for the first time, for so many seconds or until he is down; never to one who has been down before.
 */
export const LOW_ASKS = 7
export const lowSays = (key: string): string => `Press ${key} to crouch.`
/** R381: the one line that names the lamp's key, as LESSON.key names the map's. */
export const lampSays = (key: string): string => `Press ${key} to turn off the flashlight.`

/**
 * 592 (playtest day-6, 2026-12-27, at the straw chute: "hold E about 2 s without letting go = I climb in. Short presses do nothing and nobody says so", four of them): a tap, E let go of within `within` seconds, at a
 * thing that is worked by holding it: his hand closes on it, and slides off as it is let go; `off` it, and `again` out to it, seconds after. Undo: `within` 0.
 */
export const SLIPS = { within: 1, off: 0.24, stays: 0.5, again: 0.95 } as const
