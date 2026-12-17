/**
 * Unit `shell`. How every cue is made: one recipe per sound, from the numbers in
 * src/core/data/sound.ts. Each voice builds its nodes into `s.out` from `s.t` on and stops them
 * itself; the cue's volume and its place are already in `s.out` (src/game/sound/engine.ts).
 */
import type { SoundName } from '../../contract/view.ts'
import { CALLS, DAY_CUES, KINDS, VOICES } from '../../core/data/sound.ts'
import { between, filter, formantVoice, envelope, gain, noise, osc, shaper, type Strike, strike, swell, tremolo, vibrato } from './synth.ts'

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

function compy(s: Strike, angry: boolean): void {
  const c = CALLS.compy
  const n = Math.round(between(s.rng, c.squeaks)) + (angry ? 2 : 0)
  for (let i = 0; i < n; i++) {
    const t = s.t + i * c.everySeconds * (0.8 + s.rng() * 0.4)
    const hz = c.hz + (s.rng() - 0.5) * c.spreadHz
    const carrier = osc(s, 'sine', hz, t, c.seconds)
    const mod = osc(s, 'sine', hz * c.fmRatio, t, c.seconds)
    const depth = gain(s.ctx, c.fmDepth)
    mod.connect(depth).connect(carrier.frequency)
    carrier.frequency.setValueAtTime(hz, t)
    carrier.frequency.exponentialRampToValueAtTime(hz * (i % 2 ? 0.75 : 1.3), t + c.seconds)
    const env = envelope(s.ctx)
    strike(env.gain, t, 1, 0.004, c.seconds)
    carrier.connect(env).connect(s.out)
  }
}

function gallimimus(s: Strike, angry: boolean): void {
  const c = CALLS.gallimimus
  for (let i = 0; i < c.honks + (angry ? 1 : 0); i++) {
    const t = s.t + i * c.gapSeconds
    const hz = c.hz * (i % 2 ? 0.94 : 1)
    const { source, level } = formantVoice(s, hz, [c.formantHz, c.formantHz * 2.1], c.formantQ, t, c.seconds + 0.05, 'square')
    source.frequency.setValueAtTime(hz, t)
    source.frequency.linearRampToValueAtTime(hz - c.dropHz, t + c.seconds)
    strike(level.gain, t, 1, 0.015, c.seconds)
    const breath = noise(s, t, c.seconds)
    const be = envelope(s.ctx)
    strike(be.gain, t, c.breath, 0.01, c.seconds)
    breath.connect(filter(s.ctx, 'bandpass', c.formantHz, 1.5)).connect(be).connect(s.out)
  }
}

function velociraptor(s: Strike, angry: boolean): void {
  const c = CALLS.velociraptor
  const n = Math.round(between(s.rng, c.barks)) + (angry ? 1 : 0)
  for (let i = 0; i < n; i++) {
    const t = s.t + i * c.gapSeconds * (0.85 + s.rng() * 0.3)
    const hz = c.hz * (1 + (s.rng() - 0.5) * 0.15) * (angry ? 0.9 : 1)
    const rasp = tremolo({ ...s, t }, c.rasp, c.raspDepth, c.seconds + 0.05, 'square')
    rasp.connect(s.out)
    const { source, level } = formantVoice({ ...s, out: rasp }, hz, c.formants, c.formantQ, t, c.seconds + 0.05)
    source.frequency.setValueAtTime(hz, t)
    source.frequency.exponentialRampToValueAtTime(hz - c.dropHz, t + c.seconds)
    strike(level.gain, t, 1.4, 0.006, c.seconds)
  }
}

