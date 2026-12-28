/**
 * lane/no-screen, 2026-12-22 (R239): what the night with no screen says aloud (src/core/data/speech.ts), from its events: the
 * radio's answer from the radio, the character's lines, the roll call each man for himself, a guard's shout as he runs in, and after a man
 * is lost his name and those who are left. The cues that stood in for voices (the garbled radio, the roll call's tones) give way
 * to them. Pure: the same events say the same lines.
 */
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { SoundCue } from '../../contract/view.ts'
import { LOOK_IN, REVOLVER, TAKING_UP } from '../data/ownHands.ts'
import { SPEECH, secondsOf } from '../data/speech.ts'
import { TERMINAL } from '../data/terminal.ts'
import { nameAfter } from '../breach/townRoad.ts'
import { groundAt } from '../ground/world.ts'

const say = (line: string, after: number, at: SoundCue['at'] = null): SoundCue => ({ sound: 'voice.say', at, volume: 1, line, after })

/** 453: what holds an area's gate, as he puts it together: after the radio has told him that nobody flies tonight, or with his hand on the locked gate. */
export const HELD_BY = { radio: ['you.roads', 'you.gates', 'you.below', 'you.pen'], gate: ['you.shut', 'you.below', 'you.pen'] } as const
/** Its pieces one after another, each a line of its own that waits, is broken off and taken up again by itself. */
export function findsOut(pieces: readonly string[]): SoundCue[] {
  let t: number = SPEECH.heldAfter
  const rests = SPEECH.thinks.slice(-(pieces.length - 1))
  return pieces.map((line, i) => { const cue = say(line, t); t += secondsOf(line) + (rests[i] ?? 0); return cue })
}

