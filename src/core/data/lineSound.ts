/**
 * The numbers of the gondola's sounds (src/game/sound/lineVoices.ts, R288): hertz, seconds and shares, every one a guess.
 * A tune is what the station's music box plays: [half tones over its first note, beats], a phrase that comes round.
 */
/** A rocket opening over the zoo (R382): how low it thumps and for how long, and how many sparks crackle after it, over so many seconds; and going up to there: a thin whistle, from one height to another. */
export const ROCKET_SOUND = { level: 0.34, hz: 150, toHz: 48, seconds: 0.5, sparks: 24, fizzes: 1.25, rises: { level: 0.05, hz: 760, toHz: 2300, seconds: 0.85 } } as const

export const LINE_SOUND = {
  tower: { level: 0.2, hz: 150, toHz: 62, seconds: 0.16, ringHz: 520, ringSeconds: 0.5, cableHz: 88, cableSeconds: 0.55 },
  /** Each thing that counts rings one step higher than the one before. */
  sight: { level: 0.09, hz: 660, steps: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], seconds: 0.7 },
  spoil: { level: 0.13, hz: 210, toHz: 120, seconds: 0.18 },
  open: { level: 0.12, hz: 523.25, notes: [0, 4, 7, 12, 7, 12, 16], gap: 0.11, motorHz: 46, motorSeconds: 1.6 },
  tune: {
    level: 0.048,
    hz: 784,
    /** Seconds a beat takes, and those between one round of the tune and the next. */
    waltz: { beat: 0.24, notes: [[0, 2], [4, 1], [7, 2], [4, 1], [9, 2], [7, 1], [4, 3], [2, 2], [5, 1], [9, 2], [5, 1], [7, 2], [2, 1], [0, 3]] },
    march: { beat: 0.17, notes: [[0, 2], [0, 1], [0, 1], [4, 2], [7, 2], [4, 2], [7, 2], [12, 4], [9, 2], [9, 1], [9, 1], [7, 2], [4, 2], [2, 2], [4, 2], [0, 4]] },
    lullaby: { beat: 0.34, notes: [[4, 1], [4, 1], [7, 3], [4, 1], [4, 1], [7, 3], [4, 1], [7, 1], [12, 2], [11, 2], [9, 2], [7, 3]] },
    calypso: { beat: 0.13, notes: [[7, 3], [4, 3], [0, 2], [2, 3], [4, 3], [5, 2], [4, 3], [2, 3], [-1, 2], [0, 6]] },
    /** Seconds from one round to the next, and the half height of the view (metres) past which nobody hears it. */
    everySeconds: 11,
    fromHalfM: 170,
  },
} as const
