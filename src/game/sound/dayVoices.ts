/**
 * Unit `shell`. Round five: the builder of 04 in sound, its acts' own voices (DAY_VOICES): a card picked,
 * the hand turned, a letter, each kind of thing built, a star gained and lost, a breakout's klaxon and its
 * answers, the verdicts' phrases. Each is short, and each kind is told apart from the others by ear: a
 * success is bright and rises, a refusal low and dull. voices.ts gathers these into VOICE.
 */
import type { SoundName } from '../../contract/view.ts'
import { DAY_BED, DAY_VOICES as D, ISLAND_VOICES as I } from '../../core/data/sound.ts'
import { SKY_SOUND } from '../../core/data/skySound.ts'
import { EVENING_TUNE } from '../../core/data/eveningTune.ts'
import { LINE_SOUND, ROCKET_SOUND } from '../../core/data/lineSound.ts'
import { COASTER_SOUND } from '../../core/data/coasterSound.ts'
import { chainPulls, divesDown, pieceLaid, ridersScream, trainRushes } from './coasterVoices.ts'
import { GLASS_SOUND } from '../../core/data/glassSound.ts'
import { clawsOver, paneThuds, spitLands } from './glassVoices.ts'
import { lineOpens, lineTune, sightCounts, sightSpoils, towerSet } from './lineVoices.ts'
import { campKettle, campWaltz } from './campVoices.ts'
import { cameraTakes, eveningPhrase } from './eveningVoice.ts'
import { rocketOpens, rocketRises } from './rocketVoice.ts'
import { cry, plunge } from './skyVoices.ts'
import { between, envelope, filter, formantVoice, gain, noise, osc, shaper, strike, swell, tremolo, vibrato, type Strike } from './synth.ts'

type DayVoice = (s: Strike) => void

const into = (s: Strike, level: number): Strike => {
  const g = gain(s.ctx, level)
  g.connect(s.out)
  return { ...s, out: g }
}
const later = (s: Strike, at: number): Strike => ({ ...s, t: s.t + at })

/** A tick of filtered noise: a click, a tooth, a grain. */
function tick(s: Strike, hz: number, seconds: number, peak: number, q = 5): void {
  const n = noise(s, s.t, seconds)
  const e = envelope(s.ctx)
  strike(e.gain, s.t, peak, 0.0005, seconds)
  n.connect(filter(s.ctx, 'bandpass', hz, q)).connect(e).connect(s.out)
}

/** A sine struck and dying, its pitch falling to `toHz` (a thump, a knock). */
function thump(s: Strike, hz: number, toHz: number, seconds: number, peak: number, type: OscillatorType = 'sine'): void {
  const o = osc(s, type, hz, s.t, seconds)
  o.frequency.exponentialRampToValueAtTime(toHz, s.t + seconds)
  const e = envelope(s.ctx)
  strike(e.gain, s.t, peak, 0.003, seconds)
  o.connect(e).connect(s.out)
}

/** A bar struck: partials as [ratio, gain, seconds]. */
function bar(s: Strike, hz: number, partials: readonly (readonly [number, number, number])[], peak: number): void {
  for (const [ratio, g, seconds] of partials) {
    const o = osc(s, 'sine', hz * ratio, s.t, seconds)
    const e = envelope(s.ctx)
    strike(e.gain, s.t, peak * g, 0.002, seconds)
    o.connect(e).connect(s.out)
  }
}

/** The soft thump every build shares: the thing set down on the ground. */
function setDown(s: Strike, heavy = 1): void {
  thump(s, D.setDown.hz / Math.sqrt(heavy), D.setDown.toHz / Math.sqrt(heavy), D.setDown.seconds * heavy, D.setDown.gain)
  tick(s, 700, 0.02, 0.3, 2)
}

const pick: DayVoice = (s) => {
  const v = D.pick
  const n = noise(s, s.t, v.flickSeconds)
  const bp = filter(s.ctx, 'bandpass', v.flickHz[0], 2)
  bp.frequency.exponentialRampToValueAtTime(v.flickHz[1], s.t + v.flickSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 0.7, 0.01, v.flickSeconds, 0.03)
  n.connect(bp).connect(e).connect(s.out)
  bar(later(s, 0.02), v.tapHz, [[1, 0.6, v.tapSeconds], [2.7, 0.15, 0.02]], 1)
}

const turn: DayVoice = (s) => {
  const v = D.turn
  for (const at of v.teeth) tick(later(s, at), v.toothHz * (0.92 + s.rng() * 0.16), 0.012, 0.9, 6)
  thump(later(s, v.catchAt), v.catchHz, v.catchHz * 0.8, v.catchSeconds, 0.6, 'triangle')
}

const letter: DayVoice = (s) => {
  const v = D.letter
  const n = noise(s, s.t, v.slideSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 0.45, v.slideSeconds * 0.3, v.slideSeconds, v.slideSeconds * 0.4)
  n.connect(filter(s.ctx, 'bandpass', v.slideHz, 0.9)).connect(e).connect(s.out)
  const stamp = later(s, v.stampAt)
  thump(stamp, v.stampHz, v.toHz, v.stampSeconds, 1)
  tick(stamp, v.knockHz, 0.03, 0.6, 2)
}

const handOk: DayVoice = (s) => {
  const v = D.handOk
  bar(s, v.hz, [[1, 1, v.seconds], [v.partial, 0.2, v.seconds / 2]], 1)
}

