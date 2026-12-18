/**
 * Unit `shell`. The day's tune as notes, written as it goes from a seed: no sound here, so the tune can
 * be read and tested as music (score.test.ts, tools/sound/tune-report.ts) and played by tune.ts. A run
 * of songs, each in TUNE.form: three themes, the first coming back between the others, each section in
 * its key, on its accompaniment, with its lead; rests between sections now and then (TUNE).
 */
import { TUNE } from '../../core/data/sound.ts'
import { pick } from './synth.ts'

export type Lead = (typeof TUNE.leads)[number]['leads'][number]
export type Instrument = 'bass' | 'marimba' | 'bells' | 'shaker' | Lead
type Pattern = (typeof TUNE.accompaniments)[number]['patterns'][number]
type Theme = keyof typeof TUNE.sectionKeys

/** One note: on `voice`, `beat` beats into its bar, for `beats`, at `hz` (0 for the shaker), at `velocity` 0 to 1; `melody` for the tune's line. */
export interface Note {
  readonly voice: Instrument
  readonly beat: number
  readonly beats: number
  readonly hz: number
  readonly velocity: number
  readonly melody: boolean
}

/** A bar of the tune: its notes (none in a rest), where in the tune it is, its chord and key. */
export interface Bar {
  readonly notes: readonly Note[]
  readonly rest: boolean
  /** Which section of the tune, counting from the first. */
  readonly section: number
  /** Which theme the section plays, as `${song}${theme}` (2B: the third song's B). */
  readonly theme: string
  readonly chord: number
  /** The key, in semitones from F. */
  readonly key: number
}

export interface Score {
  /** The next bar, at the park's growth (0 to 1). */
  bar(growth: number): Bar
}

type Rhythm = readonly (readonly [number, number])[]

interface Motif {
  readonly rhythms: readonly Rhythm[]
  /** Steps from the note before, one list per bar. */
  readonly moves: readonly (readonly number[])[]
}

const SCALE: readonly number[] = TUNE.scale
const steps = SCALE.length

/** The frequency of scale step `i` above the tonic (negative below), in a key `key` semitones from F. */
export function stepHz(i: number, key = 0): number {
  const octave = Math.floor(i / steps)
  const semis = 12 * octave + (SCALE[((i % steps) + steps) % steps] ?? 0)
  return TUNE.tonicHz * 2 ** ((semis + key) / 12)
}

const chordTones = (degree: number): number[] => [degree, degree + 2, degree + 4].map((d) => ((d % steps) + steps) % steps)

/** The chord tone nearest `i` (scale steps), for a bar's strong beat. */
function snap(i: number, degree: number): number {
  const tones = chordTones(degree)
  for (let d = 0; d <= 3; d++) {
    for (const c of [i - d, i + d]) {
      if (tones.includes(((c % steps) + steps) % steps)) return c
    }
  }
  return i
}

/** Keeps a melody in its range by turning it back at the edges. */
const fold = (i: number): number => (i > TUNE.melodyHigh ? 2 * TUNE.melodyHigh - i : i < TUNE.melodyLow ? 2 * TUNE.melodyLow - i : i)

const layerLevel = (growth: number, mark: number): number => Math.max(0, Math.min(1, (growth - mark) / 0.1 + (mark === 0 ? 1 : 0)))

/** What the park has grown to of a list by growth (TUNE.leads, TUNE.accompaniments): the last entry reached. */
const grownTo = <T extends { readonly from: number }>(list: readonly T[], growth: number): T => list.filter((e) => growth >= e.from).pop() ?? list[0]!

