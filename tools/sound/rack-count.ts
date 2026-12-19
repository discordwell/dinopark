// Sound eleven: the rack's rounds counted back from a tape, as an ear with eyes shut would count them. Renders
// `rack.take` with each count (VOICES.rackTake) through the game's engine, finds each round on the sound alone (onsets
// in the brass's band), and prints how many it heard, when, and how long the whole lasts; and the empty rack's length.
//
//   node tools/sound/rack-count.ts
import { NIGHT_PROOF, VOICES } from '../../src/core/data/sound.ts'
import type { SoundCue } from '../../src/contract/view.ts'
import type { Timeline } from '../../src/soundpage/timeline.ts'
import { EAR } from '../../src/soundpage/scenes.ts'
import { bandPass } from './meter.ts'
import { withRenderer } from './renderer.ts'

const RATE = 44100
const STEP = 0.01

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

/** Rises of `riseDb` within 30 ms that reach within `withinDb` of the loudest and still ring 50 ms on (a click does not): each a struck round. */
function onsets(env: readonly number[], withinDb: number, riseDb: number): number[] {
  const peak = Math.max(...env)
  const found: number[] = []
  for (let i = 3; i < env.length; i++) {
    if (env[i]! < peak - withinDb) continue
    if (env[i]! - Math.min(env[i - 1]!, env[i - 2]!, env[i - 3]!) < riseDb) continue
    if ((env[i + 4] ?? -Infinity) < env[i]! - 12) continue
    if (found.length && i * STEP - found[found.length - 1]! < 0.08) continue
    found.push(i * STEP)
  }
  return found
}

const tape = (cue: SoundCue): Timeline => ({ seconds: 5, slices: [{ t: 0, scene: { kind: 'quiet', space: 'night', animals: [] }, listener: EAR }], cues: [{ t: NIGHT_PROOF.startSeconds, cue }] })
const length = (env: readonly number[]): number => {
  const peak = Math.max(...env)
  const on = env.map((e, i) => [e, i] as const).filter(([e]) => e > peak - 40)
  return (on[on.length - 1]![1] - on[0]![1]) * STEP
}

await withRenderer(async (render) => {
  const brass = Math.sqrt(VOICES.rackTake.hz[0] * VOICES.rackTake.hz[2])
  for (const count of [0, 1, 2, 3, 4, 6, 8, 12]) {
    const { floats } = await render({ timeline: tape({ sound: 'rack.take', at: null, volume: 1, count }), sampleRate: RATE, seed: 1 })
    const mono = floats[0]!.map((x, i) => (x + floats[1]![i]!) / 2)
    // Onsets in the brass band, the locker's knock and the bolt's clicks among them; the bolt is its own sound, low and after
    // the last round (VOICES.rackTake.boltAfter), so what rings in the brass band from the first round to the bolt is counted.
    const R = VOICES.rackTake
    const bolt = R.firstAt + (Math.min(count, R.most) - 1) * R.everySeconds + R.boltAfter
    const heard = onsets(envelope(mono, brass, 2.5), 20, 8).map((t) => t - NIGHT_PROOF.startSeconds)
    const rounds = heard.filter((t) => t > R.firstAt - 0.05 && t < bolt - 0.05)
    console.log(`rack.take:${String(count).padEnd(3)} rounds heard ${String(rounds.length).padEnd(3)} at ${rounds.map((t) => t.toFixed(2)).join(' ') || '-'}; brass-band onsets in all ${heard.length}; whole ${length(envelope(mono, 1000, 0.3)).toFixed(2)} s`)
  }
  const { floats } = await render({ timeline: tape({ sound: 'rack.empty', at: null, volume: 1 }), sampleRate: RATE, seed: 1 })
  const mono = floats[0]!.map((x, i) => (x + floats[1]![i]!) / 2)
  console.log(`rack.empty    rounds heard ${onsets(envelope(mono, brass, 2.5), 20, 8).length}; whole ${length(envelope(mono, 1000, 0.3)).toFixed(2)} s`)
})
