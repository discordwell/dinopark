/**
 * Unit `soundpage`. Every sound the night can make, one row each: the cue as its event plays it (its
 * volume, its animal), what a player who has read nothing should take from it, the rule that raises it,
 * how far that rule reaches, and how loud it deserves to be. `tools/sound/table.ts` renders each row
 * offline and measures it (docs/proof/sound/night.md); the test page (test/sounds.html) plays each.
 */
import type { SoundCue, SoundName, Vec3 } from '../contract/view.ts'
import { HUNTER_SIGHT, TRUCE } from '../core/data/animals.ts'
import { AMMO } from '../core/data/breach.ts'
import { RELAY_LOOK, WARNING } from '../core/data/look.ts'
import { CELL_WORLD_METRES } from '../core/data/scale.ts'
import { NIGHT_PROOF } from '../core/data/sound.ts'
import type { HeardAnimal, SoundScene } from '../game/sound/scene.ts'
import type { AnimalKind } from '../game/sound/voices.ts'
import { EAR } from './scenes.ts'
import type { Timeline } from './timeline.ts'

/**
 * How loud a sound deserves to be, by what it announces: 1 your life or a man's, a shot everything
 * heard, the big one near; 2 something is coming for you (a horn calling packs, the siren, a pack that
 * has seen you, a charge); 3 an animal acting or dying, a job done; 4 your hands, a station, a far
 * animal; 5 your own feet, a horn that calls nothing, the floor.
 */
export type Deserves = 1 | 2 | 3 | 4 | 5

export interface NightSound {
  /** The row's name: the sound, and what makes this row of it differ (its animal, its count, its distance). */
  readonly id: string
  readonly sound: SoundName | 'bed' | 'held'
  /** What a player who has read nothing should take from it. */
  readonly tells: string
  /** The rules' event that raises it (or, for 05's sounds not raised yet, the name asked of gameplay). */
  readonly event: string
  /** How far the rule that raises it reaches, in words with its number. */
  readonly reach: string
  readonly deserves: Deserves
  /** Metres ahead it is rendered from (0: at you, unplaced). */
  readonly metres: number
  readonly make: () => Timeline
}

const v3 = (x: number, z: number): Vec3 => ({ x, y: 0, z })
const HUNTERS: readonly string[] = HUNTER_SIGHT.hunters
const beast = (x: number, z: number, kind: AnimalKind, extra: Partial<HeardAnimal> = {}): HeardAnimal => ({ at: { x, z }, kind, hunts: HUNTERS.includes(kind), ...extra })
const metresOf = (cells: number): number => Math.round(cells * CELL_WORLD_METRES)
const SHOT_REACH = `a shot wakes a pack ${metresOf(TRUCE.noise.shot.cells)} m off (TRUCE.noise.shot; 05: 48 m)`
const HORN_REACH = `wakes packs ${metresOf(TRUCE.noise.relay.cells)} m off (TRUCE.noise.relay; 05: 48 m)`
const SIGHT = `sees you ${HUNTER_SIGHT.darkMetres} m off in the dark, ${HUNTER_SIGHT.litMetres} m lit (HUNTER_SIGHT)`

/** One cue `metres` ahead (or at you), nothing else but the night's space, with its animal standing where it sounds. */
function one(cue: SoundCue, kind: AnimalKind | null, seconds: number = NIGHT_PROOF.seconds, animal: Partial<HeardAnimal> = {}): Timeline {
  const animals = kind && cue.at ? [beast(cue.at.x, cue.at.z, kind, animal)] : []
  const scene: SoundScene = { kind: 'quiet', space: 'night', animals }
  return { seconds, slices: [{ t: 0, scene, listener: EAR }], cues: [{ t: NIGHT_PROOF.startSeconds, cue }] }
}

/** The night with nothing but its own bed, or one part of it, standing still. */
function bed(part: 'floor' | 'wind' | 'insects' | 'calls' | null, seconds: number): Timeline {
  const far = NIGHT_PROOF.farAnimals.map(([x, z, kind]) => beast(x, z, kind))
  const scene: SoundScene = { kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals: far, hunterMetres: Infinity, visitorCenter: null, ...(part ? { solo: part } : {}) }
  return { seconds, slices: [{ t: 0, scene, listener: EAR }], cues: [] }
}

