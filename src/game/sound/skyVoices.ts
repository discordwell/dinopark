/** The cliffs' two sounds by day (R275): a pteranodon's cry over the net, and one going into the water after a fish. */
import { SKY_SOUND } from '../../core/data/skySound.ts'
import { envelope, filter, formantVoice, gain, noise, swell, tremolo, vibrato, type Strike } from './synth.ts'

/** A sea eagle's cry in a longer throat: one drawn note that breaks downward, then short ones after it. */
export function cry(s: Strike): void {
  const v = SKY_SOUND.cry
  const own = 1 + (s.rng() - 0.5) * v.spread, short = Math.round(v.after[0] + s.rng() * (v.after[1] - v.after[0]))
  let t = s.t
  for (let i = 0; i <= short; i++) {
    const seconds = i ? v.shortSeconds : v.longSeconds * (0.85 + s.rng() * 0.3), hz = v.hz * own * (i ? 0.92 - i * 0.03 : 1)
    const rasp = tremolo({ ...s, t }, v.raspHz * (0.9 + s.rng() * 0.2), v.rasp, seconds + 0.05, 'triangle')
    rasp.connect(s.out)
    const { source, level } = formantVoice({ ...s, out: rasp }, hz, v.formants, v.formantQ, t, seconds + 0.06)
    source.frequency.setValueAtTime(hz * 0.82, t)
    source.frequency.exponentialRampToValueAtTime(hz * 1.12, t + seconds * 0.22)
    source.frequency.exponentialRampToValueAtTime(hz * v.breaksTo, t + seconds)
    vibrato({ ...s, t }, source, 9, 40, seconds)
    swell(level.gain, t, i ? 1.1 : 1.8, 0.02, seconds, seconds * 0.4)
    const breath = noise(s, t, seconds), e = envelope(s.ctx)
    swell(e.gain, t, v.breath, 0.02, seconds, seconds * 0.5)
    breath.connect(filter(s.ctx, 'bandpass', v.formants[1]!, 1.6)).connect(e).connect(s.out)
    t += seconds + v.gapSeconds
  }
}

/** Into the water: a slap, a spout that falls back, and drops. */
export function plunge(s: Strike): void {
  const v = SKY_SOUND.plunge
  const slap = noise(s, s.t, v.seconds), lp = filter(s.ctx, 'lowpass', v.fromHz, 0.8), e = envelope(s.ctx)
  lp.frequency.setValueAtTime(v.fromHz, s.t)
  lp.frequency.exponentialRampToValueAtTime(v.toHz, s.t + v.seconds)
  e.gain.setValueAtTime(0.0001, s.t)
  e.gain.exponentialRampToValueAtTime(1, s.t + 0.012)
  e.gain.exponentialRampToValueAtTime(0.0001, s.t + v.seconds)
  slap.connect(lp).connect(e).connect(s.out)
  for (let i = 0; i < v.drops; i++) {
    const t = s.t + v.seconds * 0.4 + s.rng() * v.dropsOver, drop = noise(s, t, 0.03), de = envelope(s.ctx)
    swell(de.gain, t, 0.5 * s.rng(), 0.003, 0.03, 0.02)
    drop.connect(filter(s.ctx, 'bandpass', 1600 + s.rng() * 2400, 9)).connect(gain(s.ctx, 3)).connect(de).connect(s.out)
  }
}
