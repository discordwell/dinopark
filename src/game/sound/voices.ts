/**
 * Unit `shell`. How every cue is made: one recipe per sound, from the numbers in
 * src/core/data/sound.ts. Each voice builds its nodes into `s.out` from `s.t` on and stops them
 * itself; the cue's volume and its place are already in `s.out` (src/game/sound/engine.ts).
 */
import { thrown } from './takenVoices.ts'
import { TROLLEY_VOICE } from './trolleyVoices.ts'
import type { SoundName } from '../../contract/view.ts'
import { DAY_VOICE } from './dayVoices.ts'
import { PROTO_VOICE } from './protoVoices.ts'
import { PROWL_VOICE } from './prowlVoices.ts'
import { STIR_VOICE } from './stirVoices.ts'
import { ROUND_VOICE } from './roundVoices.ts'
import { OWN_VOICE } from './ownVoices.ts'
import { JEEP_VOICE } from './jeepVoices.ts'
import { FIND_VOICE } from './findVoices.ts'
import { PLAY_VOICE } from './playVoices.ts'
import { FIELD_VOICE, STILL_VOICE } from './stillVoices.ts'
import { TOWN_VOICE } from './townVoices.ts'
import { HALL_VOICE } from './hallVoices.ts'
import { SHUTTER_VOICE } from './shutterVoices.ts'
import { HANDS_VOICE } from './ownHandsVoices.ts'
import { TUNNEL_SOUND, BUMP, CALLS, CHITTER_CLOSE, FLINCH, LIMP, LIMP_GAIT, DAY_CUES, PACK_CRY, PACK_FLEE, PACK_FOLLOW, PACK_RISE, PACK_WOUND, DAY_VOICES, type Footfall, FOOTFALL_SHAPE, FOOTFALLS, HURT, ISLAND_VOICES, KINDS, MIX, PACK_VOICE, PAIN, PAIN_SHAPE, PROWL, ROOM_SOUND, SAVE_SOUND, STUN_SOUND, VOICES, KEEPER_SOUND } from '../../core/data/sound.ts'
import { between, filter, formantVoice, envelope, gain, noise, osc, seeded, shaper, type Strike, strike, swell, tremolo, vibrato } from './synth.ts'

/** Which animal a voice is: the ones the night can place, and the headline. */
export type AnimalKind = keyof typeof KINDS

/** A voice: makes its sound into `s.out` at `s.t`. `kind` names the animal for the animal cues. */
export type Voice = (s: Strike, kind: AnimalKind | null) => void

/** The same strike into a level of its own: a voice's `level` and any share of it. */
const into = (s: Strike, level: number): Strike => {
  const g = gain(s.ctx, level)
  g.connect(s.out)
  return { ...s, out: g }
}
const later = (s: Strike, seconds: number): Strike => ({ ...s, t: s.t + seconds })

// ---------------------------------------------------------------- the animals' calls

/** How a call is given: angry (a roar, a hurt), and drawn out `long` times (a death). */
interface Mood {
  readonly angry: boolean
  readonly long: number
}
const CALM: Mood = { angry: false, long: 1 }
const ANGRY: Mood = { angry: true, long: 1 }

function compy(s: Strike, m: Mood): void {
  const c = CALLS.compy
  const angry = m.angry
  const n = Math.round(between(s.rng, c.squeaks)) + (angry ? 2 : 0)
  const seconds = c.seconds * m.long
  for (let i = 0; i < n; i++) {
    const t = s.t + i * c.everySeconds * m.long * (0.8 + s.rng() * 0.4)
    const hz = c.hz + (s.rng() - 0.5) * c.spreadHz
    const carrier = osc(s, 'sine', hz, t, seconds)
    const mod = osc(s, 'sine', hz * c.fmRatio, t, seconds)
    const depth = gain(s.ctx, c.fmDepth)
    mod.connect(depth).connect(carrier.frequency)
    carrier.frequency.setValueAtTime(hz, t)
    carrier.frequency.exponentialRampToValueAtTime(hz * (i % 2 ? 0.75 : 1.3), t + seconds)
    const env = envelope(s.ctx)
    strike(env.gain, t, 1, 0.004, seconds)
    carrier.connect(env).connect(s.out)
  }
}

function gallimimus(s: Strike, m: Mood): void {
  const c = CALLS.gallimimus
  const angry = m.angry
  const seconds = c.seconds * m.long
  for (let i = 0; i < c.honks + (angry ? 1 : 0); i++) {
    const t = s.t + i * c.gapSeconds * m.long
    const hz = c.hz * (i % 2 ? 0.94 : 1)
    const { source, level } = formantVoice(s, hz, [c.formantHz, c.formantHz * 2.1], c.formantQ, t, seconds + 0.05, 'square')
    source.frequency.setValueAtTime(hz, t)
    source.frequency.linearRampToValueAtTime(hz - c.dropHz, t + seconds)
    strike(level.gain, t, 1, 0.015, seconds)
    const breath = noise(s, t, seconds)
    const be = envelope(s.ctx)
    strike(be.gain, t, c.breath, 0.01, seconds)
    breath.connect(filter(s.ctx, 'bandpass', c.formantHz, 1.5)).connect(be).connect(s.out)
  }
}

function velociraptor(s: Strike, m: Mood): void {
  const c = CALLS.velociraptor
  const angry = m.angry
  const n = Math.round(between(s.rng, c.barks)) + (angry ? 1 : 0)
  const seconds = c.seconds * m.long
  for (let i = 0; i < n; i++) {
    const t = s.t + i * c.gapSeconds * m.long * (0.85 + s.rng() * 0.3)
    const hz = c.hz * (1 + (s.rng() - 0.5) * 0.15) * (angry ? 0.9 : 1)
    const rasp = tremolo({ ...s, t }, c.rasp, c.raspDepth, seconds + 0.05, 'square')
    rasp.connect(s.out)
    const { source, level } = formantVoice({ ...s, out: rasp }, hz, c.formants, c.formantQ, t, seconds + 0.05)
    source.frequency.setValueAtTime(hz, t)
    source.frequency.exponentialRampToValueAtTime(hz - c.dropHz, t + seconds)
    strike(level.gain, t, 1.4, 0.006, seconds)
  }
}

function dilophosaurus(s: Strike, m: Mood): void {
  const c = { ...CALLS.dilophosaurus, hootSeconds: CALLS.dilophosaurus.hootSeconds * m.long, rattleSeconds: CALLS.dilophosaurus.rattleSeconds * m.long }
  const angry = m.angry
  const hoot = osc(s, 'triangle', c.hz, s.t, c.hootSeconds)
  vibrato(s, hoot, c.vibratoHz, c.vibratoCents, c.hootSeconds)
  hoot.frequency.setValueAtTime(c.hz * 0.9, s.t)
  hoot.frequency.linearRampToValueAtTime(c.hz, s.t + c.hootSeconds * 0.4)
  const he = envelope(s.ctx)
  swell(he.gain, s.t, 0.9, 0.08, c.hootSeconds, 0.2)
  hoot.connect(filter(s.ctx, 'lowpass', c.hz * 4)).connect(he).connect(s.out)
  // The frill's rattle, harder when it means it.
  const t = s.t + c.hootSeconds * 0.8
  const rattle = noise(s, t, c.rattleSeconds)
  const r = tremolo({ ...s, t }, c.rattleHz, 1, c.rattleSeconds, 'square')
  const re = envelope(s.ctx)
  swell(re.gain, t, c.rattleGain * (angry ? 1.5 : 1), 0.05, c.rattleSeconds, 0.1)
  rattle.connect(filter(s.ctx, 'bandpass', c.rattleBandHz, c.rattleQ)).connect(r).connect(re).connect(s.out)
}

function stegosaurus(s: Strike, m: Mood): void {
  const c = CALLS.stegosaurus
  const angry = m.angry
  const seconds = c.seconds * (angry ? 0.7 : 1) * m.long
  const { source, level } = formantVoice(s, c.hz, [c.formantHz, c.formantHz * 2.4], c.formantQ, s.t, seconds, 'sawtooth')
  source.frequency.setValueAtTime(c.hz + c.bendHz * 0.3, s.t)
  source.frequency.linearRampToValueAtTime(c.hz - c.bendHz, s.t + seconds * 0.5)
  source.frequency.linearRampToValueAtTime(c.hz + c.bendHz * (angry ? 1 : 0.2), s.t + seconds)
  swell(level.gain, s.t, 2.2, 0.25, seconds, 0.5)
  const breath = noise(s, s.t, seconds)
  const be = envelope(s.ctx)
  swell(be.gain, s.t, c.breath, 0.2, seconds, 0.4)
  breath.connect(filter(s.ctx, 'bandpass', c.formantHz * 1.6, 1)).connect(be).connect(s.out)
}

function triceratops(s: Strike, m: Mood): void {
  const c = CALLS.triceratops
  const angry = m.angry
  const snort = noise(s, s.t, c.snortSeconds)
  const se = envelope(s.ctx)
  strike(se.gain, s.t, 0.9, 0.01, c.snortSeconds)
  snort.connect(filter(s.ctx, 'bandpass', c.snortHz, 1.2)).connect(se).connect(s.out)
  const t = s.t + c.snortSeconds + 0.06
  const seconds = c.bellowSeconds * (angry ? 1.3 : 1) * m.long
  const grit = tremolo({ ...s, t }, c.grit, c.gritDepth * (angry ? 1.4 : 1), seconds, 'sawtooth')
  grit.connect(s.out)
  const { source, level } = formantVoice({ ...s, out: grit }, c.hz, c.formants, c.formantQ, t, seconds)
  source.frequency.setValueAtTime(c.hz * 1.1, t)
  source.frequency.linearRampToValueAtTime(c.hz * 0.85, t + seconds)
  swell(level.gain, t, 2.4, 0.12, seconds, 0.35)
}

function diplodocus(s: Strike, m: Mood): void {
  const c = CALLS.diplodocus
  const angry = m.angry
  const seconds = c.seconds * (angry ? 0.6 : 1) * m.long
  const [a, b, z] = c.hz
  const body = osc(s, 'sine', a, s.t, seconds)
  body.frequency.setValueAtTime(a, s.t)
  body.frequency.linearRampToValueAtTime(b, s.t + seconds * 0.45)
  body.frequency.linearRampToValueAtTime(z, s.t + seconds)
  const sheen = osc(s, 'sine', a * c.sheenRatio, s.t, seconds)
  sheen.frequency.setValueAtTime(a * c.sheenRatio, s.t)
  sheen.frequency.linearRampToValueAtTime(b * c.sheenRatio, s.t + seconds * 0.45)
  sheen.frequency.linearRampToValueAtTime(z * c.sheenRatio, s.t + seconds)
  const shimmer = tremolo(s, c.tremoloHz, c.tremolo, seconds)
  const env = envelope(s.ctx)
  swell(env.gain, s.t, 1, seconds * 0.3, seconds, seconds * 0.35)
  body.connect(shimmer)
  sheen.connect(gain(s.ctx, c.sheen)).connect(shimmer)
  // A soft second harmonic, and the moan in the long throat: what a laptop's speaker plays of it.
  body.connect(shaper(s.ctx, 2)).connect(gain(s.ctx, 0.3)).connect(shimmer)
  const { source: moan, level: ml } = formantVoice({ ...s, out: shimmer }, a, c.moanFormants, c.moanQ, s.t, seconds)
  moan.frequency.setValueAtTime(a, s.t)
  moan.frequency.linearRampToValueAtTime(b, s.t + seconds * 0.45)
  moan.frequency.linearRampToValueAtTime(z, s.t + seconds)
  ml.gain.setValueAtTime(c.moan, s.t)
  shimmer.connect(env).connect(s.out)
}

function tyrannosaurus(s: Strike, m: Mood): void {
  const c = CALLS.tyrannosaurus
  const angry = m.angry
  const seconds = c.seconds * (angry ? 1 : 0.85) * m.long
  const throb = tremolo(s, c.throbHz, c.throb, seconds)
  const env = envelope(s.ctx)
  swell(env.gain, s.t, 1, angry ? 0.12 : 0.35, seconds, seconds * 0.4)
  throb.connect(env).connect(s.out)
  c.harmonics.forEach((h, i) => {
    const o = osc(s, i === 0 ? 'sine' : 'triangle', c.hz * h, s.t, seconds)
    o.frequency.setValueAtTime(c.hz * h * 1.08, s.t)
    o.frequency.linearRampToValueAtTime((c.hz - c.dropHz) * h, s.t + seconds)
    o.connect(gain(s.ctx, c.harmonicFall ** i)).connect(throb)
  })
  // The chest's buzz over the fundamental, which a laptop's speaker plays when it cannot play the 46 Hz.
  const chest = osc(s, 'sawtooth', c.hz * 1.08, s.t, seconds)
  chest.frequency.linearRampToValueAtTime(c.hz - c.dropHz, s.t + seconds)
  chest.connect(filter(s.ctx, 'highpass', c.chestHz / 3.5, 0.7)).connect(filter(s.ctx, 'lowpass', c.chestHz, 0.7)).connect(gain(s.ctx, c.chest)).connect(throb)
  // The open mouth of a roar: breath roaring through the throat.
  const rumble = noise(s, s.t, seconds)
  const re = envelope(s.ctx)
  swell(re.gain, s.t, angry ? 1.6 : 0.5, 0.1, seconds, seconds * 0.5)
  rumble.connect(filter(s.ctx, 'lowpass', c.rumbleHz * (angry ? 3 : 1), 0.9)).connect(re).connect(throb)
  if (angry) {
    const growl = shaper(s.ctx, 4)
    const g = gain(s.ctx, 0.4)
    throb.connect(growl).connect(filter(s.ctx, 'bandpass', c.growlHz, 1.2)).connect(g).connect(s.out)
  }
}

const CALL: Readonly<Record<AnimalKind, (s: Strike, m: Mood) => void>> = { compy, gallimimus, velociraptor, dilophosaurus, stegosaurus, triceratops, diplodocus, tyrannosaurus }

/** An animal's call, as heard by day from a pen and at night in the dark. */
export function callOf(s: Strike, kind: AnimalKind, mood: Mood = CALM): void {
  CALL[kind](into(s, CALLS[kind].level), mood)
}

// ---------------------------------------------------------------- the night's voices

const sizeOf = (kind: AnimalKind | null): number => (kind ? KINDS[kind].size : KINDS.velociraptor.size)

/** R55, R59: the hiss. It rises and is cut, with a rattle in the throat; smaller animals hiss higher. */
const hiss: Voice = (s, kind) => {
  const v = VOICES.hiss
  const size = sizeOf(kind)
  const seconds = v.seconds * (0.85 + size * 0.3) * (0.9 + s.rng() * 0.25)
  const band = (v.bandHz + (1 - size) * v.smallHz) * higher(s)
  const rise = seconds * v.riseShare
  const out = envelope(s.ctx)
  out.connect(s.out)
  // Rises to its peak, holds a breath and is cut off.
  out.gain.setValueAtTime(0, s.t)
  out.gain.linearRampToValueAtTime(0.35, s.t + rise * 0.2)
  out.gain.exponentialRampToValueAtTime(1, s.t + rise)
  out.gain.setValueAtTime(1, s.t + seconds - v.cutSeconds)
  out.gain.linearRampToValueAtTime(0, s.t + seconds)
  const teeth = noise(s, s.t, seconds)
  const bp = filter(s.ctx, 'bandpass', band, v.bandQ)
  bp.frequency.setValueAtTime(band - v.sweepHz * 0.5, s.t)
  bp.frequency.linearRampToValueAtTime(band + v.sweepHz * 0.5, s.t + seconds)
  teeth.connect(bp).connect(gain(s.ctx, 1.6)).connect(out)
  teeth.connect(filter(s.ctx, 'highpass', v.airHz)).connect(gain(s.ctx, v.air)).connect(out)
  // The rattle in the throat: a lower band trembling fast, the thing a person comes to know.
  const throat = noise(s, s.t, seconds)
  const shake = tremolo(s, v.rattleHz * (1.3 - size * 0.4) * rougher(s), 0.9, seconds, 'square')
  throat.connect(filter(s.ctx, 'bandpass', v.throatHz * (1.4 - size * 0.5) * higher(s), v.throatQ)).connect(shake).connect(gain(s.ctx, v.throat * 2)).connect(out)
}

/** Round three: how much higher a pack's own voice is (its `bend`, in cents, as a ratio for its noises' bands). */
const higher = (s: Strike): number => 2 ** ((((s.who ?? 0.5) - 0.5) * 2 * PACK_VOICE.cents + (s.cents ?? 0)) / 1200)
/** And how much faster its throat rattles. */
const rougher = (s: Strike): number => 1 + ((s.who ?? 0.5) - 0.5) * 2 * PACK_VOICE.rattleShare

/** A pack's breath forced out through the nose, two or three short huffs. */
const huff: Voice = (s, kind) => {
  const v = PACK_VOICE.huff
  const low = 1.3 - sizeOf(kind) * 0.5
  let t = s.t
  for (let i = Math.round(between(s.rng, v.count)); i > 0; i--) {
    const n = noise(s, t, v.seconds)
    const e = envelope(s.ctx)
    strike(e.gain, t, v.level * (0.7 + s.rng() * 0.3), 0.008, v.seconds)
    n.connect(filter(s.ctx, 'bandpass', v.hz * low * higher(s), v.q)).connect(e).connect(s.out)
    t += v.seconds + between(s.rng, v.gapSeconds)
  }
}

