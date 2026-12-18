// What a mix engineer reads off a meter, from the samples: length, sample peak, clipping, loudness
// over time (K-weighted as ITU-R BS.1770: LUFS, momentary 400 ms windows), the integrated loudness,
// where the energy sits by octave band, the attack, and which side it is on.

export interface Meter {
  readonly seconds: number
  readonly peakDb: number
  readonly clipped: number
  /** Gated integrated loudness, LUFS; -Infinity for silence. */
  readonly lufs: number
  /** The loudest 400 ms window, LUFS. */
  readonly maxMomentary: number
  /** Momentary loudness each `stepSeconds` (LUFS, -70 floor). */
  readonly momentary: readonly number[]
  readonly stepSeconds: number
  /** Share of the energy in each octave band, dB below the loudest band (centre Hz -> dB). */
  readonly bands: readonly (readonly [number, number])[]
  /** Seconds from the first sound (40 dB under the peak envelope) to within 3 dB of the peak. */
  readonly attack: number
  /** Seconds the sound lasts: from its first to its last 5 ms above 40 dB under the peak. */
  readonly sounding: number
  /** Right minus left, dB (positive: on the right). */
  readonly sideDb: number
  /** How rough it is: the share of its loudness that flutters at 20 to 80 Hz (a rasp, a rattle, a growl), 0 smooth. */
  readonly roughness: number
  /** The same loudness through a laptop's speakers (smallSpeaker): what is left when nothing under about 200 Hz is played. */
  readonly small: { readonly lufs: number; readonly maxMomentary: number; readonly momentary: readonly number[] }
}

const db = (x: number): number => (x > 0 ? 10 * Math.log10(x) : -Infinity)

/** An RBJ biquad, run in place over a copy. */
function biquad(data: Float32Array, b0: number, b1: number, b2: number, a0: number, a1: number, a2: number): Float32Array {
  const out = new Float32Array(data.length)
  let [x1, x2, y1, y2] = [0, 0, 0, 0]
  for (let i = 0; i < data.length; i++) {
    const x = data[i]!
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0
    out[i] = y
    ;[x2, x1, y2, y1] = [x1, x, y1, y]
  }
  return out
}

