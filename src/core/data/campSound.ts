/**
 * What is heard of the people by the road of an evening (R432; src/game/sound/campVoices.ts), from close by and very low: a kettle that begins to sing, and the waltz two of them dance to. That is not the waltz of the
 * town's last evening (eveningTune.ts), which by then is a goodbye to whoever hears it, but one of their own on an old record with a scratch in it; and after the night another, on another record. The scratch comes round
 * as the needle does that the night finds in the last groove (stillSound.ts `gramophone`). Every number [guess], measured by nobody's ear yet.
 */
/** Half tones over the G it is in, and beats; null is a rest. Four bars of three to a phrase. */
type Note = readonly [at: number | null, beats: number]
interface Record_ { readonly beat: number; readonly phrases: readonly { readonly tune: readonly Note[]; readonly bass: readonly [number, number, number, number] }[] }

export const CAMP_RECORDS: readonly Record_[] = [
  // The one they had: slow, and it never quite gets where it is going.
  { beat: 0.46, phrases: [
    { tune: [[0, 2], [4, 1], [7, 2], [9, 1], [7, 3], [4, 3]], bass: [0, 0, -5, -3] },
    { tune: [[5, 2], [7, 1], [9, 2], [5, 1], [4, 3], [2, 3]], bass: [-7, -7, 0, -5] },
    { tune: [[0, 2], [4, 1], [7, 2], [12, 1], [11, 2], [9, 1], [7, 3]], bass: [0, 0, -3, -5] },
    { tune: [[9, 1], [7, 1], [5, 1], [4, 2], [2, 1], [0, 3], [null, 3]], bass: [-7, -5, 0, 0] },
  ] },
  // The new one: quicker, and higher.
  { beat: 0.33, phrases: [
    { tune: [[7, 1], [9, 1], [11, 1], [12, 2], [11, 1], [9, 2], [7, 1], [4, 3]], bass: [0, 0, 5, 0] },
    { tune: [[5, 1], [7, 1], [9, 1], [11, 2], [9, 1], [7, 3], [null, 1], [4, 1], [5, 1]], bass: [5, 2, 0, 0] },
    { tune: [[7, 1], [9, 1], [11, 1], [12, 2], [14, 1], [16, 3], [12, 3]], bass: [0, 0, 5, 5] },
    { tune: [[14, 2], [11, 1], [9, 2], [7, 1], [12, 3], [null, 3]], bass: [2, -5, 0, 0] },
  ] },
]
const PHRASES = 4
/** What a cue's count says: which record, and which phrase of it. */
export const campCount = (record: number, phrase: number): number => record * PHRASES + (phrase % PHRASES)
export const campPhrase = (count: number): { readonly record: number; readonly phrase: number } => ({ record: Math.min(CAMP_RECORDS.length - 1, Math.floor(count / PHRASES)), phrase: count % PHRASES })
export const phraseSeconds = (record: number): number => CAMP_RECORDS[record]!.beat * 12

export const CAMP_SOUND = {
  /** Hertz of its G; the horn it comes out of; how far the turntable is off true, cents, once a turn; the hiss under it; the scratch. */
  waltz: { level: 0.11, hz: 196, horn: [430, 2700], wow: 14, turn: 1.35, hiss: 0.028, scratch: [0.3, 0.12], bass: 0.34, chord: 0.12 },
  /** It hisses for so many seconds, and louder, before it has a note; that comes up from below, and somebody takes it off. */
  kettle: { level: 0.5, hiss: 6.4, note: { from: 4.6, seconds: 2.6, hz: [1240, 1730], level: 0.13 }, every: 17 },
  /** Heard from views no higher than this, half their height in metres, the nearer the louder, and no farther from the middle than this many of those. */
  near: { halfM: 105, off: 1.1, volume: [0.12, 0.5] },
} as const
