/** R354: the areas' own keepers' halls and what happens once in a tunnel (HALL_SOUND, src/core/data/hallSound.ts), each made from the synth's pieces, heard where it is. */
import type { SoundName } from '../../contract/view.ts'
import { HALL_SOUND as V } from '../../core/data/hallSound.ts'
import { envelope, filter, gain, noise, osc, type Strike, strike, swell, tremolo, vibrato } from './synth.ts'

const into = (s: Strike, level: number): Strike => {
  const g = gain(s.ctx, level)
  g.connect(s.out)
  return { ...s, out: g }
}
/** Air through a band: up, held, down. */
function air(s: Strike, at: number, seconds: number, type: BiquadFilterType, hz: number, q: number, level: number, rise = seconds * 0.35, fall = seconds * 0.35): BiquadFilterNode {
  const e = envelope(s.ctx), f = filter(s.ctx, type, hz, q)
  swell(e.gain, s.t + at, level, rise, seconds, fall)
  noise(s, s.t + at, seconds + 0.05).connect(f).connect(e).connect(s.out)
  return f
}
/** Something struck: a short burst through a band. */
function tick(s: Strike, at: number, hz: number, q: number, level: number, seconds: number): void {
  const e = envelope(s.ctx)
  strike(e.gain, s.t + at, level, 0.006, seconds)
  noise(s, s.t + at, seconds + 0.02).connect(filter(s.ctx, 'bandpass', hz, q)).connect(e).connect(s.out)
}
/** A body that rings or thuds at `hz`, sinking to `to`. */
function ring(s: Strike, at: number, type: OscillatorType, hz: number, to: number, level: number, seconds: number): void {
  const e = envelope(s.ctx), o = osc(s, type, hz, s.t + at, seconds + 0.05)
  strike(e.gain, s.t + at, level, 0.008, seconds)
  o.frequency.exponentialRampToValueAtTime(to, s.t + at + seconds)
  o.connect(e).connect(s.out)
}
/** A held note, up and down. */
function note(s: Strike, at: number, type: OscillatorType, hz: number, level: number, seconds: number, rise: number, fall: number, to: AudioNode = s.out): OscillatorNode {
  const e = envelope(s.ctx), o = osc(s, type, hz, s.t + at, seconds + 0.05)
  swell(e.gain, s.t + at, level, rise, seconds, fall)
  o.connect(e).connect(to)
  return o
}
/** Metal that gives under weight: a rough note through a band. */
function creak(s: Strike, at: number, [from, to]: readonly [number, number], band: number, level: number, seconds: number): void {
  const e = envelope(s.ctx), o = osc(s, 'sawtooth', from, s.t + at, seconds + 0.05)
  swell(e.gain, s.t + at, level, seconds * 0.2, seconds, seconds * 0.4)
  o.frequency.linearRampToValueAtTime(to, s.t + at + seconds)
  o.connect(filter(s.ctx, 'bandpass', band, 3)).connect(e).connect(s.out)
}
/** Current that jumps: `n` small snaps thrown over `seconds`, thickest at first. */
function crackles(s: Strike, at: number, seconds: number, n: number, hz: number, level: number): void {
  for (let i = 0; i < n; i++) { const t = s.rng() * s.rng(); tick(s, at + t * seconds, hz * (0.6 + 0.8 * s.rng()), 2.5, level * (1 - 0.6 * t) * (0.4 + 0.6 * s.rng()), 0.009) }
}
/** A way out through a low band. */
function filterTo(s: Strike, hz: number): BiquadFilterNode { const f = filter(s.ctx, 'lowpass', hz, 0.7); f.connect(s.out); return f }
/** A foot on the ground over a roof of earth: the thud, and what it shakes down. */
function step(s: Strike, at: number, hz: number, dust: number, level: number): void {
  ring(s, at, 'sine', hz * 1.5, hz, level, 0.42)
  air(s, at, 0.3, 'lowpass', dust, 0.7, level * 0.6, 0.01, 0.26)
  tick(s, at + 0.12 + s.rng() * 0.1, 2600, 1.2, level * 0.05, 0.05)
}
/** A long call from a deep chest, as much of it as the ground lets through: up to its height, held, and falling away. */
function called(s: Strike, { hz, rasp, seconds }: { readonly hz: readonly number[]; readonly rasp: number; readonly seconds: number }, lowpass: number, at: number): void {
  const [low, high, falls] = hz as [number, number, number], t = s.t + at, e = envelope(s.ctx), out = filter(s.ctx, 'lowpass', lowpass, 0.7), rough = rasp > 0 ? tremolo({ ...s, t }, rasp, 0.6, seconds + 0.1) : null
  swell(e.gain, t, 0.5, seconds * 0.22, seconds, seconds * 0.45)
  if (rough === null) e.connect(out)
  else e.connect(rough).connect(out)
  out.connect(s.out)
  for (const [i, type] of (['sawtooth', 'sawtooth', 'triangle'] as const).entries()) {
    const o = osc(s, type, low, t, seconds + 0.05), k = i === 2 ? 0.5 : 1 + i * 0.012
    o.frequency.setValueAtTime(low * k, t)
    o.frequency.exponentialRampToValueAtTime(high * k, t + seconds * 0.3)
    o.frequency.setValueAtTime(high * k, t + seconds * 0.5)
    o.frequency.exponentialRampToValueAtTime(falls * k, t + seconds)
    for (const f of V.answers.formants) o.connect(filter(s.ctx, 'bandpass', f, 1.6)).connect(e)
    o.connect(gain(s.ctx, 0.5)).connect(e)
  }
}
/** As it comes down through the ground. */
const buried = (s: Strike, hz = 420): Strike => { const f = filter(s.ctx, 'lowpass', hz, 0.7); f.connect(s.out); return { ...s, out: f } }

export type HallCue = Extract<SoundName, `hall.${string}` | `over.${string}` | `way.${string}` | `behind.${string}` | `lid.${string}` | `bottle.${string}` | 'crank.torn' | `wire.${string}` | `mast.${string}` | `felt.${string}` | 'animal.shoulders' | 'far.call'>

