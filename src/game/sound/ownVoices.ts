/** What the player built, heard at night (R287, R294; numbers in src/core/data/ownSound.ts): his gondola's motor, horn and cabins, and a fountain that still runs. */
import { OWN_SOUND as O } from '../../core/data/ownSound.ts'
import type { SoundName } from '../../contract/view.ts'
import { between, envelope, filter, gain, noise, osc, shaper, strike, swell, tremolo, type Strike } from './synth.ts'

const into = (s: Strike, level: number): Strike => { const g = gain(s.ctx, level); g.connect(s.out); return { ...s, out: g } }
const later = (s: Strike, seconds: number): Strike => ({ ...s, t: s.t + seconds })

/** Struck iron: a short burst through a band, and its ring. */
function clang(s: Strike, hz: number, seconds: number, peak: number): void {
  const e = envelope(s.ctx)
  strike(e.gain, s.t, peak, 0.004, 0.09)
  noise(s, s.t, 0.1).connect(filter(s.ctx, 'bandpass', hz * 1.6, 1.4)).connect(e).connect(s.out)
  for (const [k, share, lasts] of [[1, 0.6, 1], [1.51, 0.32, 0.7], [2.37, 0.2, 0.45]] as const) {
    const o = osc(s, 'triangle', hz * k * (0.985 + s.rng() * 0.03), s.t, seconds * lasts), r = envelope(s.ctx)
    strike(r.gain, s.t, peak * share, 0.004, seconds * lasts)
    o.connect(r).connect(s.out)
  }
}
function thud(s: Strike, hz: number, toHz: number, seconds: number, peak: number): void {
  const o = osc(s, 'sine', hz, s.t, seconds), e = envelope(s.ctx)
  o.frequency.exponentialRampToValueAtTime(toHz, s.t + seconds)
  strike(e.gain, s.t, peak, 0.005, seconds)
  o.connect(e).connect(s.out)
}
/** A mains motor turning over at `hz`, for so long, its ends laid over the grain before it and after. */
function turning(s: Strike, hz: number, wheelHz: number, seconds: number, low: number, air: number): void {
  const e = envelope(s.ctx), lap = seconds * 0.34
  swell(e.gain, s.t, 1, lap, seconds, lap)
  e.connect(s.out)
  const beat = tremolo(s, wheelHz, 0.4, seconds)
  beat.connect(filter(s.ctx, 'lowpass', low, 0.9)).connect(e)
  for (const [k, share, type] of [[1, 0.9, 'sawtooth'], [2, 0.6, 'triangle'], [3.02, 0.26, 'sawtooth'], [6, 0.1, 'sine']] as const) osc(s, type, hz * k * (0.997 + s.rng() * 0.006), s.t, seconds).connect(gain(s.ctx, share)).connect(beat)
  // The cable over its sheaves.
  noise(s, s.t, seconds).connect(filter(s.ctx, 'bandpass', 840, 1.1)).connect(tremolo(s, wheelHz * 0.63, 0.7, seconds)).connect(gain(s.ctx, air)).connect(e)
}
function runUp(s: Strike, from: number, to: number, seconds: number, peak: number): void {
  const o = osc(s, 'sawtooth', from, s.t, seconds), e = envelope(s.ctx)
  o.frequency.exponentialRampToValueAtTime(to, s.t + seconds * 0.9)
  swell(e.gain, s.t, peak, 0.12, seconds, seconds * 0.35)
  o.connect(shaper(s.ctx, 2.2)).connect(filter(s.ctx, 'lowpass', 420, 1)).connect(e).connect(s.out)
}
/** Iron under a weight, that gives a little: a bowed note that catches. */
function creak(s: Strike, [low, high]: readonly [number, number], seconds: number, peak: number): void {
  const a = between(s.rng, [low, high]), b = a * between(s.rng, [0.72, 1.3])
  const o = osc(s, 'sawtooth', a, s.t, seconds), e = envelope(s.ctx)
  o.frequency.linearRampToValueAtTime(b, s.t + seconds * 0.7)
  swell(e.gain, s.t, peak, seconds * 0.25, seconds, seconds * 0.4)
  o.connect(tremolo(s, between(s.rng, [21, 34]), 0.95, seconds, 'square')).connect(filter(s.ctx, 'bandpass', a * 4.2, 5)).connect(e).connect(s.out)
}
function horn(s: Strike): void {
  const v = O.horn, e = envelope(s.ctx)
  swell(e.gain, s.t, 0.5, 0.05, v.seconds, 0.12)
  const grit = shaper(s.ctx, 3)
  grit.connect(filter(s.ctx, 'lowpass', 1500, 0.8)).connect(e).connect(s.out)
  for (const hz of v.hz) for (const off of [0.996, 1.005]) osc(s, 'sawtooth', hz * off, s.t, v.seconds).connect(gain(s.ctx, 0.2)).connect(grit)
}
function water(s: Strike): void {
  const v = O.water, e = envelope(s.ctx)
  swell(e.gain, s.t, 1, v.seconds * 0.36, v.seconds, v.seconds * 0.36)
  e.connect(s.out)
  noise(s, s.t, v.seconds).connect(filter(s.ctx, 'bandpass', between(s.rng, [620, 760]), 0.6)).connect(gain(s.ctx, 0.8)).connect(e)
  noise(s, s.t, v.seconds).connect(filter(s.ctx, 'highpass', 2600)).connect(tremolo(s, between(s.rng, [5, 9]), 0.6, v.seconds)).connect(gain(s.ctx, 0.22)).connect(e)
}

