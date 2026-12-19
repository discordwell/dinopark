// Sound twelve, step 4: is the hurt heart heard on a laptop, and is it a drum on headphones? Renders the night page's
// `player.hurt:breath` (your breath and heart while hurt), finds each heartbeat by its thump (onsets at HURT.heart.hz,
// where nothing else of the row sounds), and prints, at each beat, how far the row rises over the 100 ms before it in two
// readings: full range (headphones) and through a laptop's speakers (meter.ts smallSpeaker: nothing under 200 Hz). A rise
// under 3 dB is not heard as a beat; a full-range rise far over the breath's own swing is a drum.
//
//   node tools/sound/heart.ts
import { HURT } from '../../src/core/data/sound.ts'
import { smallSpeaker } from './meter.ts'
import { envelopeDb, onsets } from './onsets.ts'
import { withRenderer } from './renderer.ts'
import { readingOf } from './table.ts'

const RATE = 44100
const STEP = 0.005
/** Loudness, dB, of `data` over [from, to) seconds. */
function db(data: Float32Array, from: number, to: number): number {
  let e = 0
  const [a, b] = [Math.max(0, Math.round(from * RATE)), Math.min(data.length, Math.round(to * RATE))]
  for (let i = a; i < b; i++) e += data[i]! * data[i]!
  return 10 * Math.log10(e / Math.max(1, b - a) + 1e-12)
}
const median = (xs: readonly number[]): number => xs.toSorted((a, b) => a - b)[Math.floor(xs.length / 2)] ?? NaN
await withRenderer(async (render) => {
  const { floats } = await render({ night: 'player.hurt:breath', sampleRate: RATE, seed: 1 })
  const mono = Float32Array.from(floats[0]!, (x, i) => (x + floats[1]![i]!) / 2)
  const beats = onsets(envelopeDb(mono, RATE, HURT.heart.hz, 1.5, STEP), STEP, 30, 6, 0.3).filter((t) => t > 0.3)
  // Between the beats: how much the row swings there by itself (the breath), the floor a beat must stand over.
  const between = beats.slice(1).map((t, i) => (t + beats[i]!) / 2)
  const laptop = smallSpeaker(mono, RATE)
  const rise = (d: Float32Array, at: readonly number[]) => at.map((t) => db(d, t, t + 0.08) - db(d, t - 0.1, t))
  const [full, small] = [rise(mono, beats), rise(laptop, beats)]
  const [fullOff, smallOff] = [rise(mono, between), rise(laptop, between)]
  const g = readingOf(floats, RATE)
  console.log(`player.hurt:breath: loudest ${g.max.toFixed(1)} LUFS, laptop ${g.laptop.toFixed(1)}; ${beats.length} beats found at ${beats.map((t) => t.toFixed(2)).join(' ')}`)
  console.log(`rise at a beat over the 100 ms before, median (least to most): headphones ${median(full).toFixed(1)} dB (${Math.min(...full).toFixed(1)} to ${Math.max(...full).toFixed(1)}), laptop ${median(small).toFixed(1)} dB (${Math.min(...small).toFixed(1)} to ${Math.max(...small).toFixed(1)}); laptop beats over 3 dB: ${small.filter((x) => x >= 3).length} of ${small.length}`)
  console.log(`between beats (the breath alone): headphones ${median(fullOff).toFixed(1)} dB, laptop ${median(smallOff).toFixed(1)} dB; a beat stands out by headphones ${(median(full) - median(fullOff)).toFixed(1)} dB, laptop ${(median(small) - median(smallOff)).toFixed(1)} dB`)
})
