// Sound eleven: onsets read off a tape, for the tools that count by ear (rack-count.ts, rhythm.ts).
import { bandPass } from './meter.ts'

/** Loudness every `step` seconds through a band at `hz`, `q`, dB. */
export function envelopeDb(data: Float32Array, rate: number, hz: number, q: number, step: number): number[] {
  const band = bandPass(data, rate, hz, q)
  const n = Math.round(step * rate)
  const out: number[] = []
  for (let i = 0; i + n <= band.length; i += n) {
    let e = 0
    for (let j = i; j < i + n; j++) e += band[j]! * band[j]!
    out.push(10 * Math.log10(e / n + 1e-12))
  }
  return out
}

/**
 * Rises of `riseDb` within three steps that reach within `withinDb` of the loudest, at least `gapSeconds` apart; with
 * `ringSteps`, only those still within 12 dB that many steps on (a struck round rings, a click does not). Seconds.
 */
export function onsets(env: readonly number[], step: number, withinDb: number, riseDb: number, gapSeconds: number, ringSteps = 0): number[] {
  const peak = Math.max(...env)
  const found: number[] = []
  for (let i = 3; i < env.length; i++) {
    if (env[i]! < peak - withinDb) continue
    if (env[i]! - Math.min(env[i - 1]!, env[i - 2]!, env[i - 3]!) < riseDb) continue
    if (ringSteps > 0 && (env[i + ringSteps] ?? -Infinity) < env[i]! - 12) continue
    if (found.length && i * step - found[found.length - 1]! < gapSeconds) continue
    found.push(i * step)
  }
  return found
}
