/**
 * Which phrase of the evening's waltz plays when (src/core/data/eveningTune.ts, R382): each part of the evening is filled by whole phrases, a
 * little faster or slower for it, so that none is cut off and there is no gap; and the last one's last chord falls as the photograph is taken.
 * Read off where the evening is, so that a pause, another speed and a game opened again in the middle all come in at the next phrase.
 */
import { EVENING_TUNE, LAST_CHORD, beatsOf, countOf, type Fullness, type Phrase } from '../../core/data/eveningTune.ts'

/** Where the evening is: seconds of the walk, of all of it; or of what comes after it, and that part's from and to. */
export type Where = { readonly part: 'walk' | 'stands' | 'sky' | 'ride' | 'all'; readonly at: number; readonly from: number; readonly to: number }
export interface Playing {
  /** Another each time a phrase begins. */
  readonly key: string
  readonly count: number
  /** Seconds a beat takes. */
  readonly beat: number
  /** Seconds since it began. */
  readonly into: number
}
type Step = readonly [Phrase, Fullness]

/** The walk's phrases, of which there are as many as it is long: it opens with a few bells, fills as they go by, and is alone again as the last of them comes to its stand. */
function walks(n: number): readonly Step[] {
  const round: readonly Phrase[] = ['a1', 'a2', 'b1', 'b2', 'a1', 'a3', 'b1', 'b2']
  return Array.from({ length: n }, (_, k): Step => {
    if (k === 0) return ['opens', 1]
    if (k === n - 1) return ['a3', 1]
    return [round[(k - 1) % round.length]!, k < 3 ? 1 : k % 4 === 0 || k < n - 4 ? 2 : k < n - 2 ? 3 : 2]
  })
}
const AFTER: Record<'sky' | 'ride', readonly Step[]> = { sky: [['b1', 2], ['b2', 2]], ride: [['a1', 3], ['a2', 3], ['b1', 3], ['b2', 3]] }

/** While the photograph is held up and the town goes home: the box alone, to its last note, by the page's own seconds. */
export const GOODNIGHT = { count: countOf('a3', 0), beat: 0.68 } as const

/** What plays now; `speed`: how many times as fast as at the first speed the evening goes; `picture`: seconds into its last part at which the photograph is taken. */
export function musicOf({ part, at, from, to }: Where, speed: number, picture: number): Playing {
  const long = (to - from) / speed, into = Math.max(0, (at - from) / speed), phrase = (steps: readonly Step[]): Playing => {
    const k = Math.min(steps.length - 1, Math.floor((into / long) * steps.length)), [p, full] = steps[k]!
    return { key: `${part}${k}/${speed}`, count: countOf(p, full), beat: long / steps.length / beatsOf(p), into: into - (k * long) / steps.length }
  }
  const usual = beatsOf('a1') * EVENING_TUNE.beat, n = Math.max(1, Math.round(long / usual))
  switch (part) {
    case 'walk': return phrase(walks(Math.max(3, n)))
    // The box alone, slower than anywhere.
    case 'stands': return phrase(Array.from({ length: Math.max(1, Math.round(long / (usual * 1.35))) }, (): Step => ['a1', 0]))
    case 'all': {
      const soon = picture / speed / LAST_CHORD.ends < EVENING_TUNE.beat * 0.7, p = soon ? 'endsSoon' : 'ends'
      return { key: `all/${speed}`, count: countOf(p, 3), beat: picture / speed / LAST_CHORD[p], into }
    }
    default: return phrase(Array.from({ length: n }, (_, k) => AFTER[part][k % AFTER[part].length]!))
  }
}
