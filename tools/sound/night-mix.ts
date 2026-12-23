// R265: the night's voices, the park's bed, the animals and your own body, one against the others, over whole nights with the night's face
// on (nightFace.ts). Two answers:
//
//   node tools/sound/night-mix.ts nights [--places compact,sprawling,exposed] [--seeds 1-4]
//     what is said against what the animals do, over whole nights by the scripted first-timer: the seconds anybody spoke while an animal growled or
//     came at you or stood awake within SPEECH_SOUND.yields.withinMetres, as the rules asked for it (`asked`) and as the engine let it be (`heard`);
//     the lines broken off, said over, late, and never said. No sound is made (nullAudio.ts).
//   node tools/sound/night-mix.ts moments [--out dir] [--place compact] [--seed 1]
//     five moments of real nights rendered through the engine, whole and part by part (engine.ts Part): the roll call, the growl and the bite, a man's
//     rescue, the radio, a lever pulled. Loudness every half second, what a laptop plays, and for each growl how far it stands over a voice, the bed
//     and your own breath.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { GameEvent } from '../../src/contract/game.ts'
import type { ScreenView, SoundCue } from '../../src/contract/view.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { secondsOf, SPEECH_SOUND } from '../../src/core/data/speech.ts'
import { IDLE_UI, viewOf } from '../../src/core/view/screen.ts'
import { createOpeningSounds } from '../../src/game/fp/opening/sounds.ts'
import { createEngine, type Listener, type Part } from '../../src/game/sound/engine.ts'
import { sceneOf, type SoundScene } from '../../src/game/sound/scene.ts'
import type { Timeline } from '../../src/soundpage/timeline.ts'
import { playNight } from '../night-measure.ts'
import { nightAtTheDoor } from '../play/night.ts'
import { meter } from './meter.ts'
import { installNullAudio, NullContext } from './nullAudio.ts'
import { withRenderer } from './renderer.ts'

const args = process.argv.slice(3)
const opt = (name: string, or: string): string => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1]! : or)
const listenerOf = (view: ScreenView): Listener | null => (view.screen === 'firstPerson' ? { ...view.view.camera.at, yaw: view.view.camera.yaw } : null)

interface Frame { readonly t: number; readonly scene: SoundScene; readonly listener: Listener | null; readonly cues: readonly SoundCue[]; readonly events: readonly GameEvent[] }
function framesOf(place: string, seed: number): Frame[] {
  const start = nightAtTheDoor(place, seed, { way: 'map', night: 'one' }).act
  const opening = createOpeningSounds()
  const frames: Frame[] = []
  playNight(start, 'firstTimer', ({ tick, after, events }) => {
    if (after.act !== 'breach') return
    const view = viewOf(after, IDLE_UI, events)
    frames.push({ t: tick / TICK_HZ, scene: sceneOf(after, view), listener: listenerOf(view), cues: [...(view.screen !== 'card' ? view.view.sounds : []), ...opening(view)], events })
  })
  return frames
}

type Span = { readonly from: number; readonly to: number }
/** Whether an animal has the air, as the engine reckons it, tick by tick. */
const takenIn = (f: Frame): boolean => f.scene.kind === 'night' && f.scene.animals.some((a) => a.coming !== undefined || (a.hunts && a.stirred !== undefined && Math.hypot(a.at.x - (f.scene as { player: { x: number; z: number } }).player.x, a.at.z - (f.scene as { player: { x: number; z: number } }).player.z) <= SPEECH_SOUND.yields.withinMetres))
const over = (spans: readonly Span[], frames: readonly Frame[], growls: readonly Span[]): { readonly growl: number; readonly near: number; readonly all: number } => {
  let [growl, near, all] = [0, 0, 0]
  const said = new Uint8Array(frames.length)
  const base = frames[0]!.t
  for (const s of spans) for (let i = Math.max(0, Math.round((s.from - base) * TICK_HZ)); i < Math.min(frames.length, (s.to - base) * TICK_HZ); i++) said[i] = 1
  frames.forEach((f, i) => {
    if (!said[i]) return
    all++
    if (growls.some((g) => f.t >= g.from && f.t <= g.to)) growl++
    if (takenIn(f)) near++
  })
  return { growl: growl / TICK_HZ, near: near / TICK_HZ, all: all / TICK_HZ }
}

