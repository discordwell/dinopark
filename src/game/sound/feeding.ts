/**
 * Unit `shell`. R89: the animals eating in the night, each a place (held.ts) heard while it eats:
 * a run of acts drawn at random (FEED in src/core/data/sound.ts), never on a beat, cut the moment
 * its head comes up. Which animals eat, and where, is the scene's (scene.ts `feeding`).
 */
import { FEED, KINDS } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { type Ear, held, type Held, heldHeard } from './held.ts'
import { between, envelope, filter, gain, noise, osc, type Strike, strike, swell, tremolo } from './synth.ts'
import { callOf, type AnimalKind } from './voices.ts'

/** An animal eating, by the group it eats with (`key`: a pack eats as one), heard from its nearest animal. */
export interface Eating {
  readonly key: string
  readonly at: Vec2
  readonly kind: AnimalKind
}

/** A held sound starting or stopping, for the log a driver reads (window.__heard). */
export interface HeldStart {
  readonly key: string
  readonly gain: number
  readonly pan: number
  /** Sound twelve: for a step or a chuckle scheduled ahead of the frame, the clock time it is heard; absent, now. */
  readonly at?: number
  /** Sound twelve: how far off, metres, when placed. */
  readonly metres?: number
  /**
   * In the night, as a cue is logged (sound.ts): how far ahead (1) or behind (-1) it is heard, with `metres`, and `placed`
   * false for one at you (your breath). A stop is heard where its sound last was. Absent on a day screen, which has no
   * facing: heard by its side alone. 2026-12-20 (check-step-r1 (d): `animal.feed loud 0.122 left` had no near or far).
   */
  readonly ahead?: number
  readonly placed?: boolean
  /** Over your head, through the earth (SoundCue.over). */
  readonly over?: true
  /** Sound twelve: whose (HeardAnimal.key), for a step or a chuckle. */
  readonly who?: string
}

/** A held sound's start or stop in the night, heard from where `h` says (held.ts heldHeard, engine.ts hearCue). */
export const heldAt = (key: string, h: { readonly gain: number; readonly pan: number; readonly ahead: number; readonly metres: number; readonly over?: true }): HeldStart => ({
  key,
  gain: h.gain,
  pan: h.pan,
  ahead: h.ahead,
  metres: h.metres,
  placed: true,
  ...(h.over === undefined ? {} : { over: true }),
})

/** A held sound's start or stop at you, with no place: your breath, your boots. */
export const heldAtYou = (key: string, gain: number): HeldStart => ({ key, gain, pan: 0, placed: false })

type Act = keyof typeof FEED.weights
const ACTS = Object.keys(FEED.weights) as Act[]

function draw(rng: () => number, after: Act | null): Act {
  // Never the same act twice running but a chew (a run of chews is its own act).
  const choices = ACTS.filter((a) => a !== after || a === 'chew')
  const total = choices.reduce((n, a) => n + FEED.weights[a], 0)
  let r = rng() * total
  for (const a of choices) {
    r -= FEED.weights[a]
    if (r <= 0) return a
  }
  return choices[choices.length - 1]!
}