export function createScore(rng: () => number): Score {
  let song = -1
  let themes: Record<Theme, Motif> = { A: newMotif(), B: newMotif(), C: newMotif() }
  let lead: Lead = 'marimba'
  let sectionInSong = TUNE.form.length - 1
  let section = -1
  let barInPhrase = 0
  let phraseInSection = 0
  let theme: Theme = 'A'
  let key = 0
  let sectionLead: Lead = lead
  let pattern: Pattern = 'broken'
  let chords: readonly number[] = TUNE.progressions[0]!
  let melody: Motif = themes.A
  let breather = false
  let resting = 0
  let playing = { bells: true, shaker: true }
  let pitch = 4

  function newMotif(): Motif {
    const rhythms = Array.from({ length: TUNE.phraseBars }, () => pick(rng, TUNE.rhythms) as Rhythm)
    const moves = rhythms.map((r) => r.map(() => (rng() < 0.15 ? pick(rng, [-4, -3, 3, 4]) : pick(rng, [-2, -1, -1, 0, 1, 1, 2]))))
    return { rhythms, moves }
  }

  /** A motif again, a bar's rhythm or a step changed here and there: heard as the same tune, never note for note. */
  function vary(m: Motif): Motif {
    return {
      rhythms: m.rhythms.map((r) => (rng() < 0.3 ? (pick(rng, TUNE.rhythms) as Rhythm) : r)),
      moves: m.moves.map((ms) => ms.map((x) => (rng() < 0.3 ? x + pick(rng, [-1, 1]) : x))),
    }
  }

  /** The next one along of the leads the park has grown to, after `after`. */
  function nextLead(growth: number, after: Lead): Lead {
    const leads: readonly Lead[] = grownTo(TUNE.leads, growth).leads
    return leads[(leads.indexOf(after) + 1) % leads.length] ?? leads[0]!
  }

  function newSection(growth: number): void {
    section++
    sectionInSong = (sectionInSong + 1) % TUNE.form.length
    if (sectionInSong === 0) {
      // A new song: three new themes, the next key, the next lead.
      song++
      themes = { A: newMotif(), B: newMotif(), C: newMotif() }
      lead = nextLead(growth, lead)
    }
    theme = TUNE.form[sectionInSong] as Theme
    // The key, kept within a tritone of F so the melody and the bass stay in their ranges.
    key = ((((TUNE.songKeys[song % TUNE.songKeys.length] ?? 0) + TUNE.sectionKeys[theme] + 6) % 12) + 12) % 12 - 6
    sectionLead = theme === 'C' ? nextLead(growth, lead) : lead
    const patterns: readonly Pattern[] = grownTo(TUNE.accompaniments, growth).patterns
    pattern = pick(rng, patterns.filter((p) => p !== pattern))
    breather = rng() < TUNE.breather
    playing = { bells: rng() < TUNE.layerChance, shaker: rng() < TUNE.layerChance }
  }

  function newPhrase(growth: number): void {
    if (phraseInSection === 0) newSection(growth)
    const last = phraseInSection === TUNE.sectionPhrases - 1
    // A section's last phrase comes home: a progression that ends on the tonic.
    const homeward = TUNE.progressions.filter((p) => p[p.length - 1] === 0)
    chords = last ? pick(rng, homeward) : pick(rng, TUNE.progressions)
    // The first phrase states the section's theme (varied when A comes back); the rest vary it or answer it.
    const stated = themes[theme]
    melody = phraseInSection === 0 ? (sectionInSong === 0 ? stated : vary(stated)) : rng() < TUNE.vary ? vary(stated) : vary(newMotif())
    if (phraseInSection > 0) breather = false
  }

  function accompaniment(notes: Note[], degree: number, level: number): void {
    const tones = chordTones(degree)
    const beats = TUNE.beatsPerBar
    const at = (tone: number) => stepHz(tone - steps, key)
    const push = (beat: number, length: number, hz: number, velocity: number) => notes.push({ voice: 'marimba', beat, beats: length, hz, velocity: velocity * level, melody: false })
    switch (pattern) {
      case 'broken':
        tones.forEach((tone, k) => push(k, 1, at(tone), k === 0 ? 0.9 : 0.6))
        return
      case 'held':
        tones.forEach((tone, k) => push(k * 0.04, beats, at(tone + steps), 0.55))
        return
      case 'skip':
        tones.slice(1).forEach((tone) => push(1, 1, at(tone + steps), 0.5))
        push(2, 1, at(tones[0]! + 1 + steps), 0.4)
        return
      case 'oomPah':
        for (const b of [1, 2]) for (const tone of tones.slice(1)) push(b, 1, at(tone + steps), 0.45)
        return
      case 'rolling':
        for (let k = 0; k < 6; k++) push(k / 2, 0.5, at([tones[0]!, tones[1]!, tones[2]!, tones[0]! + steps, tones[2]!, tones[1]!][k]!), k === 0 ? 0.9 : 0.55)
        return
    }
  }

  function playBar(growth: number): Bar {
    if (barInPhrase === 0) newPhrase(growth)
    const notes: Note[] = []
    const degree = chords[barInPhrase] ?? 0
    const L = TUNE.layers
    const [bassL, accL, melodyL, bellsAt, shakerAt] = [L.bass, L.accompaniment, L.melody, L.bells, L.shaker].map((mark) => layerLevel(growth, mark))
    // Oom: the root, low; on a phrase's second and fourth bars the fifth, so the bass walks.
    if (bassL! > 0) notes.push({ voice: 'bass', beat: 0, beats: 1, hz: stepHz(degree + (barInPhrase % 2 ? 4 : 0) - 2 * steps, key), velocity: bassL!, melody: false })
    if (accL! > 0) accompaniment(notes, degree, accL!)
    // The melody, from the phrase's motif, each bar's first note on its chord. Before the park has
    // grown to it, the lead plays sparsely, a phrase and a rest.
    const sparse = melodyL! <= 0
    const sounding = !breather && (!sparse || (TUNE.sparsePhrases as readonly number[]).includes(phraseInSection))
    const lastBar = barInPhrase === TUNE.phraseBars - 1
    if (sounding) {
      const cadence: Rhythm = phraseInSection === TUNE.sectionPhrases - 1 ? [[0, 3]] : [[0, 2], [2, 1]]
      const rhythm = lastBar ? cadence : (melody.rhythms[barInPhrase] ?? [[0, 3]])
      const moves = melody.moves[barInPhrase] ?? []
      const level = sparse ? 0.8 : melodyL!
      const bellsL = playing.bells && sectionLead !== 'marimba' ? bellsAt! : 0
      rhythm.forEach(([at, length], k) => {
        pitch = fold(pitch + (moves[k] ?? 0))
        if (k === 0) pitch = snap(pitch, degree)
        if (lastBar && k === rhythm.length - 1) pitch = snap(pitch, degree)
        const hz = stepHz(pitch, key)
        notes.push({ voice: sectionLead, beat: at, beats: length, hz, velocity: (k === 0 ? 1 : 0.8) * level * Math.min(1, 0.6 + length * 0.2), melody: true })
        // The bells double the melody high on a section's third phrase.
        if (bellsL > 0 && phraseInSection === 2) notes.push({ voice: 'bells', beat: at, beats: length, hz: hz * 2 ** TUNE.bellsOctave, velocity: 0.5 * bellsL, melody: false })
      })
    }
    const shakerL = playing.shaker ? shakerAt! : 0
    if (shakerL > 0) for (let k = 0; k < 6; k++) notes.push({ voice: 'shaker', beat: k / 2, beats: 0.5, hz: 0, velocity: (k % 2 ? 1 : 0.5) * shakerL, melody: false })
    const bar: Bar = { notes, rest: false, section, theme: `${song}${theme}`, chord: degree, key }
    barInPhrase = (barInPhrase + 1) % TUNE.phraseBars
    if (barInPhrase === 0) phraseInSection = (phraseInSection + 1) % TUNE.sectionPhrases
    // A section done: now and then a rest of a few bars before the next.
    if (barInPhrase === 0 && phraseInSection === 0 && rng() < TUNE.rest.chance) resting = Math.round(TUNE.rest.bars[0] + rng() * (TUNE.rest.bars[1] - TUNE.rest.bars[0]))
    return bar
  }

  return {
    bar(growth) {
      if (resting > 0) {
        resting--
        return { notes: [], rest: true, section, theme: `${song}${theme}`, chord: 0, key }
      }
      return playBar(growth)
    },
  }
}
