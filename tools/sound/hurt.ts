// Sound seven (05 rule 3, the owner's of 2026-12-19): the measures that stand in for an ear for the hit of your own,
// the man's scene and a stunned animal. Renders through the game's engine offline (renderer.ts) and prints:
//   rows     each sound seven row of the night table (night.ts): its loudest 400 ms, its colour, and how far it stands
//            in colour + shape from your death (player.die) and your rifle (rifle.shot); confusable or not
//   mask     a pack coming at you over the night (hisses at 24 m, a call at 15 m, its feet at 10 m, the chitter at 8 m),
//            with your hurt breath and without: each cue's rise over the second before it and what the breath adds under it,
//            all bands and in the 3.5 kHz band (four passes, Q 1.2) where the hiss, chitter, claws and snort live
//   side     the man's rifle 9 m to your left against yours: left ear against right, dB
//   stun     a stunned triceratops 8 m and 25 m behind you: loudness every second from the hit to on its feet
//   scene    each of the four scenes: the onsets heard (a 10 ms frame 9 dB over the 50 ms before), against Astra's beats
//
//   node tools/sound/hurt.ts [rows|mask|side|stun|scene]...   (all with none)
import { NIGHT_SOUNDS, saveScene, stunned } from '../../src/soundpage/night.ts'
import { EAR } from '../../src/soundpage/scenes.ts'
import type { Timeline } from '../../src/soundpage/timeline.ts'
import type { SoundCue } from '../../src/contract/view.ts'
import type { SoundScene } from '../../src/game/sound/scene.ts'
import { NIGHT_PROOF, SAVE_SOUND } from '../../src/core/data/sound.ts'
import { GUARD_SCENE, WARNING } from '../../src/core/data/look.ts'
import { bandPass, meter } from './meter.ts'
import { withRenderer } from './renderer.ts'
import { bandDistance, confusable, readingOf, shapeDistance, type Reading } from './table.ts'

const RATE = 44100
const what = new Set(process.argv.slice(2))
const all = what.size === 0
const f = (x: number, d = 1): string => (Number.isFinite(x) ? x.toFixed(d) : '-inf')
const db = (x: number): number => 10 * Math.log10(x + 1e-12)

/** The loudest 400 ms (LUFS-ish, the meter's momentary) within [from, to) of a render. */
function loudest(ch: readonly Float32Array[], from: number, to: number): number {
  const cut = ch.map((c) => c.subarray(Math.max(0, Math.round(from * RATE)), Math.min(c.length, Math.round(to * RATE))))
  if (cut[0]!.length < RATE * 0.4) return -Infinity
  return meter(cut, RATE, 0.1).maxMomentary
}

/** Mean energy in dB over [from, to). */
function energy(ch: readonly Float32Array[], from: number, to: number): number {
  let e = 0
  let n = 0
  for (const c of ch) for (let i = Math.max(0, Math.round(from * RATE)); i < Math.min(c.length, Math.round(to * RATE)); i++, n++) e += c[i]! * c[i]!
  return db(e / Math.max(1, n))
}

const v3 = (x: number, z: number) => ({ x, y: 0, z })
const raptor = (z: number) => ({ at: { x: 0, z }, kind: 'velociraptor' as const, hunts: true, key: 'actor:9', voice: 0.5, stirred: 'found' as const })