/** The jaws: two to four hard clacks of teeth, close together. */
const clack: Voice = (s) => {
  const v = PACK_VOICE.clack
  let t = s.t
  for (let i = Math.round(between(s.rng, v.count)); i > 0; i--) {
    tick({ ...s, t }, v.hz * higher(s) * (0.9 + s.rng() * 0.2), v.seconds, v.level, v.q)
    t += between(s.rng, v.gapSeconds)
  }
}

/** The throat's rattle alone, low, without the hiss: a purr that is not friendly. */
const rattle: Voice = (s, kind) => {
  const v = PACK_VOICE.rattle
  const seconds = between(s.rng, v.seconds)
  const n = noise(s, s.t, seconds)
  const shake = tremolo(s, v.hz * rougher(s) * (1.2 - sizeOf(kind) * 0.4), 0.95, seconds, 'square')
  const e = envelope(s.ctx)
  swell(e.gain, s.t, v.level, seconds * 0.3, seconds, seconds * 0.25)
  n.connect(filter(s.ctx, 'bandpass', v.bandHz * higher(s), v.q)).connect(shake).connect(e).connect(s.out)
}

/** A yip: its own call, angry and cut short. */
const yip: Voice = (s, kind) => {
  const cut = envelope(s.ctx)
  cut.connect(s.out)
  cut.gain.setValueAtTime(1, s.t)
  cut.gain.setValueAtTime(1, s.t + 0.16)
  cut.gain.linearRampToValueAtTime(0, s.t + 0.2)
  callOf({ ...s, out: cut }, kind ?? 'velociraptor', ANGRY)
}

const WARNINGS = { hiss, huff, clack, rattle, yip } as const
type Warning = keyof typeof WARNINGS

/**
 * Round three: one warning of a pack that has noticed you (PACK_VOICE), drawn by what stirred it, in
 * its own voice. Returns which, for the log.
 */
export function warningOf(s: Strike, kind: AnimalKind | null): Warning {
  const weights: Readonly<Partial<Record<Warning, number>>> = s.stir === 'roused' ? PACK_VOICE.roused : PACK_VOICE.found
  const names = Object.keys(weights) as Warning[]
  let r = s.rng() * names.reduce((n, w) => n + (weights[w] ?? 0), 0)
  const which = names.find((w) => (r -= weights[w] ?? 0) <= 0) ?? 'hiss'
  WARNINGS[which](into(s, VOICES.hiss.level), kind)
  return which
}

/** Round three: a pack roused by a loud act, the first time it is heard: its hiss, and a burst of yelps high over it, rising. */
export function alarmOf(s: Strike, kind: AnimalKind | null): void {
  const v = PACK_VOICE.alarm
  hiss(into(s, VOICES.hiss.level), kind)
  let t = s.t
  const n = Math.round(between(s.rng, v.yelps))
  for (let i = 0; i < n; i++) {
    yip(bent(into({ ...s, t }, v.level), v.cents + i * 60, v.cents + i * 60 + 150, 0.2), kind)
    t += between(s.rng, v.gapSeconds)
  }
}

/**
 * Round three: the tell, the last moment before a leap (PACK_VOICE.tell): a sharp intake, then a
 * throat click quickening, cut by a snap as it leaves the ground. Its own dice, so it never varies.
 */
export function tellOf(s: Strike, kind: AnimalKind | null, seconds: number = PACK_VOICE.tell.seconds): void {
  const v = PACK_VOICE.tell
  const t0 = s.t
  const own: Strike = { ...into(s, v.level), rng: seeded(v.seed) }
  const low = 1.3 - sizeOf(kind) * 0.5
  const intake = noise(own, t0, v.intakeSeconds)
  const band = filter(s.ctx, 'bandpass', v.intakeHz[0], 2)
  band.frequency.setValueAtTime(v.intakeHz[0] * low, t0)
  band.frequency.exponentialRampToValueAtTime(v.intakeHz[1] * low, t0 + v.intakeSeconds)
  const ie = envelope(s.ctx)
  swell(ie.gain, t0, 0.9, v.intakeSeconds * 0.7, v.intakeSeconds, 0.02)
  intake.connect(band).connect(ie).connect(own.out)
  // The clicks quicken: at `fromHz` as the intake ends, `toHz` at the snap.
  let t = t0 + v.intakeSeconds
  const end = t0 + seconds
  while (t < end - 0.02) {
    const share = (t - t0 - v.intakeSeconds) / (seconds - v.intakeSeconds)
    tick({ ...own, t }, v.clickHz * low * (1 + share * 0.4), 0.012, v.click[0] + share * (v.click[1] - v.click[0]), v.clickQ)
    t += 1 / (v.fromHz + (v.toHz - v.fromHz) * share)
  }
  tick({ ...own, t: end }, v.snapHz * low, 0.03, v.snap, 2)
}

/** Sound eleven: one of the clicks a follower or a rising pack gives, at `hz`, `peak` of its loudest. */
function packClick(s: Strike, hz: number, q: number, seconds: number, peak: number): void {
  const n = noise(s, s.t, seconds)
  const e = envelope(s.ctx)
  strike(e.gain, s.t, peak, SHARP, seconds)
  n.connect(filter(s.ctx, 'bandpass', hz, q)).connect(e).connect(s.out)
}

/** Sound eleven, the second fight: a follower's chuckle (PACK_FOLLOW): slow low clicks falling, over a purr. */
export const followOf: Voice = (s, kind) => {
  const v = PACK_FOLLOW
  const size = sizeOf(kind ?? 'velociraptor')
  const low = 1.45 - size
  for (let i = 0; i < v.clicks; i++) {
    const at = i / v.clicksPerSecond + s.rng() * 0.02
    packClick(later(s, at), v.clickHz * low * (1 - ((1 - v.fall) * i) / Math.max(1, v.clicks - 1)), v.clickQ, v.clickSeconds, 0.9 - i * 0.12)
  }
  const purr = osc(s, 'sawtooth', v.purrHz * low, s.t, v.purrSeconds)
  purr.frequency.exponentialRampToValueAtTime(v.purrHz * low * v.fall, s.t + v.purrSeconds)
  const rattle = tremolo(s, v.purrRattleHz, 0.7, v.purrSeconds)
  const pe = envelope(s.ctx)
  swell(pe.gain, s.t, v.purr, 0.08, v.purrSeconds, v.purrSeconds * 0.5)
  purr.connect(filter(s.ctx, 'lowpass', v.purrHz * low * 4, 0.7)).connect(rattle).connect(pe).connect(s.out)
}

/** Sound eleven, the second fight: a follower coming in (PACK_RISE): its chuckle quickening and rising into the hunt's chitter. */
const rise: Voice = (s, kind) => {
  const v = PACK_RISE
  const low = 1.45 - sizeOf(kind ?? 'velociraptor')
  let t = 0
  while (t < v.seconds) {
    const share = t / v.seconds
    packClick(later(s, t), (PACK_FOLLOW.clickHz + (v.toHz - PACK_FOLLOW.clickHz) * share) * low, PACK_FOLLOW.clickQ, PACK_FOLLOW.clickSeconds, v.swell[0] + (v.swell[1] - v.swell[0]) * share)
    t += 1 / (v.clicksPerSecond[0] + (v.clicksPerSecond[1] - v.clicksPerSecond[0]) * share)
  }
  const at = s.t + v.squealAt
  const sq = osc(s, 'sawtooth', v.squealHz * low, at, v.squealSeconds)
  sq.frequency.exponentialRampToValueAtTime(v.squealHz * low * 1.4, at + v.squealSeconds)
  const e = envelope(s.ctx)
  strike(e.gain, at, v.squeal, SHARP, v.squealSeconds)
  sq.connect(filter(s.ctx, 'bandpass', v.squealHz * low * 1.5, 3)).connect(e).connect(s.out)
}

/** Sound eleven, the second fight: a pair turning to run (PACK_FLEE): squeals falling and clicks slowing. */
const flee: Voice = (s, kind) => {
  const v = PACK_FLEE
  const low = 1.45 - sizeOf(kind ?? 'velociraptor')
  for (const [at, seconds] of v.squeals) {
    const t = s.t + at
    const sq = osc(s, 'sawtooth', v.fromHz * low, t, seconds)
    sq.frequency.exponentialRampToValueAtTime(v.toHz * low, t + seconds)
    const e = envelope(s.ctx)
    swell(e.gain, t, 0.6, 0.01, seconds, seconds * 0.6)
    sq.connect(filter(s.ctx, 'bandpass', v.fromHz * low * 1.2, 2.5)).connect(e).connect(s.out)
  }
  let t = 0.05
  let gap = v.firstGap
  for (let i = 0; i < v.clicks; i++) {
    packClick(later(s, t), v.clickHz * low * (1 - i * 0.06), 4, 0.014, 0.8 - i * 0.12)
    t += gap
    gap *= v.slower
  }
}

/** Sound eleven, the second fight: the mate's keen for the one you killed (PACK_CRY), then its barks. */
const cry: Voice = (s, kind) => {
  const v = PACK_CRY
  const k = kind ?? 'velociraptor'
  const low = 1.45 - sizeOf(k)
  const seconds = v.riseSeconds + v.holdSeconds + v.breakSeconds
  const rasp = tremolo(s, v.rasp, v.raspDepth, seconds, 'sawtooth')
  rasp.connect(s.out)
  const hz = v.hz * low
  const { source, level } = formantVoice({ ...s, out: rasp }, hz, v.formants.map((f) => f * low), v.q, s.t, seconds)
  source.frequency.setValueAtTime(hz, s.t)
  source.frequency.exponentialRampToValueAtTime(hz * 2 ** (v.riseCents / 1200), s.t + v.riseSeconds)
  source.frequency.setValueAtTime(hz * 2 ** (v.riseCents / 1200), s.t + v.riseSeconds + v.holdSeconds)
  source.frequency.exponentialRampToValueAtTime(hz * 2 ** ((v.riseCents + v.breakCents) / 1200), s.t + seconds)
  swell(level.gain, s.t, v.cry, v.riseSeconds * 0.6, seconds, v.breakSeconds * 0.8)
  callOf(later(s, v.barksAt), k, ANGRY)
}

const chitter: Voice = (s, kind) => {
  const v = VOICES.chitter
  const size = sizeOf(kind ?? 'velociraptor')
  // Sound eight: nearer, faster and higher (CHITTER_CLOSE; the engine says how near).
  const c = s.near ?? 1
  const C = CHITTER_CLOSE
  const up = (1.6 - size) * 2 ** ((C.cents[0] + (C.cents[1] - C.cents[0]) * c) / 1200)
  for (let a = 0; a < v.voices; a++) {
    const rate = between(s.rng, v.clicksPerSecond) * (kind === 'compy' ? 1.4 : 1) * (C.rate[0] + (C.rate[1] - C.rate[0]) * c)
    const start = s.t + s.rng() * 0.12
    const n = Math.floor(rate * v.seconds * (0.7 + s.rng() * 0.3))
    const hz = v.clickHz * up * (0.85 + s.rng() * 0.3)
    for (let i = 0; i < n; i++) {
      const t = start + i / rate + s.rng() * 0.012
      const click = noise(s, t, v.clickSeconds)
      const env = envelope(s.ctx)
      strike(env.gain, t, 0.6 + s.rng() * 0.6, 0.001, v.clickSeconds)
      click.connect(filter(s.ctx, 'bandpass', hz * (0.9 + s.rng() * 0.2), v.clickQ)).connect(env).connect(s.out)
    }
    for (let i = 0; i < v.squeals; i++) {
      const t = start + s.rng() * v.seconds * 0.8
      const shz = v.squealHz * up * (0.8 + s.rng() * 0.5)
      const sq = osc(s, 'sawtooth', shz, t, v.squealSeconds)
      sq.frequency.setValueAtTime(shz, t)
      sq.frequency.exponentialRampToValueAtTime(shz * 1.35, t + v.squealSeconds)
      const env = envelope(s.ctx)
      strike(env.gain, t, 0.35, 0.005, v.squealSeconds)
      sq.connect(filter(s.ctx, 'bandpass', shz * 1.5, 3)).connect(env).connect(s.out)
    }
  }
}

/** R50: a footfall, the animal's own (FOOTFALLS): its weight, the ground's punch, its toes or claws, and what it shakes. */
function footfallOf(s: Strike, kind: AnimalKind): void {
  const f: Footfall = FOOTFALLS[kind]
  const F = FOOTFALL_SHAPE
  const out = into(s, f.level).out
  const burst = (t: number, hz: number, q: number, seconds: number, peak: number, type: BiquadFilterType = 'bandpass'): void => {
    const n = noise(s, t, seconds)
    const e = envelope(s.ctx)
    strike(e.gain, t, peak, 0.002, seconds)
    n.connect(filter(s.ctx, type, hz, q)).connect(e).connect(out)
  }
  f.feet.forEach((at, foot) => {
    const t = s.t + at
    // A hind foot lands a little lighter than the fore; sound nine: a hurt one's, lighter still (LIMP).
    const g = foot ? F.hindFoot * (s.limp ? LIMP.hind : 1) : 1
    if (f.thump) {
      const th = osc(s, 'sine', f.thump.hz, t, f.thump.seconds)
      th.frequency.setValueAtTime(f.thump.hz, t)
      th.frequency.exponentialRampToValueAtTime(f.thump.toHz, t + f.thump.seconds * 0.6)
      const e = envelope(s.ctx)
      strike(e.gain, t, f.thump.gain * g, 0.006, f.thump.seconds)
      th.connect(e).connect(out)
    }
    if (f.body) burst(t, f.body.hz, f.body.q, f.body.seconds, f.body.gain * g)
    if (f.knock) {
      const k = osc(s, 'triangle', f.knock.hz * (0.95 + s.rng() * 0.1), t, f.knock.seconds)
      const e = envelope(s.ctx)
      strike(e.gain, t, f.knock.gain * g, 0.001, f.knock.seconds)
      k.connect(e).connect(out)
    }
    if (f.crunch) burst(t, f.crunch.hz, F.crunchQ, f.crunch.seconds, f.crunch.gain * g, 'lowpass')
    if (f.claws) for (let i = 0; i < f.claws.count; i++) burst(t + (i + 1) * f.claws.gapSeconds, f.claws.hz * (0.9 + s.rng() * 0.2), F.clawQ, F.clawSeconds, f.claws.gain * g)
  })
  const t = s.t + (f.feet[f.feet.length - 1] ?? 0)
  if (f.shake) for (let i = 0; i < f.shake.count; i++) burst(t + s.rng() * f.shake.seconds, between(s.rng, [f.shake.lowHz, f.shake.highHz]), F.tickQ, F.tickSeconds, f.shake.gain * (0.5 + s.rng() * 0.5))
  if (f.leaves) {
    const n = noise(s, t, f.leaves.seconds)
    const shiver = tremolo({ ...s, t }, F.shiverHz, F.shiver, f.leaves.seconds)
    const e = envelope(s.ctx)
    swell(e.gain, t, f.leaves.gain, 0.03, f.leaves.seconds, f.leaves.seconds * 0.7)
    n.connect(filter(s.ctx, 'bandpass', f.leaves.hz, 1.2)).connect(shiver).connect(e).connect(out)
  }
  if (f.ring) burst(t, f.ring.hz, f.ring.q, f.ring.seconds, f.ring.gain)
  // Sound nine: hurt, the last foot dragged after it.
  if (s.limp) {
    const n = noise(s, t + LIMP.dragAt, LIMP.dragSeconds)
    const e = envelope(s.ctx)
    swell(e.gain, t + LIMP.dragAt, LIMP.drag, LIMP.dragSeconds * 0.3, LIMP.dragSeconds, LIMP.dragSeconds * 0.4)
    n.connect(filter(s.ctx, 'lowpass', LIMP.dragHz, 1)).connect(e).connect(out)
  }
}

const footfall: Voice = (s, kind) => footfallOf(s, kind ?? 'diplodocus')

/**
 * Sound eleven: one foot of a hurt animal's limp (LIMP_GAIT): the weak hind foot light with the hip giving after it
 * (`cycle` seconds a cycle), or the sound foot whole.
 */
export function limpStepOf(s: Strike, kind: AnimalKind, weak: boolean, cycle: number): void {
  const G = LIMP_GAIT
  if (!weak) return footfallOf(s, kind)
  footfallOf(into(s, G.weak), kind)
  const t = s.t + G.hipAt * cycle
  const seconds = Math.min(G.hipSeconds, cycle * 0.3)
  const n = noise(s, t, seconds)
  const e = envelope(s.ctx)
  swell(e.gain, t, G.hip * FOOTFALLS[kind].level, seconds * 0.3, seconds, seconds * 0.5)
  n.connect(filter(s.ctx, 'lowpass', G.hipHz, 1)).connect(e).connect(s.out)
}

