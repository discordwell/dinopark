// Sound nine, step 4 (the brief: the rotor "is clear of the bed for its first fifteen seconds"; round eight: "For its
// first 15 s at 120 m the way out sits about 8 dB under the bed's loudest moments"): the way out's rows rendered (each
// from the shelter's distance, flying in on the line beyond the shelter, the farthest it can start), its loudness every
// second of its first NIGHT_PROOF.wayOutSeconds through a laptop's speakers, against the night bed's loudest 400 ms
// (docs/proof/sound/night.json `bed:night`, laptop).
//
//   node tools/sound/way-out.ts
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { meter } from './meter.ts'
import { root, withRenderer } from './renderer.ts'
import { NIGHT_SOUNDS } from '../../src/soundpage/night.ts'

const RATE = 44100
const bed = (JSON.parse(readFileSync(join(root, 'docs/proof/sound/night.json'), 'utf8')) as { id: string; reading: { laptop: number } }[]).find((r) => r.id === 'bed:night')!.reading.laptop
await withRenderer(async (render) => {
  for (const row of NIGHT_SOUNDS.filter((r) => r.id.startsWith('way.out'))) {
    const { floats } = await render({ night: row.id, sampleRate: RATE, seed: 1 })
    const m = meter(floats, RATE, 1)
    // From where it comes in (its first second is its fade in, WAY_OUT_SOUND.inSeconds).
    const each = m.small.momentary.slice(1)
    const least = Math.min(...each)
    console.log(`${row.id.padEnd(16)} laptop each second ${each.map((x) => x.toFixed(1)).join(' ')}; quietest ${least.toFixed(1)}, ${(least - bed).toFixed(1)} dB against the bed's loudest (${bed.toFixed(1)})`)
  }
})