/** A pack coming at you over the night's bed, with your hurt breath (`hurt`) or not. */
function approach(hurt: boolean): { readonly t: Timeline; readonly marks: readonly { readonly name: string; readonly t: number }[] } {
  const far = NIGHT_PROOF.farAnimals.map(([x, z, kind]) => ({ at: { x, z }, kind, hunts: kind !== 'stegosaurus' && kind !== 'triceratops' }))
  const scene = (t: number): SoundScene => ({ kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals: [...far, raptor(t < 7 ? -24 : t < 9 ? -15 : -8)], hunterMetres: 10, visitorCenter: null, ...(hurt ? { hurt: 5 + t } : {}) })
  const slices = Array.from({ length: 40 }, (_, i) => ({ t: i * 0.5, scene: scene(i * 0.5), listener: EAR }))
  const cue = (sound: SoundCue['sound'], z: number, volume = 1): SoundCue => ({ sound, at: v3(0, z), volume })
  const marks = [
    ...[3, 3 + WARNING.packHissEverySeconds].map((t, i) => ({ name: `hiss@24m #${i + 1}`, t, cue: cue('animal.hiss', -24, WARNING.hissVolume) })),
    { name: 'call@15m', t: 8, cue: cue('animal.call', -15) },
    ...[10.2, 10.6, 11.0, 11.4].map((t, i) => ({ name: `step@10m #${i + 1}`, t, cue: cue('animal.step', -10) })),
    { name: 'chitter@8m', t: 13, cue: cue('pack.chitter', -8, 1.6) },
    { name: 'near@4m', t: 16, cue: { sound: 'animal.near' as const, at: v3(3, 3), volume: 1 } },
  ]
  return { t: { seconds: 19, slices, cues: marks.map(({ t, cue: c }) => ({ t, cue: c })) }, marks }
}

