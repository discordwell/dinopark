/**
 * Unit `shell`. The beds under the cues: the day (a breeze, birds, the crowd, an animal's far call)
 * and the night (a floor, wind, insects that hush near a hunter, the park's own things broken, far
 * calls that place the animals), and the room after the claw. Each runs from its start until it is
 * stopped, scheduling a little ahead of the clock.
 */
import { DAY_BED, DAY_BED_PARK, DAY_CUES, DAY_VOICES, FB_SOUND, ISLAND_BED, MIX, NIGHT_BED, RAIN } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { herdsHeard, onScreen, pensHeard } from './heard.ts'
import type { SoundScene } from './scene.ts'
import { bentBy, between, filter, formantVoice, envelope, gain, noise, osc, pick, type Strike, strike, swell, tremolo } from './synth.ts'
import { callOf, chimeOf, tick } from './voices.ts'
import type { HeldStart } from './feeding.ts'
import { SPOKEN, speakerPost, type NightTuning } from './hush.ts'

/** How a bed reaches the engine: `place` gives the node to play into for a sound at `at` (null: everywhere) at `volume`; `reverb` is the space's reverb. */
export interface Hearing {
  readonly place: (at: Vec2 | null, volume: number) => AudioNode
  readonly reverb: AudioNode
}

export interface Bed {
  update(scene: SoundScene, now: number, until: number): void
  /** Down to silence from `at`: at once (`hard`), or by a short fade. */
  stop(at: number, hard: boolean): void
}

/** A bed's own level, stopped hard or faded, with the endless sources it must stop. */
function bedBus(ctx: BaseAudioContext, out: AudioNode, at: number, rise = MIX.bedRise / 3) {
  const level = gain(ctx, 0)
  level.connect(out)
  level.gain.setTargetAtTime(1, at, rise)
  const sources: AudioScheduledSourceNode[] = []
  return {
    level,
    sources,
    stop(t: number, hard: boolean) {
      level.gain.cancelScheduledValues(t)
      level.gain.setValueAtTime(level.gain.value, t)
      const end = t + (hard ? MIX.declick : MIX.bedFall * 3)
      level.gain.linearRampToValueAtTime(0, end)
      for (const src of sources) src.stop(end + MIX.declick)
    },
  }
}

/** A bed's parts, each into its own gain, so the sounds page can hear one alone (the scene's `solo`). */
function partsOf<P extends string>(ctx: BaseAudioContext, into: AudioNode, names: readonly P[]) {
  const parts = Object.fromEntries(
    names.map((name) => {
      const g = gain(ctx, 1)
      g.connect(into)
      return [name, g]
    }),
  ) as Record<P, GainNode>
  let heard: string | undefined
  return {
    parts,
    /** Only `only` heard (a name of none of the parts silences them all); undefined or `park`, all of them. */
    solo(only: string | undefined, now: number): void {
      if (only === heard) return
      heard = only
      for (const name of names) parts[name].gain.setValueAtTime(!only || only === 'park' || only === name ? 1 : 0, now)
    },
  }
}

/** Wind or breeze: two noises, left and right, through low-passes that gust. */
function gusts(s: Strike, sources: AudioScheduledSourceNode[], into: AudioNode, w: { readonly gain: number; readonly lowHz: number; readonly highHz: number; readonly least: number }) {
  const sides = [-0.7, 0.7].map((pan) => {
    const n = noise(s, s.t, 1e6)
    sources.push(n)
    const lp = filter(s.ctx, 'lowpass', w.lowHz, 0.5)
    const g = gain(s.ctx, w.gain * w.least)
    n.connect(lp).connect(g).connect(new StereoPannerNode(s.ctx, { pan })).connect(into)
    return { lp, g }
  })
  return (t: number) => {
    for (const { lp, g } of sides) {
      const k = s.rng()
      const seconds = 2 + s.rng() * 4
      lp.frequency.setTargetAtTime(w.lowHz + k * (w.highHz - w.lowHz), t, seconds)
      g.gain.setTargetAtTime(w.gain * (w.least + k * (1 - w.least)), t, seconds)
    }
  }
}

