/** Unit `shell`. Which sounds the events of one advance start. */
import { HEIGHTS } from '../data/ground.ts'
import type { RoundEnds, RoundIn } from '../../contract/breach.ts'
import { GATE_WARNS, MAP_LIE } from '../data/mapNight.ts'
import { TOWN_END } from '../data/townEnd.ts'
import type { WayIn } from '../data/waysIn.ts'
import { ROUND_SOUND } from '../data/roundSound.ts'
import { HALL_SOUND } from '../data/hallSound.ts'
import { BEHIND, HIS_CARD } from '../data/silences.ts'
import { PROWL_VOICES } from '../data/prowl.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { ShutKind } from '../../contract/ownHands.ts'
import type { ProwlEvent } from '../../contract/prowl.ts'
import type { ActorId, PackId, RelayId, SiteCell } from '../../contract/ids.ts'
import type { GuardScene, SoundCue, SoundName, Vec3 } from '../../contract/view.ts'
import { GUARD_SCENE, WARNING } from '../data/look.ts'
import { guardDown, guardSceneOf } from '../guardScene.ts'
import { hypot } from '../geom/exactMath.ts'
import { right } from '../geom/vec2.ts'
import { BUMP, HURT, PACK_HEARD, PACK_RISE, SAVE_SOUND, TOWN_GATE_SOUND, VOICES, WINDUP } from '../data/sound.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { ROOM, ROOM_MOVES } from '../data/room.ts'
import { TERMINAL } from '../data/terminal.ts'
import { cableCues } from './cableView.ts'
import { jeepCues } from './jeepView.ts'
import { paneCues } from './glassNightView.ts'
import { coasterCues } from './trainView.ts'
import { cue } from './daySounds.ts'
import { wayOf } from '../breach/taken.ts'
import { WAKE } from '../data/breach.ts'
import { PACKS, SPECIES } from '../data/species.ts'
import { SPEECH, secondsOf } from '../data/speech.ts'
import { TAKEN, TAKEN_HEARD } from '../data/taken.ts'
import type { Spot, Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'

/** One over him at an iron grate growls down at him, and comes to nothing: so many seconds of it. */
const GROWLS_DOWN = 1.6

const ground = (p: Vec2): Vec3 => ({ x: p.x, y: 0, z: p.z })
/** A round going in where it ends, and through leaves on its way, behind the bang and later the farther off (ROUND_SOUND). */
const goesIn = (ends: RoundEnds | undefined): SoundCue[] => {
  if (ends === undefined) return []
  const heard = (what: RoundIn | 'leaves', at: Vec3): SoundCue => ({ ...cue(`round.${what}`, at), after: ROUND_SOUND.afterSeconds + hypot(at.x - ends.from.x, at.y - ends.from.y, at.z - ends.from.z) / ROUND_SOUND.metresASecond })
  return [...(ends.leaves === undefined ? [] : [heard('leaves', ends.leaves)]), ...(ends.in === null ? [] : [heard(ends.in, ends.at)])]
}
const atCell = (cell: SiteCell): Vec3 => ground(cellCentreWorld(cell, CELL_WORLD_METRES))

/** R232: the voice of each thing a prowling pair does (src/game/sound/prowlVoices.ts). */
const PROWL_SOUNDS: Readonly<Record<ProwlEvent['what'], SoundName>> = {
  contact: 'animal.contact', huh: 'animal.huh', sniff: 'animal.sniff', letsGo: 'animal.snort', searches: 'animal.seek', casts: 'animal.seek', lost: 'animal.seek', bark: 'animal.bark', givesUp: 'animal.longCall', calls: 'animal.summons', lies: 'animal.lies',
}
/** One pair's voice: late in the night a "huh" and a bark are shorter (R372). */
const prowlSound = (e: Pick<ProwlEvent, 'what' | 'short'>): SoundName => (e.short !== true ? PROWL_SOUNDS[e.what] : e.what === 'huh' ? 'animal.huhShort' : e.what === 'bark' ? 'animal.barkOnce' : PROWL_SOUNDS[e.what])

/**
 * What the breach's cues need from its state: where an animal or a pack is, and whether you carry a
 * rifle (R80, R81). Without it (the builder, the cards) those cues play without a place.
 */
export interface BreachHearing {
  readonly actorAt: (id: ActorId) => Vec2 | null
  readonly packAt: (pack: PackId) => Vec2 | null
  readonly armed: boolean
  /** R402: whether an area's own way down has its mouth or its hall's end there, and which it is. */
  readonly ownWayAt?: (at: Vec2) => WayIn | null
  /** R87: where a relay's box stands, so its horn is heard from there. */
  readonly relayAt?: (id: RelayId) => Vec2 | null
  /**
   * Round fourteen (stranger J: "I heard station.save each time I passed a spot by the H, and never saw a station
   * there"): the strongpoint while its door is barred. A save on its step (R90) opens no door and is no station.
   */
  readonly barredStep?: SiteCell
  /** Sound eight: the striker's asset (`animal.<species>`), so a man's scene is chosen as the view's is (asked of the view). */
  readonly assetOf?: (by: ActorId | 'headline') => string | undefined
  /** Sound fifteen: the rounds left in the gun in hand after this tick (BreachState.rounds), so the pistol's last is heard. */
  readonly rounds?: number
  /** Sound sixteen: where the big one stands (BreachState.headline), so a round in it is heard from it, not from where the round ended. */
  readonly headlineAt?: Vec2
  /** Branch home/room-art: you are under the ground, and what walks over it is heard through the earth. */
  readonly below?: true
  /** 2026-12-23: the foot of a drop you walk within a step of (src/core/land/ground.ts brinkBy): stones your boots loosen go over it. */
  readonly brink?: Spot
}

/**
 * Sound eight: the roll call's lines as the level words them (src/level/generate.ts rollCallLines): a man with you, and
 * one taken or not answering. Injured men are not on the island and are not called. Until the event carries the counts
 * (asked of gameplay), sound.test.ts holds these to a generated level's lines.
 */
export const ROLL_CALL = { answered: /, with you[.,]/, silent: /, (no answer|taken in [^.]*)\.$/ } as const

/** R369: what is shut answers the hand as what it is (src/core/breach/shutThings.ts). */
const SHUT_SOUNDS = {
  gate: 'step.bump.gate', back: 'relay.already', front: 'door.barred', roomDoor: 'door.barred', cupboard: 'aid.lid', gunRack: 'gate.clack', car: 'door.barred', crate: 'aid.lid', kiosk: 'gate.clack', cage: 'gate.clack', machine: 'station.dead', bars: 'step.bump.gate',
} as const satisfies Record<ShutKind, SoundName>

/** lane/no-screen (R238): what each of the hands' doings sounds like, with the revolver and with the rifle. */
const HANDS_CUE: Readonly<Record<Extract<GameEvent, { kind: 'hands' }>['did'], readonly [SoundName, SoundName]>> = {
  cock: ['revolver.cock', 'revolver.cock'],
  open: ['revolver.open', 'magazine.out'],
  shut: ['revolver.shut', 'magazine.in'],
  eased: ['revolver.eased', 'magazine.eased'],
  cases: ['revolver.cases', 'revolver.cases'],
  round: ['revolver.round', 'revolver.round'],
  turn: ['revolver.turn', 'revolver.turn'],
  stick: ['lever.stick', 'lever.stick'],
  give: ['lever.give', 'lever.give'],
}

/** The cues one event starts; most start one, some none. */
function cuesOf(event: GameEvent, hearing: BreachHearing | null): SoundCue[] {
  const where = (p: Vec2 | null | undefined): Vec3 | null => (p ? ground(p) : null)
  switch (event.kind) {
    // the builder
    // Something built: a click and a set-down (sound lane); the till is for money coming in.
    case 'placed':
      return [cue('ui.place')]
    case 'removed':
      return [cue('ui.click')]
    // R39: a day begun in a seat that watches a pen is a risk the rules record as the day starts; it is
    // not a refusal, and the player did nothing to hear (the refusal's buzz came with every day's chime:
    // proof, 2026-12-18 04:56Z; sound lane).
    case 'riskTaken':
    // R266: what you say to yourself, which is speech.ts's.
    case 'firstTime':
      return []
    // operations
    case 'siren':
      return [cue('park.siren')]
    case 'dispatched':
      return [cue('radio.chatter')]
    case 'arrived':
      return [cue('radio.chatter', null, 0.6)]
    case 'guestsHurt':
      return [cue('park.crowd'), cue('member.shout', null, 0.6)]
    case 'resolved':
      return [cue(event.rounds === 'lethal' ? 'rifle.shot' : 'radio.chatter', null, 0.6)]
    case 'keepersCaught':
      return []
    case 'memberInjured':
      return [cue('member.shout')]
    // The tannoy's chime opens the park for the day (heard broken once at night), and the crowd comes in.
    case 'dayStarted':
      return [cue('park.chime'), cue('park.crowd', null, 0.5)]
    // A day's takings: the till.
    case 'dayEnded':
      return [cue('ui.cash', null, 0.8)]
    // the breach
    // Sound eleven: a round in the big one, which the rifle does not stop (05 rule 8), lands where the round ended, and it cries.
    // Sound sixteen (round fifteen: a round's end landed 5.9 m from the big one's middle, and its cry came from no animal):
    // the cry comes from the big one where it stands.
    // Sound fifteen: under the map's night the pistol's own shot (its `gun`), its last round with the slide locked back.
    // Sound sixteen (Addendum 32 (4): a cold player in step mode heard their own rifle `ahead near`): the gun is in your
    // hands, so its shot is at you, as your steps and your reload are, not placed where you stand.
    case 'shot':
      // lane/no-screen (R238): the revolver's own (`heavy`): its last round sounds as every other; the click after it says it was the last.
      return [cue(event.heavy === true ? 'revolver.shot' : event.gun === 'pistol' ? (hearing?.rounds === 0 ? 'pistol.lock' : 'pistol.shot') : 'rifle.shot', null), ...(event.bigOne ? [cue('animal.flinch', ground(hearing?.headlineAt ?? event.to))] : []), ...goesIn(event.ends)]
    case 'dryFire':
      return [cue(event.heavy === true ? 'revolver.click' : 'rifle.dry')]
    // lane/no-screen (R238): your hands on the gun, a lever's bar that sticks and gives, and rounds picked up, all at you.
    // 2026-12-23: what stirs where nothing hunts near you; his own animals in their own voices.
    case 'nightStirs':
      return event.what === 'call' ? [{ ...cue('animal.call', where(event.at), 0.8), ...(event.by === undefined ? {} : { by: event.by }) }] : [cue(event.what === 'fence' ? 'step.bump.fence' : `stir.${event.what}`, where(event.at))]
    // What came down the tunnel after you is behind its door still, and hears you at it.
    case 'tried':
      // 535: a crate's lid, which gives by a finger and is held by its padlock. (It knocked like a lever: "I did not know what I had touched.")
      if (event.what === 'crate') return [cue(SHUT_SOUNDS.crate, event.at), { ...cue('gate.clack', event.at, 0.45), after: 0.16 }]
      if (event.what in SHUT_SOUNDS) return [cue(SHUT_SOUNDS[event.what as keyof typeof SHUT_SOUNDS], event.at)]
      return event.what === 'radio' ? [cue('radio.static', event.at)] : event.what === 'aid' ? [cue('aid.lid', event.at)]
        : [cue('door.barred', event.at), ...(event.what === 'door' && event.again !== true ? [{ ...cue('gate.claws', event.at, 0.6), after: 0.8 }] : [])]
    // 592: the thing gives a little under his hand, and back.
    case 'handSlips':
      return [cue('lever.stick', null, 0.45)]
    case 'climbs':
      return [cue('step.over')]
    case 'turnedBack':
      return event.by === 'rock' ? [cue('step.bump.wall')] : [cue('step.bump.water', null, 1.5), { ...cue('breath.gasp'), after: 0.3 }]
    case 'stooped':
      return [cue(event.down ? 'step.down' : 'step.up')]
    case 'hands':
      return [{ ...cue(HANDS_CUE[event.did][event.gun === 'rifle' ? 1 : 0]), ...(event.count === undefined ? {} : { count: event.count }) }]
    case 'binds':
      return [cue(event.did === 'none' ? 'aid.none' : event.did === 'wind' ? 'aid.wind' : 'aid.tight')]
    case 'lamp':
      return [cue(event.on ? 'lamp.on' : 'lamp.out')]
    case 'roundsTaken':
      return [{ ...cue(event.what === 'box' ? 'rounds.box' : 'rounds.take'), count: event.rounds }]
    // An animal down, heard where it fell, so it dies in its own voice (sound lane). Sound seven: one a man took down
    // died with him in his scene (`guardSaves`, its `down` beat), as the scene ends; its body dropping off him is silent.
    case 'actorDown':
      return event.by === 'member' ? [] : [cue('animal.die', where(hearing?.actorAt(event.actor)))]
    // R81: the chitter is a pack that has turned on you, heard where it is.
    // Round four: the pack turning and the leap no quieter than an animal dying (docs/proof/sound/night.md).
    case 'packAlerted':
      return [cue('pack.chitter', where(hearing?.packAt(event.pack)), 1.6)]
    case 'leap':
      return [cue('pack.chitter', where(hearing?.actorAt(event.actor)), 1.6)]
    case 'charge':
      return [cue('animal.charge', ground(event.at))]
    // A large animal's attack begins, heard where it stands (gameplay lane). Sound eight, R150 (the owner: "They'll retreat
    // quickly"): an animal that would sooner not fight does not roar a charge from afar; it snorts and stamps, the same
    // close warning as its tell (VOICES.near), so it is heard as telling you off, not as coming to kill.
    case 'windup':
      return [cue('animal.near', ground(event.at), WINDUP[event.attack])]
    // Gameplay, round seventeen (2026-12-19), sound's own ask (08:12Z): a large animal's swing or stamp wound up and you were
    // out of reach: sound nine hears it settle and turn away where it stands (VOICES.settle), the end of its warning.
    case 'backedOff':
      return [cue('animal.settle', ground(event.at))]
    // Gameplay, round eighteen (2026-12-19): a round struck a large animal, which the rifle does not stop. Sound eleven: the
    // round going in and one cry of pain where it stands, on the drawn flinch's beats (FLINCH), not the cry of a hit that wounds.
    case 'flinch':
      return [cue('animal.flinch', ground(event.at))]
    // Round three (sound lane): your death is one sound, the same every time; a member of the detail taking the
    // blow for you (R108, R116) is theirs: their body hit, their cry cut short, their radio dead, so you hear someone paid.
    // Sound seven (05 rule 3): a man taking the hit is his scene's, heard on its clock (`guardSaves`).
    case 'hit':
      return event.hit.takenBy === 'player' ? dying(hearing?.assetOf?.(event.by)) : []
    case 'memberJoined':
      return [cue('radio.chatter', atCell(event.station), 0.6)]
    case 'memberWaits':
      return [cue('radio.chatter', atCell(event.station), 0.4)]
    // the opening (R51, R64); src/core/view/opening.ts momentsOf hears the thump, the raptor's chitter and the bite
    case 'clawTear':
      return [cue('animal.roar', ground(event.at)), cue('door.open', ground(event.at))]
    case 'grab':
      return [cue('member.shout', ground(event.at))]
    case 'deskAsks':
      return []
    case 'domeBlow':
      return [cue('player.hurt'), cue('step.bump.wall')]
    case 'doorBites':
      return [cue('player.hurt'), cue('animal.call', ground(event.at), HURT.callVolume)]
    case 'raptorDrop':
      return [cue('pack.chitter', ground(event.at))]
    case 'doorSlam':
      return [...(event.alone === true ? [] : [cue('animal.charge', ground(event.at))]), cue('door.open', ground(event.at), 0.6)]
    // R446: heard on the scene's own clock, as it is drawn (outThereView.ts); and his own death, as anywhere in the night.
    case 'eaten':
      return []
    case 'openingTakes':
      return dying(SPECIES[event.by].asset, event.taken.teeth)
    case 'chomp':
      // Heard when the drawn jaws close, which the view stages after the rules' bite (opening.ts momentsOf, 'bite').
      return []
    // the truce (R54, R59): a hiss as an animal turns to you, a call as it comes. While it shadows
    // you it hisses again, and the companion's break is a run of calls: firstPersonView.ts truceMoments.
    // Round six (05 rule 6): a pack a horn's blast calls answers it from the scene (engine.ts), whether it was awake or
    // not, so its warning here would be a second answer.
    case 'attention':
      if (event.state === 'warning' && event.by === 'relay') return []
      if (event.state === 'warning') return [cue('animal.hiss', ground(event.at), WARNING.hissVolume)]
      if (event.state === 'hostile' && event.by !== 'companion') return [cue('animal.call', ground(event.at), 1)]
      return []
    // 05 rule 6 (round six, gameplay thirteen): a 'relay' noise is one blast of a pulled job's horn, calling one pack;
    // the rules sound one a pack, JOB.callGapSeconds apart, so the blasts heard are the packs coming. Each is heard
    // after the lever's clunk home (VOICES.jobHorn.afterSeconds); a horn that calls nothing is jobPulled's.
    case 'noise':
      return event.noise.kind === 'relay' && event.noise.horns !== true ? [{ ...cue('job.horn', ground(event.noise.at)), count: 1, after: VOICES.jobHorn.afterSeconds }] : []
    // R77, R123: the member who steps in front of you is heard where they step: his boots skidding in and his shout (round four).
    case 'steppedIn':
      return [cue('member.step', ground(event.at))]
    // R72: the small ones running from a loud act, heard where each one stood. R81: not the chitter,
    // which is kept for a pack that has turned: their feet, running off.
    // Sound eight (night-local-7: "Three quiet step.sprint on my left or right each time I started to run. Other staff
    // running nearby?"): their own small feet (animal.step in the voice of the one that ran), not a man's sprint.
    case 'scatter':
      return [cue('animal.step', ground(event.at), VOICES.scatter.volume)]
    // R80: the save loaded after a death; a gun is heard only by a player who carries one (the event
    // says whether you wake armed, gameplay lane 2026-12-17).
    // Round three, R119: the waking at the red beat, one sound, the same every time (the engine holds it to the beat).
    case 'reloaded':
      // 2027-01-01: of hands of his own the gun that is in them, and none that is empty (three of four players took the magazine for a loaded gun: "a bite", and two dry clicks).
      return [cue('player.wake'), ...(!event.armed || (hearing && !hearing.armed) || event.has?.live === false ? [] : [cue(event.has?.gun === 'pistol' ? 'revolver.shut' : 'rifle.reload')])]
    // R80: entering a station that saves is heard as its door and the save.
    case 'saved':
      return event.at === hearing?.barredStep ? [] : [cue('door.open', atCell(event.at), 0.5), cue('station.save', atCell(event.at))]
    // Round eleven (R121, R122): rounds from a rack are heard going into the rifle, the first rifle as well. Round four
    // (05 rule 10): one click and ping a round, then the bolt. Round six: as many as were taken (`taken`), not the rifle's load.
    // Sound eleven (stranger T: "Stations refill silently"): the locker opened first, and the rounds slow enough to count.
    case 'refilled':
      return [{ ...cue('rack.take'), count: event.taken ?? event.rounds }]
    case 'holdProgress':
      return []
    // R101, R115: a relay comes on at the end of its hold: its breaker thrown home and its lamps' hum, at the box,
    // the lead relay (no horn) as every other (sound lane, round three).
    case 'relayOn':
      return [cue('relay.breaker', where(hearing?.relayAt?.(event.relay)))]
    // 05 rules 6 and 7 (round six): a job pulled home: the lever's ratchet over and its clunk, and far off the shelter
    // door's bolt for the socket it filled, a step higher each socket (`done`). A horn that calls packs is heard blast by
    // blast (`noise`). Sound eight (stranger P: "job.horn:0 ... I never heard a horn"): one that calls nothing is not
    // heard at all; its cough sat 1.3 dB over the night's bed through a laptop (tools/sound/relay.ts), and silence after
    // the clunk says the same: nothing is coming.
    case 'jobPulled':
      // home/rooms: a zone's sensor is heard at its terminal (`sensorOut`).
      return event.zone !== undefined ? [] : [{ ...cue('job.done', where(event.at)), count: event.done }]
    // 05 rule 11 (round six): the last socket sounds the siren from the shelter: go home.
    case 'lastSocket':
      return [cue('night.siren', where(event.at))]
    // 05 rule 7: the shelter's door opens with the last socket, far off: the siren and the socket's bolt say it, not a door at your hand.
    case 'doorOpen':
      return []
    case 'doorBarred':
      // R90: a locked door tried: the bar jumps in its brackets and holds, at your hand (sound lane).
      return [cue('door.barred')]
    // R95(d): nothing answers use with nothing, and no two of these are a door (sound lane, round three): a refuge
    // with no power is a switch that does not catch and a dead tube; a relay already on, its lever dry on the
    // stop over its hum; an empty rack, a hand on bare hooks.
    case 'stationDead':
      return [cue('station.dead', atCell(event.station))]
    case 'relayAlreadyOn':
      return [cue('relay.already', where(hearing?.relayAt?.(event.relay)))]
    // Sound thirteen (stranger W: "rack.empty at the SECURITY booth with nothing on screen"): since round nineteen a rack
    // answers only your hand at its locker (RACK), so the empty one is heard where the rounds are, at you, as rack.take is:
    // the same latch from the same place, and then no brass. It was heard from the station's middle, metres off.
    case 'rackEmpty':
      return [cue('rack.empty')]
    // Gameplay, round twenty (R95(d)): the rifle full at a rack that holds rounds. Sound fourteen: its own, not the general
    // refusal: the locker, a round pushed against the full magazine, the locker shut; at your hand, as rack.take and rack.empty.
    case 'rifleFull':
      return [cue('rack.full')]
    case 'animalLooks':
      // R89: the route's truce pack looks at you, and nothing is heard, as the pair's look (gameplay lane).
      return []
    case 'pairLooks':
      // R89: the large one looks at you, and nothing is heard: the silence is the look (sound lane).
      return []
    // lane/pack, 2026-12-19 (sound's ask 13:18Z): the second fight's four. Sound twelve: a pair hunter your round hurt cries
    // where it buckles, on the drawn beat after its flash (PACK_HEARD); its pair turning to run is heard going where it
    // turned (PACK_FLEE); settling at its distance, one chuckle (the scene's follower clock takes turns with it: follow.ts);
    // rising on easy prey, its clicks quickening into the chitter where it stands (PACK_RISE), the hiss after them.
    // Sound thirteen (a far wound): its own cry, the hurt one with yelps after it that carry (PACK_WOUND).
    // R423: and one with a round in its tail or a foot screams at once, as it throws itself round.
    case 'grazed':
      return [cue('pack.wound', ground(event.at))]
    case 'packWounded':
      return [{ ...cue('pack.wound', ground(event.at)), after: PACK_HEARD.woundCryAfter }]
    case 'packRuns':
      return [cue('pack.flee', ground(event.at))]
    case 'packFollows':
      return [cue('pack.follow', ground(event.at))]
    case 'packRises':
      return [cue('pack.rise', ground(event.at))]
    // lane/pack, 2026-12-19 (R162 (1); asked of sound in asks/sound.md): the avenging mate's cry and a pair's coming in.
    // Sound twelve: the mate's keen where it stands, as it rears from the body (PACK_HEARD.cryAfter, actors 15:18Z). A pair
    // coming in is the hunt's from then: its call as it turns hostile (`attention`) is the coming, so nothing more here.
    case 'packCries':
      return [{ ...cue('pack.cry', ground(event.at)), after: PACK_HEARD.cryAfter }]
    case 'packComes':
    // lane/pack, 2026-12-19 (R167 (1)): a pair giving you up is seen go (it stands, turns, its eyes go out); nothing heard yet.
    case 'packGivesUp':
      return []
    // lane/way, 2026-12-19 (src/contract/way.ts, told sound in asks/sound.md): the map's night's events; nothing heard until sound gives them cues.
    // Sound fifteen, the map's night (the way lane's events, on main 2026-12-20): the paper, the pencil, your hands, and
    // what you find, each from where it is.
    case 'mapUp':
      return [cue('map.up')]
    case 'mapDown':
      return [cue('map.down')]
    case 'checkpoint':
      return event.beat === 'pistol' ? [cue('pistol.take')] : event.beat === 'map' ? [cue('map.up')] : []
    case 'rings':
      // 453: what holds the gates he writes down between the first piece of it and the next (view/speech.ts), and is not heard to write it while he speaks.
      return [event.why === 'lockdown' ? { ...cue('map.pencil'), after: SPEECH.heldAfter + secondsOf('you.roads') + SPEECH.penAfter } : cue('map.pencil')]
    case 'wrecksFound':
      return [cue('wreck.creak', ground(event.at))]
    // The town's gate found locked down: its chain against a hand, the locked door's own rattle, from the gate.
    case 'gateShut':
    case 'gateStill':
      return [cue('door.barred', ground(event.at))]
    // His own words, or his man's, are all of it (view/speech.ts).
    case 'manHeard':
    case 'ofTheirs':
    // R389: heard from what goes on of it (view/unaskedView.ts).
    case 'unasked':
    case 'fed':
    case 'pipeKnocked':
    case 'phoneLifted':
      return []
    // R433: the glass, by his own hand.
    case 'bottle':
      return [cue(event.what === 'taken' ? 'bottle.taken' : event.what === 'down' ? 'bottle.down' : 'bottle.empty', { x: event.at.x, y: -ROOM.floorDepthMetres + event.high, z: event.at.z })]
    // R178 (1): his line from the radio where it stands (its words are the screen's).
    case 'radio':
      return [cue('radio.chatter', ground(event.at))]
    // R178 (2), (3): the character's wordless moment; nothing in the night makes a sound for it.
    case 'lockdown':
      return []
    // home/rooms, 2026-12-22 (src/contract/room.ts): the way in and the room, in the voices sound sixteen made for them (ROOM_SOUND).
    case 'keeperGate':
      if (event.shuts === true) return [cue('gate.falls', ground(event.at), 1.2)]
      // And behind you by itself: new-2 (1155) did not know, and opened it again to what was after him.
      return [cue('gate.clack', ground(event.at)), { ...cue('gate.falls', ground(event.at)), after: ROOM_MOVES.gate + 0.15 }]
    // The bars of an arch go up a hand at a time under his winch, and stop with a clang over it.
    case 'arch':
      return event.share < 1 ? [{ ...cue('hatch.handle', ground(event.at)), share: event.share }] : [cue('hatch.open', ground(event.at), 0.8)]
    case 'grateGives':
      return [cue('grate.earth', ground(event.at))]
    case 'grateGroans':
      return [cue('grate.groans', ground(event.at))]
    // Down by him it is as loud as anything here.
    case 'breaksIn':
      return [cue('grate.falls', ground(event.at), 1.2)]
    case 'climbsHole':
      return [cue('edge.stones', ground(event.at), 1.1), { ...cue('edge.stones', ground(event.at), 0.8), after: 0.55 }, { ...cue('step.land'), after: ROOM_MOVES.climb - 0.15 }]
    case 'wentDown':
    case 'cameUp': {
      const own = hearing?.ownWayAt?.(event.at) ?? null
      if (own === 'nets') return [{ ...cue('ladder.climb'), count: 3 }]
      if (own !== null) return [...[0, 0.35, 0.75, 1.2].map((after) => ({ ...cue('way.straw', null, 1.3), after })), ...(own === 'feed' && event.kind === 'wentDown' ? [{ ...cue('step.land'), after: ROOM_MOVES.down - 0.2 }] : [])]
      // 540: the first time tonight he takes the stair slowly.
      return [cue('gate.clack', ground(event.at)), { ...cue('ladder.climb'), count: event.kind === 'wentDown' && event.first === true ? 7 : 4 }]
    }
    case 'roomEntered':
      return []
    // Branch home/room-art: the pressure door, before you and behind you.
    // A hall's cupboard: the locker's thin steel door, and a drawer on its runners.
    case 'chest':
      return event.what === 'door' ? [cue('aid.lid', ground(event.at)), cue('step.bump.metal', ground(event.at), 0.35)] : [cue('trolley.takes', ground(event.at), 0.8)]
    // 585: struck as his hand has it in the clock's mouth.
    case 'punched':
      return [{ ...cue('behind.stamps', ground(event.at)), after: HIS_CARD.strikes }]
    case 'roomDoor': {
      const own = hearing?.ownWayAt?.(event.at) ?? null
      if (own !== null) return [cue(own === 'nets' ? 'gate.clack' : own === 'nest' ? 'way.straw' : 'hall.wing', ground(event.at), 0.8)]
      return [cue(event.opens ? 'bulkhead.open' : 'bulkhead.shut', ground(event.at))]
    }
    case 'doorPlate':
      return [cue('door.plate', ground(event.at))]
    // R447: his hand behind a hall's terminal; at each pull the horns over his head, through the ground.
    case 'wires': {
      const at = ground(event.at)
      switch (event.what) {
        case 'in': return [cue('wire.in', at)]
        case 'feels': return [cue('wire.feels', at)]
        case 'gives': return [{ ...cue('wire.gives', at), count: event.n! }, { ...cue('mast.barks', ground(event.mast)), over: ROOM.floorDepthMetres, after: 0.3 }]
        case 'stings': return [cue('wire.stings', at)]
        case 'letsGo': return [cue('wire.slides', at)]
      }
    }
    // They are out: a relay falls in the wall, and this place's slat on the little gate beside the glass (2026-12-23: heard there, where he stands, and not from the town's gate far off).
    case 'sensorOut': {
      const at = ground(event.at)
      return [cue('wire.out', at), { ...cue('mast.dies', ground(event.mast)), over: ROOM.floorDepthMetres, after: 0.2 }, { ...cue('wire.relay', at), after: TERMINAL.relay }, { ...cue('wire.slat', at), count: event.done, after: TERMINAL.slat }]
    }
    // R354: the thing of an area's own hall under his hand (heard as it gives), and done.
    case 'hallHold':
      return event.share < 0.08 ? [cue('hall.give', ground(event.at))] : []
    case 'hallDone':
      return [cue(event.sound ?? ({ lamp: 'hall.cord', feed: 'hall.feed', damper: 'hall.damper', hoist: 'hall.hoist', beam: 'hall.beam', smoke: 'hall.smoke', bell: 'hall.bell', drum: 'relay.breaker' } as const)[event.what], ground(event.at))]
    // R354: heard from what goes on of it (view/belowView.ts).
    case 'tunnel':
      return []
    // R384: his doings at the trolley; what goes on sounding of it is trolleyView.ts's.
    case 'trolley': {
      const at = ground(event.at), hard = 0.6 + 0.6 * event.hard
      return event.what === 'takes' ? [cue('trolley.takes', at)] : event.what === 'swings' ? [cue('trolley.swings', at)] : event.what === 'leaves' ? [cue('step.down')] : event.what === 'jumps' ? [cue('step.land')]
        : event.what === 'bangs' ? [cue('trolley.bangs', at, hard)] : event.what === 'strikes' ? [cue('trolley.strikes', at, hard)] : event.what === 'aside' ? [cue('trolley.aside', at)] : []
    }
    // R435: her dinner, under his hands; what is heard of her at it is dinnerView.ts's.
    case 'dinner': {
      const at = ground(event.at)
      return event.what === 'takes' ? [cue('trolley.takes', at)] : event.what === 'leaves' ? [cue('step.down')] : event.what === 'squeaks' ? [cue('dinner.squeaks', at)] : event.what === 'docks' ? [cue('trolley.aside', at), cue('lift.lands', at, 0.5)]
        : event.what === 'up' ? [cue('lift.lets', at)] : event.what === 'there' ? [{ ...cue('lift.lands', at, 0.9), over: ROOM.floorDepthMetres }] : []
    }
    // R402: in an area's own way down; what goes on sounding of it is wayInView.ts's.
    case 'way': {
      const at = ground(event.at), nets = event.way === 'nets'
      switch (event.what) {
        case 'lifts': return [cue(nets ? 'hall.wing' : 'hall.peep', at, nets ? 0.9 : 0.5)]
        case 'wakes': return [cue(nets ? 'way.scream' : 'hall.peep', at)]
        case 'wing': case 'passes': return [cue('way.beats', at)]
        case 'bites': return [cue('animal.bark', at)]
        case 'lets': return [cue('animal.snort', at, 0.8)]
        case 'after': return [cue('hall.peep', at, 0.4)]
        case 'mother': case 'comes': case 'head': return []
      }
    }
    case 'lampsSink':
      return [cue('hall.dims', ground(event.at))]
    // R418: the thing a hall has of its own while he is at the wires: beside him, and behind him.
    case 'behind': {
      const at = ground(event.at), goes = event.step === 'goes', first = event.step === 1
      switch (event.what) {
        case 'scale': return goes ? [{ ...cue('behind.off', at), after: BEHIND.scale.off }, ...[0.7, 0.95, 1.25, 1.6].map((after) => ({ ...cue('behind.tooth', ground(event.by), 0.6), after }))] : [cue('behind.tooth', ground(event.by)), ...(first ? [cue('behind.bears', at)] : [])]
        case 'eggs': return [goes ? { ...cue('hall.peep', at, 0.45), after: BEHIND.eggs.peeps } : cue('hall.tap', at, 0.5 + 0.5 * ((event.step as number) / event.of))]
        case 'shaft': return goes ? [{ ...cue('behind.drop', at), after: BEHIND.shaft.drop }, { ...cue('felt.breath', at, 0.5), after: BEHIND.shaft.breath }] : first ? [{ ...cue('over.looks', at), over: ROOM.floorDepthMetres }] : []
        case 'hooks': return goes ? [] : [cue('hall.hooks', at)]
        case 'tree': return goes ? [] : [cue('behind.leans', at)]
        case 'cards': return [cue('behind.stamps', at)]
        case 'lamps': return []
      }
    }
    // R371: behind him, from the door he came by, a moment after the wires are out.
    case 'doorBolts':
      return [{ ...cue('hall.bolts', ground(event.at)), after: HALL_SOUND.work.bolts.after }]
    // A sleeper shifts and sighs, the warning before it wakes; up, it calls once. One waiting at the hatch you lift is heard at it.
    case 'stirs':
      return [cue('animal.sigh', ground(event.at))]
    case 'wakes':
      return [cue('animal.near', ground(event.at), 1), ...(event.kicks === true ? [0.5, 1.3].map((s) => ({ ...cue('gate.hit', ground(event.at), 0.8), after: s })) : [])]
    case 'watches':
      return []
    // The last job pulled: the town's gate starts to open, far off, where it is.
    case 'gateUnlocks':
      return [cue('door.open', ground(event.at))]
    // R335: before your eyes, on its rails, and home in its piers.
    case 'gateOpens':
      return hearing === null ? [cue('door.open', ground(event.at))] : [{ ...cue('gate.roll', ground(event.at)), after: GATE_WARNS.seconds }, { ...cue('gate.slam', ground(event.at), 0.5), after: GATE_WARNS.seconds + MAP_LIE.gateOpenSeconds - 0.3 }]
    // R222 (GATE_LEAVE): out through it. Its leaves roll shut from where they stand and meet; then what was after you is at them,
    // and gives voice on the far side of the steel. Passing it makes no sound of its own: your steps go on.
    case 'gatePassed':
      return []
    // 558: a bell before it moves, either way.
    case 'gateWarns':
      return [cue('gate.bell', ground(event.at))]
    case 'gateCloses':
      return [cue('gate.roll', ground(event.at))]
    case 'gateUnder':
      return [cue('gate.under', null)]
    case 'gateSlams':
      return [cue('gate.slam', ground(event.at))]
    // R355: the first few that open their shutters are heard doing it; the men's names are the speech's (speech.ts); the lamp and the dead make no sound.
    case 'townWindow':
      return event.nth < TOWN_END.shutter.volume.length ? [cue('town.shutter', ground(event.at), TOWN_END.shutter.volume[event.nth])] : []
    case 'townDoor':
      return [cue('town.door', ground(event.at))]
    case 'townLamp':
    case 'townName':
      return []
    // R403: three knocks on the lamp's post, as on the pipe; the lamp taken up off the stones; the gun out of his hand.
    case 'townOwes':
      return event.how === 'knocks' ? [cue('way.knock', ground(event.at), 0.8)] : event.how === 'lamp' ? [cue('lamp.on', ground(event.at))] : event.how === 'gun' ? [cue('rack.take')] : []
    case 'gateStruck':
      return event.heavy
        ? [cue('gate.hit', ground(event.at)), { ...cue('animal.roar', ground(event.from), TOWN_GATE_SOUND.voice.heavy), after: TOWN_GATE_SOUND.voice.after }]
        : [cue('gate.claws', ground(event.at)), { ...cue('animal.call', ground(event.from), TOWN_GATE_SOUND.voice.pack), after: TOWN_GATE_SOUND.voice.after }]
    case 'rifleTaken':
      return [{ ...cue('rack.take'), count: event.rounds }]
    case 'drawn':
      return [cue('gun.draw')]
    // A click with the map up shows or hides its points: the page's click.
    case 'points':
      return [cue('ui.click')]
    // R151 (gameplay, told sound): the rifle in your hands at the door; nothing of its own is heard yet (sound's to give it one).
    case 'armed':
      return []
    // Sound eight (stranger P: "radio.rollCall at the door carried no words I could hear"): the roll call without words.
    // Each man with you keys his radio in turn (the count); any who do not answer leave the channel open after them.
    case 'rollCall': {
      const answered = event.lines.filter((line) => ROLL_CALL.answered.test(line)).length
      const silent = event.lines.filter((line) => ROLL_CALL.silent.test(line)).length
      const R = VOICES.rollCall
      return [{ ...cue('radio.rollCall'), count: answered }, ...(silent > 0 ? [{ ...cue('radio.rollCall'), count: 0, after: R.firstAnswer + answered * R.answerGap + R.silenceAfter }] : [])]
    }
    // Round four (05 rule 8): the big one's call, by its own law, so its loudness and its chest say how far.
    case 'headlineCall':
    // Edited by the gameplay lane, 2026-12-19 (05 step 7, told sound in asks/sound.md): the rules now say the big
    // one's call as `bigOneCalls`, the event sound asked for at 20:00Z; `headlineCall` is no longer sent.
    // Heard over half a park: it is the night's own weather (R219), and after the last sensor what the way out is (R335).
    case 'bigOneCalls':
      return [cue('big.call', ground(event.from), 2.4)]
    // Edited by the gameplay lane, 2026-12-19 (round twenty-one, the quiet wait; asked of sound in asks/sound.md): the big
    // one gives up and goes home. Sound fourteen: it lets you be where it stood, as a large animal backing off does (a huff,
    // a long breath out, a heavy foot set down as it turns away, VOICES.settle); then its walk home is the scene's (homeward).
    case 'bigOneLeaves':
      return [cue('animal.settle', ground(event.from))]
    // R139 (sound seven): a striker you have not had in your frame tells you it is close, from where it is: a snort,
    // a foot scraped, the first of a growl (VOICES.near). Sound fifteen (R177 (1), R182 (1)): the growl every bite comes
    // after, from where it stands, rising over its seconds to the bite (`lead`) until the bite (engine.ts, GROWL).
    case 'growlsDown':
      return [{ ...cue('animal.growl', ground(event.at)), lead: GROWLS_DOWN }]
    case 'tell':
      return [{ ...cue('animal.growl', ground(event.at)), lead: event.inSeconds }]
    // Sound seven, 05 rule 3 (the owner, 2026-12-19: "yes you can take a hit yourself."): the blow at you, and the
    // animal that struck calling from where it struck; your breath after it is the scene's (`hurt`) until you mend.
    case 'hurt':
      return [cue('player.hurt'), cue('animal.call', ground(event.at), HURT.callVolume)]
    // R294: a fall that hurts: the ground, and your own breath; his gondola's doings.
    case 'bounds':
      return [cue('animal.bounds', ground(event.at), Math.min(1.5, 0.7 + 0.25 * event.metres))]
    case 'brink':
      return [cue('edge.stones', hearing?.brink ?? ground(event.at), 1.3), { ...cue('edge.stones', hearing?.brink ?? ground(event.at), 0.8), after: 0.35 }]
    case 'shouldered':
      return [cue('animal.shoulders', ground(event.at)), cue('animal.settle', ground(event.at), 0.7)]
    case 'landed':
      return [...(event.wet === true ? [cue('step.bump.water', null, Math.min(1.5, 0.9 + 0.3 * event.metres))] : []), ...(event.metres >= HEIGHTS.fall.loud ? [cue('step.land', null, Math.min(1.4, 0.6 + 0.2 * event.metres))] : [])]
    case 'fell':
      return [cue('player.hurt'), cue('step.bump.wall')]
    case 'cable':
      return cableCues(event)
    // R340: a jeep's, from where it stands.
    case 'jeep':
      return jeepCues(event)
    // Heard from what it does (view/findsView.ts).
    case 'find':
      return []
    // 570, 602, 560: what his hand did is heard where it stands (findsView.ts); its crank, under the hand.
    case 'handled':
      return []
    case 'winds':
      return [{ ...cue('hatch.ratchet', ground(event.at), 0.45), share: event.share }]
    // R326: his coaster's.
    case 'coaster':
      return coasterCues(event)
    // R351: the glass of his tunnel.
    case 'pane':
      return paneCues(event)
    // Mended: in a lit station at once, or after the quiet stretch (HURT.station, HURT.quiet).
    case 'mended':
      return [cue(event.why === 'station' ? 'player.mend.station' : 'player.mend.quiet')]
    // A man's scene: soundsFor hears it with the hit it comes with (`saveCues`).
    case 'guardSaves':
      return saveCues(event, event.at)
    // Round three: the strike is its roar from where it comes; the sting that came with it came with nothing to
    // see (proof, the fifth night) and is gone (sound lane).
    case 'strikeStart':
      return [cue('animal.roar', ground(event.from))]
    case 'strikeEnd':
      return []
    // Edited by the gameplay lane, 2026-12-20 (round twenty-four): the rules' strikeOff (sound's 00:11Z ask) and the flare's
    // two events (behind FLARE.on, off); sound maps them.
    case 'strikeOff':
    case 'flareThrown':
    case 'flaresTaken':
      return []
    // Round four: your feet say how you go: a sprint loud, a crouch barely (VOICES.steps).
    // R232: a prowling pair, each thing it does in its own voice, where the one that does it stands.
    case 'prowl':
      // Two of the four players of 2026-12-23 heard one sniff "behind near" in a room with nobody in it: it stood in the pen over them.
      if (event.nose === true && hearing?.below === undefined) return [cue(PROWL_SOUNDS.sniff, ground(event.at), PROWL_VOICES.volume.sniff), { ...cue(PROWL_SOUNDS.huh, ground(event.at), PROWL_VOICES.volume.huh), after: 0.7 }]
      return hearing?.below === undefined ? [cue(prowlSound(event), ground(event.at), PROWL_VOICES.volume[event.what])]
        : [{ ...cue(prowlSound(event), ground(event.at), PROWL_VOICES.volume[event.what] * PROWL_VOICES.throughEarth), over: ROOM.floorDepthMetres }]
    case 'footstep':
      return [
        cue(event.stance === 'sprint' ? 'step.sprint' : event.stance === 'crouch' ? 'step.crouch' : 'step.walk', null, 0.4),
        ...(hearing?.brink === undefined ? [] : [cue('edge.stones', hearing.brink, event.stance === 'crouch' ? 0.6 : 1)]),
      ]
    // Sound eight (gameplay's `blocked`, its answer to sound's ask of 03:40Z; stranger M ran in place at the lake's edge
    // "with no bump or sound"): a step that went nowhere, at your feet, against the water a wade and against anything
    // solid a bump, as hard as you went at it.
    // Sound fourteen (blocked.blocker, gameplay a4fe7249): a held pen's shut gate, the one wall that looks like a way
    // through (R-nineteen), rattles on its latch and chain (BUMP.gate); its fence and everything else solid stay a bump.
    // R213: and everything else as what it is (BUMP.as.cue); the town's gate, while locked, heard locked.
    case 'blocked':
      return [cue(event.against === 'water' ? 'step.bump.water' : event.blocker === 'penGate' ? 'step.bump.gate' : event.locked === true ? 'step.bump.locked' : (event.blocker === undefined ? undefined : BUMP.as.cue[event.blocker]) ?? 'step.bump', null, BUMP.stance[event.stance])]
    case 'ended':
      return event.town === true ? [] : [cue('sting.ending')]
    case 'containFailed':
      // R97: the contain failed with your death: the pen's gate swinging off its lock, heard at the red beat after the death (sound lane).
      return [cue('contain.failed')]
    case 'actChanged':
      return [cue('ui.card')]
  }
}

export function soundsFor(events: readonly GameEvent[], hearing: BreachHearing | null = null): SoundCue[] {
  // R80: as you die you hear yourself die, not the leaper the reload spends (its actorDown).
  const youDied = events.some((e) => e.kind === 'hit' && e.hit.takenBy === 'player')
  // Sound twelve: the warning by sight that comes with a rise answers it after its clicks; with the mate's cry, after the
  // cry and its turn to you (actors 15:18Z: the call 0.7 to 1.8 s, then 0.35 s turning, then its warning).
  const answer = events.some((e) => e.kind === 'packCries') ? PACK_HEARD.cryHissAfter : events.some((e) => e.kind === 'packRises') ? PACK_RISE.seconds : null
  return events.flatMap((e) => {
    if (youDied && e.kind === 'actorDown') return []
    // Sound seven: a man's scene hears its animal where it struck from (its hit's `at`), not where the two go down.
    if (e.kind === 'guardSaves') {
      const hit = events.find((h): h is Extract<GameEvent, { kind: 'hit' }> => h.kind === 'hit' && h.hit.takenBy === e.member)
      const lies = e.by === 'headline' ? null : (hearing?.actorAt(e.by) ?? null)
      return saveCues(e, hit?.at ?? e.at, hit?.you, hearing?.assetOf?.(e.by), lies ?? hit?.at ?? e.at)
    }
    // Sound eight, R150 (the owner: "Wounding them and not killing is a strat"): a round that hits and does not drop the
    // animal is heard in its cry where it stands, so a hit that wounds is not heard as a miss.
    // Sound eleven: a large animal struck is heard in its flinch (that event's), not twice.
    // Sound twelve: a pair hunter's wound is heard on its buckle (packWounded's), not also on the round.
    if (e.kind === 'shot' && e.hit !== null && !events.some((d) => (d.kind === 'actorDown' || d.kind === 'flinch' || d.kind === 'packWounded' || d.kind === 'grazed') && d.actor === e.hit)) {
      const at = hearing?.actorAt(e.hit)
      return [...cuesOf(e, hearing), cue('animal.hurt', at ? ground(at) : null)]
    }
    // Sound twelve (lane/pack 15:12Z: "the rifle emptied with two followers in view brought animal.hiss twice at once (the
    // rise)"): the followers' warning by sight comes with their rise, and answers it once its clicks have quickened.
    if (e.kind === 'attention' && e.state === 'warning' && e.by === 'sight' && answer !== null) return cuesOf(e, hearing).map((c) => ({ ...c, after: answer }))
    return cuesOf(e, hearing)
  })
}

/** R385: his own death: the blow and his fall, who stands over him, and the bite it goes black on (TAKEN_HEARD); with nobody to show, the bite at once, as it was. */
function dying(asset: string | undefined, teeth?: true): SoundCue[] {
  if (!TAKEN.on || asset === undefined) return [cue('player.die')]
  const by = Object.values(SPECIES).find((s) => s.asset === asset)?.id ?? Object.entries(PACKS).find(([, p]) => p.asset === asset)?.[0]
  const over = TAKEN_HEARD.over[wayOf(asset)].filter((o) => teeth !== true || o.at < TAKEN.teeth.from).map((o): SoundCue => ({ ...cue(o.sound, null, o.volume), after: o.at, upon: true, ...(by === undefined ? {} : { by: by as NonNullable<SoundCue['by']> }) }))
  return [cue('player.thrown'), ...over, { ...cue('player.die'), after: WAKE.holdSeconds - TAKEN_HEARD.biteAfter }]
}

type GuardSaves = Extract<GameEvent, { kind: 'guardSaves' }>

/**
 * Sound eight (actors' ask of 07:05Z: "member.die lands 0.6 s after the drawn fall ... in 18 of 18 saves"): the scene the
 * screen plays, chosen as the view chooses it (src/core/guardScene.ts guardSceneOf, against the striker's asset), and its
 * beats from the same data (GUARD_SCENE). Without the asset (the hearing has none), a pack hunter's is the raptor's and a
 * large animal's the triceratops's: the clips differ by ground only, and the large animals share one clock.
 */
export function saveSceneOf(e: Pick<GuardSaves, 'member' | 'from' | 'clear' | 'stunSeconds'>, asset?: string): GuardScene {
  return guardSceneOf(e, asset ?? (e.stunSeconds !== undefined ? 'animal.triceratops' : 'animal.velociraptor')) ?? guardSceneOf(e, 'animal.velociraptor')!
}

/**
 * Sound seven, 05 rule 3 (the owner, 2026-12-19: "there's a sudden gunshot and the guard runs in. The dinosaur turns and
 * jumps on him instead. Both die"): a man's scene by ear, on the scene's clock (GUARD_SCENE, as the screen plays it), every
 * cue at its beat after the hit. His rifle from where he fires (`shotFrom`, out of the frame: the ear places him, R143),
 * on the side the scene shows him coming from (`you`: where you stood and looked at the hit), his boots along his run to
 * where the two go down, his second shot from where he is by then, the animal (`striker`, where it struck from) turning
 * on him, the contact, and both down: a pack hunter dies with him, a large animal falls stunned. Then your breath, well.
 * Sound fifteen (R182 (2): every animal sound comes from an animal): the animal goes down where the rules lay it (`lies`,
 * the scene's saveDownAt or where it lies stunned), not where it struck from, which it has left by then.
 * Nothing of your own death in it (no bite, no ring, nothing ducked).
 */
export function saveCues(e: GuardSaves, striker: Vec2, you?: { readonly at: Vec2; readonly yaw: number }, asset?: string, lies: Vec2 = striker): SoundCue[] {
  const S = SAVE_SOUND
  const scene = saveSceneOf(e, asset)
  const b = GUARD_SCENE.beats[scene.kind === 'pack' ? scene.clip : 'saveApex']
  const shot = GUARD_SCENE.windUp
  const down = guardDown(scene) - shot
  // He fires from the side the screen shows him (scene.mirror: from your right); a shot the rules placed on the other is mirrored across your look.
  const from = ((): Vec2 => {
    if (!you) return e.shotFrom
    const r = right(you.yaw)
    const side = (e.shotFrom.x - you.at.x) * r.x + (e.shotFrom.z - you.at.z) * r.z
    if (side > 0 === scene.mirror || Math.abs(side) < 1e-6) return e.shotFrom
    return { x: e.shotFrom.x - 2 * side * r.x, z: e.shotFrom.z - 2 * side * r.z }
  })()
  // Where he is `t` seconds after his shot: along his run from where he fired to where the two go down, there at contact.
  const along = (t: number): Vec3 => {
    const k = Math.max(0, Math.min(1, t / b.meet))
    return ground({ x: from.x + (e.at.x - from.x) * k, z: from.z + (e.at.z - from.z) * k })
  }
  const at = (sound: SoundName, place: Vec3 | null, seconds: number, volume = 1): SoundCue => ({ ...cue(sound, place, volume), after: seconds })
  const boots = Array.from({ length: S.steps }, (_, i) => {
    const t = S.bootsFrom + ((b.leap - S.bootsFrom) * i) / Math.max(1, S.steps - 1)
    return at('member.boot', along(t), shot + t)
  })
  return [
    at('member.rifle', ground(from), shot, S.rifle.volume),
    ...boots,
    ...(b.again === null ? [] : [at('member.rifle', along(b.again), shot + b.again, S.rifle.volume)]),
    at('animal.turn', ground(striker), shot + S.turnAt, S.turn.volume),
    at('member.hit', ground(e.at), shot + b.meet),
    ...(scene.kind === 'stun'
      ? [at('member.die', ground(e.at), shot + down - S.landsBefore), at('animal.fall', ground(lies), shot + down)]
      : [at('member.die', ground(e.at), shot + down), at('animal.die', ground(lies), shot + down)]),
    // R372: with hands of his own he is as hurt as he was, and nothing in his breath says otherwise.
    ...(e.hurtStill === true ? [] : [at('player.mend.quiet', null, shot + down + S.wellAfter)]),
  ]
}
