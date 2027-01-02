/**
 * The breach's animals (notes/design/01-mechanics.md rules 68 to 73, 81, 82, 88 to 93 and table
 * 3.7), owned by unit `breach-animals`. Cells are paper cells. Numbers marked [contract J] are the
 * contract's judgment for the walked world where the document gives none.
 */
/** r81, table 3.7: fodder. */
export const FODDER = {
  packSize: 3,
  /** 05 rule 2 (over r81's strength in rounds): one hit, one raptor. Every pack animal falls to this many. */
  roundsToDrop: 1,
  /**
   * 05 rule 2 and section 7's table: a raptor that comes gives a window to shoot in, from the moment it
   * stands at its leap (`stalkMetres`) facing you to the moment its leap lands: `lit` seconds while you
   * stand in a lamp's light, `dark` seconds otherwise (read as it crouches). The first of a pack stands in
   * your view `showSeconds` before that (R125): 1.5 s more. 05 rule 3: the first window after a man
   * stepped in is `afterManSeconds` longer.
   */
  pounce: { litSeconds: 3, darkSeconds: 1.5, afterManSeconds: 1 },
  noticeCells: 2,
  noticeCellsCrouched: 1,
  noticeCellsAfterShot: 3,
  /** Section 5: a hunting pack comes for you from this many cells, without sight. */
  huntCells: 6,
  /** Section 5: it stalks to this many world metres, then crouches. */
  stalkMetres: 8,
  /** Section 5: a leap carries this many world metres along its line. */
  leapMetres: 10,
  /** Section 5: out of sight this long, the pack goes back to feeding. */
  forgetSeconds: 10,
  /** [contract J] Seconds `alert` lasts before the pack stalks. */
  alertSeconds: 0.5,
  /**
   * [contract J] World metres a second through the air. Round ten, asked by actors (R125's leap read):
   * 12, so a leap from `stalkMetres` lasts about 0.67 s, five draws at 8 frames a second (16 gave three).
   */
  leapSpeed: 12,
  /** [contract J] How far from the pack's cell centre its animals feed, world metres. */
  feedSpreadMetres: 2,
  /** The ground they eat on: no higher at one place of it than at another by more than this; each with so much room for itself; and looked for so far off, by such steps. Metres. */
  level: { most: 0.5, room: 0.6, farthest: 20, step: 2 },
  /**
   * Round nine (the brief, 2026-12-18): "a stalker that cannot reach its prey for a minute goes for
   * something else" (an unarmed player in a dark refuge's doorway, a raptor outside for an hour). After
   * `standoffSeconds` hunting you without reaching you it goes back to its food and lets you be for
   * `standoffCooldownSeconds`.
   */
  standoffSeconds: 60,
  standoffCooldownSeconds: 30,
  /**
   * R125 (2026-12-18, "what jumps at you is seen jumping"), R154 (2026-12-19, an animal earns the frame before it
   * strikes): of a hunting pack one at a time is its striker; it stands in your view `showSeconds` (within
   * `stalkMetres` of you, in R139's frame, nothing between), then crouches. It comes round to `showMetres` in front of
   * you, `showDegrees` to the left of your line of look (the rifle fills the frame's bottom middle and right; inside
   * the frame's 26 degrees either side); out of your view it circles at its speed, `circleDegrees` of arc at a time
   * and no farther out than `circleMetres`, and overtakes you if you walk away; inside it, at `showSpeed` more than
   * your own pace, a walk. Farther than `circleMetres` it does not come at you across your frame: it keeps to its edge
   * (`edgeDegrees`), as do the others. The rest of the pack close to `closeMetres` round you, wherever they are, and wait their
   * turn; once one has crouched, leapt or fallen, the rest come in company, each to its own place in your frame (fanned
   * `COMPANION.fanDegrees` apart, `frameMarginDegrees` inside its edge), and crouch as soon as they stand in your view. Undo of R154's part:
   * `showDegrees` 25, `viewDegrees` 35, the pack fanned from the spot, and the flank (once one had leapt the rest leapt
   * from anywhere), as at bd493c72.
   */
  /** 05 rule 2, section 7: the striker's window is this much longer (was 2, R125's own). */
  showSeconds: 1.5,
  /** Out of your view for no longer than this it need not begin again: at the edge of a thicket it was in it and out of it every other tick, and never sprang (2026-12-28). */
  lapseSeconds: 0.25,
  showMetres: 6.5,
  showDegrees: 15,
  circleDegrees: 50,
  circleMetres: 14,
  showSpeed: 3.5,
  closeMetres: 9,
  /** R154: farther than `circleMetres`, a hunter keeps at least this far off your look (outside the frame's 26 degrees, at the screen's edge). */
  edgeDegrees: 45,
  /**
   * Round eighteen, step 6 (round seventeen's line: the pack's others at the edge "can read as cowardly rather than
   * clever"): a waiting one shows itself, `insideDegrees` inside your frame's edge, for `forSeconds` of every
   * `everySeconds` (each `staggerSeconds` after the one before by id), then drops back to `edgeDegrees`. Mine,
   * reversible. Undo: forSeconds 0. [guess]
   */
  peek: { everySeconds: 8, forSeconds: 1.5, staggerSeconds: 3, insideDegrees: 8 },
  /** R154: a striker's place in front of you keeps this far inside the frame's edge (R139's frame: `NIGHT_PRINT.fovDegrees` / 2). */
  frameMarginDegrees: 4,
  /** What the tools (night-rows, sound's unseen.ts) count as in view, degrees either side of your look; no rule reads it since R154. */
  viewDegrees: 35,
} as const

