/** A rocket that opens over the zoo on the town's last evening (R382), as one hears it from the ground: a soft far thump, and then the crackle of its sparks going out. */
import { ROCKET_SOUND } from '../../core/data/lineSound.ts'
import { envelope, filter, noise, osc, strike, type Strike } from './synth.ts'

export function rocketOpens(s: Strike): void {
  const v = ROCKET_SOUND, o = osc(s, 'sine', v.hz, s.t, v.seconds), e = envelope(s.ctx)
  o.frequency.exponentialRampToValueAtTime(v.toHz, s.t + v.seconds)
  strike(e.gain, s.t, 1, 0.012, v.seconds)
  o.connect(e).connect(s.out)
  const air = noise(s, s.t, 0.5), a = envelope(s.ctx)
  strike(a.gain, s.t, 0.35, 0.01, 0.5)
  air.connect(filter(s.ctx, 'lowpass', 420, 0.7)).connect(a).connect(s.out)
  for (let i = 0; i < v.sparks; i++) {
    const at = s.t + 0.16 + (i / v.sparks) * v.fizzes + s.rng() * 0.07, n = noise(s, at, 0.05), g = envelope(s.ctx)
    strike(g.gain, at, 0.24 * (1 - i / v.sparks) + 0.04, 0.001, 0.022 + s.rng() * 0.03)
    n.connect(filter(s.ctx, 'bandpass', 2600 + s.rng() * 3200, 3)).connect(g).connect(s.out)
  }
}
