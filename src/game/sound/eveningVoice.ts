/** The waltz of the town's last evening (R382), a phrase at a time (src/core/data/eveningTune.ts): a music box, plucked strings, a bass and held strings; and the camera that takes its photograph. */
import { EVENING_TUNE as V, PHRASES, phraseOf } from '../../core/data/eveningTune.ts'
import { envelope, filter, gain, noise, osc, strike, swell, vibrato, type Strike } from './synth.ts'

const up = (halfTones: number): number => V.hz * 2 ** (halfTones / 12)

/** A small bar of steel, struck softly: its note, the one a hair beside it that makes it shimmer, and two that go at once. */
function bell(s: Strike, t: number, hz: number, seconds: number, peak: number): void {
  for (const [ratio, share, lasts] of [[1, 1, 1], [1.003, 0.35, 0.9], [2.76, 0.17, 0.3], [5.4, 0.06, 0.12]] as const) {
    const o = osc(s, 'sine', hz * ratio, t, seconds * lasts), e = envelope(s.ctx)
    strike(e.gain, t, peak * share, 0.004, seconds * lasts)
    o.connect(e).connect(s.out)
  }
}
function pluck(s: Strike, t: number, hz: number, peak: number): void {
  const o = osc(s, 'triangle', hz, t, V.pluck.seconds), e = envelope(s.ctx)
  strike(e.gain, t, peak * V.pluck.peak, 0.006, V.pluck.seconds)
  o.connect(filter(s.ctx, 'lowpass', V.pluck.lowpassHz)).connect(e).connect(s.out)
}
/** Strings that are bowed: two of each note a little beside each other, in and out softly. */
function bowed(s: Strike, t: number, notes: readonly number[], seconds: number, peak: number, lowpassHz: number, rise: number): void {
  const e = envelope(s.ctx), f = filter(s.ctx, 'lowpass', lowpassHz, 0.5)
  swell(e.gain, t, peak, rise, seconds + 0.25, 0.45)
  for (const n of notes) for (const side of [-1, 1]) {
    const o = osc(s, 'sawtooth', up(n), t, seconds + 0.25)
    o.detune.value = side * V.held.detune
    vibrato({ ...s, t }, o, 4.6 + side * 0.3, 5, seconds)
    o.connect(f)
  }
  f.connect(e).connect(s.out)
}

/** `count`: which phrase and how full (countOf); `beat`: seconds a beat takes. */
export function eveningPhrase(s: Strike): void {
  const { phrase, full } = phraseOf(s.count ?? 0), { bars, tune } = PHRASES[phrase], beat = s.beat ?? V.beat, ends = phrase === 'ends' || phrase === 'endsSoon'
  // Nobody plays by a clock: a breath before each bar's first note, and the hand not twice alike.
  const hand = (): number => (s.rng() - 0.5) * 0.016
  let t = s.t
  for (const [i, [note, beats]] of tune.entries()) {
    // At the very end it runs down, as a box does.
    const slow = ends && i > tune.length - 4 ? 1.35 : 1, at = t + hand()
    if (note !== null) {
      const peak = V.box.peak * (0.8 + s.rng() * 0.16) * (t === s.t ? 1.06 : 1)
      bell(s, Math.max(s.t, at), up(note + 24), Math.max(V.box.seconds, beats * beat * 1.5), peak)
      if (full >= 3 && note < 14) bell(s, Math.max(s.t, at), up(note + 12), V.box.seconds, peak * 0.4)
      // The strings take the tune too, under the box.
      if (full >= 3) bowed(s, Math.max(s.t, at), [note + 12], beats * beat, V.high.peak, V.high.lowpassHz, Math.min(0.12, beats * beat * 0.3))
    }
    t += beats * beat * slow
  }
  bars.forEach(({ bass, over }, k) => {
    const from = s.t + k * 3 * beat, last = ends && k >= bars.length - 2
    if (full >= 1 && !last) {
      pluck(s, from, up(bass + 12), 1.25)
      for (const b of [1, 2]) over.forEach((n, j) => pluck(s, from + b * beat + j * 0.012, up(n + 12), b === 1 ? 0.85 : 0.68))
    }
    if (full >= 2 && !(last && k === bars.length - 1)) {
      const long = (last ? 6 : 3) * beat, o = osc(s, 'triangle', up(bass), from, long + 0.3), e = envelope(s.ctx)
      swell(e.gain, from, V.bass.peak * (full >= 3 ? 1.15 : 0.8), 0.09, long + 0.2, last ? long * 0.7 : 0.4)
      o.connect(filter(s.ctx, 'lowpass', V.bass.lowpassHz)).connect(e).connect(s.out)
      bowed(s, from, over, long, V.held.peak * (full >= 3 ? 1.5 : 0.9), V.held.lowpassHz * (full >= 3 ? 1.5 : 1), last ? 0.12 : 0.35)
      if (last) { bowed(s, from, over.map((n) => n + 12), long, V.held.peak, V.high.lowpassHz, 0.15); over.forEach((n, j) => bell(s, from + j * 0.07, up(n + 24), 3.4, 0.7)) }
    }
  })
}

/** The camera that takes the photograph: the hiss of its flash, and its shutter, open and shut. */
export function cameraTakes(s: Strike): void {
  const air = noise(s, s.t, 0.3), a = envelope(s.ctx)
  strike(a.gain, s.t, 0.5, 0.005, 0.3)
  air.connect(filter(s.ctx, 'bandpass', 3400, 0.8)).connect(a).connect(s.out)
  for (const [at, hz, peak] of [[0, 1700, 1], [0.085, 1150, 0.8]] as const) {
    const n = noise(s, s.t + at, 0.03), e = envelope(s.ctx)
    strike(e.gain, s.t + at, peak, 0.004, 0.03)
    n.connect(filter(s.ctx, 'bandpass', hz, 1.6)).connect(e).connect(s.out)
  }
  const body = gain(s.ctx, 0.6), o = osc(s, 'sine', 210, s.t, 0.07), e = envelope(s.ctx)
  strike(e.gain, s.t, 1, 0.004, 0.07)
  o.connect(e).connect(body).connect(s.out)
}