const charge: Voice = (s, kind) => {
  const v = VOICES.charge
  const size = sizeOf(kind ?? 'triceratops')
  for (let i = 0; i < v.beats; i++) {
    // Feet coming faster and louder.
    const t = s.t + v.seconds * (1 - (1 - i / v.beats) ** 1.6)
    const g = 0.3 + 0.7 * (i / v.beats)
    footfallOf(into({ ...s, t }, g * 0.7), kind ?? 'triceratops')
  }
  const rumble = noise(s, s.t, v.seconds + 0.2)
  const re = envelope(s.ctx)
  swell(re.gain, s.t, 0.9, v.seconds, v.seconds + 0.2, 0.15)
  rumble.connect(filter(s.ctx, 'lowpass', v.rumbleHz * (1.4 - size * 0.4), 1)).connect(re).connect(s.out)
  const breath = noise(s, s.t + v.seconds * 0.5, v.seconds * 0.6)
  const be = envelope(s.ctx)
  swell(be.gain, s.t + v.seconds * 0.5, 0.3, v.seconds * 0.4, v.seconds * 0.6, 0.05)
  breath.connect(filter(s.ctx, 'bandpass', v.breathHz, 1.5)).connect(be).connect(s.out)
}

/** Sound nine (gameplay's `backedOff`): a large animal letting you be: a long breath out, and a foot set down as it turns. */
const settle: Voice = (s, kind) => {
  const v = VOICES.settle
  const low = 1.3 - sizeOf(kind ?? 'triceratops') * 0.35
  for (const [at, seconds, g] of v.breaths) {
    const t = s.t + at
    const n = noise(s, t, seconds)
    const bp = filter(s.ctx, 'bandpass', v.fromHz * low, v.q)
    bp.frequency.setValueAtTime(v.fromHz * low, t)
    bp.frequency.exponentialRampToValueAtTime(v.toHz * low, t + seconds)
    const e = envelope(s.ctx)
    swell(e.gain, t, g, seconds * 0.12, seconds, seconds * 0.6)
    n.connect(bp).connect(e).connect(s.out)
  }
  footfallOf(into({ ...s, t: s.t + v.footAt }, v.foot), kind ?? 'triceratops')
}

const near: Voice = (s, kind) => {
  const v = VOICES.near
  const low = 1.3 - sizeOf(kind) * 0.5
  for (const [at, seconds, g] of v.snorts) {
    const t = s.t + at
    const n = noise(s, t, seconds)
    const e = envelope(s.ctx)
    swell(e.gain, t, g, seconds * 0.15, seconds, seconds * 0.6)
    n.connect(filter(s.ctx, 'bandpass', v.snortHz * low, v.snortQ)).connect(e).connect(s.out)
  }
  const sc = v.scrape
  footfallOf(into({ ...s, t: s.t + sc.at }, sc.foot), kind ?? 'velociraptor')
  const n = noise(s, s.t + sc.at, sc.seconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t + sc.at, sc.gain, 0.01, sc.seconds, sc.seconds * 0.7)
  n.connect(filter(s.ctx, 'bandpass', sc.hz, sc.q)).connect(e).connect(s.out)
  const gr = v.growl
  const t = s.t + gr.at
  const o = osc(s, 'sawtooth', gr.hz * low, t, gr.seconds)
  o.frequency.exponentialRampToValueAtTime(gr.toHz * low, t + gr.seconds)
  const rattle = tremolo({ ...s, t }, gr.rattleHz, gr.rattle, gr.seconds)
  const ge = envelope(s.ctx)
  swell(ge.gain, t, gr.gain, gr.seconds * 0.7, gr.seconds, gr.seconds * 0.25)
  o.connect(filter(s.ctx, 'lowpass', gr.cutHz, 1)).connect(rattle).connect(ge).connect(s.out)
}

/**
 * Sound fifteen (PROWL): an animal awake to you, prowling near: a low breath rasped through its teeth, a little higher for a
 * smaller animal, and one claw set down on the ground. Never a thump: the heartbeat is hurt's alone.
 */
const prowl: Voice = (s, kind) => {
  const v = PROWL
  const low = 1.3 - sizeOf(kind) * 0.5
  const b = v.breath
  const breath = noise(s, s.t, b.seconds)
  const voiced = osc(s, 'sawtooth', b.hz * low, s.t, b.seconds)
  const rasp = tremolo(s, b.rasp, 0.7, b.seconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 1, b.seconds * 0.35, b.seconds, b.seconds * 0.45)
  for (const hz of b.formants) breath.connect(filter(s.ctx, 'bandpass', hz * low, b.q)).connect(rasp)
  voiced.connect(filter(s.ctx, 'lowpass', 700, 0.8)).connect(gain(s.ctx, b.voiced)).connect(rasp)
  rasp.connect(e).connect(s.out)
  const c = v.claw
  const n = noise(s, s.t + c.at, c.seconds)
  const ce = envelope(s.ctx)
  strike(ce.gain, s.t + c.at, c.gain, 0.002, c.seconds)
  n.connect(filter(s.ctx, 'bandpass', c.hz, c.q)).connect(ce).connect(s.out)
}

const roar: Voice = (s, kind) => {
  callOf(into(s, VOICES.roarLevel), kind ?? 'tyrannosaurus', ANGRY)
}

/** A bend in cents for every oscillator of a sound, from `from` to `to` over `seconds`. */
function bent(s: Strike, from: number, to: number, seconds: number): Strike {
  const bend = new ConstantSourceNode(s.ctx, { offset: from })
  // On top of the pack's own voice.
  s.bend?.connect(bend.offset)
  bend.offset.setValueAtTime(from, s.t)
  bend.offset.linearRampToValueAtTime(to, s.t + seconds)
  bend.start(s.t)
  bend.stop(s.t + seconds * 4 + 1)
  return { ...s, bend }
}

/** An animal hurt (PAIN): its own angry call bent up and cut short, and its feet scuffing as it flinches. */
const hurt: Voice = (s, kind) => {
  const k = kind ?? 'velociraptor'
  const h = PAIN[k].hurt
  const cut = envelope(s.ctx)
  cut.connect(s.out)
  cut.gain.setValueAtTime(1, s.t)
  cut.gain.setValueAtTime(1, s.t + h.seconds - 0.03)
  cut.gain.linearRampToValueAtTime(0, s.t + h.seconds)
  callOf(bent({ ...s, out: cut }, h.fromCents, h.toCents, h.seconds), k, ANGRY)
  footfallOf(into(later(s, PAIN_SHAPE.flinchSeconds), PAIN_SHAPE.flinch), k)
}

/** Sound thirteen, a far wound (PACK_WOUND): the hunter's hurt cry, then its yelps, high and narrow, that carry. */
const wound: Voice = (s, kind) => {
  const v = PACK_WOUND
  const k = kind ?? 'velociraptor'
  hurt(s, k)
  const low = 1.45 - sizeOf(k)
  for (const at of v.yelps) {
    const t = s.t + at
    const o = osc(s, 'triangle', v.fromHz * low, t, v.yelpSeconds)
    o.frequency.setValueAtTime(v.fromHz * low, t)
    o.frequency.linearRampToValueAtTime(v.peakHz * low, t + v.yelpSeconds * 0.35)
    o.frequency.exponentialRampToValueAtTime(v.toHz * low, t + v.yelpSeconds)
    const e = envelope(s.ctx)
    swell(e.gain, t, v.yelp, 0.006, v.yelpSeconds, v.yelpSeconds * 0.4)
    o.connect(filter(s.ctx, 'bandpass', v.peakHz * low * 0.85, v.q / 3)).connect(e).connect(s.out)
  }
}

/**
 * Sound eleven: a round in a large animal or the big one (FLINCH): the round going in, then one cry of pain on the drawn
 * flinch's beats, its feet thrown back and set again. An animal FLINCH does not voice (a pack hunter) cries as it is hurt.
 */
const flinch: Voice = (s, kind) => {
  const F = FLINCH
  const k = kind ?? 'triceratops'
  const I = F.impact
  const th = osc(s, 'sine', I.thumpHz, s.t, I.thumpSeconds)
  th.frequency.exponentialRampToValueAtTime(I.toHz, s.t + I.thumpSeconds)
  const te = envelope(s.ctx)
  strike(te.gain, s.t, I.thump, SHARP, I.thumpSeconds)
  th.connect(te).connect(s.out)
  for (const [hz, q, seconds, peak] of [[I.hz, I.q, I.seconds, I.knock], [I.slapHz, 2, I.slapSeconds, I.slap]] as const) {
    const n = noise(s, s.t, seconds)
    const e = envelope(s.ctx)
    strike(e.gain, s.t, peak, SHARP, seconds)
    n.connect(filter(s.ctx, 'bandpass', hz, q)).connect(e).connect(s.out)
  }
  if (!(k in F.kinds)) return hurt(s, k)
  const c = F.kinds[k as keyof typeof F.kinds]
  const t = s.t + F.cryAt
  const cents = (x: number): number => c.hz * 2 ** (x / 1200)
  const { source, level } = formantVoice(s, cents(F.fromCents), c.formants, F.q, t, F.crySeconds)
  source.frequency.setValueAtTime(cents(F.fromCents), t)
  source.frequency.linearRampToValueAtTime(cents(F.peakCents), t + F.peakAt)
  source.frequency.exponentialRampToValueAtTime(cents(F.toCents), t + F.crySeconds)
  swell(level.gain, t, F.cry, F.peakAt * 0.5, F.crySeconds, F.crySeconds * 0.45)
  const air = noise(s, t, F.crySeconds)
  const ae = envelope(s.ctx)
  swell(ae.gain, t, F.breath, F.peakAt, F.crySeconds, F.crySeconds * 0.5)
  air.connect(filter(s.ctx, 'bandpass', F.breathHz, 1)).connect(ae).connect(s.out)
  footfallOf(into(later(s, F.recoilAt), F.recoil), k)
  footfallOf(into(later(s, F.standAt), F.stand), k)
}

/** An animal dying (PAIN): its own call drawn out and falling as it lets go, then its body down. */
const die: Voice = (s, kind) => {
  const k = kind ?? 'velociraptor'
  const d = PAIN[k].die
  const going = envelope(s.ctx)
  going.connect(s.out)
  going.gain.setValueAtTime(1, s.t)
  going.gain.setValueAtTime(1, s.t + d.seconds * PAIN_SHAPE.holdShare)
  going.gain.linearRampToValueAtTime(0, s.t + d.seconds)
  callOf(bent({ ...s, out: going }, 0, d.fallCents, d.seconds), k, { angry: false, long: d.long })
  footfallOf(into(later(s, d.thudAt), d.thud), k)
}

/** R87: one blast of the job's horn: it spins up and blares on two sour tones for `seconds`, then stops. */
function hornBlast(s: Strike, seconds: number): void {
  const v = VOICES.jobHorn
  const out = envelope(s.ctx)
  out.connect(s.out)
  swell(out.gain, s.t, 1, v.spinSeconds, seconds, v.tailSeconds)
  const drive = shaper(s.ctx, v.drive)
  const body = filter(s.ctx, 'bandpass', v.formantHz, v.formantQ)
  drive.connect(body).connect(gain(s.ctx, 1.4)).connect(out)
  drive.connect(filter(s.ctx, 'lowpass', v.formantHz * 0.5)).connect(gain(s.ctx, 0.6)).connect(out)
  for (const hz of v.hz) {
    const o = osc(s, 'sawtooth', hz, s.t, seconds)
    o.frequency.setValueAtTime(v.fromHz, s.t)
    o.frequency.exponentialRampToValueAtTime(hz, s.t + v.spinSeconds)
    o.frequency.setValueAtTime(hz, s.t + seconds - v.tailSeconds)
    o.frequency.exponentialRampToValueAtTime(hz * 0.8, s.t + seconds)
    o.connect(gain(s.ctx, 0.5)).connect(drive)
  }
}

/** 05 rule 6: one blast of the job's horn, calling one pack (round six: the rules sound each). */
const jobHorn: Voice = (s) => hornBlast(s, VOICES.jobHorn.blastSeconds)

/** 05 rule 6, round four: a job done: the lever ratcheting over and home, and the bolt's latch shutting and its iron ringing twice, rising (sound eight). */
const jobDone: Voice = (s) => {
  const v = VOICES.jobDone
  v.ratchets.forEach((at, i) => tick(later(s, at), v.ratchetHz * (1 - i * 0.06), 0.015, 0.7, 6))
  const t = s.t + v.clunkAt
  const k = osc(s, 'sine', v.clunkHz, t, v.clunkSeconds)
  k.frequency.exponentialRampToValueAtTime(v.toHz, t + v.clunkSeconds)
  const ke = envelope(s.ctx)
  strike(ke.gain, t, v.clunk, 0.002, v.clunkSeconds)
  k.connect(ke).connect(s.out)
  const b = noise(s, t, 0.1)
  const be = envelope(s.ctx)
  strike(be.gain, t, v.body, 0.001, 0.1)
  b.connect(filter(s.ctx, 'bandpass', v.bodyHz, 1.5)).connect(be).connect(s.out)
  // Sound eight: the latch snapping shut and the iron bar struck twice, rising; round six: each socket a step higher.
  tick(later(s, v.latch.at), v.latch.hz, v.latch.seconds, v.latch.gain, v.latch.q)
  const step = 2 ** ((Math.max(0, (s.count ?? 1) - 1) * v.boltStepCents) / 1200)
  const ring = filter(s.ctx, 'lowpass', v.ring.lowPassHz)
  ring.connect(s.out)
  v.ring.at.forEach((at, n) => {
    const bt = s.t + at
    v.ring.partials.forEach((k, i) => {
      const o = osc(s, 'sine', v.ring.hz[n]! * step * k, bt, v.ring.seconds / (1 + i))
      const e = envelope(s.ctx)
      strike(e.gain, bt, v.ring.gain * v.ring.partialGain[i]!, 0.002, v.ring.seconds / (1 + i))
      o.connect(e).connect(ring)
    })
  })
}

/**
 * 05 rule 8, round four: the big one's call in its own voice, and its own again lower and softer after it
 * (no other animal calls twice so), so it is not taken for a large animal's warning; its chest goes as it
 * is further off (`s.near`).
 */
const bigCall: Voice = (s, kind) => {
  const v = VOICES.bigCall
  const k = kind ?? 'tyrannosaurus'
  const shelf = new BiquadFilterNode(s.ctx, { type: 'lowshelf', frequency: v.chestHz, gain: v.chestDb * (1 - (s.near ?? 1)) })
  shelf.connect(into(s, v.level).out)
  const call = { ...s, out: shelf }
  callOf(call, k)
  const at = v.again.afterSeconds * (0.6 + KINDS[k].size * 0.6)
  callOf(bent(into(later(call, at), v.again.level), v.again.cents, v.again.cents - v.again.fallCents, at), k)
}

/** 05 rule 11, round four: the park's rotor siren at the last socket, winding up and down, high. */
const nightSiren: Voice = (s) => {
  const v = VOICES.siren
  const band = filter(s.ctx, 'highpass', v.highPassHz, 0.9)
  band.connect(filter(s.ctx, 'lowpass', v.lowPassHz, 0.7)).connect(s.out)
  const cycle = v.upSeconds + v.holdSeconds + v.downSeconds
  const seconds = cycle * v.cycles
  const level = envelope(s.ctx)
  level.connect(band)
  for (const [i, k] of v.harmonics.entries()) {
    const o = osc(s, i === 0 ? 'triangle' : 'sine', v.fromHz * k, s.t, seconds)
    vibrato(s, o, v.wobbleHz, v.wobbleCents, seconds)
    for (let c = 0; c < v.cycles; c++) {
      const t = s.t + c * cycle
      o.frequency.setValueAtTime(v.fromHz * k, t)
      o.frequency.exponentialRampToValueAtTime(v.hz * k, t + v.upSeconds)
      o.frequency.setValueAtTime(v.hz * k, t + v.upSeconds + v.holdSeconds)
      o.frequency.exponentialRampToValueAtTime(v.fromHz * k, t + cycle)
    }
    o.connect(gain(s.ctx, 1 / (k * k))).connect(level)
  }
  // A rotor siren is as loud as it is fast.
  for (let c = 0; c < v.cycles; c++) {
    const t = s.t + c * cycle
    level.gain.setValueAtTime(c === 0 ? 0 : 0.15, t)
    level.gain.linearRampToValueAtTime(1, t + v.upSeconds)
    level.gain.setValueAtTime(1, t + v.upSeconds + v.holdSeconds)
    level.gain.linearRampToValueAtTime(0.15, t + cycle)
  }
  level.gain.linearRampToValueAtTime(0, s.t + seconds + 0.05)
}

/** Sound eleven: the shortest attack whose strike falls (synth.ts `strike`: a shorter one holds its peak). */
const SHARP = MIX.declick

/** The rack's locker: its latch, its door swung open, the sheet knocked as it stops (VOICES.rackTake.locker). */
function locker(s: Strike, latch: number): void {
  const L = VOICES.rackTake.locker
  tick(s, L.latchHz, 0.012, latch, 4)
  const t = s.t + L.swingAt
  const n = noise(s, t, L.swingSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, t, L.swing, L.swingSeconds * 0.3, L.swingSeconds, L.swingSeconds * 0.4)
  n.connect(filter(s.ctx, 'bandpass', L.swingHz, L.swingQ)).connect(e).connect(s.out)
}

/** The bare box knocked hollow (a rack's sheet metal). */
function hollow(s: Strike, hz: number, q: number, seconds: number, peak: number): void {
  const h = noise(s, s.t, seconds)
  const he = envelope(s.ctx)
  strike(he.gain, s.t, peak, SHARP, seconds)
  h.connect(filter(s.ctx, 'bandpass', hz, q)).connect(gain(s.ctx, 3)).connect(he).connect(s.out)
}

/**
 * 05 rules 1 and 10: rounds taken from a rack. Sound eleven: the locker opened, then one brass round a beat, slow enough
 * to count, then the bolt. With none taken, the locker alone.
 */
