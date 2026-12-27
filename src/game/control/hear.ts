/**
 * What the control screen sounds like (R248, R250): the chair and the alarm of the move; then the room's hum, the radio answering each
 * order, engines, darts and live rounds from where they are on the screen, people, and the animals by their own voices. The last seconds
 * before somebody is caught tick, one each, and when he dies there is one low tone. Live rounds are the loudest thing in the room.
 * Nothing here is the player's own: no breath, no step, no hand.
 */
import type { SoundCue, Vec3 } from '../../contract/view.ts'
import type { Spot } from '../../core/control/ground.ts'
import { about, hunts, type Escape, type Happening } from '../../core/control/state.ts'
import { createSoundPlayer, type SoundPlayer } from '../sound/sound.ts'
import type { SoundScene } from '../sound/scene.ts'
import type { Beat } from './controlScreen.ts'

export interface ControlSound {
  /** A cue with no place: the chair, the alarm, the desk's own. */
  play(sound: SoundCue['sound'], volume?: number, after?: number): void
  happenings(e: Escape, events: readonly Happening[]): void
  /** The least red number on the screen, in seconds, or null: its last ones are heard go by. */
  red(seconds: number | null): void
  /** Each frame. `middle` and `span`: the ground on the screen. While the chair turns back the page's sound is the builder's, who is heard each frame too: only cues are played then. */
  frame(e: Escape, seconds: number, middle: Spot, span: number, beat: Beat): void
  dispose(): void
}

const at = (s: Spot): Vec3 => ({ x: s.x, y: 1, z: s.y })
/** Seconds of the red number that are heard. */
const TICKS_FROM = 5

export function createControlSound(): ControlSound {
  const player: SoundPlayer = createSoundPlayer()
  let cues: SoundCue[] = []
  const last = new Map<string, number>()
  let clock = 0, hum = 0, ticked = Infinity
  /** Not oftener than every `gap` seconds. */
  const now_ = (key: string, gap: number): boolean => { if (clock - (last.get(key) ?? -99) < gap) return false; last.set(key, clock); return true }
  const cue = (sound: SoundCue['sound'], place: Spot | null, volume: number, more: Partial<SoundCue> = {}): void => void cues.push({ sound, at: place ? at(place) : null, volume, ...more })
  return {
    play: (sound, volume = 1, after) => cue(sound, null, volume, after === undefined ? {} : { after }),
    red(seconds) {
      const whole = seconds === null ? Infinity : Math.ceil(seconds)
      if (whole < ticked && whole <= TICKS_FROM && whole > 0) cue('desk.tick', null, 0.45 + 0.1 * (TICKS_FROM - whole))
      ticked = whole
    },
    happenings(e, events) {
      for (const u of e.units) if (u.kind === 'team' && u.mode === 'ride' && u.moved > 1 && now_(`truck${u.id}`, 3.2)) cue('truck.arrive', u.at, 0.5)
      for (const h of events) switch (h.kind) {
        case 'shot': cue(h.arms === 'lethal' ? 'rifle.shot' : 'dart.pop', h.from, h.arms === 'lethal' ? 1 : 0.9); break
        case 'scream': if (now_('gasp', 0.9)) cue('park.gasp', h.at, 0.8); break
        case 'shout': if (now_('shout', 1.4)) cue('park.crowd', h.at, 0.8); break
        case 'killed': cue('desk.tone', null, 1); cue('park.gasp', h.at, 0.9); if (now_('hurt', 1.5)) cue('radio.chatter', null, 0.6, { after: 1.2 }); break
        case 'manHurt': cue('member.shout', h.at, 1); break
        case 'call': {
          const b = e.beasts[h.beast]!, by = b.species
          if (h.why === 'die') cue('animal.die', h.at, 0.8, { by })
          else if (h.why === 'dart') cue('animal.hurt', h.at, 0.7, { by })
          else if (h.why === 'startle') cue('animal.call', h.at, 0.9, { by })
          else if (now_(`charge${b.id}`, 3)) cue(b.wild.large ? 'animal.roar' : 'animal.call', h.at, 0.9, { by })
          break
        }
        case 'asleep': cue('animal.fall', e.beasts[h.beast]!.at, 0.8, { by: e.beasts[h.beast]!.species }); break
        case 'arrive': cue('radio.chatter', null, 0.45); break
        case 'gate': cue(h.to === 'open' ? 'gates.open' : 'gates.shut', e.gates[h.gate]!.at, h.to === 'broken' ? 1 : 0.5); if (h.to === 'broken') cue('gate.hit', e.gates[h.gate]!.at, 0.9); break
        case 'cleared': cue('ui.place', null, 0.5); break
        case 'done': if (h.fate === 'gone') cue('ui.refuse', h.at, 0.6)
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
        pens: e.beasts.filter((b) => b.fate === null).map((b) => ({ at: { x: b.at.x, z: b.at.y }, kind: b.species, hunts: hunts(b) })),
      }
      player.play(cues, null, scene)
      cues = []
    },
    dispose: () => player.dispose(),
  }
}
