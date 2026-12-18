/**
 * Unit `shell`. The sound engine on any BaseAudioContext: the mix (buses, three spaces' reverbs, a
 * limiter), where each cue is heard from, which beds and tune play for the scene, and the cut between
 * the halves. The live player (sound.ts) and the offline renderer (src/soundpage) drive the same engine.
 */
import type { SoundCue } from '../../contract/view.ts'
import { MIX, PLACE, SPACES, VOICES } from '../../core/data/sound.ts'
import { forward, right } from '../../core/geom/vec2.ts'
import { type Bed, createDayBed, createNightBed, createRoomBed, type Hearing } from './beds.ts'
import { createFeeding, type Feeding, type HeldStart } from './feeding.ts'
import { kindAt, type SoundScene } from './scene.ts'
import { gain, seeded, type Strike } from './synth.ts'
import { createTune, type Tune } from './tune.ts'
import { breathOf, stepOn, VOICE } from './voices.ts'

export interface Listener {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly yaw: number
}

/** Where a cue is heard from: its gain for distance, its side (-1 left to 1 right), how far ahead (-1 behind) and how far in metres. */
export interface Heard {
  readonly gain: number
  readonly pan: number
  readonly ahead: number
  readonly metres: number
}

export function hearCue(cue: SoundCue, listener: Listener | null): Heard {
  if (!cue.at || !listener) return { gain: cue.volume, pan: 0, ahead: 1, metres: 0 }
  const dx = cue.at.x - listener.x
  const dz = cue.at.z - listener.z
  const metres = Math.hypot(dx, dz)
  if (metres < 1e-6) return { gain: cue.volume, pan: 0, ahead: 1, metres: 0 }
  const side = right(listener.yaw)
  const front = forward(listener.yaw)
  return {
    gain: cue.volume * Math.min(1, PLACE.nearMetres / metres),
    pan: (dx * side.x + dz * side.z) / metres,
    ahead: (dx * front.x + dz * front.z) / metres,
    metres,
  }
}

/** Volume and stereo position of a placed cue for a listener, or none for a sound without a place. */
export function placeCue(cue: SoundCue, listener: Listener | null): { readonly gain: number; readonly pan: number } {
  const { gain, pan } = hearCue(cue, listener)
  return { gain, pan }
}

/** Which cues count as the same sound started again: by name, and for a placed one the metre it comes from. */
/** A hiss still holding the air (its sound and the rest after it): where it was heard from, and until when. */
export interface Sounding {
  readonly metres: number
  readonly until: number
}

/** Whether a hiss heard from `metres` at `now` starts, given the hisses still sounding (see MIX.hissVoices). */
export function admitHiss(sounding: readonly Sounding[], metres: number, now: number): boolean {
  const live = sounding.filter((h) => h.until > now)
  if (live.length < MIX.hissVoices.voices) return true
  return live.every((h) => metres < h.metres * MIX.hissVoices.nearer)
}

export const repeatKey = (cue: SoundCue): string => (cue.at ? `${cue.sound}@${Math.round(cue.at.x)},${Math.round(cue.at.z)}` : cue.sound)

export interface Engine {
  /**
   * The scene now: starts, stops and feeds the beds, the tune and the held sounds (an animal eating).
   * Call it often (every frame, or every slice offline). Returns the held sounds that started or stopped.
   */
  update(scene: SoundScene, listener: Listener | null, now: number): readonly HeldStart[]
  /** Starts a cue at `now`; returns how it was heard (null when it was dropped as a repeat). */
  cue(cue: SoundCue, scene: SoundScene, listener: Listener | null, now: number): Heard | null
  setMuted(muted: boolean, now: number): void
  /** Everything down and the engine's nodes let go. */
  dispose(now: number): void
}

