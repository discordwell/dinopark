/** R439: the rope of a child's swing, and the child (PLAY_SOUND, src/core/data/playSound.ts), made from the synth's pieces and heard where they are. */
import type { SoundName } from '../../contract/view.ts'
import { PLAY_SOUND as P } from '../../core/data/playSound.ts'
import { between, envelope, filter, formantVoice, gain, noise, swell, type Strike } from './synth.ts'

export type PlayCue = Extract<SoundName, `play.${string}`>

function rope(given: Strike): void {
  const { level, hz, q, seconds, air } = P.rope, out = gain(given.ctx, level), s: Strike = { ...given, out }
  out.connect(given.out)
  const [from, to] = hz[s.rng() < 0.5 ? 0 : 1], e = envelope(s.ctx), band = filter(s.ctx, 'bandpass', from, q), by = 0.94 + 0.12 * s.rng()
  swell(e.gain, s.t, air, seconds * 0.25, seconds, seconds * 0.3)
  band.frequency.setValueAtTime(from * by, s.t)
  band.frequency.linearRampToValueAtTime(to * by, s.t + seconds)
  noise(s, s.t, seconds + 0.1).connect(band).connect(e).connect(out)
}

function laugh(given: Strike): void {
  const L = P.laugh, out = gain(given.ctx, L.level), s: Strike = { ...given, out }
  out.connect(given.out)
  const hz = between(s.rng, L.hz), n = Math.round(between(s.rng, L.bursts))
  for (let k = 0; k < n; k++) {
    const at = s.t + k * (L.burstSeconds + L.gapSeconds), pitch = hz * (k === 0 ? 0.94 : 1.06 - k * 0.05)
    const { source, level } = formantVoice({ ...s, t: at }, pitch, L.formants, L.q, at, L.burstSeconds + 0.02)
    source.frequency.setValueAtTime(pitch * 1.06, at)
    source.frequency.linearRampToValueAtTime(pitch * 0.9, at + L.burstSeconds)
    swell(level.gain, at, L.peak, 0.01, L.burstSeconds, 0.04)
  }
}

export const PLAY_VOICE: Readonly<Record<PlayCue, (s: Strike) => void>> = { 'play.rope': rope, 'play.laugh': laugh }
