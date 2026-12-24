/** The coaster's sounds (R324): a piece of track laid, a chain taking the train up, the train going by at speed, and the people in it as it falls. */
import { COASTER_SOUND } from '../../core/data/coasterSound.ts'
import { between, envelope, filter, noise, osc, strike, vibrato, type Strike } from './synth.ts'

const up = (hz: number, halfTones: number): number => hz * 2 ** (halfTones / 12)

/** Two boards dropped and a rail struck: `count`, the pieces laid, each a step up the scale and round again. */
export function pieceLaid(s: Strike): void {
  const v = COASTER_SOUND.piece, step = v.steps[(s.count ?? 0) % v.steps.length]!
  for (const at of [0, 0.055]) {
    const o = osc(s, 'triangle', v.woodHz * (at ? 1.25 : 1), s.t + at, 0.09), e = envelope(s.ctx)
    o.frequency.exponentialRampToValueAtTime(v.woodHz * 0.6, s.t + at + 0.08)
    strike(e.gain, s.t + at, at ? 0.6 : 0.9, 0.001, 0.08)
    o.connect(e).connect(s.out)
    const n = noise(s, s.t + at, 0.05), f = envelope(s.ctx)
    strike(f.gain, s.t + at, 0.35, 0.001, 0.04)
    n.connect(filter(s.ctx, 'bandpass', 2400, 1.5)).connect(f).connect(s.out)
  }
  for (const [ratio, share, lasts] of [[1, 0.42, 1], [2.71, 0.14, 0.5], [5.2, 0.06, 0.25]] as const) {
    const o = osc(s, 'sine', up(v.railHz, step) * ratio, s.t + 0.06, v.railSeconds * lasts), e = envelope(s.ctx)
    strike(e.gain, s.t + 0.06, share, 0.002, v.railSeconds * lasts)
    o.connect(e).connect(s.out)
  }
}
/** The dogs of a chain, a second of them. */
export function chainPulls(s: Strike): void {
  const v = COASTER_SOUND.chain
  for (let i = 0; i < v.clacks; i++) {
    const t = s.t + i * v.gap, n = noise(s, t, 0.03), e = envelope(s.ctx)
    strike(e.gain, t, i % 2 ? 0.7 : 1, 0.001, 0.025)
    n.connect(filter(s.ctx, 'bandpass', i % 2 ? v.hz : v.hz * 1.2, 5)).connect(e).connect(s.out)
    const o = osc(s, 'triangle', v.lowHz, t, 0.04), f = envelope(s.ctx)
    strike(f.gain, t, 0.5, 0.001, 0.035)
    o.connect(f).connect(s.out)
  }
}
/** Wheels on a rail, coming and gone: `count`, how fast, 1 to 5. */
export function trainRushes(s: Strike): void {
  const v = COASTER_SOUND.rush, fast = Math.min(5, Math.max(1, s.count ?? 3)), long = v.seconds * (1.3 - fast * 0.1)
  const n = noise(s, s.t, long), band = filter(s.ctx, 'bandpass', v.hz[0]!, 0.8), e = envelope(s.ctx)
  band.frequency.linearRampToValueAtTime(v.hz[1]! * (0.6 + fast * 0.13), s.t + long * 0.45)
  band.frequency.linearRampToValueAtTime(v.hz[0]!, s.t + long)
  strike(e.gain, s.t, 0.9, long * 0.42, long)
  n.connect(band).connect(e).connect(s.out)
  for (let i = 0; i < 7; i++) {
    const t = s.t + long * 0.15 + (i * long) / 11, o = osc(s, 'triangle', v.lowHz, t, 0.06), f = envelope(s.ctx)
    strike(f.gain, t, 0.5, 0.002, 0.05)
    o.connect(f).connect(s.out)
  }
}
/** A ride's long dive (R361): over the top with a rattle, a held breath, then the air going down and down, and what it hangs on humming lower with it. `count`: 1 to 5. */
export function divesDown(s: Strike): void {
  const v = COASTER_SOUND.dive, deep = Math.min(5, Math.max(1, s.count ?? 3)), long = v.seconds[0] + ((v.seconds[1] - v.seconds[0]) * (deep - 1)) / 4, from = s.t + 0.26
  for (let i = 0; i < v.rattles; i++) {
    const t = s.t + i * 0.055, o = osc(s, 'square', v.rattleHz * (i % 2 ? 0.75 : 1), t, 0.05), e = envelope(s.ctx)
    strike(e.gain, t, 0.12, 0.002, 0.045)
    o.connect(e).connect(s.out)
  }
  const n = noise(s, from, long), band = filter(s.ctx, 'bandpass', v.fromHz, 1.1), air = envelope(s.ctx)
  band.frequency.exponentialRampToValueAtTime(v.toHz, from + long * 0.86)
  strike(air.gain, from, 1, long * 0.5, long)
  n.connect(band).connect(air).connect(s.out)
  const hum = osc(s, 'triangle', v.humHz[0], from, long), e = envelope(s.ctx)
  hum.frequency.exponentialRampToValueAtTime(v.humHz[1], from + long * 0.9)
  strike(e.gain, from, 0.42, long * 0.35, long)
  hum.connect(e).connect(s.out)
}
/** Four people going down, hands up; none of them in tune. */
export function ridersScream(s: Strike): void {
  const v = COASTER_SOUND.scream
  for (let i = 0; i < v.voices; i++) {
    const t = s.t + s.rng() * 0.16, long = between(s.rng, v.seconds), hz = between(s.rng, v.hz)
    const o = osc(s, 'sawtooth', hz * 0.7, t, long), e = envelope(s.ctx), mouth = filter(s.ctx, 'bandpass', between(s.rng, v.mouthHz), 3)
    o.frequency.exponentialRampToValueAtTime(hz, t + long * 0.22)
    o.frequency.exponentialRampToValueAtTime(hz * 0.62, t + long)
    vibrato({ ...s, t }, o, between(s.rng, [6, 9]), 45, long)
    strike(e.gain, t, 1 / v.voices, long * 0.18, long)
    o.connect(mouth).connect(e).connect(s.out)
  }
}