/** A space's reverb: noise decaying and darkening, with a few early reflections, made once. */
function impulse(ctx: BaseAudioContext, space: (typeof SPACES)[keyof typeof SPACES], rng: () => number): AudioBuffer {
  const length = Math.round(ctx.sampleRate * space.seconds)
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch)
    let low = 0
    for (let i = 0; i < length; i++) {
      const t = i / ctx.sampleRate
      const share = t / space.seconds
      const hz = space.startHz * (space.endHz / space.startHz) ** share
      const k = 1 - Math.exp((-2 * Math.PI * hz) / ctx.sampleRate)
      low += k * (rng() * 2 - 1 - low)
      data[i] = low * Math.exp(-space.decay * t) * (1 - share)
    }
    // The tail at unit energy, so a send of 1 is about as loud as the sound it is sent.
    let energy = 0
    for (let i = 0; i < length; i++) energy += data[i]! * data[i]!
    const k = 1 / Math.sqrt(energy)
    for (let i = 0; i < length; i++) data[i]! *= k
    space.early.forEach((at, j) => {
      const i = Math.round((at + (ch === j % 2 ? 0 : at * 0.13)) * ctx.sampleRate)
      if (i < length) data[i] = (data[i] ?? 0) + space.earlyGain * (j % 2 ? -1 : 1)
    })
  }
  return buffer
}

type Mode = 'none' | 'day' | 'room' | 'night' | 'quiet'