function highShelf(data: Float32Array, rate: number, hz: number, gainDb: number, q: number): Float32Array {
  const A = 10 ** (gainDb / 40)
  const w = (2 * Math.PI * hz) / rate
  const alpha = Math.sin(w) / (2 * q)
  const c = Math.cos(w)
  const r = 2 * Math.sqrt(A) * alpha
  return biquad(data, A * (A + 1 + (A - 1) * c + r), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - r), A + 1 - (A - 1) * c + r, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - r)
}
function highPass(data: Float32Array, rate: number, hz: number, q: number): Float32Array {
  const w = (2 * Math.PI * hz) / rate
  const alpha = Math.sin(w) / (2 * q)
  const c = Math.cos(w)
  return biquad(data, (1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + alpha, -2 * c, 1 - alpha)
}
export function bandPass(data: Float32Array, rate: number, hz: number, q: number): Float32Array {
  const w = (2 * Math.PI * hz) / rate
  const alpha = Math.sin(w) / (2 * q)
  const c = Math.cos(w)
  return biquad(data, alpha, 0, -alpha, 1 + alpha, -2 * c, 1 - alpha)
}

/** A one-pole low-pass: a gentle 6 dB an octave. */
function onePoleLow(data: Float32Array, rate: number, hz: number): Float32Array {
  const out = new Float32Array(data.length)
  const k = 1 - Math.exp((-2 * Math.PI * hz) / rate)
  let y = 0
  for (let i = 0; i < data.length; i++) out[i] = y += k * (data[i]! - y)
  return out
}

/**
 * A laptop's speakers, roughly: a fourth-order Butterworth high-pass at 200 Hz (two biquads), so a
 * 100 Hz thump is 24 dB down and 50 Hz is gone, and a gentle one-pole roll-off above 10 kHz.
 */
export const SMALL_SPEAKER = { highPassHz: 200, lowPassHz: 10000 } as const
export function smallSpeaker(data: Float32Array, rate: number): Float32Array {
  const hp = highPass(highPass(data, rate, SMALL_SPEAKER.highPassHz, 0.5412), rate, SMALL_SPEAKER.highPassHz, 1.3066)
  return onePoleLow(hp, rate, SMALL_SPEAKER.lowPassHz)
}

/** BS.1770's K-weighting: a +4 dB shelf above about 1.5 kHz and a high-pass at about 38 Hz. */
const kWeight = (data: Float32Array, rate: number): Float32Array => highPass(highShelf(data, rate, 1681.97, 3.99984, 0.7072), rate, 38.13, 0.5003)

const lufsOf = (ms: number): number => -0.691 + db(ms)

/** Momentary loudness, 400 ms windows every 100 ms summed over channels, and the gated integrated loudness (BS.1770). */
function loudness(channels: readonly Float32Array[], rate: number): { readonly blocks: number[]; readonly lufs: number; readonly maxMomentary: number } {
  const n = channels[0]!.length
  const weighted = channels.map((ch) => kWeight(ch, rate))
  const win = Math.round(0.4 * rate)
  const hop = Math.round(0.1 * rate)
  const blocks: number[] = []
  for (let start = 0; start + win <= n; start += hop) {
    let sum = 0
    for (const ch of weighted) {
      let s = 0
      for (let i = start; i < start + win; i++) s += ch[i]! * ch[i]!
      sum += s / win
    }
    blocks.push(sum)
  }
  const loud = blocks.filter((b) => lufsOf(b) > -70)
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
  const relative = lufsOf(mean(loud)) - 10
  const gated = loud.filter((b) => lufsOf(b) > relative)
  return { blocks, lufs: gated.length ? lufsOf(mean(gated)) : -Infinity, maxMomentary: blocks.reduce((a, b) => Math.max(a, lufsOf(b)), -Infinity) }
}

const BANDS = [63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]

export function meter(channels: readonly Float32Array[], rate: number, stepSeconds = 0.5): Meter {
  const n = channels[0]!.length
  let peak = 0
  let clipped = 0
  for (const ch of channels) for (let i = 0; i < n; i++) {
    const a = Math.abs(ch[i]!)
    if (a > peak) peak = a
    if (a >= 0.9999) clipped++
  }
  const { blocks, lufs, maxMomentary } = loudness(channels, rate)
  const small = loudness(channels.map((ch) => smallSpeaker(ch, rate)), rate)
  const per = Math.max(1, Math.round(stepSeconds / 0.1))
  const every = (bs: readonly number[]): number[] => {
    const out: number[] = []
    for (let i = 0; i < bs.length; i += per) out.push(Math.max(-70, lufsOf(bs.slice(i, i + per).reduce((a, b) => Math.max(a, b), 0))))
    return out
  }
  const momentary = every(blocks)
  // Bands on the mid (left plus right).
  const mid = new Float32Array(n)
  for (const ch of channels) for (let i = 0; i < n; i++) mid[i]! += ch[i]! / channels.length
  const energy = BANDS.filter((hz) => hz < rate / 2.2).map((hz) => {
    const f = bandPass(mid, rate, hz, 1.41)
    let s = 0
    for (let i = 0; i < n; i++) s += f[i]! * f[i]!
    return [hz, s] as const
  })
  const top = Math.max(...energy.map(([, s]) => s))
  const bands = energy.map(([hz, s]) => [hz, Math.round(10 * (db(s) - db(top))) / 10] as const)
  // The envelope in 5 ms steps, for the attack and how long it sounds.
  const step = Math.round(0.005 * rate)
  const env: number[] = []
  for (let start = 0; start < n; start += step) {
    let m = 0
    for (const ch of channels) for (let i = start; i < Math.min(n, start + step); i++) m = Math.max(m, Math.abs(ch[i]!))
    env.push(m)
  }
  const envPeak = env.reduce((a, b) => Math.max(a, b), 0)
  const first = env.findIndex((e) => e > envPeak / 100)
  const near = env.findIndex((e) => e > envPeak * 0.708)
  let last = first
  env.forEach((e, i) => {
    if (e > envPeak / 100) last = i
  })
  const rms = (ch: Float32Array) => {
    let s = 0
    for (let i = 0; i < n; i++) s += ch[i]! * ch[i]!
    return s / n
  }
  const sideDb = channels.length > 1 ? db(rms(channels[1]!)) - db(rms(channels[0]!)) : 0
  // Roughness: the loudness envelope in 1 ms steps, its flutter at about 40 Hz over its level, where it sounds.
  const ms = Math.round(rate / 1000)
  const fine = new Float32Array(Math.floor(n / ms))
  for (let k = 0; k < fine.length; k++) {
    let e = 0
    for (let i = k * ms; i < (k + 1) * ms; i++) e += mid[i]! * mid[i]!
    fine[k] = Math.sqrt(e / ms)
  }
  const finePeak = fine.reduce((a, b) => Math.max(a, b), 0)
  const flutter = bandPass(fine, 1000, 40, 0.6)
  let [fl, lv, count] = [0, 0, 0]
  for (let k = 0; k < fine.length; k++) {
    if (fine[k]! < finePeak / 30) continue
    fl += flutter[k]! * flutter[k]!
    lv += fine[k]!
    count++
  }
  const roughness = count ? Math.sqrt(fl / count) / (lv / count) : 0
  return {
    seconds: n / rate,
    peakDb: 20 * Math.log10(Math.max(peak, 1e-9)),
    clipped,
    lufs,
    maxMomentary,
    momentary,
    stepSeconds: per * 0.1,
    bands,
    attack: first >= 0 && near >= 0 ? ((near - first) * step) / rate : 0,
    sounding: first >= 0 ? ((last - first + 1) * step) / rate : 0,
    sideDb,
    roughness: Math.round(roughness * 100) / 100,
    small: { lufs: small.lufs, maxMomentary: small.maxMomentary, momentary: every(small.blocks) },
  }
}

/** One line a person can read: the numbers in order. */
export function meterLine(name: string, m: Meter): string {
  const f = (x: number, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '-inf')
  const band = m.bands.reduce((best, b) => (b[1] > best[1] ? b : best), m.bands[0] ?? [0, 0])
  const sides = m.sideDb > 3 ? 'right' : m.sideDb < -3 ? 'left' : 'centre'
  return `${name.padEnd(30)} len ${f(m.sounding, 2)}s  peak ${f(m.peakDb)} dBFS  ${f(m.lufs)} LUFS  max ${f(m.maxMomentary)}  small ${f(m.small.lufs)} max ${f(m.small.maxMomentary)}  attack ${(m.attack * 1000).toFixed(0)} ms  band ${band[0]} Hz  side ${f(m.sideDb)} dB (${sides})  rough ${m.roughness.toFixed(2)}${m.clipped ? `  CLIPPED ${m.clipped}` : ''}`
}

/** A 16-bit stereo WAV file of `channels`. */
export function wav(channels: readonly Int16Array[], rate: number): Buffer {
  const n = channels[0]!.length
  const c = channels.length
  const buffer = Buffer.alloc(44 + n * c * 2)
  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + n * c * 2, 4)
  buffer.write('WAVEfmt ', 8)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(c, 22)
  buffer.writeUInt32LE(rate, 24)
  buffer.writeUInt32LE(rate * c * 2, 28)
  buffer.writeUInt16LE(c * 2, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(n * c * 2, 40)
  for (let i = 0; i < n; i++) for (let ch = 0; ch < c; ch++) buffer.writeInt16LE(channels[ch]![i]!, 44 + (i * c + ch) * 2)
  return buffer
}
