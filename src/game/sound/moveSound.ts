/**
 * Unit `shell`. Sound nine: the move heard (R148, R150; the builder's event names, asks/sound.md 09:40Z). The move's
 * screen (src/game/move/moveScreen.ts, the test page only) tells this each frame where the move stands: core's
 * MoveState, the card at the front of its queue, and whether a refusal's ticket is up. This hears the change since
 * the last frame (moveSoundsFor, pure) over the zoo's bed, through the page's one engine. The plain page never
 * loads this file (plainAddress.test.ts).
 */
import type { SoundCue, SoundName } from '../../contract/view.ts'
import { MOVE_SOUND } from '../../core/data/sound.ts'
import { MOVE_LINES, type MoveLineId } from '../../core/data/theMove.ts'
import type { MoveState } from '../../core/frontback/move.ts'
import { fbSceneOf } from './dayScene.ts'
import type { DayCue } from './dayVoices.ts'
import { mountMute, rememberedMute } from './mute.ts'
import { createSoundPlayer } from './sound.ts'

export interface MoveFrame {
  readonly state: MoveState
  /** The card the screen shows now, the front of its queue; null with none up. */
  readonly front: MoveLineId | null
  /** A refused click's ticket is up (the lobbyists unaffordable). */
  readonly refused: boolean
  /**
   * Sound fourteen (stranger Y, whole-y: "The closure year's dead click on a pen makes no sound at all, where every earlier
   * screen clicked"): how many clicks on the page so far landed on nothing that answers (a pen's sign of the zoo behind);
   * each one more is answered by the refusal, "not now". The screen's to count; absent, none.
   */
  readonly dead?: number
}

/**
 * Each line's sound, heard as its card comes to the front or as it is said in the chat (MOVE_LINES[id].show):
 * the news a brass band's up and a trombone's shrug, the clock a desk timer wound, the assistant's passing lines his
 * bloop, the lease signed, and the resorts (what the island is for) a steel drum, the island's own.
 */
const LINE: Readonly<Record<MoveLineId, DayCue>> = {
  goodNews: 'move.good',
  badNews: 'move.bad',
  clock: 'move.clock',
  nothingGreat: 'advisor.say',
  noDice: 'advisor.say',
  lease: 'move.lease',
  resorts: 'move.island',
}

const at = (sound: SoundName, order: number, more = 0): SoundCue => ({ sound, at: null, volume: 1, ...(order > 0 || more > 0 ? { after: order * MOVE_SOUND.gapSeconds + more } : {}) })

/** What the move sounds from one frame to the next; `before` null on the screen's first frame. */
export function moveSoundsFor(before: MoveFrame | null, after: MoveFrame): SoundCue[] {
  const was = before?.state
  const now = after.state
  const heard: SoundName[] = []
  if (was && now.month > was.month) heard.push('park.month')
  if (was && was.paid === null && now.paid !== null) heard.push('move.lobby')
  // The builder (10:44Z): the seal pressed on the notice MOVE_SOUND.sealSeconds after the noDice line, as it is drawn.
  let sealAt = -1
  for (const id of now.said.slice(was ? was.said.length : 0)) {
    if (MOVE_LINES[id].show !== 'chat') continue
    if (id === 'noDice') sealAt = heard.length
    heard.push(LINE[id])
  }
  if (after.front !== null && after.front !== before?.front) heard.push(LINE[after.front])
  // The builder (10:44Z, R156): the clock's notice put away at month 0 brings the assistant's "I'm looking for options."
  // as a chat line with no id of its own: his bloop, in place of the card put away.
  else if (before?.front === 'clock' && after.front === null && now.month === 0) heard.push('advisor.say')
  // The last card put away (one fronted after it speaks for itself), as a letter put away by day.
  else if (before?.front && after.front === null) heard.push('ui.card')
  if (was && !was.moved && now.moved) heard.push('ui.letter')
  if ((after.refused && !before?.refused) || (after.dead ?? 0) > (before?.dead ?? 0)) heard.push('ui.refuse')
  return [...heard.map((sound, i) => at(sound, i)), ...(sealAt >= 0 ? [at('move.seal', sealAt, MOVE_SOUND.sealSeconds)] : [])]
}

export interface MoveSound {
  frame(now: MoveFrame): void
  dispose(): void
}

/** The move's sound on the page, with the mute button; none headless. */
export function createMoveSound(headless: boolean): MoveSound | null {
  if (headless) return null
  const player = createSoundPlayer(rememberedMute())
  const mute = mountMute(player)
  let last: MoveFrame | null = null
  return {
    frame(now) {
      const cues = moveSoundsFor(last, now)
      last = now
      player.play(cues, null, fbSceneOf({ park: now.state.park, dayShare: null, card: now.front !== null, morning: false, framed: null }))
    },
    dispose() {
      mute.remove()
      player.dispose()
    },
  }
}
