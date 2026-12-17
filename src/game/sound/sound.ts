/** Unit `shell`. Plays SoundCues with WebAudio; synthesised placeholders until sound assets exist. */
import type { SoundCue, SoundName } from '../../contract/view.ts'
import { right } from '../../core/geom/vec2.ts'

export interface Listener {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly yaw: number
}

export interface SoundPlayer {
  play(cues: readonly SoundCue[], listener: Listener | null): void
  dispose(): void
}

interface Tone {
  readonly hz: number
  /** Where the pitch ends, for a sweep; the same as `hz` for a flat tone. */
  readonly toHz: number
  readonly seconds: number
  /** `noise`: white noise through a band at `hz` sweeping to `toHz` (a hiss), in place of a tone. */
  readonly wave: OscillatorType | 'noise'
}

const tone = (hz: number, seconds: number, wave: Tone['wave'] = 'sine', toHz = hz): Tone => ({ hz, toHz, seconds, wave })

/** A placeholder tone for every sound, until recorded sounds exist. */
const TONES: Readonly<Record<SoundName, Tone>> = {
  'ui.click': tone(900, 0.04, 'square'),
  'ui.refuse': tone(180, 0.15, 'square', 120),
  'ui.cash': tone(1200, 0.12, 'triangle', 1800),
  'ui.card': tone(520, 0.3, 'triangle', 780),
  'park.ambience': tone(110, 0.6, 'sine'),
  'park.crowd': tone(300, 0.5, 'sawtooth', 260),
  'park.siren': tone(700, 0.8, 'sawtooth', 1100),
  'radio.chatter': tone(1500, 0.15, 'square', 1300),
  'radio.rollCall': tone(1400, 0.4, 'square', 1200),
  'rifle.shot': tone(160, 0.12, 'sawtooth', 50),
  'rifle.dry': tone(2000, 0.03, 'square'),
  'rifle.reload': tone(600, 0.2, 'square', 900),
  'flare.throw': tone(400, 0.2, 'triangle', 200),
  'flare.burn': tone(90, 0.8, 'sawtooth'),
  // R87: the horn on the relay's box as it comes on, long and low, the loudest thing in the night (its cue's volume).
  'relay.on': tone(233, 2.4, 'sawtooth', 220),
  'door.open': tone(140, 0.5, 'sawtooth', 90),
  'station.save': tone(660, 0.35, 'triangle', 990),
  'station.refill': tone(500, 0.25, 'triangle', 700),
  'step.walk': tone(80, 0.05, 'triangle'),
  'step.sprint': tone(100, 0.04, 'triangle'),
  'animal.roar': tone(70, 1.2, 'sawtooth', 45),
  'animal.call': tone(220, 0.9, 'sawtooth', 120),
  'animal.hurt': tone(500, 0.2, 'sawtooth', 300),
  'animal.die': tone(300, 0.5, 'sawtooth', 80),
  'animal.charge': tone(60, 0.6, 'sawtooth', 90),
  // R55, R59: the warning the owner wrote, a hiss: breath through the teeth, rising then cut.
  'animal.hiss': tone(3200, 0.7, 'noise', 5200),
  // R50: a footfall of something very large, felt more than heard.
  'animal.step': tone(48, 0.35, 'sine', 30),
  'pack.chitter': tone(1800, 0.2, 'square', 2400),
  'member.shout': tone(350, 0.3, 'sawtooth', 280),
  'member.die': tone(260, 0.6, 'sawtooth', 90),
  'player.die': tone(200, 1, 'sawtooth', 40),
  'sting.strike': tone(55, 1, 'square', 52),
  'sting.ending': tone(330, 1.5, 'triangle', 660),
}

const MASTER_VOLUME = 0.2
/** A placed sound at this many metres plays at full volume, and falls off as 1 / distance beyond. */
const NEAR_METRES = 10
/** The same sound is not started again within this many seconds (footsteps arrive every tick). */
const REPEAT_SECONDS = 0.08

/** Volume and stereo position of a placed cue for a listener, or none for a sound without a place. */
export function placeCue(cue: SoundCue, listener: Listener | null): { readonly gain: number; readonly pan: number } {
  if (!cue.at || !listener) return { gain: cue.volume, pan: 0 }
  const dx = cue.at.x - listener.x
  const dz = cue.at.z - listener.z
  const distance = Math.hypot(dx, dz)
  if (distance < 1e-6) return { gain: cue.volume, pan: 0 }
  const side = right(listener.yaw)
  return { gain: cue.volume * Math.min(1, NEAR_METRES / distance), pan: (dx * side.x + dz * side.z) / distance }
}

/** Events that can carry the player's gesture: the AudioContext starts or resumes only inside one. */
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const

/**
 * The AudioContext starts inside the player's first click or key press, since a browser refuses one
 * started earlier and warns. Until it runs, cues are dropped rather than queued for one loud burst.
 */
export function createSoundPlayer(): SoundPlayer {
  let context: AudioContext | null = null
  const lastStarted = new Map<SoundName, number>()
  let noise: AudioBuffer | null = null
  /** One second of white noise, made once, for every hiss. */
  const noiseOf = (ctx: AudioContext): AudioBuffer => {
    if (noise) return noise
    noise = new AudioBuffer({ length: ctx.sampleRate, sampleRate: ctx.sampleRate })
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    return noise
  }
  const wake = (): void => {
    if (navigator.userActivation && !navigator.userActivation.isActive) return
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume().catch(() => {})
  }
  for (const type of GESTURES) window.addEventListener(type, wake, { capture: true })

  const start = (ctx: AudioContext, cue: SoundCue, listener: Listener | null): void => {
    const now = ctx.currentTime
    if (now - (lastStarted.get(cue.sound) ?? -Infinity) < REPEAT_SECONDS) return
    lastStarted.set(cue.sound, now)
    const { hz, toHz, seconds, wave } = TONES[cue.sound]
    const { gain, pan } = placeCue(cue, listener)
    const envelope = new GainNode(ctx, { gain: 0 })
    envelope.connect(new StereoPannerNode(ctx, { pan })).connect(ctx.destination)
    let source: AudioScheduledSourceNode
    if (wave === 'noise') {
      // A hiss swells for most of its length and is cut off, unlike a tone's quick attack and fade.
      const band = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: hz, Q: 1.4 })
      band.frequency.linearRampToValueAtTime(toHz, now + seconds)
      const noise = new AudioBufferSourceNode(ctx, { buffer: noiseOf(ctx) })
      noise.connect(band).connect(envelope)
      envelope.gain.linearRampToValueAtTime(gain * MASTER_VOLUME, now + seconds * 0.7)
      source = noise
    } else {
      const oscillator = new OscillatorNode(ctx, { type: wave, frequency: hz })
      oscillator.frequency.linearRampToValueAtTime(toHz, now + seconds)
      oscillator.connect(envelope)
      envelope.gain.linearRampToValueAtTime(gain * MASTER_VOLUME, now + 0.01)
      source = oscillator
    }
    envelope.gain.linearRampToValueAtTime(0, now + seconds)
    source.start(now)
    source.stop(now + seconds)
  }

  return {
    play(cues, listener) {
      if (context?.state !== 'running') return
      for (const cue of cues) start(context, cue, listener)
    },
    dispose() {
      for (const type of GESTURES) window.removeEventListener(type, wake, { capture: true })
      void context?.close()
      context = null
    },
  }
}
