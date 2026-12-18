// How much a long sound repeats itself, without ears: a render's loudness envelope (20 ms frames)
// against itself at every lag from a second to a minute.
//
//   node tools/sound/repeat.ts <file.wav>...
//
// For each file: the lag at which the envelope is most like itself (the sound's period, if it has
// one) and how alike (correlation, 1 is a loop); and the longest stretch that comes back exactly,
// every frame within 1 dB of the same frame a lag earlier, with the sound above its floor; and how much
// its loudness moves from second to second (a wall of sound hardly at all).
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'

export const FRAME_SECONDS = 0.02
const MATCH_DB = 1
const FLOOR_DB = -70

/** A 16-bit PCM WAV as one channel (the mean of its channels). */
export function readWav(file: string): { readonly data: Float32Array; readonly rate: number } {
  const b = readFileSync(file)
  const channels = b.readUInt16LE(22)
  const rate = b.readUInt32LE(24)
  let at = 12
  while (b.toString('ascii', at, at + 4) !== 'data') at += 8 + b.readUInt32LE(at + 4)
  const bytes = b.readUInt32LE(at + 4)
  const frames = bytes / 2 / channels
  const data = new Float32Array(frames)
  for (let i = 0; i < frames; i++) {
    let sum = 0
    for (let c = 0; c < channels; c++) sum += b.readInt16LE(at + 8 + (i * channels + c) * 2) / 32767
    data[i] = sum / channels
  }
  return { data, rate }
}

/** RMS level of each frame in dB, floored. */
export function envelope(data: Float32Array, rate: number): Float64Array {
  const n = Math.round(rate * FRAME_SECONDS)
  const out = new Float64Array(Math.floor(data.length / n))
  for (let f = 0; f < out.length; f++) {
    let e = 0
    for (let i = f * n; i < (f + 1) * n; i++) e += data[i]! * data[i]!
    out[f] = Math.max(FLOOR_DB, 10 * Math.log10(e / n + 1e-12))
  }
  return out
}

export interface Repeats {
  /** Seconds of the lag the envelope is most like itself at, and the correlation there. */
  readonly periodSeconds: number
  readonly correlation: number
  /** The longest run of frames matching the frames a lag earlier within 1 dB, in seconds, and at what lag. */
  readonly longestSeconds: number
  readonly longestLagSeconds: number
  /** How much its loudness moves: the 10th and 90th percentile of 1 s levels (dB), a flat wall near 0 apart. */
  readonly secondLow: number
  readonly secondHigh: number
}

export function repeats(env: Float64Array, fromSeconds = 1, toSeconds = 60): Repeats {
  const mean = env.reduce((a, b) => a + b, 0) / env.length
  const d = env.map((x) => x - mean)
  const lo = Math.round(fromSeconds / FRAME_SECONDS)
  const hi = Math.min(env.length - 1, Math.round(toSeconds / FRAME_SECONDS))
  let best = { lag: 0, r: -Infinity }
  let longest = { run: 0, lag: 0 }
  for (let lag = lo; lag <= hi; lag++) {
    let xy = 0
    let xx = 0
    let yy = 0
    let run = 0
    for (let i = lag; i < env.length; i++) {
      const a = d[i]!
      const b = d[i - lag]!
      xy += a * b
      xx += a * a
      yy += b * b
      const heard = env[i]! > FLOOR_DB + 1 && env[i - lag]! > FLOOR_DB + 1
      run = heard && Math.abs(env[i]! - env[i - lag]!) < MATCH_DB ? run + 1 : 0
      if (run > longest.run) longest = { run, lag }
    }
    const r = xy / Math.sqrt(xx * yy + 1e-12)
    if (r > best.r) best = { lag, r }
  }
  const per = Math.round(1 / FRAME_SECONDS)
  const seconds: number[] = []
  for (let i = 0; i + per <= env.length; i += per) {
    let e = 0
    for (let j = i; j < i + per; j++) e += 10 ** (env[j]! / 10)
    seconds.push(10 * Math.log10(e / per))
  }
  seconds.sort((a, b) => a - b)
  const q = (p: number) => seconds[Math.min(seconds.length - 1, Math.floor(p * seconds.length))] ?? FLOOR_DB
  return { periodSeconds: best.lag * FRAME_SECONDS, correlation: best.r, longestSeconds: longest.run * FRAME_SECONDS, longestLagSeconds: longest.lag * FRAME_SECONDS, secondLow: q(0.1), secondHigh: q(0.9) }
}

if (import.meta.main) {
  for (const file of process.argv.slice(2)) {
    const { data, rate } = readWav(file)
    const r = repeats(envelope(data, rate))
    console.log(`${basename(file).padEnd(28)} most alike at ${r.periodSeconds.toFixed(2)} s (r ${r.correlation.toFixed(2)}); longest exact repeat ${r.longestSeconds.toFixed(2)} s at a lag of ${r.longestLagSeconds.toFixed(2)} s; 1 s levels ${r.secondLow.toFixed(1)} to ${r.secondHigh.toFixed(1)} dB (10th-90th)`)
  }
}
