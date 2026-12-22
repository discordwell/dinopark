/**
 * Unit `soundpage`. A stretch of sound to play or render: the scene and the listener over time, and
 * the cues with their start times. Scripted scenes (scenes.ts) and recordings of real play
 * (tools/sound/record.ts) are both this, and both play through the game's own engine.
 */
import type { SoundCue } from '../contract/view.ts'
import { createEngine, type Engine, type Listener } from '../game/sound/engine.ts'
import { HUSHED, SPOKEN } from '../game/sound/hush.ts'
import type { EarsMode } from '../game/sound/out.ts'
import type { SoundScene } from '../game/sound/scene.ts'

export interface Timeline {
  readonly seconds: number
  /** Heard under the night's horror look (hush.ts HUSHED). */
  readonly hushed?: boolean
  /** The scene and listener from `t` on, until the next slice; in time order. */
  readonly slices: readonly { readonly t: number; readonly scene: SoundScene; readonly listener: Listener | null }[]
  /** Each cue's start; in time order. */
  readonly cues: readonly { readonly t: number; readonly cue: SoundCue }[]
}

/** How often the engine is told the scene, as the game does each frame. */
const SLICE = 0.05

/** The slice in force at `t`. */
function sliceAt(timeline: Timeline, t: number): Timeline['slices'][number] {
  let found = timeline.slices[0]!
  for (const s of timeline.slices) {
    if (s.t > t) break
    found = s
  }
  return found
}

/** An engine stepped through `timeline`: `step(t)` tells it the scene at `t` and starts the cues due before `t + SLICE`, clock time `start + t`. */
/** What the engine played, and when: each cue as it was played (`animal.hiss:clack`), each held sound as it started or stopped. */
export type Played = {
  readonly t: number
  readonly key: string
  /** Sound twelve: how it was heard (engine.ts Heard), for a cue or a held sound that says. */
  readonly gain?: number
  readonly pan?: number
  readonly ahead?: number
  readonly metres?: number
  readonly who?: string
}[]

function stepper(ctx: BaseAudioContext, timeline: Timeline, seed: number, start: number, ears?: EarsMode): { step: (t: number) => void; engine: Engine; played: Played } {
  const engine = createEngine(ctx, ctx.destination, seed, timeline.hushed ? HUSHED : SPOKEN)
  if (ears) engine.setEars(ears)
  const played: Played = []
  let next = 0
  const step = (t: number): void => {
    const { scene, listener } = sliceAt(timeline, t)
    for (const h of engine.update(scene, listener, start + t)) played.push({ t: h.at === undefined ? t : h.at - start, key: h.key, gain: h.gain, pan: h.pan, ...(h.metres === undefined ? {} : { metres: h.metres }), ...(h.who === undefined ? {} : { who: h.who }) })
    while (next < timeline.cues.length && timeline.cues[next]!.t < t + SLICE) {
      const { t: at, cue } = timeline.cues[next]!
      const then = sliceAt(timeline, at)
      const heard = engine.cue(cue, then.scene, then.listener, start + Math.max(t, at))
      if (heard) played.push({ t: Math.max(t, at) + (cue.after ?? 0), key: heard.as ? `${cue.sound}:${heard.as}` : cue.sound, gain: heard.gain, pan: heard.pan, ahead: heard.ahead, metres: heard.metres })
      next++
    }
  }
  return { step, engine, played }
}

/** Renders `timeline` offline at `sampleRate`: the left and right channels, and what was played. */
export async function renderTimeline(timeline: Timeline, sampleRate: number, seed: number, ears?: EarsMode): Promise<{ readonly channels: Float32Array[]; readonly played: Played }> {
  const ctx = new OfflineAudioContext({ numberOfChannels: 2, length: Math.ceil(timeline.seconds * sampleRate), sampleRate })
  const { step, played, engine } = stepper(ctx, timeline, seed, 0, ears)
  if (timeline.slices.some((s) => s.scene.kind === 'night' && s.scene.speaks === true)) await engine.voices()
  step(0)
  // The offline clock stops at each slice (on a render quantum) so the engine schedules as it does live.
  const quantum = 128 / sampleRate
  for (let t = SLICE; t < timeline.seconds; t += SLICE) {
    const at = Math.floor(t / quantum) * quantum
    void ctx.suspend(at).then(() => {
      step(at)
      void ctx.resume()
    })
  }
  const buffer = await ctx.startRendering()
  return { channels: [buffer.getChannelData(0), buffer.getChannelData(1)], played }
}

/** Plays `timeline` live on `ctx`; call the returned function to stop it. */
export function playTimeline(ctx: AudioContext, timeline: Timeline, seed: number): () => void {
  const start = ctx.currentTime + 0.1
  const { step, engine } = stepper(ctx, timeline, seed, start)
  let t = 0
  const timer = setInterval(() => {
    while (t < timeline.seconds && start + t < ctx.currentTime + 0.25) {
      step(t)
      t += SLICE
    }
    if (t >= timeline.seconds) stop()
  }, 40)
  const stop = (): void => {
    clearInterval(timer)
    engine.dispose(Math.max(ctx.currentTime, start + t))
  }
  return stop
}
