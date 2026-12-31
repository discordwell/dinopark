/** The rain that falls through an iron grate on to a tunnel's floor, heard from there while he is near it (TUNNEL_SOUND.rain): drops on wet gravel and in the water they have made. It thins while something stands over the bars. */
import { TUNNEL_SOUND } from '../../core/data/sound.ts'
import { heldAt, type HeldStart } from './feeding.ts'
import { type Ear, held, type Held } from './held.ts'
import { between, envelope, filter, gain, noise, osc, type Strike, strike } from './synth.ts'
import type { Under } from './underEarth.ts'
import { tick } from './voices.ts'

export interface GrateRain {
  update(under: Under | undefined, ear: Ear | null, now: number, until: number): HeldStart[]
  stop(now: number): HeldStart[]
}

const R = TUNNEL_SOUND.rain
/** A drop into standing water: a small note that runs up. */
function plip(s: Strike, t: number): void {
  const hz = between(s.rng, R.plip.hz), o = osc({ ...s, t }, 'sine', hz, t, R.plip.seconds), e = envelope(s.ctx)
  o.frequency.setValueAtTime(hz, t)
  o.frequency.exponentialRampToValueAtTime(hz * R.plip.rise, t + R.plip.seconds)
  strike(e.gain, t, R.plip.gain * (0.4 + 0.6 * s.rng()), 0.002, R.plip.seconds)
  o.connect(e).connect(s.out)
}

export function createGrateRain(ctx: BaseAudioContext, into: AudioNode, reverb: AudioNode, rng: () => number): GrateRain {
  let on: { readonly key: string; readonly at: { readonly x: number; readonly z: number }; readonly sound: Held; readonly falls: GainNode; readonly source: AudioBufferSourceNode; next: number } | null = null
  const end = (now: number): HeldStart[] => {
    if (on === null) return []
    const was = on.sound.heard
    on.sound.stop(now, R.outSeconds)
    on.source.stop(now + R.outSeconds + 0.05)
    on = null
    return [heldAt('grate.rain:stop', was)]
  }
  return {
    update(under, ear, now, until) {
      const near = under?.rain !== true || ear === null ? undefined : under.grates.find((g) => Math.hypot(g.at.x - ear.x, g.at.z - ear.z) < R.metres), key = near === undefined ? '' : `${near.at.x},${near.at.z}`, said: HeldStart[] = []
      if (on !== null && on.key !== key) said.push(...end(now))
      if (near === undefined) return said
      if (on === null) {
        const sound = held(ctx, into, reverb, R.law, R.level, now, R.inSeconds), falls = gain(ctx, 1), source = noise({ ctx, out: falls, t: now, rng }, now, 1e6)
        falls.connect(sound.input)
        source.connect(filter(ctx, 'bandpass', R.hiss.hz, R.hiss.q)).connect(gain(ctx, R.hiss.gain)).connect(falls)
        on = { key, at: near.at, sound, falls, source, next: now }
        said.push(heldAt('grate.rain', sound.move(near.at, ear, now)))
      }
      on.sound.move(on.at, ear, now)
      on.falls.gain.setTargetAtTime(1 - R.shut * Math.min(1, near.shut * 1.6), now, 0.06)
      for (on.next = Math.max(on.next, now); on.next < until; on.next += (rng() * 2) / R.drops) {
        const s: Strike = { ctx, out: on.falls, t: on.next, rng }
        if (rng() < R.plip.share) plip(s, on.next)
        else tick(s, between(rng, R.patter.hz), R.patter.seconds, R.patter.gain * (0.3 + 0.7 * rng()), R.patter.q)
      }
      return said
    },
    stop: end,
  }
}
