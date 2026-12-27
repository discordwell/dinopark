/**
 * The telescope somebody left by a road (R439, 651; core/breach/scope.ts): his eye to it, and what it is turned on. Every number a [guess] that may be turned.
 */
export const SCOPE = {
  /** Metres he reaches it from; how high its eyepiece is over the ground. */
  reach: 1.7,
  high: 1.5,
  /** Seconds till his eye has found the picture in it. */
  finds: 0.45,
  /** Degrees from the middle to the top of each picture and from there to its foot: the smaller the larger. */
  sees: { moon: 3.1, fire: 12, hunter: 11, cloud: 12 },
  /** Of a fire so many metres from the middle of the picture to its edge, and its middle so far over its foot: the flames are some forty high. */
  fire: { half: 46, up: 34 },
  /** A far thing is seen from the first of so many metres on from which nothing stands before it so far off, and from so high over the ground there at the least. */
  past: { metres: [14, 22, 9, 30, 4], clear: 45, high: 1.9 },
  /** The cloud low over the land: how far up, radians. */
  low: 0.07,
  /**
   * One of those that hunt, in plain sight from it: from so near to so far, metres; it is seen as from so many metres before it; it stands with its nose down so many seconds, then its head comes up, and it turns to the glass in so
   * many; and farther than this from there, metres, it is there no more, though it has let him be.
   */
  hunter: { from: 20, to: 130, before: 8.5, lifts: 2.1, turns: 0.55, gone: 25, over: 1.35 },
  /** His hand is not still: how far the picture goes, as a share of what it shows, and how often a second. */
  shakes: { by: 0.022, hz: [1.7, 2.9, 0.41] },
} as const