const handNo: DayVoice = (s) => {
  const v = D.handNo
  const o = osc(s, 'sine', v.hz, s.t, v.seconds)
  o.frequency.exponentialRampToValueAtTime(v.hz * 0.8, s.t + v.seconds)
  const e = envelope(s.ctx)
  strike(e.gain, s.t, 1, 0.004, v.seconds)
  o.connect(filter(s.ctx, 'lowpass', v.lowpassHz)).connect(e).connect(s.out)
  tick(s, v.noiseHz, v.seconds * 0.6, 0.5, 1)
}

const advisor: DayVoice = (s) => {
  const v = D.advisor
  const o = osc(s, 'sine', v.fromHz, s.t, v.seconds)
  o.frequency.exponentialRampToValueAtTime(v.toHz, s.t + v.seconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 1, 0.01, v.seconds, v.seconds * 0.5)
  o.connect(filter(s.ctx, 'lowpass', v.lowpassHz)).connect(e).connect(s.out)
}

/** A pen's fence going up: posts knocked in and the wire drawn. Its animal's voice follows (voices.ts, the pen's species). */
export const penFence: DayVoice = (s) => {
  const v = D.pen
  setDown(s)
  v.posts.forEach((at, i) => {
    const p = later(s, at)
    thump(p, v.postHz[i] ?? v.postHz[0]!, (v.postHz[i] ?? v.postHz[0]!) * 0.85, v.postSeconds, 0.7, 'triangle')
    tick(p, 1200, 0.02, 0.4, 3)
  })
  const w = later(s, v.wireAt)
  const n = noise(w, w.t, v.wireSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, w.t, 0.5, 0.02, v.wireSeconds, v.wireSeconds * 0.6)
  const trem = gain(s.ctx, 0.5)
  osc(w, 'square', v.wireTremHz, w.t, v.wireSeconds).connect(gain(s.ctx, 0.5)).connect(trem.gain)
  n.connect(filter(s.ctx, 'bandpass', v.wireHz, 6)).connect(trem).connect(e).connect(s.out)
}

/** R136 (round six): a broken pen mended: the last nails, the gate swung to and latched, a warm climb. voices.ts adds the animal. */
const mend: DayVoice = (s) => {
  const v = D.mend
  for (const [at, hz] of v.blows) {
    const b = later(s, at)
    thump(b, hz, hz * 0.8, v.blowSeconds, 0.8, 'triangle')
    tick(b, 2200, 0.015, 0.5, 4)
  }
  const c = later(s, v.creak.at)
  const n = noise(c, c.t, v.creak.seconds)
  const bp = filter(s.ctx, 'bandpass', v.creak.fromHz, v.creak.q)
  bp.frequency.exponentialRampToValueAtTime(v.creak.toHz, c.t + v.creak.seconds)
  const ce = envelope(s.ctx)
  swell(ce.gain, c.t, v.creak.gain, v.creak.seconds * 0.3, v.creak.seconds, v.creak.seconds * 0.3)
  n.connect(bp).connect(ce).connect(s.out)
  const l = later(s, v.latch.at)
  tick(l, v.latch.hz, v.latch.seconds, v.latch.gain, 6)
  thump(l, v.latch.thudHz, v.latch.thudHz * 0.7, 0.12, v.latch.thud)
  // The climb: a marimba's wood with a bell's shimmer over it, each note rung long.
  for (const [at, hz] of v.notes) bar(later(s, at), hz, [[1, 1, v.noteSeconds], [4, 0.3, v.noteSeconds / 4], [2.76 * 2, v.bell * 0.3, v.noteSeconds / 2], [2, v.bell, v.noteSeconds * 0.8]], 0.55)
}

/** R138 (2): the mammoths landing, heavy feet and then the trumpet, a second one farther off. */
const mammoths: DayVoice = (s) => {
  const v = D.mammoths
  for (const at of v.falls) {
    const f = later(s, at)
    thump(f, v.fallHz, v.fallToHz, v.fallSeconds, v.fall)
    const n = noise(f, f.t, v.fallSeconds)
    const e = envelope(s.ctx)
    strike(e.gain, f.t, v.dust, 0.01, v.fallSeconds)
    n.connect(filter(s.ctx, 'lowpass', v.dustHz, 0.7)).connect(e).connect(s.out)
  }
  for (const t of v.trumpets) {
    const grit = shaper(s.ctx, v.drive)
    if (t.farHz > 0) grit.connect(filter(s.ctx, 'lowpass', t.farHz, 0.7)).connect(s.out)
    else grit.connect(s.out)
    const at = s.t + t.at
    const { source, level } = formantVoice({ ...s, out: grit }, t.fromHz, v.formants, v.q, at, t.seconds)
    source.frequency.setValueAtTime(t.fromHz, at)
    source.frequency.exponentialRampToValueAtTime(t.peakHz, at + t.seconds * 0.3)
    source.frequency.exponentialRampToValueAtTime(t.endHz, at + t.seconds)
    vibrato({ ...s, t: at }, source, v.vibratoHz, v.cents, t.seconds)
    swell(level.gain, at, t.gain, t.seconds * 0.15, t.seconds, t.seconds * 0.35)
  }
}

