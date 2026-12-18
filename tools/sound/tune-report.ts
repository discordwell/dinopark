// The day's tune read as music, without ears: `minutes` of it written by the score at the park's
// `growth`, and what a listener would notice over that time.
//
//   node tools/sound/tune-report.ts [minutes 10] [growth 1] [seed 1]
//
// Prints the bars, the sections, the melodies (distinct four-bar phrases), the longest stretch of
// melody heard twice note for note, how many phrases come back exactly, the rests, and the keys and
// instruments the melody is played in.
import { TUNE } from '../../src/core/data/sound.ts'
import { type Bar, createScore } from '../../src/game/sound/score.ts'
import { seeded } from '../../src/game/sound/synth.ts'

export interface TuneReport {
  readonly bars: number
  readonly sections: number
  readonly phrases: number
  readonly distinctPhrases: number
  /** The longest run of bars whose melody is heard again note for note somewhere else in the stretch. */
  readonly longestRepeatBars: number
  /** The same, for everything playing (the accompaniment too): the longest run of bars heard again exactly. */
  readonly longestWholeRepeatBars: number
  /** Different bars of accompaniment (everything but the melody) in the stretch. */
  readonly accompaniments: number
  /** Four-bar melodies heard more than once, and how many times in all. */
  readonly repeatedPhrases: number
  readonly restBars: number
  readonly longestRestSeconds: number
  readonly leads: Readonly<Record<string, number>>
  /** The themes heard: three a song. */
  readonly themes: number
  readonly keys: Readonly<Record<string, number>>
}

/** A bar's melody, note for note (null when it has none: a rest, a breather). */
const melodyOf = (bar: Bar): string | null => {
  const lead = bar.notes.filter((n) => n.melody)
  return lead.length ? lead.map((n) => `${n.voice}:${n.beat}:${n.beats}:${Math.round(n.hz)}`).join(' ') : null
}

/** Everything a bar plays (null for a rest), or everything but the melody. */
const wholeOf = (bar: Bar, melody = true): string | null =>
  bar.rest ? null : bar.notes.filter((n) => melody || !n.melody).map((n) => `${n.voice}:${n.beat.toFixed(2)}:${Math.round(n.hz)}:${n.velocity.toFixed(2)}`).join(' ')

/** The longest run of entries heard again exactly somewhere later (nulls never match). */
function longestRepeat(xs: readonly (string | null)[]): number {
  let longest = 0
  for (let i = 0; i < xs.length; i++) {
    for (let j = i + 1; j < xs.length; j++) {
      let k = 0
      while (j + k < xs.length && xs[i + k] !== null && xs[i + k] === xs[j + k]) k++
      longest = Math.max(longest, k)
    }
  }
  return longest
}

export function tuneReport(minutes: number, growth: number, seed: number): TuneReport {
  const score = createScore(seeded(seed))
  const barSeconds = (60 / TUNE.bpm) * TUNE.beatsPerBar
  const bars = Array.from({ length: Math.round((minutes * 60) / barSeconds) }, () => score.bar(growth))
  const tunes = bars.map(melodyOf)
  const phrases = new Map<string, number>()
  for (let i = 0; i + 4 <= tunes.length; i += 4) {
    const p = tunes.slice(i, i + 4)
    if (p.some((t) => t === null)) continue
    const key = p.join('|')
    phrases.set(key, (phrases.get(key) ?? 0) + 1)
  }
  let run = 0
  let longestRest = 0
  for (const b of bars) {
    run = b.rest ? run + 1 : 0
    longestRest = Math.max(longestRest, run)
  }
  const tally = (xs: readonly string[]) => xs.reduce<Record<string, number>>((t, x) => ({ ...t, [x]: (t[x] ?? 0) + 1 }), {})
  const melodic = bars.filter((b) => melodyOf(b) !== null)
  return {
    bars: bars.length,
    sections: new Set(bars.map((b) => b.section)).size,
    phrases: [...phrases.values()].reduce((a, b) => a + b, 0),
    distinctPhrases: phrases.size,
    longestRepeatBars: longestRepeat(tunes),
    longestWholeRepeatBars: longestRepeat(bars.map((b) => wholeOf(b))),
    accompaniments: new Set(bars.filter((b) => !b.rest).map((b) => wholeOf(b, false))).size,
    repeatedPhrases: [...phrases.values()].filter((n) => n > 1).length,
    restBars: bars.filter((b) => b.rest).length,
    longestRestSeconds: Math.round(longestRest * barSeconds),
    leads: tally(melodic.map((b) => b.notes.find((n) => n.melody)!.voice)),
    themes: new Set(bars.map((b) => b.theme)).size,
    keys: tally(bars.filter((b) => !b.rest).map((b) => String(b.key))),
  }
}

if (import.meta.main) {
  const [minutes = '10', growth = '1', seed = '1'] = process.argv.slice(2)
  console.log(JSON.stringify(tuneReport(Number(minutes), Number(growth), Number(seed)), null, 1))
}