/** `cues`, the frame's own, with what is spoken in it. */
export function spoken(act: BreachAct, events: readonly GameEvent[], cues: readonly SoundCue[]): SoundCue[] {
  const b = act.breach
  if (b.hands === undefined) return [...cues]
  const has = (kind: GameEvent['kind']): boolean => events.some((e) => e.kind === kind)
  // The tones and the garble that stood for voices: the roll call's answers, and the radio's chatter under its answer.
  // And the revolver taken from the guard post has no slide to check: its six go in one by one and it is shut (R271).
  const out = cues.filter((c) => !(c.sound === 'radio.rollCall' && c.count !== 0) && !(c.sound === 'radio.chatter' && has('radio')))
    .flatMap((c): SoundCue[] => (c.sound !== 'pistol.take' ? [c] : !TAKING_UP.on ? [{ ...c, sound: 'revolver.open', after: 0.25 }, { ...c, sound: 'revolver.shut', after: 0.95 }]
      : [...Array.from({ length: REVOLVER.chambers }).flatMap((_, i): SoundCue[] => [
          { ...c, sound: 'revolver.round', after: TAKING_UP.liftSeconds + (i + TAKING_UP.home) * TAKING_UP.roundSeconds - LOOK_IN.slideSeconds }, { ...c, sound: 'revolver.turn', after: TAKING_UP.liftSeconds + (i + 1) * TAKING_UP.roundSeconds },
        ]), { ...c, sound: 'revolver.shut', after: TAKING_UP.liftSeconds + REVOLVER.chambers * TAKING_UP.roundSeconds + 0.8 * TAKING_UP.shutSeconds }]))
  /** Those with you now, one after another, from `after`; returns when the last has done. */
  const each = (kind: 'here' | 'still', after: number): number => {
    let t = after
    for (const m of b.withYou) {
      out.push(say(`${kind}.${m}`, t))
      t += secondsOf(`${kind}.${m}`) + SPEECH.rollGap
    }
    return t
  }
  for (const e of events) {
    switch (e.kind) {
      case 'rollCall': {
        const done = each('here', SPEECH.rollAfter)
        // R266: and what you make for, once they have answered.
        if (act.level.rooms !== undefined) out.push(say('you.out', done + SPEECH.outAfter))
        // Those who do not answer: the channel left open after the rest (sound eight's `count` 0).
        const open = out.findIndex((c) => c.sound === 'radio.rollCall')
        if (open >= 0) out[open] = { ...out[open]!, after: done + 0.3 }
        break
      }
      case 'deskAsks':
        out.push(say(`call.${e.member}.${e.asks}`, 0, { x: e.at.x, y: 1, z: e.at.z }))
        break
      case 'radio':
        out.push(say(`radio.${e.why}`, SPEECH.radioAfter, { x: e.at.x, y: 1, z: e.at.z }))
        break
      case 'wrecksFound':
        out.push(say('you.wreck', SPEECH.wreckAfter))
        break
      case 'lockdown':
        // 371 (playtest far-8: "'I have to go in through a pen' for the second time: 3 of 10, the same again"): what holds the gates he says once in a night. If he stands long at a later one he says it again (`gateStill`).
        if ((act.journey?.done.length ?? 0) > 0) break
        out.push(...(act.journey === undefined ? [say(e.at === 'town' ? 'you.locked' : 'you.lockdown', SPEECH.heldAfter)] : findsOut(HELD_BY[e.at === 'town' ? 'gate' : 'radio'])))
        break
      case 'wires':
        if (e.bids === true) out.push(say('you.room', SPEECH.letGoAfter))
        if (e.what === 'stings') out.push(say('you.wet', SPEECH.bitAfter))
        break
      case 'gateStill':
        // 475: the whole of it is said once a night. At the landing's own gate, who was told at the airfield says what he has his hand on; in the areas after it he knows, and its chain rattles and that is all.
        if (act.journey === undefined) out.push(say('you.locked', SPEECH.heldAfter))
        else if (act.journey.done.length === 0) out.push(say('you.shut', SPEECH.heldAfter))
        break
      case 'hurt':
        if (e.first === true) out.push(say('you.hurt', SPEECH.hurtAfter))
        break
      case 'jobPulled': {
        // Counted aloud once you know what they are for.
        if (b.mapNight?.lockdown === undefined) break
        // R339: on the journey it is the areas that are counted, and the last of them is the last.
        const j = act.journey, [done, needed] = j === undefined ? [e.done, e.needed] : [j.done.length + 1, j.areas.length]
        const line = j !== undefined && done === 1 && needed > 1 ? 'you.road' : done >= needed ? 'you.last' : (['you.one', 'you.two', 'you.three', 'you.four'] as const)[done - 1]
        if (line !== undefined) out.push(say(line, has('sensorOut') ? TERMINAL.slat + SPEECH.boltAfter : SPEECH.jobAfter))
        break
      }
      case 'firstTime':
        if (e.what === 'eye') { out.push(say(e.by === undefined ? 'you.eye' : `eye.${e.by}`, SPEECH.eyeAfter)); break }
        out.push(say(({ low: 'you.low', hatch: 'you.hatch', room: 'you.room', roll: 'you.roll' } as const)[e.what], e.what === 'room' ? SPEECH.roomAfter : e.what === 'roll' ? 0 : SPEECH.seenAfter))
        break
      case 'manHeard':
        // Down the pipe he stands at, out loud; else by the radio, or the piece at his ear.
        out.push(e.there === true ? say(`there.${e.by}`, 0, { x: act.breach.player.at.x, y: 1.4, z: act.breach.player.at.z }) : say(`still.${e.by}`, 0))
        break
      case 'ofTheirs':
        // R413: on his radio. After a call the animal has done first; with the gun coming up at one of his there is no moment to lose.
        out.push(say(e.of !== undefined ? `${e.line}.${e.of}.${e.by}` : e.line.startsWith('own.') ? e.line : `${e.line}.${e.by}`, e.call === true ? SPEECH.answeredAfter : e.line === 'mine' ? 0 : SPEECH.seenAfter))
        break
      case 'townName':
        // R355: nobody says why there is a silence. He says the name into the end of it.
        out.push(e.lost === true ? say(`gone.${e.member}`, nameAfter(e.member)) : say(`there.${e.member}`, 0, { x: e.at.x, y: groundAt(act.level, e.at) + 1.6, z: e.at.z }))
        break
      case 'townOwes':
        // R403: to his face, what he said on the radio. The rest of what they do is done and not said.
        if (e.how === 'says') out.push(say(`near.${e.member}`, 0, { x: e.at.x, y: groundAt(act.level, e.at) + 1.6, z: e.at.z }))
        break
      case 'dryFire': {
        const nothing = b.rounds === 0 && b.hands.loose === 0 && (b.mapNight?.holstered?.rounds ?? 0) === 0
        if (nothing) out.push(say('you.dry', SPEECH.dryAfter))
        break
      }
      case 'guardSaves': {
        const shot = cues.find((c) => c.sound === 'member.rifle')
        const from = cues.filter((c) => c.sound === 'member.boot')[1] ?? shot
        const down = cues.find((c) => c.sound === 'member.die')?.after ?? e.downInSeconds
        if (from) out.push(say(`shout.${e.member}`, (shot?.after ?? 0) + SPEECH.shoutAfter, from.at))
        const lost = down + SPEECH.lostAfter
        out.push(say(`lost.${e.member}`, lost))
        // R334: in the control room nobody has answered yet; what you say is what it cost him.
        if (e.by === 'opening') out.push(say('you.moved', lost + secondsOf(`lost.${e.member}`) + SPEECH.movedAfter))
        else each('still', lost + secondsOf(`lost.${e.member}`) + SPEECH.stillAfter)
        break
      }
    }
  }
  return out
}
