// lane/no-screen (R239): the spoken lines as the game plays them (src/game/sound/speech.ts), measured, since no agent hears: each through its
// mouth over the night's bed: its loudest 400 ms against the bed's, on a laptop's speakers too, and written as a wav for a machine that
// can listen (a speech recogniser, to hold that the words survive the radio).
//
//   node tools/sound/speech.ts [outDir]
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { SoundCue } from '../../src/contract/view.ts'
import { LINES, secondsOf } from '../../src/core/data/speech.ts'
import type { SoundScene } from '../../src/game/sound/scene.ts'
import { EAR } from '../../src/soundpage/scenes.ts'
import type { Timeline } from '../../src/soundpage/timeline.ts'
import { bandPass, meter } from './meter.ts'
import { withRenderer } from './renderer.ts'

const RATE = 44100
const out = process.argv[2] === undefined ? null : resolve(process.argv[2])
if (out) mkdirSync(out, { recursive: true })
const scene: SoundScene = { kind: 'night', speaks: true, rain: true, player: { x: 0, z: 0 }, surface: 'paving', animals: [], hunterMetres: 60, visitorCenter: null }
const timeline = (cue: SoundCue | null, seconds: number): Timeline => ({ seconds, slices: [{ t: 0, scene, listener: EAR }], cues: cue === null ? [] : [{ t: 1, cue }] })
const placeOf = (line: string): SoundCue['at'] => (line.startsWith('radio.') ? { x: 0, y: 1, z: -6 } : line.startsWith('shout.') ? { x: 5, y: 1, z: -4 } : null)

/** The loudest 50 ms of a render in dB where small hard sounds live (1.8 kHz, wide): what a click has to stand over. */
function brief(channels: readonly Float32Array[]): number {
  const n = Math.round(0.05 * RATE)
  let most = 0
  for (const c of channels.map((ch) => bandPass(ch, RATE, 1800, 0.5))) {
    for (let from = 0; from + n <= c.length; from += n >> 1) {
      let e = 0
      for (let i = from; i < from + n; i++) e += c[i]! * c[i]!
      most = Math.max(most, e / n)
    }
  }
  return 10 * Math.log10(most + 1e-12)
}

function wav(channels: readonly Int16Array[]): Buffer {
  const n = channels[0]!.length
  const b = Buffer.alloc(44 + n * 4)
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22)
  b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40)
  for (let i = 0; i < n; i++) { b.writeInt16LE(channels[0]![i]!, 44 + i * 4); b.writeInt16LE((channels[1] ?? channels[0])![i]!, 46 + i * 4) }
  return b
}

await withRenderer(async (render) => {
  const cut = (f: readonly Float32Array[], from: number) => f.map((c) => c.subarray(Math.round(from * RATE)))
  const bed = await render({ timeline: timeline(null, 5), sampleRate: RATE, seed: 3 })
  const quiet = meter(cut(bed.floats, 1), RATE, 0.1)
  console.log(`the night's bed: ${quiet.maxMomentary.toFixed(1)} LUFS at its loudest, ${quiet.small.maxMomentary.toFixed(1)} on a laptop`)
  const quietBrief = brief(cut(bed.floats, 1))
  const others: SoundCue[] = [{ sound: 'revolver.shot', at: null, volume: 1 }, { sound: 'rifle.shot', at: null, volume: 1 }, { sound: 'pistol.shot', at: null, volume: 1 }, { sound: 'revolver.click', at: null, volume: 1 }, { sound: 'rifle.dry', at: null, volume: 1 }, { sound: 'revolver.cock', at: null, volume: 1 }, { sound: 'revolver.open', at: null, volume: 1 }, { sound: 'revolver.shut', at: null, volume: 1 }, { sound: 'revolver.round', at: null, volume: 1 }, { sound: 'revolver.cases', at: null, volume: 1, count: 6 }, { sound: 'rounds.take', at: null, volume: 1, count: 2 }, { sound: 'rounds.box', at: null, volume: 1 }, { sound: 'magazine.out', at: null, volume: 1 }, { sound: 'aid.lid', at: null, volume: 1 }, { sound: 'aid.wind', at: null, volume: 1 }, { sound: 'aid.tight', at: null, volume: 1 }, { sound: 'lever.stick', at: null, volume: 1 }, { sound: 'lever.give', at: null, volume: 1 }, { sound: 'step.walk', at: null, volume: 0.4 }, { sound: 'animal.hiss', at: { x: 0, y: 0, z: -12 }, volume: 1 }]
  for (const cue of others) {
    const r = await render({ timeline: timeline(cue, 6), sampleRate: RATE, seed: 3 })
    const m = meter(cut(r.floats, 0.9), RATE, 0.1)
    console.log(`${cue.sound.padEnd(16)} ${m.maxMomentary.toFixed(1)} LUFS (${(m.maxMomentary - quiet.maxMomentary).toFixed(1)} over the bed), laptop ${m.small.maxMomentary.toFixed(1)}, its loudest 50 ms ${(brief(cut(r.floats, 0.9)) - quietBrief).toFixed(1)} over, peak ${m.peakDb.toFixed(1)} dB${m.clipped > 0 ? `, ${m.clipped} CLIPPED` : ''}`)
    if (out) writeFileSync(join(out, `${cue.sound}.wav`), wav(r.ints))
  }
  for (const line of Object.keys(LINES)) {
    const r = await render({ timeline: timeline({ sound: 'voice.say', line, at: placeOf(line), volume: 1 }, secondsOf(line) + 2.2), sampleRate: RATE, seed: 3 })
    const m = meter(cut(r.floats, 0.9), RATE, 0.1)
    console.log(`${line.padEnd(16)} ${m.maxMomentary.toFixed(1)} LUFS (${(m.maxMomentary - quiet.maxMomentary).toFixed(1)} over the bed), laptop ${m.small.maxMomentary.toFixed(1)}${r.rendered.played.some((p) => p.key === `voice.say:${line}`) ? '' : ' NOT PLAYED'}`)
    if (out) writeFileSync(join(out, `${line}.wav`), wav(r.ints))
  }
})
