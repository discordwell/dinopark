/**
 * R371, 158 (playtest far-5: a tyrannosaurus "on my map, FEAR in every plan I made, and I never met it, never heard it: a little disappointed, a little relieved"): the largest hunter of an area he comes
 * to by road is about all night well off him (BIG_ONE_NIGHT); once in each such area he knows that it is near, each time another way (breach/felt.ts). None of it turns his head, and none is a
 * hunt. Seconds and metres; every number a [guess].
 */
export type FeltWay =
  /** The ground: a tread, and another, each harder; the lamps by him give with every one; then nothing; and one more. */
  | 'treads'
  /** What lives in the grass stops, and the wind; what hunts by him lies down; a long breath; it goes on. */
  | 'hush'
  /** Its whole height, across his way to where he goes, and the trees it goes by shake. */
  | 'crosses'
  /** It could not be shown to him: it calls, and nothing answers. */
  | 'calls'

export const FELT = {
  /** Not before he has been so long in the area, nor within `againSeconds` of having come up from below. */
  firstSeconds: 45,
  againSeconds: 8,
  /** It is about so far from him, and nothing else is awake to him within `clearMetres`. */
  metres: [30, 190],
  clearMetres: 34,
  treads: { at: [0, 2, 3.8, 5.4, 6.8, 11.2] as readonly number[], loud: [0.42, 0.55, 0.7, 0.86, 1, 0.6] as readonly number[], /** Heard as from so far off, the way it is. */ from: 15, dips: 0.085, dipSeconds: 0.5, lamps: { metres: 60, seconds: 0.16 } },
  hush: { seconds: 11, breathAt: 5.6, breathFrom: 13, lies: 70, treadAt: 9.6 },
  /** Who goes by before him, once in a night (journey/goesBy.ts): the first of these that lives in an area he comes to by road. The others that are large by night only swing a tail, and those that hunt in pairs are no height against the sky. */
  goesBy: ['tyrannosaurus', 'triceratops'],
  /** So long after it was first looked for a place to cross his way, it calls instead: he has been down by then and is on his way back to the gate (260 till 2026-12-28, most of which he was below). */
  crossSeconds: 480,
  /** While it crosses the rain thins and the air opens, `share` of what one sees from over the mist (NIGHT_PRINT.overMetres): it goes by at 25 to 40 m, and at 26 the air had taken it. In over `seconds`, and shut again over its last `metres`. */
  opens: { share: 1, seconds: 2.5, metres: 12 },
  /**
   * Where it can be shown (animals/bigShown.ts). A body is seen to `shut` metres, and with the air opened for it to `open`. It begins its walk `begins` metres from him, at least `ahead` of them the way he
   * looks, and walks `metres` across to a place `over` metres to the other side of his way and so much `deeper` or less; it is never nearer than `nearest`, stand he or walk on. It is in his `picture` (radians
   * to either side of its middle), from its `legs` to its `head` (metres over its feet), for `least` seconds if he stands and if he walks on, or it does not go: a second as far off as the first of its `clear` counts whole, as far as the last not at all; looked at `every` so often, no tree's crown and no bridge before it; the sky behind all of it, at its `shoulders`, is
   * worth `sky` seconds more; a line worth `enough` is taken at once.
   */
  shown: {
    /** Looked for from so many seconds after he has come into the area, for there he stands in the open and looks; a hunter that is awake and knows nothing of him keeps so many metres off meanwhile. */
    first: 5, clearMetres: 14,
    /** He has seen it once he has had it before him so many seconds; else it is for another time. */
    seen: 1.5, /** Before him is wider than where it is best shown (`picture`): all of what he sees, radians to either side. */ sees: 0.66, /** Turned farther than this from where it stands and from where it goes, he has turned away. */ away: 1.05, /** Held back, it rests so many seconds. */ rests: 14,
    shut: 25, open: 54, begins: [30, 60], ahead: 22, over: [18, 12, 26, 36], deeper: [0, 8, -8, 16, -16, 24], metres: [24, 66], nearest: 18, picture: 0.56, least: [1.6, 2.8], every: 0.8, sky: 2, enough: 6,
    /**
     * How high its legs, its head and its shoulders are over its feet, and its head and its tail so far from its middle, metres; and how far off it is `clear` to him: a triceratops is half as high, and at 43 metres it was a
     * dark spot on the page (2026-12-28).
     */
    bodies: { tyrannosaurus: { legs: 1.9, head: 4.6, shoulders: 3.2, long: 2.8, clear: [36, 47] }, triceratops: { legs: 1.1, head: 2.6, shoulders: 2.4, long: 2.7, clear: [27, 38] } },
    /** A tree's crown, a tall mark: so wide about its middle, from so high over its foot to so high. A bridge's boards and rails: from so far under what one walks on to so far over it. */
    hides: { tree: { wide: 1.7, from: 2.4, to: 7 }, mark: { wide: 1, from: 0, to: 9 }, deck: [-0.6, 1.15] },
    /** Who walks as he sees it walks on for so many seconds, as it is judged, and stands: nobody goes on towards it all the while (and if he does, it goes another way: `turnsAside`). */
    walksOn: 5, /** Or it is shown to him as he will look so many metres down his way. */ then: 9,
    /** Heard so many seconds before it sets out: its tread, twice, `heard` so many seconds in, as loud as `loud` says. */
    lead: 2, heard: [0, 1.15], loud: [0.55, 0.75],
    /** To be before him it is set down, out of his hearing (`unheard` metres) from where to where, by one of these `places`, metres down the way he is on (within `onWay` of it; else straight before him, `straightOn` at most), `waits` metres ahead of and beside it, and stands there `seconds`. */
    unheard: 65, places: [40, 80, 60, 100, 50, 120, 70, 140, 30], onWay: 14, straightOn: 30, waits: { ahead: [40, 34, 46], aside: [-20, 20, -30, 30, -12, 12], seconds: 60 },
    /**
     * Or it is set down there and then where it can set out from: so many metres before him as he looks and to a side, `unseen` metres from him at the least, which is well beyond what the mist lets see of it. (2026-12-28: in ten
     * whole nights he hardly ever came by where it stood as he had been thought to: he hides, waits, looks at his map and goes another way.)
     */
    atOnce: { ahead: [36, 42, 30, 48], aside: [14, -14, 24, -24, 32, -32, 6, -6], unseen: 34, /** So many of them looked at each time. */ looks: 4 },
    /** Standing there within reach of his eyes and not to be shown, it takes some strides one of so many `ways`, so many `metres`. */
    aside: { ways: 12, metres: [13, 22] },
    /** He has come upon it: off it goes, so many metres straight away from him or turned so far from that, radians. */
    off: { metres: [44, 30, 18], turns: [0, 0.35, 0.7, 1.05, 1.4] },
    /** Till then it is about so far from him, and he does not come nearer to it than `passes`. */
    about: 90, passes: 28,
    /**
     * On its line it goes straight, over what is no higher than `over`, through planting `planted` metres high, up and down a `bank` in one pace, as `wide` to each side and as `tall` as it is, looked at
     * `every` so many metres. Its feet are where the ground is on the whole under a body so `long` to either side, and go up and down at `climbs` metres a second; it `turns` so many degrees a second.
     */
    strides: { over: 1.7, planted: 3.4, bank: 2.6, wide: 1.1, tall: 5, every: 0.75, long: 1.2, climbs: 4, turns: 110 },
    /** He has come to stand this near the line it walks: it goes another way; within `again` seconds of having begun, it is shown another time. */
    turnsAside: 16, again: 5,
  },
  /** A tree this near its middle as it walks shakes, for him within `seen`. */
  trees: { metres: 5.5, seen: 80, roll: 0.075, hertz: 1.35 },
} as const
/** An animal that is large enough to be shown so. */
export type GoesBy = (typeof FELT.goesBy)[number]
