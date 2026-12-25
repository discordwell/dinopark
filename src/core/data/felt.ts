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
  /** So long after it was first looked for a place to cross his way, it calls instead. */
  crossSeconds: 260,
  /** While it crosses the rain thins and the air opens, `share` of what one sees from over the mist (NIGHT_PRINT.overMetres): it goes by at 34 to 42 m, and at 33 the air had taken it. In over `seconds`, and shut again over its last `metres`. */
  opens: { share: 0.75, seconds: 2.5, metres: 12 },
  /** A tree this near its middle as it walks shakes, for him within `seen`. */
  trees: { metres: 5.5, seen: 80, roll: 0.075, hertz: 1.35 },
} as const
