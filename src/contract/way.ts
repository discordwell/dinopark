/**
 * The map's night (R173 to R175; notes/design/08-finding-your-way-out.md sections 2 to 4), built beside today's behind
 * one field, `BreachState.way`, as the second fight is behind `fight`. The owner, 2026-12-19: "we do not want a guiding
 * arrow. It should indicate that you need to look at the map. In order to figure out where to go and the game does not
 * pause while you look at the map." Set only by the test door's `&way=map` (`withWay`, src/core/breach/mapNight.ts);
 * absent, the night is today's to the hash.
 *
 * This file is the contract the other lanes build on: the rules' state (`MapNight`), the level's things (`WayLevel`),
 * what the view carries (`MapNightView`, `WayView`, `CheckpointView`) and the events for sound (`WayEvent`). Every
 * number named here lives in src/core/data/mapNight.ts.
 */
import type { Vec2 } from '../core/geom/vec2.ts'
import type { ActorId, MemberId, RelayId, SiteCell, Tick } from './ids.ts'
import type { PrintedRoad, Goal } from './journey.ts'
import type { LandHarm } from './land.ts'
import type { IslePaper } from './paper.ts'
import type { WayIn } from '../core/data/waysIn.ts'

/** The night's way of finding the way out. 'map': the held map's night; absent: today's (the lead, the marks, the sign). */
export type Way = 'map'

// ---------------------------------------------------------------- the level (laid by withWay, never by the generator)

/**
 * What the map's night adds to the level, from the park at the cut (`BreachLevel.way`). Absent on today's night, so the
 * level of today's night is unchanged.
 */
export interface WayLevel {
  /**
   * R175 (1): the guard checkpoint where the tunnel comes out (today's door, where the dead guard held the rifle and the
   * map lay at your feet). `desk`: where its booth stands (base centre), world metres, and `facing` the way its +Z looks
   * (as PlayerState.yaw: the tunnel's way out, `level.opening.outward`); the pistol on its shelf, the map on its pinboard.
   * A named thing (it settles the circle, `named`). `back`: where control comes back when the scene has played, and the
   * way you then face (`backAtTheCheckpoint`); null leaves you where you stood, looking where you looked (CHECKPOINT.back null).
   */
  readonly checkpoint: { readonly desk: Vec2; readonly facing: number; readonly back: { readonly at: Vec2; readonly yaw: number } | null }
  /**
   * R178 (1): the airstrip, one of the two rings: today's helicopter pad (the strongpoint). `at`: the pad's middle;
   * `wrecks`: where each wrecked helicopter lies on it and which way its nose (+Z) points (yaw, as PlayerState.yaw); `radio`: where the radio
   * stands, outside the shelter's door, answering use (PLAYER.useRangeMetres). The wrecks are found on coming in sight of
   * `at` (MAP_LIE.findMetres). The shelter's door stays shut all night: nothing ends here. Named `airfield` in code (the
   * ring kind too): `airstrip` is the island's word, and src/game/island/islandPlainAddress.test.ts keeps it out of what
   * the plain page ships.
   */
  readonly airfield: { readonly cell: SiteCell; readonly at: Vec2; readonly wrecks: readonly { readonly at: Vec2; readonly yaw: number }[]; readonly radio: Vec2; /** The thicket about the radio gives way to it (breach/radioPlace.ts). */ readonly bare?: true; /** Why nobody comes: what flies out there met them (an island with the cliffs, R275); absent, the storm. */ readonly met?: true }
  /**
   * R178: the town, the other ring: the guests' way in, outside the visitor center's door, where the town's gate stands
   * across the road (`gate`: its middle, and the yaw its face looks into the park). Locked down from the start; found on
   * coming in sight of it; opened by the last sensor (today's jobs). The night ends when you reach it open
   * (MAP_LIE.gateReachMetres).
   */
  readonly town: { readonly cell: SiteCell; readonly at: Vec2; readonly gate: { readonly at: Vec2; readonly yaw: number } }
  /**
   * 08 section 2.3, "A sign settles it": the things whose name is on the map. Standing within BEARINGS.signMetres of
   * one makes the circle and the fan tight the moment the map is up. On today's parks: each station, each pen's gate,
   * the checkpoint, the airstrip and the town's gate.
   */
  readonly named: readonly { readonly kind: 'station' | 'penGate' | 'checkpoint' | 'airfield' | 'town' | 'sensor'; readonly at: Vec2; readonly job?: RelayId }[]
  /**
   * R194 (ruling A, PLACE_SIGNS): where each place the map names has its name: the airfield's sign on its apron, facing
   * the way you come (`yaw`, as PlayerState.yaw, the way its face looks); the town's on its gate, facing the park. R202
   * (ruling I): each sensor the gate waits for (`job`, a job of `level.doorRelays`) has its sign at its box, over the
   * thing E works, facing the box's front. The paper rings each place here. Absent: no names (PLACE_SIGNS.names null).
   */
  readonly signs?: readonly WaySign[]
  /**
   * Addendum 30 (2) (src/core/breach/wayApproach.ts `mendApproaches`): the bays of a ground's fence in which the cut built
   * a gate so that no place the night sends you to is reached only round the back from the side the map's straight line
   * brings you: each the bay's collider id as it stood (now `groundFence:<ground>:gate:<outside cell>:a|b`, the gate's two
   * leaves in `geometry.colliders`) and the gate's middle (world metres). Absent: none needed.
   */
  readonly opened?: readonly { readonly id: string; readonly at: Vec2 }[]
  /**
   * R182 (5), the brief's step 3: walk cells whose lamp the cut leaves burning all night on no job's power, so that from
   * every point of the walk a burning lamp is in view as the night starts (src/core/breach/wayLamps.ts). Absent: none needed.
   */
  readonly lamps?: readonly SiteCell[]
  /**
   * R214 (src/core/breach/gateWay.ts `clearTheGatesWay`): the viewing platforms the map's night does not build, each one
   * that stood in the town gate's way (its gap and TOWN_GATE.way's metres before and behind it). Absent: none.
   */
  readonly cleared?: readonly number[]
}

