/**
 * Unit `soundpage`. The sounds to hear one at a time and the scripted scenes, for the sounds page and
 * the sound tool. The scenes are written to be heard, not played: real play is recorded by
 * tools/sound/record.ts.
 */
import type { SoundCue, SoundName, Vec3 } from '../contract/view.ts'
import type { Listener } from '../game/sound/engine.ts'
import type { DayPart, HeardAnimal, NightPart, SoundScene } from '../game/sound/scene.ts'
import type { AnimalKind } from '../game/sound/voices.ts'
import { HUNTER_SIGHT } from '../core/data/animals.ts'
import type { Timeline } from './timeline.ts'
import { STRUCK_MEANT } from '../core/data/sound.ts'

const HUNTERS: readonly string[] = HUNTER_SIGHT.hunters
const beast = (x: number, z: number, kind: AnimalKind): HeardAnimal => ({ at: { x, z }, kind, hunts: HUNTERS.includes(kind) })
/** The listener of every scripted sound: at the origin, facing -z, so +x is the right hand. */
export const EAR: Listener = { x: 0, y: 1.7, z: 0, yaw: 0 }
const v3 = (x: number, z: number): Vec3 => ({ x, y: 0, z })
const cue = (sound: SoundName, at: Vec3 | null = null, volume = 1): SoundCue => ({ sound, at, volume })

const KINDS: readonly AnimalKind[] = ['compy', 'gallimimus', 'velociraptor', 'dilophosaurus', 'stegosaurus', 'triceratops', 'diplodocus', 'tyrannosaurus']

/** One sound to hear by itself: a cue, the animal it is (if any), and where. */
export interface Sample {
  readonly name: string
  readonly cue: SoundCue
  readonly kind: AnimalKind | null
  readonly seconds: number
  /** For your own steps: what you walk on. */
  readonly surface?: 'paving' | 'grass'
}

const ANIMAL_CUES: readonly SoundName[] = ['animal.call', 'animal.roar', 'animal.hiss', 'pack.chitter', 'animal.step', 'animal.charge', 'animal.hurt', 'animal.die', 'animal.feed']
const OTHER_CUES: readonly SoundName[] = [
  'job.horn', 'job.done', 'big.call', 'night.siren', 'rack.take', 'member.step', 'relay.breaker', 'relay.already', 'station.dead', 'rack.empty', 'player.die', 'player.wake', 'member.hit', 'contain.failed', 'member.shout', 'member.die', 'door.open', 'door.barred', 'step.walk', 'step.sprint', 'rifle.shot', 'rifle.dry', 'rifle.reload', 'pistol.shot', 'pistol.lock', 'pistol.take', 'gun.draw', 'map.up', 'map.down', 'map.pencil', 'wreck.creak',
  'station.save', 'radio.chatter', 'radio.rollCall', 'sting.strike', 'sting.ending',
  'ui.click', 'ui.place', 'ui.refuse', 'ui.cash', 'ui.card', 'park.chime', 'park.crowd', 'park.siren', 'park.ambience',
]

/** Every sound: the animal ones once per animal (placed 6 m ahead, the hiss and chitter also at the sides), the rest unplaced. */
export const SAMPLES: readonly Sample[] = [
  ...ANIMAL_CUES.flatMap((sound) => KINDS.map((kind) => ({ name: `${sound}:${kind}`, cue: cue(sound, v3(0, -6)), kind, seconds: 4 }))),
  { name: 'animal.hiss:left-12m', cue: cue('animal.hiss', v3(-12, 0), 2), kind: 'velociraptor', seconds: 3 },
  { name: 'animal.hiss:right-4m', cue: cue('animal.hiss', v3(4, 0), 2), kind: 'velociraptor', seconds: 3 },
  { name: 'animal.hiss:behind-8m', cue: cue('animal.hiss', v3(0, 8), 2), kind: 'velociraptor', seconds: 3 },
  { name: 'animal.hiss:right-30m', cue: cue('animal.hiss', v3(30, -5), 2), kind: 'velociraptor', seconds: 3 },
  // Sound fifteen: an animal awake to you prowling near, and the growl's onset (the held growl under it is the scene's).
  { name: 'animal.prowl:velociraptor', cue: cue('animal.prowl', v3(0, -6)), kind: 'velociraptor', seconds: 3 },
  { name: 'animal.prowl:tyrannosaurus', cue: cue('animal.prowl', v3(0, -6)), kind: 'tyrannosaurus', seconds: 3 },
  { name: 'job.horn:at-8m', cue: { ...cue('job.horn', v3(3, -7)), count: 2 }, kind: null, seconds: 5 },
  ...(['paving', 'grass'] as const).flatMap((surface) => (['step.walk', 'step.sprint'] as const).map((sound) => ({ name: `${sound}:${surface}`, cue: cue(sound, null, 0.4), kind: null, seconds: 1.5, surface }))),
  ...OTHER_CUES.map((sound) => ({ name: sound, cue: cue(sound), kind: null, seconds: sound === 'night.siren' ? 13 : sound.startsWith('flare') || sound === 'job.horn' || sound === 'sting.ending' ? 5 : 3 })),
]

