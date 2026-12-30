/**
 * Unit `shell`. The sound engine on any BaseAudioContext: the mix (buses, three spaces' reverbs, a
 * limiter), where each cue is heard from, which beds and tune play for the scene, and the cut between
 * the halves. The live player (sound.ts) and the offline renderer (src/soundpage) drive the same engine.
 */
import type { SoundCue } from '../../contract/view.ts'
import { TAKEN_HEARD } from '../../core/data/taken.ts'
import { WAKE } from '../../core/data/breach.ts'
import { ANIMAL_UNSEEN } from '../../core/data/animals.ts'
import { OWN_SOUND } from '../../core/data/ownSound.ts'
import { SEAT_NIGHT } from '../../core/data/seat.ts'
import { TUNNEL_SOUND, BIG_CALL, EARS, EARS_OUT, FB_SOUND, GROWL, KINDS, LIMP_GAIT, MIX, NIGHT_ORDER, PACK_FOLLOW, PACK_VOICE, PACK_WOUND, PLACE, PROWL, CLEAR_SOUND, ROOM_SOUND, SPACES, STRUCK_MEANT, VOICES, WALLED, WAY_OUT_SOUND } from '../../core/data/sound.ts'
import { ROOM } from '../../core/data/room.ts'
import { forward, right } from '../../core/geom/vec2.ts'
import { type Bed, createDayBed, createIslandBed, createNightBed, createRoomBed, type Hearing } from './beds.ts'
import { createFeeding, type Feeding, heldAt, heldAtYou, type HeldStart } from './feeding.ts'
import { createWayOut, type WayOut } from './wayOut.ts'
import { createHold, type Hold } from './hold.ts'
import { chitterHeld, closenessOf, createChitterRest, createHissRest, keyAt } from './rests.ts'
import { createHurt, type Hurting } from './hurt.ts'
import { createWinded, type Winded } from './winded.ts'
import { createStun, type Stun } from './stun.ts'
import { createComing, type Coming } from './coming.ts'
import { createFollow, type Follow } from './follow.ts'
import { heardAs, tuningOf } from './hush.ts'
import { createGait, type Gait } from './gait.ts'
import { behindOf, headPanner, type EarsMode } from './out.ts'
import { createProwl, prowling } from './prowl.ts'
import { createBelow } from './below.ts'
import { roomHumOf } from './protoVoices.ts'
import { type Gives, type Holder, holdOf, stepAside } from './order.ts'
import { animalAt, onScreen } from './heard.ts'
import { createGrateRain, type GrateRain } from './grateRain.ts'
import { throughEarth } from './underEarth.ts'
import type { HeardAnimal, SoundScene } from './scene.ts'
import { bentBy, filter, gain, noise, seeded, struckNow, type Strike } from './synth.ts'
import { createTune, type Tune } from './tune.ts'
import { createTells } from './tells.ts'
import { createSpeech } from './speech.ts'
import { outLoud, SPEECH_SOUND } from '../../core/data/speech.ts'
import { HALL_SOUND } from '../../core/data/hallSound.ts'
import { EARS_RING } from '../../core/data/ownHands.ts'
import { alarmOf, callOf, limpStepOf, overheadOf, rumbleOf, stepOn, tellOf, VOICE, warningOf, type Surface, type AnimalKind } from './voices.ts'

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
  /** Over your head, through the earth (SoundCue.over). */
  readonly over?: true
  /** Seconds from the frame that asked for it until it is heard, where the engine keeps it for then (AT_THE_BEAT). Absent: as the cue says. */
  readonly later?: number
  /** Round three: what the cue was played as, when a cue has more than one way of sounding (a pack's warning: `hiss`, `clack`...; `alarm` first). */
  readonly as?: string
}

/** How a sound falls away with distance: whole within `nearMetres`, then as (near / metres) ** `power`. */
export interface Law {
  readonly nearMetres: number
  readonly power: number
}

/** What of his coaster's train is loud. */
const FAR_TRAIN: ReadonlySet<string> = new Set(['train.off', 'train.bell', 'train.chain', 'train.rolls', 'train.rush', 'train.falls', 'train.brakes'])
/** Volume, side and distance of a placed cue for a listener; `given`: a law of the caller's own (sound thirteen: a flight's feet). */
export function hearCue(cue: SoundCue, listener: Listener | null, given?: Law): Heard {
  if (!cue.at || !listener) return { gain: cue.volume, pan: 0, ahead: 1, metres: 0 }
  const dx = cue.at.x - listener.x
  const dz = cue.at.z - listener.z
  const metres = Math.hypot(dx, dz)
  if (metres < 1e-6) return { gain: cue.volume, pan: 0, ahead: 1, metres: 0 }
  const side = right(listener.yaw)
  const front = forward(listener.yaw)
  // Round four: the big one's call keeps its own law, so its loudness says how far (BIG_CALL); round six: the
  // siren its own, heard across the park from the shelter (VOICES.siren.law).
  // Sound thirteen: a far wound and its pair's flight, theirs (PACK_WOUND). R326: his coaster's train, heard across the park.
  const law = given ?? (cue.sound === 'big.call' ? BIG_CALL : cue.sound === 'night.siren' ? VOICES.siren.law : cue.sound === 'pack.wound' || cue.sound === 'pack.flee' ? PACK_WOUND.law : FAR_TRAIN.has(cue.sound) ? OWN_SOUND.train.law : cue.line !== undefined && outLoud(cue.line) ? SPEECH_SOUND.thereLaw : cue.sound === 'way.hoist' || cue.sound === 'way.brood' || cue.sound === 'way.bells' ? HALL_SOUND.ways.law : cue.sound === 'lift.wheel' ? OWN_SOUND.lift.law : { nearMetres: PLACE.nearMetres, power: 1 })
  // What is over you has less of a side the more it is over you.
  const off = cue.over === undefined ? metres : Math.hypot(metres, cue.over)
  return {
    gain: cue.volume * Math.min(1, (law.nearMetres / off) ** law.power),
    pan: (dx * side.x + dz * side.z) / off,
    ahead: (dx * front.x + dz * front.z) / off,
    metres: off,
    ...(cue.over === undefined ? {} : { over: true as const }),
  }
}

/** Volume and stereo position of a placed cue for a listener, or none for a sound without a place. */
export function placeCue(cue: SoundCue, listener: Listener | null): { readonly gain: number; readonly pan: number } {
  const { gain, pan } = hearCue(cue, listener)
  return { gain, pan }
}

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

/** Round four: how near the big one's call is, 1 within its near law to 0 at `BIG_CALL.farMetres`. */
export const nearOf = (metres: number): number => Math.max(0, Math.min(1, (BIG_CALL.farMetres - metres) / (BIG_CALL.farMetres - BIG_CALL.nearMetres)))

/** A strike into a gain of its own. */
const into = (s: Strike, level: number): Strike => {
  const g = gain(s.ctx, level)
  g.connect(s.out)
  return { ...s, out: g }
}

/** Your death and what you wake to, heard over the world your death has ducked. */
// lane/no-screen (R238): and the revolver's shot, over the world it deafens you to (EARS_RING).
const OVER_THE_DUCK: ReadonlySet<SoundCue['sound']> = new Set(['player.thrown', 'player.die', 'player.wake', 'contain.failed', 'revolver.shot'])

/** Sound seven: the animals' sounds your hurt breath steps aside for, within a pack's reach (HUNTER_SIGHT.litMetres is 05's). */

/** Sound fifteen (GROWL): a bite landed (on you, your death, a man): the growl it came after is spent. */
const BITES: ReadonlySet<SoundCue['sound']> = new Set(['player.hurt', 'player.thrown', 'player.die', 'member.hit'])

/** Round three: the cues of the waking, heard at the red beat after a death (WAKE). */
const AT_THE_BEAT: ReadonlySet<SoundCue['sound']> = new Set(['player.wake', 'rifle.reload', 'contain.failed'])