/** A place's name where it stands (WayLevel.signs): a board on two posts (the airfield's, each sensor's) or the town's gate's lintel. */
export interface WaySign {
  readonly place: 'airfield' | 'town' | 'sensor'
  /** Its words, where they are not the place's own (PLACE_SIGNS.names): the gate of an area on the journey leads to a road, not to the town (R339). */
  readonly name?: string
  readonly at: Vec2
  /** The way its front face looks, as PlayerState.yaw. */
  readonly yaw: number
  /** A sensor's job. */
  readonly job?: RelayId
  /** Map night round five (PLACE_SIGNS.board): the airfield's sign on a sensor's mast within besideMetres, its box over the sensor's; a sensor's within besideMetres of the town's gate, its box high. */
  readonly beside?: true
}

// ---------------------------------------------------------------- the rules' state (BreachState.mapNight)

/**
 * 08 section 2.3: how sure the character is of where they are and which way they face. Both loosen with the map down
 * (by metres walked and quarter turns; four times as fast on a run, or for a while after a hit or a grab) and tighten
 * with it up (to BEARINGS' tightest, walking or standing). The truth lies inside both and not at their middles (R174),
 * and where is carried from raise to raise (R198, ruling E): it wanders only as they grow with the map down, never at a
 * raise (src/core/breach/mapNight.ts `stepBearings`, `drawnBearings`).
 */
export interface Bearings {
  /** The pencil circle's radius, world metres: "I'm approximately here." */
  readonly circleMetres: number
  /** The fan's half angle, degrees: the true facing is inside it. */
  readonly fanDegrees: number
  /**
   * The circle's middle stands off the true place by `share` of its radius (BEARINGS.truthLeast to truthMost), toward
   * `angle` (radians in the ground plane: +x at 0, +z at a quarter turn).
   */
  readonly off: { readonly share: number; readonly angle: number }
  /** The fan's middle line stands off the true facing by `turn` of its half angle (signed, as yaw turns; its size BEARINGS.truthLeast to truthMost). */
  readonly turn: number
  /** A hit or a grab shook you: until this tick everything loosens at BEARINGS.shakenRate. Absent: steady. */
  readonly shakenUntil?: Tick
}