const rackTake: Voice = (s) => {
  const v = VOICES.rackTake
  const L = v.locker
  locker(s, L.latch)
  hollow(later(s, L.knockAt), L.knockHz, L.knockQ, L.knockSeconds, L.knock)
  const n = Math.min(v.most, Math.max(0, Math.round(s.count ?? 1)))
  for (let i = 0; i < n; i++) {
    const r = later(s, v.firstAt + i * v.everySeconds)
    tick(r, v.clickHz, 0.012, v.click, 4)
    const hz = v.hz[i % v.hz.length]!
    for (const [ratio, g] of [[1, 1], [v.partials, v.upper]] as const) {
      const o = osc(r, 'sine', hz * ratio, r.t, v.ring * 3)
      const e = envelope(s.ctx)
      strike(e.gain, r.t, v.round * g, SHARP, v.ring)
      o.connect(e).connect(s.out)
    }
  }
  if (n > 0) reload(into(later(s, v.firstAt + (n - 1) * v.everySeconds + v.boltAfter), VOICES.reload.level / v.level), null)
}

/** Sound fourteen: a full rifle at a rack: the locker, a round lifted, pushed twice against the full magazine, the locker shut (VOICES.rackFull). */
const rackFull: Voice = (s) => {
  const v = VOICES.rackFull
  const L = VOICES.rackTake.locker
  locker(s, L.latch)
  const r = later(s, v.ringAt)
  const o = osc(r, 'sine', v.ringHz, r.t, v.ring * 3)
  const e = envelope(s.ctx)
  strike(e.gain, r.t, v.round, SHARP, v.ring)
  o.connect(e).connect(s.out)
  for (const at of v.pushes) {
    tick(later(s, at), v.pushHz, v.pushSeconds, v.push, v.pushQ)
    hollow(later(s, at), v.stopHz, 4, v.stopSeconds, v.stop)
  }
  tick(later(s, v.shutAt), v.shutHz, 0.012, v.shut, 4)
  hollow(later(s, v.shutAt), v.thudHz, 4, v.stopSeconds * 2, v.thud)
}

const door: Voice = (s) => {
  const v = VOICES.door
  const scrape = noise(s, s.t, v.scrapeSeconds)
  const bp = filter(s.ctx, 'bandpass', v.scrapeHz, v.scrapeQ)
  const wob = osc(s, 'sine', v.scrapeWobbleHz, s.t, v.scrapeSeconds)
  wob.connect(gain(s.ctx, v.scrapeHz * 0.25)).connect(bp.frequency)
  const se = envelope(s.ctx)
  swell(se.gain, s.t, 1.6, 0.05, v.scrapeSeconds, 0.05)
  scrape.connect(bp).connect(se).connect(s.out)
  const t = s.t + v.scrapeSeconds
  const thunk = osc(s, 'sine', v.thunkHz * 1.6, t, v.thunkSeconds)
  thunk.frequency.setValueAtTime(v.thunkHz * 1.6, t)
  thunk.frequency.exponentialRampToValueAtTime(v.thunkHz, t + v.thunkSeconds * 0.5)
  const te = envelope(s.ctx)
  strike(te.gain, t, v.thunk, 0.003, v.thunkSeconds)
  thunk.connect(te).connect(s.out)
  const clank = noise(s, t, 0.08)
  const ce = envelope(s.ctx)
  strike(ce.gain, t, v.clank, 0.001, 0.08)
  clank.connect(filter(s.ctx, 'bandpass', v.clankHz, 6)).connect(ce).connect(s.out)
  const panel = noise(s, t, v.bodySeconds)
  const pe = envelope(s.ctx)
  strike(pe.gain, t, v.body, 0.002, v.bodySeconds)
  panel.connect(filter(s.ctx, 'bandpass', v.bodyHz, v.bodyQ)).connect(pe).connect(s.out)
}

/** A mains hum: `hz` and two harmonics, in and held and out over `seconds`. */
function hum(s: Strike, hz: number, seconds: number, peak: number): void {
  const e = envelope(s.ctx)
  swell(e.gain, s.t, peak, seconds * 0.25, seconds, seconds * 0.4)
  e.connect(s.out)
  for (const [k, type] of [[1, 'sine'], [2, 'triangle'], [3, 'sine']] as const) osc(s, type, hz * k, s.t, seconds).connect(gain(s.ctx, 1 / k)).connect(e)
}

/** Round three, R101, R115: a relay on: the breaker thrown home, its arm settling, the lamps' hum coming in. */
const breaker: Voice = (s) => {
  const v = VOICES.breaker
  const knock = osc(s, 'sine', v.knockHz, s.t, v.knockSeconds)
  knock.frequency.setValueAtTime(v.knockHz, s.t)
  knock.frequency.exponentialRampToValueAtTime(v.toHz, s.t + v.knockSeconds)
  const ke = envelope(s.ctx)
  strike(ke.gain, s.t, v.knock, 0.002, v.knockSeconds)
  knock.connect(ke).connect(s.out)
  // The knock's body, so a laptop plays it.
  const body = noise(s, s.t, 0.12)
  const be = envelope(s.ctx)
  strike(be.gain, s.t, v.body, 0.001, 0.12)
  body.connect(filter(s.ctx, 'bandpass', v.bodyHz, 1.5)).connect(be).connect(s.out)
  v.clatters.forEach((at, i) => tick(later(s, at), v.clatterHz * (1 + i * 0.13), 0.02, v.clatter * (1 - i * 0.25), 6))
  hum(later(s, 0.08), v.humHz, v.humSeconds, v.hum)
  const buzz = noise(s, s.t + 0.08, v.humSeconds)
  const ze = envelope(s.ctx)
  swell(ze.gain, s.t + 0.08, v.buzz, v.humSeconds * 0.25, v.humSeconds, v.humSeconds * 0.4)
  buzz.connect(filter(s.ctx, 'bandpass', v.buzzHz, 3)).connect(tremolo(later(s, 0.08), v.humHz, 0.8, v.humSeconds)).connect(ze).connect(s.out)
}

/** R95(d), round three: a relay already on: its lever knocked dry against the stop, over the hum it already makes. */
const already: Voice = (s) => {
  const v = VOICES.already
  tick(s, v.stopHz, v.stopSeconds, v.stop, v.stopQ)
  const b = noise(s, s.t, v.bodySeconds)
  const be = envelope(s.ctx)
  strike(be.gain, s.t, v.body, 0.001, v.bodySeconds)
  b.connect(filter(s.ctx, 'bandpass', v.bodyHz, 2)).connect(be).connect(s.out)
  hum(s, v.humHz, v.humSeconds, v.hum)
}

/** R95(d), round three: a refuge without power: a switch that does not catch, twice, and a dead tube ticking. */
const dead: Voice = (s) => {
  const v = VOICES.dead
  for (const at of v.clicks) tick(later(s, at), v.clickHz, 0.008, v.click, v.clickQ)
  for (let i = 0; i < v.ticks; i++) tick(later(s, v.tickAt + i * v.tickEvery * (1 + i * 0.3)), v.tickHz, 0.004, v.tick * (1 - i * 0.2), 3)
  const t = s.t + v.tickAt
  const buzz = osc(s, 'sawtooth', v.buzzHz, t, v.buzzSeconds)
  const e = envelope(s.ctx)
  strike(e.gain, t, v.buzz, 0.01, v.buzzSeconds)
  buzz.connect(filter(s.ctx, 'bandpass', v.buzzHz * 8, 2)).connect(e).connect(s.out)
}

/** R95(d): an empty rack. Sound eleven: the locker's latch and the bare box knocked once, shorter than a rack that gives. */
const rack: Voice = (s) => {
  const v = VOICES.rack
  tick(s, VOICES.rackTake.locker.latchHz, 0.012, v.latch, 4)
  hollow(later(s, v.hollowAt), v.hollowHz, v.hollowQ, v.hollowSeconds, v.hollow)
}

/** R90: the barred door tried: the handle, the bar knocking in its brackets, the door not moving. */
const barred: Voice = (s) => {
  const v = VOICES.barred
  tick(s, v.handleHz, 0.015, 0.8, 4)
  v.knocks.forEach((at, i) => {
    const t = s.t + 0.04 + at
    const k = noise(s, t, v.ringSeconds)
    const e = envelope(s.ctx)
    strike(e.gain, t, 1 - i * 0.15, 0.001, v.ringSeconds)
    k.connect(filter(s.ctx, 'bandpass', v.hz[i] ?? v.hz[0], v.ringQ)).connect(gain(s.ctx, 3)).connect(e).connect(s.out)
    const b = noise(s, t, v.bodySeconds)
    const be = envelope(s.ctx)
    strike(be.gain, t, v.body * (1 - i * 0.2), 0.002, v.bodySeconds)
    b.connect(filter(s.ctx, 'bandpass', v.bodyHz, v.bodyQ)).connect(be).connect(s.out)
  })
}

/** R89: an animal feeding: tearing, chewing, a bone now and then; a big animal slower and lower. */
const feed: Voice = (s, kind) => {
  const v = VOICES.feed
  const size = sizeOf(kind ?? 'velociraptor')
  const slow = 0.7 + size * 0.6
  for (let t = s.t + s.rng() * 0.2; t < s.t + v.seconds; t += between(s.rng, v.chewEvery) * slow) {
    const n = noise(s, t, v.chewSeconds * slow)
    const e = envelope(s.ctx)
    swell(e.gain, t, 0.6 + s.rng() * 0.4, 0.01, v.chewSeconds * slow, v.chewSeconds * 0.6)
    n.connect(filter(s.ctx, 'bandpass', (v.chewHz * (1.3 - size * 0.5)) * (0.8 + s.rng() * 0.4), 1.5)).connect(e).connect(s.out)
  }
  for (let i = 0; i < v.tears; i++) {
    const t = s.t + s.rng() * (v.seconds - v.tearSeconds)
    const n = noise(s, t, v.tearSeconds)
    const rip = tremolo({ ...s, t }, 30 + s.rng() * 30, 0.8, v.tearSeconds, 'sawtooth')
    const e = envelope(s.ctx)
    swell(e.gain, t, 0.7, 0.03, v.tearSeconds, 0.08)
    n.connect(filter(s.ctx, 'bandpass', v.tearHz * (1.2 - size * 0.4), v.tearQ)).connect(rip).connect(e).connect(s.out)
  }
  for (let i = 0; i < v.cracks; i++) tick(later(s, s.rng() * v.seconds), v.crackHz * (0.7 + s.rng() * 0.6), 0.012, 0.8, 3)
}

export type Stance = 'crouch' | 'walk' | 'sprint'

/**
 * Your step. `surface` is set by the engine from where you stand. Round four: a sprint is loud and sprays
 * grit, a crouch a soft dull roll of the foot, so your feet say which you are doing.
 */
export type Surface = 'paving' | 'grass' | 'grille' | 'water'
export function stepOn(given: Strike, surface: Surface, stance: Stance): void {
  const v = VOICES.steps
  const sprint = stance === 'sprint'
  const crouch = stance === 'crouch'
  const dull = crouch ? filter(given.ctx, 'lowpass', v.crouch.lowpassHz) : null
  dull?.connect(given.out)
  const s = dull ? { ...given, out: dull } : given
  const jitter = 1 + (s.rng() - 0.5) * 2 * v.jitter
  const g = (sprint ? v.sprint.gain : crouch ? v.crouch.gain : 1) * jitter
  const short = sprint ? v.sprint.shorter : crouch ? v.crouch.longer : 1
  const heelBy = sprint ? v.sprint.heel : 1
  if (sprint) {
    const spray = noise(s, s.t + 0.01, 0.12)
    const se = envelope(s.ctx)
    swell(se.gain, s.t + 0.01, v.sprint.spray * jitter * VOICES.steps.paving.level, 0.01, 0.12, 0.08)
    spray.connect(filter(s.ctx, 'bandpass', v.sprint.sprayHz, 0.8)).connect(se).connect(s.out)
    // Sound nine: the kit on you rattling after the heel.
    const k = v.sprint.kit
    for (let i = 0; i < k.ticks; i++) tick({ ...s, t: s.t + k.at + i * k.gap * (0.8 + s.rng() * 0.4) }, k.hz * (0.9 + s.rng() * 0.2), k.seconds, k.gain * g * VOICES.steps.paving.level, k.q)
  }
  // Sound nine: crouched, the heel and then the toe.
  const feet: readonly (readonly [number, number])[] = crouch ? [[0, 1], [v.crouch.toeAt, v.crouch.toe]] : [[0, 1]]
  for (const [after, share] of feet) {
    const t = s.t + after
    if (surface === 'grille') {
      // Branch home/room-art: the steel walk of a keepers' tunnel.
      const p = KEEPER_SOUND.grille
      const out = into(s, p.level * g * share)
      const click = noise(s, t, 0.012)
      const ce = envelope(s.ctx)
      strike(ce.gain, t, p.click, 0.001, 0.012 * short)
      click.connect(filter(s.ctx, 'bandpass', p.clickHz * jitter, 4)).connect(ce).connect(out.out)
      for (const hz of p.ringHz) {
        const ring = noise(s, t, p.ringSeconds)
        const re = envelope(s.ctx)
        strike(re.gain, t, p.ring, 0.002, p.ringSeconds * short)
        ring.connect(filter(s.ctx, 'bandpass', hz * jitter, 16)).connect(re).connect(out.out)
      }
      const knock = osc(s, 'sine', p.knockHz * jitter, t, p.knockSeconds)
      const ke = envelope(s.ctx)
      strike(ke.gain, t, p.knock * heelBy, 0.003, p.knockSeconds)
      knock.connect(ke).connect(out.out)
    } else if (surface === 'water') {
      const p = v.water
      const out = into(s, p.level * g * share)
      for (const [w, from] of [[p.slap, t], [p.draw, t + p.draw.at]] as const) {
        const wash = noise(s, from, w.seconds)
        const band = filter(s.ctx, 'bandpass', w.hz * jitter, w.q)
        band.frequency.exponentialRampToValueAtTime(w.toHz * jitter, from + w.seconds)
        const we = envelope(s.ctx)
        if (w === p.slap) strike(we.gain, from, w.gain * heelBy, 0.004, w.seconds)
        else swell(we.gain, from, w.gain, w.seconds * 0.4, w.seconds * short, w.seconds * 0.5)
        wash.connect(band).connect(we).connect(out.out)
      }
      const d = p.drops
      for (let i = 0; i < d.count; i++) {
        const at = t + d.at + s.rng() * d.spread
        const hz = d.hz[0]! + s.rng() * (d.hz[1]! - d.hz[0]!)
        const drop = osc(s, 'sine', hz, at, d.seconds)
        drop.frequency.exponentialRampToValueAtTime(hz * d.rise, at + d.seconds)
        const de = envelope(s.ctx)
        strike(de.gain, at, d.gain * (0.5 + s.rng() * 0.5), 0.002, d.seconds)
        drop.connect(de).connect(out.out)
      }
    } else if (surface === 'paving') {
      const p = v.paving
      const out = into(s, p.level * g * share)
      const click = noise(s, t, p.clickSeconds)
      const ce = envelope(s.ctx)
      strike(ce.gain, t, 1, 0.001, p.clickSeconds * short)
      click.connect(filter(s.ctx, 'bandpass', p.clickHz * jitter, p.clickQ)).connect(ce).connect(out.out)
      const heel = osc(s, 'sine', p.heelHz * jitter, t, 0.08)
      const he = envelope(s.ctx)
      strike(he.gain, t, p.heel * heelBy, 0.002, 0.07)
      heel.connect(he).connect(out.out)
      const scuff = noise(s, t + 0.02, p.scuffSeconds)
      const se = envelope(s.ctx)
      swell(se.gain, t + 0.02, p.scuff, 0.02, p.scuffSeconds * short, p.scuffSeconds * 0.6)
      scuff.connect(filter(s.ctx, 'highpass', p.scuffHz)).connect(se).connect(out.out)
    } else {
      const p = v.grass
      const out = into(s, p.level * g * share)
      const swish = noise(s, t, p.swishSeconds)
      const se = envelope(s.ctx)
      swell(se.gain, t, 1, p.swishSeconds * 0.3 * short, p.swishSeconds * short, p.swishSeconds * 0.5)
      swish.connect(filter(s.ctx, 'bandpass', p.swishHz * jitter, p.swishQ)).connect(se).connect(out.out)
      const heel = osc(s, 'sine', p.heelHz * jitter, t, 0.1)
      const he = envelope(s.ctx)
      strike(he.gain, t, p.heel * heelBy, 0.006, 0.09)
      heel.connect(he).connect(out.out)
    }
  }
}

const shout: Voice = (s) => {
  const v = VOICES.shout
  for (const [at, seconds, formants] of v.syllables) {
    const t = s.t + at
    const hz = v.hz * (1 + (s.rng() - 0.5) * 0.1)
    const { source, level } = formantVoice(s, hz, formants, 6, t, seconds + 0.02)
    source.frequency.setValueAtTime(hz, t)
    source.frequency.linearRampToValueAtTime(hz * v.rise, t + seconds * 0.4)
    source.frequency.linearRampToValueAtTime(hz * 0.9, t + seconds)
    swell(level.gain, t, 3, 0.02, seconds, 0.05)
    const b = noise(s, t, seconds)
    const be = envelope(s.ctx)
    swell(be.gain, t, v.breath, 0.02, seconds, 0.05)
    b.connect(filter(s.ctx, 'bandpass', formants[1] ?? 1500, 2)).connect(be).connect(s.out)
  }
}

