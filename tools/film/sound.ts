// The sound of a take: node tools/film/sound.ts <tape.json> <out dir> <from-to,from-to,...>   (ticks)
// Each stretch is rendered offline by the game's own engine (tools/sound/renderer.ts) from what the page gave it each
// frame, with four seconds before it so that what was already sounding is sounding; those are cut off again.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { wav } from '../sound/meter.ts'
import { withRenderer } from '../sound/renderer.ts'
const [tapeFile, out, ranges] = process.argv.slice(2) as [string, string, string]
mkdirSync(out, { recursive: true })
const tape = JSON.parse(readFileSync(tapeFile, 'utf8')) as { t: number; scene: any; listener: any; cues: any[] }[]
const RATE = 48000, LEAD = 4
await withRenderer(async (render) => {
  for (const r of ranges.split(',')) {
    const [a, b] = r.split('-').map(Number) as [number, number]
    const from = Math.max(0, a / 30 - LEAD), lead = a / 30 - from, seconds = b / 30 - from + 0.4
    const part = tape.filter((x) => x.t >= from - 0.02 && x.t <= b / 30 + 0.4)
    const timeline = { seconds, slices: part.filter((_, i) => i % 2 === 0).map((x) => ({ t: Math.max(0, x.t - from), scene: x.scene, listener: x.listener })), cues: part.flatMap((x) => x.cues.map((cue) => ({ t: Math.max(0, x.t - from), cue }))) }
    const began = performance.now()
    const { ints } = await render({ timeline, sampleRate: RATE, seed: 7 } as never)
    writeFileSync(join(out, `${a}-${b}.wav`), wav(ints.map((ch) => ch.slice(Math.round(lead * RATE), Math.round((b / 30 - from) * RATE))) as never, RATE))
    console.log(r, `${part.length} frames, ${timeline.cues.length} cues, ${((performance.now() - began) / 1000).toFixed(0)} s`)
  }
})