/** The weapon in your hands under the map's night. Today's night has the rifle only (no field). */
export type Gun = 'pistol' | 'rifle'

/**
 * R175 (3), R178: one ring on the map, pencil, as the character draws it. `airstrip` and `town`: the two at the start
 * (the lie); `job`: each of today's jobs, ringed all at once at the lockdown's moment (the stand-ins for his "sensors
 * that are holding the lockdown"), in no order. `crossed`: the airstrip once its wrecks are found, a job once pulled.
 * The town's ring is never crossed: it is the way out, locked until the last job.
 */
export interface Ring {
  readonly kind: 'airfield' | 'town' | 'job'
  readonly cell: SiteCell
  /** The job, for a job's ring. */
  readonly job?: RelayId
  readonly crossed: boolean
  /** The tick it was drawn (or crossed, the later): the screen draws the pencil going on from here. */
  readonly since: Tick
}

/** The map's night's own state, beside the rest of BreachState. Present exactly when `BreachState.way` is 'map'. */
export interface MapNight {
  readonly bearings: Bearings
  /** The gun in your hands; `BreachState.rounds` are its rounds. */
  readonly gun: Gun
  /**
   * R179 (1): "a rack's rounds are the rifle's, not the pistol's": once a rack has given the rifle, the pistol is
   * holstered with what it held (and the rifle, when the pistol is drawn because the rifle ran dry). R207: the gun in hand
   * empty, the hands change to the other by themselves, if it holds any. Absent: one gun, the pistol.
   */
  readonly holstered?: { readonly gun: Gun; readonly rounds: number }
  readonly rings: readonly Ring[]
  /** R445 (journey/struckOut.ts): the roads off this one that he has struck out on the paper, by their places in RoadLevel.stubs; and the one he has before his eyes, since when. Absent: none. */
  readonly shutRoads?: readonly number[]
  readonly shutSince?: { readonly stub: number; readonly at: Tick }
  /** R445: what an animal has done here that he has struck out on the area's sheet, by its id (`LandLevel.harm`), in the order he saw it; and what he has before his eyes and since when. Absent: nothing. */
  readonly struck?: readonly { readonly id: string; readonly at: Tick }[]
  readonly struckSince?: { readonly id: string; readonly at: Tick }
  /**
   * The first objective turned at each (R195, ruling B, MAP_LIE.seen): a wreck seen or the radio reached; the town's gate
   * seen or reached. The tick. Absent: not yet.
   */
  readonly wrecksFound?: Tick
  readonly gateFound?: Tick
  /** The tick he last told himself at the shut gate what holds it (`gateStill`). */
  readonly gateToldAt?: Tick
  /** R195: the tick from which a wreck, and the town's gate, has stood in view without a break (MAP_LIE.seen); absent while it does not. */
  readonly wreckInViewSince?: Tick
  readonly gateInViewSince?: Tick
  /** R178 (1): the tick the radio last answered a press. Absent: never pressed. */
  readonly radioAt?: Tick
  /**
   * R178 (2), (3): the lockdown's moment, once a night: the character takes in that the way out is the town and that its
   * gate is locked down, and rings the sensors. It comes as the radio's first answer ends (R196): pressed, or the call an
   * untried radio makes MAP_LIE.lockdownAfterSeconds after the wrecks, or on finding the town's gate shut. `at`: where the
   * first objective turned first. Absent: not yet.
   */
  readonly lockdown?: { readonly tick: Tick; readonly at: 'airfield' | 'town' }
  /** The tick the last job was pulled and the gate began to open; open from MAP_LIE.gateOpenSeconds after it. R335, on the one night: the tick its leaves began to part, as you came to it. */
  readonly gateOpens?: Tick
  /** R335, the one night: the tick the last sensor let go of it; it stands shut until you come (TOWN_GATE.comes). */
  readonly gateUnlocked?: Tick
  /**
   * 08 section 2.4: "You can also click to show points of interest": a click (the fire key) with the map up shows or
   * hides the racks with rounds. Kept down and up. Absent: hidden.
   */
  readonly pointsShown?: true
  /** Look's ask of 2026-12-20 01:59Z (each key taught once): the player has clicked with the map up at least once this night. Absent: never. */
  readonly pointsAsked?: true
  /**
   * 08 section 2.1: the tick an objective was new or changed (the rings at the checkpoint, the jobs' rings, the
   * town's gate open). The folded map's prompt shows from here until the map is next raised (`readAt`).
   */
  readonly newAt: Tick
  /** The tick the map was last raised. Absent: never raised. */
  readonly readAt?: Tick
  /** 08 section 2.5: the tick the lesson's line first showed: the first raise after the checkpoint. Absent: not yet. */
  readonly lessonAt?: Tick
  /** The tick of the raise on which his pen's few words by the ring stand once more (LESSON.secondAfter). Absent: not yet. */
  readonly lessonAgainAt?: Tick
  /** The tick the pistol and the map were in your hands and control came back (the checkpoint's end). */
  readonly armedAt?: Tick
  /** 2026-12-23: the tick his line and the map's key were shown the second time, to one who stood lost and had not raised it. Absent: not. */
  readonly asksAgainAt?: Tick
  /** Seconds the map has been up since the checkpoint, in all (for the night's record, `op=played`). */
  readonly upSeconds: number
  /** R438: what he saw of the area from the head of his own coaster. Absent: he has not ridden it here tonight. */
  readonly sighted?: Sighted
}

