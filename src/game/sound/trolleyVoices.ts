/**
 * R384: the keepers' trolley by ear. Four iron wheels on worn rails in a stone pipe: a low roar with a grain in it that climbs as it gathers way, two knocks at each joint, a shriek when it is
 * braked or the corner bites. It is to be the loudest thing he does below ground, and he is to know from it alone how fast he goes. `count` on its rolling is how fast, 1 to 5.
 */
import type { SoundName } from '../../contract/view.ts'
import { envelope, filter, gain, noise, osc, type Strike, strike, swell } from './synth.ts'

export type TrolleyCue = Extract<SoundName, `trolley.${string}` | `dinner.${string}`>
const into = (s: Strike, level: number): Strike => { const g = gain(s.ctx, level); g.connect(s.out); return { ...s, out: g } }
const air = (s: Strike, at: number, seconds: number, type: BiquadFilterType, hz: number, q: number, level: number, rise = seconds * 0.35, fall = seconds * 0.35): BiquadFilterNode => {
  const e = envelope(s.ctx), f = filter(s.ctx, type, hz, q)
  swell(e.gain, s.t + at, level, rise, seconds, fall)
  noise(s, s.t + at, seconds + 0.05).connect(f).connect(e).connect(s.out)
  return f
}
const knock = (s: Strike, at: number, hz: number, q: number, level: number, seconds: number): void => {
  const e = envelope(s.ctx)
  strike(e.gain, s.t + at, level, 0.003, seconds)
  noise(s, s.t + at, seconds + 0.02).connect(filter(s.ctx, 'bandpass', hz, q)).connect(e).connect(s.out)
}
const ring = (s: Strike, at: number, type: OscillatorType, from: number, to: number, level: number, seconds: number): void => {
  const e = envelope(s.ctx), o = osc(s, type, from, s.t + at, seconds + 0.05)
  strike(e.gain, s.t + at, level, 0.004, seconds)
  o.frequency.exponentialRampToValueAtTime(to, s.t + at + seconds)
  o.connect(e).connect(s.out)
}
/** Iron on iron, held: two notes that beat. */
const shriek = (s: Strike, at: number, seconds: number, hz: number, level: number): void => {
  for (const [k, part] of [[1, 0.5], [1.013, 0.4], [2.02, 0.22]] as const) {
    const e = envelope(s.ctx), o = osc(s, 'sawtooth', hz * k, s.t + at, seconds + 0.05)
    swell(e.gain, s.t + at, level * part, seconds * 0.25, seconds, seconds * 0.35)
    o.frequency.linearRampToValueAtTime(hz * k * (0.96 + 0.08 * s.rng()), s.t + at + seconds)
    o.connect(filter(s.ctx, 'bandpass', hz * k * 1.4, 2.4)).connect(e).connect(s.out)
  }
}

