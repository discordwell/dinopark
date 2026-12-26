/**
 * Unit `shell`. The building blocks every sound is made of: oscillators, noise, filters and
 * envelopes on any BaseAudioContext, so the same code plays live in the game and renders offline in
 * the sound tool (tools/sound/render.ts). Nothing here keeps state but the shared noise.
 */
import { MIX } from '../../core/data/sound.ts'

/** Where a sound is made: its context, the node it plays into, when it starts and the dice it rolls. */
export interface Strike {
  readonly ctx: BaseAudioContext
  readonly out: AudioNode
  readonly t: number
  readonly rng: () => number
  /** A pitch bend in cents every oscillator of the sound follows (an animal hurt or dying), if any. */
  readonly bend?: AudioNode
  /** Round three: whose voice, 0 to 1 (a pack's own, scene.ts `voice`); its noises' bands follow it as `bend` moves the oscillators. */
  readonly who?: number
  /** Cents its own voice is bent by, high or deep as it was born (genes.ts voiceCents); already in `bend`, and its noises' bands follow. */
  readonly cents?: number
  /** Round three: what stirred the animal against you, for the warnings it gives (PACK_VOICE). */
  readonly stir?: 'found' | 'roused'
  /** Round four: how many (SoundCue.count): the packs a horn calls, the rounds a rack gives. */
  readonly count?: number
  /** R382: seconds a beat takes (SoundCue.beat). */
  readonly beat?: number
  /** Round four: how near, 1 within the near law's reach to 0 at its far end (the big one's call). */
  readonly near?: number
  /** Sound nine: a large animal stunned once walking home to rest, hurt (HeardAnimal.limping): its steps drag. */
  readonly limp?: boolean
}

/** A steady bend of so many cents, for every oscillator of a sound that starts at `t`. */
export function bentBy(ctx: BaseAudioContext, t: number, cents: number): AudioNode {
  const bend = new ConstantSourceNode(ctx, { offset: cents })
  bend.start(t)
  bend.stop(t + 4)
  return bend
}

/** A seeded random number generator (mulberry32): the same seed rolls the same sounds. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const between = (rng: () => number, [low, high]: readonly [number, number] | readonly number[]): number => (low ?? 0) + rng() * ((high ?? 0) - (low ?? 0))
export const pick = <T>(rng: () => number, items: readonly T[]): T => items[Math.floor(rng() * items.length)]!

const noises = new WeakMap<BaseAudioContext, AudioBuffer>()

/** One buffer of white noise per context, made once: every noise source loops over it from a random place. */
export function noiseBuffer(ctx: BaseAudioContext, rng: () => number): AudioBuffer {
  const made = noises.get(ctx)
  if (made) return made
  const length = Math.round(ctx.sampleRate * MIX.noiseSeconds)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = rng() * 2 - 1
  noises.set(ctx, buffer)
  return buffer
}

/** White noise from `t` for `seconds` (looped), started at a random place so two noises never match. */
export function noise(s: Strike, t: number, seconds: number): AudioBufferSourceNode {
  const buffer = noiseBuffer(s.ctx, s.rng)
  const source = new AudioBufferSourceNode(s.ctx, { buffer, loop: true })
  source.start(t, s.rng() * buffer.duration)
  source.stop(t + seconds)
  return source
}

export function osc(s: Strike, type: OscillatorType, hz: number, t: number, seconds: number): OscillatorNode {
  const o = new OscillatorNode(s.ctx, { type, frequency: hz })
  s.bend?.connect(o.detune)
  o.start(t)
  o.stop(t + seconds)
  return o
}

export const filter = (ctx: BaseAudioContext, type: BiquadFilterType, hz: number, Q = 0.707): BiquadFilterNode => new BiquadFilterNode(ctx, { type, frequency: hz, Q })

export const gain = (ctx: BaseAudioContext, value: number): GainNode => new GainNode(ctx, { gain: value })

/** A gain at silence, for an envelope (strike, swell) to shape: it passes nothing until shaped. */
export const envelope = (ctx: BaseAudioContext): GainNode => new GainNode(ctx, { gain: 0 })

