/**
 * lane/no-screen, 2026-12-22 (R238): the revolver and your hands on it (HANDS_SOUND, src/core/data/ownHandsSound.ts), each made
 * from the synth's pieces as every cue is. All at you.
 */
import type { SoundName } from '../../contract/view.ts'
import { HANDS_SOUND as H } from '../../core/data/ownHandsSound.ts'
import { between, envelope, filter, gain, noise, osc, type Strike, strike, swell, tremolo } from './synth.ts'

const into = (s: Strike, level: number): Strike => {
  const g = gain(s.ctx, level)
  g.connect(s.out)
  return { ...s, out: g }
}
const later = (s: Strike, seconds: number): Strike => ({ ...s, t: s.t + seconds })

/** A struck burst through a band: a click, a clap, a knock. */
function knock(s: Strike, hz: number, seconds: number, peak: number, q: number): void {
  const e = envelope(s.ctx)
  strike(e.gain, s.t, peak, 0.003, seconds)
  noise(s, s.t, seconds + 0.05).connect(filter(s.ctx, 'bandpass', hz, q)).connect(e).connect(s.out)
}

/** A struck tone falling or not: a body, a bell. */
function tone(s: Strike, hz: number, to: number, seconds: number, peak: number): void {
  const o = osc(s, 'sine', hz, s.t, seconds + 0.05)
  if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, s.t + seconds * 0.6)
  const e = envelope(s.ctx)
  strike(e.gain, s.t, peak, 0.003, seconds)
  o.connect(e).connect(s.out)
}

function shot(s: Strike): void {
  const v = H.shot
  const crack = noise(s, s.t, v.crackSeconds + 0.05)
  const ce = envelope(s.ctx)
  strike(ce.gain, s.t, 1, 0.001, v.crackSeconds)
  crack.connect(filter(s.ctx, 'highpass', v.crackHz * 0.4)).connect(ce).connect(s.out)
  tone(s, v.bodyHz, v.toHz, v.bodySeconds, v.body)
  const be = envelope(s.ctx)
  strike(be.gain, s.t, v.body, 0.004, v.bodySeconds * 0.8)
  noise(s, s.t, v.bodySeconds).connect(filter(s.ctx, 'lowpass', v.boomHz)).connect(gain(s.ctx, 2.2)).connect(be).connect(s.out)
  for (const [at, g, hz] of v.echoes) {
    const e = envelope(s.ctx)
    strike(e.gain, s.t + at, g, 0.02, 0.34)
    noise(s, s.t + at, 0.4).connect(filter(s.ctx, 'lowpass', hz)).connect(e).connect(s.out)
  }
  for (const hz of v.ears.hz) {
    const e = envelope(s.ctx)
    swell(e.gain, s.t + 0.05, v.ears.gain, 0.2, v.ears.seconds, v.ears.seconds * 0.7)
    osc(s, 'sine', hz, s.t + 0.05, v.ears.seconds).connect(e).connect(s.out)
  }
  const re = envelope(s.ctx)
  swell(re.gain, s.t + 0.08, v.roll, 0.25, v.rollSeconds, v.rollSeconds * 0.8)
  noise(s, s.t + 0.08, v.rollSeconds).connect(filter(s.ctx, 'lowpass', v.rollHz)).connect(gain(s.ctx, 3)).connect(re).connect(s.out)
}

function click(s: Strike): void {
  const v = H.click
  knock(s, v.snapHz, v.seconds, v.snap, v.snapQ)
  knock(s, v.frameHz, v.seconds * 1.6, v.frame, 2)
  tone(s, v.ringHz, v.ringHz, v.ringSeconds, v.ring)
}

function cases(s: Strike): void {
  const v = H.cases
  knock(s, v.rod.hz, v.rod.seconds, v.rod.gain, v.rod.q)
  const n = Math.max(1, Math.min(6, s.count ?? 6))
  for (let i = 0; i < n; i++) {
    const at = later(s, v.fallAt + s.rng() * v.spread)
    const hz = between(s.rng, v.bellHz)
    for (const [after, g] of [[0, 1], [v.bounce, 0.45]] as const) tone(later(at, after), hz, hz, v.bellSeconds * g + 0.03, (v.bell * g) / Math.sqrt(n))
  }
}

export type HandsCue = Extract<SoundName, `revolver.${string}` | 'magazine.out' | 'magazine.in' | 'rounds.take' | 'rounds.box' | 'lever.stick' | 'lever.give' | 'aid.lid' | 'aid.wind' | 'aid.tight' | 'aid.none' | 'lamp.on' | 'lamp.out'>
  | 'magazine.eased'
  | 'breath.gasp'
  | 'breath.held' | 'breath.let'

