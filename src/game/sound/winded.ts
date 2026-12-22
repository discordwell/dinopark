/**
 * Unit `shell`. R224 (2026-12-22, the coordinating session's; night-step-53: "I held Shift to run away and my feet only
 * walked. I was out of breath and nothing had told me."): your breath as you run and as you get it back, at you. It is as
 * heavy as the breath you have left is short (src/core/breach/breath.ts), so it tells you before your legs do: coming up
 * through a run, short and rasping over its last seconds, a choke as it gives out, then hard panting for as long as you
 * cannot run, easing as you can. It steps down for an animal's sound (NIGHT_ORDER `breath`) and leaves the top of the
 * night, where a hiss and claws are, clear. The hands heave on the same clock (src/game/fp/heave.ts).
 *
 * It takes the place of the breath that built with the seconds the run key had been held (2026-12-17): that one began to
 * die away as the run gave out, so a spent runner heard himself recover.
 */
import type { Breathing } from '../../contract/view.ts'
import { BREATH_LEFT } from '../../core/data/breach.ts'
import { VOICES } from '../../core/data/sound.ts'
import { heldAtYou, type HeldStart } from './feeding.ts'
import { envelope, filter, formantVoice, gain, noise, swell, type Strike } from './synth.ts'
import { breathe } from './voices.ts'

export interface Winded {
  /** Your breathing now, or undefined while it is easy. */
  update(breathing: Breathing | undefined, now: number, until: number): HeldStart[]
  /** The gain it steps aside through, or null while it is not heard. */
  aside(): AudioParam | null
  /** Whether it is the breath heard now, so a hurt one is not heard over it. */
  heard(): boolean
  stop(now: number): HeldStart[]
}

const { cycleSeconds: CYCLE, inShare: IN } = BREATH_LEFT
/** When half breath `n` begins on the night's clock: an even one is a breath in, the odd one after it the breath out. */
const begins = (n: number): number => Math.floor(n / 2) * CYCLE + (n % 2 === 0 ? 0 : CYCLE * IN)

export function createWinded(ctx: BaseAudioContext, into: AudioNode, rng: () => number): Winded {
  const V = VOICES.breath
  let on: { readonly out: GainNode; readonly aside: GainNode; next: number } | null = null
  /** What the player has been told by it: 'short' from the run's last seconds, 'spent' while they cannot run. */
  let said: 'short' | 'spent' | null = null
  const quiet = (now: number): void => {
    if (!on) return
    on.out.gain.cancelScheduledValues(now)
    on.out.gain.setTargetAtTime(0, now, V.offSeconds / 3)
    on = null
  }
  const strike = (t: number): Strike => ({ ctx, out: on!.out, t, rng })
  /** The run giving out: the breath caught and dragged back in. */
  const choke = (now: number): void => {
    const c = V.choke
    const catches = noise(strike(now), now, c.catchSeconds)
    const e = envelope(ctx)
    swell(e.gain, now, c.catch, 0.008, c.catchSeconds, c.catchSeconds * 0.5)
    catches.connect(filter(ctx, 'bandpass', c.catchHz, 2)).connect(e).connect(on!.out)
    breathe(strike(now + c.dragAt), true, c.dragSeconds, c.drag, V.formants, V.formantQ)
    const { source, level } = formantVoice(strike(now + c.dragAt), c.wheezeHz[0], V.formants, 6, now + c.dragAt, c.dragSeconds)
    source.frequency.linearRampToValueAtTime(c.wheezeHz[1], now + c.dragAt + c.dragSeconds)
    swell(level.gain, now + c.dragAt, c.wheeze, c.dragSeconds * 0.5, c.dragSeconds, c.dragSeconds * 0.3)
  }
  const say = (next: typeof said, level: number): HeldStart[] => {
    if (next === said) return []
    const was = said
    said = next
    return [...(was === 'spent' ? [heldAtYou('breath.spent:stop', 0)] : []), ...(next === null || (next === 'short' && was === 'spent') ? [] : [heldAtYou(`breath.${next}`, level)])]
  }
  return {
    update(breathing, now, until) {
      if (breathing === undefined || breathing.heavy <= V.leastHeavy) {
        quiet(now)
        return say(null, 0)
      }
      const { heavy, spent, clock } = breathing
      if (!on) {
        const aside = gain(ctx, 1)
        const out = gain(ctx, 0)
        let dark: AudioNode = out
        for (let i = 0; i < V.lowpasses; i++) dark = dark.connect(filter(ctx, 'lowpass', V.lowpassHz, 0.6))
        dark.connect(aside).connect(into)
        on = { out, aside, next: 0 }
      }
      const level = V.level * (V.easyShare + (1 - V.easyShare) * heavy) * Math.min(1, heavy / BREATH_LEFT.shortShare)
      on.out.gain.setTargetAtTime(level, now, 0.08)
      const told = said
      const started = say(spent ? 'spent' : heavy >= BREATH_LEFT.shortShare ? 'short' : heavy < BREATH_LEFT.shortShare / 2 || said === 'spent' ? null : said, level)
      if (spent && told !== 'spent') {
        choke(now)
        // The choke is a breath in: the next is out.
        on.next = Math.max(on.next, 2 * Math.ceil((clock + V.choke.dragAt + V.choke.dragSeconds) / CYCLE) - 1)
      }
      // The half breaths that begin from here to `until`, each once. A clock that has jumped (a night loaded) starts again.
      const ahead = until - now
      if (begins(on.next) < clock || begins(on.next) > clock + 2 * CYCLE + V.choke.dragSeconds + 1) {
        on.next = 2 * Math.floor(clock / CYCLE)
        while (begins(on.next) < clock) on.next++
      }
      while (begins(on.next) < clock + ahead) {
        const inward = on.next % 2 === 0
        const t = now + Math.max(0, begins(on.next) - clock)
        const seconds = CYCLE * (inward ? IN : 1 - IN)
        breathe(strike(t), inward, seconds, 0.85 + rng() * 0.3, V.formants, V.formantQ)
        // Short of it, the breath in rasps; spent, each breath out has the voice in it.
        const rough = Math.max(0, (heavy - BREATH_LEFT.shortShare) / (1 - BREATH_LEFT.shortShare))
        if (rough > 0.05 && (inward || spent)) {
          const r = inward ? V.rasp : V.groan
          const { source, level: voice } = formantVoice(strike(t), r.hz * (0.95 + rng() * 0.1), r.formants, r.q, t, seconds)
          source.frequency.linearRampToValueAtTime(r.hz * r.bend, t + seconds)
          swell(voice.gain, t, r.gain * rough, seconds * 0.4, seconds * 0.9, seconds * 0.4)
        }
        on.next++
      }
      return started
    },
    aside: () => on?.aside.gain ?? null,
    heard: () => said !== null,
    stop(now) {
      quiet(now)
      return say(null, 0)
    },
  }
}
