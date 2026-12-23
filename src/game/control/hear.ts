/**
 * What the control screen sounds like (R248, R250): the chair and the alarm of the move; then the room's hum, the radio
 * answering each order, engines, the rotor, darts and rounds from where they are on the screen, people, and the animals
 * by their own voices. Nothing here is the player's own: no breath, no step, no hand.
 */
import type { SoundCue, Vec3 } from '../../contract/view.ts'
import type { Spot } from '../../core/control/ground.ts'
import { about, type Escape, type Happening } from '../../core/control/state.ts'
import { createSoundPlayer, type SoundPlayer } from '../sound/sound.ts'
import { rememberedMute } from '../sound/mute.ts'
import type { SoundScene } from '../sound/scene.ts'
import type { Beat } from './controlScreen.ts'

export interface ControlSound {
  /** A cue with no place: the chair, the alarm, the desk's own. */
  play(sound: SoundCue['sound'], volume?: number, after?: number): void
  happenings(e: Escape, events: readonly Happening[]): void
  /** Each frame. `middle` and `span`: the ground on the screen. While the chair turns back the page's sound is the builder's, who is heard each frame too: only cues are played then. */
  frame(e: Escape, seconds: number, middle: Spot, span: number, beat: Beat): void
  dispose(): void
}

const at = (s: Spot): Vec3 => ({ x: s.x, y: 1, z: s.y })

export function createControlSound(headless: boolean): ControlSound {
  const player: SoundPlayer | null = headless ? null : createSoundPlayer(rememberedMute())
  let cues: SoundCue[] = []
  const last = new Map<string, number>()
  let clock = 0
  let hum = 0
  /** Not oftener than every `gap` seconds. */
  const now_ = (key: string, gap: number): boolean => { if (clock - (last.get(key) ?? -99) < gap) return false; last.set(key, clock); return true }
  const cue = (sound: SoundCue['sound'], place: Spot | null, volume: number, more: Partial<SoundCue> = {}): void => void cues.push({ sound, at: place ? at(place) : null, volume, ...more })
  return {
    play: (sound, volume = 1, after) => cue(sound, null, volume, after === undefined ? {} : { after }),
    happenings(e, events) {
      for (const h of events) {
        if (h.kind === 'noise') {
          if (h.noise === 'engine' && now_(`truck${h.by}`, 2.6)) cue('truck.arrive', h.at, 0.5)
          if (h.noise === 'rotor' && now_('rotor', 2.4)) cue('rotor.pass', h.at, 0.55)
          if (h.noise === 'scream' && now_('gasp', 0.9)) cue('park.gasp', h.at, 0.8)
        } else if (h.kind === 'shot') {
          if (h.arms === 'lethal') cue('rifle.shot', h.from, 0.5)
          else cue('dart.pop', h.from, 0.9)
        } else if (h.kind === 'guestHurt' || h.kind === 'manHurt') { cue(h.kind === 'manHurt' ? 'member.shout' : 'park.gasp', h.at, 1); if (now_('hurt', 1.5)) cue('radio.chatter', null, 0.7, { after: 0.5 }) }
        else if (h.kind === 'call') {
          const b = e.beasts[h.beast]!
          const by = b.species
          if (h.why === 'die') cue('animal.die', h.at, 0.8, { by })
          else if (h.why === 'dart') cue('animal.hurt', h.at, 0.8, { by })
          else if (h.why === 'charge') { if (now_(`charge${b.id}`, 3)) cue(b.wild.large ? 'animal.roar' : 'animal.call', h.at, 0.9, { by }) }
          else if (h.why === 'startle') cue('animal.call', h.at, 0.8, { by })
          else if (h.why === 'unseen') cue('animal.call', h.at, 0.4, { by })
        } else if (h.kind === 'asleep') cue('animal.fall', e.beasts[h.beast]!.at, 0.7, { by: e.beasts[h.beast]!.species })
        else if (h.kind === 'arrive') cue('radio.chatter', null, 0.45)
        else if (h.kind === 'done') cue(h.fate === 'dead' || h.fate === 'gone' ? 'ui.refuse' : 'gates.shut', h.at, 0.6)
      }
    },
    frame(e, seconds, middle, span, beat) {
      clock += seconds
      // Two scenes a frame made each other's beds anew sixty times a second: the guests' murmur started on every tick (isle-1, isle-2).
      if (beat === 'back') {
        player?.play(cues, null, null)
        cues = []
        return
      }
      if (clock >= hum) { cue('room.hum', null, 0.5); hum = clock + 4.4 }
      const scene: SoundScene = {
        kind: 'day', growth: 0, tune: false, guests: beat !== 'fight' ? 0 : e.guests.filter(about).length, coast: 0, centre: { x: middle.x, z: middle.y }, span: Math.max(260, span),
        pens: e.beasts.filter((b) => b.fate === null).map((b) => ({ at: { x: b.at.x, z: b.at.y }, kind: b.species, hunts: b.wild.nature === 'hunter' || b.wild.nature === 'tyrant' })),
      }
      player?.play(cues, null, scene)
      cues = []
    },
    dispose: () => player?.dispose(),
  }
}