export const TROLLEY_VOICE: Readonly<Record<TrolleyCue, (s: Strike) => void>> = {
  // R435: rubber gone hard and a quarter of a ton on it: a low rub over the stone, and twice in a turn the one dry axle, up and then down.
  'dinner.squeaks': (given) => {
    const s = into(given, 0.8), hz = 1180 + 90 * s.rng()
    air(s, 0, 0.85, 'lowpass', 190, 0.8, 0.7, 0.2, 0.35)
    shriek(s, 0.08, 0.22, hz, 0.2)
    shriek(s, 0.4, 0.3, hz * 0.8, 0.15)
    knock(s, 0.62, 300, 1.2, 0.25, 0.06)
  },
  // A joint pulled apart by something that does it with its neck: it bites down, a long wet tear, a bone that goes, and it swallows.
  'dinner.eats': (given) => {
    const s = into(given, 1)
    knock(s, 0, 170, 1, 1, 0.14)
    ring(s, 0, 'sine', 84, 52, 0.7, 0.2)
    for (let i = 0; i < 9; i++) knock(s, 0.24 + i * 0.07 + 0.03 * s.rng(), 620 + 500 * s.rng(), 1.6, 0.5 - i * 0.03, 0.05)
    air(s, 0.2, 0.8, 'bandpass', 520, 0.9, 0.5, 0.15, 0.3)
    if (s.rng() < 0.6) { knock(s, 1.15, 1500, 3, 1, 0.03); knock(s, 1.19, 420, 1.3, 0.9, 0.08) }
    ring(s, 1.6, 'sine', 118, 58, 0.6, 0.34)
    air(s, 1.55, 0.6, 'lowpass', 240, 1, 0.5, 0.12, 0.3)
  },
  // Half a second of it, laid over the next.
  'trolley.rolls': (given) => {
    const fast = Math.min(5, given.count ?? 3) / 5, s = into(given, 0.9)
    air(s, 0, 0.72, 'lowpass', 130 + 210 * fast, 0.9, 0.95, 0.16, 0.26)
    air(s, 0, 0.72, 'bandpass', 340 + 520 * fast, 1.3, 0.42 * fast + 0.12, 0.16, 0.26)
    ring(s, 0, 'triangle', 58 + 44 * fast, 60 + 46 * fast, 0.3, 0.6)
    // A dry axle, once round.
    if (fast < 0.7) knock(s, 0.2 + 0.2 * s.rng(), 1900 + 500 * s.rng(), 9, 0.14, 0.09)
  },
  // Its two axles over a joint, the nearer together the faster it goes.
  'trolley.joint': (given) => {
    const fast = Math.min(5, given.count ?? 3) / 5, s = into(given, 0.85), gap = 0.96 / (1.4 + 7.6 * fast)
    for (const [at, k] of [[0, 1], [Math.min(0.32, gap), 0.86]] as const) { knock(s, at, 760, 1.6, 0.9 * k, 0.05); ring(s, at, 'sine', 150, 92, 0.8 * k, 0.12); ring(s, at, 'triangle', 1240, 1190, 0.12 * k, 0.16) }
  },
  'trolley.takes': (given) => { const s = into(given, 0.7); knock(s, 0, 420, 1.4, 0.9, 0.08); ring(s, 0.02, 'triangle', 520, 500, 0.2, 0.3); knock(s, 0.3, 240, 1, 0.9, 0.1); air(s, 0.32, 0.3, 'bandpass', 900, 2.5, 0.2) },
  'trolley.swings': (given) => {
    const s = into(given, 0.7)
    shriek(s, 0.05, 0.62, 620, 0.22)
    knock(s, 0.78, 380, 1.1, 1.1, 0.1); ring(s, 0.78, 'triangle', 430, 415, 0.4, 0.5)
  },
  'trolley.shrieks': (given) => { const s = into(given, 0.55); shriek(s, 0, 0.55, 2150 + 260 * s.rng(), 0.5); air(s, 0, 0.55, 'highpass', 3600, 0.7, 0.22) },
  'trolley.bangs': (given) => {
    const s = into(given, 1.15)
    ring(s, 0, 'sine', 120, 44, 1.2, 0.6); knock(s, 0, 520, 0.8, 1.3, 0.12); ring(s, 0.01, 'triangle', 346, 338, 0.5, 1.5); ring(s, 0.01, 'triangle', 713, 702, 0.28, 1.1)
    for (let i = 0; i < 5; i++) knock(s, 0.08 + 0.4 * s.rng(), 1500 + 1500 * s.rng(), 5, 0.3, 0.05)
    // And the pipe it is in, giving it back.
    air(s, 0.22, 1.5, 'bandpass', 260, 1.2, 0.35, 0.05, 1.3)
  },
  'trolley.strikes': (given) => {
    const s = into(given, 1)
    ring(s, 0, 'sine', 95, 40, 1.1, 0.4); air(s, 0, 0.22, 'lowpass', 700, 0.8, 1.2, 0.006, 0.2); knock(s, 0.03, 480, 1, 0.9, 0.09)
    // Meal, running out.
    air(s, 0.16, 1.3, 'highpass', 2800, 0.7, 0.26, 0.05, 1.1)
  },
  'trolley.aside': (given) => { const s = into(given, 0.6); air(s, 0, 0.7, 'bandpass', 640, 0.9, 0.8, 0.12, 0.4); knock(s, 0.5, 260, 0.9, 0.7, 0.1) },
}