function dilophosaurus(s: Strike, angry: boolean): void {
  const c = CALLS.dilophosaurus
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

function stegosaurus(s: Strike, angry: boolean): void {
  const c = CALLS.stegosaurus
  const seconds = c.seconds * (angry ? 0.7 : 1)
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

function triceratops(s: Strike, angry: boolean): void {
  const c = CALLS.triceratops
  const snort = noise(s, s.t, c.snortSeconds)
  const se = envelope(s.ctx)
  strike(se.gain, s.t, 0.9, 0.01, c.snortSeconds)
  snort.connect(filter(s.ctx, 'bandpass', c.snortHz, 1.2)).connect(se).connect(s.out)
  const t = s.t + c.snortSeconds + 0.06
  const seconds = c.bellowSeconds * (angry ? 1.3 : 1)
  const grit = tremolo({ ...s, t }, c.grit, c.gritDepth * (angry ? 1.4 : 1), seconds, 'sawtooth')
  grit.connect(s.out)
  const { source, level } = formantVoice({ ...s, out: grit }, c.hz, c.formants, c.formantQ, t, seconds)
  source.frequency.setValueAtTime(c.hz * 1.1, t)
  source.frequency.linearRampToValueAtTime(c.hz * 0.85, t + seconds)
  swell(level.gain, t, 2.4, 0.12, seconds, 0.35)
}

function diplodocus(s: Strike, angry: boolean): void {
  const c = CALLS.diplodocus
  const seconds = c.seconds * (angry ? 0.6 : 1)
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
  // A soft second harmonic so a small speaker hears it too.
  body.connect(shaper(s.ctx, 2)).connect(gain(s.ctx, 0.3)).connect(shimmer)
  shimmer.connect(env).connect(s.out)
}

function tyrannosaurus(s: Strike, angry: boolean): void {
  const c = CALLS.tyrannosaurus
  const seconds = c.seconds * (angry ? 1 : 0.85)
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

const CALL: Readonly<Record<AnimalKind, (s: Strike, angry: boolean) => void>> = { compy, gallimimus, velociraptor, dilophosaurus, stegosaurus, triceratops, diplodocus, tyrannosaurus }

/** An animal's call, as heard by day from a pen and at night in the dark. */
export function callOf(s: Strike, kind: AnimalKind, angry = false): void {
  CALL[kind](into(s, CALLS[kind].level), angry)
}

// ---------------------------------------------------------------- the night's voices

const sizeOf = (kind: AnimalKind | null): number => (kind ? KINDS[kind].size : KINDS.velociraptor.size)

/** R55, R59: the hiss. It rises and is cut, with a rattle in the throat; smaller animals hiss higher. */
const hiss: Voice = (s, kind) => {
  const v = VOICES.hiss
  const size = sizeOf(kind)
  const seconds = v.seconds * (0.85 + size * 0.3)
  const band = v.bandHz + (1 - size) * v.smallHz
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
  const shake = tremolo(s, v.rattleHz * (1.3 - size * 0.4), 0.9, seconds, 'square')
  throat.connect(filter(s.ctx, 'bandpass', v.throatHz * (1.4 - size * 0.5), v.throatQ)).connect(shake).connect(gain(s.ctx, v.throat * 2)).connect(out)
}

const chitter: Voice = (s, kind) => {
  const v = VOICES.chitter
  const size = sizeOf(kind ?? 'velociraptor')
  const up = 1.6 - size
  for (let a = 0; a < v.voices; a++) {
    const rate = between(s.rng, v.clicksPerSecond) * (kind === 'compy' ? 1.4 : 1)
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

const footfall: Voice = (s, kind) => {
  const v = VOICES.step
  const size = sizeOf(kind ?? 'tyrannosaurus')
  const thump = osc(s, 'sine', v.hz / size ** 0.3, s.t, v.seconds)
  thump.frequency.setValueAtTime(v.hz, s.t)
  thump.frequency.exponentialRampToValueAtTime(v.toHz, s.t + v.seconds * 0.6)
  const env = envelope(s.ctx)
  strike(env.gain, s.t, 1, 0.006, v.seconds)
  thump.connect(env).connect(s.out)
  const crunch = noise(s, s.t, v.crunchSeconds)
  const ce = envelope(s.ctx)
  strike(ce.gain, s.t, v.crunch, 0.003, v.crunchSeconds)
  crunch.connect(filter(s.ctx, 'lowpass', v.crunchHz, 1)).connect(ce).connect(s.out)
}

const charge: Voice = (s, kind) => {
  const v = VOICES.charge
  const size = sizeOf(kind ?? 'triceratops')
  for (let i = 0; i < v.beats; i++) {
    // Feet coming faster and louder.
    const t = s.t + v.seconds * (1 - (1 - i / v.beats) ** 1.6)
    const g = 0.3 + 0.7 * (i / v.beats)
    footfall(into({ ...s, t }, g * 0.7), kind)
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

const roar: Voice = (s, kind) => {
  callOf(into(s, VOICES.roarLevel), kind ?? 'tyrannosaurus', true)
}

const hurt: Voice = (s, kind) => {
  const v = VOICES.hurt
  const k = kind ?? 'velociraptor'
  const yelp = osc(s, 'sawtooth', (v.hz * v.up) / sizeOf(k) ** 0.5, s.t, v.seconds)
  yelp.frequency.exponentialRampToValueAtTime(v.toHz / sizeOf(k) ** 0.5, s.t + v.seconds)
  const env = envelope(s.ctx)
  strike(env.gain, s.t, 1, 0.004, v.seconds)
  yelp.connect(filter(s.ctx, 'bandpass', v.bandHz, 2)).connect(env).connect(s.out)
}

const die: Voice = (s, kind) => {
  const v = VOICES.die
  const k = sizeOf(kind ?? 'velociraptor') ** 0.5
  const { source, level } = formantVoice(s, v.hz / k, [v.formantHz, v.formantHz * 2], 3, s.t, v.seconds)
  source.frequency.setValueAtTime(v.hz / k, s.t)
  source.frequency.exponentialRampToValueAtTime(v.toHz / k, s.t + v.seconds)
  swell(level.gain, s.t, 2, 0.02, v.seconds, v.seconds * 0.6)
  footfall(into(later(s, v.seconds * 0.7), v.thud), kind)
}

/** R87: the horn spins up and blares on two sour tones, then stops. */
const horn: Voice = (s) => {
  const v = VOICES.horn
  const out = envelope(s.ctx)
  out.connect(s.out)
  swell(out.gain, s.t, 1, v.spinSeconds, v.seconds, v.tailSeconds)
  const drive = shaper(s.ctx, v.drive)
  const body = filter(s.ctx, 'bandpass', v.formantHz, v.formantQ)
  drive.connect(body).connect(gain(s.ctx, 1.4)).connect(out)
  drive.connect(filter(s.ctx, 'lowpass', v.formantHz * 0.5)).connect(gain(s.ctx, 0.6)).connect(out)
  for (const hz of v.hz) {
    const o = osc(s, 'sawtooth', hz, s.t, v.seconds)
    o.frequency.setValueAtTime(v.fromHz, s.t)
    o.frequency.exponentialRampToValueAtTime(hz, s.t + v.spinSeconds)
    o.frequency.setValueAtTime(hz, s.t + v.seconds - v.tailSeconds)
    o.frequency.exponentialRampToValueAtTime(hz * 0.8, s.t + v.seconds)
    o.connect(gain(s.ctx, 0.5)).connect(drive)
  }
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
  strike(te.gain, t, 1, 0.003, v.thunkSeconds)
  thunk.connect(te).connect(s.out)
  const clank = noise(s, t, 0.08)
  const ce = envelope(s.ctx)
  strike(ce.gain, t, v.clank, 0.001, 0.08)
  clank.connect(filter(s.ctx, 'bandpass', v.clankHz, 6)).connect(ce).connect(s.out)
}

/** Your step. `surface` is set by the engine from where you stand. */
export function stepOn(s: Strike, surface: 'paving' | 'grass', sprint: boolean): void {
  const v = VOICES.steps
  const jitter = 1 + (s.rng() - 0.5) * 2 * v.jitter
  const g = (sprint ? v.sprint.gain : 1) * jitter
  const short = sprint ? v.sprint.shorter : 1
  if (surface === 'paving') {
    const p = v.paving
    const out = into(s, p.level * g)
    const click = noise(s, s.t, p.clickSeconds)
    const ce = envelope(s.ctx)
    strike(ce.gain, s.t, 1, 0.001, p.clickSeconds * short)
    click.connect(filter(s.ctx, 'bandpass', p.clickHz * jitter, p.clickQ)).connect(ce).connect(out.out)
    const heel = osc(s, 'sine', p.heelHz * jitter, s.t, 0.08)
    const he = envelope(s.ctx)
    strike(he.gain, s.t, p.heel, 0.002, 0.07)
    heel.connect(he).connect(out.out)
    const scuff = noise(s, s.t + 0.02, p.scuffSeconds)
    const se = envelope(s.ctx)
    swell(se.gain, s.t + 0.02, p.scuff, 0.02, p.scuffSeconds * short, p.scuffSeconds * 0.6)
    scuff.connect(filter(s.ctx, 'highpass', p.scuffHz)).connect(se).connect(out.out)
  } else {
    const p = v.grass
    const out = into(s, p.level * g)
    const swish = noise(s, s.t, p.swishSeconds)
    const se = envelope(s.ctx)
    swell(se.gain, s.t, 1, p.swishSeconds * 0.3 * short, p.swishSeconds * short, p.swishSeconds * 0.5)
    swish.connect(filter(s.ctx, 'bandpass', p.swishHz * jitter, p.swishQ)).connect(se).connect(out.out)
    const heel = osc(s, 'sine', p.heelHz * jitter, s.t, 0.1)
    const he = envelope(s.ctx)
    strike(he.gain, s.t, p.heel, 0.006, 0.09)
    heel.connect(he).connect(out.out)
  }
}

/** One breath, in or out, at `effort` 0 to 1 (the engine keeps time for the breaths). */
export function breathOf(s: Strike, inward: boolean, effort: number, seconds: number): void {
  const v = VOICES.breath
  const n = noise(s, s.t, seconds)
  const env = envelope(s.ctx)
  swell(env.gain, s.t, effort, seconds * (inward ? 0.6 : 0.25), seconds, seconds * (inward ? 0.25 : 0.6))
  const mouth = gain(s.ctx, 1)
  v.formants.forEach((f, i) => n.connect(filter(s.ctx, 'bandpass', f * (inward ? 1.15 : 1), v.formantQ)).connect(gain(s.ctx, 1.4 / (i + 1))).connect(mouth))
  mouth.connect(env).connect(s.out)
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

const memberDie: Voice = (s) => {
  const v = VOICES.memberDie
  const { source, level } = formantVoice(s, v.hz, v.formants, 5, s.t, v.seconds)
  source.frequency.setValueAtTime(v.hz * 1.2, s.t)
  source.frequency.exponentialRampToValueAtTime(v.toHz, s.t + v.seconds)
  vibrato(s, source, v.breakHz, v.breakCents, v.seconds)
  swell(level.gain, s.t, 3, 0.03, v.seconds, v.seconds * 0.6)
}

/** R80: the bite: a crunch with bone cracking in it, the weight landing, your gasp cut off. */
const playerDie: Voice = (s) => {
  const v = VOICES.playerDie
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

const shot: Voice = (s) => {
  const v = VOICES.shot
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

const tick = (s: Strike, hz: number, seconds: number, peak = 1, Q = 5): void => {
  const n = noise(s, s.t, seconds)
  const e = envelope(s.ctx)
  strike(e.gain, s.t, peak, 0.0005, seconds)
  n.connect(filter(s.ctx, 'bandpass', hz, Q)).connect(e).connect(s.out)
}

const dry: Voice = (s) => tick(s, VOICES.dry.hz, VOICES.dry.seconds, 1.5, 8)

const reload: Voice = (s) => {
  const v = VOICES.reload
  v.clicks.forEach((at, i) => tick(later(s, at), v.hz[i] ?? v.hz[0], v.seconds, 1.5, 6))
  const slide = noise(s, s.t + v.clicks[0]! + 0.03, v.slideSeconds)
  const se = envelope(s.ctx)
  swell(se.gain, s.t + 0.03, 0.4, 0.02, v.slideSeconds, 0.05)
  slide.connect(filter(s.ctx, 'bandpass', v.slideHz, 2)).connect(se).connect(s.out)
}

const flareThrow: Voice = (s) => {
  const v = VOICES.flareThrow
  const w = noise(s, s.t, v.seconds)
  const bp = filter(s.ctx, 'bandpass', v.fromHz, 1.5)
  bp.frequency.exponentialRampToValueAtTime(v.toHz, s.t + v.seconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 1.2, v.seconds * 0.4, v.seconds, v.seconds * 0.5)
  w.connect(bp).connect(e).connect(s.out)
}

const flareBurn: Voice = (s) => {
  const v = VOICES.flareBurn
  const h = noise(s, s.t, v.seconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 0.5, 0.1, v.seconds, 0.6)
  h.connect(filter(s.ctx, 'highpass', v.hissHz)).connect(e).connect(s.out)
  for (let i = 0; i < v.pops; i++) tick(later(s, s.rng() * v.seconds), v.popHz * (0.5 + s.rng()), 0.01, 0.5 + s.rng() * 0.5, 2)
}

const save: Voice = (s) => {
  const v = VOICES.save
  for (const at of v.bolts) tick(later(s, at), v.boltHz, 0.03, 1.2, 4)
  const t = s.t + v.bolts[v.bolts.length - 1]! + 0.06
  for (const hz of v.humHz) {
    const o = osc(s, 'triangle', hz, t, v.humSeconds)
    const e = envelope(s.ctx)
    swell(e.gain, t, 0.35, 0.3, v.humSeconds, 0.8)
    o.connect(e).connect(s.out)
  }
}

const refill: Voice = (s) => {
  const v = VOICES.refill
  for (let i = 0; i < v.rattles; i++) tick(later(s, i * v.everySeconds * (0.7 + s.rng() * 0.6)), v.hz * (0.7 + s.rng() * 0.6), 0.015, 0.6 + s.rng() * 0.4, 7)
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

const radio: Voice = (s) => radioVoice(s, VOICES.radio.seconds * (0.7 + s.rng() * 0.6))

const rollCall: Voice = (s) => {
  const v = VOICES.rollCall
  const beep = osc(s, 'sine', v.beepHz, s.t, v.beepSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 0.4, 0.005, v.beepSeconds, 0.01)
  beep.connect(e).connect(s.out)
  radioVoice(later(s, v.beepSeconds + 0.05), v.seconds)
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
  footfall(s, 'tyrannosaurus')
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

const siren: Voice = (s) => {
  const v = DAY_CUES.siren
  const o = osc(s, 'triangle', v.hz[0]!, s.t, v.seconds)
  for (let t = 0, i = 0; t < v.seconds; t += v.everySeconds, i++) o.frequency.setValueAtTime(v.hz[i % 2]!, s.t + t)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 0.8, 0.05, v.seconds, 0.2)
  o.connect(e).connect(s.out)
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

/** Every cue's voice. The animal ones read the kind; the rest ignore it. */
export const VOICE: Readonly<Record<SoundName, Voice>> = {
  'ui.click': (s) => click(into(s, DAY_CUES.click.level), null),
  'ui.refuse': (s) => refuse(into(s, DAY_CUES.refuse.level), null),
  'ui.cash': (s) => till(into(s, DAY_CUES.till.level), null),
  'ui.card': (s) => card(into(s, DAY_CUES.card.level), null),
  'ui.place': (s) => place(into(s, DAY_CUES.place.level), null),
  'park.ambience': (s) => crowd(into(s, DAY_CUES.crowd.level * 0.5), null),
  'park.crowd': (s) => crowd(into(s, DAY_CUES.crowd.level), null),
  'park.siren': (s) => siren(into(s, DAY_CUES.siren.level), null),
  'park.chime': chime,
  'radio.chatter': (s) => radio(into(s, VOICES.radio.level), null),
  'radio.rollCall': (s) => rollCall(into(s, VOICES.radio.level), null),
  'rifle.shot': (s) => shot(into(s, VOICES.shot.level), null),
  'rifle.dry': (s) => dry(into(s, VOICES.dry.level), null),
  'rifle.reload': (s) => reload(into(s, VOICES.reload.level), null),
  'flare.throw': (s) => flareThrow(into(s, VOICES.flareThrow.level), null),
  'flare.burn': (s) => flareBurn(into(s, VOICES.flareBurn.level), null),
  'relay.on': (s) => horn(into(s, VOICES.horn.level), null),
  'door.open': (s) => door(into(s, VOICES.door.level), null),
  'station.save': (s) => save(into(s, VOICES.save.level), null),
  'station.refill': (s) => refill(into(s, VOICES.refill.level), null),
  // Your own steps go through stepOn with the ground under you; these are a placed animal's or a stranger's feet.
  'step.walk': (s) => stepOn(s, 'grass', false),
  'step.sprint': (s) => stepOn(s, 'grass', true),
  'animal.roar': roar,
  'animal.call': (s, kind) => callOf(s, kind ?? 'velociraptor'),
  'animal.hurt': (s, kind) => hurt(into(s, VOICES.hurt.level), kind),
  'animal.die': (s, kind) => die(into(s, VOICES.die.level), kind),
  'animal.charge': (s, kind) => charge(into(s, VOICES.charge.level), kind),
  'animal.hiss': (s, kind) => hiss(into(s, VOICES.hiss.level), kind),
  'animal.step': (s, kind) => footfall(into(s, VOICES.step.level), kind),
  'pack.chitter': (s, kind) => chitter(into(s, VOICES.chitter.level), kind),
  'member.shout': (s) => shout(into(s, VOICES.shout.level), null),
  'member.die': (s) => memberDie(into(s, VOICES.memberDie.level), null),
  'player.die': (s) => playerDie(into(s, VOICES.playerDie.level), null),
  'sting.strike': (s) => sting(into(s, VOICES.strike.level), null),
  'sting.ending': (s) => ending(into(s, VOICES.ending.level), null),
}

