/**
 * Unit `soundpage`. A sound's picture: time across, frequency up on a log axis, loudness as colour.
 * Pure, so the sound tool (tools/sound/table.ts, PNG files) and the test page (a canvas) draw the same.
 */
import { NIGHT_PROOF } from '../core/data/sound.ts'

export interface Picture {
  readonly width: number
  readonly height: number
  /** RGB, row by row from the top (the highest frequency). */
  readonly rgb: Uint8ClampedArray
}

/** In-place radix-2 FFT of `re`, `im` (length a power of two). */
function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j]!, re[i]!]
      ;[im[i], im[j]] = [im[j]!, im[i]!]
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < len / 2; k++) {
        const [c, s] = [Math.cos(a * k), Math.sin(a * k)]
        const [xr, xi] = [re[i + k + len / 2]!, im[i + k + len / 2]!]
        const [tr, ti] = [xr * c - xi * s, xr * s + xi * c]
        re[i + k + len / 2] = re[i + k]! - tr
        im[i + k + len / 2] = im[i + k]! - ti
        re[i + k] = re[i + k]! + tr
        im[i + k] = im[i + k]! + ti
      }
    }
  }
}

/** Dark blue through red to pale yellow: quiet to loud. */
function colour(share: number): [number, number, number] {
  const stops: readonly [number, number, number][] = [[8, 8, 24], [40, 20, 90], [150, 30, 90], [230, 90, 40], [250, 200, 80], [255, 250, 210]]
  const x = Math.max(0, Math.min(1, share)) * (stops.length - 1)
  const i = Math.min(stops.length - 2, Math.floor(x))
  const f = x - i
  const [a, b] = [stops[i]!, stops[i + 1]!]
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]
}

/** The picture of `mono` at `rate`: 0 dB at the colour's top is full scale. */
export function spectrogram(mono: Float32Array, rate: number): Picture {
  const P = NIGHT_PROOF.picture
  const frames = Math.max(1, Math.floor((mono.length - P.fft) / P.hop) + 1)
  const width = Math.max(1, Math.min(P.maxWidth, Math.round((mono.length / rate) * P.pxPerSecond)))
  const height = P.height
  const window = Float64Array.from({ length: P.fft }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (P.fft - 1)))
  const norm = P.fft / 4
  // The bins each row of the picture covers, on a log axis.
  const binOf = (hz: number): number => Math.max(1, Math.min(P.fft / 2 - 1, Math.round((hz / rate) * P.fft)))
  const rows = Array.from({ length: height }, (_, y) => {
    const top = P.lowHz * (P.highHz / P.lowHz) ** ((height - y) / height)
    const bottom = P.lowHz * (P.highHz / P.lowHz) ** ((height - y - 1) / height)
    return [binOf(bottom), Math.max(binOf(bottom), binOf(top))] as const
  })
  const levels = new Float64Array(frames * height)
  const re = new Float64Array(P.fft)
  const im = new Float64Array(P.fft)
  for (let f = 0; f < frames; f++) {
    for (let i = 0; i < P.fft; i++) {
      re[i] = (mono[f * P.hop + i] ?? 0) * window[i]!
      im[i] = 0
    }
    fft(re, im)
    rows.forEach(([lo, hi], y) => {
      let m = 0
      for (let k = lo; k <= hi; k++) m = Math.max(m, (re[k]! * re[k]! + im[k]! * im[k]!) / (norm * norm))
      levels[f * height + y] = 10 * Math.log10(m + 1e-20)
    })
  }
  const rgb = new Uint8ClampedArray(width * height * 3)
  for (let x = 0; x < width; x++) {
    const f = Math.min(frames - 1, Math.floor((x / width) * frames))
    for (let y = 0; y < height; y++) {
      const [r, g, b] = colour(1 + levels[f * height + y]! / P.rangeDb)
      const o = (y * width + x) * 3
      rgb[o] = r
      rgb[o + 1] = g
      rgb[o + 2] = b
    }
  }
  return { width, height, rgb }
}