/**
 * Round eleven (actors' ask, round ten: the player walks into an animal's head): the player stops at a
 * living animal's body, this many metres from its middle (plus the player's radius): the raptor and the
 * dilophosaurus as measured; a large one along its whole length, half its width and `largeOver`. The small
 * ones do not stop you; the gentle giant's legs do (SHOULDER.legs).
 */
export const BODY = {
  velociraptor: 0.9,
  dilophosaurus: 1.4,
  largeOver: 0.1,
} as const

/**
 * 2026-12-26 (playtest far-7, 1009 to 1036: his own diplodocus put him aside ten times between its fence and the only gate, "no way to understand it"; "First two shoves great; by the sixth it feels
 * like a puzzle with a stuck door"): in its pen a great animal that puts him aside has never reached him, and so came on again for ever. After so many `shoves` it lets him be until he is out of its
 * pen: it goes off till there are `clear` metres between its body and his way to the gate, stands there and looks at him. Not a tyrannosaurus. Undo: `shoves` Infinity.
 */
export const LETS_BE = { shoves: 2, clear: 5 } as const
/**
 * 422 (playtest far-8, the last road: seventeen shoves in thirty-five seconds without a mark, "laughing till I cried", and then it was gored: "it had taught me that it was harmless"): the big one of a night, charging, puts him
 * aside so often in one charge and no more. Then it stops, rears and roars for `warns` seconds, which no shove does; and whoever is within `reach` of its trunk's end then has it, and from whoever has got away it goes. The last
 * And one that has come to a stand before him, no more than `about` metres from one place for `stands` seconds, does the same (2026-12-27, seed 5: he crouched in the corner of a cut, its body came no nearer than 2.7 metres and it
 * hits within 2.5: it roared at him every five seconds for forty-five minutes, and neither had him nor went). The last
 * shove leaves him up to 1.7 metres from there: he who only stands is within reach, and he who takes two steps back is not (seen on the page, 2026-12-27: at 1.5 it left whoever stood still before its face).
 */
export const MEANS_IT = { shoves: 3, warns: 2.4, reach: 2.6, stands: 3, about: 0.6 } as const

/**
 * R371: a large animal that walks on into him (breach/shoulder.ts): asked of those within `near` metres; `give`: so much of him against its hide is nothing; he is put aside at `pace` metres a second at
 * most, before its face so much `aside` for each metre out of it; from `moves` metres a second on he stumbles and it is heard, no sooner again than `againSeconds`; his knees are up after `seconds`.
 * `legs`: a diplodocus is over his head, and its four legs are what he meets.
 */
export const SHOULDER = { /** A step he would take, metres (`shutInBy`). */ step: 0.6, near: 14, give: 0.06, pace: 12, aside: 1.1, moves: 0.5, againSeconds: 1.6, /** So deep and with no way aside, he works along it at so many metres a second. */ wedged: 0.25, slides: 3.6, /** Fallen toward it from no more than so high over it. */ falls: 3.2, /** It turns about by him no faster than this, radians a second; and squares up to him before a charge at this. */ turns: 2.4, squares: 4.6, seconds: 0.85, down: 0.26, pitch: 0.09, legs: { wide: 1.35, half: 2.7 } } as const

/** How far a hunter is drawn ahead of its middle and behind it, standing: measured on its skin at night (tools/actors/drawnBody.ts). Its middle alone is what its steps are asked for. */
export const LONG = {
  velociraptor: { nose: 1.96, tail: 2.38 },
  dilophosaurus: { nose: 2.7, tail: 3.3 },
} as const
export const noseOf = (kind: string): number => (kind in LONG ? LONG[kind as keyof typeof LONG].nose : 1)
/**
 * One that lies dead (animals/lieDown.ts), metres: the strip it covers, ahead of its place and behind it, and all of it to its right, measured on its skin; looked at every `by`; what stands lower than `tall` over the ground
 * and within `clear` of a place is in it; the ground is no more than `level` off one slope, nor that steeper than `steep`; and none of it within `fromYou` of the man who shot it.
 */
