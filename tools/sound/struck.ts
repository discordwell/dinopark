// Sound twelve, step 3: struck sounds as now (the synthesiser's fault, which the game plays) against as meant (synth.ts
// struckAs, each cue made up by STRUCK_MEANT.makeupDb). Renders every cue row of the night's and the day's tables both
// ways and prints, by cue, its loudest moment through a laptop now and as meant, and the make-up that would bring the
// meant one to now's level (rounded to 0.5 dB, none under 1 dB), as STRUCK_MEANT.makeupDb to copy in. Run it again
// after copying: every cue should then be within 1 dB.
//
//   node tools/sound/struck.ts [match]
import { STRUCK_MEANT } from '../../src/core/data/sound.ts'
import { DAY_SOUNDS } from '../../src/soundpage/day.ts'
import { NIGHT_SOUNDS } from '../../src/soundpage/night.ts'
import { readingOf } from './table.ts'
import { withRenderer } from './renderer.ts'

const RATE = 44100
const match = process.argv[2]
const isCue = (sound: string): boolean => sound !== 'held' && sound !== 'bed' && sound !== 'mask'
// One row a cue: the row named for it if there is one (its plain staging), else its first.
const rows = [...NIGHT_SOUNDS.map((r) => ({ half: 'night' as const, id: r.id, sound: r.sound })), ...DAY_SOUNDS.map((r) => ({ half: 'day' as const, id: r.id, sound: r.sound }))].filter((r) => isCue(r.sound) && (!match || r.id.includes(match)))
const byCue = new Map<string, (typeof rows)[number]>()
for (const r of rows) if (!byCue.has(r.sound) || r.id === r.sound) byCue.set(r.sound, r)
const makeup: Record<string, number> = {}
await withRenderer(async (render) => {
  for (const [sound, r] of [...byCue].sort(([a], [b]) => a.localeCompare(b))) {
    const spec = r.half === 'night' ? { night: r.id } : { day: r.id }
    // One after the other: the switch is the page's, so two renders at once would hear one way.
    const now = readingOf((await render({ ...spec, sampleRate: RATE, seed: 1, struck: 'now' })).floats, RATE)
    const meant = readingOf((await render({ ...spec, sampleRate: RATE, seed: 1, struck: 'meant' })).floats, RATE)
    const had = STRUCK_MEANT.makeupDb[sound] ?? 0
    const off = now!.laptop - meant!.laptop
    const want = Math.abs(had + off) < 1 ? 0 : Math.round((had + off) * 2) / 2
    if (want !== 0) makeup[sound] = want
    console.log(`${sound.padEnd(22)} ${r.id.padEnd(28)} laptop now ${now!.laptop.toFixed(1).padStart(6)}  meant ${meant!.laptop.toFixed(1).padStart(6)} (made up ${had.toFixed(1)})  length ${now!.length.toFixed(2)} -> ${meant!.length.toFixed(2)} s  peak ${now!.peakDb.toFixed(1)} -> ${meant!.peakDb.toFixed(1)}${Math.abs(off) >= 1 ? `  OFF ${off.toFixed(1)}` : ''}`)
  }
})
console.log(`\nmakeupDb: ${JSON.stringify(makeup)}`)
