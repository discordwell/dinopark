/** R432: the kettle and the gramophone of those who sit by the road of an evening (CAMP_SOUND, src/core/data/campSound.ts), heard from close by and very low. */
import { CAMP_RECORDS, CAMP_SOUND, campPhrase } from '../../core/data/campSound.ts'
import { envelope, filter, gain, noise, osc, strike, swell, vibrato, type Strike } from './synth.ts'

const into = (s: Strike, level: number): Strike => {
  const g = gain(s.ctx, level)
  g.connect(s.out)
  return { ...s, out: g }
}

/** Four bars out of the horn. `count`: which record, and which of its phrases (campCount). */
export function campWaltz(given: Strike): void {
  const V = CAMP_SOUND.waltz, { record, phrase } = campPhrase(given.count ?? 0), { beat, phrases } = CAMP_RECORDS[record]!, { tune, bass } = phrases[phrase]!, s = into(given, V.level)
  const low = filter(s.ctx, 'highpass', V.horn[0]), high = filter(s.ctx, 'lowpass', V.horn[1]), long = beat * 12, up = (n: number): number => V.hz * 2 ** (n / 12)
  low.connect(high).connect(s.out)
  const sung = (t: number, note: number, seconds: number, peak: number, type: OscillatorType): void => {
    const o = osc(s, type, up(note), t, seconds + 0.1), e = envelope(s.ctx)
    swell(e.gain, t, peak, 0.05, seconds, 0.09)
    // The plate is a hair off its middle.
    vibrato({ ...s, t }, o, 1 / V.turn, V.wow, seconds + 0.1)
    o.connect(e).connect(low)
  }
  let t = s.t
  for (const [note, beats] of tune) {
    if (note !== null) { sung(t, note + 12, beats * beat * 0.94, 0.5, 'sawtooth'); sung(t, note + 12, beats * beat * 0.94, 0.42, 'triangle') }
    t += beats * beat
  }
  bass.forEach((b, bar) => {
    const at = s.t + bar * 3 * beat
    sung(at, b, beat * 0.8, V.bass, 'triangle')
    for (const k of [1, 2]) for (const n of [4, 7]) sung(at + k * beat, b + n + 12, beat * 0.45, V.chord, 'triangle')
  })
  const air = envelope(s.ctx)
  swell(air.gain, s.t, V.hiss, 0.05, long, 0.05)
  noise(s, s.t, long).connect(filter(s.ctx, 'bandpass', 3600, 0.6)).connect(air).connect(s.out)
  for (let turn = 0.2; turn < long; turn += V.turn) V.scratch.forEach((peak, k) => {
    const e = envelope(s.ctx)
    strike(e.gain, s.t + turn + k * 0.07, peak, 0.001, 0.014)
    noise(s, s.t + turn + k * 0.07, 0.05).connect(filter(s.ctx, 'bandpass', 1900, 1.6)).connect(e).connect(s.out)
  })
}

/** It hisses, and is about to have a note, and has it; and is taken off. */
export function campKettle(given: Strike): void {
  const V = CAMP_SOUND.kettle, s = into(given, V.level), { from, seconds, hz, level } = V.note, end = from + seconds
  const air = envelope(s.ctx), band = filter(s.ctx, 'bandpass', 1500, 0.9)
  swell(air.gain, s.t, 0.16, V.hiss * 0.8, end, 0.35)
  band.frequency.setValueAtTime(1100, s.t)
  band.frequency.linearRampToValueAtTime(2300, s.t + end)
  noise(s, s.t, end + 0.4).connect(band).connect(air).connect(s.out)
  for (const [times, part] of [[1, 1], [1.503, 0.3]] as const) {
    const o = osc(s, 'sine', hz[0] * times, s.t + from, seconds + 0.4), e = envelope(s.ctx)
    swell(e.gain, s.t + from, level * part, seconds * 0.7, seconds, 0.3)
    o.frequency.linearRampToValueAtTime(hz[1] * times, s.t + from + seconds * 0.8)
    vibrato({ ...s, t: s.t + from }, o, 7, 22, seconds + 0.3)
    o.connect(e).connect(s.out)
  }
}