/** A member dying: his last breath out, falling, and his radio's channel left open with nobody on it, until it clicks off. */
const memberDie: Voice = (s) => {
  const v = VOICES.memberDie
  const breath = noise(s, s.t, v.seconds)
  const be = envelope(s.ctx)
  swell(be.gain, s.t, 1.6, 0.05, v.seconds, v.seconds * 0.7)
  for (const hz of v.breathHz) {
    const f = filter(s.ctx, 'bandpass', hz, v.breathQ)
    f.frequency.exponentialRampToValueAtTime(hz * 0.6, s.t + v.seconds)
    breath.connect(f).connect(be)
  }
  be.connect(s.out)
  const t = s.t + v.carrierAt
  const carrier = noise(s, t, v.carrierSeconds)
  const ce = envelope(s.ctx)
  swell(ce.gain, t, v.carrier, 0.02, v.carrierSeconds, 0.01)
  carrier.connect(filter(s.ctx, 'bandpass', v.carrierHz, v.carrierQ)).connect(ce).connect(s.out)
  tick(later(s, v.carrierAt + v.carrierSeconds), v.clickHz, 0.02, 0.6, 3)
}

/** Round four, R108, R123: a man of the detail steps in front of you: his boots skidding in on the gravel, his shout over them. */
const memberStep: Voice = (s) => {
  const v = VOICES.memberStep
  for (const at of v.skids) {
    const n = noise(s, s.t + at, v.skidSeconds)
    const e = envelope(s.ctx)
    swell(e.gain, s.t + at, v.skid, 0.01, v.skidSeconds, v.skidSeconds * 0.6)
    n.connect(filter(s.ctx, 'bandpass', v.skidHz, 1.2)).connect(e).connect(s.out)
  }
  shout(into(later(s, v.shoutAt), VOICES.shout.level / v.level), null)
}

/** R80: the bite: a crunch with bone cracking in it, the weight landing, your gasp cut off. */
const playerDie: Voice = (given) => {
  const v = VOICES.playerDie
  // Round three: the same every time, so a death is known as one.
  const s: Strike = { ...given, rng: seeded(VOICES.death.seed) }
  const d = VOICES.death
  const ring = osc(s, 'sine', d.ringHz, s.t + d.ringAt, d.ringSeconds)
  const re = envelope(s.ctx)
  swell(re.gain, s.t + d.ringAt, d.ring, 0.15, d.ringSeconds, d.ringSeconds * 0.7)
  ring.connect(re).connect(s.out)
  const gasp = noise(s, s.t, v.gaspSeconds)
  const ge = envelope(s.ctx)
  swell(ge.gain, s.t, 0.5, v.gaspSeconds * 0.8, v.gaspSeconds, 0.01)
  gasp.connect(filter(s.ctx, 'bandpass', v.gaspHz, 2.5)).connect(ge).connect(s.out)
  const t = s.t + v.gaspSeconds
  const crunch = noise(s, t, v.crunchSeconds)
  const ce = envelope(s.ctx)
  strike(ce.gain, t, 1.2, 0.002, v.crunchSeconds)
  crunch.connect(filter(s.ctx, 'lowpass', v.crunchHz * 2, 0.8)).connect(ce).connect(s.out)
  for (let i = 0; i < v.crack; i++) {
    const at = t + s.rng() * v.crunchSeconds
    const c = noise(s, at, 0.006)
    const e = envelope(s.ctx)
    strike(e.gain, at, 0.9, 0.0005, 0.006)
    c.connect(filter(s.ctx, 'bandpass', v.crunchHz * (2 + s.rng() * 3), 3)).connect(e).connect(s.out)
  }
  const thud = osc(s, 'sine', v.thudHz * 2, t, v.seconds - v.gaspSeconds)
  thud.frequency.exponentialRampToValueAtTime(v.thudHz * 0.6, t + 0.3)
  const te = envelope(s.ctx)
  strike(te.gain, t, v.thud, 0.004, v.seconds - v.gaspSeconds)
  thud.connect(te).connect(s.out)
}

/** Round three, R80, R119: the waking at the red beat: a breath dragged in, the heart twice. Its own dice. */
const wake: Voice = (given) => {
  const v = VOICES.wake
  const s: Strike = { ...given, rng: seeded(v.seed) }
  const breath = noise(s, s.t, v.breathSeconds)
  const band = filter(s.ctx, 'bandpass', v.breathHz[0], v.breathQ)
  band.frequency.setValueAtTime(v.breathHz[0], s.t)
  band.frequency.exponentialRampToValueAtTime(v.breathHz[1], s.t + v.breathSeconds)
  const be = envelope(s.ctx)
  swell(be.gain, s.t, 1, v.breathSeconds * 0.75, v.breathSeconds, 0.05)
  breath.connect(band).connect(be).connect(s.out)
  for (const at of v.beats) {
    const t = s.t + at
    const b = osc(s, 'sine', v.beatHz * 1.6, t, v.beatSeconds)
    b.frequency.exponentialRampToValueAtTime(v.beatHz, t + v.beatSeconds * 0.5)
    const e = envelope(s.ctx)
    strike(e.gain, t, v.beat, 0.004, v.beatSeconds)
    b.connect(e).connect(s.out)
    // Its knock in the chest, for a laptop.
    const k = noise(s, t, 0.06)
    const ke = envelope(s.ctx)
    strike(ke.gain, t, v.knock, 0.002, 0.06)
    k.connect(filter(s.ctx, 'bandpass', v.knockHz, 1.4)).connect(ke).connect(s.out)
  }
}

/** Round three, R108, R116: a member takes the blow meant for you: their body hit, their cry cut, their radio dead. */
const memberHit: Voice = (s) => {
  const v = VOICES.memberHit
  const thud = osc(s, 'sine', v.thudHz * 1.8, s.t, v.thudSeconds)
  thud.frequency.exponentialRampToValueAtTime(v.thudHz, s.t + v.thudSeconds * 0.4)
  const te = envelope(s.ctx)
  strike(te.gain, s.t, v.thud, 0.002, v.thudSeconds)
  thud.connect(te).connect(s.out)
  const body = noise(s, s.t, 0.1)
  const bo = envelope(s.ctx)
  strike(bo.gain, s.t, v.thud * 1.5, 0.001, 0.1)
  body.connect(filter(s.ctx, 'bandpass', v.thudHz * 5, 1.2)).connect(bo).connect(s.out)
  v.gears.forEach((at, i) => tick(later(s, at), v.gearHz * (1 + i * 0.21), 0.02, v.gear, 5))
  // The cry, cut off.
  const c = VOICES.shout
  const t = s.t + v.cryAt
  const { source, level } = formantVoice(s, c.hz * 1.3, c.syllables[0][2], 6, t, v.crySeconds)
  source.frequency.setValueAtTime(c.hz * 1.5, t)
  source.frequency.linearRampToValueAtTime(c.hz * 1.1, t + v.crySeconds)
  level.gain.setValueAtTime(0, t)
  level.gain.linearRampToValueAtTime(2.6, t + 0.02)
  level.gain.setValueAtTime(2.6, t + v.crySeconds - 0.02)
  level.gain.linearRampToValueAtTime(0, t + v.crySeconds)
  // Their radio: one burst of static, then nothing.
  const bt = s.t + v.burstAt
  tick(later(s, v.burstAt), VOICES.radio.squelchHz, VOICES.radio.squelchSeconds, 0.6, 0.5)
  const st = noise(s, bt, v.burstSeconds)
  const se = envelope(s.ctx)
  swell(se.gain, bt, v.burst, 0.01, v.burstSeconds, 0.005)
  st.connect(filter(s.ctx, 'highpass', VOICES.radio.bandLowHz)).connect(filter(s.ctx, 'lowpass', VOICES.radio.bandHighHz)).connect(shaper(s.ctx, 3)).connect(se).connect(s.out)
}

/** Round three, R97: the contain failed: the pen's gate swinging off its lock, groaning, and coming to rest. */
const containFailed: Voice = (s) => {
  const v = VOICES.containFailed
  const n = noise(s, s.t, v.seconds)
  const band = filter(s.ctx, 'bandpass', v.fromHz, v.q)
  band.frequency.setValueAtTime(v.fromHz, s.t)
  band.frequency.exponentialRampToValueAtTime(v.toHz, s.t + v.seconds)
  const shudder = tremolo(s, 11, 0.7, v.seconds, 'sawtooth')
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 3, 0.3, v.seconds, 0.4)
  n.connect(band).connect(shudder).connect(e).connect(s.out)
  for (const hz of v.ringHz) {
    const r = noise(s, s.t, v.seconds)
    const re = envelope(s.ctx)
    swell(re.gain, s.t, v.ring, 0.5, v.seconds, 1)
    r.connect(filter(s.ctx, 'bandpass', hz, 40)).connect(gain(s.ctx, 4)).connect(re).connect(s.out)
  }
  const k = noise(s, s.t + v.knockAt, 0.25)
  const ke = envelope(s.ctx)
  strike(ke.gain, s.t + v.knockAt, v.knock, 0.002, 0.25)
  k.connect(filter(s.ctx, 'bandpass', 180, 2)).connect(ke).connect(s.out)
}

/** What a rifle is made of: yours (VOICES.shot) or a man's (SAVE_SOUND.rifle). */
type Rifle = Readonly<Record<'crackSeconds' | 'crackHz' | 'bodyHz' | 'toHz' | 'bodySeconds' | 'body' | 'boomHz' | 'rollSeconds' | 'rollHz' | 'roll', number>> & {
  readonly echoes: readonly (readonly [number, number, number])[]
}

/** The shot itself: the crack, the body, the boom. */
function shotBody(s: Strike, v: Rifle): void {
  const crack = noise(s, s.t, v.crackSeconds * 3)
  const ce = envelope(s.ctx)
  strike(ce.gain, s.t, 1.5, 0.0005, v.crackSeconds * 3)
  crack.connect(filter(s.ctx, 'highpass', v.crackHz * 0.3)).connect(ce).connect(s.out)
  const body = osc(s, 'sine', v.bodyHz, s.t, v.bodySeconds)
  body.frequency.exponentialRampToValueAtTime(v.toHz, s.t + v.bodySeconds)
  const be = envelope(s.ctx)
  strike(be.gain, s.t, v.body, 0.001, v.bodySeconds)
  body.connect(be).connect(s.out)
  const boom = noise(s, s.t, v.bodySeconds)
  const bo = envelope(s.ctx)
  strike(bo.gain, s.t, 0.8, 0.001, v.bodySeconds)
  boom.connect(filter(s.ctx, 'lowpass', v.boomHz)).connect(bo).connect(s.out)
}

/** A shot, and round four: the park throwing it back, slap after darker slap, then a long low roll: heard far off. */
function rifleOf(s: Strike, v: Rifle): void {
  shotBody(s, v)
  for (const [at, level, hz] of v.echoes) {
    const back = filter(s.ctx, 'lowpass', hz)
    back.connect(gain(s.ctx, level)).connect(s.out)
    shotBody({ ...later(s, at), out: back }, v)
  }
  const roll = noise(s, s.t + 0.05, v.rollSeconds)
  const re = envelope(s.ctx)
  swell(re.gain, s.t + 0.05, v.roll, 0.12, v.rollSeconds, v.rollSeconds * 0.85)
  roll.connect(filter(s.ctx, 'lowpass', v.rollHz)).connect(re).connect(s.out)
}

const shot: Voice = (s) => rifleOf(s, VOICES.shot)

/** Sound fifteen: the map lifted (`up`) or folded down: a rustle of stiff paper with its crackles, and down, the slap. */
function paper(s: Strike, v: typeof VOICES.map.up | typeof VOICES.map.down): void {
  const n = noise(s, s.t, v.seconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 1, v.seconds * 0.4, v.seconds, v.seconds * 0.5)
  n.connect(filter(s.ctx, 'bandpass', v.hz, v.q)).connect(e).connect(s.out)
  for (let i = 0; i < v.crackles; i++) tick(later(s, s.rng() * v.seconds), v.crackleHz * (0.8 + s.rng() * 0.4), 0.008, v.crackle * (0.5 + s.rng() * 0.5), 4)
  if ('slap' in v) {
    const slap = noise(s, s.t + v.seconds, 0.05)
    const se = envelope(s.ctx)
    strike(se.gain, s.t + v.seconds, v.slap, 0.002, 0.05)
    slap.connect(filter(s.ctx, 'lowpass', v.slapHz)).connect(se).connect(s.out)
  }
}

/** Sound fifteen: the pencil's strokes on the map (VOICES.map.pencil). */
function pencil(s: Strike): void {
  const v = VOICES.map.pencil
  for (const at of v.strokes) {
    const n = noise(s, s.t + at, v.seconds)
    const e = envelope(s.ctx)
    swell(e.gain, s.t + at, 1, v.seconds * 0.3, v.seconds, v.seconds * 0.4)
    n.connect(filter(s.ctx, 'bandpass', v.hz * (0.9 + s.rng() * 0.2), v.q)).connect(e).connect(s.out)
  }
}

/** Sound fifteen: the pistol off the shelf and its slide checked (VOICES.map.take). */
function pistolTake(s: Strike): void {
  const v = VOICES.map.take
  tick(s, v.grip.hz, v.grip.seconds, v.grip.gain, v.grip.q)
  v.check.at.forEach((at, i) => tick(later(s, at), v.check.hz[i] ?? v.check.hz[0], v.check.seconds, v.check.gain, v.check.q))
}

/** Sound fifteen: the other gun drawn (VOICES.map.draw): out of its strap, and its safety off. */
function gunDraw(s: Strike): void {
  const v = VOICES.map.draw
  const n = noise(s, s.t, v.leather.seconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, v.leather.gain, v.leather.seconds * 0.3, v.leather.seconds, v.leather.seconds * 0.5)
  n.connect(filter(s.ctx, 'bandpass', v.leather.hz, v.leather.q)).connect(e).connect(s.out)
  tick(later(s, v.click.at), v.click.hz, v.click.seconds, v.click.gain, v.click.q)
}

/** Sound fifteen: a wreck found, the wind in its torn metal (VOICES.map.wreck), from where it lies. */
function wreck(s: Strike): void {
  const v = VOICES.map.wreck
  const creak = osc(s, 'sawtooth', v.fromHz, s.t, v.seconds)
  creak.frequency.exponentialRampToValueAtTime(v.toHz, s.t + v.seconds)
  const grain = gain(s.ctx, 0.5)
  osc(s, 'square', v.grainHz, s.t, v.seconds).connect(gain(s.ctx, 0.5)).connect(grain.gain)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 0.6, v.seconds * 0.3, v.seconds, v.seconds * 0.4)
  creak.connect(filter(s.ctx, 'lowpass', v.lowpassHz)).connect(grain).connect(e).connect(s.out)
  const ring = osc(later(s, v.ringAt), 'sine', v.ringHz, s.t + v.ringAt, v.ringSeconds)
  const re = envelope(s.ctx)
  strike(re.gain, s.t + v.ringAt, v.ring, 0.004, v.ringSeconds)
  ring.connect(filter(s.ctx, 'bandpass', v.ringHz, v.ringQ / 10)).connect(re).connect(s.out)
}

/** Sound fifteen: the pistol (VOICES.pistol): its shot, its slide cycling after it, and on the last round its slide locked back. */
function pistolOf(s: Strike, last: boolean): void {
  const v = VOICES.pistol
  rifleOf(s, v)
  if (!last) {
    v.slide.at.forEach((at, i) => tick(later(s, at), v.slide.hz[i] ?? v.slide.hz[0], v.slide.seconds, v.slide.gain, v.slide.q))
    return
  }
  const lock = later(s, v.lock.at)
  tick(lock, v.lock.hz, v.lock.seconds, v.lock.gain, v.lock.q)
  const ring = osc(lock, 'sine', v.lock.ringHz, lock.t, v.lock.ringSeconds)
  const re = envelope(s.ctx)
  strike(re.gain, lock.t, v.lock.ring, 0.002, v.lock.ringSeconds)
  ring.connect(filter(s.ctx, 'bandpass', v.lock.ringHz, v.lock.ringQ / 10)).connect(re).connect(s.out)
}

/** Sound seven, 05 rule 3: a man's rifle, not yours: heavier and rounder, and his lever worked after it. */
const memberRifle: Voice = (s) => {
  const v = SAVE_SOUND.rifle
  rifleOf(s, v)
  const ring = noise(s, s.t, v.ring.seconds)
  const re = envelope(s.ctx)
  strike(re.gain, s.t, v.ring.gain, 0.002, v.ring.seconds)
  ring.connect(filter(s.ctx, 'bandpass', v.ring.hz, v.ring.q)).connect(gain(s.ctx, 6)).connect(re).connect(s.out)
  v.lever.clacks.forEach((at, i) => tick(later(s, v.lever.at + at), v.lever.hz[i] ?? v.lever.hz[0], v.lever.seconds, v.lever.gain, v.lever.q))
}

