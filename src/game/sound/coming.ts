/**
 * Unit `shell`. Sound nine, step 3 (R139 read strictly, R154; stranger R: "No sound at all came before any of the seven
 * catches."): a striker's second in your frame before it may strike, heard where it stands and rising to the strike
 * (COMING_SOUND). Each animal coming (the scene's `coming`, the share of that second) is one held sound, moved with it
 * every frame; it rises with the share and stays risen while the animal stays coming, and goes when it leaves your
 * frame or strikes.
 */
import { COMING_SOUND, GROWL, KINDS } from '../../core/data/sound.ts'
import type { EarsMode } from './out.ts'
import { heldAt, type HeldStart } from './feeding.ts'
import { type Ear, held, type Held, heldHeard } from './held.ts'
import type { HeardAnimal } from './scene.ts'
import { filter, gain, noise, osc, type Strike } from './synth.ts'

export interface Coming {
  /**
   * The animals coming now (each with its `coming` share), heard by `ear`. Sound fifteen (GROWL): those in `growling` are
   * growling, the rules' growl rising to its bite (heard as `animal.growl:held`); within GROWL.reachMetres each is close-miked.
   */
  update(coming: readonly HeardAnimal[], ear: Ear | null, now: number, growling?: ReadonlySet<string>, mode?: EarsMode): HeldStart[]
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
  /** Sound sixteen: its throat's band and its rattle's beat, lower and slower for a larger animal (COMING_SOUND.sizeBandCents, sizeRattle). */
  readonly bandLow: number
  readonly rattleLow: number
  /** Sound fifteen: its breath and snarl opened in biting reach (GROWL.close), and whether it is now. */
  readonly close: GainNode
  near: boolean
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
    update(coming, ear, now, growling = new Set<string>(), mode: EarsMode = 'speakers') {
      const started: HeldStart[] = []
      const keep = new Set(coming.map((a) => a.key ?? ''))
      for (const [key, v] of on) {
        if (keep.has(key)) continue
        end(key, v, now)
        started.push({ ...heldAt('animal.coming:stop', v.sound.heard), ...(key ? { who: key } : {}) })
      }
      for (const a of coming) {
        const key = a.key ?? ''
        const share = Math.max(0, Math.min(1, a.coming ?? 0))
        let v = on.get(key)
        if (!v) {
          const size = KINDS[a.kind].size - KINDS.velociraptor.size
          const sound = held(ctx, into, reverb, C.law, C.level * Math.max(1, 1 + C.sizeGain * size), now, C.inSeconds, mode)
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
          growl.connect(filter(ctx, 'lowpass', C.growlLowpassHz)).connect(gain(ctx, C.growl * (1 + C.sizeGrowl * size))).connect(beat)
          // Sound fifteen: in biting reach, its breath and snarl open over the growl (GROWL.close).
          const G = GROWL.close
          const close = gain(ctx, 0)
          const snarl = noise(s, now, FOREVER)
          snarl.connect(filter(ctx, 'bandpass', G.hz, G.q)).connect(close).connect(beat)
          const bandLow = 2 ** ((C.sizeBandCents * size) / 1200)
          const rattleLow = Math.max(0.2, 1 + C.sizeRattle * size)
          v = { sound, band, rattle, growl, level, ends: [air, rattle, growl, snarl], low, bandLow, rattleLow, close, near: false }
          on.set(key, v)
          const h = heldHeard(C.law, a.at, ear)
          started.push({ ...heldAt(growling.has(key) ? 'animal.growl:held' : 'animal.coming', h), ...(a.key ? { who: a.key } : {}) })
        }
        const h = v.sound.move(a.at, ear, now, a.walled === true)
        const near = h.metres <= GROWL.reachMetres
        if (near !== v.near) {
          v.near = near
          v.close.gain.setTargetAtTime(near ? GROWL.close.gain : 0, now, GROWL.close.inSeconds / 3)
          if (near) started.push({ ...heldAt('animal.growl:close', h), ...(a.key ? { who: a.key } : {}) })
        }
        const to = (range: readonly number[]): number => range[0]! + (range[1]! - range[0]!) * share
        v.band.frequency.setTargetAtTime(to(C.bandHz) * v.bandLow, now, C.glideSeconds)
        v.rattle.frequency.setTargetAtTime(to(C.rattleHz) * v.rattleLow * (v.near ? GROWL.closeRattle : 1), now, C.glideSeconds)
        v.growl.frequency.setTargetAtTime(to(C.growlHz) * v.low, now, C.glideSeconds)
        v.level.gain.setTargetAtTime(C.startShare + (1 - C.startShare) * share, now, C.glideSeconds)
      }
      return started
    },
    stop(now) {
      const stopped = [...on].map(([key, v]) => ({ ...heldAt('animal.coming:stop', v.sound.heard), ...(key ? { who: key } : {}) }))
      for (const [key, v] of on) end(key, v, now)
      return stopped
    },
  }
}