/** R438 (src/core/breach/fromHigh.ts): where they walked as the sky lit up, world metres; and what was still in each hut in view. */
export interface Sighted {
  readonly at: Tick
  readonly hunters: readonly { readonly at: Vec2; readonly large?: true }[]
  readonly huts: readonly { readonly cell: SiteCell; readonly rounds: boolean; readonly aid: boolean }[]
}

// ---------------------------------------------------------------- the view (for look and actors)

/**
 * R354, 152: about where he is on a road, for the ring on the island's sheet: the gates its arms go between, their lines on the ground, where they part, the place he stands on, and
 * the bearings' doubt about it: the ring's middle `share` of its reach off that place toward `angle` (as drawnBearings), `radius` metres of this ground; which way he faces, as the fan has it.
 */
export interface PenOnRoad {
  readonly from: string
  readonly to: readonly string[]
  readonly lines: readonly (readonly Vec2[])[]
  readonly fork: Vec2 | null
  /** R437: how each arm goes with its printed way (RoadLevel.prints). */
  readonly prints?: readonly (readonly (readonly [ground: number, paper: number])[])[]
  readonly at: Vec2
  readonly radius: number
  /** R434, 616: he stands at something he can name (breach/mapNight.ts `atAPlace`): the ring is drawn in to it, however far off the road it lies. */
  readonly knows?: true
  readonly share: number
  readonly angle: number
  readonly yaw: number
  readonly halfAngle: number
}

/**
 * Under the map's night, what `MapView` carries differently (look). The rest of MapView is as today, but:
 * - `circle` is the bearings circle from the first frame the map is up (no wait, no close-in from R56's 120 m: R56's old
 *   circle becomes this one), in site cells, its centre off the truth;
 * - `facing` is the fan's middle line, not the true facing;
 * - `markers` holds no 'player' marker, `route` and `leads` are empty, `shelter` and `refuge` are absent;
 * - `way` (this) holds the fan, the rings and the points of interest.
 * Drawn on the isometric paper that never turns (R174): the circle and the fan as they would lie on that ground.
 */
