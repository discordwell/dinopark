/**
 * Unit `shell`. Sound nine, step 3 (R139 read strictly, R154; stranger R: "No sound at all came before any of the seven
 * catches."): a striker's second in your frame before it may strike, heard where it stands and rising to the strike
 * (COMING_SOUND). Each animal coming (the scene's `coming`, the share of that second) is one held sound, moved with it
 * every frame; it rises with the share and stays risen while the animal stays coming, and goes when it leaves your
 * frame or strikes.
 */
import { COMING_SOUND, KINDS } from '../../core/data/sound.ts'
import type { HeldStart } from './feeding.ts'
import { type Ear, held, type Held, heldHeard } from './held.ts'
import type { HeardAnimal } from './scene.ts'
import { filter, gain, noise, osc, type Strike } from './synth.ts'

export interface Coming {
  /** The animals coming now (each with its `coming` share), heard by `ear`. */
  update(coming: readonly HeardAnimal[], ear: Ear | null, now: number): HeldStart[]
  stop(now: number): HeldStart[]
}

/** Long enough for any approach: its sources run this long and are stopped with it. */
const FOREVER = 600

interface Voice {
  readonly sound: Held
  readonly band: BiquadFilterNode
  readonly rattle: OscillatorNode
  readonly growl: OscillatorNode
  readonly level: GainNode
  readonly ends: readonly AudioScheduledSourceNode[]
  readonly low: number
}

export function createComing(ctx: BaseAudioContext, into: AudioNode, reverb: AudioNode, rng: () => number): Coming {
  const C = COMING_SOUND
  const on = new Map<string, Voice>()
  const end = (key: string, v: Voice, now: number): void => {
    v.sound.stop(now, C.outSeconds)
    for (const n of v.ends) n.stop(now + C.outSeconds + 0.05)
    on.delete(key)
  }
  return {
    update(coming, ear, now) {
      const started: HeldStart[] = []
      const keep = new Set(coming.map((a) => a.key ?? ''))
      for (const [key, v] of on) {
        if (keep.has(key)) continue
        end(key, v, now)
        started.push({ key: 'animal.coming:stop', gain: 0, pan: 0 })
      }
      for (const a of coming) {
        const key = a.key ?? ''
        const share = Math.max(0, Math.min(1, a.coming ?? 0))
        let v = on.get(key)
        if (!v) {
          const size = KINDS[a.kind].size - KINDS.velociraptor.size
          const sound = held(ctx, into, reverb, C.law, C.level * Math.max(1, 1 + C.sizeGain * size), now, C.inSeconds)
          const s: Strike = { ctx, out: sound.input, t: now, rng }
          const level = gain(ctx, C.startShare)
          level.connect(sound.input)
          // The rattle: air through the throat's band, beaten.
          const air = noise(s, now, FOREVER)
          const band = filter(ctx, 'bandpass', C.bandHz[0], C.bandQ)
          const beat = gain(ctx, 1 - C.rattle / 2)
          const rattle = osc(s, 'square', C.rattleHz[0], now, FOREVER)
          rattle.connect(gain(ctx, C.rattle / 2)).connect(beat.gain)
          air.connect(band).connect(gain(ctx, C.air)).connect(beat)
          beat.connect(level)
          // The growl under it, lower for a larger animal.
          const low = 2 ** ((C.sizeCents * size) / 1200)
          const growl = osc(s, 'sawtooth', C.growlHz[0] * low, now, FOREVER)
          growl.connect(filter(ctx, 'lowpass', C.growlLowpassHz)).connect(gain(ctx, C.growl)).connect(beat)
          v = { sound, band, rattle, growl, level, ends: [air, rattle, growl], low }
          on.set(key, v)
          const h = heldHeard(C.law, a.at, ear)
          started.push({ key: 'animal.coming', gain: h.gain, pan: h.pan, ahead: h.ahead, metres: h.metres, ...(a.key ? { who: a.key } : {}) })
        }
        v.sound.move(a.at, ear, now)
        const to = (range: readonly number[]): number => range[0]! + (range[1]! - range[0]!) * share
        v.band.frequency.setTargetAtTime(to(C.bandHz), now, C.glideSeconds)
        v.rattle.frequency.setTargetAtTime(to(C.rattleHz), now, C.glideSeconds)
        v.growl.frequency.setTargetAtTime(to(C.growlHz) * v.low, now, C.glideSeconds)
        v.level.gain.setTargetAtTime(C.startShare + (1 - C.startShare) * share, now, C.glideSeconds)
      }
      return started
    },
    stop(now) {
      const was = on.size > 0
      for (const [key, v] of on) end(key, v, now)
      return was ? [{ key: 'animal.coming:stop', gain: 0, pan: 0 }] : []
    },
  }
}
