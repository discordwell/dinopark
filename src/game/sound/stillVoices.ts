/** R386: what somebody left a minute ago under a lamp by the road, a beat of each (STILL_SOUND, src/core/data/stillSound.ts), made from the synth's pieces and heard where it stands. */
import type { SoundName } from '../../contract/view.ts'
import { FIELD_SOUND } from '../../core/data/fieldSound.ts'
import { STILL_SOUND, type StillVoice } from '../../core/data/stillSound.ts'
import { envelope, filter, gain, noise, osc, type Strike, strike, swell, tremolo } from './synth.ts'

export type StillCue = Extract<SoundName, `still.${string}`>

function said({ level, ticks = [], tones = [], airs = [] }: StillVoice, given: Strike): void {
  const out = gain(given.ctx, level), s: Strike = { ...given, out }
  out.connect(given.out)
  for (const { at, hz, q, long } of ticks) for (const [when, strength] of at) {
    const e = envelope(s.ctx)
    strike(e.gain, s.t + when, strength * (0.85 + 0.3 * s.rng()), 0.001, long)
    noise(s, s.t + when, long + 0.04).connect(filter(s.ctx, 'bandpass', hz * (0.94 + 0.12 * s.rng()), q)).connect(e).connect(out)
  }
  for (const { hz, at, seconds, level: loud, type, beats } of tones) {
    const e = envelope(s.ctx), o = osc(s, type, hz[0], s.t + at, seconds + 0.1)
    swell(e.gain, s.t + at, loud, 0.05, seconds, 0.05)
    o.frequency.linearRampToValueAtTime(hz[1], s.t + at + seconds)
    if (beats === undefined) o.connect(e)
    else { const wavers = tremolo(s, beats[0], beats[1], at + seconds + 0.1); o.connect(wavers).connect(e) }
    e.connect(out)
  }
  for (const { hz, q, at, seconds, level: loud } of airs) {
    const e = envelope(s.ctx), band = filter(s.ctx, 'bandpass', hz[0], q)
    swell(e.gain, s.t + at, loud, seconds * 0.2, seconds, seconds * 0.25)
    band.frequency.setValueAtTime(hz[0], s.t + at)
    band.frequency.linearRampToValueAtTime(hz[1], s.t + at + seconds)
    noise(s, s.t + at, seconds + 0.1).connect(band).connect(e).connect(out)
  }
}

export const STILL_VOICE = Object.fromEntries(Object.entries(STILL_SOUND).map(([name, v]) => [`still.${name}`, (s: Strike) => said(v, s)])) as unknown as Readonly<Record<StillCue, (s: Strike) => void>>
/** R434: what stands in the open land between the roads. */
export type FieldCue = Extract<SoundName, `field.${string}`>
export const FIELD_VOICE = Object.fromEntries(Object.entries(FIELD_SOUND).map(([name, v]) => [`field.${name}`, (s: Strike) => said(v, s)])) as unknown as Readonly<Record<FieldCue, (s: Strike) => void>>