/**
 * An envelope on a gain: up to `peak` in `attack`, then down exponentially to silence by `seconds`
 * after `t` (a struck or plucked shape). A `hold` keeps the peak first.
 *
 * Sound eleven: an `attack` under MIX.declick does not fall. Its fall is set from `t + attack`, inside the rise (which
 * lasts the declick), so the rise ends after it and the peak holds until the source stops: a burst as long as its source.
 * Most of the night's and the day's struck sounds were made and measured on that hold; mending it moved 42 of the night
 * table's 93 rows by a decibel or more through a laptop (the rifle 7.4 dB quieter, the breaker 9.9), so it waits for a
 * person's ears. A struck sound that must fall uses an attack of MIX.declick or more.
 */
export function strike(param: AudioParam, t: number, peak: number, attack: number, seconds: number, hold = 0): void {
  param.setValueAtTime(0, t)
  // Sound twelve: as meant (the proof page's switch, `struckAs`), the fall starts where the rise ends.
  const top = struck === 'meant' ? t + Math.max(attack, MIX.declick) : t + attack
  param.linearRampToValueAtTime(peak, t + Math.max(attack, MIX.declick))
  if (hold > 0) param.setValueAtTime(peak, top + hold)
  // setTargetAtTime reaches about 1% after 4.6 time constants.
  param.setTargetAtTime(0, top + hold, Math.max(MIX.declick, (seconds - (top - t) - hold) / 4.6))
}

/**
 * Sound twelve, step 3 (the owner's to choose by ear): struck sounds `now`, with the fault above, which the game plays; or
 * `meant`, mended and each cue's level made up (STRUCK_MEANT), which only the sounds page plays, behind its switch.
 */
export type Struck = 'now' | 'meant'
let struck: Struck = 'now'
/** The page's switch; the game never sets it. */
export function struckAs(as: Struck): void {
  struck = as
}
export const struckNow = (): Struck => struck

/** A swell: linear up to `peak` at `t + rise`, held to `t + seconds - fall`, down over `fall`. */
export function swell(param: AudioParam, t: number, peak: number, rise: number, seconds: number, fall: number): void {
  param.setValueAtTime(0, t)
  param.linearRampToValueAtTime(peak, t + Math.max(rise, MIX.declick))
  param.setValueAtTime(peak, t + Math.max(rise, seconds - fall))
  param.linearRampToValueAtTime(0, t + seconds)
}

/** A tremolo or rasp: the gain at `centre`, moved by `depth` of it at `hz`. Returns the gain to route through. */
export function tremolo(s: Strike, hz: number, depth: number, seconds: number, type: OscillatorType = 'sine'): GainNode {
  const g = gain(s.ctx, 1 - depth / 2)
  const lfo = osc(s, type, hz, s.t, seconds)
  const amount = gain(s.ctx, depth / 2)
  lfo.connect(amount).connect(g.gain)
  return g
}

/** A vibrato on an oscillator: its pitch moved by `cents` at `hz`. */
export function vibrato(s: Strike, target: OscillatorNode, hz: number, cents: number, seconds: number): void {
  const lfo = osc(s, 'sine', hz, s.t, seconds)
  const amount = gain(s.ctx, cents)
  lfo.connect(amount).connect(target.detune)
}

/** A gentle saturator: tanh, `drive` times, for a horn's or a growl's grit. */
export function shaper(ctx: BaseAudioContext, drive: number): WaveShaperNode {
  const n = 1024
  const curve = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1
    curve[i] = Math.tanh(x * drive) / Math.tanh(drive)
  }
  return new WaveShaperNode(ctx, { curve, oversample: '2x' })
}

/** Connects `from` into each of `into` in parallel and returns them; each feeds `out`. */
export function parallel(from: AudioNode, into: readonly AudioNode[], out: AudioNode): void {
  for (const node of into) from.connect(node).connect(out)
}

/**
 * A voice through formants: a buzzing source (a sawtooth at `hz`) through band-passes at `formants`,
 * summed into `out` through the returned gain. The source is returned too, for its pitch.
 */
export function formantVoice(s: Strike, hz: number, formants: readonly number[], Q: number, t: number, seconds: number, type: OscillatorType = 'sawtooth'): { readonly source: OscillatorNode; readonly level: GainNode } {
  const source = osc(s, type, hz, t, seconds)
  // Silent until the caller shapes `level` with an envelope.
  const level = envelope(s.ctx)
  formants.forEach((f, i) => source.connect(filter(s.ctx, 'bandpass', f, Q)).connect(gain(s.ctx, 1 / (i + 1))).connect(level))
  level.connect(s.out)
  return { source, level }
}