const yard: DayVoice = (s) => {
  const v = D.yard
  for (const at of v.sacks) {
    const t = s.t + at
    const n = noise(s, t, v.sackSeconds)
    const e = envelope(s.ctx)
    strike(e.gain, t, 1.2, 0.006, v.sackSeconds)
    n.connect(filter(s.ctx, 'lowpass', v.sackHz, 0.8)).connect(e).connect(s.out)
    thump(later(s, at), 95, 60, v.sackSeconds, 0.6)
  }
  bar(later(s, v.pailAt), v.pailHz, v.pailPartials.map((r, i) => [r, 1 / (i + 1.5), v.pailSeconds / (1 + i * 0.6)] as const), 0.45)
}

const station: DayVoice = (s) => {
  const v = D.station
  setDown(s)
  for (const [at, hz] of v.bleeps) {
    const o = osc(later(s, at), 'square', hz, s.t + at, v.bleepSeconds)
    const e = envelope(s.ctx)
    swell(e.gain, s.t + at, 0.25, 0.005, v.bleepSeconds, 0.01)
    o.connect(filter(s.ctx, 'lowpass', hz * 2.5)).connect(e).connect(s.out)
  }
}

const control: DayVoice = (s) => {
  const v = D.control
  setDown(s, v.heavy)
  for (const [at, hz] of v.tones) {
    const o = osc(later(s, at), 'triangle', hz, s.t + at, v.toneSeconds * 1.5)
    const e = envelope(s.ctx)
    swell(e.gain, s.t + at, 0.5, 0.01, v.toneSeconds * 1.5, v.toneSeconds)
    o.connect(e).connect(s.out)
  }
}

const shelter: DayVoice = (s) => {
  const v = D.shelter
  setDown(s)
  const t = s.t + v.flagAt
  const n = noise(s, t, v.flagSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, t, 0.6, 0.05, v.flagSeconds, v.flagSeconds * 0.5)
  const flap = gain(s.ctx, 0.4)
  osc(later(s, v.flagAt), 'sawtooth', v.flagFlapHz, t, v.flagSeconds).connect(gain(s.ctx, 0.6)).connect(flap.gain)
  n.connect(filter(s.ctx, 'bandpass', v.flagHz, 0.8)).connect(flap).connect(e).connect(s.out)
}

const stake: DayVoice = (s) => {
  const v = D.stake
  for (const [at, hz] of v.knocks) {
    const k = later(s, at)
    bar(k, hz, [[1, 1, v.knockSeconds * 2], [2.3, 0.3, v.knockSeconds]], 0.8)
    tick(k, hz * 1.6, 0.02, 0.6, 2)
  }
  const r = later(s, v.ropeAt)
  const o = osc(r, 'triangle', v.ropeHz, r.t, v.ropeSeconds)
  o.frequency.linearRampToValueAtTime(v.ropeHz * 1.12, r.t + v.ropeSeconds * 0.3)
  vibrato(r, o, 9, 20, v.ropeSeconds)
  const e = envelope(s.ctx)
  strike(e.gain, r.t, 0.35, 0.01, v.ropeSeconds)
  o.connect(filter(s.ctx, 'lowpass', 900)).connect(e).connect(s.out)
}

const armoury: DayVoice = (s) => {
  const v = D.armoury
  thump(s, D.letter.stampHz, D.letter.toHz, D.letter.stampSeconds, 1)
  tick(s, D.letter.knockHz, 0.03, 0.6, 2)
  const l = later(s, v.lockAt)
  tick(l, v.lockHz, 0.01, 1, 8)
  tick(later(l, 0.035), v.lockHz * 0.7, 0.015, 0.8, 8)
}

const move: DayVoice = (s) => {
  const v = D.move
  const n = noise(s, s.t, v.slideSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 0.6, v.slideSeconds * 0.5, v.slideSeconds, v.slideSeconds * 0.3)
  n.connect(filter(s.ctx, 'lowpass', v.slideHz, 0.9)).connect(e).connect(s.out)
  setDown(later(s, v.setAt))
}

const path: DayVoice = (s) => {
  const v = D.path
  const grains = Math.round(v.grains * Math.min(2, Math.max(1, s.count ?? 1)))
  for (let i = 0; i < grains; i++) tick(later(s, v.at + s.rng() * v.seconds), between(s.rng, v.grainHz), v.grainSeconds, 0.4 + s.rng() * 0.6, 3)
}

const star: DayVoice = (s) => {
  const v = D.star
  const notes = v.notes.slice(0, Math.min(v.notes.length, 1 + Math.max(1, Math.min(3, s.count ?? 1))))
  notes.forEach((hz, i) => bar(later(s, i * v.gapSeconds), hz, [[1, 1, v.seconds], [2.76, 0.25, v.seconds / 3], [5.4, 0.08, v.seconds / 6]], 0.8))
  const sh = later(s, notes.length * v.gapSeconds)
  const o = osc(sh, 'sine', v.shimmerHz, sh.t, v.seconds)
  vibrato(sh, o, 7, 40, v.seconds)
  const e = envelope(s.ctx)
  strike(e.gain, sh.t, 0.12, 0.02, v.seconds)
  o.connect(e).connect(s.out)
}

const starLost: DayVoice = (s) => {
  const v = D.starLost
  const o = osc(s, 'triangle', v.fromHz, s.t, v.seconds)
  o.frequency.setValueAtTime(v.fromHz, s.t + 0.06)
  o.frequency.exponentialRampToValueAtTime(v.toHz, s.t + v.seconds * 0.8)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 0.9, 0.02, v.seconds, v.seconds * 0.6)
  o.connect(filter(s.ctx, 'lowpass', v.lowpassHz)).connect(e).connect(s.out)
}

