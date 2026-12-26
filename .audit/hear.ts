// the evening's sound by its parts and its numbers: node .audit/hear.ts TAPE OUT FROM-TO   (ticks)
// Rendered by the game's own engine: all of it, and each part alone (the music box, the zoo's own tune, the rockets, the animals, the ground of it),
// each with its loudness every half second and its picture (frequency up, time across).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { meter, wav } from '../tools/sound/meter.ts'
import { png } from '../tools/sound/png.ts'
import { withRenderer } from '../tools/sound/renderer.ts'
import { spectrogram } from '../src/soundpage/spectrogram.ts'

const [, , file = '', out = 'shots/hear', range = '0-300', only = ''] = process.argv
mkdirSync(out, { recursive: true })
type Cue = { sound: string }
const tape = JSON.parse(readFileSync(file, 'utf8')) as { t: number; scene: Record<string, unknown>; listener: unknown; cues: Cue[] }[]
const [a, b] = range.split('-').map(Number) as [number, number], RATE = 48000, LEAD = 4, from = Math.max(0, a / 30 - LEAD), lead = a / 30 - from, seconds = b / 30 - from + 0.4
const part = tape.filter((x) => x.t >= from - 0.02 && x.t <= b / 30 + 0.4)
const PARTS: Record<string, { cue: (c: Cue) => boolean; scene: (s: Record<string, unknown>) => Record<string, unknown> }> = {
  all: { cue: () => true, scene: (s) => s },
  box: { cue: (c) => /^line\.tune|^evening\./.test(c.sound), scene: () => ({ kind: 'quiet' }) },
  rockets: { cue: (c) => c.sound.startsWith('sky.'), scene: () => ({ kind: 'quiet' }) },
  animals: { cue: (c) => c.sound.startsWith('animal.'), scene: () => ({ kind: 'quiet' }) },
  others: { cue: (c) => !/^(line\.tune|sky\.|animal\.|evening\.)/.test(c.sound), scene: () => ({ kind: 'quiet' }) },
  tune: { cue: () => false, scene: (s) => (s.kind === 'day' ? { ...s, solo: 'tune' } : { kind: 'quiet' }) },
  ground: { cue: () => false, scene: (s) => (s.kind === 'day' ? { ...s, tune: false } : s) },
}
await withRenderer(async (render) => {
  const rows: Record<string, readonly number[]> = {}
  for (const [name, p] of Object.entries(PARTS)) {
    if (only && !only.split(',').includes(name)) continue
    const timeline = { seconds, slices: part.filter((_, i) => i % 2 === 0).map((x) => ({ t: Math.max(0, x.t - from), scene: p.scene(x.scene), listener: x.listener })), cues: part.flatMap((x) => x.cues.filter(p.cue).map((cue) => ({ t: Math.max(0, x.t - from), cue }))) }
    const { ints } = await render({ timeline, sampleRate: RATE, seed: 7 } as never), cut = ints.map((ch) => ch.slice(Math.round(lead * RATE), Math.round((b / 30 - from) * RATE)))
    writeFileSync(join(out, `${name}.wav`), wav(cut as never, RATE))
    const floats = cut.map((ch) => Float32Array.from(ch, (x) => x / 32767)), m = meter(floats as never, RATE)
    rows[name] = m.momentary
    console.log(`${name}: ${m.lufs.toFixed(1)} LUFS, loudest ${m.maxMomentary.toFixed(1)}, peak ${m.peakDb.toFixed(1)} dB, clipped ${m.clipped}; on a laptop ${m.small.lufs.toFixed(1)}; a step ${m.stepSeconds} s`)
    if (name === 'all') writeFileSync(join(out, 'all.png'), png(spectrogram(floats[0]!, RATE)))
  }
  writeFileSync(join(out, 'loud.json'), JSON.stringify(rows))
  const names = Object.keys(rows), step = 1
  console.log(`second ${names.join(' ')}`)
  for (let i = 0; i < (rows[names[0]!]?.length ?? 0); i += step) console.log(`${(i * 0.5).toFixed(1)} ${names.map((n) => Math.max(...rows[n]!.slice(i, i + step)).toFixed(0)).join(' ')}`)
})
