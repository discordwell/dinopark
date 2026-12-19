/**
 * Unit `shell`. Sound seven, 05 rule 3 (the owner, 2026-12-19: "yes you can take a hit yourself."): your breath while
 * you are hurt, for as long as you are (the scene's `hurt`). It is the one sound that says the next hit kills, so it
 * never stops while the state lasts; it sits low and dark under the night and steps aside whenever an animal sounds
 * (`duck`), and it eases toward the quiet mend. When the state ends it stops; the mend (or a man's scene) says the rest.
 * Sound eleven: and your heart under it, racing from the blow and slowing toward the mend (heartPaceOf).
 */
import { HURT } from '../../core/data/sound.ts'
import { YOU_HURT } from '../../core/data/breach.ts'
import type { HeldStart } from './feeding.ts'
import { between, filter, gain, formantVoice, swell, type Strike } from './synth.ts'
import { breathe, heartbeat } from './voices.ts'

export interface Hurting {
  /** `seconds` you have been hurt, or undefined when you are well. */
  update(seconds: number | undefined, now: number, until: number): HeldStart[]
  /** An animal near you sounds from `at`: the breath steps aside for it. */
  duck(at: number): void
  /** Stopped at once (the night left). */
  stop(now: number): HeldStart[]
}

/** How far into the quiet stretch's last `HURT.ease.seconds` you are, 0 to 1. */
export const easeOf = (seconds: number): number => Math.max(0, Math.min(1, (seconds - (YOU_HURT.mendQuietSeconds - HURT.ease.seconds)) / HURT.ease.seconds))

/**
 * Sound eleven: your heart's pace `seconds` after the blow, beats a minute (HURT.heart.bpm): racing at the blow, settled
 * after `settleSeconds`, and slowing toward the mend's pace over the quiet stretch's ease.
 */
export function heartPaceOf(seconds: number): number {
  const B = HURT.heart.bpm
  const settled = Math.min(1, Math.max(0, seconds) / HURT.heart.settleSeconds)
  return B.blow + (B.steady - B.blow) * settled + (B.mended - B.steady) * easeOf(seconds)
}

export function createHurt(ctx: BaseAudioContext, into: AudioNode, rng: () => number): Hurting {
  let on: { fade: GainNode; aside: GainNode; next: number; inward: boolean; beat: number; heart: GainNode } | null = null
  const B = HURT.breath
  const H = HURT.heart
  const end = (now: number): void => {
    if (!on) return
    on.fade.gain.cancelScheduledValues(now)
    on.fade.gain.setValueAtTime(on.fade.gain.value, now)
    on.fade.gain.linearRampToValueAtTime(0, now + 0.12)
    on.heart.gain.cancelScheduledValues(now)
    on.heart.gain.setValueAtTime(on.heart.gain.value, now)
    on.heart.gain.linearRampToValueAtTime(0, now + 0.12)
    on = null
  }
  return {
    update(seconds, now, until) {
      if (seconds === undefined) {
        const was = on !== null
        end(now)
        return was ? [{ key: 'player.hurt:stop', gain: 0, pan: 0 }] : []
      }
      const started: HeldStart[] = []
      if (!on) {
        const fade = gain(ctx, 0)
        const aside = gain(ctx, 1)
        const start = now + Math.max(0, B.startSeconds - seconds)
        fade.gain.setValueAtTime(0, now)
        fade.gain.setValueAtTime(0, start)
        fade.gain.linearRampToValueAtTime(B.level, start + B.inSeconds)
        let dark: AudioNode = fade
        for (let i = 0; i < B.lowpasses; i++) dark = dark.connect(filter(ctx, 'lowpass', B.lowpassHz, 0.6))
        dark.connect(aside).connect(into)
        // Sound eleven: the heart, under the same fade and stepping aside with the breath, from just after the blow.
        const heart = gain(ctx, 0)
        heart.gain.setValueAtTime(0, now)
        heart.gain.setValueAtTime(H.level, now + Math.max(0, H.startSeconds - seconds))
        heart.connect(aside)
        on = { fade, aside, next: start, inward: true, beat: now + Math.max(0, H.startSeconds - seconds), heart }
        started.push({ key: 'player.hurt:breath', gain: B.level, pan: 0 })
      }
      const ease = easeOf(seconds)
      on.beat = Math.max(on.beat, now)
      while (on.beat < until) {
        const pace = heartPaceOf(seconds + (on.beat - now))
        heartbeat({ ctx, out: on.heart, t: on.beat, rng }, H.beat * (1 - (1 - HURT.ease.softer) * easeOf(seconds + (on.beat - now))))
        on.beat += 60 / pace
      }
      on.next = Math.max(on.next, now)
      while (on.next < until) {
        const cycle = between(rng, B.cycle) * (1 + (HURT.ease.slower - 1) * ease)
        const length = cycle * (on.inward ? B.inShare : 1 - B.inShare)
        const peak = (0.8 + rng() * 0.4) * (1 - (1 - HURT.ease.softer) * ease)
        const s: Strike = { ctx, out: on.fade, t: on.next, rng }
        breathe(s, on.inward, length, peak, B.formants, B.formantQ, B.inLift)
        // Now and then the breath out catches on a voiced hitch in the throat.
        if (!on.inward && rng() < B.hitch.chance * (1 - ease)) {
          const h = B.hitch
          const t = on.next + length * (0.15 + rng() * 0.4)
          const { level } = formantVoice(s, h.hz * (0.9 + rng() * 0.2), h.formants, h.q, t, h.seconds)
          swell(level.gain, t, h.gain, 0.015, h.seconds, h.seconds * 0.4)
        }
        on.next += length + (on.inward ? 0 : between(rng, B.restSeconds))
        on.inward = !on.inward
      }
      return started
    },
    duck(at) {
      if (!on) return
      const D = HURT.duck
      const g = on.aside.gain
      g.cancelScheduledValues(at)
      g.setValueAtTime(g.value, at)
      g.linearRampToValueAtTime(D.to, at + D.downSeconds)
      g.setValueAtTime(D.to, at + D.downSeconds + D.holdSeconds)
      g.linearRampToValueAtTime(1, at + D.downSeconds + D.holdSeconds + D.backSeconds)
    },
    stop(now) {
      const was = on !== null
      end(now)
      return was ? [{ key: 'player.hurt:stop', gain: 0, pan: 0 }] : []
    },
  }
}