/** Rain on thin boards close over the head: a low rush, and the drops one hears each. */
function onTheRoof(s: Strike): void {
  const v = O.rain, e = envelope(s.ctx)
  swell(e.gain, s.t, 1, v.seconds * 0.38, v.seconds, v.seconds * 0.38)
  e.connect(s.out)
  noise(s, s.t, v.seconds).connect(filter(s.ctx, 'bandpass', 310, 0.7)).connect(gain(s.ctx, 0.5)).connect(e)
  for (let k = 0; k < v.taps; k++) {
    const t = s.t + s.rng() * (v.seconds - 0.05), tap = envelope(s.ctx)
    strike(tap.gain, t, 0.25 + 0.75 * s.rng() * s.rng(), 0.001, 0.03)
    noise(s, t, 0.04).connect(filter(s.ctx, 'bandpass', between(s.rng, [420, 1300]), 4)).connect(tap).connect(e)
  }
}

type OwnCue = Extract<SoundName, `cable.${string}` | 'fountain.falls'>
export const OWN_VOICE: Readonly<Record<OwnCue, (s: Strike) => void>> = {
  'cable.horn': (s) => horn(into(s, O.horn.level)),
  'cable.starts': (s) => { const i = into(s, O.starts.level); clang(i, 210, 0.3, 0.8); thud(i, 90, 42, 0.2, 0.9); runUp(later(i, 0.12), O.starts.fromHz, O.starts.hz, O.starts.seconds, 0.8) },
  'cable.stops': (s) => { const i = into(s, O.stops.level); clang(i, 180, 0.26, 0.7); runUp(i, O.hum.hz, O.stops.toHz, O.stops.seconds, 0.7) },
  'cable.dies': (s) => {
    const i = into(s, O.dies.level)
    thud(i, 130, 30, 0.45, 1); clang(i, 145, 0.9, 0.9); clang(later(i, 0.09), 233, 0.6, 0.5)
    runUp(i, O.hum.hz, 9, O.dies.seconds, 0.8)
    creak(later(i, 0.7), O.creak.hz, 1.3, 0.6)
  },
  'cable.hum': (s) => turning(into(s, O.hum.level), O.hum.hz, O.hum.wheelHz, O.hum.seconds, 380, 0.34),
  'cable.idles': (s) => turning(into(s, O.idles.level), O.idles.hz, O.hum.wheelHz * 0.5, O.hum.seconds, 260, 0.06),
  'cable.motor': (s) => turning(into(s, O.motor.level), O.motor.hz, O.hum.wheelHz * 0.8, O.hum.seconds, 300, 0.12),
  'cable.clunk': (s) => { const i = into(s, O.clunk.level); thud(i, 110, 52, 0.22, 0.9); clang(i, 164, 0.5, 0.7); creak(later(i, 0.12), O.creak.hz, 0.6, 0.35) },
  'cable.mast': (s) => {
    const i = into(s, O.mast.level)
    for (let k = 0; k < O.mast.ticks; k++) clang(later(i, k * O.mast.gap), 330 + 30 * (k % 2), 0.12, 0.5)
    creak(later(i, O.mast.ticks * O.mast.gap), O.creak.hz, 1.1, 0.7)
  },
  'cable.creak': (s) => creak(into(s, O.creak.level), O.creak.hz, O.creak.seconds, 1),
  'cable.rung': (s) => clang(into(s, O.rung.level), O.rung.hz * between(s.rng, [0.94, 1.06]), 0.14, 0.7),
  'cable.rain': (s) => onTheRoof(into(s, O.rain.level)),
  'fountain.falls': (s) => water(into(s, O.water.level)),
}
