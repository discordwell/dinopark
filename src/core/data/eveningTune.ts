/**
 * The waltz of the town's last evening (R382), in phrases of four bars that follow one another: played by src/game/sound/eveningVoice.ts, chosen by
 * where the evening is (src/game/running/eveningMusic.ts). A music box alone as the first of them comes out, plucked strings under it, then held
 * ones; the box alone again while the last of them stands; and at the end all of it, with its last chord as the photograph is taken.
 *
 * (Until 2026-12-26 it was the station's five-second tune nine times over, with the zoo's own tune and two stations' under it, and from the first
 * rocket on there was none.)
 *
 * A note is [half tones over the G it is in, beats]; null is a rest. A chord is its bass and what is plucked over it.
 */
export type Phrase = 'opens' | 'a1' | 'a2' | 'a3' | 'b1' | 'b2' | 'ends' | 'endsSoon'
type Note = readonly [at: number | null, beats: number]
interface Bar { readonly bass: number; readonly over: readonly [number, number, number] }

/** Half tones from the G below middle C. */
const G: Bar = { bass: -12, over: [4, 7, 12] }, GB: Bar = { bass: -8, over: [0, 7, 12] }, DF: Bar = { bass: -13, over: [2, 7, 9] }, D7: Bar = { bass: -5, over: [5, 9, 11] }, Em: Bar = { bass: -3, over: [4, 7, 9] },
  Bm: Bar = { bass: -8, over: [2, 7, 11] }, C: Bar = { bass: -7, over: [5, 9, 12] }, Am: Bar = { bass: -10, over: [5, 9, 14] }, Cm: Bar = { bass: -7, over: [5, 8, 12] }

export const PHRASES: Readonly<Record<Phrase, { readonly bars: readonly Bar[]; readonly tune: readonly Note[] }>> = {
  opens: { bars: [G, DF, Em, C], tune: [[19, 3], [14, 3], [16, 3], [12, 2], [14, 1]] },
  a1: { bars: [G, DF, Em, C], tune: [[7, 1.5], [9, 0.5], [7, 1], [4, 2], [2, 1], [0, 1], [4, 1], [9, 1], [7, 3]] },
  a2: { bars: [GB, Am, D7, G], tune: [[7, 1.5], [9, 0.5], [12, 1], [9, 2], [5, 1], [4, 1], [5, 1], [2, 1], [4, 3]] },
  a3: { bars: [GB, Cm, D7, G], tune: [[7, 1.5], [9, 0.5], [12, 1], [8, 2], [5, 1], [4, 1.5], [2, 0.5], [-1, 1], [0, 3]] },
  b1: { bars: [Em, Bm, C, GB], tune: [[12, 2], [11, 1], [7, 2], [4, 1], [5, 1], [9, 1], [12, 1], [7, 3]] },
  b2: { bars: [Am, D7, Em, DF], tune: [[9, 1.5], [7, 0.5], [5, 1], [2, 2], [7, 1], [4, 1.5], [5, 0.5], [7, 1], [2, 3]] },
  /** Five bars up to the last chord, which stands through a sixth and a seventh; over its end the box remembers how it began. */
  ends: { bars: [Am, GB, C, Cm, D7, G, G], tune: [[9, 1.5], [7, 0.5], [9, 1], [11, 1], [12, 2], [16, 1.5], [14, 0.5], [12, 1], [15, 2], [12, 1], [14, 1], [12, 1], [11, 1], [12, 3], [null, 0.5], [7, 1], [9, 0.75], [7, 0.75]] },
  endsSoon: { bars: [Cm, D7, G, G], tune: [[8, 2], [12, 1], [11, 1.5], [9, 0.5], [11, 1], [12, 3], [null, 0.5], [7, 1], [9, 0.75], [7, 0.75]] },
}
/** Beats of a phrase; and before the last chord of the two that end. */
export const beatsOf = (p: Phrase): number => PHRASES[p].bars.length * 3
export const LAST_CHORD = { ends: 15, endsSoon: 6 } as const

/** How much of it plays: the box alone; with plucked strings; with a bass and held strings; all of it, an octave wider. */
export type Fullness = 0 | 1 | 2 | 3
const ORDER = Object.keys(PHRASES) as Phrase[]
/** What a cue's count says: which phrase, and how full. */
export const countOf = (p: Phrase, full: Fullness): number => ORDER.indexOf(p) * 4 + full
export const phraseOf = (count: number): { readonly phrase: Phrase; readonly full: Fullness } => ({ phrase: ORDER[Math.min(ORDER.length - 1, Math.floor(count / 4))]!, full: (count % 4) as Fullness })

/** Seconds a beat takes where nothing says otherwise; and its sounds: hertz of its G, levels and seconds. Every one a guess of the ear's. */
export const EVENING_TUNE = {
  beat: 0.6, level: 0.074, hz: 196,
  box: { peak: 1, seconds: 1.7 },
  pluck: { peak: 0.36, seconds: 0.85, lowpassHz: 1500 },
  bass: { peak: 0.62, lowpassHz: 420 },
  held: { peak: 0.13, lowpassHz: 1250, detune: 7 },
  high: { peak: 0.17, lowpassHz: 2600 },
} as const