export interface MapNightView {
  /** The fan from the circle's centre (site cells): its middle line as a yaw (0 faces north, -z, as MapView.facing) and its half angle in radians. */
  readonly fan: { readonly x: number; readonly y: number; readonly yaw: number; readonly halfAngle: number }
  /**
   * The pencil rings, oldest first, in site cells: each at its sign where it has one (R194, R202: the airfield's, the
   * town's, each sensor's), a job without one at its lever, others at their cell's middle; `crossed` a cross through it;
   * `since` seconds since drawn or crossed. `name`: R194 (ruling A), R202 (ruling I), the place's name, printed on the
   * paper beside the mark as a park's own map prints it (PLACE_SIGNS.names): "Airfield", "Town gate", and "Sensor" by
   * each job's ring; absent on the others. `radius`: R203 (ruling J), how far the ring reaches on the ground to each side
   * of its middle, site cells (PLACE_SIGNS.ringMetres: no wider than sight reaches, so its sign is in sight from inside
   * it); absent: the picture's own size (PLACE_SIGNS.ringMetres null). `hall`: a keepers' hall (R234, R445), marked where he can go down to it
   * (core/paper/hallMarks.ts): it stands at its stair, `way` the area's own, with a small mark at each other hatch, site cells.
   */
  readonly rings: readonly { readonly kind: Ring['kind']; readonly x: number; readonly y: number; readonly crossed: boolean; readonly since: number; readonly name?: string; readonly radius?: number; readonly hall?: { readonly way?: WayIn; readonly hatches: readonly { readonly x: number; readonly y: number }[]; /** A way down that is used up: struck out. */ readonly spent?: { readonly x: number; readonly y: number; readonly way: WayIn } } }[]
  /**
   * The coordinating session's ruling R (2026-12-21, R211): every place the night will ring by name (WayLevel.signs: the
   * airfield, the town's gate, each sensor the gate waits for), its ring drawn yet or not, in the night's order: where it
   * stands (site cells, as `rings`), its name and its ring's reach (`radius`, as `rings`). The picture places each name
   * once for the night against all of them, so no name moves when a ring is drawn; nothing is drawn for a place whose
   * ring is not.
   */
  readonly places: readonly { readonly x: number; readonly y: number; readonly name: string; readonly radius?: number }[]
  /**
   * 08 section 2.4, R179 (3): the points of interest while shown, null while hidden: every weapon station (a station with a
   * rack), at its cell's middle; `emptied` once you have drawn its rack dry. Off until asked for.
   */
  readonly points: readonly { readonly kind: 'rack'; readonly x: number; readonly y: number; readonly emptied: boolean }[] | null
  /** R438: what he saw from the head of his coaster, site cells. Absent: nothing. */
  readonly sighted?: { readonly hunters: readonly { readonly x: number; readonly y: number; readonly large: boolean }[]; readonly huts: readonly { readonly x: number; readonly y: number; readonly rounds: boolean; readonly aid: boolean }[] }
  /** R445: what he has struck out on this sheet (`MapNight.struck`), each since when, seconds: from `a` to `b`, site cells, over a path or along a pen's side; `name`: the pen's, whose animal is not in it. Absent: nothing. */
  readonly struck?: readonly { readonly what: LandHarm['what']; readonly a: { readonly x: number; readonly y: number }; readonly b: { readonly x: number; readonly y: number }; readonly since: number; readonly name?: string }[]
  /** R342, on the journey: the second sheet, the island, with what he has put on it: the halls that have sounded struck out, the place he is in, and the way he has come. `on`: it is the one that comes up, for he is on a road. */
  readonly isle?: { readonly sheet: IslePaper; readonly done: readonly string[]; readonly came: readonly string[]; readonly on: boolean; /** R445: the roads he has struck out. Absent: none. */ readonly shutRoads?: readonly PrintedRoad[]; /** On a road: its arms on the ground, and where his pen has him. */ readonly pen?: PenOnRoad }
  /** 08 section 2.5: the lesson's line and the margin's two drawings show on this raise (R206: never "Press M to bring up the map."). */
  readonly lesson: boolean
  /**
   * R206 (ruling M): control is back from the checkpoint's scene, the map down, and it has not been raised since: his
   * lesson's line and "Press M to bring up the map." (LESSON.line, LESSON.key) show, and the first press of M raises the
   * map. Never while the map is up; on that first raise `lesson` takes over.
   */
  readonly pressM: boolean
  /** MapNight.pointsAsked: the click that shows the points of interest has been used; until then look marks it on the paper. */
  readonly pointsAsked: boolean
  /** Addendum 30 (2): each gate the cut built in a ground's fence (WayLevel.opened), at its middle in site cells: part of the park as built, drawn on the paper as a gate. */
  readonly ways: readonly { readonly x: number; readonly y: number }[]
  /**
   * Look round thirty-two (R199, ruling F's drawing half): the lines that stop a walk as the park was built, each end in
   * site cells (src/core/view/paperBlocks.ts): fences with their gates, glass, buildings' walls, the site's edge, the
   * checkpoint's booth, the town's gate. Pristine: whole as built, whatever the night broke; never the wrecks.
   */
  readonly blocks: readonly { readonly a: { readonly x: number; readonly y: number }; readonly b: { readonly x: number; readonly y: number } }[]
}

