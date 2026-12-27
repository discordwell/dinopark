/** Children at play by ear (R439; src/game/sound/playVoices.ts), from close by and very low: every number a [guess], measured by nobody's ear yet. */
export const PLAY_SOUND = {
  /** A rope over a bar as the seat comes to one side: from one height to another, in a narrow band. */
  rope: { level: 0.5, hz: [[360, 510], [460, 320]], q: 10, seconds: 0.42, air: 0.7 },
  /** Two or three breaths of a small laugh, going up and falling. */
  laugh: { level: 0.34, hz: [430, 560], bursts: [2, 4], burstSeconds: 0.085, gapSeconds: 0.075, formants: [980, 1720, 3100], q: 5, peak: 2.4 },
  /** Where it is heard: with less than this of the view's half height it begins, metres, and it is whole at so little; how loud the two are then; and the seconds between two laughs. */
  heard: { from: 44, whole: 16, rope: 0.3, laugh: 0.34, every: [5, 12] },
} as const
