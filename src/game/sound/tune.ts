/**
 * Unit `shell`. The day's tune: a small fairground waltz on a marimba and a celesta, written as it
 * plays from a seed. Phrases of four bars walk a chord progression; the melody comes from a motif the
 * section keeps and varies, snapped to each bar's chord, so it never loops every eight bars. Layers come
 * in as the park grows (TUNE.layers): the seed round a marimba and a bass, an open park the whole band.
 * It stops dead when told to, mid-phrase: the claw does not wait for a cadence.
 */
import { MIX, TUNE } from '../../core/data/sound.ts'
import { struck } from './voices.ts'
import { filter, envelope, gain, noise, osc, pick, type Strike, strike } from './synth.ts'

type Rhythm = readonly (readonly [number, number])[]

interface Motif {
  readonly rhythms: readonly Rhythm[]
  /** Steps from the note before, one list per bar. */
  readonly moves: readonly (readonly number[])[]
}

export interface Tune {
  /** Schedules the tune up to `until` at the park's growth (0 to 1). */
  play(growth: number, until: number): void
  /** Silences it at `at`, whatever it was in the middle of. */
  stop(at: number): void
}

const beat = 60 / TUNE.bpm
const bar = beat * TUNE.beatsPerBar
const SCALE: readonly number[] = TUNE.scale
const steps = SCALE.length

/** The frequency of scale step `i` above the tonic (negative below). */
export function stepHz(i: number): number {
  const octave = Math.floor(i / steps)
  const semis = 12 * octave + (SCALE[((i % steps) + steps) % steps] ?? 0)
  return TUNE.tonicHz * 2 ** (semis / 12)
}

const chordTones = (degree: number): number[] => [degree, degree + 2, degree + 4].map((d) => ((d % steps) + steps) % steps)

/** The chord tone nearest `i` (scale steps), for a bar's strong beat. */
function snap(i: number, degree: number): number {
  const tones = chordTones(degree)
  let best = i
  for (let d = 0; d <= 3; d++) {
    for (const c of [i - d, i + d]) {
      if (tones.includes(((c % steps) + steps) % steps)) return c
    }
  }
  return best
}

/** Keeps a melody in its range by turning it back at the edges. */
const fold = (i: number): number => (i > TUNE.melodyHigh ? 2 * TUNE.melodyHigh - i : i < TUNE.melodyLow ? 2 * TUNE.melodyLow - i : i)

const layerLevel = (growth: number, mark: number): number => Math.max(0, Math.min(1, (growth - mark) / 0.1 + (mark === 0 ? 1 : 0)))