export const FALLEN = {
  strip: { velociraptor: { ahead: 1.6, back: 2.5, right: 1.55 }, dilophosaurus: { ahead: 2.5, back: 3.55, right: 2 } },
  by: 0.45, tall: 0.5, clear: 0.2, level: 0.22, steep: 0.8, fromYou: 0.8,
} as const
/**
 * A hunter keeps its whole length on its own side of wire, gate, pillar and wall, while he is within `metres` (animals/standClear.ts; far-3, 2026-12-23: a raptor stood with its head and
 * shoulders in a jeep; far-4, 2026-12-24: two behind a pen's gate, "their heads come through the wire, the steel gate, the concrete pillar"). No more than `wire` of it past what stands there: a
 * nose against the wire is as it should be (`in`: where it is laid to eat). One that stands or turns gives back for it at `pace`, one that sleeps lies round at `turns` degrees a second, and one that goes its way
 * lies aside, `round` degrees a second at most; one that stands comes round at `comesRound`. The line of its body comes no nearer to another hunter's than `mate`; one that walks (no faster than `walks`) at another's tail goes at `drops` of its pace till there is room. Slower than `goes` it stands or turns about where it is, metres a second (nightBody.ts wantsToLie). Each tick its body comes `share` of what is left nearer to the way it wants to lie. [guess] all.
 */
export const STANDS_CLEAR = { in: 0.2, wire: 0.12, pace: 1.6, turns: 60, round: 420, comesRound: 200, share: 0.21, metres: 70, mate: 0.45, walks: 2.4, drops: 0.35, goes: 0.9 } as const

/** r70, table 3.7: large animals. */
export const LARGE = {
  territoryCells: 5,
  /** Its head so long at one it has shut in, with no step for him to take, it strikes (step.ts `cornered`). Until 2026-12-25, 22:00Z, it struck whoever worked a wheel before it as well. */
  cornersSeconds: 1.8,
  sightCells: 4,
  restWalkCells: 15,
  /** Table 3.5: the stegosaurus swings at anyone within this many cells. */
  tailSwingCells: 1,
  /** Section 5: a loose one wanders its territory at this many world metres a second. */
  wanderSpeed: 1.5,
  /** Section 5: the triceratops lowers its head this long before it charges. */
  chargeWindupSeconds: 1,
  /** [contract J] A charge runs this many world metres past where you stood. */
  chargeOvershootMetres: 8,
  /** [contract J] Seconds a tail swing takes. */
  swingSeconds: 0.6,
  /** The diplodocus' stamp alone (the coordinator's ruling of 2026-12-17 13:15Z: a 24 m animal's feet need the time to be seen coming). */
  stampSeconds: 1.2,
  /** [contract J] A wandering animal picks a new cell of its territory this often. */
  wanderLegSeconds: 12,
  /**
   * R126 (e) (round ten, "what breaks a quiet stretch is seen"): a large animal that has noticed you
   * steps `plantMetres` toward you at `plantSpeed`, then plants (Actor.planted).
   */
  plantMetres: 2,
  plantSpeed: 2.5,
} as const

/** r71, table 3.5: the gallimimus flock. [contract J] It runs when you come this many cells close. */
export const FLOCK = { /** The least open ground it runs for, metres (a night with heights). */ runsMetres: 5, /** So far round from face on to him, radians, it still has an eye on him. */ eye: 1.8,
  fleeCells: 2,
} as const

/**
 * What grazes on a range of his, by night (breach/animals/herd.ts): at the most so many of a herd, all within `round` metres of the first of them and none nearer to another than `apart`. It runs from who comes so near, `low` one who
 * creeps, and from a shot, for `runs` seconds after the last of it, the way that leads off best of `turns` (degrees from straight away), which is to be open for `looks` metres; it goes on as it runs while that is within `keeps` of away.
 * Let be, each goes over to another place of theirs every `grazes` seconds at `pace`, and `listens` is the share of the times that its head is up. [guess] all.
 */
export const HERD = {
  most: 7, round: 26, apart: 6, tries: 60,
  from: { you: 17, low: 8, hunter: 22, shot: 70 },
  runs: 3.5, looks: 6, keeps: 0.35, turns: [0, 25, -25, 50, -50, 75, -75, 95, -95],
  grazes: 70, pace: 1.1, listens: 0.3,
} as const

/** [contract J] A hit lands when an attacker comes this close to you, world metres. */
export const REACH = {
  fodderMetres: 1.2,
  largeMetres: 2.5,
} as const

export const HEADLINE = {
  /** r91: a charge ends when you have been out of its sight this long. */
  loseSightSeconds: 5,
} as const

/**
 * R139 (2026-12-19, the owner): what kills you has been in your view for a second or more. A hit on you
 * or a man lands only if its striker stood in your frame (half `NIGHT_PRINT.fovDegrees` of your line of look,
 * nothing between) for `framedSeconds` of the last `windowSeconds`, or told where it is (`tell`) `tellSeconds`
 * before. The frame clock runs up in the frame and down at `framedSeconds / (windowSeconds - framedSeconds)` out of it.
 */
export const STRIKE_WARNING = {
  framedSeconds: 1,
  windowSeconds: 3,
  tellSeconds: 1.5,
} as const