/** A sample as a timeline: in the night (or the day, for the first half's cues), with its animal standing where it sounds. */
export function sampleTimeline(sample: Sample): Timeline {
  const day = sample.cue.sound.startsWith('ui.') || sample.cue.sound.startsWith('park.')
  const animals = sample.kind && sample.cue.at ? [beast(sample.cue.at.x, sample.cue.at.z, sample.kind)] : []
  // Silence around it: no bed, only the space it is heard in.
  const scene: SoundScene = { kind: 'quiet', space: day ? 'day' : 'night', animals, ...(sample.surface ? { surface: sample.surface } : {}) }
  return { seconds: sample.seconds, slices: [{ t: 0, scene, listener: EAR }], cues: [{ t: 0.1, cue: sample.cue }] }
}

const PENS = [beast(-60, -40, 'stegosaurus'), beast(40, -70, 'velociraptor'), beast(80, 10, 'triceratops'), beast(-90, 30, 'diplodocus'), beast(20, 60, 'tyrannosaurus'), beast(-20, -90, 'gallimimus')]
const dayScene = (growth: number, guests: number, pens: number, solo?: DayPart): SoundScene => ({ kind: 'day', growth, guests, pens: PENS.slice(0, pens), centre: { x: 0, z: 0 }, span: 240, coast: 0.4, ...(solo ? { solo } : {}) })

/** A walk at night: the listener, its surface and the animals about. */
const nightScene = (player: { x: number; z: number }, surface: 'paving' | 'grass', animals: readonly HeardAnimal[], visitorCenter: { x: number; z: number } | null = null, solo?: NightPart): SoundScene => ({
  kind: 'night',
  player,
  surface,
  animals,
  hunterMetres: animals.reduce((n, a) => (a.hunts ? Math.min(n, Math.hypot(a.at.x - player.x, a.at.z - player.z)) : n), Infinity),
  visitorCenter,
  ...(solo ? { solo } : {}),
})

const steps = (from: number, to: number, every: number, sound: SoundName = 'step.walk', volume = 0.4) =>
  Array.from({ length: Math.floor((to - from) / every) }, (_, i) => ({ t: from + i * every, cue: cue(sound, null, volume) }))

const sorted = (cues: Timeline['cues']): Timeline['cues'] => [...cues].sort((a, b) => a.t - b.t)