export function createDayBed(ctx: BaseAudioContext, out: AudioNode, hearing: Hearing, rng: () => number, at: number): Bed {
  const bus = bedBus(ctx, out, at)
  const s: Strike = { ctx, out: bus.level, t: at, rng }
  const { parts, solo } = partsOf(ctx, bus.level, ['breeze', 'birds', 'crowd', 'calls', 'events', 'shore', 'river', 'turnstiles', 'hammers'] as const)
  const gust = gusts(s, bus.sources, parts.breeze, DAY_BED.breeze)
  let nextGust = at
  // Birds: a handful of songs, made once, each a few sweeps; sung from anywhere, near and far.
  const B = DAY_BED.birds
  const songs = Array.from({ length: B.songs }, () =>
    Array.from({ length: 2 + Math.floor(rng() * 5) }, (_, i) => {
      const from = between(rng, [B.lowHz, B.highHz])
      return { at: i * (0.07 + rng() * 0.12), from, to: from * (0.7 + rng() * 0.7), seconds: 0.04 + rng() * 0.12 }
    }),
  )
  let nextBird = at + rng() / B.perSecond
  let dawn = false
  // The crowd: mouths of noise through a voice's formants, each opening and closing at a talker's pace.
  const C = DAY_BED.crowd
  const crowd = gain(ctx, 0)
  const talk = gain(ctx, 1)
  crowd.connect(talk).connect(parts.crowd)
  let nextTalk = at
  for (let i = 0; i < C.mouths; i++) {
    const n = noise(s, at, 1e6)
    bus.sources.push(n)
    const mouth = gain(ctx, 0.5)
    const lfo = osc(s, 'sine', between(rng, C.syllableHz), at, 1e6)
    bus.sources.push(lfo)
    lfo.connect(gain(ctx, 0.5)).connect(mouth.gain)
    n.connect(filter(ctx, 'bandpass', pick(rng, C.formants) * (0.85 + rng() * 0.3), C.formantQ)).connect(mouth).connect(new StereoPannerNode(ctx, { pan: rng() * 1.6 - 0.8 })).connect(crowd)
  }
  const calls = DAY_BED.calls
  let nextCall = at + between(rng, calls.everySeconds) / 2
  // The shore: waves washing in and breaking, as loud as the view is near the coast.
  const W = DAY_BED.shore
  const shore = gain(ctx, 0)
  shore.connect(parts.shore)
  const wash = noise(s, at, 1e6)
  bus.sources.push(wash)
  const washBand = filter(ctx, 'bandpass', W.lowHz, W.q)
  const washLevel = gain(ctx, W.least)
  wash.connect(washBand).connect(washLevel).connect(new StereoPannerNode(ctx, { pan: 0.4 })).connect(shore)
  const foam = noise(s, at, 1e6)
  bus.sources.push(foam)
  const foamLevel = gain(ctx, 0)
  foam.connect(filter(ctx, 'highpass', W.foamHz, 0.7)).connect(foamLevel).connect(new StereoPannerNode(ctx, { pan: -0.3 })).connect(shore)
  let nextWave = at
  let coast = -1
  const E = DAY_BED.events
  let nextEvent = at + between(rng, E.everySeconds)
  let nextLaugh = at
  const laugh = (t: number): void => {
    const H = DAY_BED.laugh
    const child = rng() < H.childShare
    const hz = between(rng, H.hz) * (child ? H.childUp : 1)
    const pan = new StereoPannerNode(ctx, { pan: rng() * 1.6 - 0.8 })
    const level = gain(ctx, H.gain * (0.4 + rng() * 0.6))
    level.connect(pan).connect(crowd)
    const n = Math.round(between(rng, H.bursts))
    for (let k = 0; k < n; k++) {
      const start = t + k * (H.burstSeconds + H.gapSeconds)
      const pitch = hz * (1 - k * 0.04)
      const { source, level: v } = formantVoice({ ctx, out: level, t: start, rng }, pitch, H.formants.map((f) => f * (child ? 1.2 : 1)), 5, start, H.burstSeconds + 0.02)
      source.frequency.setValueAtTime(pitch * 1.05, start)
      source.frequency.linearRampToValueAtTime(pitch * 0.9, start + H.burstSeconds)
      swell(v.gain, start, 2.5, 0.01, H.burstSeconds, 0.04)
    }
  }

  /** A voice made of formants: a child's shout or a gull's cry, `syllables` of [start, seconds, formants]. */
  const voiced = (t: number, out: AudioNode, hz: number, syllables: readonly (readonly [number, number, readonly number[]])[], q: number, rise: number): void => {
    for (const [start, seconds, formants] of syllables) {
      const t0 = t + start
      const { source, level } = formantVoice({ ctx, out, t: t0, rng }, hz, formants, q, t0, seconds + 0.02)
      source.frequency.setValueAtTime(hz, t0)
      source.frequency.linearRampToValueAtTime(hz * rise, t0 + seconds * 0.6)
      source.frequency.linearRampToValueAtTime(hz * (rise > 1 ? 1.05 : rise * 0.9), t0 + seconds)
      swell(level.gain, t0, 3, 0.02, seconds, seconds * 0.4)
    }
  }
  /** One of the park's small events at `t`: a child delighted, a shutter, a far cheer, a gull. */
  const event = (t: number, scene: Extract<SoundScene, { kind: 'day' }>): void => {
    const open = scene.guests > 0
    const choices = [
      ...(open ? (['child', 'shutter'] as const) : []),
      ...(open && scene.pens.length ? (['cheer'] as const) : []),
      'gull' as const,
    ]
    const total = choices.reduce((n, c) => n + E[c].weight, 0)
    let roll = rng() * total
    const which = choices.find((c) => (roll -= E[c].weight) < 0) ?? 'gull'
    const pan = new StereoPannerNode(ctx, { pan: rng() * 1.6 - 0.8 })
    pan.connect(parts.events)
    if (which === 'child') {
      const C = E.child
      const g = gain(ctx, C.gain * (0.6 + rng() * 0.4))
      g.connect(pan)
      voiced(t, g, between(rng, C.hz), C.syllables, C.formantQ, C.rise)
    } else if (which === 'shutter') {
      const S = E.shutter
      const g = gain(ctx, S.gain)
      g.connect(pan)
      for (const at of S.clicks) {
        const n = noise(s, t + at, S.seconds)
        const e = envelope(ctx)
        strike(e.gain, t + at, 1, 0.0005, S.seconds)
        n.connect(filter(ctx, 'bandpass', S.hz * (at ? 0.8 : 1), S.q)).connect(e).connect(g)
      }
      // The film winding on.
      const w = noise(s, t + 0.12, S.windSeconds)
      const we = envelope(ctx)
      swell(we.gain, t + 0.12, S.wind, 0.02, S.windSeconds, 0.04)
      w.connect(filter(ctx, 'bandpass', S.windHz, 4)).connect(tremolo({ ctx, out: g, t: t + 0.12, rng }, 60, 0.8, S.windSeconds, 'square')).connect(we).connect(g)
    } else if (which === 'cheer') {
      // At a pen far off: a crowd's "ooh" going up, through the air.
      const C = E.cheer
      const pen = pick(rng, scene.pens)
      const seen = onScreen(scene, pen.at)
      const g = gain(ctx, C.gain * seen.gain)
      const air = filter(ctx, 'lowpass', C.lowpassHz)
      g.connect(air).connect(new StereoPannerNode(ctx, { pan: seen.pan * 0.8 })).connect(parts.events)
      air.connect(gain(ctx, calls.wet)).connect(hearing.reverb)
      for (let i = 0; i < C.mouths; i++) {
        const t0 = t + rng() * 0.25
        const hz = between(rng, C.hz)
        const { source, level } = formantVoice({ ctx, out: g, t: t0, rng }, hz, C.formants.map((f) => f * (0.9 + rng() * 0.2)), 4, t0, C.seconds)
        source.frequency.setValueAtTime(hz, t0)
        source.frequency.linearRampToValueAtTime(hz * 1.4, t0 + C.seconds * 0.5)
        source.frequency.linearRampToValueAtTime(hz * 1.1, t0 + C.seconds)
        swell(level.gain, t0, 0.5, C.seconds * 0.4, C.seconds, C.seconds * 0.4)
      }
    } else {
      const G = E.gull
      const g = gain(ctx, G.gain)
      g.connect(pan)
      const n = Math.round(between(rng, G.calls))
      let t0 = t
      for (let i = 0; i < n; i++) {
        const { source, level } = formantVoice({ ctx, out: g, t: t0, rng }, G.hz, G.formants, G.formantQ, t0, G.seconds)
        source.frequency.setValueAtTime(G.hz * (i ? 0.95 : 1.05), t0)
        source.frequency.exponentialRampToValueAtTime(G.toHz, t0 + G.seconds)
        swell(level.gain, t0, 3, 0.03, G.seconds, G.seconds * 0.5)
        t0 += between(rng, G.gapSeconds)
      }
    }
  }

  // Round five: the river where it runs, a brook's babble placed at its nearest points (dayScene.ts water).
  const R = DAY_BED_PARK.river
  const river = gain(ctx, 0)
  river.connect(parts.river)
  const riverPan = new StereoPannerNode(ctx, { pan: 0 })
  riverPan.connect(river)
  const flow = noise(s, at, 1e6)
  bus.sources.push(flow)
  const flowBand = filter(ctx, 'bandpass', (R.lowHz + R.highHz) / 2, R.q)
  flow.connect(flowBand).connect(gain(ctx, 0.6)).connect(riverPan)
  let nextBubble = at
  // The turnstiles as a day's guests come in; hammers where a pen mends on the morning after.
  const T = DAY_BED_PARK.turnstile
  let nextTurn = at
  const K = DAY_BED_PARK.hammer
  let nextHammer = at + between(rng, K.everySeconds)
  const ticked = (t: number, out: AudioNode, hz: number, seconds: number, peak: number, q: number): void => {
    const n = noise(s, t, seconds)
    const e = envelope(ctx)
    strike(e.gain, t, peak, 0.0005, seconds)
    n.connect(filter(ctx, 'bandpass', hz, q)).connect(e).connect(out)
  }

  return {
    update(scene, now, until) {
      if (scene.kind !== 'day') return
      solo(scene.solo, now)
      // The river: as loud as its nearest point is near the view, from that side.
      const water = (scene.water ?? []).map((w) => onScreen(scene, w)).sort((a, b) => b.gain - a.gain)[0]
      river.gain.setTargetAtTime(water ? R.gain * Math.min(1.5, water.gain) : 0, now, MIX.bedRise)
      if (water) riverPan.pan.setTargetAtTime(water.pan * 0.7, now, MIX.bedRise)
      nextBubble = Math.max(nextBubble, now)
      while (water && nextBubble < until) {
        const t = nextBubble
        const hz = between(rng, R.bubbleHz)
        const o = osc(s, 'sine', hz, t, R.bubbleSeconds)
        o.frequency.exponentialRampToValueAtTime(hz * 1.6, t + R.bubbleSeconds)
        const e = envelope(ctx)
        strike(e.gain, t, 0.25 + rng() * 0.3, 0.004, R.bubbleSeconds)
        o.connect(e).connect(riverPan)
        nextBubble += -Math.log(1 - rng() * 0.95) / R.bubbles
      }
      if (!water) nextBubble = until
      const share = scene.turnstiles ?? 0
      nextTurn = Math.max(nextTurn, now)
      while (share > 0 && nextTurn < until) {
        const g = gain(ctx, T.gain * (0.6 + rng() * 0.4))
        g.connect(new StereoPannerNode(ctx, { pan: rng() * 0.6 - 0.3 })).connect(parts.turnstiles)
        for (const c of T.clicks) ticked(nextTurn + c, g, T.hz * (0.9 + rng() * 0.2), T.seconds, 1, 6)
        const o = osc(s, 'sine', T.thunkHz, nextTurn + T.clicks[1]!, 0.05)
        const oe = envelope(ctx)
        strike(oe.gain, nextTurn + T.clicks[1]!, 0.5, 0.002, 0.05)
        o.connect(oe).connect(g)
        nextTurn += -Math.log(1 - rng() * 0.95) / (T.perSecond * share)
      }
      if (share <= 0) nextTurn = until
      const mending = scene.mending ?? []
      nextHammer = Math.max(nextHammer, now)
      while (mending.length && nextHammer < until) {
        const seen = onScreen(scene, pick(rng, mending))
        const g = gain(ctx, K.gain * seen.gain)
        g.connect(new StereoPannerNode(ctx, { pan: seen.pan * 0.8 })).connect(parts.hammers)
        g.connect(gain(ctx, calls.wet)).connect(hearing.reverb)
        const blows = Math.round(between(rng, K.blows))
        for (let i = 0; i < blows; i++) {
          const t = nextHammer + i * K.gapSeconds * (0.85 + rng() * 0.3)
          ticked(t, g, K.hz * (0.95 + rng() * 0.1), K.seconds, 1, 4)
          const o = osc(s, 'triangle', K.hz / 4, t, K.seconds * 2)
          const oe = envelope(ctx)
          strike(oe.gain, t, 0.5, 0.002, K.seconds * 2)
          o.connect(oe).connect(g)
        }
        nextHammer += between(rng, K.everySeconds) + blows * K.gapSeconds
      }
      if (!mending.length) nextHammer = until
      if (scene.coast !== coast) {
        coast = scene.coast
        shore.gain.setTargetAtTime(W.gain * coast, now, MIX.bedRise)
      }
      nextWave = Math.max(nextWave, now)
      if (nextWave < until) {
        const seconds = between(rng, W.everySeconds)
        const k = 0.6 + rng() * 0.4
        washLevel.gain.setTargetAtTime(k, nextWave, seconds * 0.12)
        washLevel.gain.setTargetAtTime(W.least, nextWave + seconds * 0.35, seconds * 0.2)
        washBand.frequency.setTargetAtTime(W.lowHz + k * (W.highHz - W.lowHz), nextWave, seconds * 0.12)
        washBand.frequency.setTargetAtTime(W.lowHz, nextWave + seconds * 0.35, seconds * 0.25)
        // The wave breaks at its top, and the foam runs back.
        foamLevel.gain.setTargetAtTime(W.foam * k, nextWave + seconds * 0.25, 0.15)
        foamLevel.gain.setTargetAtTime(0, nextWave + seconds * 0.4, seconds * 0.15)
        nextWave += seconds
      }
      nextEvent = Math.max(nextEvent, now)
      if (nextEvent < until) {
        event(nextEvent, scene)
        nextEvent += between(rng, E.everySeconds)
      }
      nextGust = Math.max(nextGust, now)
      if (nextGust < until) {
        gust(nextGust)
        nextGust += between(rng, DAY_BED.breeze.gustSeconds)
      }
      crowd.gain.setTargetAtTime(C.gain * Math.sqrt(Math.min(1, scene.guests / C.fullGuests)), now, MIX.bedRise)
      nextTalk = Math.max(nextTalk, now)
      if (nextTalk < until) {
        const seconds = between(rng, C.swellSeconds)
        talk.gain.setTargetAtTime(C.least + rng() * (1 - C.least), nextTalk, seconds / 3)
        nextTalk += seconds
      }
      // Fewer birds before anything stands; the park's trees fill with them.
      // Sound seven: the morning after opens on the birds, at once and more of them (FB_SOUND.dawnChorus).
      const rate = B.perSecond * (0.5 + scene.growth) * (scene.morning ? FB_SOUND.dawnChorus : 1)
      if (scene.morning && !dawn) nextBird = Math.min(nextBird, now + 0.1)
      dawn ||= scene.morning === true
      nextBird = Math.max(nextBird, now)
      while (nextBird < until) {
        const t = nextBird
        const far = rng()
        const g = B.gain * (1 - far * (1 - B.farGain))
        const pan = new StereoPannerNode(ctx, { pan: rng() * 2 - 1 })
        const lp = filter(ctx, 'lowpass', B.nearHz - far * (B.nearHz - B.farHz))
        pan.connect(lp).connect(parts.birds)
        for (const note of pick(rng, songs)) {
          const o = osc(s, 'sine', note.from, t + note.at, note.seconds)
          o.frequency.setValueAtTime(note.from, t + note.at)
          o.frequency.exponentialRampToValueAtTime(note.to, t + note.at + note.seconds)
          const e = envelope(ctx)
          strike(e.gain, t + note.at, g, 0.008, note.seconds)
          o.connect(e).connect(pan)
        }
        nextBird += (-Math.log(1 - rng() * 0.95) / rate)
      }
      // Someone laughing, a child squealing: more of them the more guests there are.
      const crowdShare = Math.min(1, scene.guests / C.fullGuests)
      if (crowdShare > 0) {
        nextLaugh = Math.max(nextLaugh, now)
        while (nextLaugh < until) {
          laugh(nextLaugh)
          nextLaugh += -Math.log(1 - rng() * 0.95) / (C.laughsPerSecond * crowdShare)
        }
      } else nextLaugh = until
      // A far call from a pen, the voice it will have at night, heard from safety.
      nextCall = Math.max(nextCall, now)
      if (nextCall < until) {
        // The pens in view call more often, and nearer the closer the view.
        const heard = scene.pens.map((p) => ({ pen: p, ...onScreen(scene, p.at) }))
        const weights = heard.map((h) => (h.inView ? DAY_BED.view.inViewWeight : 1))
        let roll = rng() * weights.reduce((a, b) => a + b, 0)
        const pick1 = heard.find((_, i) => (roll -= weights[i]!) < 0)
        if (pick1) {
          const { pen } = pick1
          const p = new StereoPannerNode(ctx, { pan: pick1.pan * 0.8 })
          const air = filter(ctx, 'lowpass', calls.lowpassHz)
          const g = gain(ctx, calls.gain * pick1.gain)
          g.connect(air).connect(p).connect(parts.calls)
          air.connect(gain(ctx, calls.wet)).connect(hearing.reverb)
          callOf({ ctx, out: g, t: nextCall, rng }, pen.kind)
        }
        // More pens, more voices: the calls come more often as the park fills, up to callsMost times.
        nextCall += between(rng, calls.everySeconds) / Math.min(DAY_BED_PARK.callsMost, Math.max(1, scene.pens.length * DAY_BED_PARK.callsPerPen))
      }
    },
    stop: bus.stop,
  }
}