/**
 * R182 (1), R177, 08 section 10.1 (his side's research, notes/research/fair-attacks.md): an animal that closed unseen does not
 * walk round to stand a second in your view; it turns to you and growls from where it is (the `tell` event, with `seen`),
 * and bites no sooner than `growlUnseenSeconds` after a growl given out of your view, `growlSeenSeconds` after one in it
 * (his side's starts). One bites at a time; after a bite lands no other animal starts in for `restSeconds` (the
 * coordinator's start). `walksIntoView`: true restores the rule before R182 (R139 read strictly with R154: no hit lands
 * unless its striker stood in your frame the last `STRIKE_WARNING.framedSeconds`; an unseen one comes round into it). Under
 * this rule: no bite during what you cannot break off (AnimalTickInput.helpless); a growl from before the last bite is spent;
 * of a pack one is the striker and the rest wait inside your frame's edge (FODDER.peek's place, always); an animal that does
 * not see or hear you goes to where it last did (Actor.sensedAt).
 */
export const ANIMAL_UNSEEN = {
  walksIntoView: false,
  growlUnseenSeconds: 2,
  growlSeenSeconds: 1,
  /**
   * A growl holds this long past the seconds it asks; older (the bite held off), the animal growls again before it bites.
   * Mine. R190 (1): its clock stands still while you are in a refuge; in longer than this, it growls again when you come out.
   */
  growlHoldsSeconds: 4,
  restSeconds: 3,
} as const

/**
 * 05 rule 8: the big one. From the `hearsFromSocket`-th socket on it hears a pulled job's horn `hearMetres` off and
 * comes, calling; it searches where the horn was for `searchSeconds`, then goes home. If it sees you (05 rule 4's
 * sight) it charges: `hitsToTurn` hits turn it home to rest `restSeconds`; otherwise its hit hurts you and it goes home
 * to rest as long, or (hurt) a man steps in and his shot stuns it (05 rule 3, Addendum 15: SAVE.stunSeconds). Rule 11: at the siren it goes to the shelter's door and waits `doorWaitSeconds` there, then
 * wanders home; the sleeping packs near your way home wake (BAND_05.sirenWakes at most) and wait beside it
 * `sirenWokenSeconds`. [sim] notes/design/round-3/synthesis/sim.mjs RULE.big, but `sirenWokenSeconds` [guess].
 */
export const BIG_ONE = {
  hearsFromSocket: 2,
  hearMetres: 200,
  searchSeconds: 45,
  hitsToTurn: 3,
  /**
   * R154: charging and come up on you out of your frame, it runs on to this far ahead of you along your look and comes
   * from there, rather than stand at your back until you turn. Undo: 0 (it stood over you roaring, as at bd493c72).
   */
  cutInMetres: 4,
  restSeconds: 60,
  doorWaitSeconds: 50,
  sirenWokenSeconds: 300,
} as const

/**
 * The coordinating session's rulings R219 and R220 (2026-12-22, reversible; notes/design/round-10/big-one.md): the big one on
 * the map's night. The animal the opening shows is about from the first minute, crosses your way from the second sensor on,
 * and hunts the last walk (src/core/breach/animals/bigOneNight.ts). Before them it stood at its pen's middle all night: a
 * sensor's horn reaches it within `BIG_ONE.hearMetres`, and on compact the sensors stand 300 to 580 m from its pen (30
 * scripted nights and the record of night-step-51: never heard, never seen). Today's night keeps `BIG_ONE` as it is. Every
 * number a [guess], set with tools/play/bigOne.ts. Undo: `on` false (BIG_ONE's horn, as today). Not `as const`, so a tool
 * can turn it for a run (as `QUIET_SENDS`).
 */