/** Many mouths at once, each its own pitch and formants: a crowd's gasp, aah or hush. */
function mouths(s: Strike, v: { readonly mouths: number; readonly hz: readonly number[]; readonly seconds: number; readonly formants: readonly number[] }, shape: 'gasp' | 'aah' | 'hush'): void {
  for (let i = 0; i < v.mouths; i++) {
    const t = s.t + s.rng() * (shape === 'gasp' ? 0.06 : 0.2)
    const hz = between(s.rng, v.hz)
    const { source, level } = formantVoice(s, hz, v.formants.map((f) => f * (0.9 + s.rng() * 0.2)), 4, t, v.seconds)
    const up = shape === 'gasp' ? 1.5 : shape === 'aah' ? 0.92 : 0.8
    source.frequency.setValueAtTime(hz, t)
    source.frequency.linearRampToValueAtTime(hz * up, t + v.seconds * (shape === 'gasp' ? 0.15 : 0.6))
    if (shape === 'gasp') swell(level.gain, t, 0.5, 0.04, v.seconds, v.seconds * 0.7)
    else swell(level.gain, t, 0.35, v.seconds * 0.3, v.seconds, v.seconds * 0.6)
  }
  // The breath in a gasp: air through the crowd's mouths.
  if (shape === 'gasp') tick(s, 1800, 0.25, 0.25, 0.7)
}

const gasp: DayVoice = (s) => mouths(s, D.gasp, 'gasp')

const klaxon: DayVoice = (s) => {
  const v = D.klaxon
  for (const at of v.honks) {
    const t = s.t + at
    const e = envelope(s.ctx)
    swell(e.gain, t, 0.5, 0.02, v.seconds, 0.05)
    const lp = filter(s.ctx, 'lowpass', v.lowpassHz, 1.5)
    lp.connect(e).connect(s.out)
    for (const hz of v.hz) {
      const o = osc(later(s, at), 'sawtooth', hz * 0.9, t, v.seconds)
      o.frequency.linearRampToValueAtTime(hz, t + 0.06)
      o.connect(gain(s.ctx, 0.5)).connect(lp)
    }
  }
}

const stun: DayVoice = (s) => {
  const v = D.stun
  tick(s, v.puffHz, v.puffSeconds, 1, 1.2)
  thump(later(s, v.hitAt), v.hitHz, v.hitHz * 0.7, 0.08, 0.8)
  mouths(into(later(s, v.aahAt), v.aah), { ...D.gasp, seconds: 1.1 }, 'aah')
}

const lethal: DayVoice = (s) => {
  const v = D.lethal
  const n = noise(s, s.t, v.seconds)
  const e = envelope(s.ctx)
  strike(e.gain, s.t, 1.4, 0.002, v.seconds)
  n.connect(filter(s.ctx, 'lowpass', v.lowpassHz, 0.7)).connect(e).connect(s.out)
  thump(s, 90, 50, 0.3, 0.8)
  mouths(into(later(s, v.hushAt), v.hush), { ...D.gasp, seconds: 1.2 }, 'hush')
}

/** A verdict: the card's stamp, then its phrase on a mallet with a soft reed under it. */
function verdictOf(phrase: { readonly notes: readonly (readonly [number, number])[]; readonly noteSeconds: number; readonly reed: number; readonly gain: number }): DayVoice {
  return (whole) => {
    const v = D.verdict
    const s = into(whole, phrase.gain)
    thump(s, v.stampHz, v.stampHz * 0.7, 0.16, 0.9)
    tick(s, 900, 0.03, 0.5, 2)
    const lastAt = phrase.notes[phrase.notes.length - 1]![0]
    phrase.notes.forEach(([at, hz]) => {
      const n = later(s, at)
      const seconds = phrase.noteSeconds * (at === lastAt ? 1.6 : 1)
      bar(n, hz, [[1, 1, seconds], [4, 0.12, seconds / 4]], 0.7)
      const reed = osc(n, 'triangle', hz / 2, n.t, seconds)
      const e = envelope(s.ctx)
      swell(e.gain, n.t, phrase.reed, 0.03, seconds, seconds * 0.5)
      reed.connect(filter(s.ctx, 'lowpass', hz * 1.5)).connect(e).connect(s.out)
    })
  }
}

/** Sound eight: a platform made a themed tower, its bells as many as its tier (`count`, 3 or 5). */
const tower: DayVoice = (s) => {
  const v = D.tower
  for (let i = 0; i < v.ratchets; i++) tick(later(s, i * v.ratchetEvery), v.ratchetHz * (1 + i * 0.03), 0.012, 0.6, 6)
  const bells = v.bells.slice(0, (s.count ?? 3) >= 5 ? 5 : 3)
  bells.forEach((hz, i) => bar(later(s, v.bellsAt + i * v.bellGap), hz, [[1, 1, v.bellSeconds], [2.76, 0.2, v.bellSeconds / 3]], 0.7))
  const f = later(s, v.bellsAt + bells.length * v.bellGap)
  const n = noise(f, f.t, v.flagSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, f.t, 0.35, 0.05, v.flagSeconds, v.flagSeconds * 0.5)
  const flap = osc(f, 'square', v.flagFlapHz, f.t, v.flagSeconds)
  const depth = gain(s.ctx, 0.5)
  flap.connect(depth).connect(e.gain)
  n.connect(filter(s.ctx, 'bandpass', v.flagHz, 1.2)).connect(e).connect(s.out)
}