export function createEngine(ctx: BaseAudioContext, destination: AudioNode, seed: number): Engine {
  const rng = seeded(seed)
  const L = MIX.limiter
  const limiter = new DynamicsCompressorNode(ctx, { threshold: L.thresholdDb, knee: L.kneeDb, ratio: L.ratio, attack: L.attack, release: L.release })
  limiter.connect(destination)
  const mute = gain(ctx, 1)
  mute.connect(limiter)
  const master = gain(ctx, MIX.master)
  master.connect(mute)
  // Everything but your death passes through the world, which your death ducks so it lands.
  const world = gain(ctx, 1)
  world.connect(master)
  // One reverb input, switched to the space you are in.
  const reverb = gain(ctx, 1)
  const sends = Object.fromEntries(
    (Object.keys(SPACES) as (keyof typeof SPACES)[]).map((name) => {
      const send = gain(ctx, 0)
      reverb.connect(send).connect(new ConvolverNode(ctx, { buffer: impulse(ctx, SPACES[name], rng), disableNormalization: true })).connect(gain(ctx, SPACES[name].gain)).connect(world)
      return [name, send]
    }),
  ) as Record<keyof typeof SPACES, GainNode>
  const bus = (level: number): GainNode => {
    const g = gain(ctx, level)
    g.connect(world)
    return g
  }
  const cues = bus(MIX.buses.cues)
  // A pack hissing round you: every hiss through one compressor, so one near hiss is the loudest
  // thing in its moment and six at once are a pack, not a wall.
  const P = MIX.pack
  const pack = new DynamicsCompressorNode(ctx, { threshold: P.thresholdDb, knee: P.kneeDb, ratio: P.ratio, attack: P.attack, release: P.release })
  pack.connect(gain(ctx, P.makeup)).connect(cues)
  /** Your death, over the ducked world. */
  const top = gain(ctx, MIX.buses.cues)
  top.connect(master)
  const intoOf = (sound: SoundCue['sound']): AudioNode => (sound === 'animal.hiss' ? pack : sound === 'player.die' ? top : cues)
  const buses = { tune: bus(MIX.buses.tune), day: bus(MIX.buses.day), night: bus(MIX.buses.night), room: bus(MIX.buses.room) }
  buses.tune.connect(gain(ctx, PLACE.wetNear)).connect(reverb)

  let listener: Listener | null = null
  /** The node a sound at `at` plays into, carrying its volume, distance, side and the space's share of it. */
  function place(cue: SoundCue, into: AudioNode = cues): { readonly node: AudioNode; readonly heard: Heard } {
    const heard = hearCue(cue, listener)
    const input = gain(ctx, heard.gain)
    const wet = cue.at && listener ? PLACE.wetNear + (PLACE.wetFar - PLACE.wetNear) * Math.min(1, heard.metres / PLACE.wetMetres) : PLACE.wetUnplaced
    // The space holds up with distance as the voice falls away: the reverb falls as the square root of the voice.
    const share = cue.volume > 0 ? heard.gain / cue.volume : 1
    input.connect(gain(ctx, wet / Math.sqrt(Math.max(share, 1e-4)))).connect(reverb)
    if (!cue.at || !listener) {
      input.connect(into)
      return { node: input, heard }
    }
    const air = heard.metres > PLACE.airMetres ? Math.max(PLACE.minAirHz, (PLACE.airHz * PLACE.airMetres) / heard.metres) : PLACE.openHz
    const dull = heard.ahead < 0 ? PLACE.openHz + (PLACE.behindHz - PLACE.openHz) * -heard.ahead : PLACE.openHz
    const tone = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: Math.min(air, dull), Q: 0.5 })
    input.connect(tone)
    // Two ears: an equal-power pan, and the far ear later, quieter and shadowed.
    const merger = new ChannelMergerNode(ctx, { numberOfInputs: 2 })
    const side = Math.abs(heard.pan)
    const angle = ((heard.pan + 1) * Math.PI) / 4
    for (const [ear, level, far] of [[0, Math.cos(angle), heard.pan > 0], [1, Math.sin(angle), heard.pan < 0]] as const) {
      const g = gain(ctx, level * (far ? 1 - PLACE.shadowGain * side : 1))
      let node: AudioNode = tone.connect(g)
      if (far) {
        node = node.connect(new DelayNode(ctx, { delayTime: PLACE.itdSeconds * side, maxDelayTime: PLACE.itdSeconds * 2 }))
        node = node.connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: PLACE.openHz + (PLACE.shadowHz - PLACE.openHz) * side, Q: 0.5 }))
      }
      node.connect(merger, 0, ear)
    }
    merger.connect(into)
    return { node: input, heard }
  }
  const hearing: Hearing = { place: (at, volume) => place({ sound: 'animal.call', at: at && { x: at.x, y: 0, z: at.z }, volume }).node, reverb }

  let mode: Mode = 'none'
  let lastDay: Extract<SoundScene, { kind: 'day' }> | null = null
  let tune: Tune | null = null
  let day: Bed | null = null
  let night: Bed | null = null
  let room: Bed | null = null
  let feeding: Feeding | null = null
  /** When each sound last started, by name and, for a placed one, the metre it came from. */
  const lastStarted = new Map<string, number>()
  let hissing: Sounding[] = []
  // Your breath while you sprint: effort builds with sprinting and eases after.
  let sprintSince = -Infinity
  let lastSprint = -Infinity
  let nextBreath = 0
  let breathIn = true
  let surface: 'paving' | 'grass' = 'paving'
  let tuneOn = true

  const space = (name: keyof typeof SPACES, now: number): void => {
    for (const [key, send] of Object.entries(sends)) send.gain.setTargetAtTime(key === name ? 1 : 0, now, MIX.declick)
  }
  /** The cut: the tune and the day stop where they are. */
  const cutDay = (now: number): void => {
    tune?.stop(now)
    day?.stop(now, true)
    tune = null
    day = null
  }
  const stopHeld = (now: number): void => {
    feeding?.stop(now)
    feeding = null
  }

  function effort(now: number): number {
    const B = VOICES.breath
    if (lastSprint === -Infinity) return 0
    if (now - lastSprint < B.gapSeconds) return Math.max(0, Math.min(1, (now - sprintSince) / B.buildSeconds))
    const built = Math.min(1, (lastSprint - sprintSince) / B.buildSeconds)
    return Math.max(0, built * (1 - (now - lastSprint) / B.easeSeconds))
  }

  return {
    update(scene, heardBy, now) {
      listener = heardBy
      const until = now + MIX.aheadSeconds
      const started: HeldStart[] = []
      switch (scene.kind) {
        case 'hold':
          // The dome's first second: the day plays on as it was, mid-phrase, until the claw.
          if (mode === 'day' && lastDay) {
            day?.update(lastDay, now, until)
            tune?.play(lastDay.growth, until)
          }
          break
        case 'day':
          if (mode !== 'day') {
            stopHeld(now)
            night?.stop(now, false)
            room?.stop(now, false)
            ;[night, room] = [null, null]
            day = createDayBed(ctx, buses.day, hearing, rng, now)
            tune = createTune(ctx, buses.tune, rng, now + 0.2)
            space('day', now)
            mode = 'day'
          }
          lastDay = scene
          day?.update(scene, now, until)
          // The sounds page hears one part of the day alone: the tune only when it is that part.
          const tuneHeard = !scene.solo || scene.solo === 'tune'
          if (tuneHeard !== tuneOn) buses.tune.gain.setTargetAtTime(tuneHeard ? MIX.buses.tune : 0, now, MIX.declick)
          tuneOn = tuneHeard
          tune?.play(scene.growth, until)
          break
        case 'room':
          if (mode !== 'room') {
            stopHeld(now)
            cutDay(now)
            night?.stop(now, false)
            night = null
            room = createRoomBed(ctx, buses.room, rng, now)
            space('room', now)
            mode = 'room'
          }
          room?.update(scene, now, until)
          break
        case 'night':
          surface = scene.surface
          if (mode !== 'night') {
            cutDay(now)
            room?.stop(now, false)
            room = null
            night = createNightBed(ctx, buses.night, hearing, rng, now)
            space('night', now)
            mode = 'night'
          }
          night?.update(scene, now, until)
          feeding ??= createFeeding(ctx, cues, reverb, rng)
          started.push(...feeding.update(!scene.solo || scene.solo === 'feeding' ? (scene.feeding ?? []) : [], listener, now, until))
          break
        case 'quiet':
          if (scene.space) space(scene.space, now)
          if (scene.surface) surface = scene.surface
          if (mode !== 'quiet') {
            stopHeld(now)
            cutDay(now)
            night?.stop(now, false)
            room?.stop(now, false)
            ;[night, room] = [null, null]
            mode = 'quiet'
          }
          break
      }
      const e = effort(now)
      if (e > 0.02 && listener) {
        const B = VOICES.breath
        nextBreath = Math.max(nextBreath, now)
        while (nextBreath < until) {
          const cycle = B.cycleSeconds * (1 - (1 - B.fastest) * e)
          const seconds = cycle * (breathIn ? B.inShare : 1 - B.inShare)
          breathOf({ ctx, out: place({ sound: 'step.sprint', at: null, volume: B.level * e }).node, t: nextBreath, rng }, breathIn, 1, seconds)
          nextBreath += seconds
          breathIn = !breathIn
        }
      }
      return started
    },
    cue(cue, scene, heardBy, now) {
      listener = heardBy ?? listener
      // The same sound from the same place is not started twice at once (your footsteps arrive every
      // tick); four animals hissing at once from four places are four hisses.
      // R89: at night an animal eating is heard from the scene for as long as it eats (feeding.ts),
      // so the view's sample of it is that already.
      if (cue.sound === 'animal.feed' && scene.kind === 'night') return null
      const key = repeatKey(cue)
      if (now - (lastStarted.get(key) ?? -Infinity) < MIX.repeatSeconds) return null
      if (cue.sound === 'animal.hiss') {
        const metres = hearCue(cue, heardBy ?? listener).metres
        if (!admitHiss(hissing, metres, now)) return null
        hissing = [...hissing.filter((h) => h.until > now), { metres, until: now + VOICES.hiss.seconds + MIX.hissVoices.restSeconds }]
      }
      lastStarted.set(key, now)
      const { node, heard } = place(cue, intoOf(cue.sound))
      if (cue.sound === 'player.die') {
        // R80: your death is heard over everything: the world drops away under it and comes back.
        const D = MIX.deathDuck
        world.gain.cancelScheduledValues(now)
        world.gain.setValueAtTime(world.gain.value, now)
        world.gain.linearRampToValueAtTime(D.to, now + D.downSeconds)
        world.gain.setValueAtTime(D.to, now + D.downSeconds + D.holdSeconds)
        world.gain.linearRampToValueAtTime(1, now + D.downSeconds + D.holdSeconds + D.backSeconds)
      }
      const s: Strike = { ctx, out: node, t: now, rng }
      const own = cue.at === null && (cue.sound === 'step.walk' || cue.sound === 'step.sprint')
      if (own) {
        const sprint = cue.sound === 'step.sprint'
        if (sprint) {
          if (now - lastSprint > VOICES.breath.gapSeconds) sprintSince = now
          lastSprint = now
        }
        stepOn(s, scene.kind === 'night' ? scene.surface : surface, sprint)
      } else {
        VOICE[cue.sound](s, kindAt(scene, cue.at))
      }
      return heard
    },
    setMuted(muted, now) {
      mute.gain.setTargetAtTime(muted ? 0 : 1, now, MIX.declick)
    },
    dispose(now) {
      stopHeld(now)
      cutDay(now)
      night?.stop(now, true)
      room?.stop(now, true)
      ;[night, room] = [null, null]
      mode = 'none'
      mute.gain.setTargetAtTime(0, now, MIX.declick)
      limiter.disconnect()
    },
  }
}

