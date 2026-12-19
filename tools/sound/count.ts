// Round six: the horn's count read back from a tape, as an ear with eyes shut would count it. Renders the night
// page's job rows (src/soundpage/night.ts `job:<packs>`, `job:letGo`) through the game's engine and finds, on the
// rendered sound alone, each horn blast (onsets in the horn's own band) and each answer (onsets in the hiss band
// after a blast), with the side each answer comes from. Prints one line a row.
//
//   node tools/sound/count.ts
import { JOB } from '../../src/core/data/breach.ts'
import { NIGHT_PROOF, VOICES } from '../../src/core/data/sound.ts'
import { bandPass } from './meter.ts'
import { withRenderer } from './renderer.ts'

const RATE = 44100
const STEP = 0.02

/** Loudness every STEP seconds, dB, of `data` through a band. */
function envelope(data: Float32Array, hz: number, q: number): number[] {
  const band = bandPass(data, RATE, hz, q)
  const n = Math.round(STEP * RATE)
  const out: number[] = []
  for (let i = 0; i + n <= band.length; i += n) {
    let e = 0
    for (let j = i; j < i + n; j++) e += band[j]! * band[j]!
    out.push(10 * Math.log10(e / n + 1e-12))
  }
  return out
}

/**
 * Onsets, with hysteresis: a sound starts where the envelope rises to within `withinDb` of its loudest (and to
 * at least `leastDb`), and has ended once it has stayed `restDb` under its loudest for `quietSeconds`.
 */
function onsets(env: readonly number[], from: number, withinDb: number, restDb: number, quietSeconds: number, leastDb = -Infinity): number[] {
  const peak = Math.max(leastDb + withinDb, ...env.slice(Math.round(from / STEP)))
  const found: number[] = []
  const need = Math.round(quietSeconds / STEP)
  let sounding = false
  let quiet = 0
  for (let i = Math.round(from / STEP); i < env.length; i++) {
    if (!sounding && env[i]! >= peak - withinDb) {
      found.push(i * STEP)
      sounding = true
      quiet = 0
    } else if (sounding) {
      quiet = env[i]! < peak - restDb ? quiet + 1 : 0
      if (quiet >= need) sounding = false
    }
  }
  return found
}

/** Left or right, by the energy of each ear in the hiss band over `seconds` from `t`. */
function side(left: Float32Array, right: Float32Array, t: number, seconds: number): string {
  const [a, b] = [Math.round(t * RATE), Math.round((t + seconds) * RATE)]
  const energy = (d: Float32Array): number => {
    const band = bandPass(d.subarray(a, b), RATE, 3500, 0.8)
    return band.reduce((s, x) => s + x * x, 0)
  }
  const db = 10 * Math.log10(energy(right) / energy(left))
  return db > 2 ? `right ${db.toFixed(1)} dB` : db < -2 ? `left ${(-db).toFixed(1)} dB` : `centre ${db.toFixed(1)} dB`
}

await withRenderer(async (render) => {
  const pulled = NIGHT_PROOF.startSeconds + JOB.pullSeconds
  for (const id of ['job:letGo', 'job:0', 'job:1', 'job:2', 'job:3']) {
    const { floats, rendered } = await render({ night: id, sampleRate: RATE, seed: 1 })
    const mono = floats[0]!.map((x, i) => (x + floats[1]![i]!) / 2)
    // The horn: its two tones (VOICES.jobHorn.hz) in a narrow band between them; a blast is ~1 s, so 1.5 s quiet between.
    const hz = Math.sqrt(VOICES.jobHorn.hz[0] * VOICES.jobHorn.hz[1])
    // The lever's motor sits ~9 dB under a blast in that band and stops as the lever lands, so blasts are read from there.
    const blasts = onsets(envelope(mono, hz, 4), pulled + 0.1, 5, 12, 0.6, -32)
    // The answers: hiss-band onsets that start after a blast's end and before the next blast.
    const hiss = envelope(mono, 3500, 0.8)
    const answers = blasts.flatMap((b) => onsets(hiss.slice(0, Math.round((b + JOB.callGapSeconds - 0.5) / STEP)), b + VOICES.jobHorn.blastSeconds, 6, 15, 0.3, -40).slice(0, 1))
    const played = rendered.played.filter((p) => p.key.startsWith('job.') || p.key.startsWith('relay.hold') || p.key === 'pack.answer').map((p) => `${p.key}@${p.t.toFixed(2)}`)
    console.log(
      `${id.padEnd(10)} blasts read back ${blasts.length} at ${blasts.map((t) => t.toFixed(2)).join(', ') || '-'}; answers ${answers.length}: ${answers.map((t) => `${t.toFixed(2)} s ${side(floats[0]!, floats[1]!, t, 0.6)}`).join('; ') || '-'}; clipped ${rendered.clipped}`,
    )
    console.log(`           engine played: ${played.join(' ')}`)
  }
})
