/** A pane of the glass tunnel in the dark (R351): struck, starred, giving, and gone. What breaks in it is ticks, quick and then slower. */
import { GLASS_SOUND as G } from '../../core/data/glassSound.ts'
import { pane, tick } from './glassVoices.ts'
import { between, envelope, filter, noise, osc, strike, swell, type Strike } from './synth.ts'

/** A blow that it still takes: `count`, how broken it is after, 0 to 2. */
export function paneStruck(s: Strike): void {
  const broken = s.count ?? 0
  pane(s, s.t, 3, broken * 0.42)
  if (broken) crackRuns(s, s.t + 0.012, broken === 1 ? 9 : 22, broken === 1 ? 0.22 : 0.55)
}
/** Cracks going out through it, quick and then slower. */
function crackRuns(s: Strike, from: number, n: number, seconds: number): void {
  for (let i = 0; i < n; i++) { const u = (i / n) ** 1.7; tick(s, from + u * seconds + s.rng() * 0.012, between(s.rng, G.crackHz), 0.75 * (1 - u * 0.6), 0.008 + s.rng() * 0.014) }
}
/** It is giving: the frame groans, and there are ticks in it, more and more of them. What he hears before it goes. */
export function paneGives(s: Strike): void {
  const long = G.givesSeconds
  for (const [hz, to, peak] of G.groan) {
    const o = osc(s, 'sawtooth', hz, s.t, long), e = envelope(s.ctx), f = filter(s.ctx, 'bandpass', hz * 3.1, 6)
    o.frequency.linearRampToValueAtTime(to, s.t + long)
    swell(e.gain, s.t, peak, long * 0.35, long, long * 0.2)
    o.connect(f).connect(e).connect(s.out)
  }
  for (let i = 0; i < 26; i++) tick(s, s.t + long * (i / 26) ** 0.62 + s.rng() * 0.03, between(s.rng, G.crackHz), 0.25 + 0.5 * (i / 26), 0.012)
}
/** It is gone: all of it at once, and then the floor. */
export function paneGone(s: Strike): void {
  pane(s, s.t, 3, 1)
  const n = noise(s, s.t, 0.5), e = envelope(s.ctx)
  strike(e.gain, s.t, 1, 0.002, 0.34)
  n.connect(filter(s.ctx, 'highpass', 2100, 0.7)).connect(e).connect(s.out)
  for (let i = 0; i < 46; i++) {
    const t = s.t + 0.05 + s.rng() ** 1.6 * 1.25, hz = between(s.rng, G.shardHz), long = 0.05 + s.rng() * 0.12, o = osc(s, 'sine', hz, t, long), g = envelope(s.ctx)
    strike(g.gain, t, 0.13 * (1 - (t - s.t) / 1.7), 0.0008, long)
    o.connect(g).connect(s.out)
    if (i % 3 === 0) tick(s, t, hz * 1.3, 0.3, 0.01)
  }
}