export const BIG_ONE_NIGHT = {
  on: true as boolean,
  /**
   * As control comes back it is walking off from its bite: this many metres from the door, on the opening's line or the
   * nearest to it that is open that far (`turnsDegrees` off it), its back to you; it minds you only within `sightMetres`.
   */
  leaves: { metres: 32, turnsDegrees: [0, 20, -20, 40, -40, 60, -60, 80, -80], sightMetres: 6, /** Where the post's yard is walled (an area's heart), it is this far off at most, beyond the wall. */ beyondMetres: 90, /** R446: how far in from the tunnel's door it is, behind the house, where another of his ate the man before it. */ behindMetres: 66 },
  /**
   * About: it keeps this far from you, past the far shapes' reach (FAR_SHAPES.toMetres, 110), until a sensor is done, then
   * nearer; when you come within `tooNear` or leave it `behind` more than that, it walks to another place that far off, by
   * no way that passes within `clearMetres` of you. Until the first sensor that place is not on the side of the first ring
   * you are likely making for (`shunDegrees` either side of it): it walked half a minute ahead of a player going the same way.
   * With one sensor left and you within `lurksMetres` of it, that place is on the walk from it to the gate, `lurks` metres down.
   */
  about: { metres: 125, closerMetres: 95, tooNear: 60, behind: 35, clearMetres: 45, shunDegrees: 70, lurksMetres: 140, lurks: 95 },
  /**
   * From the `fromSensor`-th sensor on but the last, once a sensor: it goes to one side of your way to the nearest sensor
   * left, up to `aside` metres off a point `ahead` metres down it, and as you come within `atMetres` of that point walks
   * across your way there and up to `past` metres beyond (as far as open ground goes; no nearer than the least of each).
   * The point is one you can see from that far down your way; come nearer than `nearest` before it has begun, or stand where
   * it is about to walk (`turnsAside` metres off its line), and it goes another way. It gives a place up when you have not come in `waitSeconds`, and takes another.
   */
  crosses: { fromSensor: 2, ahead: [55, 145], aside: [24, 18, 12], past: [38, 28, 18], atMetres: 42, nearest: 34, turnsAside: 22, waitSeconds: 45, againSeconds: 6 },
  /**
   * After the last sensor: it goes to stand on your way to the town's gate, `ahead` metres down it from you, never within
   * `gateMetres` of the gate; stands `standSeconds`, comes down your way to `shortMetres` short of where it last heard you (a
   * step taken upright or a shot within `hearsMetres`, the last horn, or where it lost you), looks round `lookSeconds`, and
   * begins again from there, or from where it has heard you since: one who creeps by it is not followed, `passes` times at most; then it leaves. With no such place it
   * can be at before you, it comes to where you were from where it is, at `pace.cuts` while that is over `farMetres` off.
   */
  /**
   * R335 (the coordinating session's, 2026-12-23), on the one night in place of `hunts`: the last walk is its. As the last sensor goes dumb it calls, and goes to stand
   * `ahead` metres down your way out from where you will come up, never within `gateMetres` of the gate; it calls again as you come up, and comes down that way to meet
   * you, slowly, standing to listen `listenSeconds` every `legMetres`; to `shortMetres` short of where it heard you or, having heard nothing, of where you are; looks round; goes back to stand ahead
   * of you again; and so on until you are out, it has been driven off, or it has had its bite. It hears a step at `walkMetres`, a run at `runMetres`, a shot or a lid at `shotMetres`. One who lies still beside
   * the way it goes past. `warms`: places of the way out worked out a tick, from the last zone but one on.
   */
  last: { ahead: [45, 95], gateMetres: 24, standSeconds: 3, legMetres: 17, listenSeconds: 2.2, shortMetres: 11, lookSeconds: 5, walkMetres: 16, runMetres: 55, shotMetres: 120, clearMetres: 26, warms: 2500 },
  hunts: { ahead: [50, 120], hearsMetres: 80, gateMetres: 40, standSeconds: 3, shortMetres: 14, farMetres: 70, lookSeconds: 6, passes: 5 },
  /** Its pace on each errand, metres a second (you walk at 3 and sprint at 6), and the most it charges at, whatever its kind: the tyrannosaur's own. */
  pace: { leaves: 4, about: 4, waits: 5, crosses: 3.2, cuts: 5, comes: 2.8, strikes: 5 },
  /** R389: he waits at its own pen: nearer than `walks` to its place there it walks to it; else it is set down so far beyond it (`from`), no nearer to him than `unseen`. It stands and looks at him so long, and leaves off once he is nearer to it than `nearest`. */
  home: { walks: 70, unseen: 44, from: [26, 30, 22, 36], nearest: 16, stands: 11 },
  /** Passing and not hunting (until the last sensor) it sees you only this near, light or dark; half as far crouched. */
  passingSightMetres: 14,
  /**
   * Hunting, it sees you as every hunter does (HUNTER_SIGHT), but the light is the picture's: within this of a lamp that
   * burns (its pool on the ground), not anywhere in a walk's cell, so black grass beside a dark path hides you.
   */
  lampMetres: 12,
  /**
   * It sees you: it stops, turns to you and roars for `seconds` before it runs (today's runs at once, and walking toward it
   * you had 2.3 s from its first sight of you to its bite). Out of its sight `losesSeconds` meanwhile, or `runsOnSeconds`
   * once it runs, it has lost you: behind something, or farther off than a hunter sees in the light you stand in
   * (HUNTER_SIGHT; crouching no longer hides you from it).
   */
  rears: { seconds: 2.5, losesSeconds: 1, runsOnSeconds: 3 },
  /** Having lost you, it looks round where it lost you this long (`BIG_ONE.searchSeconds` on today's night). */
  lostSeconds: 6,
  /** Its feet are heard this far off, twice as far as you see in the fog (FOOTFALLS' 40 on today's night). */
  stepsHeardMetres: 60,
  /** Within this of you it is something near: your hands take the gun up, the quiet's clock and a hurt's mending stand still. */
  nearMetres: 40,
}

/**
 * R43, R54: the truce. A loud act makes every animal within `cells` of it (straight line, cell
 * centres, through walls: it is heard) hostile for `seconds`; a pack goes as one. With no new cause
 * in that time it goes back to ignoring you. A shot carries 3 cells, as far as fodder noticed a shot
 * before the truce (table 3.7). R61 (amends R19 and R54): a relay's hold carries as far as a shot, and
 * its own packs wake through a warning (`wakeWarnSeconds`, R73: for every loud act, one pack). (Round three carried it 6 cells, waking
 * the packs of the relays near by: every relay was a fight with three or four packs.)
 */
