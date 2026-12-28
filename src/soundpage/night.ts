/**
 * Unit `soundpage`. Every sound the night can make, one row each: the cue as its event plays it (its
 * volume, its animal), what a player who has read nothing should take from it, the rule that raises it,
 * how far that rule reaches, and how loud it deserves to be. `tools/sound/table.ts` renders each row
 * offline and measures it (docs/proof/sound/night.md); the test page (test/sounds.html) plays each.
 */
import type { SoundCue, SoundName, Vec3 } from '../contract/view.ts'
import { HUNTER_SIGHT, LARGE, STRIKE_WARNING, TRUCE } from '../core/data/animals.ts'
import { AMMO, JOB, PLAYER, SAVE, YOU_HURT } from '../core/data/breach.ts'
import { SPECIES } from '../core/data/species.ts'
import { GUARD_SCENE, WARNING } from '../core/data/look.ts'
import { CELL_WORLD_METRES } from '../core/data/scale.ts'
import { BIG_CALL, COMING_SOUND, NIGHT_PROOF, ROOM_SOUND, SAVE_SOUND, VOICES, WINDUP } from '../core/data/sound.ts'
import type { ActorId, MemberId } from '../contract/ids.ts'
import { saveCues, saveSceneOf } from '../core/view/sounds.ts'
import { breathingOf } from '../core/breach/breath.ts'
import { tickOf } from '../core/ids.ts'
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

/** A row's file name (its spectrogram, its wav): the id with anything but letters, digits, `.`, `@` and `-` made `_`. */
export const fileOf = (id: string): string => id.replace(/[^a-z0-9.@-]+/gi, '_')

