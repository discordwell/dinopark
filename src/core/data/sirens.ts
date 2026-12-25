/**
 * R371, 2026-12-25 (playtest far-5: the second siren "not as strong as the first time: I knew it, and I knew nothing could come down"): what a siren does to him goes by its place in his
 * night and not by its area. The first is as it is: heavy feet gather overhead, and sniff. Nothing ever comes in. Seconds, and shares of the winding; every number a [guess].
 */
export type SirenPlace =
  /** The lamps go down as he winds, for the siren takes their current; he winds on in the dark; behind him a door goes up by itself. They come back when it holds. */
  | 'dark'
  /** Nothing gathers while he winds. As its note stands it is answered: far off, nearer, nearer, silence, and right above him. */
  | 'answered'
  /** Nobody comes. No feet, no breath, no call; when it holds, nothing at all, below ground and above it. */
  | 'nobody'

/** The siren of the `nth` area he comes to (from 0) of `of`; undefined: the first. */
export const sirenOf = (nth: number, of: number): SirenPlace | undefined => (nth <= 0 ? undefined : nth >= of - 1 ? 'nobody' : nth === 1 ? 'dark' : 'answered')

export const SIREN = {
  dark: {
    /** The lamps sink between these shares of the winding. */
    sinks: [0.04, 0.5],
    /** The door farthest behind him goes up at so much of it, and stands open so long after the note holds. */
    door: { at: 0.7, stays: 45, /** It comes down as he comes so near. */ shyMetres: 9 },
    /** After the note holds the lamps come back at these seconds, each step so much of their light. */
    back: [[1.5, 0.3], [2.05, 0.62], [2.45, 0.5], [2.8, 1]] as readonly (readonly [at: number, share: number])[],
  },
  answered: {
    /** Seconds after the note holds, how far off (metres), and from where (turns round him); how high the voice. */
    calls: [[2.6, 92, 0.1, 0], [4.7, 84, 0.62, 1], [6.3, 70, 0.33, 2], [7.5, 60, 0.85, 1], [8.8, 46, 0.5, 3], [9.7, 40, 0.08, 0], [10.9, 27, 0.72, 2], [11.5, 21, 0.27, 3]] as readonly (readonly [at: number, metres: number, turn: number, voice: number])[],
    /** From the note's end nothing else is heard. Then this, over his head, and what lives there comes to the hatches; the lamps give for a moment. */
    last: 15.6,
    flinch: { from: 0.7, seconds: 1.1, to: 0.35 },
  },
  nobody: {
    /** The quiet begins as the steady note ends and lasts so long. What hunts there keeps so far from the hall and its hatches until it is over. */
    seconds: 115,
    awayMetres: 70,
    /** What is nearer than this above ground is heard all the same. */
    nearMetres: 14,
  },
} as const
