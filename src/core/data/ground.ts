/**
 * The one table of what a height does (src/core/ground, `BreachLevel.heights`): what a foot takes in its stride, how tall you
 * are and each kind of hunter is where it has to fit, how a body falls and climbs. Metres and metres a second. Joined from
 * the land's (home/world-land) and the houses' (home/world-levels) on 2026-12-22; [guess] every number. Read only under
 * `BreachLevel.heights`.
 */
export const HEIGHTS = {
  /** What a foot takes in its stride, up or down: a kerb, a stair's tread, a carousel's platform. */
  step: 0.45,
  /**
   * 2026-12-24 (new-2, 1325 to 1327: he heard the stones at a drop, let go, stepped back as he turned, and slid over it all the same: "I had heeded the warning"):
   * the lip of a drop of `from` metres or more holds a walker's foot. Backward and sideways nobody steps over it; ahead it lets go once he has pushed on for
   * `seconds`. Undo: `seconds` 0.
   * R371 (far-5, 2113 s: the key held along a black path, over the rim of a pit, "angry with myself, also with the dark"; it was 0.7 s, and none at a run): his foot finds the edge, he checks and
   * stones go down, and one who only walked on has time to let go. Let go of and pushed `anew` there, he means it, and is over at once; at a run it is `run`. With something after him it is as it was: `flees`, and nothing at a run.
   */
  lip: {
    from: 1.3, seconds: 1.7, run: 0.55, flees: 0.7,
    /**
     * 599 (far-11, 3240: "held by an edge with posts I could not step over, then stepped off it and FELL INTO THE LANE again. Third fall of the night into the same kind of hole"): a careful man let go because something held him,
     * and tried again; it was 0.12 s, and he was over at once. Now such a push has its time as well, short of what holds him the first time; with something after him it is as it was (`anewFlees`).
     */
    anew: 0.6, anewFlees: 0.12,
    /** And as his foot feels for the edge he leans out over it and looks down, so that he sees what it is: within so many seconds, up straight again in as many; the eye goes `out` and `down` so far and tips by `pitch`. */
    peers: { seconds: 0.3, back: 0.4, out: 0.24, down: 0.1, pitch: 0.36 },
    /** So near the place where it was found he still knows of it. */ knows: 1.2,
  },
  /**
   * 2026-12-23: a cut's edge no higher than your waist is got up on, at this pace, and slower on the way: where a ditch or a ramp runs out its wall was half a metre of grass bank you looked
   * over and could not get up (two-4, 133 to 139 and 2831: "Grass banks that look walkable: some are, some are a wall. I never learned which"). Higher, one drops off it and does not climb it.
   */
  clamber: { metres: 0.95, speed: 1.6, pace: 0.4,
    /** 564 (playtest day-6, 2026-12-27: "the low wall with posts that looks like one could climb it", five knocks at a sunk lane's rim, a metre to a metre and a half of it out of a bank): what he looks over he gets up on, leaning on it first
     * as on a case (breach/pastThings.ts); a higher one ends over his eyes, and is a wall. The net counts on none of it. */ looksOver: 1.6 },
  /**
   * What stands about in the dark (breach/pastThings.ts): he gets up on what is no higher than `clamber.metres` after he has leaned on it for `leans` metres of his walk; is led to its end where that
   * is within `roundMetres`; and goes through a gap that leaves him `slim` to each side of his middle, no longer than `throughMetres`, at `pace`.
   */
  past: { /** What stands by itself, no higher than this of its own and its top no higher over his feet than `upTo`, he gets over too: a packing case, a bed on a bank;
    * 447, 452 (2026-12-27; it was 1.25): to his chest, a hedge he sees over and a hotel's desk with them. */ over: 1.42, upTo: 1.75, leans: 0.05,
    /** Aslant at it he slides, and after so many metres of that is up on it as well, unless he goes along it: the share of his step that still goes the way he walks. */ along: 0.4, aslant: 0.87,
    /** From what he stands on that is no higher than this he lets himself down, at this speed: no edge to him, and no fall one hears. */ down: { metres: 1.5, speed: 3 }, roundMetres: 1.5, slim: 0.2, throughMetres: 2.4, pace: 0.55, /** How finely a gap's middle is looked for. */ fine: 0.05 },
  /**
   * 555 (playtest day-6, 2026-12-27: "a wide open doorway from the kitchen into the dining hall that lets nobody through": twelve knocks at a sill he did not see, two hunters by the wall): over the sill of a
   * window without glass, or of a kitchen's hatch, he goes as over a packing case (ground/sills.ts), where there is `low` over it and it is `wide`, and the floor beyond it is no more than `drop` under his:
   * out of no upper floor's window. Where its head is lower than he stands he ducks under it, at `pace` of a crouch.
   */
  sill: { low: 0.95, wide: 0.8, drop: 1.72, pace: 0.8 },
  /** The step, up or down, a scripted player's way counts on: on a slope the ground a hand's breadth lower down makes the lip that much higher. */
  netStep: 0.36,
  /** How tall you are where you have to fit, standing and crouched: a crouch goes through a culvert and under a low deck. */
  you: { stand: 1.72, crouch: 1.15 },
  /**
   * Who fits where: how wide and how tall each is for the ways it takes. A raptor goes in at doors and up a guests' stair and not
   * into a culvert; a dilophosaurus keeps to the open, looks in at the windows and does not go under a low bridge.
   */
  fits: {
    person: { radius: 0.35, tall: 1.15 },
    small: { radius: 0.4, tall: 1.55 },
    big: { radius: 1.05, tall: 2.9 },
  },
  /** The walking net's cell. */
  net: 0.5,
  /** As what an animal moves along a way found by its `fits`: as wide as it is and it is held at every rail's end the way passes, half a cell off the line. */
  moves: 0.15,
  /** You go off an edge at this pace; past `loud` metres of it you are heard landing as a run's footfall is. */
  fall: { speed: 7.5, loud: 1.2, /** And into water from so little (far-4, 114: "I fell off its side into the stream without a sound"). */ wet: 0.4 },
  /** Landed (two-1, 908: a fall "I only knew of from the picture"): the eye goes down by `least` and so much more a metre fallen, `most` at most, within `down` seconds, and comes up by `up`; the look tips by `pitch` with it. */
  lands: { least: 0.12, perMetre: 0.1, most: 0.5, down: 0.09, up: 0.62, pitch: 0.16 },
  /** A hunter takes a cut's edge in one bound, up or down, at this pace, and none higher than `most`; a pen's own wall it does not come up. */
  bound: { speed: 9, most: 4.6 },
  /** Past this far over or under you (feet to feet) nothing bites. */
  bite: 1.3,
  /** Off the ways (grass, mud, water, brush) an animal on its round and a scripted player count a metre as this many. */
  rough: 1.7,
} as const