/**
 * Under the map's night, what `FirstPersonView` carries (look, actors). Under it these are absent from the frame and must
 * not be drawn: the arrow (the lead), the mark over a job (`jobLights`), the lit way (`litAhead`, and R157's way lamps:
 * every lamp burns as built, none brighter), the corner sign (`HudView.jobs`), the helicopter that flies in and its
 * board (`boarding`), the dead guard who held the rifle and the map at your feet.
 */
export interface WayView {
  /** The checkpoint's booth, base centre (world metres, as the scene's other things), and the way its +Z looks (yaw as PlayerState.yaw: 0 faces north, -z); always standing. */
  readonly checkpoint: { readonly at: { readonly x: number; readonly z: number }; readonly facing: number }
  /** The wrecked helicopters on the pad, each where it lies and its nose's yaw (as PlayerState.yaw). Always in the level; found or not. */
  readonly wrecks: readonly { readonly at: { readonly x: number; readonly z: number }; readonly facing: number }[]
  /** R178 (1): the radio at the airstrip, outside the shelter's shut door (world metres). */
  readonly radio: { readonly x: number; readonly z: number }
  /** The town's gate across the road: `open` 0 locked to 1 open (it opens over MAP_LIE.gateOpenSeconds). */
  readonly gate: { readonly at: { readonly x: number; readonly z: number }; readonly facing: number; readonly open: number }
  /**
   * R222 (GateLeave): out through the gate, the night closing: `seconds` since you passed it; the leaves drawn as they slide
   * shut, `open` 1 in the piers to 0 meeting, and `give` metres pushed toward the town by what hit them; `dark`, the
   * lamps under its lintel out for an instant at a large one's blow. Absent before.
   */
  /** R339: through a gate on the journey, `to` where, its leaves coming together behind you, `open` 1 in the piers to 0. Absent: no. */
  /** 558: the lamp on that gate's pier turns, so many turns since its bell struck first (view/gateWarns.ts). Absent: it is dark. */
  readonly warns?: number
  readonly shutting?: { readonly to: Goal | 'road'; readonly open: number }
  readonly leaving?: { readonly seconds: number; readonly open: number; readonly give: number; readonly dark: boolean; /** R335: his look stays the mouse's; and how far the picture has gone to black, 0 to 1. */ readonly free?: true; readonly fade?: number }
  /**
   * R194 (ruling A): each place's name where it stands (WayLevel.signs): the airfield's sign on its apron, on two posts
   * PLACE_SIGNS.postsApart apart (their colliders are the rules'), its face to the way you come (`facing`, a yaw); the
   * town's name on its gate, facing the park. R202 (ruling I): each sensor's sign at its box, on the same two posts and
   * board as the airfield's, its face to the box's front, the word "Sensor". Read from `readMetres`. The same words the
   * paper prints by the ring. `lit`: its letters lit from within; a sensor's from the lockdown's moment, when the
   * character first says "sensors" and the paper rings them (before it the board stands dark), the others always.
   * `faces`: R203 (ruling J), the way each face that carries the words looks (yaws, as `facing`): a board's four, a
   * quarter turn apart from `facing` (a second board crossing the first at its middle, PLACE_SIGNS.boardFaces); the
   * town's lintel's front and back (PLACE_SIGNS.gateNameBack).
   */
  readonly signs: readonly { readonly place: WaySign['place']; readonly name: string; readonly at: { readonly x: number; readonly z: number }; readonly facing: number; readonly faces: readonly number[]; readonly readMetres: number; readonly lit: boolean; readonly job?: RelayId; readonly beside?: true }[]
  /**
   * R178 (2), R197 (ruling D): the lockdown's moment, for the screen, from its tick for `of` seconds (MAP_LIE.lockdownSeconds,
   * or LOCKDOWN.lineSeconds while there is a line): where it came; the line the character says (`by` 'you': the player's
   * own character, no one else), the coordinating session's DRAFT under the map's night until the owner gives his
   * (LOCKDOWN), or null: wordless, the hands ring the sensors and the folded map's picture shows. It comes as the radio's
   * answer ends, so it never stands beside `answer`. Absent otherwise.
   */
  readonly lockdown?: { readonly at: 'airfield' | 'town'; readonly seconds: number; readonly of: number; readonly line: string | null; readonly by: 'you' }
  /**
   * R178 (1), R196 (ruling C): the radio's answer while it plays, `seconds` of `of` (RADIO.answerSeconds): his line, word
   * for word, never reworded; `by` 'radio', heard from the radio at `from` (world metres) whether you pressed it or it
   * called by itself, so a player who never touched it still knows who spoke. Absent otherwise.
   */
  readonly answer?: { readonly line: string; readonly seconds: number; readonly of: number; readonly by: 'radio'; readonly from: { readonly x: number; readonly z: number } }
  /** 08 section 2.1: the folded map and its key, small, while an objective is new and the map has not been raised since. */
  readonly prompt: boolean
  /** 08 section 2.2 (actors): the map is up: the gun is lowered and does not fire, and you walk and cannot run. */
  readonly lowered: boolean
  /** The gun in your hands (actors draw it; the HUD's brass row counts its rounds, of PISTOL.holds or the rifle's). */
  readonly gun: Gun
  /** R179 (1): the other gun, holstered, and its rounds. Absent: none. */
  readonly holstered?: { readonly gun: Gun; readonly rounds: number }
  /** The checkpoint's scene while it plays; null after. */
  readonly scene: CheckpointView | null
}