/** The scripted scenes, each about a minute. */
export const SCENES: Readonly<Record<string, () => Timeline>> = {
  /** A new game: the seed round, the first animal placed, a refusal, the card. */
  'day-seed': () => ({
    seconds: 60,
    slices: [
      { t: 0, scene: dayScene(0.05, 0, 0), listener: null },
      { t: 14, scene: dayScene(0.11, 0, 1), listener: null },
      { t: 38, scene: dayScene(0.17, 0, 2), listener: null },
    ],
    cues: [
      { t: 6, cue: cue('ui.click') },
      { t: 13.5, cue: cue('ui.place') },
      { t: 22, cue: cue('ui.click') },
      { t: 26, cue: cue('ui.refuse') },
      { t: 29, cue: cue('ui.place') },
      { t: 31, cue: cue('ui.place') },
      { t: 33, cue: cue('ui.place') },
      { t: 37.5, cue: cue('ui.place') },
      { t: 52, cue: cue('ui.card') },
    ],
  }),
  /** Day two of an open park: the chime, the crowd, an alarm and the team answering, the takings. */
  'day-open': () => ({
    seconds: 60,
    slices: [{ t: 0, scene: dayScene(0.95, 130, 6), listener: null }],
    cues: [
      { t: 1, cue: cue('park.chime') },
      { t: 1.2, cue: cue('park.crowd', null, 0.5) },
      { t: 24, cue: cue('park.siren') },
      { t: 27, cue: cue('radio.chatter') },
      { t: 34, cue: cue('radio.chatter', null, 0.6) },
      { t: 40, cue: cue('radio.chatter', null, 0.6) },
      { t: 57, cue: cue('ui.cash', null, 0.8) },
    ],
  }),
  /** The cut: the IPO card's tune, the button, the dome; the claw; the tunnel and the raptor; the door; outside. */
  cut: () => {
    const raptor = beast(0, 6, 'velociraptor')
    const headline = beast(0, -4, 'tyrannosaurus')
    return {
      seconds: 40,
      slices: [
        { t: 0, scene: dayScene(0.9, 120, 6), listener: null },
        { t: 6, scene: { kind: 'hold' }, listener: EAR },
        { t: 7, scene: { kind: 'room', animals: [headline] }, listener: EAR },
        { t: 10.3, scene: { kind: 'room', animals: [headline, raptor] }, listener: EAR },
        { t: 17, scene: nightScene({ x: 0, z: 0 }, 'paving', [beast(-8, -14, 'tyrannosaurus'), beast(-60, -80, 'velociraptor'), beast(90, -30, 'stegosaurus')]), listener: EAR },
      ],
      cues: sorted([
        { t: 6, cue: cue('ui.click') },
        { t: 7, cue: cue('animal.roar', v3(0, -4)) },
        { t: 7, cue: cue('door.open', v3(0, -4)) },
        { t: 7.6, cue: cue('member.shout', v3(0, -3)) },
        ...steps(8.4, 16, 0.32, 'step.sprint', 0.4),
        { t: 10.3, cue: cue('pack.chitter', v3(0, 6), 0.7) },
        { t: 12.1, cue: cue('pack.chitter', v3(0, 5), 0.7) },
        { t: 13.9, cue: cue('pack.chitter', v3(0, 3), 0.7) },
        { t: 15.6, cue: cue('animal.charge', v3(0, 2), 0.8) },
        { t: 15.8, cue: cue('door.open', v3(0, -1), 0.6) },
        { t: 19, cue: cue('animal.roar', v3(-8, -14)) },
        { t: 19.6, cue: cue('animal.die', v3(-8, -14)) },
        ...steps(26, 40, 0.55),
      ]),
    }
  },
  /** A minute of night: walking the paving, onto the grass; far animals; a raptor feeding nearer, the insects hushing. */
  night: () => {
    const far = [beast(-70, -60, 'velociraptor'), beast(90, -20, 'stegosaurus'), beast(-40, 100, 'triceratops'), beast(120, 80, 'tyrannosaurus')]
    const slices: Timeline['slices'][number][] = []
    for (let t = 0; t < 60; t += 0.5) {
      const z = -t * 1.4
      const near = t > 30 ? [beast(14, z - 30 + (t - 30) * 0.6, 'velociraptor')] : []
      slices.push({ t, scene: nightScene({ x: 0, z }, t < 25 ? 'paving' : 'grass', [...far, ...near], { x: -30, z: -20 }), listener: { x: 0, y: 1.7, z, yaw: 0 } })
    }
    return { seconds: 60, slices, cues: steps(0.5, 50, 0.55) }
  },
  /** Sprinting: on the paving, onto the grass, then stopping to stand; your breath builds and eases. */
  sprint: () => ({
    seconds: 20,
    slices: [
      { t: 0, scene: nightScene({ x: 0, z: 0 }, 'paving', []), listener: EAR },
      { t: 6, scene: nightScene({ x: 0, z: 0 }, 'grass', []), listener: EAR },
    ],
    cues: steps(0.3, 11, 0.31, 'step.sprint', 0.4),
  }),
  /** A death with its warning: a raptor sees you; hisses on the left, again and nearer; the call; the pack; you. */
  death: () => {
    const raptor = (z: number, x: number) => beast(x, z, 'velociraptor')
    const slices: Timeline['slices'][number][] = []
    const path = (t: number) => ({ x: -16 + Math.min(1, t / 9) * 12, z: -4 + Math.min(1, t / 9) * 3 })
    for (let t = 0; t < 14; t += 0.25) {
      const r = path(t)
      slices.push({ t, scene: nightScene({ x: 0, z: 0 }, 'grass', [raptor(r.z, r.x), raptor(r.z - 3, r.x - 2)]), listener: EAR })
    }
    const at = (t: number) => v3(path(t).x, path(t).z)
    return {
      seconds: 14,
      slices,
      cues: [
        ...steps(0.2, 2, 0.55),
        { t: 1, cue: cue('animal.hiss', at(1), 2) },
        { t: 3.4, cue: cue('animal.hiss', at(3.4), 2) },
        { t: 3.9, cue: cue('animal.hiss', v3(path(3.9).x - 2, path(3.9).z - 3), 2) },
        { t: 5.8, cue: cue('animal.hiss', at(5.8), 2) },
        { t: 7.2, cue: cue('animal.call', at(7.2), 0.6) },
        { t: 7.6, cue: cue('pack.chitter', at(7.6)) },
        { t: 9, cue: cue('player.die') },
        // R80, R119: the waking comes with the death, and is heard at the red beat after the held last sight.
        { t: 9, cue: cue('player.wake') },
        { t: 9, cue: cue('rifle.reload') },
      ],
    }
  },
}