/** R371: what is left of the wind and the rain in the quiet after the last sensor. */
const STILL = { wind: 0.12, rain: 0.3 } as const

export function createNightBed(ctx: BaseAudioContext, out: AudioNode, hearing: Hearing, rng: () => number, at: number, tuning: NightTuning['bed'] = SPOKEN.bed): Bed {
  const bus = bedBus(ctx, out, at)
  const s: Strike = { ctx, out: bus.level, t: at, rng }
  const N = NIGHT_BED
  const { parts, solo } = partsOf(ctx, bus.level, ['floor', 'wind', 'insects'] as const)
  // The floor: a low rumble that never goes, so the silence is a place and not a dropout.
  const floor = noise(s, at, 1e6)
  bus.sources.push(floor)
  floor.connect(filter(ctx, 'lowpass', N.floor.hz, 0.7)).connect(gain(ctx, N.floor.gain * 4)).connect(parts.floor)
  // The sea on the reef, far off: a wave every few seconds, never gone between them.
  const S = N.floor.surf
  const sea = noise(s, at, 1e6)
  bus.sources.push(sea)
  const seaBand = filter(ctx, 'bandpass', S.lowHz, S.q)
  const seaLevel = gain(ctx, S.gain * S.least)
  sea.connect(seaBand).connect(seaLevel).connect(new StereoPannerNode(ctx, { pan: -0.3 })).connect(parts.floor)
  let nextWave = at
  const gust = gusts(s, bus.sources, parts.wind, N.wind)
  let nextGust = at
  // The wind finding an edge: a thin whistle that moves.
  const whistle = noise(s, at, 1e6)
  bus.sources.push(whistle)
  const wbp = filter(ctx, 'bandpass', N.wind.whistleHz[0], N.wind.whistleQ)
  const wg = gain(ctx, 0)
  whistle.connect(wbp).connect(wg).connect(parts.wind)
  // Crickets, each at its place and pitch, all through one hush.
  const hush = gain(ctx, 1)
  hush.connect(parts.insects)
  const I = N.insects
  const crickets = Array.from({ length: I.crickets }, () => {
    const p = new StereoPannerNode(ctx, { pan: rng() * 2 - 1 })
    p.connect(hush)
    return { pan: p, hz: between(rng, I.hz), next: at + rng(), gain: I.gain * (0.4 + rng() * 0.6), restsAt: at + between(rng, I.singSeconds) }
  })
  let hushed = false
  let still = false
  let nextCall = at + between(rng, tuning.calls.everySeconds) / 2
  let nextSpeaker = tuning.speaker ? at + between(rng, tuning.speaker.everySeconds) / 2 : Infinity
  let tannoyHeard = false
  let turnstileHeard = false
  // Sound sixteen (RAIN): the storm night's rain, made the first time the scene rains and faded in and out with it.
  let rain: { readonly level: GainNode; readonly drips: GainNode; next: number; on: boolean } | null = null
  const makeRain = (now: number): NonNullable<typeof rain> => {
    const R = RAIN
    const level = gain(ctx, 0)
    level.connect(bus.level)
    const hiss = noise(s, now, 1e6)
    bus.sources.push(hiss)
    hiss.connect(filter(ctx, 'highpass', R.hiss.lowHz, 0.6)).connect(filter(ctx, 'lowpass', R.hiss.highHz, 0.6)).connect(gain(ctx, R.hiss.gain * R.level * 4)).connect(level)
    const body = noise(s, now, 1e6)
    bus.sources.push(body)
    body.connect(filter(ctx, 'lowpass', R.body.hz, 0.8)).connect(tremolo({ ...s, t: now }, R.body.patterHz, R.body.patter, 1e6)).connect(gain(ctx, R.body.gain * R.level * 4)).connect(level)
    const drips = gain(ctx, R.drip * R.level)
    drips.connect(level)
    return { level, drips, next: now, on: false }
  }

  return {
    update(scene, now, until) {
      if (scene.kind !== 'night') return
      solo(scene.solo, now)
      const raining = scene.rain === true || tuning.rain > 0
      if (raining && !rain) rain = makeRain(now)
      if (rain && rain.on !== raining) {
        rain.on = raining
        rain.level.gain.setTargetAtTime(!rain.on ? 0 : scene.rain ? 1 : tuning.rain, now, RAIN.inSeconds / 3)
      }
      // R371: after the last sensor the wind is down and the rain all but.
      if ((scene.still === true) !== still) {
        still = scene.still === true
        parts.wind.gain.setTargetAtTime(still ? STILL.wind : 1, now, still ? 0.8 : 5)
        if (rain?.on) rain.level.gain.setTargetAtTime((scene.rain ? 1 : tuning.rain) * (still ? STILL.rain : 1), now, still ? 1 : 5)
      }
      if (rain?.on) {
        for (rain.next = Math.max(rain.next, now); rain.next < until; rain.next += (rng() * 2) / RAIN.drips) {
          const p = new StereoPannerNode(ctx, { pan: rng() * 2 - 1 })
          p.connect(rain.drips)
          tick({ ctx, out: p, t: rain.next, rng }, between(rng, RAIN.dripHz), RAIN.dripSeconds, 0.4 + rng() * 0.6, 4)
        }
      } else if (rain) rain.next = until
      // The sounds placed in the world (the park's things, far calls) are heard alone or with everything.
      const placed = !scene.solo || scene.solo === 'calls'
      nextGust = Math.max(nextGust, now)
      if (nextGust < until) {
        gust(nextGust)
        wbp.frequency.setTargetAtTime(between(rng, N.wind.whistleHz), nextGust, 3)
        wg.gain.setTargetAtTime(rng() < 0.4 ? tuning.whistle * rng() : 0, nextGust, 2)
        nextGust += between(rng, N.wind.gustSeconds)
      }
      nextWave = Math.max(nextWave, now)
      if (nextWave < until) {
        const seconds = between(rng, S.everySeconds)
        const k = 0.6 + rng() * 0.4
        seaLevel.gain.setTargetAtTime(S.gain * k, nextWave, seconds * 0.15)
        seaLevel.gain.setTargetAtTime(S.gain * S.least, nextWave + seconds * 0.4, seconds * 0.2)
        seaBand.frequency.setTargetAtTime(S.lowHz + k * (S.highHz - S.lowHz), nextWave, seconds * 0.15)
        seaBand.frequency.setTargetAtTime(S.lowHz, nextWave + seconds * 0.4, seconds * 0.25)
        nextWave += seconds
      }
      // The insects go quiet when something that hunts is near, and come back slowly once it has gone.
      const near = scene.hunterMetres < tuning.insects.hushMetres || scene.still === true
      if (near !== hushed) {
        hushed = near
        hush.gain.setTargetAtTime(near ? 0 : 1, now, (near ? I.hushSeconds : tuning.insects.backSeconds) / 3)
      }
      for (const c of crickets) {
        c.next = Math.max(c.next, now)
        while (c.next < until) {
          const pulses = Math.round(between(rng, I.pulses))
          for (let k = 0; k < pulses; k++) {
            const t = c.next + k * (I.pulseSeconds + I.pulseGap)
            const o = osc(s, 'sine', c.hz, t, I.pulseSeconds + 0.01)
            const e = envelope(ctx)
            swell(e.gain, t, c.gain, 0.003, I.pulseSeconds, 0.006)
            o.connect(e).connect(c.pan)
          }
          c.next += between(rng, I.trainSeconds)
          // A rest after a while of singing.
          if (c.next > c.restsAt) {
            c.next += between(rng, I.restSeconds)
            c.restsAt = c.next + between(rng, I.singSeconds)
          }
        }
      }
      // The park's own things, broken, each once: the tannoy running down, a turnstile ticking.
      const vc = scene.visitorCenter
      const metres = vc ? Math.hypot(vc.x - scene.player.x, vc.z - scene.player.z) : Infinity
      if (placed && vc && !tannoyHeard && metres < N.tannoy.metres) {
        tannoyHeard = true
        chimeOf({ ctx, out: hearing.place(vc, N.tannoy.volume * DAY_CUES.chime.level), t: now + 0.1, rng }, N.tannoy)
      }
      if (placed && vc && !turnstileHeard && metres < N.turnstile.metres) {
        turnstileHeard = true
        const T = N.turnstile
        let t = now + 0.2
        const into = hearing.place(vc, T.volume)
        for (let k = 0; k < T.ticks; k++) {
          const n = noise(s, t, 0.02)
          const e = envelope(ctx)
          strike(e.gain, t, 1 - k / T.ticks / 2, 0.0005, 0.02)
          n.connect(filter(ctx, 'bandpass', T.hz * (k % 3 === 2 ? 0.7 : 1), 8)).connect(e).connect(into)
          // Slowing, as a thing does that the wind turns and lets go.
          t += between(rng, T.everySeconds) * (1 + k / T.ticks)
        }
      }
      // A far call, placing an animal somewhere out there.
      nextCall = Math.max(nextCall, now)
      if (nextCall < until) {
        const far = scene.animals.filter((a) => Math.hypot(a.at.x - scene.player.x, a.at.z - scene.player.z) >= N.calls.minMetres)
        if (placed && far.length && scene.still !== true) {
          const a = pick(rng, far)
          callOf({ ctx, out: hearing.place(a.at, tuning.calls.volume), t: nextCall, rng }, a.kind)
        }
        nextCall += between(rng, tuning.calls.everySeconds)
      }
      // The drowned speaker (hush.ts), from a dead lamp's post near you, and never while something hunts close by.
      if (tuning.speaker && nextSpeaker < until) {
        const T = tuning.speaker
        const post = speakerPost(scene.posts ?? [], scene.player, T.metres)
        if (placed && post && !near) {
          const wet = filter(ctx, 'lowpass', T.hz, 2.5)
          wet.connect(tremolo({ ctx, out: wet, t: nextSpeaker, rng }, T.gurgleHz, 0.75, 9)).connect(hearing.place(post, T.volume * DAY_CUES.chime.level))
          chimeOf({ ctx, out: wet, t: nextSpeaker, rng }, T)
          nextSpeaker += between(rng, T.everySeconds)
        } else nextSpeaker = until + 4
      }
    },
    stop: bus.stop,
  }
}

