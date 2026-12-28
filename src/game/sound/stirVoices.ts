/** 2026-12-23: what stirs in the night where nothing hunts near you (STIR_SOUND, src/core/data/stirSound.ts; src/core/breach/stirs.ts), each made from the synth's pieces, heard where it stands. */
import type { SoundName } from '../../contract/view.ts'
import { STIR_SOUND as V } from '../../core/data/stirSound.ts'
import { between, envelope, filter, gain, noise, osc, type Strike, strike, swell } from './synth.ts'

const into = (s: Strike, level: number): Strike => {
  const g = gain(s.ctx, level)
  g.connect(s.out)
  return { ...s, out: g }
}

/** One struck thing: a tone and its overtones dying, under a tap. */
function struck(s: Strike, at: number, hz: number, over: readonly (readonly [number, number])[], seconds: number, peak: number): void {
  for (const [times, share] of [[1, 1] as const, ...over]) {
    const e = envelope(s.ctx)
    strike(e.gain, s.t + at, peak * share, 0.003, seconds / Math.sqrt(times))
    osc(s, 'sine', hz * times, s.t + at, seconds + 0.05).connect(e).connect(s.out)
  }
}
function tap(s: Strike, at: number, hz: number, seconds: number, peak: number, q: number): void {
  const e = envelope(s.ctx)
  strike(e.gain, s.t + at, peak, 0.002, seconds)
  noise(s, s.t + at, seconds + 0.03).connect(filter(s.ctx, 'bandpass', hz, q)).connect(e).connect(s.out)
}

export type StirCue = Extract<SoundName, `stir.${string}`>

export const STIR_VOICE: Readonly<Record<StirCue, (s: Strike) => void>> = {
  // The tune children ran to, a note slower and a shade flatter each time, and it does not get to its end.
  'stir.stall': (given) => {
    const [s, v] = [into(given, V.stall.level), V.stall]
    const horn = filter(s.ctx, 'bandpass', v.hornHz, v.hornQ)
    horn.connect(s.out)
    let at = 0
    v.notes.forEach((step, i) => {
      const flat = -v.sinksCents * i * i
      struck({ ...s, out: horn as unknown as typeof s.out }, at, v.baseHz * 2 ** ((step * 100 + flat) / 1200), v.over, v.ring, 1)
      at += v.beat * v.slows ** i
    })
    tap(s, at, 900, 0.05, 0.5, 1)
  },
  'stir.flag': (given) => {
    const [s, v] = [into(given, V.flag.level), V.flag]
    let at = 0
    for (let i = 0; i < v.knocks; i++) {
      struck(s, at, v.hz * (0.99 + s.rng() * 0.02), v.over, v.ring, 0.6 + s.rng() * 0.4)
      at += between(s.rng, v.gap)
    }
  },
  'stir.bin': (given) => {
    const [s, v] = [into(given, V.bin.level), V.bin]
    tap(s, 0, v.fallHz, 0.16, 1.4, 1.2)
    struck(s, 0, v.shellHz, v.over, 0.5, 0.8)
    // It rolls, a rib at a time, and rocks to a stop.
    let [at, gap] = [0.28, 0.07]
    for (let i = 0; i < v.ribs; i++) {
      tap(s, at, v.ribHz * (0.9 + s.rng() * 0.2), 0.04, 0.55 * (1 - i / (v.ribs + 2)), 3)
      gap *= 1.13
      at += gap
    }
  },
  'stir.bough': (given) => {
    const [s, v] = [into(given, V.bough.level), V.bough]
    v.cracks.forEach((at, i) => tap(s, at, v.crackHz * (1 - i * 0.18), 0.03, 1.2 - i * 0.25, 2))
    const e = envelope(s.ctx)
    swell(e.gain, s.t + v.fallsAt, 0.5, v.fallSeconds * 0.6, v.fallSeconds, 0.1)
    noise(s, s.t + v.fallsAt, v.fallSeconds).connect(filter(s.ctx, 'bandpass', v.leavesHz, 0.6)).connect(e).connect(s.out)
    struck(s, v.thudAt, v.thudHz, [], 0.16, 1)
  },
  'stir.lamp': (given) => {
    const [s, v] = [into(given, V.lamp.level), V.lamp]
    for (const [at, seconds] of v.buzzes) {
      const e = envelope(s.ctx)
      swell(e.gain, s.t + at, 0.5, 0.02, seconds, 0.03)
      osc(s, 'sawtooth', v.humHz, s.t + at, seconds).connect(filter(s.ctx, 'bandpass', v.humHz * 9, 1.2)).connect(e).connect(s.out)
      tap(s, at, 3800, 0.012, 0.6, 2)
    }
    tap(s, v.diesAt, 2200, 0.03, 1, 3)
  },
  'stir.owl': (given) => {
    const [s, v] = [into(given, V.owl.level), V.owl]
    for (const [at, seconds] of v.hoots) {
      const e = envelope(s.ctx), o = osc(s, 'sine', v.hz, s.t + at, seconds + 0.12), air = envelope(s.ctx)
      swell(e.gain, s.t + at, 0.5, 0.07, seconds, 0.1)
      o.frequency.exponentialRampToValueAtTime(v.hz * v.sinks, s.t + at + seconds)
      o.connect(e).connect(s.out)
      swell(air.gain, s.t + at, 0.05, 0.05, seconds, 0.1)
      noise(s, s.t + at, seconds + 0.12).connect(filter(s.ctx, 'bandpass', v.breathHz, 1.4)).connect(air).connect(s.out)
    }
  },
  'stir.small': (given) => {
    const [s, v] = [into(given, V.small.level), V.small]
    for (let i = 0; i < v.feet; i++) tap(s, i * v.gap + s.rng() * 0.03, between(s.rng, v.footHz), 0.025, 0.5 + s.rng() * 0.5, 2)
    for (const at of v.chirps) {
      const e = envelope(s.ctx)
      strike(e.gain, s.t + at, 0.5, 0.006, 0.09)
      const o = osc(s, 'triangle', v.chirpHz[0], s.t + at, 0.12)
      o.frequency.exponentialRampToValueAtTime(v.chirpHz[1], s.t + at + 0.08)
      o.connect(e).connect(s.out)
    }
  },
}
