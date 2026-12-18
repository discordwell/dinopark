/** Unit `shell`. Which sounds the events of one advance start. */
import type { GameEvent } from '../../contract/game.ts'
import type { ActorId, PackId, RelayId, SiteCell } from '../../contract/ids.ts'
import type { SoundCue, SoundName, Vec3 } from '../../contract/view.ts'
import { WARNING } from '../data/look.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'

const ground = (p: Vec2): Vec3 => ({ x: p.x, y: 0, z: p.z })
const atCell = (cell: SiteCell): Vec3 => ground(cellCentreWorld(cell, CELL_WORLD_METRES))
const cue = (sound: SoundName, at: Vec3 | null = null, volume = 1): SoundCue => ({ sound, at, volume })

/**
 * What the breach's cues need from its state: where an animal or a pack is, and whether you carry a
 * rifle (R80, R81). Without it (the builder, the cards) those cues play without a place.
 */
export interface BreachHearing {
  readonly actorAt: (id: ActorId) => Vec2 | null
  readonly packAt: (pack: PackId) => Vec2 | null
  readonly armed: boolean
  /** R87: where a relay's box stands, so its horn is heard from there. */
  readonly relayAt?: (id: RelayId) => Vec2 | null
  /** Round sixteen: the packs a job's horn at `at` calls, the same count its lever's lenses show (jobs.ts leverLenses, the rules' packsInEarshot). */
  readonly hornCalls?: (at: Vec2) => number
  /**
   * Round fourteen (stranger J: "I heard station.save each time I passed a spot by the H, and never saw a station
   * there"): the strongpoint while its door is barred. A save on its step (R90) opens no door and is no station.
   */
  readonly barredStep?: SiteCell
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
    case 'shot':
      return [cue('rifle.shot', ground(event.from))]
    case 'dryFire':
      return [cue('rifle.dry')]
    // An animal down, heard where it fell, so it dies in its own voice (sound lane).
    case 'actorDown':
      return [cue('animal.die', where(hearing?.actorAt(event.actor)))]
    // R81: the chitter is a pack that has turned on you, heard where it is.
    // Round four: the pack turning and the leap no quieter than an animal dying (docs/proof/sound/night.md).
    case 'packAlerted':
      return [cue('pack.chitter', where(hearing?.packAt(event.pack)), 1.6)]
    case 'leap':
      return [cue('pack.chitter', where(hearing?.actorAt(event.actor)), 1.6)]
    case 'charge':
      return [cue('animal.charge', ground(event.at))]
    // A large animal's attack begins, heard where it stands (gameplay lane; look may pick a better sound)
    case 'windup':
      return [cue('animal.roar', ground(event.at), event.attack === 'charge' ? 0.8 : 0.5)]
    // Round three (sound lane): your death is one sound, the same every time; a member of the detail taking the
    // blow for you (R108, R116) is theirs: their body hit, their cry cut short, their radio dead, so you hear someone paid.
    case 'hit':
      if (event.hit.takenBy === 'player') return [cue('player.die')]
      return event.hit.died ? [cue('member.hit'), cue('member.die')] : [cue('member.hit')]
    case 'memberJoined':
      return [cue('radio.chatter', atCell(event.station), 0.6)]
    case 'memberWaits':
      return [cue('radio.chatter', atCell(event.station), 0.4)]
    // the opening (R51, R64); src/core/view/opening.ts momentsOf hears the thump, the raptor's chitter and the bite
    case 'clawTear':
      return [cue('animal.roar', ground(event.at)), cue('door.open', ground(event.at))]
    case 'grab':
      return [cue('member.shout', ground(event.at))]
    case 'raptorDrop':
      return [cue('pack.chitter', ground(event.at))]
    case 'doorSlam':
      return [cue('animal.charge', ground(event.at)), cue('door.open', ground(event.at), 0.6)]
    case 'chomp':
      // Heard when the drawn jaws close, which the view stages after the rules' bite (opening.ts momentsOf, 'bite').
      return []
    // the truce (R54, R59): a hiss as an animal turns to you, a call as it comes. While it shadows
    // you it hisses again, and the companion's break is a run of calls: firstPersonView.ts truceMoments.
    case 'attention':
      if (event.state === 'warning') return [cue('animal.hiss', ground(event.at), WARNING.hissVolume)]
      if (event.state === 'hostile' && event.by !== 'companion') return [cue('animal.call', ground(event.at), 1)]
      return []
    // R115 (gameplay 07:50Z): the relay's horn sounds the tick its hold begins, from its box. Round four (05 rule 6,
    // stranger J's finding 21): it is the job's horn, one blast for each pack in its earshot, so a horn that calls
    // nothing sounds like nothing coming; no longer the night's loudest sound (a shot is). Round sixteen (sound's
    // 22:02Z): the count is now the view's, jobs.ts's leverLenses (`hearing.hornCalls`; round seventeen: the rules' packsInEarshot), the lenses lit on the lever;
    // the engine counts from the scene only when a cue carries none.
    case 'noise': {
      if (event.noise.kind !== 'relay') return []
      const horn = cue('job.horn', ground(event.noise.at))
      return [hearing?.hornCalls ? { ...horn, count: hearing.hornCalls(event.noise.at) } : horn]
    }
    // R77, R123: the member who steps in front of you is heard where they step: his boots skidding in and his shout (round four).
    case 'steppedIn':
      return [cue('member.step', ground(event.at))]
    // R72: the small ones running from a loud act, heard where each one stood. R81: not the chitter,
    // which is kept for a pack that has turned: their feet, running off.
    case 'scatter':
      return [cue('step.sprint', ground(event.at), 0.3)]
    // R80: the save loaded after a death; a gun is heard only by a player who carries one (the event
    // says whether you wake armed, gameplay lane 2026-12-17).
    // Round three, R119: the waking at the red beat, one sound, the same every time (the engine holds it to the beat).
    case 'reloaded':
      return [cue('player.wake'), ...(!event.armed || (hearing && !hearing.armed) ? [] : [cue('rifle.reload')])]
    // R80: entering a station that saves is heard as its door and the save.
    case 'saved':
      return event.at === hearing?.barredStep ? [] : [cue('door.open', atCell(event.at), 0.5), cue('station.save', atCell(event.at))]
    // Round eleven (R121, R122): rounds from a rack are heard going into the rifle, the first rifle as well. Round four
    // (05 rule 10): one click and ping a round, then the bolt; until the event says how many it gave, as many as the rifle holds.
    case 'refilled':
      return [{ ...cue('rack.take'), count: event.rounds }]
    case 'holdProgress':
      return []
    // R101, R115: a relay comes on at the end of its hold: its breaker thrown home and its lamps' hum, at the box,
    // the lead relay (no horn) as every other (sound lane, round three).
    case 'relayOn':
      return [cue('relay.breaker', where(hearing?.relayAt?.(event.relay)))]
    // Gameplay thirteen (05 step 5), the two lines that keep this switch whole: `jobPulled` replaces `relayOn`
    // and plays what it played; `lastSocket` comes with `doorOpen`. The sound lane maps both (asks/sound.md).
    case 'jobPulled':
      return [cue('relay.breaker', where(event.at))]
    case 'lastSocket':
      return []
    case 'doorOpen':
      return [cue('door.open')]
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
    case 'rackEmpty':
      return [cue('rack.empty', atCell(event.station))]
    case 'animalLooks':
      // R89: the route's truce pack looks at you, and nothing is heard, as the pair's look (gameplay lane).
      return []
    case 'pairLooks':
      // R89: the large one looks at you, and nothing is heard: the silence is the look (sound lane).
      return []
    case 'fed':
      // R91: what killed you twice is heard feeding where it is for as long as it eats: the sound
      // engine hears it from the scene (src/game/sound/feeding.ts), not as a cue (sound lane).
      return []
    case 'rollCall':
      return [cue('radio.rollCall')]
    // Round four (05 rule 8): the big one's call, by its own law, so its loudness and its chest say how far.
    case 'headlineCall':
      return [cue('big.call', ground(event.from))]
    // Round three: the strike is its roar from where it comes; the sting that came with it came with nothing to
    // see (proof, the fifth night) and is gone (sound lane).
    case 'strikeStart':
      return [cue('animal.roar', ground(event.from))]
    case 'strikeEnd':
      return []
    case 'flareThrown':
      return [cue('flare.throw'), cue('flare.burn', ground(event.at), 0.7)]
    // Round four: your feet say how you go: a sprint loud, a crouch barely (VOICES.steps).
    case 'footstep':
      return [cue(event.stance === 'sprint' ? 'step.sprint' : event.stance === 'crouch' ? 'step.crouch' : 'step.walk', null, 0.4)]
    case 'ended':
      return [cue('sting.ending')]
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
  return events.flatMap((e) => (youDied && e.kind === 'actorDown' ? [] : cuesOf(e, hearing)))
}