await withRenderer(async (render) => {
  const run = async (t: Timeline) => (await render({ timeline: t, sampleRate: RATE, seed: 1 })).floats
  const row = async (id: string) => (await render({ night: id, sampleRate: RATE, seed: 1 })).floats

  if (all || what.has('rows')) {
    const ids = ['player.die', 'rifle.shot', 'member.hit', 'member.die', 'player.wake', ...NIGHT_SOUNDS.map((r) => r.id).filter((id) => /^(player\.(hurt|mend)|member\.(rifle|boot)|animal\.(turn|fall|rise)|save:|stun:)/.test(id)), 'bed:night']
    const readings = new Map<string, Reading>()
    for (const id of ids) readings.set(id, readingOf(await row(id), RATE))
    const die = readings.get('player.die')!
    const shot = readings.get('rifle.shot')!
    console.log('| row | max LUFS | laptop | band Hz | centre Hz | from player.die colour + shape dB | from rifle.shot colour + shape dB |')
    console.log('|---|---|---|---|---|---|---|')
    for (const [id, r] of readings) {
      const d = `${f(bandDistance(r, die))} + ${f(shapeDistance(r, die))}${id !== 'player.die' && confusable(r, die) ? ' CONFUSABLE' : ''}`
      const s = `${f(bandDistance(r, shot))} + ${f(shapeDistance(r, shot))}${id !== 'rifle.shot' && confusable(r, shot) ? ' CONFUSABLE' : ''}`
      console.log(`| ${id} | ${f(r.max)} | ${f(r.laptop)} | ${r.band} | ${Math.round(r.centreHz)} | ${d} | ${s} |`)
    }
  }

  if (all || what.has('mask')) {
    const quiet = approach(false)
    const hurt = approach(true)
    const [a, b] = [await run(quiet.t), await run(hurt.t)]
    // The detail band a pack's hiss, chitter, claws and snort live in, cut steeply (four passes) so the breath's own
    // band below it does not leak into the reading as an ear's filters would not let it.
    const steep = (c: Float32Array, hz: number, q: number): Float32Array => [0, 1, 2, 3].reduce((x) => bandPass(x, RATE, hz, q), c)
    const hi = (ch: readonly Float32Array[]) => ch.map((c) => steep(c, 3500, 1.2))
    const [ah, bh] = [hi(a), hi(b)]
    console.log('| cue | rise over the second before, well dB | hurt dB | 3.5 kHz band, well dB | hurt dB | what the breath adds under the cue (400 ms), all bands dB | 3.5 kHz band dB |')
    console.log('|---|---|---|---|---|---|---|')
    for (const m of quiet.marks) {
      const rise = (ch: readonly Float32Array[]) => energy(ch, m.t, m.t + 0.4) - energy(ch, m.t - 1, m.t)
      const under = (x: readonly Float32Array[], y: readonly Float32Array[]) => energy(y, m.t, m.t + 0.4) - energy(x, m.t, m.t + 0.4)
      console.log(`| ${m.name} | ${f(rise(a))} | ${f(rise(b))} | ${f(rise(ah))} | ${f(rise(bh))} | ${f(under(a, b))} | ${f(under(ah, bh))} |`)
    }
    // The breath against the bed, where no animal sounds (0.5 to 2.5 s): what the breath adds, all bands and low.
    const lo = (ch: readonly Float32Array[]) => ch.map((c) => steep(c, 500, 1.2))
    console.log(`breath over the bed (0.5-2.5 s, nothing else): ${f(energy(b, 0.5, 2.5) - energy(a, 0.5, 2.5))} dB all bands, ${f(energy(lo(b), 0.5, 2.5) - energy(lo(a), 0.5, 2.5))} dB at 500 Hz, ${f(energy(bh, 0.5, 2.5) - energy(ah, 0.5, 2.5))} dB in the 3.5 kHz band; loudest 400 ms ${f(loudest(b, 0.5, 2.5))} against the bed's ${f(loudest(a, 0.5, 2.5))}`)
  }

  if (all || what.has('side')) {
    for (const id of ['member.rifle', 'rifle.shot']) {
      const ch = await row(id)
      console.log(`${id}: left ear ${f(energy([ch[0]!], 0, 1.5) - energy([ch[1]!], 0, 1.5))} dB over the right`)
    }
  }

  if (all || what.has('stun')) {
    for (const metres of NIGHT_PROOF.stunBehindMetres) {
      const ch = await run(stunned(metres))
      const m = meter(ch, RATE, 1)
      console.log(`stunned triceratops ${metres} m behind, loudness each second from the hit (LUFS): ${m.momentary.map((x) => f(x, 0)).join(' ')}`)
      const span = (a: number, b: number) => f(loudest(ch, a, b))
      console.log(`  loudest 400 ms: fall (3-5 s) ${span(3, 5)}; down (6-14 s) ${span(6, 14)}; stir (13-20 s) ${span(13, 20)}; rise (20-23.8 s) ${span(20, 23.8)}`)
    }
  }

  if (all || what.has('scene')) {
    for (const [clip, kind] of [['saveSide', 'velociraptor'], ['saveShoulder', 'velociraptor'], ['saveAhead', 'velociraptor'], ['saveSide', 'triceratops']] as const) {
      const rendered = await render({ timeline: saveScene(clip, kind), sampleRate: RATE, seed: 1 })
      const ch = rendered.floats
      console.log(`  played: ${rendered.rendered.played.filter((p) => p.t >= 1.9).map((p) => `${f(p.t - 2, 2)} ${p.key}`).join(', ')}`)
      const frame = Math.round(0.01 * RATE)
      const e: number[] = []
      for (let s = 0; s + frame <= ch[0]!.length; s += frame) e.push(energy(ch, s / RATE, (s + frame) / RATE))
      const onsets: number[] = []
      for (let i = 5; i < e.length; i++) {
        const before = Math.max(...e.slice(i - 5, i))
        if (e[i]! - before > 6 && e[i]! > -60 && (onsets.length === 0 || i * 0.01 - onsets[onsets.length - 1]! > 0.08)) onsets.push(i * 0.01)
      }
      const name = kind === 'triceratops' ? 'large' : clip
      const b = GUARD_SCENE.beats[kind === 'triceratops' ? 'saveApex' : clip]
      const hit = 2
      const beats = Object.entries(b).filter(([, v]) => v !== null).map(([k, v]) => `${k} ${f(GUARD_SCENE.windUp + (v as number), 2)}`).join(', ')
      console.log(`${name}:${kind}: onsets from the hit ${onsets.map((t) => f(t - hit, 2)).filter((x) => Number(x) > -0.05).join(' ')}; Astra's beats from the hit ${beats}; last sound above -50 dB ${f(lastAbove(e, -50) - hit, 2)} s`)
    }
  }
})

function lastAbove(e: readonly number[], floor: number): number {
  for (let i = e.length - 1; i >= 0; i--) if (e[i]! > floor) return i * 0.01
  return 0
}