/**
 * R175 (1), 08 section 3.2 (actors): the checkpoint's scene, first person, no cut. Control is held from the opening's
 * end for `of` seconds: the hands take the pistol from under the desk at `pistolAt` and the map from the wall at
 * `mapAt` (seconds into the scene), then control returns with both in the hands. Nobody leaves the tunnel without them.
 */
export interface CheckpointView {
  readonly seconds: number
  readonly of: number
  readonly pistolAt: number
  readonly mapAt: number
  /** R271: from `pistolAt`, the seconds the player's own hands load the revolver he has taken up, before they are free for the map. Absent: it is taken up loaded. */
  readonly loads?: number
}

/**
 * R222 (GATE_LEAVE): the way out's last moment, from the tick the town's gate was passed until the night ends: your input is
 * ignored, the rules walk you on and turn you back to the gate as its leaves shut, and nothing can hurt you.
 */
export interface GateLeave {
  readonly since: Tick
  /** You as you passed; `pace` in metres a second. */
  readonly from: { readonly at: Vec2; readonly yaw: number; readonly pitch: number; readonly pace: number }
  /** What was after you as you passed, which hits the shut leaves: the big one, or an animal of a pack. Absent: nothing was. */
  readonly after?: 'headline' | ActorId
  /** R335, the one night: his feet and his eyes stay his own (GATE_LEAVE.free). Absent: he is walked out and turned round. */
  readonly free?: true
  /** Then: when he went on along the road, everything behind him over, and it grew dark. Absent: he has not. */
  readonly goes?: Tick
  /** R355: when the first window of the town below was lit, everything behind him long quiet and he looking that way. Absent: it is dark yet, or there is no town (TownEnd). */
  readonly wakes?: Tick
  /** R355: when his men by its first lamp began to call their names; or, with none of them left, when a door opened. */
  readonly calls?: Tick
  /** R403: when he came among them, their names said. Absent: he has not, or none is left. */
  readonly among?: Tick
  /** R403: when he went on between them down the street, and they with him. */
  readonly on?: Tick
  /** 471: where each of his men stands down there, since they began to call; `goes`: he walks, that way. Absent: where the lamp's light finds them. */
  readonly men?: readonly { readonly member: MemberId; readonly at: Vec2; readonly goes?: Vec2 }[]
}

// ---------------------------------------------------------------- events (for sound)

/**
 * The map's night's events, sent only under it (BreachEvent). The pistol's shot is today's `shot` (its `gun` says
 * which); the gate's and the wrecks' `at` are world metres.
 */