export interface NightSound {
  /** The row's name: the sound, and what makes this row of it differ (its animal, its count, its distance). */
  readonly id: string
  /** `held`: heard from the scene; `mask`: two sounds at once, measured one through the other; `bed`: the night's ground. */
  readonly sound: SoundName | 'bed' | 'held' | 'mask'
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
/** Round six: the lever stands this far ahead of you as you pull it. */
const LEVER_METRES = 1.5
const ahead = (sound: SoundName, volume: number, metres = AHEAD): SoundCue => ({ sound, at: v3(0, -metres), volume })
const mine = (sound: SoundName, volume = 1): SoundCue => ({ sound, at: null, volume })

type Row = Omit<NightSound, 'metres' | 'make'> & { readonly cue: SoundCue; readonly kind?: AnimalKind; readonly seconds?: number; readonly animal?: Partial<HeardAnimal> }

const cueRows: readonly Row[] = [
  // The animals
  { id: 'animal.call:velociraptor', sound: 'animal.call', cue: ahead('animal.call', 1), kind: 'velociraptor', tells: 'It is coming for you', event: 'attention (hostile)', reach: SIGHT, deserves: 3 },
  { id: 'pack.chitter', sound: 'pack.chitter', cue: ahead('pack.chitter', 1.6), kind: 'velociraptor', tells: 'The whole pack has turned', event: 'packAlerted', reach: SIGHT, deserves: 3 },
  // Sound eight (stranger N): nearer, faster and higher (CHITTER_CLOSE), so a pack closing is heard closing.
  { id: 'pack.chitter@4m', sound: 'pack.chitter', cue: ahead('pack.chitter', 1.6, 4), kind: 'velociraptor', tells: 'It is on you', event: 'packAlerted, leap, the opening\'s raptor 4 m off', reach: SIGHT, deserves: 2 },
  { id: 'pack.chitter@20m', sound: 'pack.chitter', cue: ahead('pack.chitter', 1.6, 20), kind: 'velociraptor', tells: 'They are out there, not near yet', event: 'packAlerted, leap, the opening\'s raptor 20 m off', reach: SIGHT, deserves: 3 },
  { id: 'pack.chitter:leap', sound: 'pack.chitter', cue: ahead('pack.chitter', 1.6), kind: 'velociraptor', tells: 'It is in the air', event: 'leap', reach: 'at you', deserves: 2 },
  ...(['triceratops', 'tyrannosaurus'] as const).flatMap((kind) => NIGHT_PROOF.bigSeconds.map((secs): Row => ({
    id: `big.call:${kind}:${secs}s`, sound: 'big.call', cue: ahead('big.call', 1, secs * BIG_CALL.metresPerSecond), kind, seconds: 5,
    tells: secs <= 10 ? 'The big one is close' : 'The big one is out, far off', event: 'headlineCall (05: the big one calls)', reach: `${secs} s off at ${BIG_CALL.metresPerSecond} m a second: ${Math.round(secs * BIG_CALL.metresPerSecond)} m (05 rule 8: hears horns ${NIGHT_PROOF.bigHearsMetres} m off)`, deserves: secs <= 10 ? 1 : 2,
  }))),
  { id: 'animal.near:velociraptor', sound: 'animal.near', cue: { sound: 'animal.near', at: v3(3, 3), volume: 1 }, kind: 'velociraptor', tells: 'It is right behind you, and about to strike', event: "R139's tell (its event with gameplay)", reach: 'a striker out of the frame, 1.5 s before its hit', deserves: 1 },
  { id: 'animal.near:tyrannosaurus', sound: 'animal.near', cue: { sound: 'animal.near', at: v3(-4, 3), volume: 1 }, kind: 'tyrannosaurus', tells: 'It is right behind you, and about to strike', event: "R139's tell (its event with gameplay)", reach: 'a striker out of the frame, 1.5 s before its hit', deserves: 1 },
  { id: 'animal.roar:tyrannosaurus', sound: 'animal.roar', cue: ahead('animal.roar', 1), kind: 'tyrannosaurus', tells: 'The big one hunts you', event: 'strikeStart', reach: 'the strike starts 4 to 6 cells off (HEADLINE.strikeStartCells)', deserves: 1 },
  { id: 'animal.near:triceratops', sound: 'animal.near', cue: ahead('animal.near', WINDUP.charge), kind: 'triceratops', tells: 'Back off, or it charges', event: 'windup (charge); sound eight, R150: a snort and a stamp, not a roar', reach: `within ${TRUCE.blunderMetres} m of it (TRUCE.blunderMetres)`, deserves: 2 },
  { id: 'animal.hurt:velociraptor', sound: 'animal.hurt', cue: ahead('animal.hurt', 1), kind: 'velociraptor', tells: 'I hit it and it lives', event: 'shot with hit and no actorDown (sound eight, R150)', reach: `a shot reaches ${metresOf(AMMO.rangeCells)} m (AMMO.rangeCells)`, deserves: 3 },
  { id: 'pack.cry', sound: 'pack.cry', cue: ahead('pack.cry', 1, NIGHT_PROOF.followers[0]![2]), kind: 'velociraptor', tells: 'You killed its mate, and it is coming for that', event: "packCries (the second fight, R162 (1): the mate of a hunter you killed, a second in your frame)", reach: 'in your frame, 16 m or nearer', deserves: 2 },
  // Sound thirteen, a far wound (PACK_WOUND): the wounded hunter's own cry, near and as far as a shot reaches.
  { id: 'pack.wound', sound: 'pack.wound', cue: ahead('pack.wound', 1), kind: 'velociraptor', tells: 'My round met it: it is hurt', event: 'packWounded (the second fight)', reach: `a shot reaches ${metresOf(AMMO.rangeCells)} m (AMMO.rangeCells)`, deserves: 3 },
  { id: 'pack.wound@60m', sound: 'pack.wound', cue: ahead('pack.wound', 1, 60), kind: 'velociraptor', tells: 'My round met it, far off', event: 'packWounded at 60 m', reach: '60 m', deserves: 3 },
  { id: 'pack.flee', sound: 'pack.flee', cue: ahead('pack.flee', 1, NIGHT_PROOF.fleeMetres), kind: 'velociraptor', tells: 'They are running from me', event: "packRuns (the second fight: a pair shot turns and runs)", reach: `within a shot's earshot (${metresOf(TRUCE.noise.shot.cells)} m)`, deserves: 3 },
  // Sound eleven (gameplay's flinch; actors' beats): a round in a large animal or the big one, which the rifle does not stop.
  { id: 'animal.flinch:triceratops', sound: 'animal.flinch', cue: ahead('animal.flinch', 1), kind: 'triceratops', tells: 'I hit it, it hurt, and it is still standing', event: 'flinch (a round in a large animal; gameplay round eighteen)', reach: `a shot reaches ${metresOf(AMMO.rangeCells)} m (AMMO.rangeCells)`, deserves: 3 },
  { id: 'animal.flinch:stegosaurus', sound: 'animal.flinch', cue: ahead('animal.flinch', 1), kind: 'stegosaurus', tells: 'I hit it, it hurt, and it is still standing', event: 'flinch (a round in a large animal; gameplay round eighteen)', reach: `a shot reaches ${metresOf(AMMO.rangeCells)} m (AMMO.rangeCells)`, deserves: 3 },
  { id: 'animal.flinch:tyrannosaurus', sound: 'animal.flinch', cue: ahead('animal.flinch', 1), kind: 'tyrannosaurus', tells: 'I hit the big one, and it is still coming', event: 'shot with bigOne (05 rule 8)', reach: `a shot reaches ${metresOf(AMMO.rangeCells)} m (AMMO.rangeCells)`, deserves: 3 },
  { id: 'animal.settle:stegosaurus', sound: 'animal.settle', cue: ahead('animal.settle', 1), kind: 'stegosaurus', tells: 'It lets you be', event: 'backedOff (sound nine)', reach: 'a swing or stamp wound up that found you out of reach', deserves: 3 },
  { id: 'animal.charge:triceratops', sound: 'animal.charge', cue: ahead('animal.charge', 1), kind: 'triceratops', tells: 'It is running at you', event: 'charge', reach: `within ${TRUCE.blunderMetres} m of it`, deserves: 2 },
  { id: 'animal.die:velociraptor', sound: 'animal.die', cue: ahead('animal.die', 1), kind: 'velociraptor', tells: 'That one is dead now', event: 'actorDown', reach: `a shot reaches ${metresOf(AMMO.rangeCells)} m (AMMO.rangeCells)`, deserves: 3 },
  { id: 'animal.step:triceratops', sound: 'animal.step', cue: ahead('animal.step', 1), kind: 'triceratops', tells: 'Something heavy walks there', event: 'the view, each footfall', reach: 'the view', deserves: 4 },
  { id: 'animal.step:triceratops:limp', sound: 'animal.step', cue: ahead('animal.step', 1), kind: 'triceratops', animal: { voice: 0.5, limping: true }, tells: 'Something heavy walks there, hurt', event: "the view, each footfall of a large animal walking home stunned once (sound nine: Actor.mode rest and damaged)", reach: 'the view', deserves: 4 },
  { id: 'animal.step:scatter', sound: 'animal.step', cue: ahead('animal.step', VOICES.scatter.volume), kind: 'compy', tells: 'Small things fled your noise', event: 'scatter', reach: 'each small one in a loud act\'s reach', deserves: 5 },
  // Jobs, stations, the strongpoint
  { id: 'job.horn', sound: 'job.horn', cue: { ...ahead('job.horn', 1), count: 1 }, seconds: 3, tells: 'It called a pack. Get ready', event: 'noise (relay): one blast, one pack', reach: HORN_REACH, deserves: 2 },
  { id: 'job.done', sound: 'job.done', cue: { ...ahead('job.done', 1, LEVER_METRES), count: 1 }, tells: 'A job done; the door counted it', event: 'jobPulled', reach: 'at the lever; the bolt at the shelter', deserves: 3 },
  { id: 'night.siren', sound: 'night.siren', cue: ahead('night.siren', 1, NIGHT_PROOF.sirenMetres), seconds: 14, tells: 'The last one. Go home, and it is waiting', event: 'lastSocket', reach: 'everywhere: it wakes the packs on your way home (05 rule 11)', deserves: 2 },
  { id: `night.siren:${NIGHT_PROOF.bigHearsMetres}m`, sound: 'night.siren', cue: ahead('night.siren', 1, NIGHT_PROOF.bigHearsMetres), seconds: 14, tells: 'The last one, from far off: go home, that way', event: 'lastSocket', reach: 'everywhere (VOICES.siren.law)', deserves: 2 },
  { id: 'relay.breaker', sound: 'relay.breaker', cue: ahead('relay.breaker', 1), tells: 'The power is on now', event: 'relayOn', reach: 'at the box', deserves: 3 },
  { id: 'relay.already', sound: 'relay.already', cue: ahead('relay.already', 1), tells: 'This one is already on', event: 'relayAlreadyOn', reach: 'at the box', deserves: 4 },
  { id: 'station.dead', sound: 'station.dead', cue: ahead('station.dead', 1), tells: 'No power here', event: 'stationDead', reach: 'at the station', deserves: 4 },
  { id: 'rack.empty', sound: 'rack.empty', cue: ahead('rack.empty', 1), tells: 'Nothing left to take here', event: 'rackEmpty', reach: 'at the station', deserves: 4 },
  { id: 'rack.full', sound: 'rack.full', cue: ahead('rack.full', 1), tells: 'Rounds here, but my rifle is full', event: 'rifleFull', reach: 'at the station', deserves: 4 },
  { id: 'door.open@0.5', sound: 'door.open', cue: ahead('door.open', 0.5), tells: 'A door opens', event: 'saved (with station.save)', reach: 'at the station', deserves: 4 },
  { id: 'station.save', sound: 'station.save', cue: ahead('station.save', 1), tells: 'Safe here; you will wake here', event: 'saved', reach: 'at the station', deserves: 4 },
  { id: 'door.barred', sound: 'door.barred', cue: mine('door.barred'), tells: 'Locked. Not yet', event: 'doorBarred', reach: 'at your hand', deserves: 4 },
  // R222: the town's gate shutting behind you, 6.5 m off, and what was after you against it.
  { id: 'gate.bell', sound: 'gate.bell', cue: ahead('gate.bell', 1, 6), tells: 'The great gate is about to move', event: 'gateWarns (the map\'s night)', reach: 'at the gate', deserves: 3 },
  { id: 'gate.roll', sound: 'gate.roll', cue: ahead('gate.roll', 1, 6), tells: 'The gate is closing behind you', event: 'gateCloses (the map\'s night)', reach: 'behind you, out through the town\'s gate', deserves: 3 },
  { id: 'gate.slam', sound: 'gate.slam', cue: ahead('gate.slam', 1, 6), tells: 'It is shut. You are out', event: 'gateCloses, as its leaves meet', reach: 'behind you, out through the town\'s gate', deserves: 2 },
  { id: 'gate.hit', sound: 'gate.hit', cue: ahead('gate.hit', 1, 6), tells: 'Something huge was right behind you, and cannot get through', event: 'gateStruck, heavy', reach: 'behind the shut gate', deserves: 1 },
  { id: 'gate.claws', sound: 'gate.claws', cue: ahead('gate.claws', 1, 6), tells: 'They were right behind you, and cannot get through', event: 'gateStruck', reach: 'behind the shut gate', deserves: 2 },
  { id: 'door.open', sound: 'door.open', cue: mine('door.open'), tells: 'The way out is open', event: 'doorOpen', reach: 'at your hand', deserves: 3 },
  // Your hands and body
  { id: 'rifle.shot', sound: 'rifle.shot', cue: mine('rifle.shot'), tells: 'You fired. Everything heard', event: 'shot', reach: SHOT_REACH, deserves: 1 },
  { id: 'rifle.dry', sound: 'rifle.dry', cue: mine('rifle.dry'), tells: 'Empty (and in the second fight, the followers come in)', event: 'dryFire', reach: 'at your hand', deserves: 2 },
  // Sound fifteen: the map's night's pistol; its event (the way lane's `shot` with gun 'pistol') is not on main yet.
  { id: 'pistol.shot', sound: 'pistol.shot', cue: mine('pistol.shot'), tells: 'You fired the pistol', event: "shot, gun 'pistol' (the way lane; waiting)", reach: SHOT_REACH, deserves: 1 },
  { id: 'pistol.lock', sound: 'pistol.lock', cue: mine('pistol.lock'), tells: 'You fired its last round; it is empty', event: "shot, gun 'pistol', its last round (the way lane; waiting)", reach: SHOT_REACH, deserves: 2 },
  { id: 'pistol.take', sound: 'pistol.take', cue: mine('pistol.take'), tells: 'You took the pistol', event: "checkpoint, beat 'pistol' (the map's night)", reach: 'at your hand', deserves: 4 },
  { id: 'gun.draw', sound: 'gun.draw', cue: mine('gun.draw'), tells: 'That one was dry; you drew the other', event: 'drawn (the map\'s night)', reach: 'at your hand', deserves: 3 },
  { id: 'map.up', sound: 'map.up', cue: mine('map.up'), tells: 'The map is up', event: "mapUp; checkpoint, beat 'map'", reach: 'at your hand', deserves: 4 },
  { id: 'map.down', sound: 'map.down', cue: mine('map.down'), tells: 'The map is down', event: 'mapDown', reach: 'at your hand', deserves: 5 },
  { id: 'map.pencil', sound: 'map.pencil', cue: mine('map.pencil'), tells: 'A ring drawn or crossed on the map', event: 'rings', reach: 'at your hand', deserves: 4 },
  { id: 'wreck.creak', sound: 'wreck.creak', cue: ahead('wreck.creak', 1, 30), tells: 'Wrecks: nothing flies out of here', event: 'wrecksFound', reach: 'from the wrecks, found in sight of them', deserves: 3 },
  { id: 'rifle.reload', sound: 'rifle.reload', cue: mine('rifle.reload'), tells: 'Rounds into the rifle', event: 'refilled (armed), reloaded (armed)', reach: 'at your hand', deserves: 4 },
  { id: 'rack.take:6', sound: 'rack.take', cue: { ...mine('rack.take'), count: 6 }, tells: 'Six rounds into the rifle', event: 'refilled (05: with the rounds taken)', reach: 'at your hand', deserves: 4 },
  { id: 'step.walk', sound: 'step.walk', cue: mine('step.walk', 0.4), tells: 'You are walking', event: 'footstep (walk)', reach: 'no animal hears a walk', deserves: 5 },
  { id: 'step.sprint', sound: 'step.sprint', cue: mine('step.sprint', 0.4), tells: 'You are running, and heard', event: 'footstep (sprint)', reach: `wakes a pack ${metresOf(TRUCE.noise.sprint.cells)} m off (TRUCE.noise.sprint)`, deserves: 4 },
  { id: 'step.bump', sound: 'step.bump', cue: mine('step.bump'), tells: 'Something is in the way', event: 'blocked (solid, walking)', reach: 'at your feet', deserves: 4 },
  { id: 'step.bump.gate', sound: 'step.bump.gate', cue: mine('step.bump.gate'), tells: "A held pen's gate: shut, no way through", event: 'blocked (penGate, walking)', reach: 'at your feet', deserves: 4 },
  { id: 'step.bump.water', sound: 'step.bump.water', cue: mine('step.bump.water'), tells: 'Water: no way on here', event: 'blocked (water, walking)', reach: 'at your feet', deserves: 4 },
  { id: 'step.bump.fence', sound: 'step.bump.fence', cue: mine('step.bump.fence'), tells: "A wire fence: a pen's or a ground's; along it to a gate", event: 'blocked (penFence, groundFence, groundGate, openGate, walking)', reach: 'at your feet', deserves: 4 },
  { id: 'step.bump.wall', sound: 'step.bump.wall', cue: mine('step.bump.wall'), tells: "A wall: a building, a station, a booth, a kiosk, a moat pen's", event: 'blocked (building, station, penWall, booth, relayCase, stall, walking)', reach: 'at your feet', deserves: 4 },
  { id: 'step.bump.post', sound: 'step.bump.post', cue: mine('step.bump.post'), tells: 'A post, a trunk or a sign in the way', event: 'blocked (post, trunk, signpost, sign, platform, walking)', reach: 'at your feet', deserves: 4 },
  { id: 'step.bump.metal', sound: 'step.bump.metal', cue: mine('step.bump.metal'), tells: 'A wreck, a jeep or a crate in the way', event: 'blocked (wreck, cover, walking)', reach: 'at your feet', deserves: 4 },
  { id: 'step.bump.glass', sound: 'step.bump.glass', cue: mine('step.bump.glass'), tells: 'Glass: a tunnel you see through', event: 'blocked (glass, walking)', reach: 'at your feet', deserves: 4 },
  { id: 'step.bump.rail', sound: 'step.bump.rail', cue: mine('step.bump.rail'), tells: "The park's edge: its rail", event: 'blocked (siteEdge, walking)', reach: 'at your feet', deserves: 4 },
  { id: 'step.bump.table', sound: 'step.bump.table', cue: mine('step.bump.table'), tells: "A table's stools in the way", event: 'blocked (table, walking)', reach: 'at your feet', deserves: 4 },
  { id: 'step.bump.locked', sound: 'step.bump.locked', cue: mine('step.bump.locked'), tells: "The town's gate is locked", event: 'blocked (townGate, locked, walking)', reach: 'at your feet', deserves: 4 },
  { id: 'step.crouch', sound: 'step.crouch', cue: mine('step.crouch', 0.4), tells: 'You are creeping', event: 'footstep (crouch)', reach: `seen at half the distance (HUNTER_SIGHT.crouchShare ${HUNTER_SIGHT.crouchShare})`, deserves: 5 },
  { id: 'player.die', sound: 'player.die', cue: mine('player.die'), tells: 'You are dead', event: 'hit (you)', reach: 'you', deserves: 1 },
  { id: 'player.thrown', sound: 'player.thrown', cue: mine('player.thrown'), seconds: 2, tells: 'You are on your back and cannot breathe', event: 'hit (you), the blow', reach: 'you', deserves: 1 },
  { id: 'player.wake', sound: 'player.wake', cue: mine('player.wake'), tells: 'You are back', event: 'reloaded', reach: 'you', deserves: 3 },
  { id: 'member.step', sound: 'member.step', cue: ahead('member.step', 1, 3), tells: 'A man steps in front of you', event: 'steppedIn', reach: 'beside you', deserves: 2 },
  { id: 'member.hit', sound: 'member.hit', cue: mine('member.hit'), tells: 'He took it for you', event: 'hit (a member)', reach: 'beside you', deserves: 1 },
  { id: 'member.die', sound: 'member.die', cue: mine('member.die'), tells: 'He is dead', event: 'hit (a member, died), after member.hit', reach: 'beside you', deserves: 3 },
  // Sound seven (05 rule 3, the owner's of 2026-12-19): the hit of your own and its mending, a man's scene's parts, a large animal stunned.
  { id: 'player.hurt', sound: 'player.hurt', cue: mine('player.hurt'), tells: 'You are hurt: the next one kills', event: 'hurt', reach: 'you', deserves: 1 },
  { id: 'player.mend.station', sound: 'player.mend.station', cue: mine('player.mend.station'), tells: 'Safe here, and whole again', event: 'mended (station)', reach: 'you, in a lit station', deserves: 3 },
  { id: 'player.mend.quiet', sound: 'player.mend.quiet', cue: mine('player.mend.quiet'), tells: 'You have your breath back', event: `mended (quiet), and a man's scene ending`, reach: `you, after ${YOU_HURT.mendQuietSeconds} s with nothing landing`, deserves: 3 },
  { id: 'member.rifle', sound: 'member.rifle', cue: { sound: 'member.rifle', at: v3(-NIGHT_PROOF.manMetres, 0), volume: SAVE_SOUND.rifle.volume }, tells: 'One of yours fired, there', event: 'guardSaves (his first shot, from shotFrom)', reach: SHOT_REACH, deserves: 1 },
  { id: 'member.boot', sound: 'member.boot', cue: { sound: 'member.boot', at: v3(-4, -1), volume: 1 }, tells: 'Someone running in', event: "guardSaves (his run)", reach: 'beside you', deserves: 3 },
  { id: 'animal.turn:velociraptor', sound: 'animal.turn', cue: { sound: 'animal.turn', at: v3(0, -2), volume: SAVE_SOUND.turn.volume }, kind: 'velociraptor', tells: 'It turned off you, onto him', event: 'guardSaves (it turns)', reach: 'at you', deserves: 2 },
  { id: 'animal.fall:triceratops', sound: 'animal.fall', cue: { sound: 'animal.fall', at: v3(1, -5), volume: 1 }, kind: 'triceratops', tells: 'It is down', event: 'guardSaves (a large animal, at both down)', reach: 'beside you', deserves: 2 },
  { id: 'animal.rise:triceratops', sound: 'animal.rise', cue: { sound: 'animal.rise', at: v3(0, NIGHT_PROOF.stunBehindMetres[0]!), volume: 1 }, kind: 'triceratops', seconds: 6, tells: 'It is getting up', event: 'the scene: a stunned animal, its last GUARD_SCENE.riseSeconds', reach: 'where it lies', deserves: 1 },
  { id: 'radio.rollCall', sound: 'radio.rollCall', cue: { ...mine('radio.rollCall'), count: 3 }, tells: 'Three of yours answering', event: 'rollCall', reach: 'your radio', deserves: 4 },
  { id: 'radio.rollCall:0', sound: 'radio.rollCall', cue: { ...mine('radio.rollCall'), count: 0 }, tells: 'One of yours not answering', event: 'rollCall (a man taken or not answering)', reach: 'your radio', deserves: 4 },
  { id: 'contain.failed', sound: 'contain.failed', cue: mine('contain.failed'), seconds: 5, tells: 'The contain has failed', event: 'containFailed', reach: 'you', deserves: 2 },
  { id: 'sting.ending', sound: 'sting.ending', cue: mine('sting.ending'), seconds: 5, tells: 'It is over', event: 'ended', reach: 'you', deserves: 3 },
  // Sound sixteen (R188 (2), 09 section 12): prototype 1's room (the room lane's events, src/contract/room.ts on lane/room).
  { id: 'gate.clack', sound: 'gate.clack', cue: ahead('gate.clack', 1, LEVER_METRES), tells: 'A gate, through it', event: 'keeperGate', reach: 'at your hand', deserves: 4 },
  { id: 'hatch.handle:0', sound: 'hatch.handle', cue: { ...ahead('hatch.handle', 1, 1), share: 0 }, tells: 'The handle comes up out of its lid', event: 'wheel (one grain; the engine lets one in each ROOM_SOUND.handle.everySeconds)', reach: 'at your hand', deserves: 4 },
  { id: 'hatch.handle:1', sound: 'hatch.handle', cue: { ...ahead('hatch.handle', 1, 1), share: 1 }, tells: 'It is nearly round', event: 'wheel, share 1', reach: 'at your hand', deserves: 4 },
  { id: 'door.plate', sound: 'door.plate', cue: ahead('door.plate', 1, 1), tells: 'The door takes your hand', event: 'doorPlate', reach: 'at your hand', deserves: 4 },
  { id: 'hatch.ratchet', sound: 'hatch.ratchet', cue: { ...ahead('hatch.ratchet', 1, 1), share: 0 }, tells: 'The staff door is dogged home', event: 'opening (its wheel), a sling wound down (unaskedView.ts)', reach: 'at your hand', deserves: 4 },
  { id: 'hatch.ajar', sound: 'hatch.ajar', cue: ahead('hatch.ajar', 1, 1), tells: 'It is open a crack', event: 'hatchAjar', reach: 'at your hand', deserves: 3 },
  { id: 'hatch.open', sound: 'hatch.open', cue: ahead('hatch.open', 1, 1), seconds: 3, tells: 'It is open: a way down', event: 'hatchDown, hatchUp (before the ladder)', reach: 'at your hand', deserves: 3 },
  { id: 'ladder.climb', sound: 'ladder.climb', cue: mine('ladder.climb'), seconds: 4, tells: 'Climbing', event: 'hatchDown, hatchUp (after the lid, ROOM_SOUND.open.clangAt)', reach: 'you', deserves: 5 },
  { id: 'room.hum', sound: 'room.hum', cue: mine('room.hum'), seconds: 7, tells: 'Inside, with power', event: "the scene: below.inRoom (held; this row is six seconds of it)", reach: 'the room', deserves: 5 },
  // R340, a jeep on the road (docs/design/12-the-night-across-the-island.md).
  { id: 'jeep.bell', sound: 'jeep.bell', cue: ahead('jeep.bell', 1, 6), seconds: 3, tells: 'A jeep stands there with its door open and its key in it', event: 'every 2.6 s within 55 m of one nobody has started', reach: '55 m', deserves: 3 },
  { id: 'jeep.door', sound: 'jeep.door', cue: ahead('jeep.door', 1, 1), seconds: 3, tells: 'In, or out', event: 'jeep in, out', reach: 'at your side', deserves: 4 },
  { id: 'jeep.fits', sound: 'jeep.fits', cue: ahead('jeep.fits', 1, 1), seconds: 3, tells: 'What it wanted is in it', event: 'jeep fits', reach: 'at your hands', deserves: 3 },
  { id: 'gate.under', sound: 'gate.under', cue: { sound: 'gate.under', at: null, volume: 1 }, seconds: 3, tells: 'He is in the gate: steel under him, a roof of it over him', event: 'gateUnder, once as he goes out', reach: 'at you', deserves: 3 },
  { id: 'town.shutter', sound: 'town.shutter', cue: ahead('town.shutter', 1, 45), seconds: 2, tells: 'There are people down there', event: 'townWindow, the first five', reach: 'the town past its gate', deserves: 3 },
  { id: 'town.door', sound: 'town.door', cue: ahead('town.door', 1, 18), seconds: 2, tells: 'Somebody opens to you', event: 'townDoor, where nobody is left', reach: 'the town past its gate', deserves: 3 },
  { id: 'gate.scrapes', sound: 'gate.scrapes', cue: ahead('gate.scrapes', 0.75, 22), seconds: 4, tells: 'They are still there', event: 'now and then, once the first dark is over', reach: '44 m down the way', deserves: 3 },
  { id: 'gate.leans', sound: 'gate.leans', cue: ahead('gate.leans', 0.75, 22), seconds: 5, tells: 'It is still there', event: 'now and then, once the first dark is over', reach: '44 m down the way', deserves: 3 },
  { id: 'find.tune', sound: 'find.tune', cue: ahead('find.tune', 1, 20), seconds: 5, tells: 'Somebody left it playing', event: 'every 4.1 s till he comes to it', reach: '62 m', deserves: 4 },
  { id: 'find.dies', sound: 'find.dies', cue: ahead('find.dies', 1, 3), seconds: 8, tells: 'And now it stops', event: 'once, as he comes', reach: 'at it', deserves: 3 },
  { id: 'find.flare', sound: 'find.flare', cue: ahead('find.flare', 1, 6), seconds: 3, tells: 'Somebody was here a moment ago', event: 'every 1.1 s', reach: '34 m', deserves: 5 },
  { id: 'find.lets', sound: 'find.lets', cue: ahead('find.lets', 1, 5), seconds: 2, tells: 'It has come loose', event: 'once, as he comes', reach: 'near it', deserves: 4 },
  { id: 'still.bicycle', sound: 'still.bicycle', cue: ahead('still.bicycle', 0.9, 8), seconds: 2, tells: 'Somebody was here a minute ago', event: 'every 1.5 s, till he comes to it', reach: '26 m', deserves: 3 },
  { id: 'still.kettle', sound: 'still.kettle', cue: ahead('still.kettle', 0.9, 8), seconds: 3, tells: 'Somebody was here a minute ago', event: 'every 2.2 s, till he comes to it', reach: '38 m', deserves: 3 },
  { id: 'still.swing', sound: 'still.swing', cue: ahead('still.swing', 0.9, 8), seconds: 3, tells: 'Somebody was here a minute ago', event: 'every 2.7 s, till he comes to it', reach: '40 m', deserves: 3 },
  { id: 'still.telephone', sound: 'still.telephone', cue: ahead('still.telephone', 0.9, 8), seconds: 3, tells: 'Somebody was here a minute ago', event: 'every 2 s, till he comes to it', reach: '30 m', deserves: 3 },
  { id: 'still.raincoat', sound: 'still.raincoat', cue: ahead('still.raincoat', 0.9, 8), seconds: 1, tells: 'Somebody was here a minute ago', event: 'every 1.9 s, till he comes to it', reach: '16 m', deserves: 3 },
  { id: 'still.telescope', sound: 'still.telescope', cue: ahead('still.telescope', 0.9, 8), seconds: 2, tells: 'Somebody was here a minute ago', event: 'every 7.5 s, till he comes to it', reach: '24 m', deserves: 3 },
  { id: 'still.easel', sound: 'still.easel', cue: ahead('still.easel', 0.9, 8), seconds: 2, tells: 'Somebody was here a minute ago', event: 'every 0.9 s, till he comes to it', reach: '18 m', deserves: 3 },
  { id: 'still.gramophone', sound: 'still.gramophone', cue: ahead('still.gramophone', 0.9, 8), seconds: 2, tells: 'Somebody was here a minute ago', event: 'every 1.35 s, till he comes to it', reach: '34 m', deserves: 3 },
  { id: 'still.tap', sound: 'still.tap', cue: ahead('still.tap', 0.9, 8), seconds: 2, tells: 'Somebody was here a minute ago', event: 'every 1.1 s, till he comes to it', reach: '28 m', deserves: 3 },
  { id: 'still.kite', sound: 'still.kite', cue: ahead('still.kite', 0.9, 8), seconds: 3, tells: 'Somebody was here a minute ago', event: 'every 2.6 s, till he comes to it', reach: '44 m', deserves: 3 },
  { id: 'still.stops', sound: 'still.stops', cue: ahead('still.stops', 0.8, 3), seconds: 1, tells: 'And now it stops', event: 'once, as he comes to it', reach: 'at it', deserves: 3 },
  { id: 'still.record', sound: 'still.record', cue: ahead('still.record', 0.9, 3), seconds: 5, tells: 'It plays its record, for him', event: 'once he has wound it, half a minute', reach: 'far over the wet land', deserves: 3 },
  { id: 'still.again', sound: 'still.again', cue: ahead('still.again', 0.9, 3), seconds: 5, tells: 'And goes on', event: 'every other phrase of it', reach: 'far over the wet land', deserves: 3 },
  // R434: what stands in the open land between the roads (docs/design/03).
  { id: 'field.hives', sound: 'field.hives', cue: ahead('field.hives', 0.8, 6), seconds: 3, tells: 'Hives, and they are at home', event: 'every 2.6 s', reach: '16 m', deserves: 2 },
  { id: 'field.coat', sound: 'field.coat', cue: ahead('field.coat', 0.8, 8), seconds: 2, tells: 'Something hangs there and moves', event: 'every 2.3 s', reach: '24 m', deserves: 3 },
  { id: 'field.washing', sound: 'field.washing', cue: ahead('field.washing', 1, 14), seconds: 2, tells: 'Somebody lived here', event: 'every 1.7 s', reach: '46 m', deserves: 3 },
  { id: 'field.trough', sound: 'field.trough', cue: ahead('field.trough', 0.8, 8), seconds: 3, tells: 'Water runs somewhere', event: 'every 1.9 s', reach: '34 m', deserves: 2 },
  { id: 'field.skiff', sound: 'field.skiff', cue: ahead('field.skiff', 0.8, 8), seconds: 2, tells: 'Rain on something hollow', event: 'every 1.3 s', reach: '26 m', deserves: 2 },
  { id: 'field.latch', sound: 'field.latch', cue: ahead('field.latch', 0.8, 10), seconds: 1, tells: 'A gate, somewhere before me', event: 'every 5.3 s', reach: '42 m', deserves: 3 },
  { id: 'field.balloon', sound: 'field.balloon', cue: ahead('field.balloon', 0.7, 6), seconds: 2, tells: 'A visitor was here', event: 'every 3.7 s', reach: '20 m', deserves: 3 },
  { id: 'field.vane', sound: 'field.vane', cue: ahead('field.vane', 0.9, 16), seconds: 3, tells: 'Something high up turns', event: 'every 4.3 s', reach: '52 m', deserves: 3 },
  { id: 'field.sheet', sound: 'field.sheet', cue: ahead('field.sheet', 0.8, 10), seconds: 2, tells: 'Something large and covered', event: 'every 2.9 s', reach: '30 m', deserves: 2 },
  { id: 'field.wire', sound: 'field.wire', cue: ahead('field.wire', 0.8, 12), seconds: 4, tells: 'The old wire', event: 'every 3.1 s', reach: '44 m', deserves: 3 },
  { id: 'field.doves', sound: 'field.doves', cue: ahead('field.doves', 0.8, 8), seconds: 2, tells: 'They are at home', event: 'every 4.9 s', reach: '22 m', deserves: 3 },
  { id: 'field.umbrella', sound: 'field.umbrella', cue: ahead('field.umbrella', 0.8, 8), seconds: 1, tells: 'Something rolls in the grass', event: 'every 2.7 s', reach: '26 m', deserves: 3 },
  { id: 'field.cart', sound: 'field.cart', cue: ahead('field.cart', 0.8, 10), seconds: 3, tells: 'A wheel, and nobody', event: 'every 4.6 s', reach: '34 m', deserves: 2 },
  { id: 'field.whirls', sound: 'field.whirls', cue: ahead('field.whirls', 0.7, 6), seconds: 1, tells: 'A child was here', event: 'every 1.4 s', reach: '24 m', deserves: 3 },
  { id: 'field.cage', sound: 'field.cage', cue: ahead('field.cage', 0.8, 9), seconds: 2, tells: 'Something small is open', event: 'every 3.3 s', reach: '32 m', deserves: 3 },
  { id: 'field.irons', sound: 'field.irons', cue: ahead('field.irons', 0.8, 12), seconds: 1, tells: 'A saddle, and nobody in it', event: 'every 3.7 s', reach: '38 m', deserves: 4 },
  { id: 'field.gives', sound: 'field.gives', cue: ahead('field.gives', 0.8, 1.5), seconds: 1, tells: 'It lets me through', event: 'once, as he walks at it', reach: '40 m', deserves: 3 },
  { id: 'field.falls', sound: 'field.falls', cue: ahead('field.falls', 0.9, 3), seconds: 1, tells: 'And it has fallen to behind me', event: 'once, after him', reach: '40 m', deserves: 3 },
  // R354, the areas' own keepers' halls and what happens in the tunnels (docs/design/12-the-night-across-the-island.md).
  { id: 'hall.warm', sound: 'hall.warm', cue: ahead('hall.warm', 1, 6), seconds: 5, tells: 'A warm room with many small lamps in it', event: 'the hatchery\'s hall, by itself', reach: 'in it', deserves: 2 },
  { id: 'hall.grain', sound: 'hall.grain', cue: ahead('hall.grain', 1, 6), seconds: 5, tells: 'Something still trickles in the pipes', event: 'the stables\' hall, by itself', reach: 'in it', deserves: 2 },
  { id: 'hall.wind', sound: 'hall.wind', cue: ahead('hall.wind', 1, 6), seconds: 6, tells: 'There is a hole to the sky somewhere', event: 'the high land\'s hall until the damper is shut', reach: 'in it', deserves: 2 },
  { id: 'hall.cold', sound: 'hall.cold', cue: ahead('hall.cold', 1, 6), seconds: 5, tells: 'It is kept cold in here', event: 'the range\'s hall, by itself', reach: 'in it', deserves: 2 },
  { id: 'hall.sea', sound: 'hall.sea', cue: ahead('hall.sea', 1, 6), seconds: 7, tells: 'There is a drop behind those bars', event: 'the cliffs\' hall, by itself', reach: 'in it', deserves: 2 },
  { id: 'hall.give', sound: 'hall.give', cue: ahead('hall.give', 1, 1), seconds: 2, tells: 'It gives', event: 'a hall\'s lever as it is taken', reach: 'at his hand', deserves: 2 },
  { id: 'hall.cord', sound: 'hall.cord', cue: ahead('hall.cord', 1, 1), seconds: 3, tells: 'The lamp comes on', event: 'the cord pulled', reach: 'at his hand', deserves: 3 },
  { id: 'hall.feed', sound: 'hall.feed', cue: ahead('hall.feed', 1, 1), seconds: 9, tells: 'It goes to every pen at once', event: 'the feed\'s lever thrown', reach: 'at his hand', deserves: 4 },
  { id: 'hall.damper', sound: 'hall.damper', cue: ahead('hall.damper', 1, 1), seconds: 3, tells: 'That was the wind', event: 'the damper shut', reach: 'at his hand', deserves: 4 },
  { id: 'hall.hoist', sound: 'hall.hoist', cue: ahead('hall.hoist', 1, 1), seconds: 10, tells: 'All of it goes up', event: 'the hoist', reach: 'at his hand', deserves: 4 },
  { id: 'hall.beam', sound: 'hall.beam', cue: ahead('hall.beam', 1, 1), seconds: 3, tells: 'Now it is lit out there', event: 'the lamp turned', reach: 'at his hand', deserves: 3 },
  { id: 'felt.tread', sound: 'felt.tread', cue: ahead('felt.tread', 1, 15), seconds: 2, tells: 'Something that size is walking', event: 'once in an area with a tyrannosaurus', reach: '15 m off, the way it is', deserves: 5 },
  { id: 'felt.breath', sound: 'felt.breath', cue: ahead('felt.breath', 1, 13), seconds: 5, tells: 'It is right there', event: 'once in an area with a tyrannosaurus, in the hush', reach: '13 m off, the way it is', deserves: 5 },
  { id: 'animal.shoulders', sound: 'animal.shoulders', cue: ahead('animal.shoulders', 1, 1), seconds: 2, tells: 'It did not even look', event: 'shouldered', reach: 'against him', deserves: 5 },
  { id: 'hall.bolts', sound: 'hall.bolts', cue: ahead('hall.bolts', 1, 9), seconds: 3, tells: 'Not that way again', event: 'the door he came by, its current gone with the wires', reach: 'the hall', deserves: 4 },
  { id: 'hall.dims', sound: 'hall.dims', cue: ahead('hall.dims', 1, 4), seconds: 5, tells: 'The light hangs on the same wires', event: 'the cliffs, as he begins to pull', reach: 'the hall', deserves: 4 },
  { id: 'hall.lit', sound: 'hall.lit', cue: ahead('hall.lit', 1, 4), seconds: 3, tells: 'And gives it back', event: 'the cliffs, once the wires are out', reach: 'the hall', deserves: 3 },
  { id: 'behind.tooth', sound: 'behind.tooth', cue: ahead('behind.tooth', 1, 2.5), seconds: 1, tells: 'Something is being weighed', event: "the stables' terminal, as he pulls (R418)", reach: 'beside him', deserves: 4 },
  { id: 'behind.bears', sound: 'behind.bears', cue: ahead('behind.bears', 1, 25), seconds: 3, tells: 'It stands on the plate behind him', event: "the stables' terminal, as he begins to pull", reach: 'the far end of the hall', deserves: 4 },
  { id: 'behind.off', sound: 'behind.off', cue: ahead('behind.off', 1, 25), seconds: 3, tells: 'And has stepped off it', event: 'once, after he has looked round or the note holds', reach: 'the far end of the hall', deserves: 4 },
  { id: 'behind.rain', sound: 'behind.rain', cue: ahead('behind.rain', 1, 10), seconds: 3, tells: 'The sky is open up there', event: "the high land's hall, until something stands over its shaft (R418)", reach: 'the hall', deserves: 5 },
  { id: 'behind.drop', sound: 'behind.drop', cue: ahead('behind.drop', 1, 10), seconds: 2, tells: 'And now it does not rain', event: 'something stands over the shaft', reach: 'the hall', deserves: 4 },
  { id: 'behind.leans', sound: 'behind.leans', cue: ahead('behind.leans', 1, 10), seconds: 4, tells: 'Something leans on the tree', event: "the old woods' terminal, as he pulls", reach: 'the hall', deserves: 4 },
  { id: 'behind.stamps', sound: 'behind.stamps', cue: ahead('behind.stamps', 1, 5), seconds: 3, tells: 'It is the end of the shift', event: "the town road's terminal, as he pulls, once for each who lives", reach: 'the hall', deserves: 3 },
  { id: 'lid.trot', sound: 'lid.trot', cue: ahead('lid.trot', 1, 8), seconds: 1, tells: 'Something small is coming', event: 'from under a lid (R418), each step of it', reach: 'to some 15 m', deserves: 4 },
  { id: 'lid.sniffs', sound: 'lid.sniffs', cue: ahead('lid.sniffs', 1, 1), seconds: 2, tells: 'Its nose is in the gap', event: 'from under a lid', reach: 'at his face', deserves: 4 },
  { id: 'lid.sneezes', sound: 'lid.sneezes', cue: ahead('lid.sneezes', 1, 1), seconds: 1, tells: 'It meant no harm', event: 'from under a lid', reach: 'at his face', deserves: 3 },
  { id: 'lid.rolls', sound: 'lid.rolls', cue: ahead('lid.rolls', 1, 5), seconds: 7, tells: 'Something comes, with no feet', event: 'from under a lid', reach: 'to some 10 m', deserves: 4 },
  { id: 'lid.touches', sound: 'lid.touches', cue: ahead('lid.touches', 1, 1), seconds: 1, tells: 'It has come to him', event: 'the ball at the lid', reach: 'at his face', deserves: 3 },
  { id: 'over.answer', sound: 'over.answer', cue: { ...ahead('over.answer', 1, 60), count: 1 }, seconds: 4, tells: 'They have heard it stop', event: 'the third terminal, once the wires are out', reach: 'all over the island', deserves: 4 },
  { id: 'far.call', sound: 'far.call', cue: { ...ahead('far.call', 2.6, 80), count: 2 }, seconds: 4, tells: 'They are all over there, and going', event: 'after the last terminal', reach: 'all over the last area and the last road', deserves: 4 },
  { id: 'over.roof', sound: 'over.roof', cue: ahead('over.roof', 1, 6), seconds: 7, tells: 'And it is here', event: 'the last of the answers', reach: 'right over him', deserves: 5 },
  { id: 'hall.smoke', sound: 'hall.smoke', cue: ahead('hall.smoke', 1, 1), seconds: 8, tells: 'It draws: that goes up everywhere', event: 'the flue opened', reach: 'at his hand', deserves: 3 },
  { id: 'hall.bell', sound: 'hall.bell', cue: ahead('hall.bell', 1, 1), seconds: 6, tells: 'All of them heard that', event: 'the bell rung', reach: 'at his hand', deserves: 4 },
  { id: 'crank.torn', sound: 'crank.torn', cue: ahead('crank.torn', 1, 1), seconds: 3, tells: 'The wind has it', event: 'the winch of the landing\'s sling let go of', reach: 'at his hand', deserves: 4 },
  { id: 'hall.tap', sound: 'hall.tap', cue: ahead('hall.tap', 1, 6), seconds: 2, tells: 'One of them is awake in there', event: 'every 6 s in the hatchery\'s hall', reach: 'in it', deserves: 2 },
  { id: 'hall.peep', sound: 'hall.peep', cue: ahead('hall.peep', 1, 6), seconds: 2, tells: 'Something very young wants something', event: 'every 5.5 s until its lamp burns', reach: '60 m, down the tunnels', deserves: 4 },
  { id: 'bottle.taken', sound: 'bottle.taken', cue: ahead('bottle.taken', 1, 1), seconds: 1, tells: 'Glass, and it has heard that', event: 'a feeding bottle off its shelf in the hatchery\'s hall', reach: 'at his hand', deserves: 3 },
  { id: 'bottle.down', sound: 'bottle.down', cue: ahead('bottle.down', 1, 1), seconds: 1, tells: 'He has his hand free again', event: 'the bottle put down', reach: 'at his feet', deserves: 2 },
  { id: 'bottle.sucks', sound: 'bottle.sucks', cue: ahead('bottle.sucks', 0.9, 1), seconds: 1, tells: 'It was that hungry', event: 'every 0.9 s while it drinks', reach: 'at his hand', deserves: 4 },
  { id: 'bottle.butts', sound: 'bottle.butts', cue: ahead('bottle.butts', 0.9, 1), seconds: 1, tells: 'It wants it to come faster', event: 'every 1.9 s while it drinks', reach: 'against his hand', deserves: 3 },
  { id: 'bottle.empty', sound: 'bottle.empty', cue: ahead('bottle.empty', 1, 1), seconds: 2, tells: 'That was all of it', event: 'the bottle drunk empty', reach: 'at his hand', deserves: 3 },
  { id: 'wire.hum', sound: 'wire.hum', cue: ahead('wire.hum', 1, 1.2), seconds: 3, tells: 'It is on, and has been for years', event: 'a hall, till its wires are out', reach: 'the hall', deserves: 3 },
  { id: 'wire.bell', sound: 'wire.bell', cue: ahead('wire.bell', 1, 1.2), seconds: 1, tells: 'It rang, and somebody had enough of it', event: 'every 7 s, till its wires are out', reach: 'the hall', deserves: 2 },
  { id: 'wire.in', sound: 'wire.in', cue: ahead('wire.in', 1, 1.2), seconds: 1, tells: 'My arm is in behind it', event: 'E at a terminal', reach: 'at his hand', deserves: 3 },
  { id: 'wire.feels', sound: 'wire.feels', cue: ahead('wire.feels', 1, 1.2), seconds: 1, tells: 'There is something ribbed back there', event: 'feeling about', reach: 'at his hand', deserves: 3 },
  { id: 'wire.gives', sound: 'wire.gives', cue: { ...ahead('wire.gives', 1, 1.2), count: 2 }, seconds: 1, tells: 'It gives a little', event: 'the first and second pull', reach: 'at his hand', deserves: 4 },
  { id: 'wire.stings', sound: 'wire.stings', cue: ahead('wire.stings', 1, 1.2), seconds: 1, tells: 'It bit me', event: 'the first pull with the rain behind it', reach: 'at his hand', deserves: 4 },
  { id: 'wire.spits', sound: 'wire.spits', cue: ahead('wire.spits', 1, 1.2), seconds: 2, tells: 'It is wet back there', event: 'every 3 s until the damper is shut', reach: 'down the tunnels, 90 m', deserves: 3 },
  { id: 'wire.slides', sound: 'wire.slides', cue: ahead('wire.slides', 1, 1.2), seconds: 1, tells: 'I have let go of it', event: 'he lets go', reach: 'at his hand', deserves: 2 },
  { id: 'wire.out', sound: 'wire.out', cue: ahead('wire.out', 1, 1.2), seconds: 2, tells: 'It is out, and the thing is dead', event: 'the third pull', reach: 'at his hand', deserves: 5 },
  { id: 'wire.relay', sound: 'wire.relay', cue: ahead('wire.relay', 1, 1.2), seconds: 1, tells: 'Something has let go, in the wall', event: 'after the wires', reach: 'the hall', deserves: 4 },
  { id: 'wire.slat', sound: 'wire.slat', cue: ahead('wire.slat', 1, 1.2), seconds: 1, tells: 'One less on the gate', event: 'after the relay', reach: 'beside him', deserves: 4 },
  { id: 'mast.drone', sound: 'mast.drone', cue: ahead('mast.drone', 1, 1.2), seconds: 5, tells: 'That thing over the pens again', event: 'above ground, till its wires are out', reach: '42 m from a mast', deserves: 2 },
  { id: 'mast.barks', sound: 'mast.barks', cue: ahead('mast.barks', 1, 1.2), seconds: 1, tells: 'They heard that', event: 'each pull', reach: 'overhead; the pens over it', deserves: 5 },
  { id: 'mast.dies', sound: 'mast.dies', cue: ahead('mast.dies', 1, 1.2), seconds: 3, tells: 'And now they hear nothing', event: 'the third pull', reach: 'overhead; the pens over it', deserves: 5 },
  { id: 'hall.hooks', sound: 'hall.hooks', cue: ahead('hall.hooks', 1, 6), seconds: 2, tells: 'They hang from something', event: 'every 7 s in the range\'s hall', reach: 'in it', deserves: 2 },
  { id: 'hall.wing', sound: 'hall.wing', cue: ahead('hall.wing', 1, 6), seconds: 2, tells: 'Something large folds itself again', event: 'every 8 s in the cliffs\' hall', reach: 'in it', deserves: 2 },
  { id: 'over.herd', sound: 'over.herd', cue: ahead('over.herd', 1, 6), seconds: 4, tells: 'A crowd of big ones over him', event: 'the horns over the stables, and going over a tunnel', reach: 'overhead', deserves: 4 },
  { id: 'over.mother', sound: 'over.mother', cue: ahead('over.mother', 1, 6), seconds: 5, tells: 'One big one, up and down, and calling', event: 'the horns over the hatchery, its young one cold', reach: 'overhead', deserves: 4 },
  { id: 'over.looks', sound: 'over.looks', cue: ahead('over.looks', 1, 6), seconds: 7, tells: 'It has come and stands there, and breathes', event: 'the horns over the high land', reach: 'overhead', deserves: 4 },
  { id: 'over.pack', sound: 'over.pack', cue: ahead('over.pack', 1, 6), seconds: 4, tells: 'They are all over the roof', event: 'the horns over the range, and going over a tunnel', reach: 'overhead', deserves: 4 },
  { id: 'over.wings', sound: 'over.wings', cue: ahead('over.wings', 1, 6), seconds: 3, tells: 'And something lands', event: 'the horns over the cliffs, and going over a tunnel', reach: 'overhead', deserves: 4 },
  { id: 'way.paces', sound: 'way.paces', cue: ahead('way.paces', 1, 6), seconds: 2, tells: 'It walks when he walks', event: 'a step for a step of his, once on the landing', reach: 'overhead', deserves: 4 },
  { id: 'way.hoist', sound: 'way.hoist', cue: ahead('way.hoist', 1, 120), seconds: 3, tells: 'The barn is at work, by itself', event: 'every 9 s at the stables', reach: 'from its gate on', deserves: 2 },
  { id: 'way.brood', sound: 'way.brood', cue: ahead('way.brood', 1, 120), seconds: 4, tells: 'There are small ones in there, and somebody with them', event: 'every 9 s at the hatchery', reach: 'from its gate on', deserves: 2 },
  { id: 'way.bells', sound: 'way.bells', cue: ahead('way.bells', 1, 120), seconds: 4, tells: 'The nets, over there', event: 'every 9 s at the cliffs', reach: 'from its gate on', deserves: 2 },
  { id: 'way.claw', sound: 'way.claw', cue: ahead('way.claw', 1, 2), seconds: 1, tells: 'It is on the boards over him', event: 'each step of a hunter over the way under the barn', reach: 'close over him', deserves: 3 },
  { id: 'way.gust', sound: 'way.gust', cue: ahead('way.gust', 1, 3), seconds: 6, tells: 'Now nothing hears him', event: 'every 12.5 s along the nets', reach: 'all of the way', deserves: 2 },
  { id: 'way.scream', sound: 'way.scream', cue: ahead('way.scream', 1, 4), seconds: 2, tells: 'He has woken one', event: 'one that hung over the planks lets go', reach: 'all of the way', deserves: 5 },
  { id: 'way.beats', sound: 'way.beats', cue: ahead('way.beats', 1, 2), seconds: 2, tells: 'It goes past him', event: 'and beats along the way', reach: 'close by', deserves: 4 },
  { id: 'way.treads', sound: 'way.treads', cue: ahead('way.treads', 1, 3), seconds: 2, tells: 'She is over him', event: 'two heaps of small ones up at once', reach: 'over him', deserves: 5 },
  { id: 'way.straw', sound: 'way.straw', cue: ahead('way.straw', 1, 0.6), seconds: 1, tells: 'He goes on his knees', event: 'each of his steps in the nest', reach: 'at him', deserves: 1 },
  { id: 'way.scurry', sound: 'way.scurry', cue: ahead('way.scurry', 1, 6), seconds: 2, tells: 'Small feet, in there, beside him', event: 'every 1.2 s for a while, once at the hatchery', reach: 'in the duct', deserves: 3 },
  { id: 'way.knock', sound: 'way.knock', cue: ahead('way.knock', 1, 6), seconds: 3, tells: 'Somebody knocks', event: 'three times, once a night', reach: '24 m ahead, then behind', deserves: 4 },
  { id: 'way.tap', sound: 'way.tap', cue: ahead('way.tap', 0.7, 1), seconds: 2, tells: 'And who was that', event: 'he has knocked, and none of his men is left to answer', reach: 'at the pipe', deserves: 3 },
  { id: 'way.steam', sound: 'way.steam', cue: ahead('way.steam', 1, 6), seconds: 5, tells: 'A pipe has gone', event: 'once a night, before him', reach: 'across the walk', deserves: 5 },
  { id: 'way.speaker', sound: 'way.speaker', cue: ahead('way.speaker', 1, 6), seconds: 7, tells: 'The park says good night, and somebody breathes', event: 'once a night', reach: 'on the wall', deserves: 4 },
  { id: 'dinner.squeaks', sound: 'dinner.squeaks', cue: ahead('dinner.squeaks', 1, 1), seconds: 2, tells: 'It is heavy, and it is old', event: 'every metre and a bit he pushes it', reach: 'at your hands; 18 m, to an animal over it', deserves: 3 },
  { id: 'dinner.eats', sound: 'dinner.eats', cue: ahead('dinner.eats', 1, 6), seconds: 3, tells: 'She has come home, and to nothing else', event: 'every three seconds and a half, for a minute and a half', reach: 'through the ground, and beside her', deserves: 5 },
  { id: 'trolley.rolls', sound: 'trolley.rolls', cue: { ...ahead('trolley.rolls', 1.1, 1), count: 5 }, seconds: 1, tells: 'He goes fast, and all the tunnel says so', event: 'every half second it rolls, by its pace', reach: 'under his boots; 52 m, to an animal over it', deserves: 2 },
  { id: 'trolley.joint', sound: 'trolley.joint', cue: { ...ahead('trolley.joint', 1, 1), count: 5 }, seconds: 1, tells: 'How fast', event: 'every six metres', reach: 'under his boots', deserves: 4 },
  { id: 'trolley.takes', sound: 'trolley.takes', cue: ahead('trolley.takes', 1, 1), seconds: 1, tells: 'It is in his hands', event: 'E at its bar', reach: 'at your hand', deserves: 4 },
  { id: 'trolley.swings', sound: 'trolley.swings', cue: ahead('trolley.swings', 1, 1), seconds: 2, tells: 'And back the other way', event: 'E at its other end', reach: 'at your hand', deserves: 4 },
  { id: 'trolley.shrieks', sound: 'trolley.shrieks', cue: ahead('trolley.shrieks', 1.1, 1), seconds: 1, tells: 'It does not stop at once, and something heard that', event: 'braked, and in the corner', reach: '60 m, to an animal', deserves: 2 },
  { id: 'trolley.bangs', sound: 'trolley.bangs', cue: ahead('trolley.bangs', 1.2, 1), seconds: 3, tells: 'Everything over him knows where he is', event: 'run against its stop', reach: '80 m, to an animal', deserves: 1 },
  { id: 'trolley.strikes', sound: 'trolley.strikes', cue: ahead('trolley.strikes', 1.2, 1), seconds: 2, tells: 'Was that somebody', event: 'run into what lies on the rails', reach: '80 m, to an animal', deserves: 1 },
  { id: 'trolley.aside', sound: 'trolley.aside', cue: ahead('trolley.aside', 1, 1), seconds: 1, tells: 'Sacks', event: 'pushed off the rails', reach: 'before you', deserves: 4 },
  { id: 'way.cart', sound: 'way.cart', cue: ahead('way.cart', 1, 6), seconds: 4, tells: 'Nobody pushed that', event: 'once a night', reach: '14 m ahead', deserves: 3 },
  { id: 'way.phone', sound: 'way.phone', cue: ahead('way.phone', 1, 6), seconds: 4, tells: 'It rings for somebody', event: 'every 2.7 s till he answers it, once a night', reach: '22 m', deserves: 4 },
  { id: 'way.breath', sound: 'way.breath', cue: mine('way.breath'), seconds: 3, tells: 'Somebody is on the line', event: 'he has lifted the telephone that rang, once a night', reach: 'at his ear', deserves: 3 },
  // R446: the first two minutes. The shutters are heard from where he sits, five and a half metres off; the man from the tunnel's door, twenty-nine.
  { id: 'shutter.falls', sound: 'shutter.falls', cue: ahead('shutter.falls', 1, 5.5), seconds: 3, tells: 'Something has come down between me and the night', event: 'the cut', reach: 'the room', deserves: 3 },
  { id: 'shutter.blow', sound: 'shutter.blow', cue: ahead('shutter.blow', 1, 5.5), seconds: 3, tells: 'It is out there, and it is large', event: 'TEARS.blows', reach: 'the room', deserves: 1 },
  { id: 'shutter.screw', sound: 'shutter.screw', cue: ahead('shutter.screw', 0.8, 5.5), seconds: 2, tells: 'It is coming apart', event: 'a screw lets go', reach: 'the room', deserves: 4 },
  { id: 'shutter.finds', sound: 'shutter.finds', cue: ahead('shutter.finds', 1, 5.5), seconds: 2, tells: 'It has found the seam', event: 'TEARS.finds', reach: 'the room', deserves: 3 },
  { id: 'shutter.bends', sound: 'shutter.bends', cue: ahead('shutter.bends', 1, 5.5), seconds: 3, tells: 'It is prising it open', event: 'TEARS.bends', reach: 'the room', deserves: 2 },
  { id: 'shutter.gives', sound: 'shutter.gives', cue: ahead('shutter.gives', 1, 5.5), seconds: 3, tells: 'It gives', event: 'TEARS.gives', reach: 'the room', deserves: 2 },
  { id: 'shutter.peels', sound: 'shutter.peels', cue: ahead('shutter.peels', 1, 5.5), seconds: 4, tells: 'Steel will not hold it', event: 'TEARS.peels', reach: 'the room', deserves: 1 },
  { id: 'shutter.bursts', sound: 'shutter.bursts', cue: ahead('shutter.bursts', 1, 5.5), seconds: 3, tells: 'Go', event: 'TEARS.snout, shoulders, through', reach: 'the room', deserves: 1 },
  { id: 'mug.breaks', sound: 'mug.breaks', cue: ahead('mug.breaks', 1, 3), seconds: 1, tells: 'They are going', event: 'the two run', reach: 'the room', deserves: 4 },
  { id: 'eat.takes', sound: 'eat.takes', cue: ahead('eat.takes', 1.1, 29), seconds: 2, tells: 'He is dead', event: 'the man outside', reach: '29 m', deserves: 1 },
  { id: 'eat.shakes', sound: 'eat.shakes', cue: ahead('eat.shakes', 0.9, 29), seconds: 1, tells: 'It has him', event: 'the man outside', reach: '29 m', deserves: 3 },
  { id: 'eat.swallows', sound: 'eat.swallows', cue: ahead('eat.swallows', 1, 29), seconds: 2, tells: 'There is nothing left of him', event: 'the man outside', reach: '29 m', deserves: 3 },
  { id: 'lamp.falls', sound: 'lamp.falls', cue: ahead('lamp.falls', 0.9, 29), seconds: 2, tells: 'His lamp', event: 'the man outside', reach: '29 m', deserves: 4 },
  { id: 'jeep.ticks', sound: 'jeep.ticks', cue: ahead('jeep.ticks', 1, 1), seconds: 1, tells: 'It turns off at the fork', event: 'jeep signal', reach: 'at your hand', deserves: 2 },
  { id: 'jeep.dead', sound: 'jeep.dead', cue: ahead('jeep.dead', 1, 1), seconds: 3, tells: 'It wants something', event: 'jeep dead', reach: 'at your hand', deserves: 3 },
  { id: 'jeep.starter', sound: 'jeep.starter', cue: ahead('jeep.starter', 1, 1), seconds: 3, tells: 'It turns over, and everything near hears it', event: 'jeep turns', reach: '45 m, to an animal', deserves: 3 },
  { id: 'jeep.coughs', sound: 'jeep.coughs', cue: ahead('jeep.coughs', 1, 1), seconds: 3, tells: 'Nearly', event: 'jeep coughs', reach: '45 m, to an animal', deserves: 3 },
  { id: 'jeep.catches', sound: 'jeep.catches', cue: ahead('jeep.catches', 1, 1), seconds: 3, tells: 'It runs', event: 'jeep catches', reach: '100 m, to an animal', deserves: 2 },
  { id: 'jeep.idles', sound: 'jeep.idles', cue: ahead('jeep.idles', 1, 1), seconds: 3, tells: 'It runs, and stands', event: 'every 1.4 s while it stands running', reach: '100 m, to an animal', deserves: 5 },
  { id: 'jeep.rolls', sound: 'jeep.rolls', cue: ahead('jeep.rolls', 1, 1), seconds: 3, tells: 'It goes slowly', event: 'every 1.1 s', reach: '100 m, to an animal', deserves: 5 },
  { id: 'jeep.drives', sound: 'jeep.drives', cue: ahead('jeep.drives', 1, 1), seconds: 3, tells: 'It goes', event: 'every 0.9 s', reach: '100 m, to an animal', deserves: 5 },
  { id: 'jeep.bites', sound: 'jeep.bites', cue: ahead('jeep.bites', 1, 2), seconds: 1, tells: 'It goes where I turn it', event: 'the wheel over at a pace', reach: 'under him, on that side', deserves: 3 },
  { id: 'jeep.wipes', sound: 'jeep.wipes', cue: ahead('jeep.wipes', 1, 1), seconds: 2, tells: 'He is alone with it', event: "the night's fourth car, as its motor catches (R418)", reach: 'at his hand', deserves: 5 },
  { id: 'jeep.verge', sound: 'jeep.verge', cue: ahead('jeep.verge', 1, 2), seconds: 2, tells: 'It is off the road on this side', event: 'the first jeep drawing to the verge', reach: 'under him, on that side', deserves: 3 },
  { id: 'jeep.horn', sound: 'jeep.horn', cue: ahead('jeep.horn', 1, 2), seconds: 1, tells: 'That was me, and everything has heard it', event: 'a click at the wheel', reach: '110 m, by what hunts', deserves: 4 },
  { id: 'jeep.brakes', sound: 'jeep.brakes', cue: ahead('jeep.brakes', 1, 1), seconds: 3, tells: 'Something is in the way', event: 'jeep brakes', reach: 'you, in it', deserves: 4 },
  { id: 'jeep.stops', sound: 'jeep.stops', cue: ahead('jeep.stops', 1, 1), seconds: 3, tells: 'It goes no farther', event: 'jeep stops', reach: 'you, in it', deserves: 2 },
  { id: 'jeep.cools', sound: 'jeep.cools', cue: ahead('jeep.cools', 1, 2), seconds: 3, tells: 'It is dead, and hot', event: 'every 1.7 s for half a minute', reach: 'near it', deserves: 5 },
  { id: 'jeep.struck', sound: 'jeep.struck', cue: ahead('jeep.struck', 1, 15), seconds: 3, tells: 'They are at it', event: 'jeep struck', reach: '60 m', deserves: 2 },
  { id: 'jeep.groans', sound: 'jeep.groans', cue: ahead('jeep.groans', 1, 1), seconds: 2, tells: 'It will not start, and that was heard', event: 'R430, jeep groans: the key of a flat one held on', reach: '45 m, to an animal', deserves: 2 },
  { id: 'jeep.sways', sound: 'jeep.sways', cue: ahead('jeep.sways', 0.8, 1), seconds: 1, tells: 'The door beside me stands open', event: 'R430, every 2.7 s in one that does not go, while something comes', reach: 'you, in it', deserves: 5 },
  { id: 'jeep.shuts', sound: 'jeep.shuts', cue: ahead('jeep.shuts', 1, 1), seconds: 1, tells: 'It is shut, and that was heard', event: 'R430, jeep shuts: E let go of on the way', reach: '13 m, to an animal', deserves: 3 },
  { id: 'jeep.clicks', sound: 'jeep.clicks', cue: ahead('jeep.clicks', 0.8, 1), seconds: 1, tells: 'It is shut, and nobody heard it', event: 'jeep clicks: E held till it is to', reach: 'you, in it', deserves: 4 },
  { id: 'jeep.grips', sound: 'jeep.grips', cue: ahead('jeep.grips', 0.7, 1), seconds: 1, tells: 'My hand is on the handle; held, it opens', event: 'jeep grips: E tapped with one at the glass', reach: 'you, in it', deserves: 5 },
  { id: 'jeep.mounts', sound: 'jeep.mounts', cue: ahead('jeep.mounts', 1, 2), seconds: 2, tells: 'It is up on the bonnet', event: 'jeep mounts', reach: '40 m', deserves: 2 },
  { id: 'jeep.treads', sound: 'jeep.treads', cue: ahead('jeep.treads', 0.8, 2), seconds: 1, tells: 'It stands there and shifts its feet', event: 'jeep treads', reach: '20 m', deserves: 4 },
  { id: 'jeep.springs', sound: 'jeep.springs', cue: ahead('jeep.springs', 0.9, 2), seconds: 2, tells: 'It has got down', event: 'jeep dismounts', reach: '20 m', deserves: 3 },
  { id: 'jeep.claws', sound: 'jeep.claws', cue: ahead('jeep.claws', 0.9, 1), seconds: 1, tells: 'It tries the door', event: 'jeep claws', reach: '20 m', deserves: 2 },
  { id: 'jeep.fogs', sound: 'jeep.fogs', cue: ahead('jeep.fogs', 0.9, 1), seconds: 1, tells: 'Its nose is at the glass', event: 'jeep fogs', reach: 'you, in it', deserves: 2 },
  { id: 'jeep.glass', sound: 'jeep.glass', cue: ahead('jeep.glass', 1, 15), seconds: 3, tells: 'One of its lamps is gone', event: 'jeep dark', reach: '60 m', deserves: 3 },
  // R294, what he built (docs/design/round-13/night-uses.md).
  { id: 'cable.horn', sound: 'cable.horn', cue: ahead('cable.horn', 1, 3), seconds: 3, tells: 'The gondola is about to move, and everything near knows it', event: 'cable horn (the lever is home)', reach: '80 m, to an animal', deserves: 2 },
  { id: 'cable.starts', sound: 'cable.starts', cue: ahead('cable.starts', 1, 4), seconds: 3, tells: 'The motor runs', event: 'cable starts, wakes', reach: '45 m, to an animal', deserves: 3 },
  { id: 'cable.stops', sound: 'cable.stops', cue: ahead('cable.stops', 0.9, 4), seconds: 3, tells: 'The motor has stopped', event: 'cable stops', reach: 'the deck', deserves: 4 },
  { id: 'cable.dies', sound: 'cable.dies', cue: mine('cable.dies'), seconds: 5, tells: 'It has died between two towers', event: 'cable dies', reach: 'you, in it', deserves: 2 },
  { id: 'cable.hum', sound: 'cable.hum', cue: ahead('cable.hum', 0.8, 2), seconds: 2, tells: 'It carries you', event: 'every 0.75 s while it runs (cableView.ts ownMoments)', reach: '45 m, to an animal', deserves: 5 },
  { id: 'cable.idles', sound: 'cable.idles', cue: ahead('cable.idles', 1, 3), seconds: 2, tells: 'It stands with its door open', event: 'every 0.75 s while it waits', reach: '26 m, to an animal', deserves: 5 },
  { id: 'cable.motor', sound: 'cable.motor', cue: ahead('cable.motor', 1, 6), seconds: 2, tells: 'The motor under the deck', event: 'every 0.75 s under a station', reach: 'the station', deserves: 4 },
  { id: 'cable.clunk', sound: 'cable.clunk', cue: ahead('cable.clunk', 0.8, 2), seconds: 2, tells: 'It has come to rest, or leaves', event: 'cable stands, goes', reach: 'the deck', deserves: 4 },
  { id: 'cable.mast', sound: 'cable.mast', cue: ahead('cable.mast', 1, 2), seconds: 3, tells: 'You go over a tower', event: 'cable mast', reach: 'you, in it', deserves: 4 },
  { id: 'cable.creak', sound: 'cable.creak', cue: ahead('cable.creak', 0.6, 3), seconds: 2, tells: 'A cabin hangs and swings', event: 'now and then within 24 m of one', reach: 'near it', deserves: 5 },
  { id: 'cable.rung', sound: 'cable.rung', cue: ahead('cable.rung', 0.6, 0.6), tells: 'A hand on a rung', event: 'cable rung', reach: 'at your hand', deserves: 5 },
  { id: 'cable.rain', sound: 'cable.rain', cue: ahead('cable.rain', 1, 1), seconds: 2, tells: 'A roof over your head', event: 'every 0.7 s in a cabin and on a deck', reach: 'you', deserves: 5 },
  { id: 'fountain.falls', sound: 'fountain.falls', cue: ahead('fountain.falls', 1, 4), seconds: 2, tells: 'Water that covers your steps', event: 'every 0.8 s within 26 m of one that runs', reach: 'near it', deserves: 5 },
  // R402, the high land's cable to its hall (src/core/view/liftView.ts).
  { id: 'lift.wheel', sound: 'lift.wheel', cue: ahead('lift.wheel', 1, 60), seconds: 4, tells: 'A cable hangs over there', event: 'every 9 s on the high land', reach: 'from its gate on', deserves: 3 },
  { id: 'lift.lets', sound: 'lift.lets', cue: ahead('lift.lets', 1, 1), seconds: 2, tells: 'The brake is off', event: 'the brake let go by hand', reach: 'at your hand', deserves: 3 },
  { id: 'lift.runs', sound: 'lift.runs', cue: ahead('lift.runs', 0.8, 3), seconds: 1, tells: 'It goes, and how fast', event: 'every 0.5 s as it runs', reach: 'over you', deserves: 4 },
  { id: 'lift.bites', sound: 'lift.bites', cue: ahead('lift.bites', 1, 1), seconds: 2, tells: 'It stops', event: 'he stands on the brake, and at the shaft', reach: 'far', deserves: 2 },
  { id: 'lift.hangs', sound: 'lift.hangs', cue: ahead('lift.hangs', 1, 3), seconds: 4, tells: 'It has run out, and hangs', event: 'in the dip', reach: 'far', deserves: 2 },
  { id: 'lift.leans', sound: 'lift.leans', cue: ahead('lift.leans', 1, 1), seconds: 3, tells: 'It is right under his feet', event: 'twice while it stands under him', reach: 'under you', deserves: 3 },
  { id: 'lift.knock', sound: 'lift.knock', cue: ahead('lift.knock', 1, 1), seconds: 2, tells: 'It has struck', event: 'three seconds and more after it growled', reach: 'under you', deserves: 1 },
  { id: 'lift.tooth', sound: 'lift.tooth', cue: ahead('lift.tooth', 1, 1), seconds: 1, tells: 'The crank has a tooth more, and all below heard it', event: 'as he winds', reach: '45 m, to a pair', deserves: 3 },
  { id: 'lift.lowers', sound: 'lift.lowers', cue: ahead('lift.lowers', 0.8, 3), seconds: 1, tells: 'He is let down', event: 'every 0.62 s in the shaft', reach: 'over you', deserves: 4 },
  { id: 'lift.lands', sound: 'lift.lands', cue: ahead('lift.lands', 1, 1), seconds: 2, tells: 'He is down', event: 'on the hall\'s floor', reach: 'the hall', deserves: 3 },
  { id: 'lift.thunder', sound: 'lift.thunder', cue: ahead('lift.thunder', 1, 40), seconds: 7, tells: 'That was lightning', event: 'half a second after it', reach: 'all of the area', deserves: 1 },
  // R326, his coaster at night (docs/design/round-13/coaster-night.md).
  { id: 'train.off', sound: 'train.off', cue: ahead('train.off', 1, 3), seconds: 3, tells: 'The brake has let go', event: 'coaster off', reach: 'far', deserves: 2 },
  { id: 'train.bell', sound: 'train.bell', cue: ahead('train.bell', 1, 5), seconds: 3, tells: 'The train is about to leave, as by day', event: 'every 1.25 s from the lever to the brake (trainView.ts coasterMoments)', reach: 'far', deserves: 2 },
  // R438, from its front seat.
  { id: 'train.sits', sound: 'train.sits', cue: ahead('train.sits', 1, 1), seconds: 2, tells: 'You sit in it, and the bar comes down', event: 'coaster sits', reach: 'you', deserves: 3 },
  { id: 'train.bar', sound: 'train.bar', cue: ahead('train.bar', 1, 1), seconds: 2, tells: 'The bar is shut over your knees', event: 'coaster bar', reach: 'you', deserves: 2 },
  { id: 'train.still', sound: 'train.still', cue: ahead('train.still', 1, 1), seconds: 2, tells: 'The chain has let go, at the top', event: 'before the largest fall; the world is gone for a second (engine.ts)', reach: 'you', deserves: 2 },
  { id: 'train.down', sound: 'train.down', cue: ahead('train.down', 1, 1), seconds: 4, tells: 'Down', event: 'after that second (seatView.ts seatMoments)', reach: 'you', deserves: 2 },
  { id: 'train.snaps', sound: 'train.snaps', cue: ahead('train.snaps', 1, 2), seconds: 1, tells: 'It has sprung at you and fallen short', event: 'coaster springs', reach: 'near', deserves: 3 },
  { id: 'train.chain', sound: 'train.chain', cue: ahead('train.chain', 1, 12), seconds: 2, tells: 'It is on the climb', event: 'every 0.62 s on a chain (trainView.ts coasterMoments)', reach: 'far', deserves: 3 },
  { id: 'train.rolls', sound: 'train.rolls', cue: ahead('train.rolls', 1, 12), seconds: 2, tells: 'Where it is now', event: 'every 0.55 s while it is out, louder the faster', reach: '58 m, to an animal; far, to you', deserves: 3 },
  { id: 'train.rush', sound: 'train.rush', cue: ahead('train.rush', 1, 10), seconds: 2, tells: 'It comes fast', event: 'every 0.7 s off a chain, louder the faster', reach: 'far', deserves: 3 },
  { id: 'train.falls', sound: 'train.falls', cue: ahead('train.falls', 1, 25), seconds: 4, tells: 'It has gone over a crest', event: 'coaster falls', reach: 'far', deserves: 2 },
  { id: 'train.brakes', sound: 'train.brakes', cue: ahead('train.brakes', 1, 15), seconds: 4, tells: 'It is home, and what followed it with it', event: 'coaster brakes', reach: 'far', deserves: 2 },
  { id: 'train.fills', sound: 'train.fills', cue: ahead('train.fills', 1, 6), seconds: 1, tells: 'Its brake has no air yet', event: 'every 0.5 s within 26 m of the station until it has', reach: 'the station', deserves: 4 },
  { id: 'train.ready', sound: 'train.ready', cue: ahead('train.ready', 0.8, 3), seconds: 2, tells: 'It can be let off again', event: 'coaster ready', reach: 'the station', deserves: 3 },
  { id: 'train.creaks', sound: 'train.creaks', cue: ahead('train.creaks', 0.8, 8), seconds: 2, tells: 'Tall timber stands over you', event: 'now and then within 22 m of a foot of it', reach: 'near it', deserves: 5 },
  // R351, his glass tunnel at night: a pane of it, blow by blow.
  { id: 'pane.struck', sound: 'pane.struck', cue: { ...ahead('pane.struck', 1, 2), count: 1 }, seconds: 2, tells: 'It is at the glass, and the glass has a star in it', event: 'pane struck', reach: 'near, and to what else is in the pen', deserves: 2 },
  { id: 'pane.gives', sound: 'pane.gives', cue: ahead('pane.gives', 1, 2), seconds: 3, tells: 'It will not hold another', event: 'pane gives: its second blow, and every 2.2 s after', reach: 'near', deserves: 1 },
  { id: 'pane.gone', sound: 'pane.gone', cue: ahead('pane.gone', 1, 2), seconds: 3, tells: 'It can come in now', event: 'pane gone', reach: 'far, to an animal', deserves: 1 },
  { id: 'train.wind', sound: 'train.wind', cue: ahead('train.wind', 1, 2), seconds: 3, tells: 'How high you are', event: 'every 1.3 s up on the climb', reach: 'you', deserves: 4 },
  { id: 'dart.pop', sound: 'dart.pop', cue: mine('dart.pop'), tells: 'A dart away', event: 'the dart gun fired (rule 5; not in the room lane yet)', reach: 'quieter than a shot', deserves: 2 },
  { id: 'dart.reload', sound: 'dart.reload', cue: mine('dart.reload'), seconds: 4, tells: 'Loading, slowly', event: 'the dart gun reloaded (rule 5; not in the room lane yet)', reach: 'at your hand', deserves: 4 },
  ...(['velociraptor', 'triceratops'] as const).flatMap((kind): Row[] => [
    { id: `animal.stumble:${kind}`, sound: 'animal.stumble', cue: ahead('animal.stumble', 1, 15), kind, tells: 'The dart took it: it is going down', event: 'a darted animal (rule 5; not in the room lane yet)', reach: 'where it stands', deserves: 3 },
    { id: `animal.slur:${kind}`, sound: 'animal.slur', cue: ahead('animal.slur', 1, 15), kind, seconds: 5, tells: 'It is drugged', event: 'a darted animal (rule 5; not in the room lane yet)', reach: 'where it stands', deserves: 3 },
    { id: `animal.overhead:${kind}`, sound: 'animal.overhead', cue: ahead('animal.overhead', ROOM_SOUND.overhead.volume, 8), kind, tells: 'Something walks up there, over you', event: 'the scene: below, an animal moving within ROOM_SOUND.overhead.metres', reach: `within ${ROOM_SOUND.overhead.metres} m`, deserves: 4 },
    { id: `hatch.rumble:${kind}`, sound: 'hatch.rumble', cue: ahead('hatch.rumble', 1, 2), kind, seconds: 6, tells: 'Something is waiting on the other side', event: 'the scene: below at a hatch, an animal standing over it (held; this row is five seconds of it)', reach: `within ${ROOM_SOUND.rumble.animalMetres} m of the hatch`, deserves: 2 },
  ]),
]

/**
 * A pack's warnings as the view repeats them while it shadows you (WARNING.packHissEverySeconds): each
 * drawn from the pack's repertoire by what stirred it, so the row is the ladder a player hears, not one dice roll.
 * Sound ten: since sound eight's rest (HISS_REST, one warning an animal a minute) the view's repeats reach you one
 * animal of the pack in turn, so the ladder is that many of the pack side by side, `ladderGapMetres` apart, each warning
 * once; from one animal the rest held all but the first, and the row measured a single dice roll (a huff, 38 rows over it).
 */
function ladder(stirred: 'found' | 'roused'): Timeline {
  const { animals, cues } = pack(stirred, AHEAD, NIGHT_PROOF.startSeconds)
  const scene: SoundScene = { kind: 'quiet', space: 'night', animals }
  return { seconds: NIGHT_PROOF.startSeconds + NIGHT_PROOF.ladder * WARNING.packHissEverySeconds + 1, slices: [{ t: 0, scene, listener: EAR }], cues }
}

/**
 * Round six (05 rule 6): a job by ear, as the rules sound it. You hold E at the lever for JOB.pullSeconds (the
 * scene's hold rising) and either let go at `letGoAt` seconds or pull it home: job.done, then the horn's blasts
 * JOB.callGapSeconds apart, one a pack, each pack (two raptors, on its own side of you) answering as it is
 * called. No packs: nothing after the clunk (sound eight). The night's bed is under it all.
 */
export function job(packs: number, letGoAt: number | null = null): Timeline {
  const box = { x: 0, z: -LEVER_METRES }
  const start = NIGHT_PROOF.startSeconds
  const pulled = start + JOB.pullSeconds
  const sides = NIGHT_PROOF.jobPacks.slice(0, packs)
  const far = NIGHT_PROOF.farAnimals.map(([x, z, kind]) => beast(x, z, kind))
  const pack = (k: number, called: boolean): HeardAnimal[] =>
    [0, 1].map((i) => beast(sides[k]![0] + i * 2, sides[k]![1] + i, 'velociraptor', { key: `actor:${k * 2 + i}`, voice: 0.2 + k * 0.3, ...(called ? { called: true, stirred: 'roused' as const } : {}) }))
  const night = (t: number, extra: Partial<Extract<SoundScene, { kind: 'night' }>>): Extract<SoundScene, { kind: 'night' }> => ({
    kind: 'night', player: { x: 0, z: 0 }, surface: 'paving', hunterMetres: Infinity, visitorCenter: null,
    animals: [...far, ...sides.flatMap((_, k) => pack(k, letGoAt === null && t >= pulled + k * JOB.callGapSeconds))], ...extra,
  })
  const step = 0.05
  const slices: Timeline['slices'][number][] = [{ t: 0, scene: night(0, { jobs: 0 }), listener: EAR }]
  const ends = letGoAt ?? pulled
  for (let t = start; t < ends - 1e-9; t += step) slices.push({ t, scene: night(t, { jobs: 0, hold: { at: box, share: (t - start) / JOB.pullSeconds } }), listener: EAR })
  slices.push({ t: ends, scene: night(ends, { jobs: letGoAt === null ? 1 : 0 }), listener: EAR })
  for (let k = 1; k < packs && letGoAt === null; k++) slices.push({ t: pulled + k * JOB.callGapSeconds, scene: night(pulled + k * JOB.callGapSeconds, { jobs: 1 }), listener: EAR })
  const at = v3(box.x, box.z)
  const cues: Timeline['cues'][number][] =
    letGoAt !== null
      ? []
      : [
          { t: pulled, cue: { sound: 'job.done', at, volume: 1, count: 1 } },
          ...sides.map((_, k) => ({ t: pulled + k * JOB.callGapSeconds, cue: { sound: 'job.horn' as const, at, volume: 1, count: 1, after: VOICES.jobHorn.afterSeconds } })),
        ]
  const seconds = letGoAt !== null ? letGoAt + 2 : pulled + Math.max(1, packs) * JOB.callGapSeconds + 1
  return { seconds, slices, cues }
}

/** Round six: the job rows, the tapes the horn's count is read back from (tools/sound/count.ts). */
const jobRows: readonly NightSound[] = [
  { id: 'job:letGo', sound: 'held', tells: 'Let go: the pull kept, stopped', event: 'the scene: a hold that stops short (holding null, no jobPulled)', reach: 'at the lever', deserves: 4, metres: LEVER_METRES, make: () => job(0, NIGHT_PROOF.startSeconds + JOB.pullSeconds / 2) },
  ...[0, 1, 2, 3].map((packs): NightSound => ({
    // One sound told by its count (tools/sound/count.ts), so the job rows are not compared with each other or the horn.
    id: `job:${packs}`, sound: 'job.horn', tells: packs === 0 ? 'Pulled home, and nothing is coming' : `Pulled home; ${packs === 1 ? 'one pack' : `${packs} packs`} called, each answering`,
    event: 'the scene: a 3 s hold; jobPulled; noise (relay) a blast', reach: `the horn calls packs within ${JOB.earshotMetres} m (JOB.earshotMetres)`, deserves: packs === 0 ? 3 : 2, metres: LEVER_METRES, make: () => job(packs),
  })),
]

/** The pack hunters' three sequences, one a row (GUARD_SCENE's). */
const SAVE_CLIPS = ['saveSide', 'saveShoulder', 'saveAhead'] as const

/**
 * Sound seven (05 rule 3): a man's scene as the view plays it (sounds.ts saveCues) for member `member`, a raptor or a
 * triceratops `animalMetres` ahead of you, his shot from the left. With `hurt`, your breath from 2 s before.
 */
export function saveScene(clip: (typeof SAVE_CLIPS)[number], kind: 'velociraptor' | 'triceratops'): Timeline {
  const at = { x: 0, z: -NIGHT_PROOF.saveAheadMetres }
  const striker = { x: 0.4, z: -NIGHT_PROOF.saveAheadMetres + 1.2 }
  const hit = 2
  // Sound eight: the scene is chosen as the view chooses it (guardSceneOf, actors' round twelve): from your right where a
  // side is open, the side sequence for an even roster place and the one ahead for an odd; past your shoulder only when
  // neither side is open.
  const behind = clip === 'saveShoulder'
  const open = NIGHT_PROOF.saveClearMetres
  const e = {
    kind: 'guardSaves' as const, member: (clip === 'saveAhead' ? 1 : 0) as MemberId, by: 0 as ActorId, at, from: behind ? ('behind' as const) : ('right' as const),
    shotFrom: behind ? { x: -1, z: NIGHT_PROOF.manMetres } : { x: NIGHT_PROOF.manMetres, z: 1 },
    clear: behind ? { left: 0, right: 0, ahead: open, behind: open } : { left: open, right: open, ahead: open, behind: open },
    downInSeconds: 2.2, sceneSeconds: 3.25, ...(kind === 'triceratops' ? { stunSeconds: 20 } : {}),
  }
  const scene = saveSceneOf(e, `animal.${kind}`)
  if (kind === 'velociraptor' && (scene.kind !== 'pack' || scene.clip !== clip)) throw new Error(`the view plays ${scene.kind === 'pack' ? scene.clip : scene.kind} for ${clip}`)
  const animal = beast(striker.x, striker.z, kind, { key: 'actor:0', voice: 0.5 })
  const night = (hurt?: number): SoundScene => ({ kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals: [animal], hunterMetres: 2, visitorCenter: null, solo: 'feeding', ...(hurt !== undefined ? { hurt } : {}) })
  return {
    seconds: hit + 5,
    slices: [{ t: 0, scene: night(10), listener: EAR }, { t: hit, scene: night(), listener: EAR }],
    cues: saveCues(e, striker, { at: { x: 0, z: 0 }, yaw: 0 }, `animal.${kind}`).map((cue) => ({ t: hit, cue })),
  }
}

/** Sound seven: a stunned animal `metres` behind you, from the hit to on its feet, the rules' clock running down. */
export function stunned(metres: number, kind: AnimalKind = 'triceratops'): Timeline {
  const total = GUARD_SCENE.stunSeconds + GUARD_SCENE.riseSeconds
  const slices: Timeline['slices'][number][] = []
  for (let t = 0; t <= total + 2; t += 0.25) {
    const left = total - t
    const animals = [beast(0, metres, kind, { key: 'actor:0', voice: 0.5, ...(left > 0 ? { stunned: left } : {}) })]
    slices.push({ t, scene: { kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals, hunterMetres: metres, visitorCenter: null, solo: 'feeding' }, listener: EAR })
  }
  return { seconds: total + 3, slices, cues: [{ t: 0, cue: { sound: 'animal.fall', at: v3(0, metres), volume: 1, after: GUARD_SCENE.windUp + GUARD_SCENE.beats.saveApex.down } }] }
}

/**
 * Sound eight, R152: the way out over the shelter `metres` off to your left, from the door's opening, alone. Sound ten:
 * flying in on the line the screen chooses from where you stand and face (flight.ts approachFrom): it starts
 * HELI_FLIGHT.aside off your look on your right, the side away from the pad.
 */
function wayOut(metres: number, seconds: number): Timeline {
  const scene: SoundScene = { kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals: [], hunterMetres: Infinity, visitorCenter: null, solo: 'feeding', wayOut: { pad: { x: -metres, y: 0, z: 0 }, landed: 0 } }
  return { seconds, slices: [{ t: 0, scene, listener: EAR }], cues: [] }
}

/**
 * Sound nine, step 3: a striker `metres` ahead heard coming, then gone as it strikes. Its strike is its own row. Sound
 * ten: the scene's `coming` rising over the whole of its lead (COMING_SOUND.leadSeconds) to the strike.
 */
export function comingScene(kind: AnimalKind, metres: number): Timeline {
  const lead = COMING_SOUND.leadSeconds
  const strikeAt = NIGHT_PROOF.startSeconds + lead
  const scene = (coming?: number): SoundScene => ({ kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals: [beast(0, -metres, kind, { key: 'actor:0', voice: 0.5, ...(coming !== undefined ? { coming } : {}) })], hunterMetres: metres, visitorCenter: null, solo: 'feeding' })
  const slices: Timeline['slices'][number][] = [{ t: 0, scene: scene(), listener: EAR }]
  for (let t = NIGHT_PROOF.startSeconds; t < strikeAt; t += 0.05) slices.push({ t, scene: scene(Math.min(1, (t - NIGHT_PROOF.startSeconds + 0.05) / lead)), listener: EAR })
  slices.push({ t: strikeAt, scene: scene(), listener: EAR })
  return { seconds: strikeAt + 1, slices, cues: [] }
}

/**
 * Sound fifteen (GROWL): the rules' growl from an animal `metres` off at `x`, `z` (behind is +z), held and rising over its
 * `lead` to the bite, which ends it. Alone (`solo: 'feeding'`: no bed).
 */
export function growlScene(kind: AnimalKind, x: number, z: number, lead: number): Timeline {
  const t0 = NIGHT_PROOF.startSeconds
  const animal = beast(x, z, kind, { key: 'actor:0', voice: 0.5, stirred: 'found' })
  const scene = (animals: HeardAnimal[]): SoundScene => ({ kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals, hunterMetres: Math.hypot(x, z), visitorCenter: null, solo: 'feeding' })
  const slices: Timeline['slices'][number][] = []
  for (let t = 0; t < t0 + lead; t += 0.05) slices.push({ t, scene: scene([animal]), listener: EAR })
  slices.push({ t: t0 + lead, scene: scene([]), listener: EAR })
  return { seconds: t0 + lead + 1, slices, cues: [{ t: t0, cue: { sound: 'animal.growl', at: { x, y: 0, z }, volume: 1, lead } }] }
}

/**
 * Sound sixteen (RAIN): the night's whole bed in the storm's rain, and over it at `x, z` a growl with its lead, or a call;
 * against `bed:rain`, the growl and the call must carry through it (09 section 6) by EARS.aboveDb.
 */
export function inRain(what: 'growl' | 'call' | null, x: number, z: number, kind: AnimalKind = 'velociraptor'): Timeline {
  const t0 = NIGHT_PROOF.startSeconds
  const far = NIGHT_PROOF.farAnimals.map(([fx, fz, k]) => beast(fx, fz, k))
  const animal = beast(x, z, kind, { key: 'actor:0', voice: 0.5, stirred: 'found' })
  const scene = (here: HeardAnimal[]): SoundScene => ({ kind: 'night', rain: true, player: { x: 0, z: 0 }, surface: 'grass', animals: [...far, ...here], hunterMetres: here.length ? Math.hypot(x, z) : Infinity, visitorCenter: null })
  if (what === null) return { seconds: NIGHT_PROOF.bedSeconds, slices: [{ t: 0, scene: scene([]), listener: EAR }], cues: [] }
  const lead = 2
  const slices: Timeline['slices'][number][] = []
  for (let t = 0; t < t0 + lead; t += 0.05) slices.push({ t, scene: scene([animal]), listener: EAR })
  slices.push({ t: t0 + lead, scene: scene([]), listener: EAR })
  const cue: SoundCue = what === 'growl' ? { sound: 'animal.growl', at: v3(x, z), volume: 1, lead } : { sound: 'animal.call', at: v3(x, z), volume: 1 }
  return { seconds: t0 + lead + 1, slices, cues: [{ t: t0, cue }] }
}

/** Sound fifteen (PROWL): an animal awake to you `metres` to your left for `seconds`, heard prowling (its first after PROWL.quietSeconds). */
export function prowlScene(kind: AnimalKind, metres: number, seconds: number): Timeline {
  const scene: SoundScene = { kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals: [beast(-metres, 0, kind, { key: 'actor:0', voice: 0.5, stirred: 'found' })], hunterMetres: metres, visitorCenter: null, solo: 'feeding' }
  return { seconds, slices: Array.from({ length: Math.ceil(seconds / 0.1) }, (_, i) => ({ t: i * 0.1, scene, listener: EAR })), cues: [] }
}

/** Sound seven: your breath while hurt, `seconds` in, alone (the night's bed is its own row). */
function hurtBreath(from: number, seconds: number): Timeline {
  const t = bed(null, seconds)
  const scene = { ...t.slices[0]!.scene, solo: 'feeding', hurt: from } as SoundScene
  const slices = Array.from({ length: Math.ceil(seconds / 0.5) }, (_, i) => ({ t: i * 0.5, scene: { ...scene, hurt: from + i * 0.5 } as SoundScene, listener: EAR }))
  return { ...t, slices }
}

/** R224: a run to its end and the breath got back: `left` seconds of it at the start, the run key held to `runs` seconds in. With `growls`, a raptor 9 m behind growls from `growls` seconds in. */
function breathRun(left: number, runs: number, seconds: number, growls?: number): Timeline {
  const animals = growls === undefined ? [] : [beast(0, 9, 'velociraptor', { key: 'actor:0', voice: 0.5, stirred: 'found' })]
  let sprintLeft = left
  let winded = false
  const slices = Array.from({ length: Math.ceil(seconds * 30) }, (_, i) => {
    const t = i / 30
    sprintLeft = t < runs && !winded ? Math.max(0, sprintLeft - 1 / 30) : sprintLeft + 1 / 30
    winded = winded ? sprintLeft < PLAYER.secondWindSeconds : sprintLeft <= 0
    const breathing = breathingOf({ tick: tickOf(i), player: { sprintLeft, ...(winded ? { winded } : {}) } })
    const scene: SoundScene = { kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals, hunterMetres: Infinity, visitorCenter: null, solo: 'feeding', ...(breathing ? { breathing } : {}) }
    return { t, scene, listener: EAR }
  })
  return { seconds, slices, cues: growls === undefined ? [] : [{ t: growls, cue: { sound: 'animal.growl', at: v3(0, 9), volume: 1, lead: 2 } }] }
}

/** Sounds the engine hears from the scene, not a cue: held while the scene holds them; and a pack's warnings, a run of them. */
const heldRows: readonly NightSound[] = [
  // Sound fifteen (R177 (1), R182 (2)): the growl every bite comes after, unseen 9 m behind you (2 s), and in biting reach 6 m ahead (1 s).
  { id: 'animal.growl:velociraptor@9m-behind', sound: 'held', tells: 'It is behind you and will bite in two seconds', event: "the rules' growl (tell, R182 (1)), out of your view", reach: 'from where it stands, to its bite', deserves: 1, metres: -9, make: () => growlScene('velociraptor', 0, 9, 2) },
  { id: 'animal.growl:velociraptor@9m-ahead', sound: 'held', tells: 'It is in front of you and will bite in two seconds', event: "the rules' growl (tell), ahead: the mirror of the one behind", reach: 'from where it stands, to its bite', deserves: 1, metres: 9, make: () => growlScene('velociraptor', 0, -9, 2) },
  { id: 'animal.growl:velociraptor@9m-behind-left', sound: 'held', tells: 'It is behind you on your left', event: "the rules' growl, behind and to the left (45 degrees)", reach: 'from where it stands, to its bite', deserves: 1, metres: -9, make: () => growlScene('velociraptor', -6.4, 6.4, 2) },
  { id: 'animal.growl:velociraptor@9m-ahead-left', sound: 'held', tells: 'It is ahead of you on your left', event: "the rules' growl, ahead and to the left (45 degrees): the mirror of the one behind-left", reach: 'from where it stands, to its bite', deserves: 1, metres: 9, make: () => growlScene('velociraptor', -6.4, -6.4, 2) },
  { id: 'animal.growl:velociraptor@6m', sound: 'held', tells: 'It can bite you, and will in a second', event: "the rules' growl, in your view, in biting reach (GROWL.reachMetres)", reach: 'from where it stands, to its bite', deserves: 1, metres: 6, make: () => growlScene('velociraptor', 0, -6, 1) },
  { id: 'animal.growl:tyrannosaurus@12m-behind', sound: 'held', tells: 'Something huge is behind you and will strike', event: "the rules' growl, the big one out of your view", reach: 'from where it stands, to its bite', deserves: 1, metres: -12, make: () => growlScene('tyrannosaurus', 0, 12, 2) },
  { id: 'animal.prowl:velociraptor@10m', sound: 'held', tells: 'Something awake to you is prowling there', event: 'the scene: an animal awake to you within EARS.nearMetres (PROWL)', reach: 'within 18 m', deserves: 2, metres: 10, make: () => prowlScene('velociraptor', 10, 8) },
  // R224: your breath in the last seconds of a run, and spent; and spent with a growl over it, which it must not mask.
  { id: 'breath.short', sound: 'held', tells: 'I cannot run much longer', event: 'the scene: a run with under BREATH_LEFT.short seconds left', reach: 'you', deserves: 4, metres: 0, make: () => breathRun(2, 1.9, 1.9) },
  { id: 'breath.spent', sound: 'held', tells: 'I am out of breath: I cannot run', event: 'the scene: PlayerState.winded', reach: 'you, until PLAYER.secondWindSeconds are back', deserves: 3, metres: 0, make: () => breathRun(0.1, 5, 2.4) },
  { id: 'breath.spent+growl', sound: 'held', tells: 'It is behind me and will bite, and I cannot run', event: 'the scene, with the rules\' growl', reach: 'you; and 9 m behind', deserves: 1, metres: -9, make: () => breathRun(0.1, 5, 2.4, 0.4) },
  // Held under the night on purpose (HURT.breath: the blow says it first, at 1); every animal's cue is to be heard over it.
  { id: 'player.hurt:breath', sound: 'held', tells: 'You are hurt, still: the next one kills (your breath, and your heart pounding on the blood\'s pulse)', event: 'the scene: hurt (BreachState.hurt)', reach: 'you, until you mend', deserves: 4, metres: 0, make: () => hurtBreath(5, NIGHT_PROOF.hurtSeconds) },
  ...(([['saveSide', 'velociraptor'], ['saveShoulder', 'velociraptor'], ['saveAhead', 'velociraptor'], ['saveSide', 'triceratops']] as const).map(([clip, kind]): NightSound => ({
    id: `save:${kind === 'triceratops' ? 'large' : clip}:${kind}`, sound: 'held', tells: kind === 'triceratops' ? 'One of yours saved you; it is down, not dead' : 'One of yours saved you, and died with it',
    event: 'guardSaves', reach: 'in front of you', deserves: 1, metres: NIGHT_PROOF.saveAheadMetres, make: () => saveScene(clip, kind),
  }))),
  ...NIGHT_PROOF.stunBehindMetres.map((metres): NightSound => ({
    id: `stun:triceratops@${metres}m`, sound: 'held', tells: 'It is down, breathing; then getting up', event: 'the scene: a stunned animal (Actor.mode stunned, its timer)', reach: `${metres} m behind you`, deserves: 2, metres, make: () => stunned(metres),
  })),
  ...NIGHT_PROOF.coming.map(([kind, metres]): NightSound => ({
    id: `animal.coming:${kind}@${metres}m`, sound: 'held', tells: 'It is coming at you: it strikes now', event: 'the scene: a striker in your frame, coming (Actor.framed, OpeningState.raptorFramed; R139)', reach: `${metres} m ahead`, deserves: 1, metres, make: () => comingScene(kind, metres),
  })),
  ...NIGHT_PROOF.wayOutMetres.map((metres): NightSound => ({
    id: `way.out@${metres}m`, sound: 'held', tells: 'The way out is there, and it is coming', event: 'the scene: every door relay on (sound eight, R152)', reach: `the shelter, ${metres} m off`, deserves: 2, metres, make: () => wayOut(metres, NIGHT_PROOF.wayOutSeconds),
  })),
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
  // Sound eleven: a hurt animal going away behind you, on the drawn limp (gait.ts, LIMP_GAIT).
  {
    id: 'animal.limp:triceratops', sound: 'held', tells: 'Something heavy and hurt is walking away behind you', event: 'the scene: a damaged large animal walking (Actor.damaged; the view draws its limp)', reach: `behind you, from ${NIGHT_PROOF.limp.fromMetres} m, going`, deserves: 4, metres: NIGHT_PROOF.limp.fromMetres,
    make: () => limpAway('triceratops', LARGE.wanderSpeed, NIGHT_PROOF.limp.walkSeconds),
  },
  {
    id: 'animal.limp:velociraptor:run', sound: 'held', tells: 'A hunter you hurt is running away behind you', event: "the scene: a wounded pack hunter running (the second fight's packRuns; Actor.damaged)", reach: `behind you, from ${NIGHT_PROOF.limp.fromMetres} m, going`, deserves: 3, metres: NIGHT_PROOF.limp.fromMetres,
    make: () => limpAway('velociraptor', SPECIES.velociraptor.breach.speedWorld * SAVE.damagedPace, NIGHT_PROOF.limp.runSeconds),
  },
  // Sound eleven, the second fight (lane/pack, behind the test door's &fight=wound).
  {
    id: 'pack.follow:3', sound: 'held', tells: 'Three of them keep with you, out there, and are not coming', event: "the scene: followers (the second fight's packFollows; Actor.turned.phase 'keep')", reach: `behind you and to the sides, ${NIGHT_PROOF.followers.map((f) => f[2]).join(', ')} m`, deserves: 4, metres: NIGHT_PROOF.followers[0]![2],
    make: () => followers(NIGHT_PROOF.followSeconds),
  },
  // Sound twelve, step 2 (sound eleven's finding: "Behind and in front sound alike to an ear"): one follower 16 m straight
  // ahead and one 16 m straight behind, the same chuckles, so the table says whether behind is told from ahead.
  ...(['ahead', 'behind'] as const).map((side) => ({
    id: `pack.follow@${NIGHT_PROOF.followers[0]![2]}m:${side}`, sound: 'held' as const, tells: `One of them keeps with you, ${side === 'ahead' ? 'in front' : 'behind you'}`, event: "the scene: one follower (Actor.turned.phase 'keep')", reach: `${NIGHT_PROOF.followers[0]![2]} m ${side}`, deserves: 4 as const, metres: NIGHT_PROOF.followers[0]![2],
    make: () => oneFollower(side === 'ahead' ? -NIGHT_PROOF.followers[0]![2] : NIGHT_PROOF.followers[0]![2], NIGHT_PROOF.behindSeconds),
  })),
  {
    id: 'pack.rise:2', sound: 'pack.rise', tells: 'They are coming in now', event: "packRises (the rifle empty or you hurt; the hiss of attention 'warning' answers it)", reach: 'where each follower stands', deserves: 2, metres: NIGHT_PROOF.followers[0]![2],
    make: () => {
      const [a, b] = NIGHT_PROOF.followers
      const animals = [beast(a![0], a![1], 'velociraptor', { key: 'actor:1', voice: 0.3 }), beast(b![0], b![1], 'velociraptor', { key: 'actor:2', voice: 0.3 })]
      const scene: SoundScene = { kind: 'quiet', space: 'night', animals }
      return { seconds: NIGHT_PROOF.seconds, slices: [{ t: 0, scene, listener: EAR }], cues: animals.map((x, i) => ({ t: NIGHT_PROOF.startSeconds + i * 0.15, cue: { sound: 'pack.rise' as const, at: v3(x.at.x, x.at.z), volume: 1 } })) }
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

/** Sound eleven, the second fight: the followers of NIGHT_PROOF.followers ([x, z, metres]) keeping their distance for `seconds`. */
function followers(seconds: number): Timeline {
  const animals = NIGHT_PROOF.followers.map(([x, z], i) => beast(x, z, 'velociraptor', { key: `actor:${i + 1}`, voice: 0.3, following: true }))
  const scene: SoundScene = { kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals, hunterMetres: Infinity, visitorCenter: null, solo: 'feeding' }
  return { seconds, slices: [{ t: 0, scene, listener: EAR }], cues: [] }
}

/** Sound twelve: one follower straight ahead (z < 0) or behind (z > 0) for `seconds`, its first chuckle at once. */
function oneFollower(z: number, seconds: number): Timeline {
  const scene: SoundScene = { kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals: [beast(0, z, 'velociraptor', { key: 'actor:1', voice: 0.3, following: true })], hunterMetres: Infinity, visitorCenter: null, solo: 'feeding' }
  return { seconds, slices: [{ t: 0, scene, listener: EAR }], cues: [{ t: NIGHT_PROOF.startSeconds, cue: { sound: 'pack.follow', at: v3(0, z), volume: 1 } }] }
}

/** Sound eleven: a hurt animal of `kind` going away behind you at `pace` m/s for `seconds`, from NIGHT_PROOF.limp.fromMetres, a little to your right. */
function limpAway(kind: AnimalKind, pace: number, seconds: number): Timeline {
  const L = NIGHT_PROOF.limp
  const slices = Array.from({ length: Math.ceil(seconds / L.sliceSeconds) }, (_, i) => {
    const t = i * L.sliceSeconds
    const scene: SoundScene = { kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals: [beast(L.sideMetres, L.fromMetres + pace * t, kind, { key: 'actor:0', voice: 0.5, limping: true })], hunterMetres: Infinity, visitorCenter: null, solo: 'feeding' }
    return { t, scene, listener: EAR }
  })
  return { seconds, slices, cues: [] }
}

/** The siren at the last socket from the shelter, and 2 s in the big one's call 10 s off: is the call heard through it? */
function sirenAndCall(kind: AnimalKind, call: boolean, siren: boolean): Timeline {
  const big = NIGHT_PROOF.bigSeconds[0] * BIG_CALL.metresPerSecond
  const scene: SoundScene = { kind: 'quiet', space: 'night', animals: [beast(-big, 0, kind)] }
  const cues = [
    ...(siren ? [{ t: NIGHT_PROOF.startSeconds, cue: ahead('night.siren', 1, NIGHT_PROOF.sirenMetres) }] : []),
    ...(call ? [{ t: NIGHT_PROOF.callUnderSirenSeconds, cue: { sound: 'big.call' as const, at: v3(-big, 0), volume: 1 } }] : []),
  ]
  return { seconds: 8, slices: [{ t: 0, scene, listener: EAR }], cues }
}

/**
 * A pack's warnings `metres` off over the night's whole bed (step 4: the floor must let a hiss at 24 m
 * through), or the same bed with the pack there and silent.
 */
/** Sound ten: the ladder's pack `metres` ahead, side by side, and its warnings from `start`, one animal in turn. */
function pack(stirred: 'found' | 'roused', metres: number, start: number): { animals: HeardAnimal[]; cues: { t: number; cue: SoundCue }[] } {
  const n = NIGHT_PROOF.ladder
  const xOf = (k: number): number => (k - (n - 1) / 2) * NIGHT_PROOF.ladderGapMetres
  const animals = Array.from({ length: n }, (_, k) => beast(xOf(k), -metres, 'velociraptor', { key: `actor:${k}`, voice: 0.5, stirred }))
  const cues = Array.from({ length: n }, (_, k) => ({ t: start + k * WARNING.packHissEverySeconds, cue: { sound: 'animal.hiss' as const, at: v3(xOf(k), -metres), volume: WARNING.hissVolume } }))
  return { animals, cues }
}

function overTheFloor(metres: number, warns: boolean): Timeline {
  const far = NIGHT_PROOF.farAnimals.map(([x, z, kind]) => beast(x, z, kind))
  const { animals, cues: warnings } = pack('found', metres, NIGHT_PROOF.startSeconds + NIGHT_PROOF.marginAfterSeconds)
  const scene: SoundScene = { kind: 'night', player: { x: 0, z: 0 }, surface: 'grass', animals: [...far, ...animals], hunterMetres: metres, visitorCenter: null }
  const cues = warns ? warnings : []
  return { seconds: NIGHT_PROOF.marginAfterSeconds + NIGHT_PROOF.ladder * WARNING.packHissEverySeconds + 1, slices: [{ t: 0, scene, listener: EAR }], cues }
}

const together: readonly NightSound[] = [
  ...([true, false] as const).map((warns): NightSound => ({
    id: `margin:${warns ? 'hiss' : 'bed'}-${NIGHT_PROOF.marginMetres}m`, sound: 'mask', tells: warns ? 'A pack that has seen you, over the night' : 'The night with that pack silent', event: 'attention (warning)', reach: SIGHT, deserves: 2, metres: NIGHT_PROOF.marginMetres,
    make: () => overTheFloor(NIGHT_PROOF.marginMetres, warns),
  })),
  ...(['siren+call', 'siren-alone', 'call-alone'] as const).map((what): NightSound => ({
    id: `mask:${what}:triceratops`, sound: 'mask', tells: 'The big one calling through the siren', event: '05: lastSocket and the big one at the shelter', reach: 'the siren at the shelter, the call 10 s off', deserves: 1, metres: NIGHT_PROOF.sirenMetres,
    make: () => sirenAndCall('triceratops', what !== 'siren-alone', what !== 'call-alone'),
  })),
]

/** The night's own bed, the floor every sound is heard over. */
const bedRows: readonly NightSound[] = [
  { id: 'bed:night', sound: 'bed', tells: 'The night, nothing happening', event: 'outside at night', reach: 'everywhere', deserves: 5, metres: 0, make: () => bed(null, NIGHT_PROOF.bedSeconds) },
  // Sound sixteen (RAIN, behind its switch until the storm night exists): the rain, and the growl and the call through it.
  { id: 'bed:rain', sound: 'bed', tells: 'The night, raining', event: 'the storm night (RAIN.on; none yet)', reach: 'everywhere', deserves: 5, metres: 0, make: () => inRain(null, 0, 0) },
  { id: 'rain:animal.growl:velociraptor@9m-behind', sound: 'mask', tells: 'It is behind you, through the rain', event: "the rules' growl in the storm's rain", reach: 'from where it stands, to its bite', deserves: 1, metres: -9, make: () => inRain('growl', 0, 9) },
  { id: 'rain:animal.growl:velociraptor@9m-ahead', sound: 'mask', tells: 'It is in front of you, through the rain', event: "the rules' growl in the storm's rain", reach: 'from where it stands, to its bite', deserves: 1, metres: 9, make: () => inRain('growl', 0, -9) },
  { id: 'rain:animal.call:velociraptor@30m', sound: 'mask', tells: 'One calls out there, through the rain', event: 'a call in the storm (08: the call carries)', reach: 'far', deserves: 3, metres: 30, make: () => inRain('call', -30, -5) },
  ...(['floor', 'wind', 'insects', 'calls'] as const).map((part): NightSound => ({ id: `bed:${part}`, sound: 'bed', tells: `The night's ${part}`, event: 'outside at night', reach: 'everywhere', deserves: 5, metres: 0, make: () => bed(part, NIGHT_PROOF.bedSeconds) })),
]

export const NIGHT_SOUNDS: readonly NightSound[] = [
  ...cueRows.map(({ cue, kind, seconds, animal, ...row }): NightSound => ({ ...row, metres: cue.at ? -cue.at.z : 0, make: () => one(cue, kind ?? null, seconds, animal) })),
  ...heldRows,
  ...jobRows,
  ...together,
  ...bedRows,
]