/** Cloth drawn over cloth: air through a band that rises, its threads in it. */
function drawnCloth(s: Strike, [low, high]: readonly [number, number], q: number, seconds: number, much: number, threadHz: number, thread: number): void {
  const e = envelope(s.ctx)
  swell(e.gain, s.t, much, seconds * 0.35, seconds, seconds * 0.45)
  const band = filter(s.ctx, 'bandpass', low, q)
  band.frequency.setValueAtTime(low, s.t)
  band.frequency.exponentialRampToValueAtTime(high, s.t + seconds)
  noise(s, s.t, seconds).connect(band).connect(tremolo(s, threadHz, thread, seconds, 'triangle')).connect(e).connect(s.out)
}

/** His own breath: each `[at, seconds, hz, much]`, rising as it is drawn in and falling as it goes. */
function breaths(given: Strike, v: { readonly level: number; readonly q: number; readonly breaths: readonly (readonly number[])[] }): void {
  const s = into(given, v.level)
  for (const [at, seconds, hz, much] of v.breaths) {
    const e = envelope(s.ctx), t = s.t + at!, band = filter(s.ctx, 'bandpass', hz!, v.q)
    swell(e.gain, t, much!, seconds! * 0.3, seconds!, seconds! * 0.6)
    band.frequency.setValueAtTime(hz! * 0.8, t)
    band.frequency.linearRampToValueAtTime(hz! * (much! > 0.8 ? 1.5 : 0.7), t + seconds!)
    noise(s, t, seconds!).connect(band).connect(e).connect(s.out)
  }
}

