/** The gondola's sounds (R288): a tower set down and its cable pulled tight, a sight that counts, one that spoils, a line opened, and the tune its station plays. */
import { LINE_TUNES } from '../../core/data/gondola.ts'
import { LINE_SOUND } from '../../core/data/lineSound.ts'
import { envelope, filter, noise, osc, strike, vibrato, type Strike } from './synth.ts'

const up = (hz: number, halfTones: number): number => hz * 2 ** (halfTones / 12)

/** A small bar of steel struck: a note and its two partials, the higher the shorter. */
function note(s: Strike, at: number, hz: number, seconds: number, peak: number): void {
  for (const [ratio, share, lasts] of [[1, 1, 1], [2.76, 0.28, 0.45], [5.4, 0.12, 0.2]] as const) {
    const o = osc(s, 'sine', hz * ratio, at, seconds * lasts), e = envelope(s.ctx)
    strike(e.gain, at, peak * share, 0.002, seconds * lasts)
    o.connect(e).connect(s.out)
  }
}
function thump(s: Strike, hz: number, toHz: number, seconds: number, peak: number, type: OscillatorType = 'sine'): void {
  const o = osc(s, type, hz, s.t, seconds), e = envelope(s.ctx)
  o.frequency.exponentialRampToValueAtTime(toHz, s.t + seconds)
  strike(e.gain, s.t, peak, 0.003, seconds)
  o.connect(e).connect(s.out)
}

/** `count`: how many towers stand, each a little higher than the last. */
export function towerSet(s: Strike): void {
  const v = LINE_SOUND.tower, n = Math.min(8, s.count ?? 0)
  thump(s, v.hz, v.toHz, v.seconds, 1)
  const grit = noise(s, s.t, 0.05), e = envelope(s.ctx)
  strike(e.gain, s.t, 0.4, 0.001, 0.05)
  grit.connect(filter(s.ctx, 'bandpass', 1900, 2)).connect(e).connect(s.out)
  note(s, s.t + 0.03, up(v.ringHz, n), v.ringSeconds, 0.32)
  // The cable takes the strain: a low string that slides up into its note.
  const o = osc(s, 'triangle', up(v.cableHz, n) * 0.8, s.t + 0.05, v.cableSeconds), c = envelope(s.ctx)
  o.frequency.exponentialRampToValueAtTime(up(v.cableHz, n), s.t + 0.14)
  vibrato({ ...s, t: s.t + 0.05 }, o, 11, 18, v.cableSeconds)
  strike(c.gain, s.t + 0.05, 0.5, 0.01, v.cableSeconds)
  o.connect(filter(s.ctx, 'lowpass', 900, 1.5)).connect(c).connect(s.out)
}
export function sightCounts(s: Strike): void {
  const v = LINE_SOUND.sight
  note(s, s.t, up(v.hz, v.steps[Math.min(v.steps.length - 1, s.count ?? 0)]!), v.seconds, 1)
}
export function sightSpoils(s: Strike): void {
  const v = LINE_SOUND.spoil
  thump(s, v.hz, v.toHz, v.seconds, 1, 'triangle')
  thump({ ...s, t: s.t + 0.09 }, v.hz * 0.8, v.toHz * 0.8, v.seconds, 0.7, 'triangle')
}
export function lineOpens(s: Strike): void {
  const v = LINE_SOUND.open
  v.notes.forEach((n, i) => note(s, s.t + i * v.gap, up(v.hz, n), i === v.notes.length - 1 ? 1.2 : 0.5, 0.8))
  const o = osc(s, 'sawtooth', v.motorHz * 0.5, s.t, v.motorSeconds), e = envelope(s.ctx)
  o.frequency.exponentialRampToValueAtTime(v.motorHz, s.t + v.motorSeconds * 0.6)
  strike(e.gain, s.t, 0.5, v.motorSeconds * 0.4, v.motorSeconds)
  o.connect(filter(s.ctx, 'lowpass', 320, 1)).connect(e).connect(s.out)
}
/** `count`: which of LINE_TUNES. */
export function lineTune(s: Strike): void {
  const name = LINE_TUNES[s.count ?? 0]
  if (!name || name === 'none') return
  const { hz } = LINE_SOUND.tune, v = LINE_SOUND.tune[name]
  let t = s.t
  for (const [n, beats] of v.notes) {
    note(s, t, up(hz, n), 0.25 + beats * v.beat * 1.4, 0.9)
    t += beats * v.beat
  }
}
/** Seconds a tune takes. */
export const tuneSeconds = (i: number): number => { const name = LINE_TUNES[i]; return !name || name === 'none' ? 0 : LINE_SOUND.tune[name].notes.reduce((n, [, b]) => n + b, 0) * LINE_SOUND.tune[name].beat }