/** Sound eight: a plot bought: the deed stamped, a coin, a bright third. */
const plot: DayVoice = (s) => {
  const v = D.plot
  for (const at of v.stamps) thump(later(s, at), v.stampHz, v.stampHz * 0.7, 0.14, 0.8)
  v.coinHz.forEach((hz, i) => bar(later(s, v.coinAt + i * 0.05), hz, [[1, 0.5, 0.25]], 0.5))
  v.notes.forEach((hz, i) => bar(later(s, v.noteAt + i * v.noteGap), hz, [[1, 1, v.noteSeconds], [4, 0.1, v.noteSeconds / 4]], 0.7))
}

/** Sound eight: the calendar's month: a page torn off, riffled, and a tick. */
const month: DayVoice = (s) => {
  const v = D.month
  const n = noise(s, s.t, v.tearSeconds)
  const bp = filter(s.ctx, 'bandpass', v.tearHz[0], 1.5)
  bp.frequency.exponentialRampToValueAtTime(v.tearHz[1], s.t + v.tearSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 0.6, 0.01, v.tearSeconds, 0.05)
  n.connect(bp).connect(e).connect(s.out)
  for (let i = 0; i < v.riffles; i++) tick(later(s, v.riffleAt + i * v.riffleEvery), v.riffleHz * (0.8 + s.rng() * 0.4), 0.02, 0.3, 2)
  tick(later(s, v.tickAt), v.tickHz, 0.02, 0.5, 8)
}

/** Sound eight: the clock card: a desk timer wound, then a wood block's tick-tock. */
const clock: DayVoice = (s) => {
  const v = D.moveCards.clock
  for (let i = 0; i < v.winds; i++) tick(later(s, (i * v.windSeconds) / v.winds), v.windHz, 0.01, v.wind, 4)
  for (let i = 0; i < v.ticks; i++) bar(later(s, v.tickAt + i * v.tickEvery), v.hz[i % 2]!, v.partials, v.tick)
}

/** Sound eight: the good news: a small brass band's ta-da, two chords up. */
const good: DayVoice = (s) => {
  const v = D.moveCards.good
  for (const [at, hz, seconds] of v.chords) {
    const c = later(s, at)
    const e = envelope(s.ctx)
    swell(e.gain, c.t, v.gain, 0.02, seconds, Math.min(0.1, seconds / 2))
    const lp = filter(s.ctx, 'lowpass', v.lowpassHz, 0.8)
    lp.connect(e).connect(s.out)
    for (const f of hz) osc(c, 'sawtooth', f, c.t, seconds).connect(lp)
  }
  const c = later(s, v.crash.at)
  const n = noise(c, c.t, v.crash.seconds)
  const e = envelope(s.ctx)
  strike(e.gain, c.t, v.crash.gain, 0.002, v.crash.seconds)
  n.connect(filter(s.ctx, 'highpass', v.crash.hz)).connect(e).connect(s.out)
}

/** Sound eight: the bad news: a muted trombone's wah-wah-wah-waah, falling. Silly, not doom. */
const bad: DayVoice = (s) => {
  const v = D.moveCards.bad
  for (const [at, hz, seconds] of v.notes) {
    const n = later(s, at)
    const o = osc(n, 'sawtooth', hz, n.t, seconds)
    vibrato(n, o, v.vibratoHz, v.vibratoCents, seconds)
    const wah = filter(s.ctx, 'bandpass', v.wahHz[0], v.q)
    wah.frequency.setValueAtTime(v.wahHz[0], n.t)
    wah.frequency.linearRampToValueAtTime(v.wahHz[1], n.t + Math.min(0.12, seconds / 2))
    wah.frequency.linearRampToValueAtTime(v.wahHz[0], n.t + seconds)
    const e = envelope(s.ctx)
    swell(e.gain, n.t, v.gain, 0.02, seconds, Math.min(0.1, seconds / 2))
    o.connect(wah).connect(e).connect(s.out)
  }
}

/** Sound eight: the island named: a steel drum's arpeggio up, each note bent up into place. */
const island: DayVoice = (s) => drum(s, D.moveCards.island.notes)

/** The island's steel drum: `notes` struck one after another, each bending up into its pitch. */
function drum(s: Strike, notes: readonly number[]): void {
  const v = D.moveCards.island
  notes.forEach((hz, i) => {
    const n = later(s, i * v.gap)
    for (const [ratio, g, seconds] of v.partials) {
      const o = osc(n, 'sine', hz * ratio * 2 ** (-v.bendCents / 1200), n.t, seconds)
      o.frequency.exponentialRampToValueAtTime(hz * ratio, n.t + 0.04)
      const e = envelope(s.ctx)
      strike(e.gain, n.t, v.gain * g, 0.003, seconds)
      o.connect(e).connect(s.out)
    }
  })
}

/** Sound ten: money going out, coins counted off onto wood (D.coin). */
const coin: DayVoice = (s) => {
  const v = D.coin
  for (const [at, hz] of v.coins) {
    bar(later(s, at), hz, v.partials, v.peak)
    tick(later(s, at), v.knockHz, v.knockSeconds, v.knock, 3)
  }
}