if (process.argv[2] === 'nights') {
  installNullAudio()
  // The recordings stood in for by their lengths: a line can be had, and lasts as long as it does.
  globalThis.fetch = (async (url: string) => ({ ok: true, arrayBuffer: async () => url as unknown as ArrayBuffer })) as unknown as typeof fetch
  const [a, b] = opt('seeds', '1-3').split('-').map(Number) as [number, number?]
  const sum = { asked: { growl: 0, near: 0, all: 0 }, heard: { growl: 0, near: 0, all: 0 } }
  for (const place of opt('places', 'compact,sprawling,exposed').split(','))
    for (let seed = a; seed <= (b ?? a); seed++) {
      const frames = framesOf(place, seed)
      const ctx = new NullContext()
      ;(ctx as unknown as { decodeAudioData: unknown }).decodeAudioData = async (data: unknown) => ({ duration: secondsOf(/voice\/(.+)\.mp3/.exec(String(data))![1]!) })
      const engine = createEngine(ctx as unknown as BaseAudioContext, ctx.destination as unknown as AudioNode, seed)
      await engine.voices()
      const asked: (Span & { line: string })[] = []
      const heard: { from: number; to: number; line: string }[] = []
      const growls: Span[] = []
      let broken = 0
      for (const f of frames) {
        ctx.currentTime = f.t
        for (const h of engine.update(f.scene, f.listener, f.t)) {
          if (!h.key.startsWith('voice.say:')) continue
          const line = h.key.slice(10).replace(/:stop$/, '')
          if (h.key.endsWith(':stop')) {
            broken++
            const last = heard.findLast((x) => x.line === line)
            if (last) last.to = Math.min(last.to, h.at ?? f.t)
          } else heard.push({ line, from: h.at ?? f.t, to: (h.at ?? f.t) + secondsOf(line) })
        }
        for (const cue of f.cues) {
          engine.cue(cue, f.scene, f.listener, f.t)
          if (cue.sound === 'voice.say' && cue.line !== undefined) asked.push({ line: cue.line, from: f.t + (cue.after ?? 0), to: f.t + (cue.after ?? 0) + secondsOf(cue.line) })
          if (cue.sound === 'animal.growl' && cue.at && f.listener && Math.hypot(cue.at.x - f.listener.x, cue.at.z - f.listener.z) < 22) growls.push({ from: f.t, to: f.t + (cue.lead ?? 2) })
        }
      }
      const [was, is] = [over(asked, frames, growls), over(heard, frames, growls)]
      for (const k of ['growl', 'near', 'all'] as const) {
        sum.asked[k] += was[k]
        sum.heard[k] += is[k]
      }
      const waits = heard.map((h) => ({ line: h.line, late: h.from - (asked.findLast((x) => x.line === h.line && x.from <= h.from + 0.01)?.from ?? h.from) })).filter((w) => w.late > 0.5)
      const beside = heard.filter((h) => over([h], frames, growls).near > 0).map((h) => `${h.line} ${over([h], frames, growls).near.toFixed(1)} s`)
      const never = asked.filter((x) => !heard.some((h) => h.line === x.line && h.from >= x.from - 0.01))
      console.log(`${place} ${seed}: ${(frames.length / TICK_HZ / 60).toFixed(1)} min, ${growls.length} growls near; asked ${asked.length} lines (${was.all.toFixed(0)} s, ${was.growl.toFixed(1)} under a growl, ${was.near.toFixed(1)} with a hunter awake near); heard ${heard.length} (${is.growl.toFixed(1)}, ${is.near.toFixed(1)}), ${broken} broken off; with a hunter near: ${beside.join(', ') || 'none'}; late: ${waits.map((w) => `${w.line} ${w.late.toFixed(0)} s`).join(', ') || 'none'}; never: ${never.map((n) => n.line).join(', ') || 'none'}`)
    }
  console.log(`all: asked ${sum.asked.all.toFixed(0)} s, ${sum.asked.growl.toFixed(1)} under a growl, ${sum.asked.near.toFixed(1)} with a hunter awake near; heard ${sum.heard.all.toFixed(0)} s, ${sum.heard.growl.toFixed(1)} and ${sum.heard.near.toFixed(1)}`)
} else {
  const RATE = 44100
  const out = resolve(opt('out', '.audit/night-mix'))
  mkdirSync(out, { recursive: true })
  const place = opt('place', 'compact')
  const seed = Number(opt('seed', '1'))
  const frames = framesOf(place, seed)
  const first = (kind: GameEvent['kind'], after = 0): number | null => frames.find((f) => f.t > after && f.events.some((e) => e.kind === kind))?.t ?? null
  const near = (cue: SoundCue, f: Frame): boolean => cue.sound === 'animal.growl' && !!cue.at && !!f.listener && Math.hypot(cue.at.x - f.listener.x, cue.at.z - f.listener.z) < 14
  // The growl that ends in a bite, the first of them; none, the first near one.
  const bite = first('hurt')
  const growlAt = (before: number): number | null => frames.findLast((f) => f.t < before && f.cues.some((c) => near(c, f)))?.t ?? null
  const growl = (bite === null ? null : growlAt(bite)) ?? frames.find((f) => f.cues.some((c) => near(c, f)))?.t ?? null
  const windows: readonly (readonly [string, number | null, number, number])[] = [
    ['the roll call', first('rollCall'), 2, 13],
    ['the growl and the bite', growl, 9, 7],
    ["a man's rescue", first('guardSaves'), 6, 15],
    ['the radio', first('radio'), 4, 10],
    ['a lever pulled', first('jobPulled', first('lockdown') ?? 0), 6, 9],
  ]
  await withRenderer(async (render) => {
    for (const [name, at, before, after] of windows) {
      if (at === null) {
        console.log(`\n${name}: not in this night`)
        continue
      }
      const from = Math.max(frames[0]!.t, at - before)
      const cut = frames.filter((f) => f.t >= from && f.t < at + after)
      const timeline: Timeline = { seconds: after + (at - from), slices: cut.filter((_, i) => i % 2 === 0).map((f) => ({ t: f.t - from, scene: f.scene, listener: f.listener })), cues: cut.flatMap((f) => f.cues.map((cue) => ({ t: f.t - from, cue }))) }
      const file = name.replace(/[^a-z]+/gi, '-')
      writeFileSync(join(out, `${file}.json`), JSON.stringify(timeline))
      const parts = {} as Record<'all' | Part, ReturnType<typeof meter>>
      let played = ''
      for (const only of ['all', 'voices', 'animals', 'body', 'bed'] as const) {
        const r = await render({ timeline, sampleRate: RATE, seed: 3, ...(only === 'all' ? {} : { only }) })
        parts[only] = meter(r.floats, RATE, 0.1)
        if (only === 'all') {
          played = r.rendered.played.filter((p) => /voice|growl|hurt$|coming|duck|speaker/.test(p.key)).map((p) => `${p.t.toFixed(1)} ${p.key}`).join('; ')
          const b = Buffer.alloc(44 + r.ints[0]!.length * 4)
          b.write('RIFF', 0); b.writeUInt32LE(b.length - 8, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22)
          b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(b.length - 44, 40)
          r.ints[0]!.forEach((x, i) => { b.writeInt16LE(x, 44 + i * 4); b.writeInt16LE((r.ints[1] ?? r.ints[0])![i]!, 46 + i * 4) })
          writeFileSync(join(out, `${file}.wav`), b)
        }
      }
      console.log(`\n${name} (${place} seed ${seed}, from ${from.toFixed(1)} s)\n  ${played}`)
      console.log('  second  whole  voices animals body    bed')
      const row = (m: ReturnType<typeof meter>, t: number): string => Math.max(-70, ...m.momentary.slice(Math.round(t * 10), Math.round(t * 10) + 5)).toFixed(0).padStart(6)
      for (let t = 0; t + 0.5 <= timeline.seconds; t += 0.5) console.log(`  ${t.toFixed(1).padStart(5)} ${(['all', 'voices', 'animals', 'body', 'bed'] as const).map((p) => row(parts[p], t)).join(' ')}`)
      for (const { t, cue } of timeline.cues.filter((c) => c.cue.sound === 'animal.growl')) {
        const span = (m: ReturnType<typeof meter>): number => Math.max(-70, ...m.momentary.slice(Math.round((t + 0.3) * 10), Math.round((t + (cue.lead ?? 2)) * 10)))
        const g = span(parts.animals)
        if (g > -60) console.log(`  growl at ${t.toFixed(1)}: ${g.toFixed(1)} LUFS, over a voice by ${(g - span(parts.voices)).toFixed(0)}, over your own body by ${(g - span(parts.body)).toFixed(0)}, over the bed by ${(g - span(parts.bed)).toFixed(0)}`)
      }
    }
  })
}