/** Round three, step 1: an animal eating `metres` ahead and a little right of you, heard for `seconds`, alone (`solo`) or in the night. */
function eatingAt(metres: number, seconds: number, kind: AnimalKind, solo: boolean): Timeline {
  const at = { x: metres * 0.26, z: -metres * 0.966 }
  const scene: SoundScene = { ...nightScene({ x: 0, z: 0 }, 'grass', solo ? [beast(at.x, at.z, kind)] : [...FAR, beast(at.x, at.z, kind)], null, solo ? 'feeding' : undefined), feeding: [{ key: 'actor:0', at, kind }] } as SoundScene
  return still(seconds, scene)
}

/**
 * The same as it was until round three: the view's three-second sample of it, every three seconds,
 * only within 25 m (look's FEEDING), each heard as a cue is (1 / distance past 10 m), in the night's space.
 */
function eatingWasAt(metres: number, seconds: number, kind: AnimalKind): Timeline {
  const at = v3(metres * 0.26, -metres * 0.966)
  const scene: SoundScene = { kind: 'quiet', space: 'night', animals: [beast(at.x, at.z, kind)] }
  const cues = metres <= 25 ? Array.from({ length: Math.floor(seconds / 3) }, (_, i) => ({ t: 0.1 + i * 3, cue: cue('animal.feed', at) })) : []
  return { seconds, slices: [{ t: 0, scene, listener: EAR }], cues }
}

/**
 * Walking away from a raptor eating 8 m off to 80 m and back, in the night; halfway back it looks up
 * at you for 4 s (its head up: the eating stops dead) and eats on.
 */
/** A relay's hold, half held, `metres` ahead, alone in the night's space. */
function holdAt(metres: number): Timeline {
  const box = { x: 0, z: -metres }
  return still(8, { ...nightScene({ x: 0, z: 0 }, 'grass', [], null, 'feeding'), hold: { at: box, share: 0.5 } } as SoundScene)
}

/** A raptor crouching to leap `metres` ahead: its tell, alone. */
function tellAt(metres: number): Timeline {
  const raptor = { ...beast(0, -metres, 'velociraptor'), key: 'actor:0', voice: 0.5, crouching: true }
  return still(3, nightScene({ x: 0, z: 0 }, 'grass', [raptor], null, 'feeding'))
}

function eatingWalk(): Timeline {
  const at = { x: 6, z: -5 }
  const slices: Timeline['slices'][number][] = []
  for (let t = 0; t < 120; t += 0.25) {
    const away = t < 55 ? t * 1.3 : Math.max(0, 71.5 - (t - 55) * 1.3)
    const z = away
    const up = t >= 85 && t < 89
    const scene = { ...nightScene({ x: 0, z }, 'grass', [...FAR, beast(at.x, at.z, 'velociraptor')]), feeding: up ? [] : [{ key: 'pack:0', at, kind: 'velociraptor' as const }] } as SoundScene
    slices.push({ t, scene, listener: { x: 0, y: 1.7, z, yaw: Math.PI } })
  }
  return { seconds: 120, slices, cues: [] }
}