/** Sound ten: a crate levered open, its nails drawn, its side down (D.crate); voices.ts adds its animal. */
const crate: DayVoice = (s) => {
  const v = D.crate
  const n = noise(s, s.t, v.creakSeconds)
  const bp = filter(s.ctx, 'bandpass', v.creakHz[0], 6)
  bp.frequency.exponentialRampToValueAtTime(v.creakHz[1], s.t + v.creakSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 0.7, 0.04, v.creakSeconds, 0.05)
  const grain = gain(s.ctx, 0.5)
  osc(s, 'square', v.creakGrainHz, s.t, v.creakSeconds).connect(gain(s.ctx, 0.5)).connect(grain.gain)
  n.connect(bp).connect(grain).connect(e).connect(s.out)
  for (const [at, hz] of v.nails) {
    const nail = osc(later(s, at), 'sine', hz * 0.8, s.t + at, v.nailSeconds)
    nail.frequency.exponentialRampToValueAtTime(hz, s.t + at + v.nailSeconds)
    const ne = envelope(s.ctx)
    swell(ne.gain, s.t + at, 0.25, 0.005, v.nailSeconds, 0.02)
    nail.connect(ne).connect(s.out)
  }
  thump(later(s, v.fallAt), v.fallHz, v.fallHz * 0.6, v.fallSeconds, 0.9)
  tick(later(s, v.fallAt), 600, 0.05, 0.5, 1.5)
}

/** Sound ten: a resort: set down, its door's bell, the island's drum (D.resort). */
const resort: DayVoice = (s) => {
  const v = D.resort
  setDown(s, v.heavy)
  bar(later(s, v.bellAt), v.bellHz, v.bellPartials, v.bell)
  drum(later(s, v.drumAt), D.moveCards.island.notes.slice(0, v.drumNotes))
}

/** Sound fourteen: the island arrived at: the sea swelling in under the drum's arpeggio up, a chord, a gull (I.arrive). */
const arrive: DayVoice = (s) => {
  const v = I.arrive
  const n = noise(s, s.t, v.washSeconds)
  const bp = filter(s.ctx, 'bandpass', v.washHz[0], 0.8)
  bp.frequency.setValueAtTime(v.washHz[0], s.t)
  bp.frequency.linearRampToValueAtTime(v.washHz[1], s.t + v.washSeconds * 0.45)
  bp.frequency.linearRampToValueAtTime(v.washHz[0], s.t + v.washSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, v.wash, v.washSeconds * 0.4, v.washSeconds, v.washSeconds * 0.5)
  n.connect(bp).connect(e).connect(s.out)
  drum(later(s, v.drumAt), v.notes)
  const chord = later(s, v.chordAt)
  for (const hz of v.chord) drum(into(chord, v.chordGain), [hz])
  gull(later(s, v.gullAt))
}

/** A gull's cries over the sea (the day bed's gull, DAY_BED.events.gull, as a cue). */
function gull(s: Strike): void {
  const G = DAY_BED.events.gull
  G.calls.forEach((_, i) => {
    const t0 = s.t + i * G.gapSeconds[1]
    const { source, level } = formantVoice({ ...s, t: t0 }, G.hz * (i ? 0.95 : 1.05), G.formants, G.formantQ, t0, G.seconds)
    source.frequency.exponentialRampToValueAtTime(G.toHz, t0 + G.seconds)
    swell(level.gain, t0, 3, 0.03, G.seconds, G.seconds * 0.5)
  })
}

/** Sound fourteen: money coming in at a month's end: coins poured onto the pile, each higher, then the till's bell (I.takings). */
const takings: DayVoice = (s) => {
  const v = I.takings
  const coins = Math.max(1, s.count ?? 1)
  for (let i = 0; i < coins; i++) {
    const c = later(s, i * v.gapSeconds)
    bar(c, v.fromHz * v.step ** i, v.partials, v.peak)
    tick(c, v.pileHz, 0.03, 0.35, 2)
  }
  bar(later(s, (coins - 1) * v.gapSeconds + v.bellAfter), v.bellHz, v.bellPartials, v.bell)
}

/** Sound fourteen: young born: three peeps rising, then a drum note (I.young). */
const young: DayVoice = (s) => {
  const v = I.young
  for (const [at, from, to] of v.peeps) {
    const p = later(s, at)
    const o = osc(p, 'sine', from, p.t, v.peepSeconds)
    o.frequency.exponentialRampToValueAtTime(to, p.t + v.peepSeconds)
    const e = envelope(s.ctx)
    swell(e.gain, p.t, 0.5, 0.01, v.peepSeconds, 0.03)
    o.connect(e).connect(s.out)
  }
  drum(later(s, v.drumAt), [v.drumHz])
}

/** Sound fourteen: a building going up on the island: hammer blows, a saw's strokes, the drum's two notes (I.build). */
const islandBuild: DayVoice = (s) => {
  const v = I.build
  for (const at of v.blows) {
    tick(later(s, at), v.blowHz, v.blowSeconds, 0.9, 4)
    thump(later(s, at), v.blowHz / 4, v.blowHz / 6, v.blowSeconds * 2, 0.5, 'triangle')
  }
  for (let i = 0; i < v.saws; i++) {
    const t0 = s.t + v.sawAt + i * v.sawSeconds
    const n = noise(s, t0, v.sawSeconds)
    const bp = filter(s.ctx, 'bandpass', v.sawHz * (i ? 0.85 : 1), 3)
    const e = envelope(s.ctx)
    swell(e.gain, t0, 0.35, v.sawSeconds * 0.3, v.sawSeconds, v.sawSeconds * 0.3)
    n.connect(bp).connect(tremolo({ ...s, t: t0 }, 70, 0.7, v.sawSeconds, 'sawtooth')).connect(e).connect(s.out)
  }
  drum(later(s, v.drumAt), v.drumNotes)
}

