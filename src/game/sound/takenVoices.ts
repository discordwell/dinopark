/** R385: the blow that kills him, by ear: its weight against his chest, his breath driven out, his back on the wet ground, and no breath to be had after it. */
import { TAKEN } from '../../core/data/taken.ts'
import { envelope, filter, gain, noise, osc, type Strike, strike, swell } from './synth.ts'

const LEVEL = 0.75
const air = (s: Strike, at: number, seconds: number, type: BiquadFilterType, hz: number, q: number, level: number, rise: number): void => {
  const e = envelope(s.ctx)
  swell(e.gain, s.t + at, level, rise, seconds, seconds - rise)
  noise(s, s.t + at, seconds + 0.05).connect(filter(s.ctx, type, hz, q)).connect(e).connect(s.out)
}
const thud = (s: Strike, at: number, hz: number, level: number, seconds: number): void => {
  const o = osc(s, 'sine', hz * 2, s.t + at, seconds), e = envelope(s.ctx)
  o.frequency.exponentialRampToValueAtTime(hz, s.t + at + seconds * 0.4)
  strike(e.gain, s.t + at, level, 0.004, seconds)
  o.connect(e).connect(s.out)
}

export const thrown = (given: Strike): void => {
  const out = gain(given.ctx, LEVEL), s = { ...given, out }
  out.connect(given.out)
  // The blow, and what it leaves of his breath.
  thud(s, 0, 62, 1, 0.3)
  air(s, 0, 0.09, 'lowpass', 1500, 0.8, 0.9, 0.006)
  air(s, 0.03, 0.3, 'bandpass', 820, 1.5, 0.7, 0.03)
  // The ground.
  const down = TAKEN.fall.seconds
  thud(s, down, 48, 1.15, 0.42)
  air(s, down, 0.24, 'lowpass', 620, 0.7, 1, 0.006)
  air(s, down + 0.02, 0.4, 'highpass', 2600, 0.6, 0.16, 0.02)
  air(s, down + 0.03, 0.22, 'bandpass', 520, 1.8, 0.6, 0.02)
  // Twice he tries for air, and gets none.
  air(s, down + 0.62, 0.26, 'bandpass', 1250, 5, 0.2, 0.2)
  air(s, down + 1.06, 0.34, 'bandpass', 1420, 6, 0.24, 0.28)
}