/**
 * Round three, step 2: a pack of five raptors 12 to 20 m off on your left notices you and comes, as the
 * rules and the view time it (the first warning of each, then the pack's hiss every 1.2 s in turn,
 * the call at 4.6 s, the crouch, the leap at 5.4 s). `stirred` is what woke it; with `horn` the
 * relay's horn sounds 8 m off in the same instant as the first warnings (proof, the fifth night).
 */
function packWarns(stirred: 'found' | 'roused', pack: number, horn: boolean, warns = true): Timeline {
  const voice = [0.18, 0.77][pack - 1] ?? 0.5
  const start = (i: number) => ({ x: -12 - i * 2, z: -4 + i * 2.5 })
  const near = (i: number, t: number) => ({ x: start(i).x * (1 - Math.min(1, t / 6) * 0.7), z: start(i).z * (1 - Math.min(1, t / 6) * 0.7) })
  const raptors = (t: number): HeardAnimal[] =>
    [0, 1, 2, 3, 4].map((i) => ({ ...beast(near(i, t).x, near(i, t).z, 'velociraptor'), key: `actor:${i}`, voice, stirred, ...(t >= 4.6 && t < 5.4 && i === 0 ? { crouching: true } : {}) }))
  const slices: Timeline['slices'][number][] = []
  for (let t = 0; t < 8; t += 0.1) slices.push({ t, scene: nightScene({ x: 0, z: 0 }, 'grass', warns ? raptors(t) : []), listener: EAR })
  const at = (i: number, t: number) => v3(near(i, t).x, near(i, t).z)
  const cues: Timeline['cues'][number][] = []
  if (horn) cues.push({ t: 0.5, cue: { ...cue('job.horn', v3(3, -7)), count: 1 } })
  if (warns) {
    for (let i = 0; i < 5; i++) cues.push({ t: 0.5, cue: cue('animal.hiss', at(i, 0.5), 2) })
    for (let k = 1; 0.5 + k * 1.2 < 4.6; k++) cues.push({ t: 0.5 + k * 1.2, cue: cue('animal.hiss', at(k % 5, 0.5 + k * 1.2), 2) })
    cues.push({ t: 4.6, cue: cue('animal.call', at(0, 4.6), 0.6) }, { t: 4.6, cue: cue('pack.chitter', at(0, 4.6)) }, { t: 5.4, cue: cue('pack.chitter', at(0, 5.4), 0.8) })
  }
  return { seconds: 8, slices, cues: sorted(cues) }
}

/**
 * Round three, step 6: every sound a night event makes, as the event plays it (its volume, its animal),
 * placed `metres` ahead in the night's space with nothing else, to read its level at the listener.
 * Sounds from your own hands and body (unplaced) are the same at any distance.
 */
export const NIGHT_TABLE: readonly { readonly sound: SoundName; readonly volume: number; readonly kind: AnimalKind | null; readonly placed: boolean }[] = [
  { sound: 'animal.hiss', volume: 2, kind: 'velociraptor', placed: true },
  { sound: 'animal.call', volume: 0.6, kind: 'velociraptor', placed: true },
  { sound: 'pack.chitter', volume: 1, kind: 'velociraptor', placed: true },
  { sound: 'pack.chitter', volume: 0.8, kind: 'velociraptor', placed: true },
  { sound: 'animal.call', volume: 1, kind: 'tyrannosaurus', placed: true },
  { sound: 'animal.roar', volume: 1, kind: 'tyrannosaurus', placed: true },
  { sound: 'animal.roar', volume: 0.8, kind: 'triceratops', placed: true },
  { sound: 'animal.charge', volume: 1, kind: 'triceratops', placed: true },
  { sound: 'animal.die', volume: 1, kind: 'velociraptor', placed: true },
  { sound: 'animal.step', volume: 1, kind: 'diplodocus', placed: true },
  { sound: 'step.sprint', volume: 0.3, kind: 'compy', placed: true },
  { sound: 'job.horn', volume: 1, kind: null, placed: true },
  { sound: 'relay.breaker', volume: 1, kind: null, placed: true },
  { sound: 'relay.already', volume: 1, kind: null, placed: true },
  { sound: 'station.dead', volume: 1, kind: null, placed: true },
  { sound: 'rack.empty', volume: 1, kind: null, placed: true },
  { sound: 'door.open', volume: 0.5, kind: null, placed: true },
  { sound: 'station.save', volume: 1, kind: null, placed: true },
  { sound: 'rifle.shot', volume: 1, kind: null, placed: false },
  { sound: 'rifle.dry', volume: 1, kind: null, placed: false },
  { sound: 'rifle.reload', volume: 1, kind: null, placed: false },
  { sound: 'step.walk', volume: 0.4, kind: null, placed: false },
  { sound: 'rack.take', volume: 1, kind: null, placed: false },
  { sound: 'door.open', volume: 1, kind: null, placed: false },
  { sound: 'door.barred', volume: 1, kind: null, placed: false },
  { sound: 'radio.rollCall', volume: 1, kind: null, placed: false },
  { sound: 'player.die', volume: 1, kind: null, placed: false },
  { sound: 'player.wake', volume: 1, kind: null, placed: false },
  { sound: 'member.hit', volume: 1, kind: null, placed: false },
  { sound: 'member.die', volume: 1, kind: null, placed: false },
  { sound: 'contain.failed', volume: 1, kind: null, placed: false },
  { sound: 'sting.ending', volume: 1, kind: null, placed: false },
]