/** Sound fourteen: a setting switched: the sign flipped, then the setting's own (I.set). */
function setting(to: 'locked' | 'tours' | 'roam' | 'hunt'): DayVoice {
  return (s) => {
    const v = I.set
    tick(s, v.clack.hz, v.clack.seconds, v.clack.peak, 3)
    if (to === 'locked') {
      const l = v.locked
      tick(later(s, l.at), l.hz, l.seconds, 0.7, 6)
      bar(later(s, l.at), l.clankHz, l.clankPartials, l.clank)
      thump(later(s, l.at), l.thudHz, l.thudHz * 0.7, l.seconds * 2, 0.6)
    } else if (to === 'tours') {
      // A jeep's horn: two reeds a third apart, twice.
      const h = v.tours
      for (const [at, hz] of h.notes) {
        const n = later(s, h.at + at)
        const e = envelope(s.ctx)
        swell(e.gain, n.t, h.gain, 0.01, h.seconds, 0.03)
        const lp = filter(s.ctx, 'lowpass', h.lowpassHz, 0.7)
        lp.connect(e).connect(s.out)
        for (const f of [hz, hz * h.partner]) osc(n, 'square', f, n.t, h.seconds).connect(lp)
      }
    } else if (to === 'roam') {
      const b = v.roam
      for (const at of b.hits) bar(later(s, b.at + at), b.hz, b.partials, b.peak)
    } else {
      const h = v.hunt
      for (const [at, hz, seconds] of h.notes) {
        const n = later(s, h.at + at)
        const e = envelope(s.ctx)
        swell(e.gain, n.t, h.gain, 0.04, seconds, Math.min(0.12, seconds / 2))
        const lp = filter(s.ctx, 'lowpass', h.lowpassHz, 0.8)
        lp.connect(e).connect(s.out)
        osc(n, 'sawtooth', hz, n.t, seconds).connect(lp)
      }
    }
  }
}

/** Sound fourteen: animals let loose into a zone: the crate's gate swung, a run of feet; voices.ts adds their call (I.loose). */
const loose: DayVoice = (s) => {
  const v = I.loose
  const n = noise(s, s.t, v.gateSeconds)
  const bp = filter(s.ctx, 'bandpass', v.gateHz, 6)
  bp.frequency.exponentialRampToValueAtTime(v.gateHz * 1.8, s.t + v.gateSeconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 0.5, 0.03, v.gateSeconds, 0.05)
  n.connect(bp).connect(e).connect(s.out)
  for (let i = 0; i < v.steps; i++) {
    const at = v.stepsAt + i * v.stepGap * (0.8 + s.rng() * 0.4)
    thump(later(s, at), v.stepHz * (0.9 + s.rng() * 0.2), v.stepHz * 0.6, 0.06, 0.5 * (1 - i / (v.steps * 1.4)))
    tick(later(s, at), 1400, 0.02, 0.2, 1.5)
  }
}

/** Sound eight: a card of the move on the verdicts' mallet and reed, with its own touch before the phrase. */
function moveCard(phrase: Parameters<typeof verdictOf>[0], before: ((s: Strike) => void) | null): DayVoice {
  return (s) => {
    before?.(s)
    verdictOf(phrase)(s)
  }
}
const knock = (s: Strike): void => D.moveCards.knock.at.forEach((at) => thump(later(s, at), D.moveCards.knock.hz, D.moveCards.knock.hz * 0.8, 0.08, 0.7))
const scratch = (s: Strike): void => {
  const v = D.moveCards.scratch
  const n = noise(s, s.t, v.seconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, 0.4, 0.02, v.seconds, 0.05)
  const wiggle = osc(s, 'triangle', 11, s.t, v.seconds)
  wiggle.connect(gain(s.ctx, 0.3)).connect(e.gain)
  n.connect(filter(s.ctx, 'bandpass', v.hz, 2)).connect(e).connect(s.out)
}

/** The cues this file voices. */
export type DayCue = Extract<SoundName, `build.${string}` | `verdict.${string}` | `move.${string}` | `island.${string}` | `sky.${string}` | `evening.${string}` | `camp.${string}` | `line.${string}` | `coaster.${string}` | `ride.${string}` | `glass.${string}` | 'park.plot' | 'park.month' | 'ui.pick' | 'ui.turn' | 'ui.letter' | 'hand.ok' | 'hand.no' | 'advisor.say' | 'park.star' | 'park.starLost' | 'park.gasp' | 'park.mammoths' | 'ui.lost' | 'park.siren' | 'day.stun' | 'day.lethal'>