export function createRoomBed(ctx: BaseAudioContext, out: AudioNode, rng: () => number, at: number): Bed {
  const R = NIGHT_BED.room
  const bus = bedBus(ctx, out, at, R.riseSeconds)
  const s: Strike = { ctx, out: bus.level, t: at, rng }
  const hum = gain(ctx, R.hum)
  hum.connect(bus.level)
  for (const [k, type] of [[1, 'sine'], [2, 'triangle'], [3, 'sine']] as const) {
    const o = osc(s, type, R.humHz * k, at, 1e6)
    bus.sources.push(o)
    o.connect(gain(ctx, 1 / k)).connect(hum)
  }
  const air = noise(s, at, 1e6)
  bus.sources.push(air)
  air.connect(filter(ctx, 'lowpass', R.airHz)).connect(gain(ctx, R.air)).connect(bus.level)
  let nextSpark = at + R.quietSeconds
  return {
    update(scene, now, until) {
      if (scene.kind !== 'room') return
      nextSpark = Math.max(nextSpark, now)
      while (nextSpark < until) {
        // A dying screen's spark, and the hum faltering with it.
        const t = nextSpark
        for (let k = 0; k < 4; k++) {
          const n = noise(s, t + k * 0.015 * rng(), 0.01)
          const e = envelope(ctx)
          strike(e.gain, t + k * 0.015, R.spark * rng(), 0.0005, 0.01)
          n.connect(filter(ctx, 'highpass', R.sparkHz)).connect(e).connect(bus.level)
        }
        hum.gain.setValueAtTime(R.hum * 0.3, t)
        hum.gain.setTargetAtTime(R.hum, t + 0.05, 0.08)
        nextSpark += -Math.log(1 - rng() * 0.95) / R.sparksPerSecond
      }
    },
    stop: bus.stop,
  }
}

