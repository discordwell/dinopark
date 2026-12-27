/**
 * Children at play by ear (R439; src/game/sound/playVoices.ts), from close by and very low: about as loud as the hand over ground that takes what it holds, the quietest thing of the day (docs/proof/sound/day.json). Every
 * number a [guess] by the meter, heard by nobody's ear yet: at first the rope was 17 LU under that, and nobody would have heard it.
 */
export const PLAY_SOUND = {
  /** A rope over a bar as the seat comes to one side: from one height to another, in a narrow band. */
  rope: { level: 2.4, hz: [[360, 510], [460, 320]], q: 10, seconds: 0.42, air: 0.7 },
  /** Two or three breaths of a small laugh, going up and falling. */
  laugh: { level: 0.2, hz: [430, 560], bursts: [2, 4], burstSeconds: 0.085, gapSeconds: 0.075, formants: [980, 1720, 3100], q: 5, peak: 2.4 },
  /** Where it is heard: with less than this of the view's half height it begins, metres, and it is whole at so little; how loud the two are then; and the seconds between two laughs. */
  heard: { from: 44, whole: 16, rope: 0.3, laugh: 0.34, every: [5, 12] },
} as const