const tableName = (r: (typeof NIGHT_TABLE)[number]): string => `${r.sound}${r.kind ? `:${r.kind}` : ''}@${r.volume}`

function tableAt(r: (typeof NIGHT_TABLE)[number], metres: number): Timeline {
  const at = r.placed ? v3(0, -metres) : null
  const scene: SoundScene = { kind: 'quiet', space: 'night', animals: r.kind && at ? [beast(at.x, at.z, r.kind)] : [] }
  return { seconds: r.sound === 'job.horn' || r.sound === 'sting.ending' || r.sound === 'contain.failed' ? 5 : 3, slices: [{ t: 0, scene, listener: EAR }], cues: [{ t: 0.1, cue: cue(r.sound, at, r.volume) }] }
}

/** Scenes made to be measured (round three), rendered by name with `render.ts scene` and not on the page. */
export const MEASURES: Readonly<Record<string, () => Timeline>> = {
  ...Object.fromEntries([10, 20, 40, 60, 80].flatMap((m) => [
    [`eat:${m}m`, () => eatingAt(m, 30, 'tyrannosaurus', true)],
    [`eat:${m}m:night`, () => eatingAt(m, 30, 'tyrannosaurus', false)],
    [`eat-was:${m}m`, () => eatingWasAt(m, 30, 'tyrannosaurus')],
  ])),
  'eat:3min': () => eatingAt(20, 180, 'tyrannosaurus', true),
  ...Object.fromEntries(NIGHT_TABLE.flatMap((r) => (r.placed ? [10, 40] : [0]).map((m) => [`table:${tableName(r)}:${m}m`, () => tableAt(r, m)]))),
  ...Object.fromEntries([10, 40].map((m) => [`table:animal.feed:tyrannosaurus:${m}m`, () => eatingAt(m, 20, 'tyrannosaurus', true)])),
  ...Object.fromEntries([10, 40].map((m) => [`table:relay.hold:${m}m`, () => holdAt(m)])),
  ...Object.fromEntries([10, 40].map((m) => [`table:animal.tell:velociraptor:${m}m`, () => tellAt(m)])),
  'eat-was:3min': () => eatingWasAt(20, 180, 'tyrannosaurus'),
  'eat:walk': eatingWalk,
  ...Object.fromEntries((['found', 'roused'] as const).flatMap((stirred) => [1, 2].map((pack) => [`pack:${stirred}:${pack}`, () => packWarns(stirred, pack, stirred === 'roused')]))),
  'horn:alone': () => packWarns('roused', 1, true, false),
  'pack:roused-unheard:1': () => packWarns('roused', 1, false),
  /**
   * Round three, step 3: holding E at a relay 1.5 m off on a 45 s hold: 10 s held (to 0.22), let go for
   * 3 s, held again from there for 12 s, let go; the night around it.
   */
  'hold:relay': () => {
    const box = { x: 0.5, z: -1.4 }
    const slices: Timeline['slices'][number][] = []
    for (let t = 0; t < 30; t += 0.1) {
      const held = (t >= 1 && t < 11) || (t >= 14 && t < 26)
      const share = t < 11 ? (t - 1) / 45 : 10 / 45 + Math.max(0, Math.min(t, 26) - 14) / 45
      slices.push({ t, scene: { ...nightScene({ x: 0, z: 0 }, 'grass', []), ...(held ? { hold: { at: box, share } } : {}) } as SoundScene, listener: EAR })
    }
    return { seconds: 30, slices, cues: [] }
  },
  /** 10 m off, alone: eating for 10 s, its head up for 4 s, eating again. */
  'eat:up': () => {
    const at = { x: 2.6, z: -9.7 }
    const scene = (eats: boolean) => ({ ...nightScene({ x: 0, z: 0 }, 'grass', [beast(at.x, at.z, 'velociraptor')], null, 'feeding'), feeding: eats ? [{ key: 'actor:0', at, kind: 'velociraptor' as const }] : [] }) as SoundScene
    return { seconds: 20, slices: [{ t: 0, scene: scene(true), listener: EAR }, { t: 10, scene: scene(false), listener: EAR }, { t: 14, scene: scene(true), listener: EAR }], cues: [] }
  },
}