/** The day's own cues and their levels. `build.pen` here is its fence only; voices.ts adds the animal. */
export const DAY_VOICE: Readonly<Record<DayCue, DayVoice>> = {
  'ui.pick': (s) => pick(into(s, D.pick.level)),
  'ui.turn': (s) => turn(into(s, D.turn.level)),
  'ui.letter': (s) => letter(into(s, D.letter.level)),
  'hand.ok': (s) => handOk(into(s, D.handOk.level)),
  'hand.no': (s) => handNo(into(s, D.handNo.level)),
  'advisor.say': (s) => advisor(into(s, D.advisor.level)),
  'build.pen': (s) => penFence(into(s, D.pen.level)),
  'build.mend': (s) => mend(into(s, D.mend.level)),
  'park.mammoths': (s) => mammoths(into(s, D.mammoths.level)),
  'ui.lost': (s) => bar(into(s, D.lost.level), D.lost.hz, D.lost.partials, D.lost.peak),
  'build.yard': (s) => yard(into(s, D.yard.level)),
  'build.station': (s) => station(into(s, D.station.level)),
  'build.control': (s) => control(into(s, D.control.level)),
  'build.shelter': (s) => shelter(into(s, D.shelter.level)),
  'build.stake': (s) => stake(into(s, D.stake.level)),
  'build.armoury': (s) => armoury(into(s, D.armoury.level)),
  'build.move': (s) => move(into(s, D.move.level)),
  'build.path': (s) => path(into(s, D.path.level)),
  'park.star': (s) => star(into(s, D.star.level)),
  'park.starLost': (s) => starLost(into(s, D.starLost.level)),
  'park.gasp': (s) => gasp(into(s, D.gasp.level)),
  'park.siren': (s) => klaxon(into(s, D.klaxon.level)),
  'day.stun': (s) => stun(into(s, D.stun.level)),
  'day.lethal': (s) => lethal(into(s, D.lethal.level)),
  'verdict.met': (s) => verdictOf(D.verdict.met)(into(s, D.verdict.level)),
  'verdict.metLate': (s) => verdictOf(D.verdict.metLate)(into(s, D.verdict.level)),
  'verdict.late': (s) => verdictOf(D.verdict.late)(into(s, D.verdict.level)),
  'verdict.bridge': (s) => verdictOf(D.verdict.bridge)(into(s, D.verdict.level)),
  'verdict.missed': (s) => verdictOf(D.verdict.missed)(into(s, D.verdict.level)),
  'verdict.last': (s) => verdictOf(D.verdict.last)(into(s, D.verdict.level)),
  'build.tower': (s) => tower(into(s, D.tower.level)),
  'park.plot': (s) => plot(into(s, D.plot.level)),
  'park.month': (s) => month(into(s, D.month.level)),
  'move.good': (s) => good(into(s, D.moveCards.level)),
  'move.bad': (s) => bad(into(s, D.moveCards.level)),
  'move.clock': (s) => clock(into(s, D.moveCards.clock.level)),
  'move.lobby': (s) => moveCard(D.moveCards.lobby, knock)(into(s, D.moveCards.level)),
  'move.lease': (s) => moveCard(D.moveCards.lease, scratch)(into(s, D.moveCards.level)),
  'move.island': (s) => island(into(s, D.moveCards.level)),
  'move.seal': (s) => {
    const v = D.moveCards.seal
    const t = into(s, v.level)
    thump(t, v.hz, v.toHz, v.seconds, 0.9)
    tick(t, v.paperHz, v.paperSeconds, 0.6, 1.2)
    tick(later(t, v.rockAt), v.rockHz, 0.03, 0.5, 4)
  },
  'island.coin': (s) => coin(into(s, D.coin.level)),
  'island.crate': (s) => crate(into(s, D.crate.level)),
  'build.resort': (s) => resort(into(s, D.resort.level)),
  'island.arrive': (s) => arrive(into(s, I.arrive.level)),
  'island.takings': (s) => takings(into(s, I.takings.level)),
  'island.young': (s) => young(into(s, I.young.level)),
  'island.build': (s) => islandBuild(into(s, I.build.level)),
  'line.tower': (s) => towerSet(into(s, LINE_SOUND.tower.level)),
  'line.sight': (s) => sightCounts(into(s, LINE_SOUND.sight.level)),
  'line.spoil': (s) => sightSpoils(into(s, LINE_SOUND.spoil.level)),
  'line.open': (s) => lineOpens(into(s, LINE_SOUND.open.level)),
  'line.tune': (s) => lineTune(into(s, LINE_SOUND.tune.level)),
  'sky.rises': (s) => rocketRises(into(s, ROCKET_SOUND.rises.level)),
  'sky.rocket': (s) => rocketOpens(into(s, ROCKET_SOUND.level)),
  'evening.phrase': (s) => eveningPhrase(into(s, EVENING_TUNE.level)),
  'evening.camera': (s) => cameraTakes(into(s, 0.16)),
  'camp.kettle': campKettle,
  'camp.waltz': campWaltz,
  'coaster.piece': (s) => pieceLaid(into(s, COASTER_SOUND.piece.level)),
  'coaster.chain': (s) => chainPulls(into(s, COASTER_SOUND.chain.level)),
  'coaster.rush': (s) => trainRushes(into(s, COASTER_SOUND.rush.level)),
  'coaster.scream': (s) => ridersScream(into(s, COASTER_SOUND.scream.level)),
  'ride.dive': (s) => divesDown(into(s, COASTER_SOUND.dive.level)),
  'glass.thud': (s) => paneThuds(into(s, GLASS_SOUND.level.thud)),
  'glass.claws': (s) => clawsOver(into(s, GLASS_SOUND.level.claws)),
  'glass.spit': (s) => spitLands(into(s, GLASS_SOUND.level.spit)),
  'sky.cry': (s) => cry(into(s, SKY_SOUND.cry.level)),
  'sky.plunge': (s) => plunge(into(s, SKY_SOUND.plunge.level)),
  'island.set.locked': (s) => setting('locked')(into(s, I.set.level)),
  'island.set.tours': (s) => setting('tours')(into(s, I.set.level)),
  'island.set.roam': (s) => setting('roam')(into(s, I.set.level)),
  'island.set.hunt': (s) => setting('hunt')(into(s, I.set.level)),
  'island.loose': (s) => loose(into(s, I.loose.level)),
}
