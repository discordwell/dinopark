// Sound eleven, the second fight: can the followers be counted with eyes shut? Renders the night page's followers
// (src/soundpage/night.ts `pack.follow:3`, NIGHT_PROOF.followers) whole and each alone, and prints for each its side
// (dB right over left), its loudest moment through a laptop, when its chuckles come, and how many chuckles in the whole
// tape land within `PACK_FOLLOW` length of another's (heard as one).
//
//   node tools/sound/followers.ts
import { NIGHT_PROOF, PACK_FOLLOW } from '../../src/core/data/sound.ts'
import { NIGHT_SOUNDS } from '../../src/soundpage/night.ts'
import type { Timeline } from '../../src/soundpage/timeline.ts'
import { meter } from './meter.ts'
import { withRenderer } from './renderer.ts'

const RATE = 44100
const row = NIGHT_SOUNDS.find((r) => r.id === 'pack.follow:3')!
const whole = row.make()
const scene = whole.slices[0]!.scene
if (scene.kind !== 'night') throw new Error('the followers row is not a night')
await withRenderer(async (render) => {
  const all: number[] = []
  for (const [i, a] of scene.animals.entries()) {
    const alone: Timeline = { ...whole, slices: [{ ...whole.slices[0]!, scene: { ...scene, animals: [a] } }] }
    const { floats, rendered } = await render({ timeline: alone, sampleRate: RATE, seed: 1 })
    const m = meter(floats, RATE)
    const times = rendered.played.filter((p) => p.key === 'pack.follow').map((p) => p.t)
    all.push(...times)
    const [x, z, metres] = NIGHT_PROOF.followers[i]!
    console.log(`follower ${i + 1} at (${x}, ${z}), ${metres} m: side ${m.sideDb.toFixed(1)} dB, laptop loudest ${m.small.maxMomentary.toFixed(1)}, chuckles at ${times.map((t) => t.toFixed(1)).join(' ')}`)
  }
  // Together they take turns (follow.ts), so the whole tape's chuckles are read from its own log.
  const { floats, rendered } = await render({ timeline: whole, sampleRate: RATE, seed: 1 })
  all.splice(0, all.length, ...rendered.played.filter((p) => p.key === 'pack.follow').map((p) => p.t))
  const together = all.filter((t, i) => (i > 0 && t - all[i - 1]! < PACK_FOLLOW.purrSeconds) || (i + 1 < all.length && all[i + 1]! - t < PACK_FOLLOW.purrSeconds)).length
  console.log(`all three, ${NIGHT_PROOF.followSeconds} s: ${all.length} chuckles at ${all.map((t) => t.toFixed(1)).join(' ')}, ${together} of them within ${PACK_FOLLOW.purrSeconds} s of another; laptop loudest ${meter(floats, RATE).small.maxMomentary.toFixed(1)}`)
})