const FAR = [beast(-70, -60, 'velociraptor'), beast(90, -20, 'stegosaurus'), beast(-40, 100, 'triceratops'), beast(120, 80, 'tyrannosaurus')]
const still = (seconds: number, scene: SoundScene): Timeline => ({ seconds, slices: [{ t: 0, scene, listener: EAR }], cues: [] })

/**
 * The beds part by part, standing still, nothing else: an open park's day (growth 1, 120 guests, six
 * pens) and the night with animals far off. `day` and `night` are each bed whole.
 */
export const PARTS: Readonly<Record<string, () => Timeline>> = {
  day: () => still(40, dayScene(1, 120, 6)),
  ...Object.fromEntries((['tune', 'breeze', 'birds', 'crowd', 'calls', 'events', 'shore'] as const).map((part) => [`day:${part}`, () => still(part === 'calls' || part === 'events' ? 90 : 40, dayScene(1, 120, 6, part))])),
  /** Ten minutes of an open park, and the same without the tune: what an hour of the day holds. */
  'day:ten': () => still(600, dayScene(1, 120, 6)),
  'day:ten-park': () => still(600, dayScene(1, 120, 6, 'park')),
  night: () => still(40, nightScene({ x: 0, z: 0 }, 'grass', FAR)),
  ...Object.fromEntries((['floor', 'wind', 'insects', 'calls'] as const).map((part) => [`night:${part}`, () => still(part === 'calls' ? 90 : 40, nightScene({ x: 0, z: 0 }, 'grass', FAR, null, part))])),
}

/**
 * The five things a person with ears should hear first (docs/proof/sound/README.md leads with them),
 * each one click: the label on its button, and the part or sample it plays.
 */
export const LISTEN_FIRST: readonly { readonly label: string; readonly part?: string; readonly sample?: string }[] = [
  { label: '1 · ten minutes of an open park', part: 'day:ten' },
  { label: '2 · the park between the tune', part: 'day:events' },
  { label: '3 · the night on a laptop', part: 'night' },
  { label: '4 · the diplodocus walking', sample: 'animal.step:diplodocus' },
  { label: '5 · a stegosaurus dying', sample: 'animal.die:stegosaurus' },
]

/** Round three: the night's five things to hear first, each one click (docs/proof/sound/README.md, "The night, sound by sound"). */
export const NIGHT_FIRST: readonly { readonly label: string; readonly scene: string }[] = [
  { label: 'a · walking away from a raptor eating, and back; it looks up', scene: 'eat:walk' },
  { label: 'b · a pack that saw you', scene: 'pack:found:1' },
  { label: 'c · a pack the horn woke', scene: 'pack:roused:1' },
  { label: 'd · holding E at a relay, letting go, holding again', scene: 'hold:relay' },
  { label: 'e · a death and the waking', scene: 'death' },
]

/** Sound twelve, step 3: the eight struck sounds the page's switch replays (STRUCK_MEANT.eight), one after another in a quiet night. */
export function eightStruck(): Timeline {
  let t = 0.2
  const cues = STRUCK_MEANT.eight.map((e) => {
    const at = t
    t += e.gapSeconds
    return { t: at, cue: { sound: e.sound as SoundName, at: e.metres > 0 ? { x: 0, y: 0, z: -e.metres } : null, volume: e.volume, ...(e.count !== undefined ? { count: e.count } : {}) } }
  })
  return { seconds: t + 0.5, slices: [{ t: 0, scene: { kind: 'quiet', space: 'night', animals: [] }, listener: EAR }], cues }
}
