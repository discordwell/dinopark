/**
 * lane/no-screen, 2026-12-22 (R239): the lines spoken in the night with no screen (src/core/data/speech.ts), played from their recordings
 * through whatever each comes out of: your own mouth close and dry, a guard's radio at your belt, the airfield's set where it
 * stands, a guard in the open where he runs. The recordings are fetched when a night that speaks begins and never on any other page.
 */
import { LINES, SPEECH_SOUND as V, type Speaker } from '../../core/data/speech.ts'
import { filter, gain, noise, shaper, type Strike } from './synth.ts'

/** Where a recording is fetched from, beside the page. */
const recording = async (line: string): Promise<ArrayBuffer> => {
  const answer = await fetch(`${import.meta.env.BASE_URL}voice/${line}.mp3`)
  if (!answer.ok) throw new Error(`voice/${line}.mp3: ${answer.status}`)
  return answer.arrayBuffer()
}

export interface Speech {
  /** Fetches every recording, once; settles when all that can be had are here. */
  prepare(): Promise<void>
  /** Says `line` into `out` (its place, or `dry` at your own ear) from `s.t` on; false when it is not here, or its mouth is busy, or it was just said. */
  say(line: string, s: Strike, dry: AudioNode): boolean
  /** An animal's warning takes the air (SPEECH_SOUND.yields). */
  yieldTo(now: number): void
}

/** What a line comes out of, by who says it and how. */
export const mouthOf = (line: string, by: Speaker): 'you' | 'radio' | 'rescue' | 'shout' => (by === 'you' ? 'you' : by === 'rescue' ? 'rescue' : line.startsWith('shout.') ? 'shout' : 'radio')

export function createSpeech(ctx: BaseAudioContext, load: (line: string) => Promise<ArrayBuffer> = recording): Speech {
  const said = new Map<string, AudioBuffer>()
  let asked: Promise<void> | null = null
  const busy = new Map<Speaker, number>()
  const last = new Map<string, number>()
  /** The gains of what is being said now, for `yieldTo`. */
  let live: { readonly level: GainNode; readonly value: number; readonly until: number }[] = []
  return {
    prepare() {
      // A line that cannot be had is not said; the night goes on.
      asked ??= Promise.all(Object.keys(LINES).map((line) => load(line).then((data) => ctx.decodeAudioData(data)).then((buffer) => void said.set(line, buffer)).catch(() => {}))).then(() => {})
      return asked
    },
    say(line, s, dry) {
      const buffer = said.get(line)
      const by = LINES[line]?.by
      if (buffer === undefined || by === undefined) return false
      if (s.t < (busy.get(by) ?? -Infinity) || s.t - (last.get(line) ?? -Infinity) < V.againSeconds) return false
      const end = s.t + buffer.duration
      busy.set(by, end)
      last.set(line, s.t)
      const mouth = mouthOf(line, by)
      const v = V[mouth]
      const source = new AudioBufferSourceNode(ctx, { buffer })
      const level = gain(ctx, v.level)
      live = [...live.filter((l) => l.until > s.t), { level, value: v.level, until: end }]
      let node: AudioNode = source.connect(filter(ctx, 'highpass', v.lowHz)).connect(filter(ctx, 'lowpass', v.highHz))
      if ('chestHz' in v) node = node.connect(new BiquadFilterNode(ctx, { type: 'peaking', frequency: v.chestHz, Q: 0.9, gain: v.chestDb }))
      if ('drive' in v) {
        node = node.connect(shaper(ctx, v.drive))
        if (mouth !== 'shout') node = node.connect(filter(ctx, 'highpass', v.lowHz)).connect(filter(ctx, 'lowpass', v.highHz))
      }
      if ('rotorHz' in v) {
        // What he sits in beats through his own voice.
        const beat = gain(ctx, 1 - v.rotor / 2)
        const lfo = new OscillatorNode(ctx, { type: 'sine', frequency: v.rotorHz })
        lfo.connect(gain(ctx, v.rotor / 2)).connect(beat.gain)
        lfo.start(s.t)
        lfo.stop(end + 0.3)
        node = node.connect(beat)
      }
      node.connect(level).connect(mouth === 'you' ? dry : s.out)
      source.start(s.t)
      if ('hiss' in v) {
        const from = s.t - 0.06
        const to = end + v.tail
        const open = new GainNode(ctx, { gain: 0 })
        open.gain.setValueAtTime(0, Math.max(0, from))
        open.gain.linearRampToValueAtTime(v.hiss, from + 0.01)
        open.gain.setValueAtTime(v.hiss, end)
        // The squelch lets go a moment after he does, louder for it.
        open.gain.linearRampToValueAtTime(v.hiss * 2.2, end + 0.02)
        open.gain.setValueAtTime(v.hiss * 2.2, to - 0.01)
        open.gain.linearRampToValueAtTime(0, to)
        noise(s, Math.max(0, from), to - from).connect(filter(ctx, 'bandpass', v.hissHz, 0.6)).connect(open).connect(level)
        for (const [at, g] of [[from, v.click], [to, v.click * 0.7]] as const) {
          const e = new GainNode(ctx, { gain: 0 })
          e.gain.setValueAtTime(0, Math.max(0, at))
          e.gain.linearRampToValueAtTime(g, at + 0.002)
          e.gain.linearRampToValueAtTime(0, at + 0.02)
          noise(s, Math.max(0, at), 0.03).connect(filter(ctx, 'bandpass', 2400, 2)).connect(e).connect(level)
        }
      }
      return true
    },
    yieldTo(now) {
      for (const l of live) {
        if (l.until <= now) continue
        l.level.gain.cancelScheduledValues(now)
        l.level.gain.setTargetAtTime(l.value * V.yields.to, now, 0.04)
        l.level.gain.setTargetAtTime(l.value, now + V.yields.seconds, 0.2)
      }
    },
  }
}