/** One act from `s.t`, at the pace and pitch of an animal of `kind` (its `size`); returns how long it takes. */
function act(s: Strike, which: Act, size: number, kind: AnimalKind): number {
  const slow = 0.7 + size * 0.6
  const low = 1.3 - size * 0.5
  const { ctx, rng } = s
  switch (which) {
    case 'tear': {
      const v = FEED.tear
      const seconds = between(rng, v.seconds) * slow
      const n = noise(s, s.t, seconds)
      const rip = tremolo(s, between(rng, v.ripHz) / slow, 0.8, seconds, 'sawtooth')
      const e = envelope(ctx)
      swell(e.gain, s.t, between(rng, v.level), seconds * 0.15, seconds, seconds * 0.3)
      const band = filter(ctx, 'bandpass', v.hz * low * (0.8 + rng() * 0.4), v.q)
      band.frequency.setValueAtTime(band.frequency.value * 0.8, s.t)
      band.frequency.linearRampToValueAtTime(band.frequency.value * 1.25, s.t + seconds)
      n.connect(band).connect(rip).connect(e).connect(s.out)
      // The flesh gives at the end, sometimes.
      if (rng() < v.give) {
        const t = s.t + seconds
        const g = osc(s, 'sine', v.giveHz * low, t, 0.15)
        const ge = envelope(ctx)
        strike(ge.gain, t, 0.5, 0.004, 0.15)
        g.connect(ge).connect(s.out)
      }
      return seconds
    }
    case 'chew': {
      const v = FEED.chew
      const count = Math.round(between(rng, v.count))
      let t = s.t
      for (let i = 0; i < count; i++) {
        const n = noise(s, t, v.seconds * slow)
        const e = envelope(ctx)
        swell(e.gain, t, between(rng, v.level), 0.01, v.seconds * slow, v.seconds * 0.6)
        n.connect(filter(ctx, 'bandpass', v.hz * low * (0.8 + rng() * 0.4), v.q)).connect(e).connect(s.out)
        t += between(rng, v.every) * slow
      }
      return t - s.t
    }
    case 'bone': {
      const v = FEED.bone
      const cracks = Math.round(between(rng, v.cracks))
      let t = s.t
      for (let i = 0; i < cracks; i++) {
        const c = noise(s, t, 0.014)
        const e = envelope(ctx)
        strike(e.gain, t, 1, 0.0005, 0.014)
        c.connect(filter(ctx, 'bandpass', v.hz * (0.7 + rng() * 0.6), 3)).connect(gain(ctx, 3)).connect(e).connect(s.out)
        t += between(rng, v.gapSeconds)
      }
      const g = noise(s, t, v.grindSeconds * slow)
      const ge = envelope(ctx)
      swell(ge.gain, t, v.grind, 0.02, v.grindSeconds * slow, 0.06)
      g.connect(filter(ctx, 'bandpass', v.grindHz * low, 1.2)).connect(ge).connect(s.out)
      return t - s.t + v.grindSeconds * slow
    }
    case 'shift': {
      const v = FEED.shift
      const seconds = v.seconds * slow
      const thud = osc(s, 'sine', (v.hz * 1.5) / slow, s.t, seconds)
      thud.frequency.exponentialRampToValueAtTime(v.hz / slow, s.t + seconds * 0.5)
      const te = envelope(ctx)
      strike(te.gain, s.t, v.thud, 0.01, seconds)
      thud.connect(te).connect(s.out)
      const scuff = noise(s, s.t + 0.03, v.scuffSeconds)
      const se = envelope(ctx)
      swell(se.gain, s.t + 0.03, v.scuff, 0.05, v.scuffSeconds, 0.12)
      scuff.connect(filter(ctx, 'bandpass', v.scuffHz * low, 0.9)).connect(se).connect(s.out)
      return seconds
    }
    case 'breath': {
      const v = FEED.breath
      const seconds = between(rng, v.seconds) * slow
      const n = noise(s, s.t, seconds)
      const e = envelope(ctx)
      swell(e.gain, s.t, v.level, seconds * 0.2, seconds, seconds * 0.5)
      n.connect(filter(ctx, 'bandpass', v.hz * low, v.q)).connect(e).connect(s.out)
      return seconds
    }
    case 'pause':
      return between(rng, FEED.pause.seconds) * slow
    // Round six: its own voice now and then, low, so the eating is heard as an animal's.
    case 'voice': {
      const g = gain(ctx, FEED.voice.level)
      g.connect(s.out)
      callOf({ ...s, out: g }, kind)
      return FEED.voice.seconds * slow
    }
  }
}

interface Voice {
  readonly sound: Held
  readonly kind: AnimalKind
  readonly size: number
  next: number
  last: Act | null
}

export interface Feeding {
  /** The eaters now, heard by `ear`: who starts, who goes on, who stops (their head up). */
  update(eating: readonly Eating[], ear: Ear | null, now: number, until: number): HeldStart[]
  /** Every eating voice stopped at once (the night left); returns their stops for the log. */
  stop(now: number): HeldStart[]
}

export function createFeeding(ctx: BaseAudioContext, into: AudioNode, reverb: AudioNode, rng: () => number): Feeding {
  const voices = new Map<string, Voice>()
  const law = { nearMetres: FEED.nearMetres, power: FEED.power }
  return {
    update(eating, ear, now, until) {
      const started: HeldStart[] = []
      const heard = eating
        .map((e) => ({ e, metres: ear ? Math.hypot(e.at.x - ear.x, e.at.z - ear.z) : 0 }))
        .filter(({ metres }) => metres <= FEED.metres)
        .sort((a, b) => a.metres - b.metres)
        .slice(0, FEED.voices)
      const keep = new Set(heard.map(({ e }) => e.key))
      for (const [key, v] of voices) {
        if (keep.has(key)) continue
        // Its head is up (or it is gone): the eating stops dead.
        v.sound.stop(now, FEED.cutSeconds)
        voices.delete(key)
        started.push(heldAt('animal.feed:stop', v.sound.heard))
      }
      for (const { e } of heard) {
        let v = voices.get(e.key)
        if (!v) {
          v = { sound: held(ctx, into, reverb, law, FEED.level, now, FEED.inSeconds), kind: e.kind, size: KINDS[e.kind].size, next: now + rng() * 0.3, last: null }
          voices.set(e.key, v)
          started.push({ ...heldAt('animal.feed', heldHeard(law, e.at, ear)), who: e.key })
        }
        v.sound.move(e.at, ear, now)
        v.next = Math.max(v.next, now)
        while (v.next < until) {
          const which = draw(rng, v.last)
          v.next += act({ ctx, out: v.sound.input, t: v.next, rng }, which, v.size, v.kind)
          v.last = which
        }
      }
      return started
    },
    stop(now) {
      const stopped = [...voices.values()].map((v): HeldStart => {
        v.sound.stop(now, FEED.cutSeconds)
        return heldAt('animal.feed:stop', v.sound.heard)
      })
      voices.clear()
      return stopped
    },
  }
}
