/** 2026-12-24: a round going in, heard where it does (ROUND_SOUND, src/core/data/roundSound.ts), each made from the synth's pieces. */
import type { SoundName } from '../../contract/view.ts'
import { ROUND_SOUND as V } from '../../core/data/roundSound.ts'
import { envelope, filter, gain, noise, osc, type Strike, strike, swell } from './synth.ts'

const into = (s: Strike, level: number): Strike => {
  const g = gain(s.ctx, level)
  g.connect(s.out)
  return { ...s, out: g }
}
/** A burst of noise round `hz`. */
function burst(s: Strike, at: number, hz: number, seconds: number, peak: number, q = 1): void {
  const e = envelope(s.ctx)
  strike(e.gain, s.t + at, peak, 0.002, seconds)
  noise(s, s.t + at, seconds + 0.03).connect(filter(s.ctx, 'bandpass', hz, q)).connect(e).connect(s.out)
}
/** A tone that falls from one pitch to another as it dies. */
function falling(s: Strike, at: number, type: 'sine' | 'triangle', from: number, to: number, seconds: number, peak: number): void {
  const e = envelope(s.ctx)
  strike(e.gain, s.t + at, peak, 0.003, seconds)
  const o = osc(s, type, from, s.t + at, seconds + 0.05)
  o.frequency.exponentialRampToValueAtTime(to, s.t + at + seconds)
  o.connect(e).connect(s.out)
}
/** A struck thing's tone and its overtones. */
function rung(s: Strike, hz: number, over: readonly (readonly [number, number])[], seconds: number, peak: number): void {
  for (const [times, share] of [[1, 1] as const, ...over]) falling(s, 0, 'sine', hz * times, hz * times * 0.99, seconds / Math.sqrt(times), peak * share)
}

export type RoundCue = Extract<SoundName, `round.${string}`>

export const ROUND_VOICE: Readonly<Record<RoundCue, (s: Strike) => void>> = {
  'round.earth': (given) => {
    const [s, v] = [into(given, V.earth.level), V.earth]
    falling(s, 0, 'sine', v.thudHz, v.toHz, v.thudSeconds, 1.4)
    burst(s, 0, v.slapHz, v.slapSeconds, 1.3, 0.8)
    // What it threw up comes down again.
    for (let i = 0; i < v.clods; i++) burst(s, 0.24 + 0.3 * s.rng(), v.clodHz * (0.8 + 0.5 * s.rng()), 0.03, 0.35, 1.5)
  },
  'round.water': (given) => {
    const [s, v] = [into(given, V.water.level), V.water]
    falling(s, 0, 'sine', v.plungeHz, v.toHz, v.seconds, 1.2)
    burst(s, 0.02, v.sprayHz, v.spraySeconds, 0.8, 0.5)
  },
  'round.stone': (given) => {
    const [s, v] = [into(given, V.stone.level), V.stone]
    burst(s, 0, v.crackHz, v.crackSeconds, 1.8, 0.7)
    burst(s, 0.012, v.chipHz, 0.05, 0.7, 2)
    const e = envelope(s.ctx)
    swell(e.gain, s.t + 0.02, 0.3, 0.02, v.whineSeconds, 0.12)
    const o = osc(s, 'triangle', v.whineHz[0], s.t + 0.02, v.whineSeconds + 0.1)
    o.frequency.exponentialRampToValueAtTime(v.whineHz[1], s.t + 0.02 + v.whineSeconds)
    o.connect(e).connect(s.out)
  },
  'round.wood': (given) => {
    const [s, v] = [into(given, V.wood.level), V.wood]
    rung(s, v.knockHz, v.over, v.ring, 1.4)
    burst(s, 0.004, v.splitHz, v.splitSeconds, 1, 1.2)
  },
  'round.metal': (given) => {
    const [s, v] = [into(given, V.metal.level), V.metal]
    rung(s, v.hz * (0.92 + 0.16 * s.rng()), v.over, v.ring, 0.9)
    burst(s, 0, v.tapHz, 0.02, 1.4, 1)
  },
  'round.leaves': (given) => {
    const [s, v] = [into(given, V.leaves.level), V.leaves]
    const e = envelope(s.ctx)
    swell(e.gain, s.t, 0.8, 0.01, v.seconds, 0.12)
    noise(s, s.t, v.seconds + 0.15).connect(filter(s.ctx, 'bandpass', v.hz, 0.6)).connect(e).connect(s.out)
  },
}
