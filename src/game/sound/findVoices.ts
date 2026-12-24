/** 2026-12-24: the few things set where a night's way is emptiest (FIND_SOUND, src/core/data/findSound.ts; src/core/journey/finds.ts), each made from the synth's pieces, heard where it stands. */
import type { SoundName } from '../../contract/view.ts'
import { FIND_SOUND as V } from '../../core/data/findSound.ts'
import { envelope, filter, gain, noise, osc, type Strike, strike, swell } from './synth.ts'

const into = (s: Strike, level: number): Strike => {
  const g = gain(s.ctx, level)
  g.connect(s.out)
  return { ...s, out: g }
}

/** The dance on the set; `dying`: its batteries go as it plays. */
function tune(given: Strike, dying: boolean): void {
  const v = V.tune, s = into(given, v.level), speaker = filter(s.ctx, 'bandpass', v.speakerHz, v.q)
  speaker.connect(s.out)
  let at = 0, beat = v.beat as number
  v.notes.forEach(([step, long], i) => {
    const share = i / v.notes.length, cents = dying ? -V.dies.sinksCents * share * share : 0, hz = v.baseHz * 2 ** ((step * 100 + cents) / 1200), seconds = beat * long
    for (const [times, part] of [[1, 1] as const, ...v.over]) {
      const e = envelope(s.ctx)
      swell(e.gain, s.t + at, part * (dying ? 1 - 0.6 * share : 1) * 0.6, 0.03, seconds, 0.06)
      const o = osc(s, 'triangle', hz * times, s.t + at, seconds + 0.08)
      if (dying) o.frequency.linearRampToValueAtTime(hz * times * 0.93, s.t + at + seconds)
      o.connect(e).connect(speaker)
    }
    at += seconds
    if (dying) beat *= V.dies.slows ** 0.5
  })
  const h = envelope(s.ctx)
  swell(h.gain, s.t, v.hiss, 0.05, at, 0.12)
  noise(s, s.t, at + 0.15).connect(h).connect(speaker)
  if (!dying) return
  const c = envelope(s.ctx)
  strike(c.gain, s.t + at + 0.1, 0.5, 0.002, 0.03)
  noise(s, s.t + at + 0.1, 0.05).connect(filter(s.ctx, 'bandpass', 2300, 2)).connect(c).connect(s.out)
}

export type FindCue = Extract<SoundName, `find.${string}`>

export const FIND_VOICE: Readonly<Record<FindCue, (s: Strike) => void>> = {
  'find.tune': (s) => tune(s, false),
  'find.dies': (s) => tune(s, true),
  'find.flare': (given) => {
    const v = V.flare, s = into(given, v.level), e = envelope(s.ctx)
    swell(e.gain, s.t, 0.4, 0.12, v.seconds, 0.12)
    noise(s, s.t, v.seconds + 0.1).connect(filter(s.ctx, 'bandpass', v.hz, v.q)).connect(e).connect(s.out)
    for (let i = 0; i < v.spits; i++) {
      const at = s.rng() * v.seconds, k = envelope(s.ctx)
      strike(k.gain, s.t + at, 0.35 + s.rng() * 0.4, 0.002, 0.02 + s.rng() * 0.03)
      noise(s, s.t + at, 0.06).connect(filter(s.ctx, 'bandpass', v.hz * (0.5 + s.rng() * 0.8), 2)).connect(k).connect(s.out)
    }
  },
  'find.lets': (given) => {
    const v = V.lets, s = into(given, v.level), e = envelope(s.ctx)
    strike(e.gain, s.t, 0.9, 0.002, 0.04)
    noise(s, s.t, 0.06).connect(filter(s.ctx, 'bandpass', v.snapHz, 3)).connect(e).connect(s.out)
    const q = envelope(s.ctx)
    swell(q.gain, s.t + 0.05, 0.3, 0.04, v.seconds, 0.08)
    const o = osc(s, 'sawtooth', v.squeakHz[0], s.t + 0.05, v.seconds + 0.1)
    o.frequency.exponentialRampToValueAtTime(v.squeakHz[1], s.t + 0.05 + v.seconds)
    o.connect(filter(s.ctx, 'bandpass', 1400, 2)).connect(q).connect(s.out)
  },
}