export const TRUCE = {
  /** R89: a truce pack (LevelPack.truce) that notices you looks at you this long, as the opening's pair does (CHOMP.lookSeconds), and eats on. */
  lookSeconds: 1.6,
  noise: {
    /** 05 rule 5, section 7's table: a shot is heard 48 m off (2 cells; 3 as built). [sim] */
    shot: { cells: 2, seconds: 30 },
    sprint: { cells: 1.5, seconds: 20 },
    relay: { cells: 3, seconds: 45 },
  },
  /**
   * R61, R73 (2026-12-17): one act wakes one thing, with its warning first. Of the hunters that hear a
   * loud act (HUNTER_SIGHT.hunters: no small one, R72, and no plant-eater, which only hurts what
   * blunders into it), the nearest pack or loose tyrannosaurus goes to `warning` and turns
   * hostile this many seconds later; the rest sleep. While one that hears it is already awake, the act
   * wakes nobody new and keeps the hostile ones hostile; a pack you hit comes at once. (R61 woke a
   * relay's own packs this way and every other pack within reach at once: one shot at seed 5's
   * careful relay (18,14) woke four packs and made a 79.6-minute run.)
   */
  wakeWarnSeconds: 4,
  /**
   * 05 rule 5: "A shot wakes the nearest sleeping pack in earshot. Stand, and it comes now; walk on, and it waits
   * where the shot was." The pack a shot wakes comes to where it was fired from; when its warning runs out it
   * comes for you if you stand within this many metres of that spot, and otherwise waits there. [guess]
   */
  standMetres: 12,
  /**
   * 05 rule 4: "Stay longer and the truce breaks: every pack in earshot comes": a pack that turns on you by its
   * own sight brings every pack with a hunter this near you. Section 7's table: 48 m. [sim]
   */
  breakMetres: 48,
  /**
   * Round ten, stranger H (the coordinator, 12:46Z: "the first loud act near a pack that is leaving you
   * alone is answered by a warning that can be heeded ... it comes only if you keep on, every time until
   * the player has a rifle"): unarmed, a loud act's warning runs `wakeWarnSeconds` and lapses; it turns
   * only on another loud act heard after `heedSeconds` of it (time to hear the hiss and stop; no less
   * than `warnBeforeAttackSeconds`, R81's warning, and less than `wakeWarnSeconds`).
   */
  heedSeconds: 3,
  /** R54: an ignoring large animal still hurts what blunders into it, within this many world metres. */
  blunderMetres: 6,
  /**
   * R81 (2026-12-17): nothing kills you without having warned you. Every animal shows its warning (the
   * pose, the hiss, the eyes) for at least this many seconds before it turns hostile, whatever turned
   * it: its sight, a loud act, a shot, the companion's break, or you on its ground. Only the dome-breaker
   * (the headline's strike, heard coming by its call) is exempt.
   */
  warnBeforeAttackSeconds: 3,
  /**
   * R81: a large animal you blunder up to (within `blunderMetres` on its ground, or into a held one's
   * pen) warns first; still there when the warning is done, it is hostile this long and attacks.
   */
  groundHostileSeconds: 10,
} as const

/**
 * R87 (2026-12-17): a relay is loud when it comes on, not while you hold it. The packs that hear it (of
 * the hunters within `TRUCE.noise.relay.cells`: every pack feeding at the relay, and the nearest other
 * group, R73) go to `warning` and come to the relay, to the noise and not to you (mode `search`): they
 * walk there and search round it `circleMetres` out for about `seconds` (the timer
 * also gives the walk there `travelSlack` times its straight line), then go back to their food. One
 * that sees you finds you by its own sight clock (R59), its warning first (R81).
 */
export const RELAY_SEARCH = {
  seconds: 20,
  circleMetres: 4,
  travelSlack: 1.5,
  /** How fast a searching pack goes round the relay, degrees a second. */
  turnDegreesPerSecond: 24,
} as const

/**
 * Round twenty-one (cut.seed4, the big one wedged between a gate's leaf, a trunk and a relay's case): when something
 * stands between an animal and where it walks, it finds its way over the level's nav cells in the square
 * `localMetres` round its next goal (the goal itself, or the next site cell's middle on a longer way), looking
 * `lookaheadCells` down it for the farthest point it can walk straight to. A goal it cannot get to (inside something
 * solid, or behind a fence with no way round in the square) is walked to the nearest point of the square it can get to.
 * The newest `memoMax` fields are kept a level.
 */
export const ANIMAL_WAY = {
  localMetres: 40,
  /** On a night with heights the square is this wide each way, and past it a body goes by the whole park's field: never by the middles of site cells (step.ts walkPoint). */
  wideMetres: 60,
  lookaheadCells: 6,
  memoMax: 64,
} as const