export const HALL_VOICE: Readonly<Record<HallCue, (s: Strike) => void>> = {
  // ---- what each hall sounds like by itself
  'hall.warm': (given) => {
    const v = V.beds.warm, s = into(given, v.level)
    v.hz.forEach((hz, i) => note(s, 0, i === 0 ? 'triangle' : 'sine', hz, v.parts[i]! * 0.5, v.seconds, 0.8, 0.8))
    for (const at of v.ticks) if (s.rng() < 0.6) tick(s, at, v.tickHz, 4, 0.35, 0.03)
  },
  'hall.grain': (given) => {
    const v = V.beds.grain, s = into(given, v.level)
    for (let i = 0; i < v.falls; i++) tick(s, s.rng() * v.seconds, v.hz * (0.6 + 0.8 * s.rng()), 3, 0.12 + 0.3 * s.rng() * s.rng(), 0.02)
    air(s, 0, v.seconds, 'lowpass', v.airHz, 0.7, v.air, 0.8, 0.8)
  },
  'hall.wind': (given) => {
    const v = V.beds.wind, s = into(given, v.level)
    for (const [hz, at, seconds] of v.pipes) {
      const swells = 0.35 + 0.4 * s.rng()
      vibrato(s, note(s, at, 'triangle', hz, 0.34 * swells, seconds, seconds * 0.45, seconds * 0.45), 0.7, 14, seconds + at)
      air(s, at, seconds, 'bandpass', hz * 2, 5, v.breath * swells, seconds * 0.45, seconds * 0.45)
    }
  },
  'hall.cold': (given) => {
    const v = V.beds.cold, s = into(given, v.level)
    v.hz.forEach((hz, i) => note(s, 0, i === 2 ? 'square' : 'triangle', hz, v.parts[i]! * 0.4, v.seconds, 0.8, 0.8))
    for (let i = 0; i < v.rattles; i++) tick(s, 1.2 + i * 0.055 + 0.02 * s.rng(), v.rattleHz, 5, 0.16, 0.03)
  },
  'hall.sea': (given) => {
    const v = V.beds.sea, s = into(given, v.level)
    air(s, 0, v.seconds, 'lowpass', v.lowHz, 0.7, 0.8, v.seconds * 0.45, v.seconds * 0.5)
    air(s, v.seconds * 0.3, v.seconds * 0.65, 'highpass', v.highHz, 0.7, v.high, v.seconds * 0.12, v.seconds * 0.5)
  },
  // ---- the thing done by hand
  'hall.give': (given) => { const v = V.work.give; creak(into(given, v.level), 0, v.hz, v.bandHz, 1, v.seconds) },
  'hall.cord': (given) => {
    const v = V.work.cord, s = into(given, v.level)
    tick(s, 0, v.clickHz, 3, 1, 0.04)
    tick(s, 0.07, v.clickHz * 0.7, 3, 0.5, 0.04)
    v.hz.forEach((hz, i) => note(s, v.humAt, i === 0 ? 'sawtooth' : 'sine', hz, (v.hum * 0.4) / (i + 1), v.seconds, 0.5, 0.7))
  },
  'hall.feed': (given) => {
    const v = V.work.feed, s = into(given, v.level)
    air(s, 0, v.seconds, 'bandpass', v.hz, 0.6, 0.55, 0.5, 2.2)
    air(s, 0, v.seconds, 'lowpass', v.lowHz, 0.8, v.low, 0.25, 2.2)
    note(s, 0.1, 'triangle', v.pipeHz, 0.16, v.seconds - 0.4, 0.6, 2.4)
    for (let i = 0; i < v.ticks; i++) tick(s, 0.15 + s.rng() * (v.seconds - 0.6), v.hz * (0.8 + 1.6 * s.rng()), 3, 0.25 + 0.4 * s.rng(), 0.03)
  },
  'hall.damper': (given) => {
    const v = V.work.damper, s = into(given, v.level)
    creak(s, 0, v.groanHz, 380, 0.8, v.groanSeconds)
    for (const at of v.slamsAt) {
      ring(s, at, 'sine', v.slamHz * 1.4, v.slamHz * 0.8, 0.9, 0.3)
      ring(s, at, 'triangle', v.ringHz * (0.95 + 0.1 * s.rng()), v.ringHz * 0.9, v.ring * 0.4, 0.7)
      tick(s, at, 1500, 0.8, 0.8, 0.07)
    }
  },
  'hall.hoist': (given) => {
    const v = V.work.hoist, s = into(given, v.level)
    for (let at = 0; at < v.seconds; at += v.everySeconds) tick(s, at + 0.02 * s.rng(), v.linkHz * (0.85 + 0.3 * s.rng()), 6, 0.45, 0.05)
    air(s, 0, v.seconds, 'lowpass', v.rollHz * 2.5, 1, v.roll, 0.4, 0.8)
    note(s, 0, 'triangle', v.rollHz, v.roll * 0.4, v.seconds, 0.4, 0.8)
    for (const at of v.squealsAt) creak(s, at, v.squealHz, 1400, v.squeal, 0.7)
  },
  'hall.beam': (given) => {
    const v = V.work.beam, s = into(given, v.level)
    creak(s, 0, v.squealHz, 1300, v.squeal, v.squealSeconds)
    tick(s, v.strikeAt, 900, 1.2, 1, 0.09)
    note(s, v.strikeAt, 'sawtooth', v.buzzHz, v.buzz * 0.4, v.seconds - v.strikeAt, 0.03, 0.9)
  },
  'hall.smoke': (given) => {
    const v = V.work.smoke, s = into(given, v.level)
    creak(s, 0, v.creakHz, 640, 0.7, v.creakSeconds)
    ring(s, v.knockAt, 'triangle', v.knockHz, v.knockHz * 0.8, 0.7, 0.35)
    air(s, v.drawsAt, v.seconds - v.drawsAt, 'lowpass', v.lowHz, 0.9, v.low, 1.1, 2.6)
    air(s, v.drawsAt, v.seconds - v.drawsAt, 'bandpass', v.highHz, 0.8, v.high, 1.4, 2.6)
    for (let i = 0; i < v.crackles; i++) tick(s, v.drawsAt + s.rng() * (v.seconds - v.drawsAt - 0.8), 1700 + 1900 * s.rng(), 4, 0.2 + 0.35 * s.rng(), 0.02)
  },
  'hall.bell': (given) => {
    const v = V.work.bell, s = into(given, v.level)
    v.at.forEach((at, i) => {
      tick(s, at, v.clapHz, 2, 0.5, 0.03)
      v.hz.forEach((hz, k) => ring(s, at, 'sine', hz * (1 + 0.002 * i), hz * 0.998, v.parts[k]! * (i === v.at.length - 1 ? 0.55 : 0.42), v.rings / (1 + 0.5 * k)))
    })
  },
  'crank.torn': (given) => {
    const v = V.work.torn, s = into(given, v.level)
    for (let i = 0; i < v.ticks; i++) { const at = v.seconds * (i / v.ticks) ** 1.6; tick(s, at, v.hz, 5, 0.6, 0.03); tick(s, at, v.bodyHz, 2, 0.4, 0.05) }
    ring(s, 0, 'sine', v.knockHz * 1.5, v.knockHz * 0.7, 1, 0.3)
  },
  // ---- R371: an area's largest hunter, felt
  'felt.tread': (given) => {
    const v = V.felt.tread, s = into(given, v.level), [from, to] = v.hz as unknown as [number, number], [low, high] = v.rattleHz as unknown as [number, number]
    ring(s, 0, 'sine', from, to, 1, v.seconds)
    ring(s, 0.02, 'triangle', from * 2.1, to * 1.8, 0.3, v.seconds * 0.5)
    air(s, 0, 0.5, 'lowpass', v.bodyHz, 0.8, 1, 0.01, 0.42)
    for (let i = 0; i < v.rattles; i++) tick(s, 0.07 + 0.5 * s.rng() * s.rng(), low + (high - low) * s.rng(), 9, v.rattle * (0.4 + 0.6 * s.rng()), 0.05)
  },
  'felt.breath': (given) => {
    const v = V.felt.breath, s = into(given, v.level)
    air(s, 0, v.inSeconds, 'bandpass', v.inHz, 0.9, 0.5, v.inSeconds * 0.7, v.inSeconds * 0.2)
    air(s, v.inSeconds + 0.35, v.outSeconds, 'bandpass', v.outHz, 0.7, 1, 0.12, v.outSeconds * 0.8)
    const rough = tremolo(s, 11, 0.5, v.inSeconds + v.outSeconds + 0.5)
    rough.connect(s.out)
    note(s, v.inSeconds + 0.35, 'sawtooth', v.chestHz, v.chest * 0.3, v.outSeconds, 0.2, v.outSeconds * 0.7, rough)
  },
  // ---- R371: a large animal's flank, and what it leaves him of his breath
  'animal.shoulders': (given) => {
    const v = V.shoulders, s = into(given, v.level)
    ring(s, 0, 'sine', v.hz * 1.7, v.hz, 1, 0.34)
    air(s, 0, v.rubs, 'bandpass', v.hideHz, 0.8, 0.9, 0.05, v.rubs * 0.6)
    tick(s, 0.02, 520, 0.9, 0.7, 0.09)
    air(s, 0.09, 0.42, 'bandpass', v.breathHz, 1.4, v.breath, 0.03, 0.34)
    air(s, 0.75, 0.5, 'bandpass', v.breathHz * 1.35, 1.4, v.breath * 0.55, 0.32, 0.12)
  },
  // ---- R371: what a siren does by its place in the night
  'hall.bolts': (given) => {
    const v = V.work.bolts, s = into(given, v.level)
    tick(s, 0, 2300, 4, 0.5, 0.03)
    for (const at of v.at) {
      air(s, at, 0.2, 'bandpass', v.slideHz, 2.5, 0.35, 0.05, 0.03)
      ring(s, at + 0.19, 'sine', v.slamHz * 1.8, v.slamHz, 1, 0.5)
      ring(s, at + 0.19, 'triangle', v.ringHz, v.ringHz * 0.96, v.ring * 0.5, 0.9)
      tick(s, at + 0.19, 900, 1, 0.8, 0.06)
    }
  },
  'hall.dims': (given) => {
    const v = V.work.dims, s = into(given, v.level), [from, to] = v.hz as unknown as [number, number]
    v.parts.forEach((part, i) => {
      const k = i + 1, e = envelope(s.ctx), o = osc(s, i === 0 ? 'triangle' : 'sawtooth', from * k, s.t, v.seconds + 0.05)
      swell(e.gain, s.t, part * 0.4, 0.15, v.seconds, v.seconds * 0.5)
      o.frequency.exponentialRampToValueAtTime(to * k, s.t + v.seconds)
      o.connect(filter(s.ctx, 'lowpass', 620, 0.8)).connect(e).connect(s.out)
    })
    for (let i = 0; i < v.ticks; i++) tick(s, v.seconds * ((i + 0.4 * s.rng()) / v.ticks), 3100, 6, 0.16, 0.02)
  },
  'hall.lit': (given) => {
    const v = V.work.lit, s = into(given, v.level)
    v.at.forEach((at, i) => {
      ring(s, at, 'sine', v.clunkHz * 1.5, v.clunkHz * 0.6, 0.9, 0.16)
      tick(s, at, 1700, 1.5, 0.7, 0.04)
      note(s, at + 0.02, 'sawtooth', v.hz, v.hum * (0.4 + 0.2 * i), i === 2 ? 0.3 : 0.7, 0.03, 0.3)
    })
  },
  // ---- R418: what a hall has of its own while he winds
  'behind.tooth': (given) => {
    const v = V.behind.tooth, s = into(given, v.level), k = 0.95 + 0.1 * s.rng()
    tick(s, 0, v.hz * k, 6, 1, v.seconds)
    ring(s, 0, 'triangle', v.bodyHz * k, v.bodyHz * k * 0.94, 0.25, 0.06)
  },
  'behind.bears': (given) => {
    const v = V.behind.bears, s = into(given, v.level)
    ring(s, 0, 'sine', v.thudHz * 1.6, v.thudHz, 1, 0.5)
    creak(s, 0.08, v.hz, v.bandHz, v.groans, v.seconds)
    for (let i = 0; i < v.rattles; i++) tick(s, 0.05 + 0.7 * s.rng() * s.rng(), v.rattleHz * (0.7 + 0.7 * s.rng()), 6, 0.16, 0.04)
  },
  'behind.off': (given) => {
    const v = V.behind.off, s = into(given, v.level)
    creak(s, 0, v.springHz, 380, 0.6, 0.4)
    ring(s, 0.3, 'triangle', v.ringHz, v.ringHz * 0.98, 0.35, v.seconds)
    step(s, v.padAt, v.padHz, v.dustHz, 1)
  },
  'behind.rain': (given) => {
    const v = V.behind.rain, s = into(given, v.level), [low, high] = v.dropHz as unknown as [number, number]
    air(s, 0, v.seconds, 'bandpass', v.hz, 0.6, v.body, 0.5, 0.7)
    for (let i = 0; i < v.drops; i++) { const at = 0.1 + s.rng() * (v.seconds - 0.4), hz = low + (high - low) * s.rng(); ring(s, at, 'sine', hz, hz * 1.5, 0.1 + 0.12 * s.rng(), 0.05) }
  },
  'behind.drop': (given) => {
    const v = V.behind.drop, s = into(given, v.level), [from, to] = v.hz as unknown as [number, number]
    tick(s, 0, 2400, 2, 0.4, 0.02)
    ring(s, 0.02, 'sine', from, to, 1, v.ringSeconds)
    ring(s, 0.05, 'sine', to * 0.8, to * 0.78, 0.18, v.tail)
  },
  'behind.leans': (given) => {
    const v = V.behind.leans, s = into(given, v.level)
    creak(s, 0, v.hz, v.bandHz, 1, v.seconds)
    creak(s, 0.25, [v.hz[0] * 2.7, v.hz[1] * 2.9], v.bandHz * 1.9, 0.35, v.seconds * 0.7)
    for (let i = 0; i < v.cracks; i++) tick(s, 0.2 + s.rng() * v.seconds * 0.7, v.crackHz * (0.8 + 0.6 * s.rng()), 3, 0.5, 0.05)
    air(s, 0.7, v.earthSeconds, 'highpass', v.earthHz, 0.7, v.earth, 0.3, 1.1)
  },
  'behind.stamps': (given) => {
    const v = V.behind.stamps, s = into(given, v.level)
    ring(s, 0, 'triangle', v.leverHz, v.leverHz * 0.6, 0.5, 0.08)
    ring(s, 0.05, 'sine', v.thudHz * 1.6, v.thudHz, 1, 0.12)
    tick(s, 0.05, v.clackHz, 2, 1, 0.04)
    v.bellHz.forEach((hz, i) => ring(s, v.bellAt, 'sine', hz, hz * 0.999, 0.34 / (i + 1), v.rings / (1 + 0.6 * i)))
    tick(s, 0.42, v.clackHz * 0.7, 2, 0.35, 0.05)
  },
  // ---- R418: from under a lid
  'lid.trot': (given) => {
    const v = V.lid.trot, s = into(given, v.level)
    for (const at of [0, v.apart + 0.03 * s.rng()]) { tick(s, at, v.hz * (0.8 + 0.4 * s.rng()), 1.4, 0.55, 0.05); ring(s, at, 'sine', v.padHz, v.padHz * 0.7, 0.5, 0.05) }
  },
  'lid.sniffs': (given) => {
    const v = V.lid.sniffs, s = into(given, v.level)
    for (const at of v.at) air(s, at, v.long, 'bandpass', v.hz * (0.92 + 0.16 * s.rng()), 1.6, 0.8, 0.03, 0.06)
    air(s, 0.72, 0.3, 'bandpass', v.outHz, 1.2, 0.5, 0.04, 0.2)
  },
  'lid.sneezes': (given) => {
    const v = V.lid.sneezes, s = into(given, v.level), [from, to] = v.hz as unknown as [number, number]
    air(s, 0, 0.1, 'bandpass', v.inHz, 1.4, 0.35, 0.07, 0.02)
    air(s, 0.12, v.seconds, 'bandpass', from, 0.9, 1, 0.005, 0.12)
    ring(s, 0.12, 'triangle', from * 0.5, to * 0.5, 0.45, v.seconds)
    for (let i = 0; i < v.shakes; i++) tick(s, 0.36 + i * 0.055, 1800, 1.5, 0.28, 0.03)
  },
  'lid.rolls': (given) => {
    const v = V.lid.rolls, s = into(given, v.level)
    air(s, 0, v.seconds, 'bandpass', v.hz, 0.7, 0.42, 0.4, v.seconds * 0.6)
    // Its bumps come farther and farther apart as it slows.
    for (let i = 0; i < v.bumps; i++) ring(s, v.seconds * (i / v.bumps) ** 1.9 * 0.96, 'sine', v.bumpHz * (0.9 + 0.3 * s.rng()), v.bumpHz * 0.7, 0.5 * (1 - 0.6 * (i / v.bumps)), 0.09)
  },
  'lid.touches': (given) => {
    const v = V.lid.touches, s = into(given, v.level), [from, to] = v.hz as unknown as [number, number]
    ring(s, 0, 'sine', from, to, 1, 0.16)
    ring(s, 0.01, 'triangle', v.ringHz, v.ringHz * 0.99, 0.22, v.seconds)
  },
  'over.answer': (given) => {
    const v = V.answers, voice = v.voices[((given.count ?? 1) - 1) % v.voices.length]!, s = into(given, v.level)
    called(s, voice, v.lowpassHz, 0)
  },
  // R377: on open ground, each a little higher or lower than the last.
  'far.call': (given) => {
    const v = V.far, { hz, rasp, seconds } = v.voices[((given.count ?? 1) - 1) % v.voices.length]!, s = into(given, v.level), k = 0.93 + 0.14 * s.rng()
    called(s, { hz: hz.map((x) => x * k), rasp, seconds: seconds * (0.9 + 0.25 * s.rng()) }, v.lowpassHz, 0)
  },
  'over.roof': (given) => {
    const v = V.answers.roof, s = into(given, v.level)
    step(buried(s, 300), 0, v.stepHz, 260, 1)
    called(s, v, v.lowpassHz, v.callAt)
    // What hangs in the room shakes with it.
    for (let at = v.callAt + 0.1; at < v.callAt + v.seconds * 0.8; at += 0.045 + 0.05 * s.rng()) tick(s, at, v.rattleHz * (0.8 + 0.4 * s.rng()), 7, 0.13, 0.03)
    air(buried(s, 900), v.breathAt, 1.5, 'bandpass', v.breathHz, 1.1, v.breath, 0.7, 0.5)
  },
  // ---- the small ones
  'hall.tap': (given) => {
    const v = V.small.tap, s = into(given, v.level)
    for (const at of v.at) if (s.rng() < 0.85) { tick(s, at, v.hz * (0.9 + 0.2 * s.rng()), 7, 0.9, v.seconds); ring(s, at, 'sine', 640, 560, 0.2, 0.05) }
  },
  'hall.peep': (given) => {
    const v = V.small.peep, s = into(given, v.level), rough = tremolo(s, 46, v.rasp, 1.2)
    rough.connect(s.out)
    for (const at of v.at) {
      const e = envelope(s.ctx), o = osc(s, 'triangle', v.hz[0], s.t + at, v.seconds + 0.05), [, top, end] = v.hz
      swell(e.gain, s.t + at, 0.7, 0.03, v.seconds, 0.09)
      o.frequency.linearRampToValueAtTime(top, s.t + at + v.seconds * 0.4)
      o.frequency.linearRampToValueAtTime(end, s.t + at + v.seconds)
      o.connect(e).connect(rough)
    }
  },
  'hall.hooks': (given) => {
    const v = V.small.hooks, s = into(given, v.level)
    creak(s, 0, v.creakHz, 760, 0.5, v.seconds)
    for (let i = 0; i < v.links; i++) tick(s, s.rng() * v.seconds, v.linkHz * (0.8 + 0.5 * s.rng()), 7, 0.4, 0.05)
  },
  'hall.wing': (given) => {
    const v = V.small.wing, s = into(given, v.level), flaps = tremolo(s, v.rate, 0.9, v.seconds)
    flaps.connect(s.out)
    air({ ...s, out: flaps }, 0, v.seconds, 'bandpass', v.hz, 0.8, 0.9, 0.08, 0.3)
  },
  // ---- R433: a feeding bottle
  'bottle.taken': (given) => {
    const v = V.bottle.taken, s = into(given, v.level)
    air(s, 0, 0.16, 'bandpass', v.scrapeHz, 1.6, v.scrape, 0.04, 0.08)
    v.at.forEach((at, i) => { const hz = v.glassHz[i]! * (0.97 + 0.06 * s.rng()); ring(s, at, 'sine', hz, hz * 0.995, 0.34 - 0.08 * i, v.rings); ring(s, at, 'triangle', hz * 1.52, hz * 1.51, 0.08, v.rings * 0.5); tick(s, at, 5200, 2, 0.2, 0.012) })
  },
  'bottle.down': (given) => {
    const v = V.bottle.down, s = into(given, v.level)
    ring(s, 0, 'sine', v.thudHz * 1.5, v.thudHz, 0.8, 0.09)
    tick(s, 0, 2600, 2, 0.5, 0.02)
    ring(s, 0.004, 'sine', v.glassHz, v.glassHz * 0.99, 0.3, v.rings)
  },
  'bottle.sucks': (given) => {
    const v = V.bottle.sucks, s = into(given, v.level), [from, to] = v.gulpHz as unknown as [number, number], [low, high] = v.bubbleHz as unknown as [number, number]
    for (const at of v.at) {
      const t = at + 0.03 * s.rng()
      air(s, t, 0.1, 'bandpass', v.clickHz * (0.85 + 0.3 * s.rng()), 2.2, 0.45, 0.07, 0.02)
      tick(s, t + 0.1, v.clickHz * 1.7, 3, 0.35, 0.02)
      ring(s, t + 0.13, 'sine', from, to, 0.55, v.gulps)
      ring(s, t + 0.17, 'sine', low * (0.9 + 0.3 * s.rng()), high, v.bubble, 0.07)
    }
  },
  'bottle.butts': (given) => {
    const v = V.bottle.butts, s = into(given, v.level)
    ring(s, 0, 'sine', v.thudHz * 1.7, v.thudHz, 1, 0.14)
    air(s, 0.03, v.seconds, 'bandpass', v.slapHz, 1.3, 0.5, 0.03, 0.18)
    tick(s, 0.05, 1500, 1.5, 0.3, 0.03)
  },
  'bottle.empty': (given) => {
    const v = V.bottle.empty, s = into(given, v.level), [low, high] = v.gurgleHz as unknown as [number, number]
    air(s, 0, v.seconds, 'bandpass', v.airHz, 1.8, 0.5, 0.08, 0.3).frequency.linearRampToValueAtTime(v.airHz * 1.7, s.t + v.seconds)
    for (let i = 0; i < v.gurgles; i++) ring(s, (i + 0.5 * s.rng()) * (v.seconds / v.gurgles), 'sine', low + 60 * s.rng(), high + 120 * s.rng(), 0.3, 0.08)
    tick(s, v.seconds + 0.12, v.smackHz, 2.2, 0.8, 0.03)
  },
  // ---- what gathers over each
  'over.herd': (given) => {
    const v = V.over.herd, s = buried(into(given, v.level))
    let at = 0
    for (let i = 0; i < v.steps; i++) { step(s, at, v.hz * (0.9 + 0.25 * s.rng()), v.dustHz, 0.6 + 0.4 * s.rng()); at += 0.16 + 0.42 * s.rng() }
  },
  'over.mother': (given) => {
    const v = V.over.mother, s = buried(into(given, v.level))
    for (const at of v.stepsAt) step(s, at, v.hz, 260, 1)
    const o = note(s, v.callAt, 'sawtooth', v.callHz[0], v.call, v.seconds - v.callAt, 0.5, 0.9)
    o.frequency.linearRampToValueAtTime(v.callHz[1], s.t + v.seconds)
    vibrato(s, o, 5.2, 28, v.seconds)
  },
  'over.looks': (given) => {
    const v = V.over.looks, s = into(given, v.level), low = buried(s)
    v.stepsAt.forEach((at, i) => step(low, at, v.hz, 280, 0.7 + 0.15 * i))
    // Down the shaft its breath comes clear.
    air(s, v.breathAt, 1, 'bandpass', v.breathHz, 1.1, v.breath * 0.7, 0.4, 0.4)
    air(s, v.breathAt + 1.15, 1, 'bandpass', v.breathHz * 0.72, 1.1, v.breath, 0.25, 0.6)
    for (let i = 0; i < 7; i++) tick(s, v.breathAt - 0.4 + s.rng() * 1.6, 2400 + 1400 * s.rng(), 5, 0.12, 0.03)
  },
  'over.pack': (given) => {
    const v = V.over.pack, s = buried(into(given, v.level), 900)
    for (let i = 0; i < v.taps; i++) { const at = s.rng() * (v.seconds - 0.2); ring(s, at, 'sine', v.hz * 0.6, v.hz * 0.4, 0.5, 0.09); tick(s, at, v.hz * 3, 2, 0.4, 0.04) }
    for (const at of v.yipsAt) { const o = note(s, at, 'triangle', v.yipHz[0], v.yip, 0.17, 0.02, 0.1); o.frequency.linearRampToValueAtTime(v.yipHz[1], s.t + at + 0.1) }
  },
  'over.wings': (given) => {
    const v = V.over.wings, s = buried(into(given, v.level), 1100)
    v.beatsAt.forEach((at, i) => air(s, at, 0.24, 'lowpass', v.hz * 2, 0.8, 1 - 0.2 * i, 0.05, 0.16))
    ring(s, v.landAt, 'sine', 95, 62, 0.7, 0.25)
    creak(s, v.landAt + 0.08, [v.scrapeHz * 0.18, v.scrapeHz * 0.13], v.scrapeHz, v.scrape, 0.6)
  },
  // ---- an area's own way down (R402)
  'way.hoist': (given) => {
    const v = V.ways.hoist, s = into(given, v.level)
    for (let i = 0; i < v.links; i++) tick(s, i * v.every, v.linkHz * (0.85 + 0.3 * s.rng()), 5, 0.6, 0.05)
    for (const at of v.slapAt) { ring(s, at, 'triangle', v.slapHz, v.slapHz * 0.7, 0.8, 0.16); tick(s, at, 620, 1.2, 0.7, 0.07) }
    creak(s, 0.1, v.groanHz, 520, 0.4, v.seconds - 0.3)
  },
  'way.brood': (given) => {
    const v = V.ways.brood, s = into(given, v.level)
    v.at.forEach((at, i) => { const [from, to] = v.hz[i]!, o = note(s, at, 'triangle', from, 0.5, v.long, 0.03, 0.12); o.frequency.linearRampToValueAtTime(to, s.t + at + v.long * 0.5); o.frequency.linearRampToValueAtTime(from * 0.92, s.t + at + v.long) })
    air(s, 0.2, v.seconds - 0.4, 'lowpass', v.breathHz, 0.8, v.breath, 1.1, 1.4)
  },
  'way.bells': (given) => {
    const v = V.ways.bells, s = into(given, v.level)
    v.at.forEach((at, i) => v.hz[i % v.hz.length]!.forEach((hz, k) => ring(s, at + 0.05 * s.rng(), 'sine', hz, hz * 0.998, (0.55 - 0.07 * i) / (k + 1), v.rings)))
    air(s, 0, v.seconds, 'bandpass', v.clothHz, 0.7, v.cloth, 0.7, 1.4)
  },
  'way.claw': (given) => {
    const v = V.ways.claw, s = into(given, v.level)
    ring(s, 0, 'triangle', v.hz, v.hz * 0.72, 0.9, 0.2)
    for (const at of v.taps) tick(s, at, v.tapHz * (0.85 + 0.3 * s.rng()), 4, 0.6, 0.03)
    air(s, 0.08, v.seconds - 0.1, 'highpass', v.dustHz, 0.7, v.dust, 0.04, 0.3)
  },
  'way.gust': (given) => {
    const v = V.ways.gust, s = into(given, v.level)
    air(s, 0, v.seconds, 'bandpass', v.hz, 0.6, 1, 0.9, 1.6)
    air(s, 0.2, v.seconds - 0.4, 'bandpass', v.highHz, 1.4, v.high, 1.1, 1.6)
    v.bellsAt.forEach((at, i) => { const [hz] = V.ways.bells.hz[i % 3]!; ring(s, at, 'sine', hz, hz * 0.998, v.bell, 0.9) })
  },
  'way.scream': (given) => {
    const v = V.ways.scream, s = into(given, v.level), rough = tremolo(s, v.rasp, 0.55, v.seconds)
    rough.connect(filter(s.ctx, 'bandpass', 1500, 0.6)).connect(s.out)
    for (const [k, parts] of [[1, 0.6], [1.5, 0.3]] as const) { const o = note({ ...s, out: rough }, 0, 'sawtooth', v.hz[0]! * k, parts, v.seconds, 0.04, 0.4); o.frequency.exponentialRampToValueAtTime(v.hz[1]! * k, s.t + v.seconds * 0.3); o.frequency.exponentialRampToValueAtTime(v.hz[2]! * k, s.t + v.seconds) }
    air(s, 0, v.seconds, 'highpass', 2600, 0.7, 0.25, 0.05, 0.5)
  },
  'way.beats': (given) => {
    const v = V.ways.beats, s = into(given, v.level)
    v.at.forEach((at, i) => { air(s, at, 0.22, 'lowpass', v.hz * 2, 0.8, 1 - 0.12 * i, 0.04, 0.15); tick(s, at + 0.03, 900, 1, 0.3, 0.06) })
  },
  'way.treads': (given) => {
    const v = V.ways.treads, s = into(given, v.level)
    step(s, 0, v.hz, v.dustHz, 1)
    creak(s, 0.06, v.creakHz, 480, 0.6, v.seconds - 0.2)
    air(s, 0.1, 0.9, 'highpass', 3000, 0.7, 0.14, 0.05, 0.6)
  },
  'way.straw': (given) => {
    const v = V.ways.straw, s = into(given, v.level)
    air(s, 0, v.seconds, 'bandpass', v.hz, 0.8, 0.5, 0.1, 0.25)
    for (let i = 0; i < v.ticks; i++) tick(s, s.rng() * v.seconds * 0.8, v.hz * (0.7 + 0.8 * s.rng()), 5, 0.35, 0.02)
  },
  // ---- R447: the terminal of a hall, and the horns of its sensor over the ground
  'wire.hum': (given) => {
    const v = V.wire.hum, s = into(given, v.level)
    v.hz.forEach((hz, i) => note(s, 0, i === 0 ? 'sawtooth' : 'sine', hz, v.parts[i]! * 0.4, v.seconds, 0.5, 0.5))
    note(s, 0, 'sine', v.whineHz, v.whine, v.seconds, 0.5, 0.5)
  },
  'wire.bell': (given) => {
    const v = V.wire.bell, s = into(given, v.level), dull = filter(s.ctx, 'lowpass', v.lowpassHz, 0.8), shakes = tremolo(s, v.beatHz, 0.95, v.seconds, 'square')
    dull.connect(s.out)
    shakes.connect(dull)
    v.hz.forEach((hz) => note(s, 0, 'triangle', hz, 0.5, v.seconds, 0.01, 0.12, shakes))
  },
  'wire.in': (given) => {
    const v = V.wire.in, s = into(given, v.level)
    air(s, 0, v.seconds, 'bandpass', v.clothHz, 0.7, 0.7, 0.12, 0.3)
    tick(s, v.knockAt, v.knockHz, 2, 0.6, 0.06)
    ring(s, v.knockAt, 'triangle', v.knockHz * 0.6, v.knockHz * 0.55, 0.3, 0.18)
  },
  'wire.feels': (given) => {
    const v = V.wire.feels, s = into(given, v.level)
    air(s, 0, v.seconds, 'bandpass', v.clothHz, 0.9, 0.35, 0.1, 0.25)
    // Nails over a ribbed hose.
    const from = 0.08 + 0.2 * s.rng()
    for (let i = 0; i < v.ribs; i++) tick(s, from + i * v.apart * (0.85 + 0.3 * s.rng()), v.ribHz * (0.9 + 0.2 * s.rng()), 6, 0.5, 0.016)
  },
  'wire.gives': (given) => {
    const v = V.wire.gives, s = into(given, v.level), n = Math.max(1, given.count ?? 1)
    creak(s, 0, v.groanHz, 620, 0.7, v.groanSeconds)
    for (let i = 0; i < 2 + n; i++) { const at = v.groanSeconds * 0.7 + i * (0.05 + 0.05 * s.rng()); tick(s, at, v.clipHz * (0.8 + 0.5 * s.rng()), 4, 0.9, 0.035); ring(s, at, 'triangle', v.ringHz * (0.9 + 0.2 * s.rng()), v.ringHz * 0.85, 0.2, 0.2) }
    crackles(s, v.groanSeconds * 0.8, 0.16 + 0.1 * n, 7 * n, v.spitHz, 0.6)
  },
  'wire.stings': (given) => {
    const v = V.wire.stings, s = into(given, v.level)
    tick(s, 0, 1300, 0.8, 1, 0.03)
    crackles(s, 0, v.seconds, 34, v.hz, 1)
    note(s, 0, 'sawtooth', 100, 0.35, 0.22, 0.004, 0.12)
    ring(s, v.knockAt, 'triangle', v.knockHz, v.knockHz * 0.8, 0.7, 0.16)
    tick(s, v.knockAt, v.knockHz * 4, 2, 0.6, 0.05)
  },
  'wire.spits': (given) => {
    const v = V.wire.spits, s = into(given, v.level)
    crackles(s, 0, 0.12 + 0.2 * s.rng(), 9, v.hz, 0.8)
    air(s, 0, v.seconds, 'highpass', v.wetHz, 0.7, 0.12, 0.1, 0.5)
    for (let i = 0; i < v.drops; i++) tick(s, 0.2 + s.rng() * (v.seconds - 0.3), v.dropHz * (0.8 + 0.6 * s.rng()), 9, 0.3, 0.03)
  },
  'wire.slides': (given) => {
    const v = V.wire.slides, s = into(given, v.level)
    air(s, 0, v.seconds, 'bandpass', v.clothHz, 0.8, 0.6, 0.06, 0.25)
    for (let i = 0; i < v.ribs; i++) tick(s, 0.05 + i * v.apart, v.ribHz * (0.9 + 0.2 * s.rng()), 6, 0.35, 0.016)
  },
  // The bundle tears, wire by wire and then all of it; it spits; the tube's note runs up and is gone, and so is the hum.
  'wire.out': (given) => {
    const v = V.wire.out, s = into(given, v.level)
    for (let i = 0; i < v.snaps; i++) { const at = v.tears * (i / v.snaps) ** 0.7; tick(s, at, v.snapHz * (0.7 + 0.8 * s.rng()), 3, 0.9, 0.03) }
    creak(s, 0, v.groanHz, 760, 0.7, v.tears)
    crackles(s, v.tears * 0.6, v.spits, 40, v.spitHz, 1)
    note(s, v.tears, 'sawtooth', 100, 0.3, 0.16, 0.004, 0.1)
    const tube = note(s, v.tears * 0.8, 'sine', v.tubeHz[0], 0.22, v.folds, 0.02, v.folds * 0.5)
    tube.frequency.exponentialRampToValueAtTime(v.tubeHz[1], s.t + v.tears * 0.8 + v.folds)
    const dies = note(s, 0, 'sawtooth', v.humHz, 0.3, v.tears + v.dies, 0.01, v.dies, filterTo(s, 420))
    dies.frequency.setValueAtTime(v.humHz, s.t + v.tears)
    dies.frequency.exponentialRampToValueAtTime(v.humHz * 0.4, s.t + v.tears + v.dies)
  },
  'wire.slat': (given) => {
    const v = V.wire.slat, s = into(given, v.level)
    creak(s, 0, v.springHz, 900, 0.5, 0.14)
    for (const at of v.at) { tick(s, at, v.clackHz * (0.9 + 0.2 * s.rng()), 3, 0.9, 0.03); ring(s, at, 'triangle', v.ringHz, v.ringHz * 0.96, 0.35, 0.25) }
  },
  'wire.relay': (given) => {
    const v = V.wire.relay, s = into(given, v.level)
    tick(s, 0, v.clickHz, 4, 0.8, 0.02)
    ring(s, 0.03, 'sine', v.thudHz * 1.5, v.thudHz, 1, 0.24)
    v.echoes.forEach((at, i) => ring(s, at, 'triangle', v.bodyHz, v.bodyHz * 0.9, 0.35 / (i + 1), 0.3))
  },
  // Over the ground, and through it: a drone nobody hears any more, a bark as the wires give, and the end of it.
  'mast.drone': (given) => {
    const v = V.mast.drone, s = into(given, v.level), low = filterTo(s, v.lowpassHz), beats = tremolo(s, v.beatHz, 0.35, v.seconds)
    beats.connect(low)
    v.hz.forEach((hz, i) => note(s, 0, 'sawtooth', hz, 0.5 / (i + 1), v.seconds, 0.9, 0.9, beats))
  },
  'mast.barks': (given) => {
    const v = V.mast.barks, s = into(given, v.level), horn = filterTo(s, v.lowpassHz)
    v.at.forEach(([at, seconds], k) => v.hz.forEach((hz, i) => {
      const o = note(s, at, 'sawtooth', hz * (k === 0 ? 1 : 0.94), 0.5 / (i + 1), seconds, 0.012, seconds * 0.4, horn)
      o.frequency.exponentialRampToValueAtTime(hz * 0.82, s.t + at + seconds)
    }))
    tick(s, 0, 1100, 1, 0.5, 0.05)
  },
  'mast.dies': (given) => {
    const v = V.mast.dies, s = into(given, v.level), horn = filterTo(s, v.lowpassHz)
    v.hz.forEach((hz, i) => { const o = note(s, 0, 'sawtooth', hz, 0.5 / (i + 1), v.seconds, 0.02, v.seconds * 0.75, horn); o.frequency.exponentialRampToValueAtTime(hz * v.sinks, s.t + v.seconds) })
  },
  // ---- in a tunnel
  'way.paces': (given) => { const v = V.way.paces; step(buried(into(given, v.level)), 0, v.hz, v.dustHz, 1) },
  'way.scurry': (given) => {
    const v = V.way.scurry, s = into(given, v.level)
    for (let i = 0; i < v.taps; i++) { const at = (i / v.taps) * v.seconds + 0.03 * s.rng(); tick(s, at, v.hz * (0.8 + 0.5 * s.rng()), 4, 0.7, 0.035); ring(s, at, 'triangle', v.ringHz, v.ringHz * 0.96, 0.1, 0.12) }
  },
  'way.knock': (given) => {
    const v = V.way.knock, s = into(given, v.level)
    for (const at of v.at) { v.hz.forEach((hz, i) => ring(s, at, 'triangle', hz, hz * 0.99, 0.6 / (i + 1), v.seconds)); tick(s, at, 1700, 1.5, 0.7, 0.03) }
  },
  // One, from farther down it: duller, and longer in dying away.
  'way.tap': (given) => {
    const v = V.way.knock, s = into(given, v.level * V.way.tap.level)
    v.hz.forEach((hz, i) => ring(s, 0, 'triangle', hz, hz * 0.985, 0.6 / (i * V.way.tap.dull + 1), V.way.tap.seconds))
    tick(s, 0, 900, 1.2, 0.4, 0.05)
  },
  'way.steam': (given) => {
    const v = V.way.steam, s = into(given, v.level)
    tick(s, 0, 700, 1.2, 1, 0.08)
    air(s, 0, v.seconds, 'highpass', v.hz, 0.7, 0.6, 0.03, 1.6)
    air(s, 0, v.seconds * 0.5, 'bandpass', v.shriekHz, 9, 0.9, 0.05, 1)
  },
  'way.speaker': (given) => {
    const v = V.way.speaker, s = into(given, v.level), speaker = filter(s.ctx, 'bandpass', v.speakerHz, 0.9)
    speaker.connect(s.out)
    const thin: Strike = { ...s, out: speaker }
    tick(thin, 0, v.clickHz, 2, 1, 0.05)
    note(thin, 0.02, 'sawtooth', 100, 0.12, v.seconds - 0.1, 0.05, 0.3)
    air(thin, 0.02, v.seconds - 0.1, 'highpass', 900, 0.7, 0.1, 0.05, 0.2)
    // The four notes the park shuts with, on a tape that drags.
    v.notes.forEach(([at, hz], i) => { const o = note(thin, at, 'triangle', hz, 0.7, v.long, 0.02, v.long * 0.7); vibrato(thin, o, 1.7, v.wowCents, v.long + at); o.frequency.linearRampToValueAtTime(hz * (1 - 0.02 * i), s.t + at + v.long) })
    // And somebody, or something, breathes in and does not say anything.
    air(thin, v.breathAt, 0.8, 'bandpass', 1500, 1, v.breath, 0.5, 0.2)
    tick(thin, v.seconds - 0.15, v.clickHz, 2, 0.8, 0.05)
  },
  'way.cart': (given) => {
    const v = V.way.cart, s = into(given, v.level)
    for (let at = 0.1; at < v.seconds - 0.2; at += v.everySeconds) creak(s, at, v.squeakHz, 1500, 0.4, 0.24)
    air(s, 0, v.seconds, 'lowpass', v.rollHz * 2, 1, v.roll, 0.5, 0.9)
    tick(s, v.seconds - 0.12, 420, 1.5, 0.8, 0.09)
  },
  'way.phone': (given) => {
    const v = V.way.phone, s = into(given, v.level)
    for (const [at, long] of v.rings) {
      const shakes = tremolo({ ...s, t: s.t + at }, v.beatHz, 0.95, long + 0.3, 'square')
      shakes.connect(s.out)
      v.hz.forEach((hz) => { note(s, at, 'triangle', hz, 0.4, long, 0.01, 0.06, shakes); note(s, at, 'sine', hz * 2.4, 0.12, long, 0.01, 0.06, shakes) })
      ring(s, at + long, 'triangle', v.hz[0], v.hz[0] * 0.995, 0.2, 0.5)
    }
  },
  'way.breath': (given) => {
    const v = V.way.breath, s = into(given, v.level), piece = filter(s.ctx, 'bandpass', v.lineHz, 0.6)
    piece.connect(s.out)
    const line: Strike = { ...s, out: piece }
    air(line, 0, v.seconds, 'highpass', 1800, 0.7, v.hiss, 0.1, 0.15)
    for (const [k, [at, seconds, level, from, to]] of [v.in, v.out].entries()) {
      // In through the mouth, quicker toward its end; out, let go at once and long in dying away.
      const f = air(line, at, seconds, 'bandpass', from, 1.1, level, k === 0 ? seconds * 0.7 : 0.09, k === 0 ? seconds * 0.2 : seconds * 0.8)
      f.frequency.setValueAtTime(from, s.t + at)
      f.frequency.linearRampToValueAtTime(to, s.t + at + seconds)
    }
  },
}