/** Sound seven, 05 rule 3: one of his boots coming in fast: the heel, the gravel under it, his kit on him. */
const memberBoot: Voice = (s) => {
  const v = SAVE_SOUND.boot
  const heel = osc(s, 'sine', v.thudHz * 1.6, s.t, v.thudSeconds)
  heel.frequency.exponentialRampToValueAtTime(v.thudHz, s.t + v.thudSeconds * 0.5)
  const he = envelope(s.ctx)
  strike(he.gain, s.t, v.thud, 0.002, v.thudSeconds)
  heel.connect(he).connect(s.out)
  const grit = noise(s, s.t, v.gritSeconds)
  const ge = envelope(s.ctx)
  strike(ge.gain, s.t + 0.005, v.grit, 0.004, v.gritSeconds)
  grit.connect(filter(s.ctx, 'bandpass', v.gritHz * (0.85 + s.rng() * 0.3), v.gritQ)).connect(ge).connect(s.out)
  tick(later(s, 0.03 + s.rng() * 0.03), v.kitHz * (0.9 + s.rng() * 0.2), 0.015, v.kit, 4)
}

/**
 * Sound seven, 05 rule 3 (the owner, 2026-12-19: "yes you can take a hit yourself."): the blow that hurts you. Claws
 * raked across you, your body knocked, a gasp dragged in and a groan through the teeth; nothing of your death in it.
 */
const playerHurt: Voice = (s) => {
  const v = HURT.blow
  const rake = noise(s, s.t, v.rakeSeconds)
  const band = filter(s.ctx, 'bandpass', v.rakeHz[0], v.rakeQ)
  band.frequency.setValueAtTime(v.rakeHz[0], s.t)
  band.frequency.exponentialRampToValueAtTime(v.rakeHz[1], s.t + v.rakeSeconds)
  const tines = tremolo(s, v.tinesHz, 0.85, v.rakeSeconds, 'sawtooth')
  const re = envelope(s.ctx)
  swell(re.gain, s.t, v.rake, 0.01, v.rakeSeconds, v.rakeSeconds * 0.4)
  rake.connect(band).connect(tines).connect(re).connect(s.out)
  const thud = osc(s, 'sine', v.thudHz * 1.8, s.t + 0.02, v.thudSeconds)
  thud.frequency.exponentialRampToValueAtTime(v.thudHz, s.t + 0.02 + v.thudSeconds * 0.4)
  const te = envelope(s.ctx)
  strike(te.gain, s.t + 0.02, v.thud, 0.003, v.thudSeconds)
  thud.connect(te).connect(s.out)
  const gt = s.t + v.gaspAt
  const gasp = noise(s, gt, v.gaspSeconds)
  const gb = filter(s.ctx, 'bandpass', v.gaspHz[0], v.gaspQ)
  gb.frequency.setValueAtTime(v.gaspHz[0], gt)
  gb.frequency.exponentialRampToValueAtTime(v.gaspHz[1], gt + v.gaspSeconds)
  const ge = envelope(s.ctx)
  swell(ge.gain, gt, v.gasp, v.gaspSeconds * 0.7, v.gaspSeconds, 0.02)
  gasp.connect(gb).connect(ge).connect(s.out)
  const { source, level } = formantVoice(s, v.groanHz, v.groanFormants, v.groanQ, s.t + v.groanAt, v.groanSeconds)
  source.frequency.setValueAtTime(v.groanHz * 1.08, s.t + v.groanAt)
  source.frequency.linearRampToValueAtTime(v.groanHz * 0.9, s.t + v.groanAt + v.groanSeconds)
  swell(level.gain, s.t + v.groanAt, v.groan, 0.05, v.groanSeconds, v.groanSeconds * 0.5)
}

/** One breath in or out through `formants` at `peak`, `seconds` long: the mends' and the hurt breath's. */
export function breathe(s: Strike, inward: boolean, seconds: number, peak: number, formants: readonly number[], q: number, lift = 1.15): void {
  const n = noise(s, s.t, seconds)
  const env = envelope(s.ctx)
  swell(env.gain, s.t, peak, seconds * (inward ? 0.6 : 0.2), seconds, seconds * (inward ? 0.3 : 0.7))
  const mouth = gain(s.ctx, 1)
  formants.forEach((f, i) => {
    const band = filter(s.ctx, 'bandpass', f * (inward ? lift : 1), q)
    // A breath out falls a little as the chest empties.
    if (!inward) band.frequency.exponentialRampToValueAtTime(f * 0.88, s.t + seconds)
    n.connect(band).connect(gain(s.ctx, 1.4 / (i + 1))).connect(mouth)
  })
  mouth.connect(env).connect(s.out)
}

/** You getting down, or up (VOICES.stoop): the coat, what you put on the ground, the breath. */
function stoop(s: Strike, way: 'down' | 'up'): void {
  const { formants, formantQ } = VOICES.stoop
  const v = VOICES.stoop[way]
  const cloth = envelope(s.ctx)
  swell(cloth.gain, s.t, v.cloth, v.clothSeconds * 0.4, v.clothSeconds, v.clothSeconds * 0.5)
  noise(s, s.t, v.clothSeconds).connect(filter(s.ctx, 'bandpass', v.clothHz, 0.7)).connect(cloth).connect(s.out)
  const foot = envelope(s.ctx)
  strike(foot.gain, s.t + v.footAt, v.foot, 0.004, 0.1)
  osc(s, 'sine', v.footHz, s.t + v.footAt, 0.14).connect(foot).connect(s.out)
  breathe({ ...s, t: s.t + v.breathAt }, way === 'up', v.breathSeconds, v.breath, formants, formantQ)
}

/** You come down off an edge: two boots, the dirt under them, and your breath (VOICES.stoop.land). */
function land(s: Strike): void {
  const v = VOICES.stoop.land
  v.bootHz.forEach((hz, i) => {
    const t = s.t + i * v.apart
    const boot = osc(s, 'sine', hz, t, 0.22)
    boot.frequency.setValueAtTime(hz, t)
    boot.frequency.exponentialRampToValueAtTime(v.bootToHz, t + 0.2)
    const e = envelope(s.ctx)
    strike(e.gain, t, v.boot * (1 - 0.25 * i), 0.004, 0.18)
    boot.connect(e).connect(s.out)
    const d = envelope(s.ctx)
    strike(d.gain, t, v.dirt * (1 - 0.3 * i), 0.003, v.dirtSeconds)
    noise(s, t, v.dirtSeconds * 1.5).connect(filter(s.ctx, 'lowpass', v.dirtHz, 0.6)).connect(d).connect(s.out)
  })
  breathe({ ...s, t: s.t + v.breathAt }, false, v.breathSeconds, v.breath, VOICES.stoop.formants, VOICES.stoop.formantQ)
}

/** A hunter takes an edge: its claws rake off the stone, and it lands on two feet (VOICES.stoop.bounds). */
function bounds(s: Strike): void {
  const v = VOICES.stoop.bounds
  for (let i = 0; i < v.rakes; i++) {
    const t = s.t + i * v.rakeApart, e = envelope(s.ctx)
    strike(e.gain, t, v.rake * (1 - 0.2 * i), 0.002, v.rakeSeconds)
    noise(s, t, v.rakeSeconds * 1.6).connect(filter(s.ctx, 'bandpass', v.rakeHz * (1 - 0.13 * i), 3)).connect(e).connect(s.out)
  }
  for (const [at, share] of [[v.landAt, 1], [v.landAt + v.second, 0.7]] as const) {
    const t = s.t + at, thud = osc(s, 'sine', v.thudHz, t, v.thudSeconds * 1.2), e = envelope(s.ctx), d = envelope(s.ctx)
    thud.frequency.setValueAtTime(v.thudHz, t)
    thud.frequency.exponentialRampToValueAtTime(v.thudToHz, t + v.thudSeconds)
    strike(e.gain, t, v.thud * share, 0.004, v.thudSeconds)
    thud.connect(e).connect(s.out)
    strike(d.gain, t, v.dirt * share, 0.003, v.dirtSeconds)
    noise(s, t, v.dirtSeconds * 1.5).connect(filter(s.ctx, 'lowpass', v.dirtHz, 0.6)).connect(d).connect(s.out)
  }
}

/** Sound eleven: one beat of your heart (HURT.heart), `peak` of its loudest: the lub, and the softer dub after it. */
export function heartbeat(s: Strike, peak: number): void {
  const v = HURT.heart
  for (const [at, g] of [[0, 1], [v.dubAfter, v.dub]] as const) {
    const t = s.t + at
    const th = osc(s, 'sine', v.hz, t, v.seconds)
    th.frequency.setValueAtTime(v.hz, t)
    th.frequency.exponentialRampToValueAtTime(v.toHz, t + v.seconds)
    const e = envelope(s.ctx)
    strike(e.gain, t, peak * g, SHARP * 2, v.seconds)
    th.connect(e).connect(s.out)
    const n = noise(s, t, v.seconds)
    const b = envelope(s.ctx)
    strike(b.gain, t, peak * g * v.body, SHARP * 2, v.seconds * 0.6)
    n.connect(filter(s.ctx, 'bandpass', v.bodyHz, v.bodyQ)).connect(b).connect(s.out)
    // Sound twelve (sound eleven's finding: the heart "inaudible on small speakers"): the valve's click, high and short,
    // the part of a beat a laptop plays; on headphones a tick on the thump, not a drum.
    const c = envelope(s.ctx)
    strike(c.gain, t, peak * g * v.click, SHARP * 2, v.clickSeconds)
    noise(s, t, v.clickSeconds).connect(filter(s.ctx, 'bandpass', v.clickHz, v.clickQ)).connect(c).connect(s.out)
  }
}

/** Sound seven, mended in a lit station, at once: one breath dragged deep and let go steady, under the lamp's hum. */
const mendStation: Voice = (s) => {
  const v = HURT.station
  breathe(s, true, v.inSeconds, v.breath, v.formants, v.q)
  breathe(later(s, v.outAt), false, v.outSeconds, v.breath * 0.8, v.formants, v.q)
  const hum = gain(s.ctx, 0)
  swell(hum.gain, s.t, v.hum, v.humSeconds * 0.4, v.humSeconds, v.humSeconds * 0.5)
  hum.connect(filter(s.ctx, 'lowpass', v.humLowpassHz)).connect(s.out)
  v.humHz.forEach((hz, i) => osc(s, i === 0 ? 'sine' : 'triangle', hz, s.t, v.humSeconds).connect(gain(s.ctx, 1 / (i + 1))).connect(hum))
  // Sound eleven: the heart that raced while you were hurt, one beat under the lamp, and then not heard.
  heartbeat(into(later(s, v.beat[0]), HURT.heart.level / v.level), v.beat[1])
}

/** Sound seven, mended after the quiet stretch (or a man's scene): one long breath in, held, and a slow easy one out. */
const mendQuiet: Voice = (s) => {
  const v = HURT.quiet
  breathe(s, true, v.inSeconds, v.breath, v.formants, v.q)
  breathe(later(s, v.outAt), false, v.outSeconds, v.breath * v.fallShare, v.formants, v.q)
  // Sound eleven: the heart's last two beats, slow, under the breath out: then it is gone, and that is the mend.
  for (const [at, g] of v.beats) heartbeat(into(later(s, at), HURT.heart.level / v.level), g)
}

/**
 * Sound seven, 05 rule 3: a large animal stunned, going down: to its knees and then its body (`knees`), the ground
 * shaking under it, a groan as it settles and a long breath out: down, and alive.
 */
const animalFall: Voice = (s, kind) => {
  const k = kind ?? 'triceratops'
  const v = STUN_SOUND.fall
  v.knees.forEach((at, i) => footfallOf(into(later(s, at), v.thud * (i === 0 ? 0.7 : 1)), k))
  const t = s.t + v.knees[1]
  const shake = noise(s, t, v.shakeSeconds)
  const se = envelope(s.ctx)
  swell(se.gain, t, v.shake, 0.02, v.shakeSeconds, v.shakeSeconds * 0.8)
  shake.connect(filter(s.ctx, 'lowpass', v.shakeHz, 0.7)).connect(se).connect(s.out)
  hurt(into(later(s, v.groanAt), 1), k)
  const size = KINDS[k].size
  breathe(later(s, v.outAt), false, v.outSeconds, v.out, STUN_SOUND.breath.formants.map((f) => f * (1.4 - size * 0.6)), STUN_SOUND.breath.q)
}

/** Sound seven (stranger M): a step that goes nowhere: the boot stopped short, your body against what is there, your kit jolted. */
const bump: Voice = (s) => {
  const v = BUMP
  const n = noise(s, s.t, v.scuff.seconds)
  const ne = envelope(s.ctx)
  strike(ne.gain, s.t, v.scuff.gain, 0.006, v.scuff.seconds)
  n.connect(filter(s.ctx, 'bandpass', v.scuff.hz, v.scuff.q)).connect(ne).connect(s.out)
  const t = s.t + v.knock.at
  const k = osc(s, 'sine', v.knock.hz, t, v.knock.seconds)
  k.frequency.exponentialRampToValueAtTime(v.knock.toHz, t + v.knock.seconds)
  const ke = envelope(s.ctx)
  strike(ke.gain, t, v.knock.gain, 0.003, v.knock.seconds)
  k.connect(ke).connect(s.out)
  const b = noise(s, s.t + v.body.at, v.body.seconds)
  const be = envelope(s.ctx)
  strike(be.gain, s.t + v.body.at, v.body.gain, 0.003, v.body.seconds)
  b.connect(filter(s.ctx, 'bandpass', v.body.hz, v.body.q)).connect(be).connect(s.out)
  v.kit.hz.forEach((hz, i) => tick(later(s, v.kit.at + i * 0.035), hz, 0.015, v.kit.gain, 4))
}

/** Sound fourteen: a held pen's shut gate walked into: the bump, then the mesh shivering, the latch knocking, the chain (BUMP.gate). */
/** An animal's foot on an iron grate (TUNNEL_SOUND.iron): lower and longer the heavier it is, and the grate falls back into its seat after it. */
const ironStep: Voice = (s, kind) => {
  const v = TUNNEL_SOUND.iron, size = KINDS[kind ?? 'velociraptor'].size, big = Math.min(1, Math.max(0, (size - 0.45) / 0.5)), low = (1.1 - 0.42 * big) * (0.96 + 0.08 * s.rng()), out = into(s, v.level * (0.55 + 0.6 * big)), long = v.ringSeconds * (0.7 + 1.1 * big)
  for (const [at, share] of [[0, 1], [v.seatAt, v.seat]] as const) {
    const t = s.t + at
    tick({ ...out, t }, v.clickHz * low, 0.014, v.click * share, 3)
    const knock = osc(out, 'sine', v.knockHz * low, t, 0.12), ke = envelope(s.ctx)
    strike(ke.gain, t, v.knock * share, 0.002, 0.12)
    knock.connect(ke).connect(out.out)
    v.ringHz.forEach((hz, i) => {
      const o = osc(out, 'triangle', hz * low * (at > 0 ? 1.03 : 1), t, long), e = envelope(s.ctx)
      strike(e.gain, t, v.ring[i]! * 0.3 * share, 0.002, long / (1 + 0.45 * i))
      o.connect(e).connect(out.out)
    })
  }
}

/** Small stones and crumbs of earth that come down on to gravel, `n` of them from `from` on over some seconds; `more`: more of them toward the end, or fewer. */
const crumbs = (s: Strike, from: number, seconds: number, n: number, more: number): void => {
  const v = TUNNEL_SOUND.gives
  for (let k = 0; k < n; k++) {
    const share = s.rng() ** (more > 0 ? 1 / (1 + more) : 1 - more), hz = v.hz[0] * (v.hz[1] / v.hz[0]) ** s.rng()
    tick(later(s, from + share * seconds), hz, 0.006 + 0.016 * s.rng(), v.stone * (0.25 + 0.75 * s.rng() ** 2), v.q)
  }
}
/** Earth that trickles through an iron grate something heavy stands on: little, and then more. */
const grateGives: Voice = (s) => {
  const v = TUNNEL_SOUND.gives, out = into(s, v.level), n = noise(out, s.t, v.seconds), e = envelope(s.ctx)
  swell(e.gain, s.t, v.hiss.gain, v.seconds * 0.7, v.seconds, v.seconds * 0.12)
  n.connect(filter(s.ctx, 'bandpass', v.hiss.hz, v.hiss.q)).connect(e).connect(out.out)
  crumbs(out, 0, v.seconds, v.stones, 1.2)
}
/** The iron under it groans, once: a note that sinks and grates as it does. */
const grateGroans: Voice = (s) => {
  const v = TUNNEL_SOUND.groans, out = into(s, v.level), t = s.t, body = filter(s.ctx, 'lowpass', v.bandHz, 0.9), e = envelope(s.ctx), rub = gain(s.ctx, 0.55), rate = osc(out, 'sawtooth', v.rateHz[0], t, v.seconds), deep = gain(s.ctx, 0.45)
  swell(e.gain, t, 0.5, 0.18, v.seconds, 0.5)
  rate.frequency.exponentialRampToValueAtTime(v.rateHz[1], t + v.seconds)
  rate.connect(deep).connect(rub.gain)
  v.partials.forEach((p, i) => {
    const o = osc(out, 'sawtooth', v.hz[0] * p, t, v.seconds), g = gain(s.ctx, v.gains[i]! * 0.4)
    o.frequency.exponentialRampToValueAtTime(v.hz[1] * p, t + v.seconds)
    o.connect(g).connect(rub)
  })
  rub.connect(body).connect(e).connect(out.out)
}
/** And it comes down: iron tears, bars and earth fall on the gravel, and crumbs after them. */
const grateFalls: Voice = (s) => {
  const v = TUNNEL_SOUND.falls, out = into(s, v.level)
  band(out, { at: 0, ...v.tear })
  fall(out, v.thud)
  band(out, v.slide)
  v.clangs.forEach((at, k) => v.ringHz.forEach((hz, i) => {
    const t = out.t + at, o = osc(out, 'triangle', hz * (1 + 0.07 * k) * (0.98 + 0.04 * s.rng()), t, v.ringSeconds), e = envelope(s.ctx)
    strike(e.gain, t, (v.ring * (1 - 0.18 * k)) / (1 + 0.5 * i), 0.002, v.ringSeconds / (1 + 0.4 * i))
    o.connect(e).connect(out.out)
  }))
  crumbs(out, v.crumbs.from, v.crumbs.seconds, v.crumbs.stones, -1)
}