export function createTune(ctx: BaseAudioContext, out: AudioNode, rng: () => number, startAt: number): Tune {
  const bus = gain(ctx, 1)
  bus.connect(out)
  const s: Strike = { ctx, out: bus, t: 0, rng }
  let next = startAt
  let barInPhrase = 0
  let phraseInSection = 0
  let chords: readonly number[] = TUNE.progressions[0]!
  let motif = newMotif()
  let melody: Motif = motif
  let breather = false
  /** Bars of rest still to come: the tune stops between sections now and then and the park is heard alone. */
  let resting = 0
  /** Which of the upper layers play this section: a grown park's band does not all play all the time. */
  let playing = { oomPah: true, bells: true, shaker: true }
  let pitch = 4
  let stopped = false

  function newMotif(): Motif {
    const rhythms = Array.from({ length: TUNE.phraseBars }, () => pick(rng, TUNE.rhythms) as Rhythm)
    const moves = rhythms.map((r) => r.map(() => (rng() < 0.15 ? pick(rng, [-4, -3, 3, 4]) : pick(rng, [-2, -1, -1, 0, 1, 1, 2]))))
    return { rhythms, moves }
  }

  /** The section's motif again, a bar's rhythm or a step changed here and there. */
  function vary(m: Motif): Motif {
    return {
      rhythms: m.rhythms.map((r) => (rng() < 0.3 ? (pick(rng, TUNE.rhythms) as Rhythm) : r)),
      moves: m.moves.map((ms) => ms.map((x) => (rng() < 0.25 ? x + pick(rng, [-1, 1]) : x))),
    }
  }

  function newPhrase(): void {
    const last = phraseInSection === TUNE.sectionPhrases - 1
    // A section's last phrase comes home: a progression that ends on the tonic.
    const homeward = TUNE.progressions.filter((p) => p[p.length - 1] === 0)
    chords = last ? pick(rng, homeward) : pick(rng, TUNE.progressions)
    if (phraseInSection === 0) {
      motif = newMotif()
      breather = rng() < TUNE.breather
      melody = motif
      playing = { oomPah: rng() < TUNE.layerChance, bells: rng() < TUNE.layerChance, shaker: rng() < TUNE.layerChance }
    } else {
      melody = rng() < TUNE.reuse ? vary(motif) : newMotif()
      breather = false
    }
  }

  const marimba = (hz: number, t: number, velocity: number): void => {
    const m = TUNE.marimba
    struck({ ...s, t }, hz, m.partials.map(([r, g, sec]) => [r, g, sec * (hz < 300 ? 1.5 : 1)] as const), m.gain * velocity)
    const n = noise(s, t, 0.01)
    const e = envelope(ctx)
    strike(e.gain, t, m.tick * velocity, 0.0005, 0.01)
    n.connect(filter(ctx, 'bandpass', m.tickHz, 2)).connect(e).connect(bus)
  }
  const celesta = (hz: number, t: number, velocity: number, g: number = TUNE.celesta.gain): void => {
    struck({ ...s, t }, hz, TUNE.celesta.partials, g * velocity)
  }
  const bass = (hz: number, t: number, velocity: number): void => {
    const b = TUNE.bass
    const o = osc(s, 'triangle', hz, t, b.seconds)
    const e = envelope(ctx)
    strike(e.gain, t, b.gain * velocity, 0.006, b.seconds)
    o.connect(filter(ctx, 'lowpass', b.lowpassHz)).connect(e).connect(bus)
  }
  const shaker = (t: number, velocity: number): void => {
    const sh = TUNE.shaker
    const n = noise(s, t, sh.seconds)
    const e = envelope(ctx)
    strike(e.gain, t, sh.gain * velocity, 0.004, sh.seconds)
    n.connect(filter(ctx, 'highpass', sh.hz)).connect(e).connect(bus)
  }
  const human = (): number => (rng() - 0.5) * 2 * TUNE.humanize

  function playBar(t: number, growth: number): void {
    if (barInPhrase === 0) newPhrase()
    const degree = chords[barInPhrase] ?? 0
    const tones = chordTones(degree)
    const L = TUNE.layers
    const [bassL, arpL, melodyL, oomAt, bellsAt, shakerAt] = [L.bass, L.arp, L.melody, L.oomPah, L.bells, L.shaker].map((mark) => layerLevel(growth, mark))
    const [oomL, bellsL, shakerL] = [playing.oomPah ? oomAt : 0, playing.bells ? bellsAt : 0, playing.shaker ? shakerAt : 0]
    // Oom: the root, low.
    if (bassL! > 0) bass(stepHz(degree - 2 * steps), t + human(), bassL!)
    // Pah, pah: the chord's upper tones on the second and third beats.
    if (oomL! > 0) for (const b of [1, 2]) for (const tone of tones.slice(1)) marimba(stepHz(tone), t + b * beat + human(), 0.45 * oomL!)
    // The marimba's broken chord, one note a beat; quavers once the park has grown.
    if (arpL! > 0) {
      const quavers = growth > TUNE.layers.melody + 0.1
      const notes = quavers ? 6 : 3
      for (let k = 0; k < notes; k++) {
        const tone = tones[k % 3]! + (k >= 3 ? steps : 0)
        marimba(stepHz(tone - steps), t + (k * bar) / notes + human(), (k === 0 ? 0.9 : 0.6) * arpL!)
      }
    }
    // The melody on the celesta, from the phrase's motif, each bar's first note on its chord.
    const lastBar = barInPhrase === TUNE.phraseBars - 1
    if (melodyL! > 0 && !breather) {
      const cadence: Rhythm = phraseInSection === TUNE.sectionPhrases - 1 ? [[0, 3]] : [[0, 2], [2, 1]]
      const rhythm = lastBar ? cadence : (melody.rhythms[barInPhrase] ?? [[0, 3]])
      const moves = melody.moves[barInPhrase] ?? []
      rhythm.forEach(([at, length], k) => {
        pitch = fold(pitch + (moves[k] ?? 0))
        if (k === 0) pitch = snap(pitch, degree)
        if (lastBar && k === rhythm.length - 1) pitch = snap(pitch, degree)
        const hz = stepHz(pitch)
        const when = t + at * beat + human()
        celesta(hz, when, (k === 0 ? 1 : 0.8) * melodyL! * Math.min(1, 0.6 + length * 0.2))
        // The bells double the melody high on a section's third phrase.
        if (bellsL! > 0 && phraseInSection === 2) celesta(hz * 2 ** TUNE.bellsOctave, when, 0.5 * bellsL!, TUNE.celesta.gain * 0.5)
      })
    }
    if (shakerL! > 0) for (let k = 0; k < 6; k++) shaker(t + (k * bar) / 6 + human(), (k % 2 ? 1 : 0.5) * shakerL!)
    barInPhrase = (barInPhrase + 1) % TUNE.phraseBars
    if (barInPhrase === 0) phraseInSection = (phraseInSection + 1) % TUNE.sectionPhrases
    // A section done: now and then a rest of a few bars before the next.
    if (barInPhrase === 0 && phraseInSection === 0 && rng() < TUNE.rest.chance) resting = Math.round(TUNE.rest.bars[0] + rng() * (TUNE.rest.bars[1] - TUNE.rest.bars[0]))
  }

  return {
    play(growth, until) {
      if (stopped) return
      while (next < until) {
        if (resting > 0) resting--
        else playBar(next, growth)
        next += bar
      }
    },
    stop(at) {
      if (stopped) return
      stopped = true
      bus.gain.cancelScheduledValues(at)
      bus.gain.setValueAtTime(1, at)
      bus.gain.linearRampToValueAtTime(0, at + MIX.declick)
    },
  }
}