/**
 * R59: sneaking is by sight. A hunter that can see you (line of sight, within its sight range) runs
 * a clock: at `warnSeconds` it is `warning` (it looks up, turns to face you, shadows you from its
 * ground, no farther than `tetherMetres` from where it fed, and hisses), at `hostileSeconds` it is
 * `hostile` and comes, and stays hostile for `hostileForSeconds` after it last saw you. Out of its
 * sight or range the clock runs back at `backRate`. Its range is `darkMetres` in the dark, half of
 * that while you crouch, and `litMetres` while you stand in a powered lamp's light (a relay's lamps,
 * R57) or sprint. The small ones (compies, gallimimus) and the plant-eaters never hunt by sight: a
 * quiet player passes them, as R43 has it. Dark sight is the screen's clear sight (VISION.blurMetres
 * 18): what you see clearly sees you. (Tried 12 m: a careless walker cut the walk's corner 17 m from
 * a pack and was never seen, so nothing taught the danger. Tried hostile at 4 s with the warned pack
 * shadowing 6 m out from its food: a player backing off at a walk over meadow could not leave its
 * range in the 2.5 s between the marks, so a warning was a death sentence.)
 */
export const HUNTER_SIGHT = {
  hunters: ['velociraptor', 'dilophosaurus', 'tyrannosaurus'],
  darkMetres: 18,
  crouchShare: 0.5,
  litMetres: 36,
  warnSeconds: 1.5,
  hostileSeconds: 5,
  backRate: 1,
  hostileForSeconds: 30,
  tetherMetres: 2,
} as const

/**
 * R72 (2026-12-17): the small ones never hunt you for noise, and as a rule take no notice of you:
 * compies and gallimimus are never made hostile by a shot, a sprint or a relay.
 * Every small one within a loud act's reach that is not already hostile scatters from it: it runs
 * straight away from where the act was for `scatterSeconds`, then goes back to its food. They turn on
 * you only when the truce breaks through the companion (R55, R62).
 */
export const SMALL = {
  kinds: ['compy', 'gallimimus'],
  scatterSeconds: 4,
} as const


/**
 * lane/pack, 2026-12-19: the second fight (notes/design/round-6/pack.md; 07 rule 18 and section 12; the owner: to wound
 * is a way to play in its own right, not only for want of rounds: a wounded hunter soon draws back; hunters shun a fight
 * and choose the weak). Chosen only at the test door (BreachState.fight). Every number a [guess].
 * A round that meets a raptor or dilophosaurus pair's animal before its leap wounds it (Actor.damaged); in the leap, or on
 * one already wounded, it kills. Either way its pair runs `runSeconds`, and with it every pair awake to you within
 * `witnessMetres` (`witnessesTurn`); then each keeps `keepMetres` from you (the wounded `keepHurtMetres`), `keepDegrees`
 * off your look (inside the frame's half of `NIGHT_PRINT.fovDegrees`), `fanMetres` apart, and walks with you, the wounded at
 * `hurtPace` of its speed. On easy prey (the rifle empty, or you hurt, or hit within `hitSeconds`) every follower with you
 * in its line of sight within `riseMetres` rises: R81's warning for `TRUCE.warnBeforeAttackSeconds`, then it comes as a
 * whole pair comes (R154, R139). Undo: the fight not chosen.
 */
