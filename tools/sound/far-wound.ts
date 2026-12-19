// Sound thirteen, step 3 (lane/pack 16:39Z through the hand at 60 m: "a faint hurt sound ... nothing that tells a wound
// from a miss or that the pair ran"): a far wound and its pair's flight, measured over the night's bed. Renders through the
// game's engine, each alone and the bed alone over the same seconds:
//   the wounded hunter's cry at 10 m and 60 m as it was (animal.hurt) and as it is now (pack.wound, PACK_WOUND);
//   the pair turned by the round, running straight away from 60 m for WOUND.runSeconds (the hurt one at its hurt pace on
//   its limp, its mate whole), as the scene hears them (fleeing, gait.ts).
// For each: its loudest 400 ms through a laptop, and how far it stands over the bed in any 400 ms by octave; for the
// flight, the feet heard of each runner.
//
//   node tools/sound/far-wound.ts
import type { SoundCue } from '../../src/contract/view.ts'
import { WOUND } from '../../src/core/data/animals.ts'
import { SPECIES } from '../../src/core/data/species.ts'
import type { HeardAnimal, SoundScene } from '../../src/game/sound/scene.ts'
import { EAR } from '../../src/soundpage/scenes.ts'
import type { Timeline } from '../../src/soundpage/timeline.ts'
import { OCTAVES } from './band.ts'
import { bandPass, meter, smallSpeaker } from './meter.ts'
import { withRenderer } from './renderer.ts'

const RATE = 44100
const settle = 6
const f = (x: number, d = 1): string => (Number.isFinite(x) ? x.toFixed(d) : '-inf')
const night = (animals: readonly HeardAnimal[], solo?: 'feeding'): SoundScene => ({ kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', hunterMetres: Infinity, visitorCenter: null, animals, ...(solo ? { solo } : {}) })
const raptor = (z: number, more: Partial<HeardAnimal> = {}): HeardAnimal => ({ at: { x: 0, z }, kind: 'velociraptor', hunts: true, key: 'actor:9', voice: 0.4, ...more })

/** A cue `metres` straight ahead of you, the raptor standing there. */
const cryAt = (sound: SoundCue['sound'], metres: number): Timeline => ({
  seconds: settle + 2.5,
  slices: [{ t: 0, scene: night([raptor(-metres)]), listener: EAR }],
  cues: [{ t: settle, cue: { sound, at: { x: 0, y: 0, z: -metres }, volume: 1 } }],
})
const bedOnly = (t: Timeline): Timeline => ({ ...t, cues: [] })
const quiet = (t: Timeline): Timeline => ({ ...t, slices: t.slices.map((s) => ({ ...s, scene: { ...(s.scene as Extract<SoundScene, { kind: 'night' }>), solo: 'feeding' } })) })

/** The pair turned at `from` metres, running straight away for WOUND.runSeconds. */
function flight(from: number, solo?: 'feeding'): Timeline {
  const pace = SPECIES.velociraptor.breach.speedWorld
  const step = 1 / 60
  const slices = Array.from({ length: Math.ceil((settle + WOUND.runSeconds + 1) / step) }, (_, i) => {
    const t = i * step
    const run = Math.max(0, Math.min(WOUND.runSeconds, t - settle))
    const running = t >= settle && t < settle + WOUND.runSeconds
    const animals = [
      { at: { x: -1, z: -(from + pace * WOUND.hurtPace * run) }, kind: 'velociraptor' as const, hunts: true, key: 'actor:1', voice: 0.4, limping: true as const, ...(running ? { fleeing: true as const } : {}) },
      { at: { x: 1.5, z: -(from + 1.5 + pace * run) }, kind: 'velociraptor' as const, hunts: true, key: 'actor:2', voice: 0.4, ...(running ? { fleeing: true as const } : {}) },
    ]
    return { t, scene: night(animals, solo), listener: EAR }
  })
  return { seconds: settle + WOUND.runSeconds + 1, slices: [slices[0]!, ...slices.slice(Math.round(settle / step) - 2)], cues: [] }
}

/** The most a part stands over the bed in any 400 ms (every 100 ms), dB. */
function windowsOver(part: Float32Array, bed: Float32Array): number {
  const win = Math.round(0.4 * RATE)
  const hop = Math.round(0.1 * RATE)
  const e = (x: Float32Array, a: number) => {
    let s = 0
    for (let i = a; i < a + win; i++) s += x[i]! * x[i]!
    return 10 * Math.log10(s / win + 1e-15)
  }
  let most = -Infinity
  for (let a = 0; a + win <= part.length; a += hop) most = Math.max(most, e(part, a) - e(bed, a))
  return most
}

await withRenderer(async (render) => {
  const run = async (t: Timeline) => render({ timeline: t, sampleRate: RATE, seed: 1 })
  const parts: { name: string; tape: Timeline; bed: Timeline; seconds: number }[] = [
    ...(['animal.hurt', 'pack.wound'] as const).flatMap((sound) => [10, 60].map((m) => ({ name: `${sound} @${m} m`, tape: quiet(cryAt(sound, m)), bed: bedOnly(cryAt(sound, m)), seconds: 1.5 }))),
    { name: 'the pair running from 60 m', tape: flight(60, 'feeding'), bed: { ...flight(60), slices: flight(60).slices.map((s) => ({ ...s, scene: night([]) })) }, seconds: WOUND.runSeconds + 0.5 },
  ]
  console.log(`| part | laptop loudest 400 ms | most over the bed by octave (${OCTAVES.join(' ')} Hz) dB | most over | laptop most over | feet heard |`)
  console.log('|---|---|---|---|---|---|')
  for (const p of parts) {
    const [mine, bed] = [await run(p.tape), await run(p.bed)]
    const cut = (ch: readonly Float32Array[]) => ch.map((c) => c.subarray(Math.round(settle * RATE), Math.round((settle + p.seconds) * RATE)))
    const [m, b] = [cut(mine.floats), cut(bed.floats)]
    const mono = (ch: readonly Float32Array[]) => Float32Array.from(ch[0]!, (x, i) => (x + ch[1]![i]!) / 2)
    const over = (a: Float32Array, z: Float32Array) => OCTAVES.map((hz) => windowsOver(bandPass(a, RATE, hz, Math.SQRT2), bandPass(z, RATE, hz, Math.SQRT2)))
    const lvl = over(mono(m), mono(b))
    const lap = over(smallSpeaker(mono(m), RATE), smallSpeaker(mono(b), RATE))
    const steps = mine.rendered.played.filter((x) => x.key.startsWith('animal.limp') || x.key === 'animal.flee:step')
    const feet = steps.length ? ['actor:1', 'actor:2'].map((who) => {
      const own = steps.filter((x) => x.who === who)
      return `${who === 'actor:1' ? 'the hurt one' : 'its mate'} ${own.length} (${[...new Set(own.map((x) => x.key))].join(', ')}), last at ${f(own.at(-1)?.metres ?? 0)} m`
    }).join('; ') : '-'
    console.log(`| ${p.name} | ${f(meter(m, RATE, 0.1).small.maxMomentary)} | ${lvl.map((x) => f(x, 0)).join(' ')} | ${f(Math.max(...lvl))} | ${f(Math.max(...lap))} | ${feet} |`)
  }
})
