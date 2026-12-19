// Sound eight, step 1 (stranger P: "relay.hold:caught and job.horn:0 play at each relay but I never heard a horn or
// anything that sounded caught; radio.rollCall at the door carried no words I could hear"): what a relay says, measured
// as it plays there. Each part of a job (the hold, the job done, the horn's blast) and the roll call at the door is
// rendered twice through the game's engine: alone (the night's space, no bed) and as the bed alone over the same
// seconds, both after the bed has risen (`settle`). For each part it prints its length, its loudest 400 ms, the octave
// its energy sits in, and how far it stands over the bed in each octave: as it is and through a laptop's speakers. And
// the nearest animal sound to it in colour + shape (the night table's distances), so a part a first-timer could take
// for an animal shows.
//
//   node tools/sound/relay.ts
import { job, NIGHT_SOUNDS } from '../../src/soundpage/night.ts'
import { EAR } from '../../src/soundpage/scenes.ts'
import type { Timeline } from '../../src/soundpage/timeline.ts'
import type { SoundCue } from '../../src/contract/view.ts'
import type { SoundScene } from '../../src/game/sound/scene.ts'
import { JOB } from '../../src/core/data/breach.ts'
import { NIGHT_PROOF } from '../../src/core/data/sound.ts'
import { OCTAVES } from './band.ts'
import { bandPass, meter, smallSpeaker } from './meter.ts'
import { withRenderer } from './renderer.ts'
import { bandDistance, readingOf, shapeDistance, type Reading } from './table.ts'

const RATE = 44100
/** Seconds the bed is given to rise before anything is measured against it. */
const settle = 8
const f = (x: number, d = 1): string => (Number.isFinite(x) ? x.toFixed(d) : '-inf')

/** A timeline moved `by` seconds later, its first scene held from 0. */
const later = (t: Timeline, by: number): Timeline => ({
  seconds: t.seconds + by,
  slices: [t.slices[0]!, ...t.slices.slice(1).map((s) => ({ ...s, t: s.t + by }))],
  cues: t.cues.map((c) => ({ ...c, t: c.t + by })),
})
/** Every scene of `t` without the night's bed (its parts and far calls muted, as the table's rows are). */
const alone = (t: Timeline): Timeline => ({ ...t, slices: t.slices.map((s) => ({ ...s, scene: { ...s.scene, solo: 'feeding' } as SoundScene })) })
/** Only the hold (no cues), or only the cues `keep` (no hold), of `t`. */
const holdOnly = (t: Timeline): Timeline => ({ ...t, cues: [] })
const cuesOnly = (t: Timeline, keep: (c: SoundCue) => boolean): Timeline => ({
  ...t,
  slices: t.slices.map((s) => (s.scene.kind === 'night' ? { ...s, scene: { ...s.scene, hold: undefined } } : s)),
  cues: t.cues.filter((c) => keep(c.cue)),
})
const bedOf = (t: Timeline): Timeline => ({ ...cuesOnly(t, () => false), slices: [{ ...t.slices[0]!, scene: { ...t.slices[0]!.scene, hold: undefined } as SoundScene }] })

const start = settle + NIGHT_PROOF.startSeconds
const pulled = start + JOB.pullSeconds
const nightAt = job(0).slices[0]!
/** The door: the roll call over the night's bed, at you. */
const door = (count: number | undefined): Timeline => ({ seconds: settle + 6, slices: [{ t: 0, scene: { ...nightAt.scene, hold: undefined } as SoundScene, listener: EAR }], cues: [{ t: start, cue: { sound: 'radio.rollCall', at: null, volume: 1, ...(count === undefined ? {} : { count }) } }] })

interface Part {
  readonly name: string
  readonly tells: string
  readonly tape: Timeline
  readonly from: number
  readonly to: number
}
const parts: Part[] = [
  { name: 'relay.hold', tells: 'Keep holding: it is working', tape: holdOnly(later(job(0), settle)), from: start, to: pulled },
  { name: 'job.done', tells: 'Done: the door counted it', tape: cuesOnly(later(job(0), settle), (c) => c.sound === 'job.done'), from: pulled, to: pulled + 3 },
  { name: 'job.horn:0', tells: '(nothing came)', tape: cuesOnly(later(job(0), settle), (c) => c.sound === 'job.horn'), from: pulled, to: pulled + 2 },
  { name: 'job.horn:1', tells: 'It called a pack. Get ready', tape: cuesOnly(later(job(1), settle), (c) => c.sound === 'job.horn'), from: pulled, to: pulled + 2 },
  ...[undefined, 3, 0].map((count) => ({ name: `radio.rollCall${count === undefined ? '' : `:${count}`}`, tells: 'Who is with you', tape: door(count), from: start, to: start + 4 })),
]

/** The most a part stands over the bed in any 400 ms (every 100 ms), dB: its energy against the bed's in the same window. */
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

const ANIMALS = NIGHT_SOUNDS.map((r) => r.id).filter((id) => /^(animal\.|pack\.)/.test(id))

await withRenderer(async (render) => {
  const run = async (t: Timeline) => (await render({ timeline: t, sampleRate: RATE, seed: 1 })).floats
  const animals = new Map<string, Reading>()
  for (const id of ANIMALS) animals.set(id, readingOf((await render({ night: id, sampleRate: RATE, seed: 1 })).floats, RATE))
  console.log(`| part | tells | length s | loudest 400 ms LUFS | laptop | bed's loudest 400 ms then | octave | most over the bed in any 400 ms, by octave (${OCTAVES.join(' ')} Hz) dB | most over | laptop most over | nearest animal (colour + shape dB) |`)
  console.log('|---|---|---|---|---|---|---|---|---|---|---|')
  for (const p of parts) {
    const [mine, bed] = [await run(alone(p.tape)), await run(bedOf(p.tape))]
    const cut = (ch: readonly Float32Array[]) => ch.map((c) => c.subarray(Math.round(p.from * RATE), Math.round(p.to * RATE)))
    const [m, b] = [cut(mine), cut(bed)]
    const r = readingOf(m, RATE)
    const mono = (ch: readonly Float32Array[]) => Float32Array.from(ch[0]!, (x, i) => (x + ch[1]![i]!) / 2)
    const over = (a: Float32Array, z: Float32Array) => OCTAVES.map((hz) => windowsOver(bandPass(a, RATE, hz, Math.SQRT2), bandPass(z, RATE, hz, Math.SQRT2)))
    const lvl = over(mono(m), mono(b))
    const lap = over(smallSpeaker(mono(m), RATE), smallSpeaker(mono(b), RATE))
    const near = [...animals].map(([id, a]) => ({ id, band: bandDistance(r, a), shape: shapeDistance(r, a) })).sort((x, y) => x.band + x.shape - (y.band + y.shape))[0]!
    const bedMax = meter(b, RATE, 0.1).maxMomentary
    console.log(`| ${p.name} | ${p.tells} | ${f(r.length, 2)} | ${f(r.max)} | ${f(r.laptop)} | ${f(bedMax)} | ${r.band} | ${lvl.map((x) => f(x, 0)).join(' ')} | ${f(Math.max(...lvl))} | ${f(Math.max(...lap))} | ${near.id} ${f(near.band)} + ${f(near.shape)} |`)
  }
})
