/**
 * lane/no-screen, 2026-12-22 (R239): the lines spoken in the night with no screen (src/core/data/speech.ts), played from their recordings
 * through whatever each comes out of: your own mouth close and dry, a guard's radio at your belt, the airfield's set where it
 * stands, a guard in the open where he runs. The recordings are fetched when a night that speaks begins and never on any other page.
 */
import { LINES, recordingOf, secondsOf, SPEECH_SOUND as V, waitsFor, type Speaker } from '../../core/data/speech.ts'
import { filter, gain, noise, shaper, type Strike } from './synth.ts'

/** Where a recording is fetched from, beside the page. */
const recording = async (line: string): Promise<ArrayBuffer> => {
  // (Off the page, in a tool that runs the engine alone, there is no address to begin from.)
  const answer = await fetch(`${(import.meta.env as ImportMetaEnv | undefined)?.BASE_URL ?? '/'}voice/${recordingOf(line)}.mp3`)
  if (!answer.ok) throw new Error(`voice/${line}.mp3: ${answer.status}`)
  return answer.arrayBuffer()
}

export interface Speech {
  /** Fetches every recording, once; settles when all that can be had are here. */
  prepare(): Promise<void>
  /** `line` is to be said into `s.out` (its place, or `dry` at your own ear) from `s.t` on, or later if an animal has the air then (SPEECH_SOUND.yields). */
  say(line: string, s: Strike, dry: AudioNode): void
  /** `by`, a sound or a line, is heard at `now`: what still waits and is no more true for it is dropped (SPEECH_SOUND.overtaken). */
  overtakes(by: string, now: number): void
  /**
   * The clock comes on to `now`, and what is to begin before `until` does. `taken`: an animal has the air. Returns the lines that began and
   * those broken off, as the night's other held sounds report theirs.
   */
  update(taken: boolean, now: number, until: number): { readonly line: string; readonly at: number; readonly broken?: true }[]
}

/** What a line comes out of, by who says it and how. */
export const mouthOf = (line: string, by: Speaker): 'you' | 'radio' | 'rescue' | 'shout' | 'there' => (by === 'you' ? 'you' : by === 'rescue' ? 'rescue' : line.startsWith('shout.') ? 'shout' : line.startsWith('there.') ? 'there' : 'radio')

export function createSpeech(ctx: BaseAudioContext, load: (line: string) => Promise<ArrayBuffer> = recording): Speech {
  const said = new Map<string, AudioBuffer>()
  let asked: Promise<void> | null = null
  /** While the recordings are on their way: a line asked for waits for its own (playtest day-3, 2026-12-26: a night opened at a shut gate, and what he says there was dropped). */
  let coming = false
  const busy = new Map<Speaker, number>()
  const last = new Map<string, number>()
  type Waiting = { readonly line: string; readonly s: Strike; readonly dry: AudioNode; at: number; waited: number }
  let queue: Waiting[] = []
  /** What is being said now. */
  let live: { readonly line: string; readonly mine: boolean; readonly shout: boolean; readonly level: GainNode; readonly value: number; readonly source: AudioBufferSourceNode; readonly until: number; readonly from: Waiting }[] = []
  let clock: number | null = null
  let quietSince = -Infinity
  let was = false
  let spokenUntil = -Infinity
  const begin = (w: Waiting): boolean => {
    const { line, dry } = w
    const s: Strike = { ...w.s, t: w.at }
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
    live = [...live.filter((l) => l.until > s.t), { line, mine: mouth === 'you', shout: mouth === 'shout', level, value: v.level, source, until: end, from: w }]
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
  }
  return {
    prepare() {
      // A line that cannot be had is not said; the night goes on.
      coming ||= asked === null
      asked ??= Promise.all(Object.keys(LINES).map((line) => load(line).then((data) => ctx.decodeAudioData(data)).then((buffer) => void said.set(line, buffer)).catch(() => {}))).then(() => { coming = false })
      return asked
    },
    overtakes(by, now) {
      // What is asked for in the same moment is to be said after it, and stays.
      queue = queue.filter((w) => w.at > now + 0.2 || V.overtaken[w.line]?.some((b) => by.startsWith(b)) !== true)
    },
    say(line, s, dry) {
      this.overtakes(line, s.t)
      queue = [...queue, { line, s, dry, at: s.t, waited: 0 }].sort((a, b) => a.at - b.at)
    },
    update(taken, now, until) {
      const out: { line: string; at: number; broken?: true }[] = []
      const dt = clock === null ? 0 : Math.max(0, now - clock)
      clock = now
      live = live.filter((l) => l.until > now)
      if (taken) {
        quietSince = Infinity
        for (const l of live) {
          if (l.shout) continue
          l.level.gain.cancelScheduledValues(now)
          l.level.gain.setTargetAtTime(l.mine ? 0 : l.value * V.yields.to, now, V.yields.breaksSeconds / 3)
          if (!l.mine) continue
          // Your own breath is caught: the rest of it is not said, or said over when it can be.
          l.source.stop(now + V.yields.breaksSeconds * 2)
          busy.delete('you')
          last.delete(l.line)
          spokenUntil = now
          out.push({ line: l.line, at: now, broken: true })
          if (V.again[l.line] !== undefined) queue = [{ ...l.from, at: now, waited: l.from.waited }, ...queue]
        }
        live = live.filter((l) => !l.mine)
      } else {
        if (quietSince === Infinity) quietSince = now
        if (was) for (const l of live) l.level.gain.setTargetAtTime(l.value, now, 0.25)
      }
      was = taken
      const held = taken || now - quietSince < V.yields.afterSeconds
      const shouts = (w: Waiting): boolean => mouthOf(w.line, LINES[w.line]?.by ?? 'you') === 'shout'
      // Held, the clock of everything still to be said stands: what was to come a second after another still does.
      if (held && queue.some((w) => !shouts(w) && w.at <= until)) for (const w of queue) if (!shouts(w)) {
        w.at += dt
        if (w.at <= until + dt) w.waited += dt
      }
      queue = queue.filter((w) => {
        if (w.waited > waitsFor(w.line)) return false
        if (w.at > until || (held && !shouts(w))) return true
        w.at = Math.max(w.at, now)
        if (coming && !said.has(w.line)) {
          w.waited += dt
          return true
        }
        // Nobody speaks over anybody: a line begins when the one before it is out, whatever either has waited for.
        if (!shouts(w) && spokenUntil + V.yields.betweenSeconds > w.at) {
          w.at = spokenUntil + V.yields.betweenSeconds
          if (w.at > until) return true
        }
        if (begin(w)) {
          out.push({ line: w.line, at: w.at })
          if (!shouts(w)) spokenUntil = Math.max(spokenUntil, w.at + secondsOf(w.line))
        }
        return false
      })
      return out
    },
  }
}