const AHEAD: number = NIGHT_PROOF.aheadMetres
const ahead = (sound: SoundName, volume: number, metres = AHEAD): SoundCue => ({ sound, at: v3(0, -metres), volume })
const mine = (sound: SoundName, volume = 1): SoundCue => ({ sound, at: null, volume })

type Row = Omit<NightSound, 'metres' | 'make'> & { readonly cue: SoundCue; readonly kind?: AnimalKind; readonly seconds?: number; readonly animal?: Partial<HeardAnimal> }

const cueRows: readonly Row[] = [
  // The animals
  { id: 'animal.call:velociraptor@0.6', sound: 'animal.call', cue: ahead('animal.call', 0.6), kind: 'velociraptor', tells: 'It is coming for you', event: 'attention (hostile)', reach: SIGHT, deserves: 3 },
  { id: 'pack.chitter', sound: 'pack.chitter', cue: ahead('pack.chitter', 1), kind: 'velociraptor', tells: 'The whole pack has turned', event: 'packAlerted', reach: SIGHT, deserves: 3 },
  { id: 'pack.chitter:leap@0.8', sound: 'pack.chitter', cue: ahead('pack.chitter', 0.8), kind: 'velociraptor', tells: 'It is in the air', event: 'leap', reach: 'at you', deserves: 2 },
  { id: 'animal.call:tyrannosaurus', sound: 'animal.call', cue: ahead('animal.call', 1), kind: 'tyrannosaurus', tells: 'The big one is out', event: 'headlineCall', reach: `heard from anywhere (05: the big one hears horns ${NIGHT_PROOF.bigHearsMetres} m off)`, deserves: 1 },
  { id: 'animal.roar:tyrannosaurus', sound: 'animal.roar', cue: ahead('animal.roar', 1), kind: 'tyrannosaurus', tells: 'The big one hunts you', event: 'strikeStart', reach: 'the strike starts 4 to 6 cells off (HEADLINE.strikeStartCells)', deserves: 1 },
  { id: 'animal.roar:triceratops@0.8', sound: 'animal.roar', cue: ahead('animal.roar', 0.8), kind: 'triceratops', tells: 'It is about to charge', event: 'windup (charge)', reach: `within ${TRUCE.blunderMetres} m of it (TRUCE.blunderMetres)`, deserves: 2 },
  { id: 'animal.charge:triceratops', sound: 'animal.charge', cue: ahead('animal.charge', 1), kind: 'triceratops', tells: 'It is running at you', event: 'charge', reach: `within ${TRUCE.blunderMetres} m of it`, deserves: 2 },
  { id: 'animal.die:velociraptor', sound: 'animal.die', cue: ahead('animal.die', 1), kind: 'velociraptor', tells: 'That one is dead now', event: 'actorDown', reach: `a shot reaches ${metresOf(AMMO.rangeCells)} m (AMMO.rangeCells)`, deserves: 3 },
  { id: 'animal.step:triceratops', sound: 'animal.step', cue: ahead('animal.step', 1), kind: 'triceratops', tells: 'Something heavy walks there', event: 'the view, each footfall', reach: 'the view', deserves: 4 },
  { id: 'step.sprint:scatter@0.3', sound: 'step.sprint', cue: ahead('step.sprint', 0.3), kind: 'compy', tells: 'Small things fled your noise', event: 'scatter', reach: 'each small one in a loud act\'s reach', deserves: 5 },
  // Jobs, stations, the strongpoint
  { id: 'relay.on@2.5', sound: 'relay.on', cue: ahead('relay.on', RELAY_LOOK.hornVolume), seconds: 5, tells: 'Everything heard that. Get ready', event: 'noise (relay): a hold begins', reach: HORN_REACH, deserves: 2 },
  { id: 'relay.breaker', sound: 'relay.breaker', cue: ahead('relay.breaker', 1), tells: 'The power is on now', event: 'relayOn', reach: 'at the box', deserves: 3 },
  { id: 'relay.already', sound: 'relay.already', cue: ahead('relay.already', 1), tells: 'This one is already on', event: 'relayAlreadyOn', reach: 'at the box', deserves: 4 },
  { id: 'station.dead', sound: 'station.dead', cue: ahead('station.dead', 1), tells: 'No power here', event: 'stationDead', reach: 'at the station', deserves: 4 },
  { id: 'rack.empty', sound: 'rack.empty', cue: ahead('rack.empty', 1), tells: 'Nothing left to take here', event: 'rackEmpty', reach: 'at the station', deserves: 4 },
  { id: 'door.open@0.5', sound: 'door.open', cue: ahead('door.open', 0.5), tells: 'A door opens', event: 'saved (with station.save)', reach: 'at the station', deserves: 4 },
  { id: 'station.save', sound: 'station.save', cue: ahead('station.save', 1), tells: 'Safe here; you will wake here', event: 'saved', reach: 'at the station', deserves: 4 },
  { id: 'door.barred', sound: 'door.barred', cue: mine('door.barred'), tells: 'Locked. Not yet', event: 'doorBarred', reach: 'at your hand', deserves: 4 },
  { id: 'door.open', sound: 'door.open', cue: mine('door.open'), tells: 'The way out is open', event: 'doorOpen', reach: 'at your hand', deserves: 3 },
  // Your hands and body
  { id: 'rifle.shot', sound: 'rifle.shot', cue: mine('rifle.shot'), tells: 'You fired. Everything heard', event: 'shot', reach: SHOT_REACH, deserves: 1 },
  { id: 'rifle.dry', sound: 'rifle.dry', cue: mine('rifle.dry'), tells: 'Empty', event: 'dryFire', reach: 'at your hand', deserves: 3 },
  { id: 'rifle.reload', sound: 'rifle.reload', cue: mine('rifle.reload'), tells: 'Rounds into the rifle', event: 'refilled (armed), reloaded (armed)', reach: 'at your hand', deserves: 4 },
  { id: 'station.refill', sound: 'station.refill', cue: mine('station.refill'), tells: 'Rounds taken from the rack', event: 'refilled', reach: 'at your hand', deserves: 4 },
  { id: 'flare.throw', sound: 'flare.throw', cue: mine('flare.throw'), tells: 'You threw a flare', event: 'flareThrown', reach: `lands ${AMMO.flareThrowMetres} m ahead`, deserves: 4 },
  { id: 'flare.burn@0.7', sound: 'flare.burn', cue: ahead('flare.burn', 0.7), seconds: 5, tells: 'Your flare burns over there', event: 'flareThrown', reach: `wakes a pack ${metresOf(TRUCE.noise.flare.cells)} m off (TRUCE.noise.flare)`, deserves: 4 },
  { id: 'step.walk', sound: 'step.walk', cue: mine('step.walk', 0.4), tells: 'You are walking', event: 'footstep (walk)', reach: 'no animal hears a walk', deserves: 5 },
  { id: 'step.sprint', sound: 'step.sprint', cue: mine('step.sprint', 0.4), tells: 'You are running, and heard', event: 'footstep (sprint)', reach: `wakes a pack ${metresOf(TRUCE.noise.sprint.cells)} m off (TRUCE.noise.sprint)`, deserves: 4 },
  { id: 'player.die', sound: 'player.die', cue: mine('player.die'), tells: 'You are dead', event: 'hit (you)', reach: 'you', deserves: 1 },
  { id: 'player.wake', sound: 'player.wake', cue: mine('player.wake'), tells: 'You are back', event: 'reloaded', reach: 'you', deserves: 3 },
  { id: 'member.shout', sound: 'member.shout', cue: ahead('member.shout', 1, 3), tells: 'A man steps in front of you', event: 'steppedIn', reach: 'beside you', deserves: 2 },
  { id: 'member.hit', sound: 'member.hit', cue: mine('member.hit'), tells: 'He took it for you', event: 'hit (a member)', reach: 'beside you', deserves: 1 },
  { id: 'member.die', sound: 'member.die', cue: mine('member.die'), tells: 'He is dead', event: 'hit (a member, died)', reach: 'beside you', deserves: 2 },
  { id: 'radio.rollCall', sound: 'radio.rollCall', cue: mine('radio.rollCall'), tells: 'Your detail answering', event: 'rollCall', reach: 'your radio', deserves: 4 },
  { id: 'contain.failed', sound: 'contain.failed', cue: mine('contain.failed'), seconds: 5, tells: 'The contain has failed', event: 'containFailed', reach: 'you', deserves: 2 },
  { id: 'sting.ending', sound: 'sting.ending', cue: mine('sting.ending'), seconds: 5, tells: 'It is over', event: 'ended', reach: 'you', deserves: 3 },
]