/** Which cues count as the same sound started again: by name, and for a placed one the metre it comes from. */
export const repeatKey = (cue: SoundCue): string => (cue.at ? `${cue.sound}@${Math.round(cue.at.x)},${Math.round(cue.at.z)}` : cue.sound)

export interface Engine {
  /**
   * The scene now: starts, stops and feeds the beds, the tune and the held sounds (an animal eating).
   * Call it often (every frame, or every slice offline). Returns the held sounds that started or stopped.
   */
  update(scene: SoundScene, listener: Listener | null, now: number): readonly HeldStart[]
  /** Starts a cue at `now`; returns how it was heard (null when it was dropped as a repeat). */
  cue(cue: SoundCue, scene: SoundScene, listener: Listener | null, now: number): Heard | null
  /** How loud all of it is, and each sort of it (front/settings.ts), 0 to 1. */
  setLoud(all: number, loud: Readonly<Record<Loud, number>>, now: number): void
  /** lane/no-screen (R239): fetches the spoken lines now and settles when they are here, for a render that cannot wait for them as it goes. */
  voices(): Promise<void>
  /** Sound fifteen (EARS_OUT): speakers or headphones, for every sound placed from now. */
  setEars(mode: EarsMode): void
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

type Mode = 'none' | 'day' | 'island' | 'room' | 'night' | 'quiet'

/**
 * Sound sixteen (Addendum 32 (3)): dice for one event's voice from its own numbers: the sound, the rules' tick, its animal
 * and where it stands. The same night replayed names the same voices whatever the page's own dice (sound.ts seeds them
 * afresh on each page); a scene with no tick (the sounds page) has the page's dice.
 */
export function eventDice(cue: SoundCue, scene: SoundScene, who: HeardAnimal | null, fallback: () => number): () => number {
  if (scene.kind !== 'night' || scene.tick === undefined) return fallback
  const text = `${cue.sound}|${scene.tick}|${who?.key ?? ''}|${Math.round((cue.at?.x ?? 0) * 10)}|${Math.round((cue.at?.z ?? 0) * 10)}`
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
  return seeded(h >>> 0)
}

/** What a sound of the night comes from, for a measure of one against the rest (tools/sound/night-mix.ts). */
export type Part = 'voices' | 'animals' | 'body' | 'bed' | 'world'
export const partOf = (sound: string): Part =>
  sound === 'voice.say' ? 'voices' : /^(animal|pack|big)\./.test(sound) ? 'animals' : /^(step|player|revolver|rifle|pistol|rounds|magazine|breath|map)\./.test(sound) ? 'body' : 'world'

/** What a player can make louder or softer by itself (R338). */
export type Loud = 'voices' | 'animals' | 'music' | 'rest'
export const LOUDS: readonly Loud[] = ['voices', 'animals', 'music', 'rest']
export const loudOf = (sound: string): Loud =>
  /^(voice|advisor|radio)\.|^(member\.(shout|die)|park\.(gasp|crowd|ambience)|coaster\.scream)$/.test(sound) ? 'voices' : /^(animal|pack|big)\.|^sky\.(?!r)/.test(sound) ? 'animals' : /^(verdict|move|sting)\.|^evening\.phrase$|^(line\.(tune|open)|park\.(chime|star|plot))$/.test(sound) ? 'music' : 'rest'

/** `only`: everything goes as it does and one part of it is let through, for a measure; play never asks. */
export function createEngine(ctx: BaseAudioContext, destination: AudioNode, seed: number, only?: Part): Engine {
  const rng = seeded(seed)
  /** Round three: each pack's own dice (by its voice and the night's seed), so two packs, or two nights, never warn alike. */
  const packDice = new Map<number, () => number>()
  const diceOf = (voice: number | undefined): (() => number) => {
    if (voice === undefined) return rng
    let dice = packDice.get(voice)
    if (!dice) packDice.set(voice, (dice = seeded((Math.imul(seed, 0x2c1b3c6d) ^ Math.floor(voice * 0x7fffffff)) >>> 0)))
    return dice
  }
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
  /** Each space's tail coming back, so the cut can stop the day's tail with the day (round five). */
  const returns = {} as Record<keyof typeof SPACES, GainNode>
  const sends = Object.fromEntries(
    (Object.keys(SPACES) as (keyof typeof SPACES)[]).map((name) => {
      const send = gain(ctx, 0)
      returns[name] = gain(ctx, SPACES[name].gain)
      reverb.connect(send).connect(new ConvolverNode(ctx, { buffer: impulse(ctx, SPACES[name], rng), disableNormalization: true })).connect(returns[name]).connect(world)
      return [name, send]
    }),
  ) as Record<keyof typeof SPACES, GainNode>
  const bus = (level: number): GainNode => {
    const g = gain(ctx, level)
    g.connect(world)
    return g
  }
  const cues = bus(MIX.buses.cues)
  const each = (into: AudioNode): Record<Loud, GainNode> => Object.fromEntries(LOUDS.map((k) => { const g = gain(ctx, 1); g.connect(into); return [k, g] })) as Record<Loud, GainNode>
  /** Every cue goes through the loudness of its sort, and so does its echo. */
  const loud = each(cues), echo = each(reverb)
  /** And the tune, which is no cue. */
  const music = gain(ctx, 1)
  music.connect(world)
  /** Where what the engine keeps sounding itself goes: your breath and what you hold are yours, a run in your frame an animal's. */
  const cuesOf = (part: Part): AudioNode => {
    const sort = loud[part === 'voices' || part === 'animals' ? part : 'rest']
    if (only === undefined) return sort
    const g = gain(ctx, only === part ? 1 : 0)
    g.connect(sort)
    return g
  }
  const [mine, theirs, spokenInto] = [cuesOf('body'), cuesOf('animals'), cuesOf('voices')]
  /** And their echo with them. */
  const echoOf = (part: Part): AudioNode => (only === undefined || only === part ? echo[part === 'voices' || part === 'animals' ? part : 'rest'] : gain(ctx, 0))
  // A pack hissing round you: every hiss through one compressor, so one near hiss is the loudest
  // thing in its moment and six at once are a pack, not a wall.
  const P = MIX.pack
  const pack = new DynamicsCompressorNode(ctx, { threshold: P.thresholdDb, knee: P.kneeDb, ratio: P.ratio, attack: P.attack, release: P.release })
  pack.connect(gain(ctx, P.makeup)).connect(loud.animals)
  /** Your death, over the ducked world. */
  const top = gain(ctx, MIX.buses.cues)
  top.connect(master)
  /** Sound thirteen: the followers' chuckles and feet, through one gain, so a sound that holds the air cuts any on their way. */
  const followers = gain(ctx, 1)
  followers.connect(loud.animals)
  const intoOf = (sound: SoundCue['sound']): AudioNode => (sound === 'animal.hiss' ? pack : OVER_THE_DUCK.has(sound) ? top : sound === 'pack.follow' ? followers : loud[loudOf(sound)])
  /**
   * The sounds that step aside for others (NIGHT_ORDER): the horn and the siren. Each sounding one plays through a gain of
   * its own ahead of its place, so its echo in the night steps aside with it (round four: a far siren is mostly echo, and a
   * duck after the place left the echo whole). The last few of each are kept.
   */
  const stepsAside: Record<'horn' | 'siren', GainNode[]> = { horn: [], siren: [] }
  const ASIDE: Partial<Record<SoundCue['sound'], 'horn' | 'siren'>> = { 'job.horn': 'horn', 'night.siren': 'siren' }
  const buses = { tune: ((g) => { g.disconnect(); g.connect(music); return g })(bus(MIX.buses.tune)), day: bus(MIX.buses.day), night: bus(MIX.buses.night), room: bus(MIX.buses.room) }
  if (only !== undefined && only !== 'bed') for (const b of Object.values(buses)) b.disconnect()
  /**
   * Round five: the cues heard by day go through a gain of their own, so the cut stops them with the day
   * (a verdict's phrase, a set-down still ringing) as a thing cut off; a new one takes the next day's.
   */
  const throughDay = (): { readonly all: GainNode; readonly loud: Record<Loud, GainNode> } => { const all = gain(ctx, 1); all.connect(cues); return { all, loud: each(all) } }
  let dayCues = throughDay()
  /** How loud each sort is now. */
  let level: Readonly<Record<Loud, number>> = { voices: 1, animals: 1, music: 1, rest: 1 }
  buses.tune.connect(gain(ctx, PLACE.wetNear)).connect(echo.music)

  let listener: Listener | null = null
  let ears: EarsMode = EARS_OUT.defaultMode
  /**
   * The node a sound at `at` plays into, carrying its volume, distance, side and the space's share of it. Sound fifteen:
   * `walled`, heard round a wall (WALLED); on headphones put round your head by the head-related panner (out.ts).
   */
  function place(given: SoundCue, into: AudioNode = loud[loudOf(given.sound)], law?: Law, behind = false): { readonly node: AudioNode; readonly heard: Heard } {
    // In a tunnel what is over him comes through the earth or by a grate (underEarth.ts); what he does with his own hands is by him.
    const under = lastNight?.tunnel !== undefined && mode === 'night' && given.at && listener && (loudOf(given.sound) === 'animals' || given.sound === 'grate.step' || Math.hypot(given.at.x - listener.x, given.at.z - listener.z) > 3) ? throughEarth(lastNight.tunnel, given.at, listener) : null
    const cue: SoundCue = under === null ? given : { ...given, at: { ...given.at!, ...under.at }, over: under.over }, walled = behind && under === null
    const heard = hearCue(cue, listener, law)
    const input = gain(ctx, heard.gain * (under !== null ? 10 ** (under.db / 20) : walled && cue.at && listener ? 10 ** (WALLED.db / 20) : 1) * (only !== undefined && partOf(cue.sound) !== only ? 0 : 1))
    const wet = cue.at && listener ? PLACE.wetNear + (PLACE.wetFar - PLACE.wetNear) * Math.min(1, heard.metres / PLACE.wetMetres) : PLACE.wetUnplaced
    // The space holds up with distance as the voice falls away: the reverb falls as the square root of the voice.
    const share = cue.volume > 0 ? heard.gain / cue.volume : 1
    const send = (k: number): void => void input.connect(gain(ctx, (wet * k) / Math.sqrt(Math.max(share, 1e-4)))).connect(echo[loudOf(cue.sound)])
    if (!cue.at || !listener) {
      send(1)
      input.connect(into)
      return { node: input, heard }
    }
    const air = heard.metres > PLACE.airMetres ? Math.max(PLACE.minAirHz, (PLACE.airHz * PLACE.airMetres) / heard.metres) : PLACE.openHz
    const tone = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: Math.min(air, under?.hz ?? (walled ? WALLED.hz : PLACE.openHz)), Q: 0.5 })
    input.connect(tone)
    if (ears === 'headphones') {
      send(1)
      tone.connect(headPanner(ctx, heard.pan, heard.ahead, (cue.at.y ?? 0) - listener.y, heard.metres)).connect(into)
      return { node: input, heard }
    }
    // Sound fifteen, step 3: on speakers a sound behind you is told by BEHIND.way (out.ts behindOf).
    const toEars = gain(ctx, 1)
    send(behindOf(ctx, tone, toEars, Math.max(0, -heard.ahead)).wet)
    // Two ears: an equal-power pan, and the far ear later, quieter and shadowed.
    const merger = new ChannelMergerNode(ctx, { numberOfInputs: 2 })
    const side = Math.abs(heard.pan)
    const angle = ((heard.pan + 1) * Math.PI) / 4
    for (const [ear, level, far] of [[0, Math.cos(angle), heard.pan > 0], [1, Math.sin(angle), heard.pan < 0]] as const) {
      const g = gain(ctx, level * (far ? 1 - PLACE.shadowGain * side : 1))
      let node: AudioNode = toEars.connect(g)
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
  let lastNight: Extract<SoundScene, { kind: 'night' }> | null = null
  let tune: Tune | null = null
  let day: Bed | null = null
  /** Sound fourteen: the island's bed while it is the day's, for what it starts (op=heard). */
  let island: ReturnType<typeof createIslandBed> | null = null
  let night: Bed | null = null
  let room: Bed | null = null
  let feeding: Feeding | null = null
  let wayOut: WayOut | null = null
  /** Sound thirteen: the boarding's boots and door are started once, as it begins. */
  let boarded = false
  let holding: Hold | null = null
  /** What falls through the grate he is by, in a tunnel; whether he is in one; and what the earth leaves of the night's own bed there. */
  let grateRain: GrateRain | null = null
  let inTunnel = false
  const overhead = { tone: new BiquadFilterNode(ctx, { type: 'lowpass', frequency: PLACE.openHz, Q: 0.5 }), level: gain(ctx, 1) }
  overhead.tone.connect(overhead.level).connect(buses.night)
  /** Sound seven (05 rule 3): your breath while you are hurt; a large animal stunned, where it lies. */
  let hurting: Hurting | null = null
  /** R224: your breath as you run and as you get it back. */
  let winded: Winded | null = null
  let stun: Stun | null = null
  /** Sound nine: a striker's second in your frame, heard rising where it stands (coming.ts). */
  let coming: Coming | null = null
  /** Sound eleven: a hurt animal's limp (gait.ts); the second fight's followers (follow.ts). */
  let gait: Gait | null = null
  let follow: Follow | null = null
  /** Sound fifteen (GROWL): each animal growling (its key): when its growl began and its seconds to the bite. */
  const growling = new Map<string, { readonly from: number; readonly lead: number }>()
  /** Sound fifteen (PROWL): each animal awake to you and near, heard prowling; and whether the bed has stepped down for one. */
  const prowl = createProwl(seeded((seed ^ 0x5f3759df) >>> 0))
  let ducked = false
  /** R265: the instant before the worst: a hunter near is growling or coming, and everything else has stopped. */
  let still = false
  /**
   * Sound thirteen (NIGHT_ORDER): `sound`, heard `metres` off from `at`, holds the air; who gives way to it does, each
   * until the latest hold on it is over.
   */
  const asideUntil: Record<Gives, number> = { followers: -Infinity, horn: -Infinity, siren: -Infinity, hurt: -Infinity, breath: -Infinity }
  const holdFor = (sound: SoundCue['sound'] | Holder, at: number, metres: number, now: number): void => {
    const h = holdOf(sound, at)
    if (h === null) return
    // R224: whatever your hurt breath steps aside for, the breath of a run does, by its own measure.
    for (const g of h.gives.flatMap((x): Gives[] => (x === 'hurt' ? ['hurt', 'breath'] : [x]))) {
      if ((g === 'hurt' || g === 'breath') && metres > NIGHT_ORDER.gives[g].withinMetres) continue
      const until = (asideUntil[g] = Math.max(h.to, asideUntil[g] > now ? asideUntil[g] : -Infinity))
      const params = g === 'followers' ? [followers.gain] : g === 'hurt' ? [hurting?.aside()].filter((p) => p != null) : g === 'breath' ? [winded?.aside()].filter((p) => p != null) : stepsAside[g].map((n) => n.gain)
      for (const p of params) stepAside(p, g, h.from, until, now)
      if (g === 'followers') (follow ??= createFollow()).hold(h.from, h.to)
    }
  }
  /** lane/no-screen (R239): the lines spoken aloud. */
  const speech = createSpeech(ctx)
  /** When each sound last started, by name and, for a placed one, the metre it came from. */
  const lastStarted = new Map<string, number>()
  /** The cue each line was asked for by: one said out loud by somebody who stands there is told of from where he stands (423: "right in my ear while they stand forty metres off"), every other at you. */
  const saidBy = new Map<string, SoundCue>()
  const saidNow = (l: { readonly line: string; readonly at: number; readonly broken?: true }): HeldStart => {
    const key = `voice.say:${l.line}${l.broken ? ':stop' : ''}`, from = saidBy.get(l.line)
    return { ...(from?.at && outLoud(l.line) ? heldAt(key, hearCue(from, listener)) : heldAtYou(key, 1)), at: l.at }
  }
  let hissing: Sounding[] = []
  // Sound eight: one animal's hiss rests, and a chitter rests the less the nearer it is (rests.ts).
  const hissRest = createHissRest()
  const chitterRest = createChitterRest()
  /** R80, R119: when your last death was heard; what you wake to is heard at its red beat (WAKE.holdSeconds on). */
  let diedAt = -Infinity
  /** Round three: each roused pack (by its voice) and when it was last heard, so its alarm is its first warning only. */
  const roused = new Map<number, number>()
  /** Sound fifteen: a pack mate's answer, scheduled by a cue, reported with the next update's starts (op=heard lists every animal sound). */
  const answered: HeldStart[] = []
  /** Round three: each crouch to a leap tells, as long as it lasts (tells.ts). */
  const tells = createTells<string>()
  /** Round six: the packs (by voice) a job's horn had called last frame, so each answers its blast once. */
  let called = new Set<number>()
  /** A strike for an animal's sound: in its own voice and its pack's (a bend on every oscillator) and what stirred it. */
  const animalStrike = (s: Strike, who: HeardAnimal | null, cents = who?.cents ?? 0): Strike => {
    const own = cents ? { ...s, cents, bend: bentBy(ctx, s.t, cents) } : s
    if (!who || who.voice === undefined) return own
    return { ...own, rng: diceOf(who.voice), bend: bentBy(ctx, s.t, cents + (who.voice - 0.5) * 2 * PACK_VOICE.cents), who: who.voice, ...(who.stirred ? { stir: who.stirred } : {}), ...(who.limping ? { limp: true } : {}) }
  }
  let surface: Surface = 'paving'
  let tuneOn = true

  const space = (name: keyof typeof SPACES, now: number): void => {
    for (const [key, send] of Object.entries(sends)) send.gain.setTargetAtTime(key === name ? 1 : 0, now, MIX.declick)
  }
  /** The cut: the tune, the day and the day's cues still sounding stop where they are. */
  const cutDay = (now: number): void => {
    tune?.stop(now)
    day?.stop(now, true)
    tune = null
    day = null
    island = null
    if (mode === 'day' || mode === 'island') {
      // The park's own echo goes with it: a cut, not a tail.
      returns.day.gain.cancelScheduledValues(now)
      returns.day.gain.setValueAtTime(returns.day.gain.value, now)
      returns.day.gain.linearRampToValueAtTime(0, now + MIX.declick)
      const { gain: down } = dayCues.all
      down.cancelScheduledValues(now)
      down.setValueAtTime(down.value, now)
      down.linearRampToValueAtTime(0, now + MIX.declick)
      dayCues = throughDay()
      for (const k of LOUDS) dayCues.loud[k].gain.value = level[k]
    }
  }
  // Sound sixteen (ROOM_SOUND): from below, under prototype 1's room: its hum while you are in it, the feet overhead, and an
  // animal standing over the hatch you are at, through the steel (below.ts says which).
  const belowClock = createBelow()
  type Running = { readonly level: GainNode; readonly sources: readonly AudioScheduledSourceNode[] }
  let hum: Running | null = null
  const rumbles = new Map<string, Running & { readonly until: number; readonly heard: Heard }>()
  const cut = (r: Running, now: number, seconds: number): void => {
    r.level.gain.cancelScheduledValues(now)
    r.level.gain.setTargetAtTime(0, now, seconds / 3)
    for (const source of r.sources) source.stop(now + seconds)
  }
  const hearBelow = (scene: Extract<SoundScene, { kind: 'night' }> | null, now: number): HeldStart[] => {
    const R = ROOM_SOUND
    const below = scene?.below
    const started: HeldStart[] = []
    const hums = below?.inRoom === true && below.quiet !== true
    if (hums && !hum) {
      const level = gain(ctx, R.hum.level)
      level.connect(cues)
      hum = { level, sources: roomHumOf({ ctx, out: level, t: now, rng }, R.hum.heldSeconds) }
      started.push(heldAtYou('room.hum', R.hum.level))
    } else if (!hums && hum) {
      cut(hum, now, R.hum.outSeconds)
      hum = null
      started.push(heldAtYou('room.hum:stop', 0))
    }
    const heard = scene && below ? belowClock.update(below, scene.player, scene.animals, now) : { steps: [], atHatch: [] }
    for (const a of heard.steps) {
      const { node, heard: h } = place({ sound: 'animal.overhead', at: { x: a.at.x, y: 0, z: a.at.z }, volume: R.overhead.volume, over: ROOM.floorDepthMetres })
      overheadOf({ ctx, out: node, t: now, rng }, a.kind)
      started.push({ ...heldAt('animal.overhead', h), ...(a.key ? { who: a.key } : {}) })
    }
    const there = new Set(heard.atHatch.map((a) => a.key))
    for (const [key, r] of rumbles) {
      if (there.has(key)) continue
      cut(r, now, R.rumble.outSeconds)
      rumbles.delete(key)
      started.push({ ...heldAt('hatch.rumble:stop', r.heard), who: key })
    }
    for (const a of heard.atHatch) {
      const key = a.key ?? ''
      const was = rumbles.get(key)
      if (was && now < was.until) continue
      if (was) cut(was, now, R.rumble.inSeconds)
      const { node, heard: h } = place({ sound: 'hatch.rumble', at: { x: a.at.x, y: 0, z: a.at.z }, volume: 1, over: ROOM.floorDepthMetres })
      const level = gain(ctx, R.rumble.level)
      level.connect(node)
      rumbles.set(key, { level, sources: rumbleOf({ ctx, out: level, t: now, rng }, a.kind, R.rumble.heldSeconds), until: now + R.rumble.heldSeconds - R.rumble.outSeconds, heard: h })
      if (!was) started.push({ ...heldAt('hatch.rumble', h), who: key })
    }
    return started
  }

  const stopHeld = (now: number): HeldStart[] => {
    const stopped = [...(grateRain?.stop(now) ?? []), ...(feeding?.stop(now) ?? []), ...(holding?.stop(now) ?? []), ...(hurting?.stop(now) ?? []), ...(winded?.stop(now) ?? []), ...(stun?.stop(now) ?? []), ...(wayOut?.stop(now) ?? []), ...(coming?.stop(now) ?? []), ...hearBelow(null, now)]
    coming = null
    gait?.stop()
    follow?.stop()
    ;[gait, follow] = [null, null]
    feeding = null
    holding = null
    hurting = null
    winded = null
    stun = null
    wayOut = null
    return stopped
  }

  return {
    update(scene, heardBy, now) {
      listener = heardBy
      const until = now + MIX.aheadSeconds
      const started: HeldStart[] = answered.splice(0)
      switch (scene.kind) {
        case 'day':
          if (mode !== 'day') {
            started.push(...stopHeld(now))
            // Sound fourteen: from the island's bed (its own, in `day`), cut as the day is.
            if (mode === 'island') cutDay(now)
            night?.stop(now, false)
            room?.stop(now, false)
            ;[night, room] = [null, null]
            day = createDayBed(ctx, buses.day, hearing, rng, now)
            tune = createTune(ctx, buses.tune, rng, now + 0.2)
            space('day', now)
            returns.day.gain.cancelScheduledValues(now)
            returns.day.gain.setValueAtTime(SPACES.day.gain, now)
            mode = 'day'
            // Round five: the morning after begins quiet and the park comes up round you.
            buses.day.gain.cancelScheduledValues(now)
            // Sound seven (round six's tape: 5 s at -67 to -70 LUFS read as a hang): it rises from a floor, not from nothing.
            buses.day.gain.setValueAtTime(scene.morning ? MIX.buses.day * FB_SOUND.morningFloor : MIX.buses.day, now)
            if (scene.morning) buses.day.gain.setTargetAtTime(MIX.buses.day, now, FB_SOUND.morningRiseSeconds / 3)
          }
          lastDay = scene
          day?.update(scene, now, until)
          // The sounds page hears one part of the day alone: the tune only when it is that part.
          const tuneHeard = !scene.solo || scene.solo === 'tune'
          if (tuneHeard !== tuneOn) buses.tune.gain.setTargetAtTime(tuneHeard ? MIX.buses.tune : 0, now, MIX.declick)
          tuneOn = tuneHeard
          // Round five: no tune before the first pen, nor on the morning after until the player acts.
          if (scene.tune !== false) tune?.play(scene.growth, until)
          break
        // Sound fourteen: the island by day, its own bed and no tune (beds.ts createIslandBed), through the day's bus and echo.
        case 'island':
          if (mode !== 'island') {
            started.push(...stopHeld(now))
            // From the move's zoo the zoo's bed fades as the island's sea comes in; what was said on the move rings out.
            tune?.stop(now)
            day?.stop(now, false)
            night?.stop(now, false)
            room?.stop(now, false)
            ;[tune, night, room] = [null, null, null]
            island = day = createIslandBed(ctx, buses.day, hearing, rng, now)
            space('day', now)
            returns.day.gain.cancelScheduledValues(now)
            returns.day.gain.setValueAtTime(SPACES.day.gain, now)
            buses.day.gain.cancelScheduledValues(now)
            buses.day.gain.setValueAtTime(MIX.buses.day, now)
            mode = 'island'
          }
          day?.update(scene, now, until)
          started.push(...(island?.drain() ?? []))
          break
        // Round five: the frame the night begins, the day stops as a thing cut off (the dome's first second is the room's).
        case 'hold':
        case 'room':
          if (mode !== 'room') {
            started.push(...stopHeld(now))
            cutDay(now)
            night?.stop(now, false)
            night = null
            room = createRoomBed(ctx, buses.room, rng, now)
            buses.room.gain.cancelScheduledValues(now)
            buses.room.gain.setValueAtTime(MIX.buses.room, now)
            space('room', now)
            mode = 'room'
          }
          room?.update(scene.kind === 'room' ? scene : { kind: 'room', animals: [] }, now, until)
          // Sound nine: the opening's raptor in your frame, its second before it may catch you (R139).
          coming ??= createComing(ctx, theirs, echoOf('animals'), rng)
          started.push(...coming.update(scene.kind === 'room' ? scene.animals.filter((a) => a.coming !== undefined) : [], listener, now))
          // R334: the set on the desk asks for the man just taken, whatever stands over it, and what you say when it is over.
          if (scene.kind === 'room' && scene.speaks) {
            void speech.prepare()
            for (const l of speech.update(false, now, until)) started.push(saidNow(l))
          }
          break
        case 'night': {
          const tuning = tuningOf(scene)
          if (scene.speaks) void speech.prepare()
          surface = scene.surface
          if (mode !== 'night') {
            cutDay(now)
            room?.stop(now, false)
            room = null
            night = createNightBed(ctx, overhead.tone, hearing, rng, now, tuning.bed)
            buses.night.gain.cancelScheduledValues(now)
            buses.night.gain.setValueAtTime(MIX.buses.night, now)
            space('night', now)
            inTunnel = false
            mode = 'night'
          }
          lastNight = scene
          if ((scene.tunnel !== undefined) !== inTunnel) space((inTunnel = scene.tunnel !== undefined) ? 'room' : 'night', now)
          // The night itself is up there, and comes in where the tunnel is open.
          {
            const B = TUNNEL_SOUND.bed, open = scene.tunnel?.open
            overhead.tone.frequency.setTargetAtTime(open === undefined ? PLACE.openHz : B.hz[0] * (B.hz[1] / B.hz[0]) ** open, now, B.seconds)
            overhead.level.gain.setTargetAtTime(open === undefined ? 1 : B.share[0] + (B.share[1] - B.share[0]) * open, now, B.seconds)
          }
          grateRain ??= createGrateRain(ctx, cuesOf('world'), echoOf('world'), rng)
          started.push(...grateRain.update(!scene.solo ? scene.tunnel : undefined, listener, now, until))
          night?.update(scene, now, until)
          // Round three: a raptor crouched to leap tells, once, where it crouches.
          {
            const coiled = scene.animals.flatMap((a) => (a.crouching && a.key ? [{ key: a.key, left: a.coiled ?? PACK_VOICE.tell.seconds, a }] : []))
            for (const { key, seconds } of tells.heard(coiled, now)) {
              const { a } = coiled.find((c) => c.key === key)!
              const cue: SoundCue = { sound: 'animal.hiss', at: { x: a.at.x, y: 0, z: a.at.z }, volume: 2 }
              // Over the ringing his own shot leaves in his ears (EARS_RING), and his breath gives way to it to its end.
              const { node, heard } = place(cue, top)
              tellOf(animalStrike({ ctx, out: node, t: now, rng }, a), a.kind, seconds)
              for (let at = 0; at < seconds; at += 1) holdFor('animal.tell', now + at, heard.metres, now)
              started.push({ ...heldAt('animal.tell', heard), who: key })
            }
          }
          // Round six (05 rule 6): a pack a job's horn has just called answers the blast from its animal nearest you,
          // once the blast has stopped, so the answers count the packs coming and say where each is.
          {
            const nearest = new Map<number, HeardAnimal>()
            const p = scene.player
            for (const a of scene.animals) {
              if (!a.called || a.voice === undefined) continue
              const was = nearest.get(a.voice)
              if (!was || Math.hypot(a.at.x - p.x, a.at.z - p.z) < Math.hypot(was.at.x - p.x, was.at.z - p.z)) nearest.set(a.voice, a)
            }
            for (const [voice, a] of nearest) {
              if (called.has(voice)) continue
              const t = now + VOICES.jobHorn.afterSeconds + VOICES.jobHorn.answerSeconds
              const { node, heard } = place({ sound: 'animal.hiss', at: { x: a.at.x, y: 0, z: a.at.z }, volume: PACK_VOICE.answer.volume }, pack)
              alarmOf(animalStrike({ ctx, out: node, t, rng }, a), a.kind)
              holdFor('animal.hiss', t, heard.metres, now)
              roused.set(voice, t)
              started.push({ ...heldAt('pack.answer', heard), ...(a.key ? { who: a.key } : {}) })
            }
            called = new Set(nearest.keys())
          }
          holding ??= createHold(ctx, mine, echoOf('body'), rng)
          started.push(...holding.update(scene.hold, scene.jobs ?? 0, listener, now, until))
          feeding ??= createFeeding(ctx, theirs, echoOf('animals'), rng)
          started.push(...feeding.update(!scene.solo || scene.solo === 'feeding' ? (scene.feeding ?? []) : [], listener, now, until))
          // Sound seven (05 rule 3): your breath while hurt, and a stunned animal where it lies.
          hurting ??= createHurt(ctx, mine, rng)
          started.push(...hurting.update(scene.hurt, now, until, winded?.heard() === true, scene.kind === 'night' && scene.hurtNear === true))
          stun ??= createStun(ctx, theirs, echoOf('animals'), rng)
          started.push(...stun.update(scene.animals.filter((a) => a.stunned !== undefined), listener, now, until))
          started.push(...hearBelow(scene, now))
          // Sound nine (R139, R154): each striker's second in your frame, rising to the strike.
          coming ??= createComing(ctx, theirs, echoOf('animals'), rng)
          {
            // Sound fifteen (GROWL): and each animal growling, its growl rising over its lead, one voice with its coming.
            const live = new Set(scene.animals.map((a) => a.key))
            for (const [key, g] of growling) if (!live.has(key) || now > g.from + g.lead + ANIMAL_UNSEEN.growlHoldsSeconds) growling.delete(key)
            const now3 = (!scene.solo || scene.solo === 'feeding' ? scene.animals : [])
              .filter((a) => a.coming !== undefined || (a.key !== undefined && growling.has(a.key)))
              .map((a) => {
                const g = a.key === undefined ? undefined : growling.get(a.key)
                return g ? { ...a, coming: Math.max(a.coming ?? 0, GROWL.startShare + (1 - GROWL.startShare) * Math.min(1, (now - g.from) / Math.max(g.lead, 0.1))) } : a
              })
            started.push(...coming.update(now3, listener, now, new Set(growling.keys()), ears))
            // Sound thirteen: an animal coming in your frame holds the air while it comes (NIGHT_ORDER), renewed each look.
            for (const a of now3) holdFor('animal.coming', now, hearCue({ sound: 'animal.hiss', at: { x: a.at.x, y: 0, z: a.at.z }, volume: 1 }, listener).metres, now)
          }
          // Sound eleven: a hurt animal's limp, on the drawn cycle, where it goes (gait.ts).
          gait ??= createGait()
          // Sound thirteen: and the pair your round turned, running from you, heard far (PACK_WOUND.flight).
          for (const f of gait.update(!scene.solo || scene.solo === 'feeding' ? scene.animals.filter((a) => a.limping || a.fleeing || a.homeward) : [], scene.player, now, until)) {
            const volume = f.fade * (f.fleeing ? PACK_WOUND.flight.volume : KINDS[f.animal.kind].size >= KINDS.stegosaurus.size ? LIMP_GAIT.volume.large : LIMP_GAIT.volume.small)
            const { node, heard } = place({ sound: 'animal.step', at: { x: f.animal.at.x, y: 0, z: f.animal.at.z }, volume }, cues, f.fleeing ? PACK_WOUND.flight.law : undefined)
            limpStepOf({ ...animalStrike({ ctx, out: node, t: f.t, rng }, f.animal), limp: false }, f.animal.kind, f.weak, f.cycle)
            started.push({ ...heldAt(f.even ? 'animal.flee:step' : f.weak ? 'animal.limp:weak' : 'animal.limp', heard), at: f.t, ...(f.animal.key ? { who: f.animal.key } : {}) })
          }
          // Sound eleven, the second fight: each follower's chuckle where it keeps its distance (follow.ts).
          follow ??= createFollow()
          const behindYou = (a: HeardAnimal): boolean => hearCue({ sound: 'pack.follow', at: { x: a.at.x, y: 0, z: a.at.z }, volume: 1 }, listener).ahead < 0
          for (const c of follow.update(!scene.solo || scene.solo === 'feeding' ? scene.animals.filter((a) => a.following) : [], now, until, scene.player, behindYou)) {
            const at = { x: c.animal.at.x, y: 0, z: c.animal.at.z }
            const said = heardAs(tuning, { sound: 'pack.follow', at, volume: 1 }, Math.hypot(at.x - scene.player.x, at.z - scene.player.z))
            if (!said) continue
            const { node, heard } = place(said.cue, followers)
            VOICE[said.voice](animalStrike({ ctx, out: node, t: c.t, rng }, c.animal), c.animal.kind)
            // Sound twelve: one behind you, while you stand still, shifts its feet on the ground after it chuckles.
            if (c.feet !== undefined) {
              const feet = place({ sound: 'animal.step', at: { x: c.animal.at.x, y: 0, z: c.animal.at.z }, volume: PACK_FOLLOW.feet.level }, followers)
              const S = PACK_FOLLOW.feet.scrape
              for (const after of PACK_FOLLOW.feet.steps) {
                VOICE['animal.step'](animalStrike({ ctx, out: feet.node, t: c.feet + after, rng }, c.animal), c.animal.kind)
                // Sound thirteen: its claws drawn over the ground, which a laptop plays and the chuckle has not.
                const t = c.feet + after + 0.02
                const n = noise({ ctx, out: feet.node, t, rng }, t, S.seconds)
                const e = gain(ctx, 0)
                e.gain.setValueAtTime(0, t)
                e.gain.linearRampToValueAtTime(S.gain, t + S.seconds * 0.3)
                e.gain.linearRampToValueAtTime(0, t + S.seconds)
                n.connect(filter(ctx, 'bandpass', S.hz, S.q)).connect(e).connect(feet.node)
              }
              started.push({ ...heldAt('pack.follow:feet', feet.heard), at: c.feet, ...(c.animal.key ? { who: c.animal.key } : {}) })
            }
            started.push({ ...heldAt('pack.follow', heard), at: c.t, ...(c.animal.key ? { who: c.animal.key } : {}) })
          }
          // Sound fifteen (PROWL): each animal awake to you and near, heard prowling where it is; the bed steps down for it.
          {
            // 593 (day-6: "something ground its teeth close at my right all the time" as he wound a siren, and nothing was there): with him under the ground it is over him, and its breath does not come through six metres of earth. Its feet do (below.ts).
            // And in a tunnel only what stands by a grate is near enough to be heard breathing.
            const heardNow = scene.below === undefined && (!scene.solo || scene.solo === 'feeding') ? (scene.tunnel === undefined ? scene.animals : scene.animals.filter((a) => a.walled !== true)) : []
            const keys = new Set(growling.keys())
            for (const h of started) if (h.who && h.key !== 'animal.prowl') prowl.heard(h.who, h.at ?? now)
            for (const { animal: a, t } of prowl.update(heardNow, scene.player, keys, now, until)) {
              const { node, heard } = place({ sound: 'animal.prowl', at: { x: a.at.x, y: 0, z: a.at.z }, volume: 1 }, cues, PROWL.law, a.walled === true)
              VOICE['animal.prowl'](animalStrike({ ctx, out: node, t, rng }, a), a.kind)
              holdFor('animal.prowl', t, heard.metres, now)
              started.push({ ...heldAt('animal.prowl', heard), at: t, ...(a.key ? { who: a.key } : {}) })
            }
            const W = tuning.worst
            const within = (a: HeardAnimal, metres: number): boolean => Math.hypot(a.at.x - scene.player.x, a.at.z - scene.player.z) <= metres
            const worst = W !== null && [...growling].some(([key, g]) => now >= g.from && now <= g.from + g.lead + W.afterSeconds && heardNow.some((a) => a.key === key && within(a, tuning.duck.nearMetres)))
            const near = heardNow.some((a) => a.hunts && a.stirred !== undefined && within(a, tuning.duck.nearMetres))
            if (near !== ducked || worst !== still) {
              const [db, seconds] = worst ? [W!.bedDb, W!.seconds] : near ? [tuning.duck.db, still ? tuning.duck.backSeconds : tuning.duck.seconds] : [0, tuning.duck.backSeconds]
              if (near !== ducked) started.push(heldAtYou(near ? 'bed.duck' : 'bed.duck:stop', near ? 10 ** (tuning.duck.db / 20) : 1))
              ;[ducked, still] = [near, worst]
              buses.night.gain.setTargetAtTime(MIX.buses.night * 10 ** (db / 20), now, seconds / 3)
            }
            // R265: and nobody talks over an animal (SPEECH_SOUND.yields). Below ground they are through the roof, and cannot come: he may talk.
            if (scene.speaks) {
              const taken = scene.below === undefined && (worst || heardNow.some((a) => a.coming !== undefined || (a.hunts && (a.stirred !== undefined || a.prowls === 'about') && a.fleeing !== true && within(a, SPEECH_SOUND.yields.withinMetres)) || (a.prowls === 'round' && within(a, SPEECH_SOUND.yields.besideMetres))))
              for (const l of speech.update(taken, now, until)) started.push(saidNow(l))
            }
          }
          // Sound eight, R152: the way out over the shelter once the door is open.
          wayOut ??= createWayOut(ctx, cuesOf('world'), echoOf('world'), rng)
          started.push(...wayOut.update(!scene.solo || scene.solo === 'feeding' ? scene.wayOut : undefined, listener, now))
          // Sound thirteen (HELI_BOARD): boarding: your boots on its step and its door run shut, at you (the rotor spools in wayOut.ts).
          const boarding = scene.wayOut?.boarding
          if (boarding === undefined) boarded = false
          else if (!boarded) {
            boarded = true
            const B = WAY_OUT_SOUND.board
            const t0 = now - boarding
            for (const at of B.climb) if (t0 + at >= now) VOICE['member.boot']({ ctx, out: place({ sound: 'member.boot', at: null, volume: 1 }).node, t: t0 + at, rng }, null)
            if (t0 + B.doorAt >= now) VOICE['door.open']({ ctx, out: place({ sound: 'door.open', at: null, volume: B.door }).node, t: t0 + B.doorAt, rng }, null)
            started.push(heldAtYou('way.out:board', 1))
          }
          break
        }
        case 'quiet':
          if (scene.space) space(scene.space, now)
          if (scene.surface) surface = scene.surface
          if (mode !== 'quiet') {
            started.push(...stopHeld(now))
            cutDay(now)
            // Sound seven: under the ending card the bed the night ended in plays on, fainter, rather than 5 s of nothing.
            const keep = scene.card === true
            if (!keep) {
              night?.stop(now, false)
              room?.stop(now, false)
              ;[night, room] = [null, null]
            }
            for (const [bed, bus, level] of [[night, buses.night, MIX.buses.night], [room, buses.room, MIX.buses.room]] as const) {
              if (bed) bus.gain.setTargetAtTime(level * FB_SOUND.cardShare, now, FB_SOUND.cardFadeSeconds / 3)
            }
            mode = 'quiet'
          }
          if (lastNight) night?.update({ ...lastNight, animals: [], hunterMetres: Infinity, visitorCenter: null, solo: undefined }, now, until)
          room?.update({ kind: 'room', animals: [] }, now, until)
          break
      }
      // R224: your breath, in the opening's rooms and through the night.
      if (scene.kind === 'night' || scene.kind === 'room') started.push(...(winded ??= createWinded(ctx, mine, rng)).update(scene.breathing, now, until))
      return started
    },
    cue(given, scene, heardBy, now) {
      // Sound twelve: struck sounds as meant (the sounds page's switch) at their made-up levels (STRUCK_MEANT).
      const meant = struckNow() === 'meant' ? { ...given, volume: given.volume * 10 ** ((STRUCK_MEANT.makeupDb[given.sound as keyof typeof STRUCK_MEANT.makeupDb] ?? 0) / 20) } : given
      listener = heardBy ?? listener
      const said = scene.kind === 'night' || scene.kind === 'room' ? heardAs(tuningOf(scene), meant, hearCue(meant, listener).metres) : { cue: meant, voice: meant.sound }
      if (!said) return null
      const { cue, voice: spoken } = said
      // The same sound from the same place is not started twice at once (your footsteps arrive every
      // tick); four animals hissing at once from four places are four hisses.
      // R89: at night an animal eating is heard from the scene for as long as it eats (feeding.ts),
      // so the view's sample of it is that already.
      if (cue.sound === 'animal.feed' && scene.kind === 'night') return null
      // Sound seven: by when it is heard, so a scene's cues started in one frame for later (a man's two shots) are not repeats.
      const key = repeatKey(cue)
      const heardAt = now + (cue.after ?? 0)
      if (Math.abs(heardAt - (lastStarted.get(key) ?? -Infinity)) < MIX.repeatSeconds) return null
      // Sound sixteen: the hatch's wheel sends its turn every tick; its ratchet is one pawl each ROOM_SOUND.ratchet.everySeconds.
      if ((cue.sound === 'hatch.ratchet' || cue.sound === 'hatch.handle') && Math.abs(heardAt - (lastStarted.get(key) ?? -Infinity)) < ROOM_SOUND.ratchet.everySeconds) return null
      // Sound thirteen (NIGHT_ORDER): a follower's chuckle that would share the air with a sound holding it is not heard.
      if (cue.sound === 'pack.follow' && follow?.holding(heardAt)) return null
      // Sound nine (stranger R: the chitter "never changed before a catch"): an animal coming in your frame is heard
      // coming (coming.ts), and its chitter is held meanwhile, so the bed it was gives way to the warning.
      if (cue.sound === 'pack.chitter' && chitterHeld(scene, cue.at)) return null
      if (cue.sound === 'pack.chitter' && !chitterRest.admits(cue.at ? keyAt(scene, cue.at) : null, hearCue(cue, heardBy ?? listener).metres, now)) return null
      if (cue.sound === 'animal.hiss') {
        const metres = hearCue(cue, heardBy ?? listener).metres
        if (!admitHiss(hissing, metres, now)) return null
        if (cue.at && !hissRest.admits(scene, cue.at, now)) return null
        hissing = [...hissing.filter((h) => h.until > now), { metres, until: now + VOICES.hiss.seconds + MIX.hissVoices.restSeconds }]
      }
      lastStarted.set(key, heardAt)
      if (cue.sound === 'player.thrown' || (cue.sound === 'player.die' && cue.after === undefined)) diedAt = now
      // The view holds your last sight, then the red beat: the waking, the rifle you wake with and a failed contain are heard at the beat.
      // Round six: a cue that says so is heard a moment after its frame (a horn's blast, a called pack's answer).
      const at = AT_THE_BEAT.has(cue.sound) && now - diedAt < WAKE.holdSeconds + WAKE.darkSeconds ? diedAt + WAKE.holdSeconds + WAKE.darkSeconds : now + (cue.after ?? 0)
      // Round five: by day a cue is heard from where it is on the screen (scene.ts onScreen), through the day's cues.
      // lane/no-screen (R239): a spoken line is a recording through its own mouth; said over or twice, it is not said.
      if (cue.sound.startsWith('player.')) speech.overtakes(cue.sound, now)
      if (cue.sound === 'voice.say') {
        const { node } = place(cue)
        if (cue.line !== undefined) saidBy.set(cue.line, cue)
        if (cue.line !== undefined) speech.say(cue.line, { ctx, out: node, t: at, rng }, spokenInto)
        // It is heard, and told of, when it is said (update).
        return null
      }
      const byDay = scene.kind === 'day' || scene.kind === 'island'
      const seen = byDay && cue.at ? onScreen(scene, cue.at) : null
      const dayInto = byDay ? (seen ? new StereoPannerNode(ctx, { pan: seen.pan * 0.8 }) : dayCues.loud[loudOf(cue.sound)]) : null
      if (dayInto && seen) dayInto.connect(dayCues.loud[loudOf(cue.sound)])
      // Sound fifteen: an animal's sound from where it is, round a wall when one stands between (WALLED); its own clock of prowling hears it.
      const owner = scene.kind === 'night' && cue.at ? animalAt(scene, cue.at, cue.by) : null
      if (owner?.key) prowl.heard(owner.key, at)
      const { node, heard: placed } = place(seen ? { ...cue, at: null, volume: cue.volume * Math.min(FB_SOUND.cueMost, seen.gain) } : cue, dayInto ?? (cue.upon ? top : intoOf(cue.sound)), undefined, owner?.walled === true || cue.over !== undefined)
      const heard: Heard = AT_THE_BEAT.has(cue.sound) && at > now ? { ...placed, later: at - now } : placed
      // Sound fifteen (GROWL): the rules' growl rises from now over its lead, where its animal is, until its bite lands.
      if (cue.sound === 'animal.growl' && owner?.key) {
        const lead = cue.lead ?? GROWL.leadSeconds
        growling.set(owner.key, { from: at, lead })
        // R265: you hold your breath for it.
        if (scene.kind === 'night' && tuningOf(scene).worst !== null && heard.metres <= NIGHT_ORDER.gives.breath.withinMetres)
          for (const [g, p] of [['hurt', hurting?.aside()], ['breath', winded?.aside()]] as const) if (p) stepAside(p, g, at, (asideUntil[g] = Math.max(asideUntil[g], at + lead)), now)
      }
      if (BITES.has(cue.sound)) growling.clear()
      if (cue.sound === 'player.thrown') {
        // R385: the blow leaves the world dull under what stands over him; it is gone on the bite, and what he wakes in comes up out of nothing.
        const H = TAKEN_HEARD, black = now + WAKE.holdSeconds, wakes = black + WAKE.darkSeconds
        world.gain.cancelScheduledValues(now)
        world.gain.setValueAtTime(world.gain.value, now)
        world.gain.linearRampToValueAtTime(H.dull, now + 0.05)
        world.gain.setValueAtTime(H.dull, black)
        world.gain.linearRampToValueAtTime(0, black + 0.03)
        world.gain.setValueAtTime(0, wakes)
        world.gain.linearRampToValueAtTime(1, wakes + H.backSeconds)
      }
      if (cue.sound === 'player.die' && cue.after === undefined) {
        // R80: your death is heard over everything: the world drops away under it and comes back.
        const D = MIX.deathDuck
        world.gain.cancelScheduledValues(now)
        world.gain.setValueAtTime(world.gain.value, now)
        world.gain.linearRampToValueAtTime(D.to, now + D.downSeconds)
        world.gain.setValueAtTime(D.to, now + D.downSeconds + D.holdSeconds)
        world.gain.linearRampToValueAtTime(1, now + D.downSeconds + D.holdSeconds + D.backSeconds)
      }
      if (cue.sound === 'train.still') {
        // R438: at the head of the largest fall of his own coaster nothing is heard for a second, and then all of it.
        const Q = OWN_SOUND.train.still, to = 10 ** (Q.db / 20), back = now + SEAT_NIGHT.still.fades + SEAT_NIGHT.still.seconds
        world.gain.cancelScheduledValues(now)
        world.gain.setValueAtTime(world.gain.value, now)
        world.gain.linearRampToValueAtTime(to, now + Q.goes)
        world.gain.setValueAtTime(to, back - Q.back)
        world.gain.linearRampToValueAtTime(1, back)
      }
      if (cue.sound === 'revolver.shot') {
        // lane/no-screen (R238): it leaves your ears ringing: the world is gone for a moment and comes back.
        const to = 10 ** (EARS_RING.db / 20)
        world.gain.cancelScheduledValues(now)
        world.gain.setValueAtTime(world.gain.value, now)
        world.gain.linearRampToValueAtTime(to, now + 0.03)
        world.gain.setValueAtTime(to, now + 0.03 + EARS_RING.holdSeconds)
        world.gain.linearRampToValueAtTime(1, now + 0.03 + EARS_RING.holdSeconds + EARS_RING.backSeconds)
      }
      const who = !cue.upon && (cue.sound.startsWith('animal.') || cue.sound.startsWith('pack.')) ? animalAt(scene, cue.at, cue.by) : null
      // Sound twelve: a follower's chuckle from its event (packFollows) is one of the followers' turns (follow.ts).
      if (cue.sound === 'pack.follow') (follow ??= createFollow()).heard(at)
      const count = cue.count
      const group = ASIDE[cue.sound]
      const aside = group ? gain(ctx, 1) : null
      if (group && aside) {
        aside.connect(node)
        stepsAside[group] = [...stepsAside[group].slice(-3), aside]
      }
      const s: Strike = { ...animalStrike({ ctx, out: aside ?? node, t: at, rng }, who, cue.cents ?? who?.cents), ...(count !== undefined ? { count } : {}), ...(cue.beat !== undefined ? { beat: cue.beat } : {}), ...(cue.sound === 'big.call' ? { near: cue.at ? nearOf(heard.metres) : 1 } : {}), ...(cue.sound === 'pack.chitter' ? { near: closenessOf(heard.metres) } : {}), ...(cue.sound === 'hatch.ratchet' || cue.sound === 'hatch.handle' ? { near: cue.share ?? 0 } : {}) }
      const own = cue.at === null && (cue.sound === 'step.walk' || cue.sound === 'step.sprint' || cue.sound === 'step.crouch')
      // Sound thirteen: the night's order (NIGHT_ORDER), one meaning at a time.
      if (scene.kind === 'night') holdFor(cue.sound, at, heard.metres, now)
      if (cue.sound === 'animal.hiss') {
        const kind = who?.kind ?? null
        // A pack roused by a loud act opens with its alarm, the first time it is heard (PACK_VOICE.alarm).
        const voice = who?.voice
        if (who?.stirred === 'roused' && voice !== undefined && now - (roused.get(voice) ?? -Infinity) > PACK_VOICE.alarm.forgetSeconds) {
          roused.set(voice, now)
          alarmOf(s, kind)
          return { ...heard, as: 'alarm' }
        }
        if (voice !== undefined && who?.stirred === 'roused') roused.set(voice, now)
        // Sound sixteen (Addendum 32 (3): two replays gave `animal.hiss:yip` and `animal.hiss:clack` at the same time and
        // place): which warning, and whether one of the pack answers, come from the event's own numbers, not the page's dice.
        const dice = eventDice(cue, scene, who, s.rng)
        const as = warningOf({ ...s, rng: dice }, kind)
        // Now and then another of the pack answers; an animal alone (sound eight, R150) has no pack to answer it.
        // Sound fifteen (R182 (2): "every animal sound comes from an animal"): the one that answers is another of the pack,
        // heard where it stands; with none of its pack in the night, none answers. It answered from a made-up place 3 m off.
        const mate = who?.alone || who?.voice === undefined || scene.kind !== 'night' ? undefined : scene.animals.filter((a) => a.voice === who.voice && a.key !== who.key).sort((a, b) => Math.hypot(a.at.x - who.at.x, a.at.z - who.at.z) - Math.hypot(b.at.x - who.at.x, b.at.z - who.at.z))[0]
        if (mate && dice() < PACK_VOICE.reply.chance) {
          const after = at + PACK_VOICE.reply.after[0] + dice() * (PACK_VOICE.reply.after[1] - PACK_VOICE.reply.after[0])
          const side = place({ ...cue, at: { x: mate.at.x, y: 0, z: mate.at.z }, volume: cue.volume * 0.7 }, pack, undefined, mate.walled === true)
          warningOf(animalStrike({ ctx, out: side.node, t: after, rng }, mate), kind)
          if (mate.key) prowl.heard(mate.key, after)
          answered.push({ ...heldAt('pack.answer', side.heard), at: after, ...(mate.key ? { who: mate.key } : {}) })
        }
        return { ...heard, as }
      }
      if (own) {
        const sprint = cue.sound === 'step.sprint'
        const on = scene.kind === 'night' ? scene.surface : surface
        stepOn(s, on, sprint ? 'sprint' : cue.sound === 'step.crouch' ? 'crouch' : 'walk')
        if (on === 'water') return { ...heard, as: on }
      } else {
        VOICE[spoken](s, who?.kind ?? (cue.upon ? (cue.by as AnimalKind | undefined) : animalAt(scene, cue.at)?.kind) ?? null)
        if (spoken !== cue.sound) return { ...heard, as: spoken }
        // A raptor's feet are not a stegosaurus's, and are not told of as if they were (heardWords.ts).
        if (cue.sound === 'animal.step' && who) return { ...heard, as: who.kind }
      }
      return count !== undefined ? { ...heard, as: String(count) } : heard
    },
    voices: () => speech.prepare(),
    setLoud(all, sorts, now) {
      // As the ear counts it: half the way down is half as loud.
      const by = (v: number): number => v * v
      mute.gain.setTargetAtTime(by(all), now, MIX.declick)
      level = { voices: by(sorts.voices), animals: by(sorts.animals), music: by(sorts.music), rest: by(sorts.rest) }
      for (const k of LOUDS) for (const g of [loud[k], echo[k], dayCues.loud[k], ...(k === 'music' ? [music] : [])]) g.gain.setTargetAtTime(level[k], now, MIX.declick)
    },
    setEars(mode) {
      ears = mode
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

