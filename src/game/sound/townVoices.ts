/** R355: past the town's gate (TOWN_SOUND, src/core/data/townSound.ts): shutters folded back against a wall, a house door, and what is still behind the gate he came out of. Each from the synth's pieces, heard where it is. */
import type { SoundName } from '../../contract/view.ts'
import { TOWN_SOUND as V } from '../../core/data/townSound.ts'
import { envelope, filter, gain, noise, osc, strike, swell, type Strike } from './synth.ts'

const into = (s: Strike, level: number): Strike => {
  const g = gain(s.ctx, level)
  g.connect(s.out)
  return { ...s, out: g }
}
/** A short knock of noise through a band. */
function knock(s: Strike, at: number, hz: number, q: number, seconds: number, level: number): void {
  const e = envelope(s.ctx)
  strike(e.gain, at, level, 0.002, seconds)
  noise(s, at, seconds + 0.05).connect(filter(s.ctx, 'bandpass', hz, q)).connect(e).connect(s.out)
}
/** Something heavy set home: a tone that falls. */
function thud(s: Strike, at: number, [from, to]: readonly [number, number], seconds: number, level: number): void {
  const e = envelope(s.ctx), o = osc(s, 'sine', from, at, seconds + 0.05)
  strike(e.gain, at, level, 0.003, seconds)
  o.frequency.exponentialRampToValueAtTime(to, at + seconds)
  o.connect(e).connect(s.out)
}
/** A hinge that wants oil. */
function hinge(s: Strike, h: { readonly at: number; readonly seconds: number; readonly hz: readonly [number, number]; readonly gain: number }): void {
  const e = envelope(s.ctx), o = osc(s, 'sawtooth', h.hz[0], s.t + h.at, h.seconds + 0.1)
  swell(e.gain, s.t + h.at, h.gain, h.seconds * 0.3, h.seconds * 0.7, 0.08)
  o.frequency.linearRampToValueAtTime(h.hz[1], s.t + h.at + h.seconds * 0.6)
  o.frequency.linearRampToValueAtTime(h.hz[0] * 0.9, s.t + h.at + h.seconds)
  o.connect(filter(s.ctx, 'bandpass', (h.hz[0] + h.hz[1]) * 1.6, 2.4)).connect(e).connect(s.out)
}
/** The breath of something large, let out against the steel. */
function breath(s: Strike, v: { readonly at: number; readonly seconds: number; readonly hz: number; readonly gain: number }): void {
  const e = envelope(s.ctx)
  swell(e.gain, s.t + v.at, v.gain, v.seconds * 0.4, v.seconds * 0.4, v.seconds * 0.35)
  noise(s, s.t + v.at, v.seconds * 1.3).connect(filter(s.ctx, 'bandpass', v.hz, 0.8)).connect(e).connect(s.out)
}

export type TownCue = 'town.shutter' | 'town.door' | 'gate.scrapes' | 'gate.leans'

export const TOWN_VOICE: Readonly<Record<TownCue, (s: Strike) => void>> = {
  'town.shutter': (given) => {
    const v = V.shutter, s = into(given, v.level)
    knock(s, s.t, v.bar.hz, 2, v.bar.seconds, v.bar.gain)
    hinge(s, v.hinge)
    for (const at of v.claps) {
      // No two of them fold back as hard.
      const hard = 0.75 + 0.35 * s.rng()
      thud(s, s.t + at, v.clapHz, v.clapSeconds, v.clap * hard)
      knock(s, s.t + at, v.wood.hz * (0.9 + 0.2 * s.rng()), v.wood.q, v.wood.seconds, v.wood.gain * hard)
    }
  },
  'town.door': (given) => {
    const v = V.door, s = into(given, v.level)
    knock(s, s.t, v.latch.hz, 2.5, 0.025, v.latch.gain)
    knock(s, s.t + 0.07, v.latch.hz * 0.8, 2.5, 0.03, v.latch.gain * 0.7)
    hinge(s, v.hinge)
    thud(s, s.t + v.home.at, v.home.hz, v.home.seconds, v.home.gain)
  },
  'gate.scrapes': (given) => {
    const v = V.scrapes, s = into(given, v.level), band = filter(s.ctx, 'bandpass', v.hz[0], v.q), e = envelope(s.ctx)
    // It comes down in jerks, as a claw does that catches on every seam.
    for (let i = 0; i < v.tines; i++) {
      const at = s.t + ((i + 0.3 * s.rng()) / v.tines) * v.seconds
      strike(e.gain, at, v.gain * (0.5 + 0.5 * s.rng()) * (1 - (0.5 * i) / v.tines), 0.02, (v.seconds / v.tines) * 0.8)
    }
    band.frequency.setValueAtTime(v.hz[0], s.t)
    band.frequency.exponentialRampToValueAtTime(v.hz[1], s.t + v.seconds)
    noise(s, s.t, v.seconds + 0.2).connect(band).connect(e).connect(s.out)
    breath(s, v.breath)
  },
  'gate.leans': (given) => {
    const v = V.leans, s = into(given, v.level), band = filter(s.ctx, 'bandpass', v.bandHz, 1.2)
    band.connect(s.out)
    for (const [k, hz] of v.groanHz.entries()) {
      const e = envelope(s.ctx), o = osc(s, 'sawtooth', hz, s.t, v.seconds + 0.2)
      swell(e.gain, s.t, (v.gain * 0.5) / (k + 1), v.seconds * 0.5, v.seconds * 0.3, 0.25)
      o.frequency.linearRampToValueAtTime(hz * 1.12, s.t + v.seconds)
      o.connect(e).connect(band)
    }
    knock(s, s.t + v.tick.at, v.tick.hz, 3, 0.05, v.tick.gain)
    breath(s, v.breath)
  },
}