export const HANDS_VOICE: Readonly<Record<HandsCue, (s: Strike) => void>> = {
  'revolver.shot': (s) => shot(into(s, H.shot.level)),
  'revolver.click': (s) => click(into(s, H.click.level)),
  'revolver.cock': (given) => {
    const [s, v] = [into(given, H.cock.level), H.cock]
    v.at.forEach((at, i) => knock(later(s, at), v.hz[i]!, v.seconds, v.gain[i]!, v.q))
  },
  'revolver.open': (given) => {
    const [s, v] = [into(given, H.open.level), H.open]
    knock(s, v.latch.hz, v.latch.seconds, v.latch.gain, v.latch.q)
    const e = envelope(s.ctx)
    swell(e.gain, s.t + v.arm.at, v.arm.gain, v.arm.seconds * 0.5, v.arm.seconds, v.arm.seconds * 0.4)
    noise(s, s.t + v.arm.at, v.arm.seconds).connect(filter(s.ctx, 'bandpass', v.arm.hz, v.arm.q)).connect(e).connect(s.out)
    knock(later(s, v.stop.at), v.stop.hz, v.stop.seconds, v.stop.gain, v.stop.q)
  },
  'revolver.shut': (given) => {
    const [s, v] = [into(given, H.shut.level), H.shut]
    knock(s, v.hz, v.seconds, v.gain, v.q)
    knock(later(s, v.latchAt), v.latchHz, 0.02, v.latch, 6)
  },
  'revolver.eased': (given) => {
    const [s, v] = [into(given, H.eased.level), H.eased]
    const e = envelope(s.ctx)
    swell(e.gain, s.t, v.arm.gain, v.arm.seconds * 0.5, v.arm.seconds, v.arm.seconds * 0.5)
    noise(s, s.t, v.arm.seconds).connect(filter(s.ctx, 'bandpass', v.arm.hz, v.arm.q)).connect(e).connect(s.out)
    knock(later(s, v.arm.seconds), v.latchHz, 0.02, v.latch, v.q)
  },
  'revolver.cases': (s) => cases(into(s, H.cases.level)),
  'revolver.round': (given) => {
    const [s, v] = [into(given, H.round.level), H.round]
    const e = envelope(s.ctx)
    swell(e.gain, s.t, v.slide.gain, v.slide.seconds * 0.6, v.slide.seconds, 0.02)
    noise(s, s.t, v.slide.seconds).connect(filter(s.ctx, 'bandpass', v.slide.hz, v.slide.q)).connect(e).connect(s.out)
    knock(later(s, v.seat.at), v.seat.hz, v.seat.seconds, v.seat.gain, v.seat.q)
  },
  'revolver.turn': (given) => {
    const [s, v] = [into(given, H.turn.level), H.turn]
    v.at.forEach((at, i) => knock(later(s, at), v.hz[i]!, v.seconds, v.gain[i]!, v.q))
  },
  // The rifle's magazine drawn and seated: the latch and the box, as its reload's pieces sound (VOICES.reload), one catch each.
  'magazine.out': (given) => {
    const s = into(given, 1.3)
    knock(s, 1900, 0.025, 1, 6)
    knock(later(s, 0.12), 900, 0.07, 0.7, 1.6)
  },
  'magazine.in': (given) => {
    const s = into(given, 1.3)
    knock(s, 850, 0.06, 0.7, 1.6)
    knock(later(s, 0.09), 1500, 0.03, 1.3, 4)
  },
  'magazine.eased': (given) => {
    const [s, v] = [into(given, H.hollow.level), H.hollow]
    const e = envelope(s.ctx)
    swell(e.gain, s.t, v.slide.gain, v.slide.seconds * 0.5, v.slide.seconds, v.slide.seconds * 0.5)
    noise(s, s.t, v.slide.seconds).connect(filter(s.ctx, 'bandpass', v.slide.hz, v.slide.q)).connect(e).connect(s.out)
    knock(later(s, v.slide.seconds), v.tinHz, 0.05, v.tin, v.q)
  },
  // In, sharp, through an open throat; and out again in two.
  'breath.gasp': (s) => breaths(s, H.gasp),
  // In and no more; and out.
  'breath.held': (s) => breaths(s, H.held),
  'breath.let': (s) => breaths(s, H.let),
  'rounds.take': (given) => {
    const [s, v] = [into(given, H.take.level), H.take]
    for (let i = 0; i < Math.max(2, Math.min(6, s.count ?? 2)); i++) knock(later(s, i * v.apart + s.rng() * 0.03), between(s.rng, v.hz), v.seconds, v.gain, v.q)
  },
  'rounds.box': (given) => {
    const [s, v] = [into(given, H.carton.level), H.carton]
    knock(s, v.card.hz, v.card.seconds, v.card.gain, v.card.q)
    for (let i = 0; i < v.rattles; i++) knock(later(s, 0.08 + i * v.apart + s.rng() * 0.03), between(s.rng, v.hz), 0.04, v.gain, v.q)
  },
  'aid.lid': (given) => {
    const [s, v] = [into(given, H.lid.level), H.lid]
    knock(s, v.catch.hz, v.catch.seconds, v.catch.gain, v.catch.q)
    knock(later(s, 0.03), v.tin.hz, v.tin.seconds, v.tin.gain, v.tin.q)
    knock(later(s, v.back.at), v.back.hz, v.back.seconds, v.back.gain, v.back.q)
  },
  'lamp.on': (given) => H.lamp.on.forEach(([hz, seconds, much, q], i) => knock(later(into(given, H.lamp.level), i * H.lamp.apart), hz!, seconds!, much!, q!)),
  'lamp.out': (given) => H.lamp.out.forEach(([hz, seconds, much, q], i) => knock(later(into(given, H.lamp.level), i * H.lamp.apart), hz!, seconds!, much!, q!)),
  'aid.wind': (given) => {
    const [s, v] = [into(given, H.wind.level), H.wind]
    drawnCloth(s, v.hz, v.q, v.seconds, v.gain, v.threadHz, v.thread)
  },
  // 608: the coat's own cloth, twice, lower than a dressing's.
  'aid.none': (given) => { const [s, v] = [into(given, H.wind.level * 0.7), H.wind]; for (const at of [0, 0.34]) drawnCloth(later(s, at), [v.hz[0]! * 0.6, v.hz[1]! * 0.45], v.q, v.seconds * 0.9, v.gain, v.threadHz * 0.6, v.thread) },
  'aid.tight': (given) => {
    const [s, v] = [into(given, H.tight.level), H.tight]
    drawnCloth(s, v.tearHz, 1.1, v.tearSeconds, v.tear, 90, 0.8)
    knock(later(s, v.snapAt), v.snapHz, 0.07, v.snap, 1.4)
    const e = envelope(s.ctx)
    swell(e.gain, s.t + v.teeth.at, v.teeth.gain, v.teeth.seconds * 0.25, v.teeth.seconds, v.teeth.seconds * 0.4)
    noise(s, s.t + v.teeth.at, v.teeth.seconds).connect(filter(s.ctx, 'bandpass', v.teeth.hz, v.teeth.q)).connect(e).connect(s.out)
  },
  'lever.stick': (given) => {
    const [s, v] = [into(given, H.stick.level), H.stick]
    knock(s, v.knockHz, 0.09, v.knock, 1.6)
    const o = osc(s, 'sawtooth', v.groanHz[0], s.t, v.groanSeconds)
    o.frequency.exponentialRampToValueAtTime(v.groanHz[1], s.t + v.groanSeconds)
    const grain = gain(s.ctx, 0.6)
    osc(s, 'square', v.grainHz, s.t, v.groanSeconds).connect(gain(s.ctx, 0.4)).connect(grain.gain)
    const e = envelope(s.ctx)
    swell(e.gain, s.t + 0.02, v.groan, 0.1, v.groanSeconds - 0.02, 0.15)
    o.connect(filter(s.ctx, 'lowpass', 900)).connect(grain).connect(e).connect(s.out)
  },
  'lever.give': (given) => {
    const [s, v] = [into(given, H.give.level), H.give]
    knock(s, v.jolt, 0.12, v.joltGain, 1.4)
    knock(s, v.clackHz, v.seconds, v.clack, 3)
  },
}
