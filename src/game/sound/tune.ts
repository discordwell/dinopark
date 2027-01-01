/**
 * Unit `shell`. The day's tune played: a small fairground waltz, its notes written as it goes by the
 * score (score.ts), each played on its instrument here. Layers come in as the park grows. It stops
 * dead when told to, mid-phrase: the claw does not wait for a cadence.
 */
import { MIX, TUNE } from '../../core/data/sound.ts'
import { createScore, type Note } from './score.ts'
import { filter, envelope, gain, noise, osc, seeded, type Strike, strike } from './synth.ts'
import { struck } from './voices.ts'

export interface Tune {
  /** Schedules the tune up to `until` at the park's growth (0 to 1). */
  play(growth: number, now: number, until: number): void
  /** Silences it at `at`, whatever it was in the middle of. */
  stop(at: number): void
}

const beat = 60 / TUNE.bpm
const bar = beat * TUNE.beatsPerBar

export function createTune(ctx: BaseAudioContext, out: AudioNode, rng: () => number, startAt: number): Tune {
  const bus = gain(ctx, 1)
  bus.connect(out)
  const s: Strike = { ctx, out: bus, t: 0, rng }
  const score = createScore(seeded(Math.floor(rng() * 2 ** 32)))
  let next = startAt
  let stopped = false

  const marimba = (hz: number, t: number, velocity: number): void => {
    const m = TUNE.marimba
    struck({ ...s, t }, hz, m.partials.map(([r, g, sec]) => [r, g, sec * (hz < 300 ? 1.5 : 1)] as const), m.gain * velocity)
    const n = noise(s, t, 0.01)
    const e = envelope(ctx)
    strike(e.gain, t, m.tick * velocity, 0.0005, 0.01)
    n.connect(filter(ctx, 'bandpass', m.tickHz, 2)).connect(e).connect(bus)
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

  /** A held note's shape: up over `attack`, held for the note, down over `release`. */
  const held = (t: number, seconds: number, peak: number, attack: number, release: number): GainNode => {
    const e = envelope(ctx)
    e.gain.setValueAtTime(0, t)
    e.gain.linearRampToValueAtTime(peak, t + attack)
    e.gain.setValueAtTime(peak, t + Math.max(attack, seconds - release))
    e.gain.linearRampToValueAtTime(0, t + seconds)
    e.connect(bus)
    return e
  }
  const flute = (hz: number, t: number, seconds: number, velocity: number): void => {
    const f = TUNE.flute
    const e = held(t, seconds, f.gain * velocity, f.attack, f.release)
    const tone = osc(s, 'sine', hz, t, seconds)
    tone.connect(e)
    if (seconds > f.vibratoAfter) {
      const lfo = osc({ ...s, t: t + f.vibratoAfter }, 'sine', f.vibratoHz, t + f.vibratoAfter, seconds - f.vibratoAfter)
      lfo.connect(gain(ctx, f.vibratoCents)).connect(tone.detune)
    }
    osc(s, 'sine', hz * 2, t, seconds).connect(gain(ctx, f.octave)).connect(e)
    const breath = noise(s, t, f.breathSeconds)
    const be = envelope(ctx)
    strike(be.gain, t, f.breath * velocity * f.gain, 0.01, f.breathSeconds)
    breath.connect(filter(ctx, 'bandpass', hz * 2, 2)).connect(be).connect(bus)
  }
  const musette = (hz: number, t: number, seconds: number, velocity: number): void => {
    const m = TUNE.musette
    const e = held(t, seconds, m.gain * velocity, m.attack, m.release)
    const lp = filter(ctx, 'lowpass', m.lowpassHz, 0.7)
    lp.connect(e)
    for (const cents of [-m.detuneCents, m.detuneCents]) {
      const reed = osc(s, 'sawtooth', hz, t, seconds)
      reed.detune.setValueAtTime(cents, t)
      reed.connect(lp)
    }
  }

  function play(note: Note, t: number): void {
    const seconds = note.beats * beat
    switch (note.voice) {
      case 'bass':
        return bass(note.hz, t, note.velocity)
      case 'marimba':
        return marimba(note.hz, t, note.velocity * (note.melody ? TUNE.marimba.lead : 1))
      case 'flute':
        return flute(note.hz, t, seconds, note.velocity)
      case 'musette':
        return musette(note.hz, t, seconds, note.velocity)
      case 'celesta':
        return struck({ ...s, t }, note.hz, TUNE.celesta.partials, TUNE.celesta.gain * note.velocity)
      case 'bells':
        return struck({ ...s, t }, note.hz, TUNE.celesta.partials, TUNE.celesta.gain * 0.5 * note.velocity)
      case 'shaker':
        return shaker(t, note.velocity)
    }
  }

  return {
    play(growth, now, until) {
      if (stopped) return
      next = Math.max(next, now)
      while (next < until) {
        for (const note of score.bar(growth).notes) play(note, next + note.beat * beat + human())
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