const gateBump: Voice = (s) => {
  const v = BUMP.gate
  bump(s, null)
  const t = s.t + v.mesh.at
  const m = noise(s, t, v.mesh.seconds)
  const me = envelope(s.ctx)
  strike(me.gain, t, v.mesh.gain, 0.004, v.mesh.seconds)
  m.connect(filter(s.ctx, 'bandpass', v.mesh.hz, v.mesh.q)).connect(tremolo({ ...s, t }, v.mesh.rateHz, 0.9, v.mesh.seconds)).connect(me).connect(s.out)
  v.latch.at.forEach((at, i) => {
    const lt = s.t + at
    const k = noise(s, lt, v.latch.seconds)
    const ke = envelope(s.ctx)
    strike(ke.gain, lt, v.latch.gain * (1 - i * 0.35), 0.001, v.latch.seconds)
    k.connect(filter(s.ctx, 'bandpass', v.latch.hz, v.latch.q)).connect(gain(s.ctx, 3)).connect(ke).connect(s.out)
  })
  v.chain.at.forEach((at, i) => tick(later(s, at), v.chain.hz[i] ?? v.chain.hz[0], 0.02, v.chain.gain, 6))
}

/** A falling tone `hz` to `toHz` over `seconds` from `at`, struck to `peak` (R213's knocks and thuds). */
const fall = (s: Strike, v: { readonly at: number; readonly hz: number; readonly toHz: number; readonly seconds: number; readonly gain: number }): void => {
  const t = s.t + v.at
  const o = osc(s, 'sine', v.hz, t, v.seconds)
  o.frequency.exponentialRampToValueAtTime(v.toHz, t + v.seconds)
  const e = envelope(s.ctx)
  strike(e.gain, t, v.gain, 0.003, v.seconds)
  o.connect(e).connect(s.out)
}

/** A band of noise at `hz` struck to `peak` over `seconds` from `at` (R213's slap and scrape). */
const band = (s: Strike, v: { readonly at: number; readonly hz: number; readonly q: number; readonly seconds: number; readonly gain: number }): void => {
  const t = s.t + v.at
  const n = noise(s, t, v.seconds)
  const e = envelope(s.ctx)
  strike(e.gain, t, v.gain, 0.004, v.seconds)
  n.connect(filter(s.ctx, 'bandpass', v.hz, v.q)).connect(e).connect(s.out)
}

/**
 * R213 (BUMP.as): a step that goes nowhere, heard as the thing that stopped it: the bump, then a wire fence shaking, a
 * shoulder on a wall, a knock on a post, on metal, a palm on glass, a hand on a rail, a stool scraping, or the town's gate
 * locked fast.
 */
const BUMP_AS: Readonly<Record<'fence' | 'wall' | 'post' | 'metal' | 'glass' | 'rail' | 'table' | 'locked', (s: Strike) => void>> = {
  fence: (s) => {
    const v = BUMP.as.fence
    const t = s.t + v.mesh.at
    const m = noise(s, t, v.mesh.seconds)
    const me = envelope(s.ctx)
    strike(me.gain, t, v.mesh.gain, 0.004, v.mesh.seconds)
    m.connect(filter(s.ctx, 'bandpass', v.mesh.hz, v.mesh.q)).connect(tremolo({ ...s, t }, v.mesh.rateHz, 0.9, v.mesh.seconds)).connect(me).connect(s.out)
    v.ting.at.forEach((at, i) => tick(later(s, at), v.ting.hz[i] ?? v.ting.hz[0], 0.05, v.ting.gain, 14))
  },
  wall: (s) => {
    fall(s, BUMP.as.wall.thud)
    band(s, BUMP.as.wall.slap)
  },
  post: (s) => fall(s, BUMP.as.post.knock),
  metal: (s) => {
    const v = BUMP.as.metal.clang
    v.hz.forEach((hz, i) => band(s, { at: v.at, hz, q: v.q, seconds: v.seconds * (1 - i * 0.2), gain: v.gain / (i + 1) }))
  },
  glass: (s) => {
    const v = BUMP.as.glass.tick
    v.hz.forEach((hz, i) => tick(later(s, v.at + i * 0.01), hz, v.seconds, v.gain, 30))
  },
  rail: (s) => fall(s, BUMP.as.rail.ring),
  table: (s) => band(s, BUMP.as.table.scrape),
  locked: (s) => {
    const v = BUMP.as.locked
    fall(s, v.boom)
    v.bolt.at.forEach((at, i) => band(s, { at, hz: v.bolt.hz, q: v.bolt.q, seconds: v.bolt.seconds, gain: v.bolt.gain * (1 - i * 0.35) }))
  },
}
const bumpAs = (thing: keyof typeof BUMP_AS): Voice => (s) => {
  bump(into(s, BUMP.as[thing].level * BUMP.as.under), null)
  BUMP_AS[thing](into(s, BUMP.as[thing].level))
}

/** Sound eight: a step that goes nowhere at the water's edge: the boot slapping the shallows, drops falling back, your kit jolted. */
const wade: Voice = (s) => {
  const v = BUMP.water
  const n = noise(s, s.t, v.slap.seconds)
  const band = filter(s.ctx, 'bandpass', v.slap.hz, v.slap.q)
  band.frequency.exponentialRampToValueAtTime(v.slap.toHz, s.t + v.slap.seconds)
  const ne = envelope(s.ctx)
  strike(ne.gain, s.t, v.slap.gain, 0.004, v.slap.seconds)
  n.connect(band).connect(ne).connect(s.out)
  for (let i = 0; i < v.drops.count; i++) {
    const t = s.t + v.drops.at + s.rng() * v.drops.spread
    const hz = v.drops.hz[0] + s.rng() * (v.drops.hz[1] - v.drops.hz[0])
    const o = osc(s, 'sine', hz, t, v.drops.seconds)
    o.frequency.exponentialRampToValueAtTime(hz * v.drops.rise, t + v.drops.seconds)
    const e = envelope(s.ctx)
    strike(e.gain, t, v.drops.gain * (0.5 + s.rng() * 0.5), 0.002, v.drops.seconds)
    o.connect(e).connect(s.out)
  }
  BUMP.kit.hz.forEach((hz, i) => tick(later(s, BUMP.kit.at + i * 0.035), hz, 0.015, BUMP.kit.gain, 4))
}

/** Sound seven, 05 rule 3: the animal turning from you onto him: its feet wheeling under it, its angry call bent up as it goes. */
const animalTurn: Voice = (s, kind) => {
  const k = kind ?? 'velociraptor'
  const v = SAVE_SOUND.turn
  v.feet.forEach((at) => footfallOf(into(later(s, at), v.foot), k))
  callOf(bent(s, v.cents[0], v.cents[1], v.seconds), k, ANGRY)
}

/**
 * Sound seven: a large animal getting up from its stun, over STUN_SOUND.rise.seconds: groaning up through its own
 * voice, its feet planted one then another under it, its call as it stands.
 */
const animalRise: Voice = (s, kind) => {
  const k = kind ?? 'triceratops'
  const v = STUN_SOUND.rise
  for (const at of v.groans) callOf(bent(into(later(s, at), 0.8), v.groanCents[0], v.groanCents[1], v.groanSeconds), k, { angry: false, long: 1.4 })
  v.feet.forEach((at, i) => footfallOf(into(later(s, at), v.foot * (0.8 + i * 0.15)), k))
  // It shakes itself, standing.
  const t = s.t + v.shakeAt
  const shake = noise(s, t, 0.5)
  const se = envelope(s.ctx)
  swell(se.gain, t, v.shake, 0.05, 0.5, 0.3)
  shake.connect(filter(s.ctx, 'bandpass', 900, 0.8)).connect(tremolo({ ...s, t }, 13, 0.8, 0.5)).connect(se).connect(s.out)
  callOf(into(later(s, v.callAt), v.call), k, ANGRY)
}

export const tick = (s: Strike, hz: number, seconds: number, peak = 1, Q = 5): void => {
  const n = noise(s, s.t, seconds)
  const e = envelope(s.ctx)
  strike(e.gain, s.t, peak, 0.0005, seconds)
  n.connect(filter(s.ctx, 'bandpass', hz, Q)).connect(e).connect(s.out)
}

/** Round four, 05 rule 1: empty: the trigger's click, the striker's hollow snap on nothing, its spring left ringing. */
const dry: Voice = (s) => {
  const v = VOICES.dry
  tick(s, v.triggerHz, 0.008, v.trigger, 6)
  const snap = later(s, v.snapAt)
  tick(snap, v.snapHz, 0.03, v.snap, v.snapQ)
  const k = osc(snap, 'sine', v.knockHz, snap.t, 0.06)
  const ke = envelope(s.ctx)
  strike(ke.gain, snap.t, v.knock, 0.001, 0.06)
  k.connect(ke).connect(s.out)
  const ring = osc(snap, 'sine', v.ringHz, snap.t, v.ringSeconds)
  const re = envelope(s.ctx)
  strike(re.gain, snap.t, v.ring, 0.002, v.ringSeconds)
  ring.connect(filter(s.ctx, 'bandpass', v.ringHz, v.ringQ / 10)).connect(re).connect(s.out)
}

const reload: Voice = (s) => {
  const v = VOICES.reload
  v.clicks.forEach((at, i) => tick(later(s, at), v.hz[i] ?? v.hz[0], v.seconds, 1.5, 6))
  const slide = noise(s, s.t + v.clicks[0]! + 0.03, v.slideSeconds)
  const se = envelope(s.ctx)
  swell(se.gain, s.t + 0.03, 0.4, 0.02, v.slideSeconds, 0.05)
  slide.connect(filter(s.ctx, 'bandpass', v.slideHz, 2)).connect(se).connect(s.out)
}

const save: Voice = (s) => {
  const v = VOICES.save
  for (const at of v.bolts) tick(later(s, at), v.boltHz, 0.03, 1.2, 4)
  const t = s.t + v.bolts[v.bolts.length - 1]! + 0.06
  for (const hz of v.humHz) {
    const o = osc(s, 'sawtooth', hz, t, v.humSeconds)
    const e = envelope(s.ctx)
    swell(e.gain, t, 0.35, 0.3, v.humSeconds, 0.8)
    o.connect(filter(s.ctx, 'lowpass', v.humLowpassHz, 0.7)).connect(e).connect(s.out)
  }
}

function radioVoice(s: Strike, seconds: number): void {
  const v = VOICES.radio
  tick(s, v.squelchHz, v.squelchSeconds, 0.6, 0.5)
  const t = s.t + v.squelchSeconds
  const band = gain(s.ctx, 1)
  const lo = filter(s.ctx, 'highpass', v.bandLowHz)
  const hi = filter(s.ctx, 'lowpass', v.bandHighHz)
  band.connect(lo).connect(hi).connect(shaper(s.ctx, 3)).connect(gain(s.ctx, 0.7)).connect(s.out)
  const hissy = noise(s, t, seconds)
  hissy.connect(gain(s.ctx, 0.15)).connect(band)
  const syll = tremolo({ ...s, t }, v.syllableHz * (0.8 + s.rng() * 0.4), 1, seconds, 'triangle')
  const { source, level } = formantVoice({ ...s, out: syll }, v.voiceHz, v.formants, 4, t, seconds)
  vibrato({ ...s, t }, source, v.wobbleHz, v.wobbleCents, seconds)
  swell(level.gain, t, 2.5, 0.02, seconds, 0.04)
  syll.connect(band)
}

/** 2026-12-23: a set switched on with nobody at the other end: the click, the hiss coming up and breathing, a low whistle wandering through it, the click. */
function deadAir(s: Strike, v: typeof VOICES.radio.static): void {
  const r = VOICES.radio
  tick(s, r.squelchHz, r.squelchSeconds, 0.6, 0.5)
  const t = s.t + r.squelchSeconds
  const e = envelope(s.ctx)
  swell(e.gain, t, v.hiss, v.seconds * 0.25, v.seconds, 0.06)
  noise(s, t, v.seconds).connect(filter(s.ctx, 'highpass', r.bandLowHz)).connect(filter(s.ctx, 'lowpass', r.bandHighHz)).connect(e).connect(tremolo({ ...s, t }, v.breathesHz, 0.4, v.seconds, 'sine')).connect(s.out)
  const w = envelope(s.ctx)
  swell(w.gain, t + 0.2, v.whistle, 0.4, v.seconds - 0.3, 0.3)
  const o = osc(s, 'sine', v.whistleHz[0], t + 0.2, v.seconds - 0.3)
  o.frequency.linearRampToValueAtTime(v.whistleHz[1], t + v.seconds * 0.6)
  o.connect(w).connect(s.out)
  tick({ ...s, t: t + v.seconds }, r.squelchHz, r.squelchSeconds, 0.5, 0.5)
}

const radio: Voice = (s) => radioVoice(s, VOICES.radio.seconds * (0.7 + s.rng() * 0.6))

/** Sound eight: one key of a man's radio: the click, a breath of squelch, and his radio's own short tone. */
function keyed(s: Strike, toneHz: number): void {
  const k = VOICES.rollCall.key
  tick(s, k.clickHz, 0.008, k.click, 2)
  const n = noise(s, s.t, k.seconds)
  const ne = envelope(s.ctx)
  swell(ne.gain, s.t, k.gain, 0.004, k.seconds, k.seconds * 0.4)
  n.connect(filter(s.ctx, 'bandpass', k.hz, k.q)).connect(ne).connect(s.out)
  const t = s.t + k.seconds * 0.6
  const o = osc(s, 'square', toneHz, t, k.toneSeconds)
  const oe = envelope(s.ctx)
  swell(oe.gain, t, k.tone, 0.004, k.toneSeconds, 0.01)
  o.connect(filter(s.ctx, 'lowpass', VOICES.radio.bandHighHz)).connect(oe).connect(s.out)
}

/**
 * Sound eight: the roll call without words: the call tone, then each man with you (`count`) keying his radio, his own
 * tone, one after another; sound thirteen: and answering in his own voice before he lets the key go. `count` 0: no answer, the channel left open with nothing in it.
 */
const rollCall: Voice = (s) => {
  const v = VOICES.rollCall
  const beep = osc(s, 'sine', v.beepHz, s.t, v.beepSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, v.beep, 0.005, v.beepSeconds, 0.01)
  beep.connect(e).connect(s.out)
  const answers = s.count ?? 1
  if (answers === 0) {
    const o = later(s, v.open.at)
    tick(o, v.key.clickHz, 0.01, v.key.click, 2)
    const n = noise(o, o.t, v.open.seconds)
    const ne = envelope(s.ctx)
    swell(ne.gain, o.t, v.open.gain, 0.01, v.open.seconds, 0.05)
    const flutter = tremolo(o, v.open.flutterHz, 0.6, v.open.seconds)
    n.connect(filter(s.ctx, 'highpass', v.open.lowHz)).connect(filter(s.ctx, 'lowpass', v.open.highHz)).connect(flutter).connect(ne).connect(s.out)
    tick(later(o, v.open.seconds), v.key.clickHz, 0.01, v.key.click, 2)
    return
  }
  for (let i = 0; i < answers; i++) {
    const at = later(s, v.firstAnswer + i * v.answerGap)
    keyed(at, v.key.toneHz[i % v.key.toneHz.length]!)
    answer(later(at, v.say.at), v.say.hz[i % v.say.hz.length]!)
    tick(later(at, v.key.gap), v.key.clickHz, 0.008, v.key.click, 2)
  }
}

/** Sound thirteen: one man's answer, one word through the radio's band at his own pitch, falling as a reply falls. */
function answer(s: Strike, hz: number): void {
  const v = VOICES.rollCall.say
  const R = VOICES.radio
  const band = filter(s.ctx, 'highpass', R.bandLowHz)
  band.connect(filter(s.ctx, 'lowpass', R.bandHighHz)).connect(s.out)
  const { source, level } = formantVoice({ ...s, out: band }, hz, v.formants, v.q, s.t, v.seconds + 0.02)
  source.frequency.setValueAtTime(hz, s.t)
  source.frequency.linearRampToValueAtTime(hz * v.fall, s.t + v.seconds)
  swell(level.gain, s.t, v.gain, 0.025, v.seconds, v.seconds * 0.35)
}

const sting: Voice = (s) => {
  const v = VOICES.strike
  const out = envelope(s.ctx)
  out.connect(s.out)
  swell(out.gain, s.t, 1, v.swellSeconds, v.seconds, v.seconds * 0.6)
  for (const hz of v.hz) {
    const o = osc(s, 'sawtooth', hz, s.t, v.seconds)
    vibrato(s, o, 4 + s.rng() * 2, 15, v.seconds)
    o.connect(filter(s.ctx, 'lowpass', hz * 6, 1)).connect(gain(s.ctx, 0.3)).connect(out)
  }
  footfallOf(s, 'tyrannosaurus')
}