/**
 * Sound fourteen: the island's day (ISLAND_BED), its own and not the zoo's: the sea all round, wind in the palms, the town far
 * off with its steel band, tropical birds; the penned animals calling now and then, the herds and the guests only while the
 * view is close on them. Each part into its own gain, for the sounds page's `solo`.
 */
export function createIslandBed(ctx: BaseAudioContext, out: AudioNode, hearing: Hearing, rng: () => number, at: number): Bed & { drain(): HeldStart[] } {
  const bus = bedBus(ctx, out, at)
  /** What the bed started that a person would hear as a thing (a pen's call, a herd, the town's band, a laugh), for op=heard. */
  let started: HeldStart[] = []
  const s: Strike = { ctx, out: bus.level, t: at, rng }
  const B = ISLAND_BED
  const { parts, solo } = partsOf(ctx, bus.level, ['sea', 'palms', 'town', 'birds', 'pens', 'herds', 'guests'] as const)
  // The sea: two shores, left and right, each with its own waves: a boom as one breaks, the wash running up, the foam back.
  const sea = gain(ctx, B.sea.gain * B.sea.least)
  sea.connect(parts.sea)
  const shores = B.sea.pans.map((pan) => {
    const p = new StereoPannerNode(ctx, { pan })
    p.connect(sea)
    const wash = noise(s, at, 1e6)
    const band = filter(ctx, 'bandpass', B.sea.washHz[0], B.sea.q)
    const level = gain(ctx, 0.2)
    wash.connect(band).connect(level).connect(p)
    const foam = noise(s, at, 1e6)
    const foamLevel = gain(ctx, 0)
    foam.connect(filter(ctx, 'highpass', B.sea.foamHz, 0.7)).connect(foamLevel).connect(p)
    bus.sources.push(wash, foam)
    return { p, band, level, foamLevel, next: at + rng() * B.sea.everySeconds[0] }
  })
  let coast = -1
  // Wind: low through the island, and high in the palms' fronds, which clatter when it gusts.
  const wind = gusts(s, bus.sources, parts.palms, B.wind)
  let nextWind = at
  const fronds = noise(s, at, 1e6)
  bus.sources.push(fronds)
  const frondBand = filter(ctx, 'bandpass', B.palms.lowHz, B.palms.q)
  const frondLevel = gain(ctx, B.palms.gain * B.palms.least)
  fronds.connect(frondBand).connect(frondLevel).connect(parts.palms)
  let nextGust = at
  const clatter = (t: number): void => {
    const C = B.palms.clatter
    const pan = new StereoPannerNode(ctx, { pan: rng() * 1.6 - 0.8 })
    pan.connect(parts.palms)
    const n = Math.round(between(rng, C.perGust))
    for (let i = 0; i < n; i++) {
      const t0 = t + rng() * C.spreadSeconds
      const k = noise(s, t0, C.seconds)
      const e = envelope(ctx)
      strike(e.gain, t0, C.gain * (0.4 + rng() * 0.6), 0.001, C.seconds)
      k.connect(filter(ctx, 'bandpass', C.hz * (0.8 + rng() * 0.5), C.q)).connect(e).connect(pan)
    }
  }
  // The town far off: its murmur and its steel band, from where it stands, through the air.
  const T = B.town
  const townPan = new StereoPannerNode(ctx, { pan: 0 })
  const townLevel = gain(ctx, 0)
  const townAir = filter(ctx, 'lowpass', T.band.lowpassHz, 0.7)
  townAir.connect(townLevel).connect(townPan).connect(parts.town)
  townLevel.connect(gain(ctx, T.band.wet)).connect(hearing.reverb)
  const murmur = gain(ctx, T.murmur.gain)
  murmur.connect(filter(ctx, 'lowpass', T.murmur.lowpassHz, 0.7)).connect(townAir)
  for (let i = 0; i < T.murmur.mouths; i++) {
    const n = noise(s, at, 1e6)
    bus.sources.push(n)
    const mouth = gain(ctx, 0.5)
    const lfo = osc(s, 'sine', between(rng, T.murmur.syllableHz), at, 1e6)
    bus.sources.push(lfo)
    lfo.connect(gain(ctx, 0.5)).connect(mouth.gain)
    n.connect(filter(ctx, 'bandpass', pick(rng, T.murmur.formants) * (0.85 + rng() * 0.3), T.murmur.formantQ)).connect(mouth).connect(murmur)
  }
  let nextBand = at + between(rng, T.band.everySeconds) / 3
  const band = (t: number): void => {
    const notes = Math.round(between(rng, T.band.phrase))
    let t0 = t
    let i = Math.floor(rng() * T.band.notes.length)
    const v = DAY_VOICES.moveCards.island
    for (let k = 0; k < notes; k++) {
      const hz = T.band.notes[i]!
      for (const [ratio, g, seconds] of v.partials) {
        const o = osc(s, 'sine', hz * ratio, t0, seconds)
        const e = envelope(ctx)
        strike(e.gain, t0, T.band.gain * g, 0.003, seconds)
        o.connect(e).connect(townAir)
      }
      if (k % 2 === 0) {
        const bass = osc(s, 'sine', pick(rng, T.band.bassHz), t0, T.band.bassSeconds)
        const be = envelope(ctx)
        strike(be.gain, t0, T.band.gain * T.band.bass, 0.005, T.band.bassSeconds)
        bass.connect(be).connect(townAir)
      }
      // The tune wanders up and down the scale by a step or two.
      i = Math.max(0, Math.min(T.band.notes.length - 1, i + pick(rng, T.band.steps)))
      t0 += between(rng, T.band.gapSeconds)
    }
  }
  // Birds: a dove's coo, a small bird's trill, a parrot now and then, from anywhere.
  const R = B.birds
  let nextBird = at + rng() * R.everySeconds[0]
  const bird = (t: number): void => {
    const which = pick(rng, [...Array(R.dove.weight).fill('dove'), ...Array(R.trill.weight).fill('trill'), ...Array(R.parrot.weight).fill('parrot')] as const)
    const pan = new StereoPannerNode(ctx, { pan: rng() * 1.8 - 0.9 })
    pan.connect(parts.birds)
    if (which === 'dove') {
      const D = R.dove
      const g = gain(ctx, D.gain * (0.5 + rng() * 0.5))
      g.connect(pan)
      for (const [start, seconds] of D.coos) {
        const t0 = t + start
        const { source, level } = formantVoice({ ctx, out: g, t: t0, rng }, D.hz, D.formants, D.q, t0, seconds, 'triangle')
        source.frequency.setValueAtTime(D.hz * 0.92, t0)
        source.frequency.linearRampToValueAtTime(D.hz, t0 + seconds * 0.4)
        source.frequency.linearRampToValueAtTime(D.hz * 0.88, t0 + seconds)
        swell(level.gain, t0, 3, seconds * 0.3, seconds, seconds * 0.4)
      }
    } else if (which === 'trill') {
      const L = R.trill
      const seconds = between(rng, L.seconds)
      const o = osc(s, 'sine', between(rng, L.hz), t, seconds)
      const e = envelope(ctx)
      swell(e.gain, t, L.gain, 0.02, seconds, 0.05)
      o.connect(tremolo({ ctx, out: e, t, rng }, between(rng, L.rateHz), 0.9, seconds)).connect(e).connect(pan)
    } else {
      const P = R.parrot
      const n = Math.round(between(rng, P.squawks))
      for (let k = 0; k < n; k++) {
        const t0 = t + k * P.seconds * 1.4
        const hz = between(rng, P.hz)
        const g = gain(ctx, P.gain)
        g.connect(pan)
        const { source, level } = formantVoice({ ctx, out: g, t: t0, rng }, hz, P.formants, P.q, t0, P.seconds)
        source.frequency.linearRampToValueAtTime(hz * 1.3, t0 + P.seconds * 0.3)
        source.frequency.linearRampToValueAtTime(hz * 0.9, t0 + P.seconds)
        swell(level.gain, t0, 3, 0.01, P.seconds, P.seconds * 0.4)
      }
    }
  }
  // The guests: a murmur and their laughs, as many as the resorts near the view hold.
  const G = B.guests
  const crowd = gain(ctx, 0)
  crowd.connect(parts.guests)
  const C = DAY_BED.crowd
  for (let i = 0; i < C.mouths; i++) {
    const n = noise(s, at, 1e6)
    bus.sources.push(n)
    const mouth = gain(ctx, 0.5)
    const lfo = osc(s, 'sine', between(rng, C.syllableHz), at, 1e6)
    bus.sources.push(lfo)
    lfo.connect(gain(ctx, 0.5)).connect(mouth.gain)
    n.connect(filter(ctx, 'bandpass', pick(rng, C.formants) * (0.85 + rng() * 0.3), C.formantQ)).connect(mouth).connect(new StereoPannerNode(ctx, { pan: rng() * 1.6 - 0.8 })).connect(crowd)
  }
  let nextLaugh = at
  const P = B.pens
  let nextCall = at + between(rng, P.everySeconds) / 2
  const H = B.herds
  let nextHerd = at + between(rng, H.everySeconds) / 2

  return {
    update(scene, now, until) {
      if (scene.kind !== 'island') return
      solo(scene.solo === 'island' ? undefined : scene.solo, now)
      if (scene.coast !== coast) {
        coast = scene.coast
        sea.gain.setTargetAtTime(B.sea.gain * coast, now, MIX.bedRise)
      }
      for (const shore of shores) {
        if (shore.next >= until) continue
        const seconds = between(rng, B.sea.everySeconds)
        const k = 0.6 + rng() * 0.4
        const t = shore.next
        shore.level.gain.setTargetAtTime(k, t, seconds * 0.12)
        shore.level.gain.setTargetAtTime(0.2, t + seconds * 0.35, seconds * 0.2)
        shore.band.frequency.setTargetAtTime(B.sea.washHz[0] + k * (B.sea.washHz[1] - B.sea.washHz[0]), t, seconds * 0.12)
        shore.band.frequency.setTargetAtTime(B.sea.washHz[0], t + seconds * 0.35, seconds * 0.25)
        shore.foamLevel.gain.setTargetAtTime(B.sea.foam * k, t + seconds * 0.25, 0.15)
        shore.foamLevel.gain.setTargetAtTime(0, t + seconds * 0.4, seconds * 0.15)
        // The wave breaking: a low boom under the wash.
        const boom = noise(s, t + seconds * 0.2, B.sea.boomSeconds)
        const be = envelope(ctx)
        swell(be.gain, t + seconds * 0.2, B.sea.boom * k, 0.08, B.sea.boomSeconds, B.sea.boomSeconds / 2)
        boom.connect(filter(ctx, 'lowpass', B.sea.boomHz, 0.7)).connect(be).connect(shore.p)
        shore.next += seconds
      }
      nextWind = Math.max(nextWind, now)
      if (nextWind < until) {
        wind(nextWind)
        nextWind += between(rng, B.wind.gustSeconds)
      }
      nextGust = Math.max(nextGust, now)
      if (nextGust < until) {
        const k = rng()
        const seconds = between(rng, B.palms.gustSeconds)
        frondLevel.gain.setTargetAtTime(B.palms.gain * (B.palms.least + k * (1 - B.palms.least)), nextGust, seconds / 4)
        frondBand.frequency.setTargetAtTime(B.palms.lowHz + k * (B.palms.highHz - B.palms.lowHz), nextGust, seconds / 4)
        if (k > 0.5) clatter(nextGust + seconds / 4)
        nextGust += seconds
      }
      // The town: as near as the view is to it, from its side, never gone (it is the island's one town).
      const dx = scene.town.x - scene.centre.x
      const metres = Math.hypot(dx, scene.town.z - scene.centre.z)
      townLevel.gain.setTargetAtTime(T.least + (1 - T.least) * Math.min(1, T.nearMetres / Math.max(1, metres)), now, MIX.bedRise)
      townPan.pan.setTargetAtTime(Math.max(-0.9, Math.min(0.9, dx / Math.max(1, scene.span))), now, MIX.bedRise)
      nextBand = Math.max(nextBand, now)
      if (nextBand < until) {
        started.push({ key: 'bed.band', gain: townLevel.gain.value, pan: townPan.pan.value, at: nextBand })
        band(nextBand)
        nextBand += between(rng, T.band.everySeconds)
      }
      nextBird = Math.max(nextBird, now)
      while (nextBird < until) {
        bird(nextBird)
        nextBird += between(rng, R.everySeconds)
      }
      // The guests in resorts in view, while the view is close.
      const close = scene.span <= G.closeSpanMetres
      const near = close ? scene.guests.filter((g) => onScreen(scene, g.at).inView).reduce((n, g) => n + g.n, 0) : 0
      const share = Math.min(1, near / (G.perResort * 2))
      crowd.gain.setTargetAtTime(G.murmur * Math.sqrt(share), now, MIX.bedRise)
      if (share > 0) {
        nextLaugh = Math.max(nextLaugh, now)
        while (nextLaugh < until) {
          started.push({ key: 'bed.guests', gain: share, pan: 0, at: nextLaugh })
          const L = DAY_BED.laugh
          const pan = new StereoPannerNode(ctx, { pan: rng() * 1.6 - 0.8 })
          const level = gain(ctx, L.gain * (0.4 + rng() * 0.6))
          level.connect(pan).connect(crowd)
          const hz = between(rng, L.hz)
          const bursts = Math.round(between(rng, L.bursts))
          for (let k = 0; k < bursts; k++) {
            const t0 = nextLaugh + k * (L.burstSeconds + L.gapSeconds)
            const { level: v } = formantVoice({ ctx, out: level, t: t0, rng }, hz * (1 - k * 0.04), L.formants, 5, t0, L.burstSeconds + 0.02)
            swell(v.gain, t0, 2.5, 0.01, L.burstSeconds, 0.04)
          }
          nextLaugh += -Math.log(1 - rng() * 0.95) / (G.laughsPerSecond * share)
        }
      } else nextLaugh = until
      // A pen's animal calling: those in view more often and nearer; a meat-eater's only while in view.
      nextCall = Math.max(nextCall, now)
      if (nextCall < until) {
        const pens = pensHeard(scene)
        const weights = pens.map((h) => (h.inView ? B.view.inViewWeight : 1))
        let roll = rng() * weights.reduce((a, b) => a + b, 0)
        const chosen = pens.find((_, i) => (roll -= weights[i]!) < 0)
        if (chosen) {
          const p = new StereoPannerNode(ctx, { pan: chosen.pan * 0.8 })
          const air = filter(ctx, 'lowpass', P.lowpassHz)
          const g = gain(ctx, P.gain * chosen.gain)
          g.connect(air).connect(p).connect(parts.pens)
          air.connect(gain(ctx, P.wet)).connect(hearing.reverb)
          const { cents } = chosen.a
          callOf({ ctx, out: g, t: nextCall, rng, ...(cents ? { cents, bend: bentBy(ctx, nextCall, cents) } : {}) }, chosen.a.kind)
          started.push({ key: `bed.pen:${chosen.a.kind}`, gain: chosen.gain, pan: chosen.pan, at: nextCall })
        }
        nextCall += between(rng, P.everySeconds) / Math.min(P.callsMost, Math.max(1, pens.length * P.callsPerPen))
      }
      // A herd or pack loose: only while the view is close on it, its calls and its feet, more often the more there are.
      nextHerd = Math.max(nextHerd, now)
      if (nextHerd < until) {
        const herds = herdsHeard(scene)
        const chosen = herds.length ? pick(rng, herds) : null
        if (chosen) {
          started.push({ key: `bed.herd:${chosen.a.kind}`, gain: chosen.gain, pan: chosen.pan, at: nextHerd })
          const p = new StereoPannerNode(ctx, { pan: chosen.pan * 0.8 })
          const g = gain(ctx, H.gain * chosen.gain)
          g.connect(p).connect(parts.herds)
          g.connect(gain(ctx, P.wet)).connect(hearing.reverb)
          if (rng() < H.callShare) callOf({ ctx, out: g, t: nextHerd, rng }, chosen.a.kind)
          const F = H.feet
          const steps = Math.round(between(rng, F.steps))
          for (let k = 0; k < steps; k++) {
            const t0 = nextHerd + k * F.everySeconds * (0.7 + rng() * 0.6)
            const o = osc(s, 'sine', F.hz * (0.8 + rng() * 0.4), t0, F.seconds)
            o.frequency.exponentialRampToValueAtTime(F.hz * 0.5, t0 + F.seconds)
            const e = envelope(ctx)
            strike(e.gain, t0, F.gain * (0.5 + rng() * 0.5), 0.004, F.seconds)
            o.connect(e).connect(g)
          }
        }
        const heads = herds.reduce((n, h) => n + (h.a.herd ?? 0), 0)
        nextHerd += between(rng, H.everySeconds) / Math.min(H.most, Math.max(1, heads * H.perHead))
      }
    },
    stop: bus.stop,
    drain() {
      const out = started
      started = []
      return out
    },
  }
}