export const WOUND = {
  runSeconds: 3,
  /**
   * Actors' ask, 2026-12-19 16:42Z (the drawing held the wounded one buckled where the round met it while the rules already
   * ran it, so it slid about 2 m to catch up): the wounded one stands this long before its run, Astra's `struck` clip of
   * 14 frames. Its mate runs at once. Undo: 0.
   */
  staggerSeconds: 0.47,
  keepMetres: 16,
  keepHurtMetres: 24,
  keepDegrees: 20,
  fanMetres: 2.5,
  hurtPace: 0.6,
  riseMetres: 48,
  hitSeconds: 1,
  /** Easy prey while you are hurt, until you mend (true), or only in the `hitSeconds` after a hit (false: 07 rule 18's "when the player is hit"). */
  risesWhileHurt: false,
  /**
   * Which pairs awake to you within `witnessMetres` turn with the pair a round meets: 'all' of them (07 rule 18, R162), or
   * R169 (2), 2026-12-19, only one you could see turn ('seen': inside the frame's half of `NIGHT_PRINT.fovDegrees`, within
   * the night's sight `NIGHT_PRINT.far` and nothing between, at the shot), or 'none'. R169: "A pair that turned 48 m away in
   * the dark was not seen turning, and the player cannot know why six pairs walk with them." Undo: 'all'.
   */
  witnessesTurn: 'seen' as 'all' | 'seen' | 'none',
  witnessMetres: 48,
  /**
   * R169 (2), 2026-12-19: no more than this many pairs walk with you at once (turned and not given you up; a mate crying for
   * a kill counts and is never sent). One more, and the farthest of those keeping their distance goes home as a pair that
   * gives you up goes (it stands facing you `TRUCE.warnBeforeAttackSeconds`, turns, its eyes out, walks to its food), and
   * stays there, out of the fight, until a round turns it again. R169 starts it at 3 and the lane sets it. Measured (round
   * five, notes/design/round-6/pack-table.md; the first-timer, 60 nights, at `woundRoundsPerFight` 1.06): nights lost 0.37
   * with no cap, 0.32 at 3, 0.28 at 2, 0.20 at 1; men 1.43, 1.33, 1.32, 1.10. No cap reaches R169's 0.10 alone; 1 does the
   * most toward it, and it is the one a player can count. Undo: Infinity.
   */
  followersMost: 1 as number,
  /**
   * Actors' ask, 2026-12-19 20:35Z (a pair that gave you up went at its run, 7 m/s, out of the frame in about 2 s, and read
   * as "they ran" or "they vanished", not "they left"): going (`gone`) it stands while it turns from you, the view's turn
   * (actors' TURNED_READ.leave.turnSeconds), then walks home at your walk (`PLAYER.walk`; the wounded at `hurtPace` of it).
   * Undo: 0, and its own pace.
   */
  goneTurnSeconds: 0.9,
  /**
   * R162 (1), 2026-12-19: a round that kills a pair hunter (in its leap, or a second round on a wounded one) ends its pair's
   * caution: its mate does not run or follow; it goes where you see it, stands a second in your frame (STRIKE_WARNING's
   * `framedSeconds`) and cries, shows R81's warning and comes, whatever the rifle holds. Undo: false (the mate runs).
   */
  mateAvenges: true,
  /**
   * lane/pack's ruling, 2026-12-19 (the coordinator asked it of the numbers): a kill in the leap, where you only defended
   * yourself, is not avenged; its mate runs as before. Measured (notes/design/round-6/pack-table.md, R162's table): avenged,
   * the leap brought the mate on the first-timer 0.27 times a night and on the slow player 0.47, all of it on players who
   * chose no kill, for 0.07 and 0.16 more hurts a night; not avenged, the mate comes only after a kill you chose (a second
   * round), so what a kill costs reads as yours. Undo: true (R162 (1) as written).
   */
  avengesLeap: false,
  /**
   * R162 (2), 2026-12-19: a follower has teeth only where it was seen or heard: it may rise only if it stood in your frame
   * (R139's `inFrame`) within `seenMetres`, or its pair made a sound (ran, began to follow, cried), in the last `seenSeconds`;
   * otherwise it keeps walking to its place at the frame's edge until it is seen there. 5 s: longer than R139's 3 s
   * window, so a follower in view as the last round went need not show itself again; short enough that one last seen
   * before you turned and walked on must come round into the frame first. `seenMetres`: the farthest a follower keeps
   * (`keepHurtMetres`) and a metre; look draws the eyes to read at 16 to 24 m.
   */
  seenSeconds: 5,
  seenMetres: 25,
  /**
   * A follower already in your frame stands where it is while it is within this of its distance (`keepMetres`, the wounded
   * `keepHurtMetres`), so you can turn your sight onto it; out of the frame or the distance, it walks to its place again.
   * Found in the browser: without it a follower kept 20 degrees off your look however you turned, and could not be aimed at.
   */
  keepSlackMetres: 3,
  /**
   * R167 (1), 2026-12-19: "prey behind a shut door is not easy, and an animal that wants easy prey stops asking". A following
   * pair whose comings in a station's door refused `refusedComings` times running gives you up for `givesUpSeconds`: it
   * stands where it is facing you until it has stood a second in your frame (STRIKE_WARNING's `framedSeconds`) or you are out
   * of its sight, then turns, its eyes out, and walks back to its food; after it, it is a follower again and rises only as
   * any follower may. A mate crying for a kill is refused by nothing (R162 (1)). R167 started it near 45 s, to be set from
   * the walk from a station to the next job or the way out on the three test parks. Measured (round four,
   * notes/design/round-6/pack-table.md): from where a pair gave the bot up to its next job or the way out, whichever is
   * nearer, a walk of 35 s (a quarter), 62 s (half), 67 s (three quarters), 101 s (nine in ten), over 37 give-ups on 60
   * nights; 45 s covers 15 of the 37 walks, 60 s 17, 90 s 30. The first-timer's nights lost under the second fight: 0.23
   * at 45, 0.20 at 60, 0.17 at 90 (0.23 before R167), its hurts 1.47, 1.40 and 1.27, so the empty rifle still costs
   * (R167 (3): over one hurt a night, the time is not shortened). Undo: `givesUpSeconds` 0.
   */
  refusedComings: 2,
  givesUpSeconds: 90,
} as const

/**
 * Round twenty (look's 14:57Z; stranger U's hurt #1, notes/play/first-half-u/frames/297.jpg: "a dilophosaur half behind a
 * lamp post, no red glow"; R139: what the player does not see does not count): an animal whose centre a post hides from
 * your eye is not in your frame (src/core/breach/cover.ts). `postMetres`: the post's shaft as drawn
 * (src/assets/looks/brochure/assets/prop.lamp.ts, 0.123 m at the shaft's foot), the half-width of the line it hides.
 */
export const COVER = {
  postMetres: 0.12,
} as const

/**
 * Round twenty (07 section 12: "The three with the most count lead; the first is 05's big one, the other two patrol between
 * their pens and the jobs"): a patrolling leader walks its beat (LevelAnimal.patrol) at LARGE.wanderSpeed, one point of
 * it each `legSeconds`, standing there when it arrives early, and wanders its own ground near each as it would. [guess]
 */
export const LEADER_PATROL = {
  legSeconds: 75,
  /** The jobs on its beat besides its pen: the nearest ones. */
  jobs: 2,
} as const