/**
 * A pack's warnings as the view repeats them while it shadows you (WARNING.packHissEverySeconds): each
 * drawn from the pack's repertoire by what stirred it, so the row is the ladder a player hears, not one dice roll.
 */
function ladder(stirred: 'found' | 'roused'): Timeline {
  const at = v3(0, -AHEAD)
  const raptor = beast(at.x, at.z, 'velociraptor', { key: 'actor:0', voice: 0.5, stirred })
  const scene: SoundScene = { kind: 'quiet', space: 'night', animals: [raptor] }
  const cues = Array.from({ length: NIGHT_PROOF.ladder }, (_, k) => ({ t: NIGHT_PROOF.startSeconds + k * WARNING.packHissEverySeconds, cue: ahead('animal.hiss', WARNING.hissVolume) }))
  return { seconds: NIGHT_PROOF.startSeconds + NIGHT_PROOF.ladder * WARNING.packHissEverySeconds + 1, slices: [{ t: 0, scene, listener: EAR }], cues }
}

/** Sounds the engine hears from the scene, not a cue: held while the scene holds them; and a pack's warnings, a run of them. */
const heldRows: readonly NightSound[] = [
  { id: 'animal.hiss:found', sound: 'animal.hiss', tells: 'It has seen you. Freeze or back off', event: 'attention (warning), and the view repeating it', reach: SIGHT, deserves: 2, metres: AHEAD, make: () => ladder('found') },
  { id: 'animal.hiss:roused', sound: 'animal.hiss', tells: 'Something loud woke it, and it is up', event: 'attention (warning) after a loud act, and the view repeating it', reach: HORN_REACH, deserves: 2, metres: AHEAD, make: () => ladder('roused') },
  {
    id: 'animal.feed:velociraptor', sound: 'held', tells: 'Something is eating over there', event: 'the scene: a pack feeding, heads down', reach: SIGHT, deserves: 4, metres: AHEAD,
    make: () => {
      const at = { x: 0, z: -AHEAD }
      const scene = { ...bed('calls', 8).slices[0]!.scene, solo: 'feeding', animals: [beast(at.x, at.z, 'velociraptor')], feeding: [{ key: 'actor:0', at, kind: 'velociraptor' as const }] } as SoundScene
      return { seconds: 8, slices: [{ t: 0, scene, listener: EAR }], cues: [] }
    },
  },
  {
    id: 'animal.tell:velociraptor', sound: 'held', tells: 'It leaps this very second', event: 'the scene: a raptor crouched to leap', reach: 'at you', deserves: 2, metres: AHEAD,
    make: () => {
      const scene = { ...bed('calls', 3).slices[0]!.scene, solo: 'feeding', animals: [beast(0, -AHEAD, 'velociraptor', { key: 'actor:0', voice: 0.5, crouching: true })] } as SoundScene
      return { seconds: 3, slices: [{ t: 0, scene, listener: EAR }], cues: [] }
    },
  },
  {
    id: 'relay.hold', sound: 'held', tells: 'Keep holding: it is working', event: 'the scene: a hold counting, half held', reach: 'at the box', deserves: 4, metres: AHEAD,
    make: () => {
      const scene = { ...bed('calls', 6).slices[0]!.scene, solo: 'feeding', hold: { at: { x: 0, z: -AHEAD }, share: 0.5 } } as SoundScene
      return { seconds: 6, slices: [{ t: 0, scene, listener: EAR }], cues: [] }
    },
  },
]

/** The night's own bed, the floor every sound is heard over. */
const bedRows: readonly NightSound[] = [
  { id: 'bed:night', sound: 'bed', tells: 'The night, nothing happening', event: 'outside at night', reach: 'everywhere', deserves: 5, metres: 0, make: () => bed(null, NIGHT_PROOF.bedSeconds) },
  ...(['floor', 'wind', 'insects', 'calls'] as const).map((part): NightSound => ({ id: `bed:${part}`, sound: 'bed', tells: `The night's ${part}`, event: 'outside at night', reach: 'everywhere', deserves: 5, metres: 0, make: () => bed(part, NIGHT_PROOF.bedSeconds) })),
]

export const NIGHT_SOUNDS: readonly NightSound[] = [
  ...cueRows.map(({ cue, kind, seconds, animal, ...row }): NightSound => ({ ...row, metres: cue.at ? -cue.at.z : 0, make: () => one(cue, kind ?? null, seconds, animal) })),
  ...heldRows,
  ...bedRows,
]
