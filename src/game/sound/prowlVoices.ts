/**
 * Unit `shell`. R232 (2026-12-22): what a prowling pair says with its voice (src/contract/prowl.ts), each its own shape so a
 * player who has heard it twice knows it: in touch (two soft clicks and a purr), noticing (one short rising note, a
 * question), sniffing, letting it go (a breath out through the nose), casting about for you (an uneven clicking over a low
 * throat), sure of you (two sharp notes), giving you up (one long low call falling away), asleep (a slow breath in and out);
 * calling the other to it (two short notes going up), letting itself down where it is, and its breath as it lies there.
 * The numbers are PROWL_VOICES in src/core/data/prowl.ts. Heard only under `&night=one`.
 */
import type { SoundName } from '../../contract/view.ts'
import { PROWL_VOICES as V } from '../../core/data/prowl.ts'
import { KINDS } from '../../core/data/sound.ts'
import { between, envelope, filter, formantVoice, gain, noise, osc, type Strike, strike, swell, tremolo, vibrato } from './synth.ts'

type Kind = keyof typeof KINDS
/** A smaller animal's voice sits higher. */
const higher = (kind: Kind | null): number => (kind === 'dilophosaurus' ? 0.78 : 1)
const into = (s: Strike, level: number): Strike => {
  const g = gain(s.ctx, level)
  g.connect(s.out)
  return { ...s, out: g }
}

/** One dry click in the throat. */
function click(s: Strike, t: number, hz: number, peak: number): void {
  const n = noise(s, t, 0.03)
  const e = envelope(s.ctx)
  strike(e.gain, t, peak, 0.004, 0.028)
  n.connect(filter(s.ctx, 'bandpass', hz, 5)).connect(e).connect(s.out)
}

/** One voiced note through the throat, its pitch from `from` to `to`. */
function note(s: Strike, t: number, from: number, to: number, seconds: number, peak: number, formants: readonly number[], rasp = 0): void {
  const out = rasp > 0 ? tremolo({ ...s, t }, rasp, 0.7, seconds + 0.05) : gain(s.ctx, 1)
  out.connect(s.out)
  const { source, level } = formantVoice({ ...s, out }, from, formants, 4, t, seconds + 0.05)
  source.frequency.setValueAtTime(from, t)
  source.frequency.exponentialRampToValueAtTime(to, t + seconds)
  swell(level.gain, t, peak, Math.min(0.03, seconds * 0.2), seconds, seconds * 0.4)
}

/** Air through the nose, in or out, its band from `from` to `to`. */
function air(s: Strike, t: number, from: number, to: number, seconds: number, peak: number, q = 1.6): void {
  const n = noise(s, t, seconds)
  const f = filter(s.ctx, 'bandpass', from, q)
  f.frequency.setValueAtTime(from, t)
  f.frequency.exponentialRampToValueAtTime(to, t + seconds)
  const e = envelope(s.ctx)
  swell(e.gain, t, peak, seconds * 0.4, seconds, seconds * 0.45)
  n.connect(f).connect(e).connect(s.out)
}

const contact = (s: Strike, k: Kind | null): void => {
  const h = higher(k)
  click(s, s.t, V.contact.hz * h, 0.9)
  click(s, s.t + V.contact.gapSeconds, V.contact.hz * h * 1.12, 0.7)
  note(s, s.t + 0.26, V.contact.purrHz * h, V.contact.purrHz * h * 0.86, 0.42, 0.5, [520 * h, 1150 * h], 24)
}

/** `seconds`: late in the night it is bitten off, before it has got to its height (R372). */
const huh = (s: Strike, k: Kind | null, seconds: number = V.huh.seconds): void => {
  const h = higher(k)
  air(s, s.t, 900 * h, 1500 * h, 0.12, 0.55)
  note(s, s.t + 0.13, V.huh.fromHz * h, (V.huh.fromHz + (V.huh.toHz - V.huh.fromHz) * (seconds / V.huh.seconds)) * h, seconds, 1, [780 * h, 1900 * h])
}

const sniff = (s: Strike, k: Kind | null): void => {
  const h = higher(k)
  let t = s.t
  for (let i = 0; i < V.sniff.count; i++) {
    air(s, t, 1300 * h, 2600 * h, V.sniff.seconds, 0.8 - i * 0.08, 1.2)
    t += V.sniff.everySeconds * (0.85 + s.rng() * 0.3)
  }
  air(s, t + 0.12, 1500 * h, 600 * h, 0.4, 0.5, 1)
}

const snort = (s: Strike, k: Kind | null): void => {
  const h = higher(k)
  air(s, s.t, 1700 * h, 480 * h, V.snort.seconds, 1, 0.9)
  const flap = tremolo(s, 31, 0.8, V.snort.seconds)
  flap.connect(s.out)
  const n = noise(s, s.t, V.snort.seconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 0.5, 0.05, V.snort.seconds, 0.2)
  n.connect(filter(s.ctx, 'lowpass', 420 * h)).connect(e).connect(flap)
}

const seek = (s: Strike, k: Kind | null): void => {
  const h = higher(k)
  let t = s.t
  for (let i = 0; i < V.seek.clicks; i++) {
    click(s, t, V.seek.hz * h * (0.92 + s.rng() * 0.2), 0.55 + s.rng() * 0.4)
    t += between(s.rng, V.seek.gapSeconds)
  }
  note(s, s.t + 0.05, V.seek.throatHz * h, V.seek.throatHz * h * 1.25, 0.9, 0.55, [430 * h, 980 * h], 33)
}

