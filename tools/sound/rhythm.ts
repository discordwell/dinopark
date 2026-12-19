// Sound eleven: a night row's rhythm read back from its tape, as an ear would hear its beats: each onset in a band, the
// gaps between them, and from which side each comes. For a limp (animal.limp:*), short-long gaps say "uneven".
//
//   node tools/sound/rhythm.ts <row id> <band Hz> [withinDb] [least gap, seconds: nearer onsets are one beat]
import { withRenderer } from './renderer.ts'
import { bandPass } from './meter.ts'
import { envelopeDb, onsets } from './onsets.ts'

const [id, hzArg, withinArg, gapArg] = process.argv.slice(2)
if (!id || !hzArg) throw new Error('node tools/sound/rhythm.ts <row id> <band Hz> [withinDb]')
const RATE = 44100
const STEP = 0.005
await withRenderer(async (render) => {
  const { floats } = await render({ night: id, sampleRate: RATE, seed: 1 })
  const mono = floats[0]!.map((x, i) => (x + floats[1]![i]!) / 2)
  const env = envelopeDb(mono, RATE, Number(hzArg), 1.5, STEP)
  const at = onsets(env, STEP, Number(withinArg ?? 24), 6, Number(gapArg ?? 0.06))
  // Which side each beat comes from, by each ear's energy in the band over its first 60 ms.
  const [left, right] = floats.map((d) => bandPass(d, RATE, Number(hzArg), 1.5))
  const side = (t: number): string => {
    const [a, b] = [Math.round(t * RATE), Math.round((t + 0.06) * RATE)]
    const e = (d: Float32Array): number => d.subarray(a, b).reduce((s, x) => s + x * x, 0)
    const db = 10 * Math.log10(e(right!) / e(left!))
    return db > 2 ? 'R' : db < -2 ? 'L' : 'C'
  }
  const gaps = at.slice(1).map((t, i) => t - at[i]!)
  console.log(`${id}: ${at.length} beats; at ${at.map((t) => `${t.toFixed(2)}${side(t)}`).join(' ')}`)
  console.log(`  gaps ${gaps.map((g) => g.toFixed(2)).join(' ')}`)
  const odd = gaps.filter((_, i) => i % 2 === 0)
  const even = gaps.filter((_, i) => i % 2 === 1)
  const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
  console.log(`  alternate gaps: ${mean(odd).toFixed(3)} s and ${mean(even).toFixed(3)} s (ratio ${(Math.max(mean(odd), mean(even)) / Math.min(mean(odd), mean(even))).toFixed(2)})`)
})
