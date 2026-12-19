/**
 * Unit `shell`. The beds under the cues: the day (a breeze, birds, the crowd, an animal's far call)
 * and the night (a floor, wind, insects that hush near a hunter, the park's own things broken, far
 * calls that place the animals), and the room after the claw. Each runs from its start until it is
 * stopped, scheduling a little ahead of the clock.
 */
import { DAY_BED, DAY_BED_PARK, DAY_CUES, FB_SOUND, MIX, NIGHT_BED } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { onScreen, type SoundScene } from './scene.ts'
import { between, filter, formantVoice, envelope, gain, noise, osc, pick, type Strike, strike, swell, tremolo } from './synth.ts'
import { callOf, chimeOf } from './voices.ts'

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
      if (nextEvent < until) {
        event(nextEvent, scene)
        nextEvent += between(rng, E.everySeconds)
      }
      if (nextGust < until) {
        gust(nextGust)
        nextGust += between(rng, DAY_BED.breeze.gustSeconds)
      }
      crowd.gain.setTargetAtTime(C.gain * Math.sqrt(Math.min(1, scene.guests / C.fullGuests)), now, MIX.bedRise)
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
        while (nextLaugh < until) {
          laugh(nextLaugh)
          nextLaugh += -Math.log(1 - rng() * 0.95) / (C.laughsPerSecond * crowdShare)
        }
      } else nextLaugh = until
      // A far call from a pen, the voice it will have at night, heard from safety.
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

export function createNightBed(ctx: BaseAudioContext, out: AudioNode, hearing: Hearing, rng: () => number, at: number): Bed {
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
  let nextCall = at + between(rng, N.calls.everySeconds) / 2
  let tannoyHeard = false
  let turnstileHeard = false

  return {
    update(scene, now, until) {
      if (scene.kind !== 'night') return
      solo(scene.solo, now)
      // The sounds placed in the world (the park's things, far calls) are heard alone or with everything.
      const placed = !scene.solo || scene.solo === 'calls'
      if (nextGust < until) {
        gust(nextGust)
        wbp.frequency.setTargetAtTime(between(rng, N.wind.whistleHz), nextGust, 3)
        wg.gain.setTargetAtTime(rng() < 0.4 ? N.wind.whistle * rng() : 0, nextGust, 2)
        nextGust += between(rng, N.wind.gustSeconds)
      }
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
      const near = scene.hunterMetres < I.hushMetres
      if (near !== hushed) {
        hushed = near
        hush.gain.setTargetAtTime(near ? 0 : 1, now, (near ? I.hushSeconds : I.backSeconds) / 3)
      }
      for (const c of crickets) {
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
      if (nextCall < until) {
        const far = scene.animals.filter((a) => Math.hypot(a.at.x - scene.player.x, a.at.z - scene.player.z) >= N.calls.minMetres)
        if (placed && far.length) {
          const a = pick(rng, far)
          callOf({ ctx, out: hearing.place(a.at, N.calls.volume), t: nextCall, rng }, a.kind)
        }
        nextCall += between(rng, N.calls.everySeconds)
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
    update(scene, _now, until) {
      if (scene.kind !== 'room') return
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