const ending: Voice = (s) => {
  const v = VOICES.ending
  v.hz.forEach((hz, i) => {
    const o = osc(s, 'triangle', hz, s.t + i * 0.25, v.seconds)
    const e = envelope(s.ctx)
    strike(e.gain, s.t + i * 0.25, 0.5, 0.05, v.decay)
    o.connect(e).connect(s.out)
  })
}

// ---------------------------------------------------------------- the day's cues

/** A struck bar or bell: partials as [ratio, gain, seconds], decaying. */
export function struck(s: Strike, hz: number, partials: readonly (readonly [number, number, number])[], peak: number): void {
  for (const [ratio, g, seconds] of partials) {
    const o = osc(s, 'sine', hz * ratio, s.t, seconds)
    const e = envelope(s.ctx)
    strike(e.gain, s.t, peak * g, 0.002, seconds)
    o.connect(e).connect(s.out)
  }
}

const click: Voice = (s) => {
  const v = DAY_CUES.click
  tick(s, v.hz, v.seconds, 1.2, 3)
  const body = osc(s, 'sine', v.body, s.t, 0.03)
  const e = envelope(s.ctx)
  strike(e.gain, s.t, 0.4, 0.001, 0.03)
  body.connect(e).connect(s.out)
}

const place: Voice = (s) => {
  const v = DAY_CUES.place
  tick(s, v.clickHz, 0.012, 0.7, 3)
  const t = s.t + 0.03
  const thump = osc(s, 'sine', v.thumpHz, t, v.thumpSeconds)
  thump.frequency.exponentialRampToValueAtTime(v.toHz, t + v.thumpSeconds)
  const te = envelope(s.ctx)
  strike(te.gain, t, 1, 0.004, v.thumpSeconds)
  thump.connect(te).connect(s.out)
  const knock = osc(s, 'triangle', v.knockHz * (0.9 + s.rng() * 0.2), t, v.knockSeconds)
  const ke = envelope(s.ctx)
  strike(ke.gain, t, 0.45, 0.002, v.knockSeconds)
  knock.connect(ke).connect(s.out)
  for (const at of v.settle) tick(later(s, 0.03 + at), v.settleHz * (0.8 + s.rng() * 0.4), 0.02, 0.25, 4)
}

const refuse: Voice = (s) => {
  const v = DAY_CUES.refuse
  v.hz.forEach((hz, i) => {
    const t = s.t + i * v.gapSeconds
    const o = osc(s, 'sine', hz, t, v.seconds)
    const e = envelope(s.ctx)
    strike(e.gain, t, 0.8, 0.003, v.seconds)
    o.connect(filter(s.ctx, 'lowpass', hz * 3)).connect(e).connect(s.out)
    const knock = osc(s, 'sine', hz * 2.7, t, 0.03)
    const k = envelope(s.ctx)
    strike(k.gain, t, 0.2, 0.001, 0.03)
    knock.connect(k).connect(s.out)
  })
}

const till: Voice = (s) => {
  const v = DAY_CUES.till
  const drawer = noise(s, s.t, v.drawerSeconds)
  const de = envelope(s.ctx)
  swell(de.gain, s.t, 0.25, 0.02, v.drawerSeconds, 0.05)
  drawer.connect(filter(s.ctx, 'bandpass', v.drawerHz, 1)).connect(de).connect(s.out)
  struck(later(s, v.drawerSeconds), v.bellHz, v.partials.map((r, i) => [r, 1 / (i + 1), v.seconds / (i + 1)] as const), 0.6)
  tick(later(s, v.drawerSeconds + 0.12), v.coinHz, 0.05, 0.5, 9)
}

const card: Voice = (s) => {
  const v = DAY_CUES.card
  v.hz.forEach((hz, i) => struck(later(s, i * v.gapSeconds), hz, [[1, 1, 0.9], [3.93, 0.2, 0.15]], 0.7))
}

const crowd: Voice = (s) => {
  const v = DAY_CUES.crowd
  for (let i = 0; i < v.mouths; i++) {
    const t = s.t + s.rng() * 0.2
    const hz = between(s.rng, v.hz)
    const { source, level } = formantVoice(s, hz, v.formants.map((f) => f * (0.9 + s.rng() * 0.2)), 4, t, v.seconds)
    source.frequency.linearRampToValueAtTime(hz * 1.15, t + v.seconds * 0.4)
    source.frequency.linearRampToValueAtTime(hz * 0.85, t + v.seconds)
    vibrato(s, source, 5 + s.rng() * 2, 30, v.seconds)
    swell(level.gain, t, 0.5, v.seconds * 0.3, v.seconds, v.seconds * 0.5)
  }
}

/** The tannoy's chime; `broken` at night: sagging, slowing, crackling. */
export function chimeOf(s: Strike, broken: { readonly sag: number; readonly slower: number; readonly crackle: number } | null): void {
  const v = DAY_CUES.chime
  v.notes.forEach(([at, hz], i) => {
    const sag = broken ? 1 - broken.sag * (i / v.notes.length) * (0.6 + s.rng() * 0.8) : 1
    const t = s.t + at * (broken ? broken.slower ** i : 1)
    struck({ ...s, t }, hz * sag, v.partials.map((r, j) => [r, 1 / (j + 1), v.seconds / (j + 1)] as const), 0.6)
    if (broken) for (let k = 0; k < 6; k++) tick(later(s, at * broken.slower ** i + s.rng() * 0.6), 2000 + s.rng() * 4000, 0.008, broken.crackle, 1)
  })
}

const chime: Voice = (s) => chimeOf(into(s, DAY_CUES.chime.level), null)

// ---------------------------------------------------------------- sound sixteen: the room's animals (ROOM_SOUND)

/** A darted animal (09 section 3.1): its feet going from under it, the last dragged. */
const stumble: Voice = (s, kind) => {
  const k = kind ?? 'velociraptor'
  const v = ROOM_SOUND.stumble
  v.feet.forEach((at, i) => footfallOf({ ...later(s, at), limp: i === v.feet.length - 1 }, k))
  const t = s.t + v.dragAt
  const n = noise(s, t, v.dragSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, t, v.drag, v.dragSeconds * 0.2, v.dragSeconds, v.dragSeconds * 0.5)
  n.connect(filter(s.ctx, 'lowpass', v.dragHz * (1.4 - sizeOf(k) * 0.6), 1)).connect(e).connect(s.out)
}

/** A darted animal's call: its own, slowed and sagging, as the dart takes it. */
const slur: Voice = (s, kind) => {
  const v = ROOM_SOUND.slur
  callOf(bent(s, v.cents[0], v.cents[1], v.long), kind ?? 'velociraptor', { angry: false, long: v.long })
}

/** From below: an animal's foot on the ground overhead, its weight through the earth and nothing of its claws. */
export function overheadOf(s: Strike, kind: AnimalKind): void {
  const low = filter(s.ctx, 'lowpass', ROOM_SOUND.overhead.lowpassHz, 0.9)
  low.connect(s.out)
  footfallOf({ ...s, out: low }, kind)
}

/** Every cue's voice. The animal ones read the kind; the rest ignore it. */
export const VOICE: Readonly<Record<SoundName, Voice>> = {
  ...OWN_VOICE,
  ...JEEP_VOICE,
  ...FIND_VOICE,
  ...STILL_VOICE,
  ...PLAY_VOICE,
  ...FIELD_VOICE,
  ...TOWN_VOICE,
  ...HALL_VOICE,
  ...SHUTTER_VOICE,
  'ui.click': (s) => click(into(s, DAY_CUES.click.level), null),
  'ui.refuse': (s) => refuse(into(s, DAY_CUES.refuse.level), null),
  'ui.cash': (s) => till(into(s, DAY_CUES.till.level), null),
  'ui.card': (s) => card(into(s, DAY_CUES.card.level), null),
  'ui.place': (s) => place(into(s, DAY_CUES.place.level), null),
  'park.ambience': (s) => crowd(into(s, DAY_CUES.crowd.level * 0.5), null),
  'park.crowd': (s) => crowd(into(s, DAY_CUES.crowd.level), null),
  'park.chime': chime,
  'radio.static': (s) => deadAir(into(s, VOICES.radio.level), VOICES.radio.static),
  'radio.chatter': (s) => radio(into(s, VOICES.radio.level), null),
  'radio.rollCall': (s) => rollCall(into(s, VOICES.radio.level), null),
  'rifle.shot': (s) => shot(into(s, VOICES.shot.level), null),
  'rifle.dry': (s) => dry(into(s, VOICES.dry.level), null),
  'rifle.reload': (s) => reload(into(s, VOICES.reload.level), null),
  'pistol.shot': (s) => pistolOf(into(s, VOICES.pistol.level), false),
  'map.up': (s) => paper(into(s, VOICES.map.up.level), VOICES.map.up),
  'map.down': (s) => paper(into(s, VOICES.map.down.level), VOICES.map.down),
  'map.pencil': (s) => pencil(into(s, VOICES.map.pencil.level)),
  'pistol.take': (s) => pistolTake(into(s, VOICES.map.take.level)),
  'gun.draw': (s) => gunDraw(into(s, VOICES.map.draw.level)),
  'wreck.creak': (s) => wreck(into(s, VOICES.map.wreck.level)),
  'pistol.lock': (s) => pistolOf(into(s, VOICES.pistol.level), true),
  'job.horn': (s) => jobHorn(into(s, VOICES.jobHorn.level), null),
  'job.done': (s) => jobDone(into(s, VOICES.jobDone.level), null),
  'big.call': bigCall,
  'night.siren': (s) => nightSiren(into(s, VOICES.siren.level), null),
  'rack.take': (s) => rackTake(into(s, VOICES.rackTake.level), null),
  'door.open': (s) => door(into(s, VOICES.door.level), null),
  'door.barred': (s) => barred(into(s, VOICES.barred.level), null),
  'relay.breaker': (s) => breaker(into(s, VOICES.breaker.level), null),
  'relay.already': (s) => already(into(s, VOICES.already.level), null),
  'station.dead': (s) => dead(into(s, VOICES.dead.level), null),
  'rack.empty': (s) => rack(into(s, VOICES.rack.level), null),
  'rack.full': (s) => rackFull(into(s, VOICES.rackFull.level), null),
  'station.save': (s) => save(into(s, VOICES.save.level), null),
  // Your own steps go through stepOn with the ground under you; these are a placed animal's or a stranger's feet.
  'step.walk': (s) => stepOn(s, 'grass', 'walk'),
  'step.sprint': (s) => stepOn(s, 'grass', 'sprint'),
  'step.crouch': (s) => stepOn(s, 'grass', 'crouch'),
  'step.down': (s) => stoop(into(s, VOICES.stoop.level), 'down'),
  'step.up': (s) => stoop(into(s, VOICES.stoop.level), 'up'),
  'step.land': (s) => land(into(s, VOICES.stoop.level)),
  'step.over': (s) => { bump(into(s, BUMP.level), null); stoop(into({ ...s, t: s.t + 0.2 }, VOICES.stoop.level), 'up') },
  'animal.bounds': (s) => bounds(into(s, VOICES.stoop.level)),
  'animal.roar': roar,
  'animal.call': (s, kind) => callOf(s, kind ?? 'velociraptor'),
  'animal.hurt': (s, kind) => hurt(into(s, VOICES.hurt.level), kind),
  'animal.flinch': (s, kind) => flinch(into(s, FLINCH.level), kind),
  'pack.follow': (s, kind) => followOf(into(s, PACK_FOLLOW.level), kind),
  'pack.rise': (s, kind) => rise(into(s, PACK_RISE.level), kind),
  'pack.flee': (s, kind) => flee(into(s, PACK_FLEE.level), kind),
  'pack.wound': (s, kind) => wound(into(s, VOICES.hurt.level), kind),
  'pack.cry': (s, kind) => cry(into(s, PACK_CRY.level), kind),
  'animal.die': (s, kind) => die(into(s, VOICES.die.level), kind),
  'animal.charge': (s, kind) => charge(into(s, VOICES.charge.level), kind),
  'animal.near': (s, kind) => near(into(s, VOICES.near.level), kind),
  // Sound fifteen: the growl's onset is the near voice's snort and growl (the held growl under it is the engine's, GROWL).
  'animal.growl': (s, kind) => near(into(s, VOICES.near.level), kind),
  'animal.prowl': (s, kind) => prowl(into(s, PROWL.level), kind),
  'animal.settle': (s, kind) => settle(into(s, VOICES.settle.level), kind),
  'animal.hiss': (s, kind) => {
    warningOf(s, kind)
  },
  'animal.step': footfall,
  'animal.feed': (s, kind) => feed(into(s, VOICES.feed.level), kind),
  'pack.chitter': (s, kind) => chitter(into(s, VOICES.chitter.level), kind),
  'member.shout': (s) => shout(into(s, VOICES.shout.level), null),
  'member.step': (s) => memberStep(into(s, VOICES.memberStep.level), null),
  'member.die': (s) => memberDie(into(s, VOICES.memberDie.level), null),
  'player.thrown': (s) => thrown(s),
  'player.die': (s) => playerDie(into(s, VOICES.playerDie.level), null),
  'player.wake': (s) => wake(into(s, VOICES.wake.level), null),
  'member.hit': (s) => memberHit(into(s, VOICES.memberHit.level), null),
  'contain.failed': (s) => containFailed(into(s, VOICES.containFailed.level), null),
  'sting.strike': (s) => sting(into(s, VOICES.strike.level), null),
  'sting.ending': (s) => ending(into(s, VOICES.ending.level), null),
  // Sound seven (05 rule 3): the hit of your own and its mending, a man's scene, a large animal stunned.
  'player.hurt': (s) => playerHurt(into(s, HURT.blow.level), null),
  'player.mend.station': (s) => mendStation(into(s, HURT.station.level), null),
  'player.mend.quiet': (s) => mendQuiet(into(s, HURT.quiet.level), null),
  'member.rifle': (s) => memberRifle(into(s, SAVE_SOUND.rifle.level), null),
  'member.boot': (s) => memberBoot(into(s, SAVE_SOUND.boot.level), null),
  'animal.turn': animalTurn,
  'step.bump': (s) => bump(into(s, BUMP.level), null),
  'step.bump.water': (s) => wade(into(s, BUMP.water.level), null),
  'grate.step': ironStep, 'grate.earth': grateGives, 'grate.groans': grateGroans, 'grate.falls': grateFalls,
  'step.bump.gate': (s) => gateBump(into(s, BUMP.gate.level), null),
  'step.bump.fence': bumpAs('fence'),
  'step.bump.wall': bumpAs('wall'),
  'step.bump.post': bumpAs('post'),
  'step.bump.metal': bumpAs('metal'),
  'step.bump.glass': bumpAs('glass'),
  'step.bump.rail': bumpAs('rail'),
  'step.bump.table': bumpAs('table'),
  'step.bump.locked': bumpAs('locked'),
  'animal.fall': (s, kind) => animalFall(into(s, STUN_SOUND.fall.level), kind),
  'animal.rise': (s, kind) => animalRise(into(s, STUN_SOUND.rise.level), kind),
  // Round five: the builder's acts (dayVoices.ts); a pen is its fence going up, then its animal's voice from inside.
  ...DAY_VOICE,
  ...PROTO_VOICE,
  ...PROWL_VOICE,
  ...TROLLEY_VOICE,
  ...HANDS_VOICE,
  ...STIR_VOICE,
  ...ROUND_VOICE,
  // A spoken line is a recording, played by the engine (speech.ts), not made here.
  'voice.say': () => {},
  'animal.stumble': (s, kind) => stumble(into(s, ROOM_SOUND.stumble.level), kind),
  'animal.slur': (s, kind) => slur(into(s, ROOM_SOUND.slur.level), kind),
  'animal.overhead': (s, kind) => overheadOf(into(s, ROOM_SOUND.overhead.volume), kind ?? 'triceratops'),
  'build.pen': (s, kind) => {
    DAY_VOICE['build.pen'](s)
    if (kind) callOf(into({ ...s, t: s.t + DAY_VOICES.pen.callAt }, DAY_VOICES.pen.call * DAY_VOICES.pen.level), kind)
  },
  // Sound ten (07 section 2): a crate opened into a pen, and its animal heard from inside, as a pen built.
  'island.crate': (s, kind) => {
    DAY_VOICE['island.crate'](s)
    if (kind) callOf(into({ ...s, t: s.t + DAY_VOICES.crate.callAt }, DAY_VOICES.crate.call * DAY_VOICES.crate.level), kind)
  },
  // Sound fourteen: animals let loose into a zone of the island, and their call as they run in.
  'island.loose': (s, kind) => {
    DAY_VOICE['island.loose'](s)
    if (kind) callOf(into({ ...s, t: s.t + ISLAND_VOICES.loose.callAt }, ISLAND_VOICES.loose.call * ISLAND_VOICES.loose.level), kind)
  },
  // Round six (R136): a pen mended, and its animal back in it.
  'build.mend': (s, kind) => {
    DAY_VOICE['build.mend'](s)
    if (kind) callOf(into({ ...s, t: s.t + DAY_VOICES.mend.callAt }, DAY_VOICES.mend.call * DAY_VOICES.mend.level), kind)
  },
}

