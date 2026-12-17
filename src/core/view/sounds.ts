/** Unit `shell`. Which sounds the events of one advance start. */
import type { GameEvent } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { SoundCue, SoundName, Vec3 } from '../../contract/view.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'

const ground = (p: Vec2): Vec3 => ({ x: p.x, y: 0, z: p.z })
const atCell = (cell: SiteCell): Vec3 => ground(cellCentreWorld(cell, CELL_WORLD_METRES))
const cue = (sound: SoundName, at: Vec3 | null = null, volume = 1): SoundCue => ({ sound, at, volume })

/** The cues one event starts; most start one, some none. */
function cuesOf(event: GameEvent): SoundCue[] {
  switch (event.kind) {
    // the builder
    case 'placed':
      return [cue('ui.cash')]
    case 'removed':
      return [cue('ui.click')]
    case 'riskTaken':
      return [cue('ui.refuse', null, 0.6)]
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
    case 'dayStarted':
      return [cue('park.crowd', null, 0.5)]
    case 'dayEnded':
      return [cue('ui.card', null, 0.5)]
    // the breach
    case 'shot':
      return [cue('rifle.shot', ground(event.from))]
    case 'dryFire':
      return [cue('rifle.dry')]
    case 'actorDown':
      return [cue('animal.die')]
    case 'packAlerted':
      return [cue('pack.chitter')]
    case 'leap':
      return [cue('pack.chitter', null, 0.8)]
    case 'charge':
      return [cue('animal.charge', ground(event.at))]
    // A large animal's attack begins, heard where it stands (gameplay lane; look may pick a better sound)
    case 'windup':
      return [cue('animal.roar', ground(event.at), event.attack === 'charge' ? 0.8 : 0.5)]
    case 'hit':
      if (event.hit.takenBy === 'player') return [cue('player.die')]
      return event.hit.died ? [cue('member.shout'), cue('member.die')] : [cue('member.shout')]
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
      if (event.state === 'warning') return [cue('animal.hiss', ground(event.at), 0.6)]
      if (event.state === 'hostile' && event.by !== 'companion') return [cue('animal.call', ground(event.at), 0.6)]
      return []
    case 'noise':
      return []
    // R77: the member who steps in front of you is heard where they step (gameplay lane; look may pick a better sound)
    case 'steppedIn':
      return [cue('member.shout', ground(event.at))]
    // R72: the small ones running from a loud act, heard where each one stood (gameplay lane; look may pick a better sound).
    // R81: their footfalls, not the chitter, which belongs to a pack that has turned (gameplay lane, 2026-12-17).
    case 'scatter':
      return [cue('animal.step', ground(event.at), 0.4)]
    // R80: no rifle is heard by a player who has none (gameplay lane, 2026-12-17)
    case 'reloaded':
      return event.armed ? [cue('rifle.reload')] : []
    case 'saved':
      return [cue('station.save', atCell(event.at))]
    case 'refilled':
      return [cue('station.refill')]
    case 'holdProgress':
      return []
    case 'relayOn':
      return [cue('relay.on')]
    case 'doorOpen':
      return [cue('door.open')]
    case 'rollCall':
      return [cue('radio.rollCall')]
    case 'headlineCall':
      return [cue('animal.call', ground(event.from))]
    case 'strikeStart':
      return [cue('sting.strike'), cue('animal.roar', ground(event.from))]
    case 'strikeEnd':
      return []
    case 'flareThrown':
      return [cue('flare.throw'), cue('flare.burn', ground(event.at), 0.7)]
    case 'footstep':
      return event.stance === 'crouch' ? [] : [cue(event.stance === 'sprint' ? 'step.sprint' : 'step.walk', null, 0.4)]
    case 'ended':
      return [cue('sting.ending')]
    case 'actChanged':
      return [cue('ui.card')]
  }
}

export function soundsFor(events: readonly GameEvent[]): SoundCue[] {
  return events.flatMap(cuesOf)
}