export type WayEvent =
  | { readonly kind: 'mapUp' }
  | { readonly kind: 'mapDown' }
  /** The checkpoint's scene: `begins` as control is taken, `pistol` as the hands take it, `map` as they take the map, `ends` as control returns. */
  | { readonly kind: 'checkpoint'; readonly beat: 'begins' | 'pistol' | 'map' | 'ends' }
  /** The rings changed: drawn at the checkpoint, the sensors' rings at the lockdown, a cross. The pencil's scratch. */
  | { readonly kind: 'rings'; readonly why: 'start' | 'lockdown' | 'crossed' | /** R445: a road an animal has shut, on the island's sheet. */ 'struck' }
  | { readonly kind: 'wrecksFound'; readonly at: Vec2 }
  /** The town's gate found locked down, at `at`. */
  | { readonly kind: 'gateShut'; readonly at: Vec2 }
  /** He stands at it again, it is still shut, and he knows what holds it. */
  | { readonly kind: 'gateStill'; readonly at: Vec2 }
  /** R178 (1): use at the radio: it answers with his line (`why`: 'storm' on a storm night, 'aviary' with an aviary). */
  | { readonly kind: 'radio'; readonly at: Vec2; readonly why: 'storm' | 'aviary' }
  /** R178 (2), (3): the lockdown's moment (MapNight.lockdown); the character's line is the view's (WayView.lockdown). */
  | { readonly kind: 'lockdown'; readonly at: 'airfield' | 'town' }
  /** The last job is pulled: the town's gate starts to open, far off at `at`. */
  | { readonly kind: 'gateOpens'; readonly at: Vec2 }
  /** R335: the last sensor has let go of the town's gate, far off; it opens as you come to it (`gateOpens`). */
  | { readonly kind: 'gateUnlocks'; readonly at: Vec2 }
  /** R222: you are out through the town's gate and the night is closing (GateLeave). */
  | { readonly kind: 'gatePassed'; readonly at: Vec2 }
  /** R222: its leaves start to slide shut behind you, and meet. */
  /** 558: the lamp on its pier begins to turn and its bell strikes, before its leaves move, to open or to shut. */
  | { readonly kind: 'gateWarns'; readonly at: Vec2 }
  | { readonly kind: 'gateCloses'; readonly at: Vec2 }
  | { readonly kind: 'gateSlams'; readonly at: Vec2 }
  /** He steps onto the steel in an open gate's road, going out by it. */
  | { readonly kind: 'gateUnder'; readonly at: Vec2 }
  /** R222: what was after you, standing at `from`, hits the shut leaves at `at` from the park's side; `heavy`: one of the large ones. */
  | { readonly kind: 'gateStruck'; readonly at: Vec2; readonly by: 'headline' | ActorId; readonly heavy: boolean; readonly from: Vec2 }
  /** R355, down in the town: the `nth` window's shutters are opened; its first lamp is lit; one of his men there says his name (`lost`: he died for him, and there is his silence); a door opens. */
  | { readonly kind: 'townWindow'; readonly at: Vec2; readonly nth: number }
  | { readonly kind: 'townLamp'; readonly at: Vec2 }
  | { readonly kind: 'townName'; readonly member: MemberId; readonly at: Vec2; readonly lost?: true }
  /** R403: he stands among them: this one says again what he said on the radio, or knocks on the lamp's post as he did on the pipe, or takes the lamp up, or the gun from his hand. */
  | { readonly kind: 'townOwes'; readonly member: MemberId; readonly how: 'says' | 'knocks' | 'lamp' | 'gun'; readonly at: Vec2 }
  | { readonly kind: 'townDoor'; readonly at: Vec2 }
  /**
   * 08 section 3.3, R179 (the owner, 23:10Z: "you have to find a rifle at a weapon station"): the rack gave the rifle with
   * `rounds` (the rack's, not the pistol's); the pistol is holstered with what it held.
   */
  | { readonly kind: 'rifleTaken'; readonly rounds: number }
  /** R207: the gun in hand was empty and the hands drew the other (`gun`) by themselves, holding `rounds`; at a rack, the rifle drawn to take its rounds. */
  | { readonly kind: 'drawn'; readonly gun: Gun; readonly rounds: number }
  /** The click with the map up: points of interest shown or hidden. */
  | { readonly kind: 'points'; readonly shown: boolean }