const bark = (s: Strike, k: Kind | null, times: 1 | 2 = 2): void => {
  const h = higher(k)
  for (const [at, from, to, peak] of [[0, V.bark.hz, V.bark.hz * 0.72, 1], [V.bark.gapSeconds, V.bark.hz * 1.18, V.bark.hz * 0.66, 1.15]].slice(2 - times) as [number, number, number, number][]) {
    note(s, s.t + at, from * h, to * h, V.bark.seconds, peak, [950 * h, 2300 * h], 41)
    air(s, s.t + at, 2400 * h, 1200 * h, 0.08, 0.7)
  }
}

const longCall = (s: Strike, k: Kind | null): void => {
  const h = higher(k)
  const c = V.longCall
  const { source, level } = formantVoice(s, c.fromHz * h, [420 * h, 900 * h, 1700 * h], 5, s.t, c.seconds + 0.1)
  vibrato(s, source, 5.5, 35, c.seconds)
  source.frequency.setValueAtTime(c.fromHz * h * 0.9, s.t)
  source.frequency.linearRampToValueAtTime(c.fromHz * h, s.t + 0.18)
  source.frequency.setValueAtTime(c.fromHz * h, s.t + c.seconds * 0.35)
  source.frequency.exponentialRampToValueAtTime(c.toHz * h, s.t + c.seconds)
  swell(level.gain, s.t, 1, 0.16, c.seconds, c.seconds * 0.55)
  air(s, s.t + 0.05, 700 * h, 420 * h, c.seconds * 0.8, 0.22, 0.8)
}

const breathing = (s: Strike, k: Kind | null): void => {
  const h = higher(k)
  const b = V.asleep
  air(s, s.t, 260 * h, 420 * h, b.inSeconds, 0.6, 1.1)
  air(s, s.t + b.inSeconds + 0.15, 380 * h, 200 * h, b.outSeconds, 1, 0.9)
  const low = osc(s, 'sine', 62 * h, s.t + b.inSeconds + 0.15, b.outSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t + b.inSeconds + 0.15, 0.35, b.outSeconds * 0.3, b.outSeconds, b.outSeconds * 0.5)
  low.connect(e).connect(s.out)
}

const summons = (s: Strike, k: Kind | null): void => {
  const h = higher(k)
  const c = V.summons
  for (const [i, up] of [[0, 1], [1, 1.09]] as const) {
    note(s, s.t + i * c.gapSeconds, c.fromHz * h * up, c.toHz * h * up, c.seconds, 1, [820 * h, 1800 * h], 22)
    air(s, s.t + i * c.gapSeconds, 900 * h, 1700 * h, 0.1, 0.35)
  }
}

/** The weight on the ground, grass pressed under it, and the air let out. */
const letsDown = (s: Strike, k: Kind | null): void => {
  const h = higher(k)
  const c = V.lies
  for (const [at, peak] of [[0, 0.75], [0.26, 1]] as const) {
    const low = osc(s, 'sine', c.thudHz * h, s.t + at, 0.24)
    const e = envelope(s.ctx)
    strike(e.gain, s.t + at, peak, 0.012, 0.2)
    low.connect(e).connect(s.out)
    air(s, s.t + at, 520, 260, 0.3, 0.45, 0.7)
  }
  breath(s, s.t + c.seconds + 0.25, h, c.breathSeconds)
}
function breath(s: Strike, t: number, h: number, seconds: number): void {
  air(s, t, 420 * h, 210 * h, seconds, 0.9, 0.9)
}
const lowBreath = (s: Strike, k: Kind | null): void => {
  const h = higher(k)
  air(s, s.t, 240 * h, 380 * h, 0.8, 0.45, 1.1)
  breath(s, s.t + 0.95, h, V.lies.breathSeconds)
}

export type ProwlCue = Extract<SoundName, 'animal.huhShort' | 'animal.barkOnce' | 'animal.contact' | 'animal.huh' | 'animal.sniff' | 'animal.snort' | 'animal.seek' | 'animal.bark' | 'animal.longCall' | 'animal.asleep' | 'animal.summons' | 'animal.lies' | 'animal.breath'>

export const PROWL_VOICE: Readonly<Record<ProwlCue, (s: Strike, kind: Kind | null) => void>> = {
  'animal.contact': (s, k) => contact(into(s, V.contact.level), k),
  'animal.huh': (s, k) => huh(into(s, V.huh.level), k),
  'animal.huhShort': (s, k) => huh(into(s, V.huh.level), k, V.huh.short),
  'animal.sniff': (s, k) => sniff(into(s, V.sniff.level), k),
  'animal.snort': (s, k) => snort(into(s, V.snort.level), k),
  'animal.seek': (s, k) => seek(into(s, V.seek.level), k),
  'animal.bark': (s, k) => bark(into(s, V.bark.level), k),
  'animal.barkOnce': (s, k) => bark(into(s, V.bark.level), k, 1),
  'animal.longCall': (s, k) => longCall(into(s, V.longCall.level), k),
  'animal.asleep': (s, k) => breathing(into(s, V.asleep.level), k),
  'animal.summons': (s, k) => summons(into(s, V.summons.level), k),
  'animal.lies': (s, k) => letsDown(into(s, V.lies.level), k),
  'animal.breath': (s, k) => lowBreath(into(s, V.lies.level), k),
}
