/**
 * The running zoo heard (R245): the builder's own sounds for the hand and what is built (src/core/view/sounds.ts), the
 * day's crowd as large as the people inside, the gate's chime as it opens, and the clock's news as they come.
 */
import type { SpeciesId } from '../../contract/park.ts'
import type { SoundCue, SoundName } from '../../contract/view.ts'
import { DAY_VOICES, FB_SOUND } from '../../core/data/sound.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import type { RunEvent, Timed } from '../../core/running/state.ts'
import { builtSounds, fbHandSounds, starSounds, type FbHand } from '../../core/view/daySounds.ts'
import { fbSceneOf, framedBy, latticeCells, type Framed } from '../sound/dayScene.ts'
import { mountCorner } from '../sound/corner.ts'
import { createSoundPlayer } from '../sound/sound.ts'

export interface RunHeard {
  readonly park: FbPark
  readonly hand: FbHand
  /** A click was taken this frame. */
  readonly acted: boolean
  /** The clock's events since the last frame. */
  readonly events: readonly Timed<RunEvent>[]
  /** Guests inside now, and whether the gate is open. */
  readonly inside: number
  readonly open: boolean
  readonly paused: boolean
  /** The town's last evening (R382), which has a music of its own: the zoo's tune is silent, and the till. */
  readonly evening?: boolean
  readonly screenAt: (cell: number) => { x: number; y: number } | null
}

export interface RunSound {
  frame(now: RunHeard): void
  /** One sound of the page's own (a refusal, a button). */
  play(sound: SoundName, volume?: number, more?: Pick<SoundCue, 'count' | 'beat'> & { readonly at?: { x: number; z: number } }): void
  /** An animal calls to the people at its rail, from where it is. */
  call(species: SpeciesId, x: number, z: number): void
  /** One cries out at a train, louder: a roar, or its call. */
  cry(species: SpeciesId, how: 'roar' | 'call', x: number, z: number): void
  dispose(): void
}

const CELLS = latticeCells(FB_SOUND.viewStride)
/** The till is heard at most this often: money comes in all day. */
const TILL_SECONDS = 9
/** And one animal calling to its platform. */
const CALL_SECONDS = 8
const cue = (sound: SoundName, volume = 1): SoundCue => ({ sound, at: null, volume })
const STAMP = { met: 'verdict.met', late: 'verdict.late', bridge: 'verdict.bridge', missed: 'verdict.missed' } as const

export function createRunSound(headless: boolean): RunSound | null {
  if (headless) return null
  const player = createSoundPlayer()
  const corner = mountCorner(player)
  let last: { park: FbPark; hand: FbHand } | null = null
  let framed: Framed | null = null
  let lookedAt = -Infinity, handAt = -Infinity, advisorAt = -Infinity, tillAt = -Infinity, calledAt = -Infinity
  const asked: SoundCue[] = []
  const later: { cue: SoundCue; due: number }[] = []
  return {
    frame(n) {
      const now = performance.now() / 1000
      if (now - lookedAt >= FB_SOUND.viewSeconds) {
        framed = framedBy(CELLS, n.screenAt, window.innerWidth, window.innerHeight) ?? framed
        lookedAt = now
      }
      const cues: SoundCue[] = asked.splice(0)
      if (last) {
        if (n.acted) cues.push(...builtSounds(last.park, n.park), ...starSounds(last.park, n.park))
        for (const c of fbHandSounds(last.hand, n.hand, n.acted)) {
          if (c.sound === 'hand.ok' || c.sound === 'hand.no') {
            if (now - handAt < FB_SOUND.handSeconds) continue
            handAt = now
          }
          if (c.sound === 'advisor.say') {
            if (now - advisorAt >= FB_SOUND.advisorSeconds) {
              advisorAt = now
              later.push({ cue: cue('advisor.say'), due: now + DAY_VOICES.advisor.delaySeconds })
            }
            continue
          }
          cues.push(c)
        }
      }
      for (const e of n.events) {
        if (e.kind === 'letter') cues.push(cue('ui.letter'))
        else if (e.kind === 'stamp') cues.push(cue(STAMP[e.stamp]))
        else if (e.kind === 'morning') cues.push(cue('park.chime', 0.7))
        else if (e.kind === 'out') cues.push(cue('park.siren'), cue('park.gasp'))
        else if (e.kind === 'spend') cues.push(cue('island.coin', 0.35))
        else if (e.kind === 'pay' && !n.evening && now - tillAt > TILL_SECONDS) {
          tillAt = now
          cues.push(cue('ui.cash', 0.3))
        }
      }
      while (later.length && later[0]!.due <= now) cues.push(later.shift()!.cue)
      last = { park: n.park, hand: n.hand }
      const scene = fbSceneOf({ park: n.park, dayShare: n.open ? 1 : null, card: false, morning: false, framed })
      player.play(cues, null, { ...scene, ...(n.evening ? { tune: false } : {}), guests: n.paused ? 0 : Math.round(n.inside / FB_SOUND.perWalker) })
    },
    play: (sound, volume = 1, more) => void asked.push({ ...cue(sound, volume), ...(more?.count === undefined ? {} : { count: more.count }), ...(more?.beat === undefined ? {} : { beat: more.beat }), ...(more?.at ? { at: { x: more.at.x, y: 4, z: more.at.z } } : {}) }),
    call(by, x, z) {
      const now = performance.now() / 1000
      if (now - calledAt < CALL_SECONDS) return
      calledAt = now
      asked.push({ sound: 'animal.call', at: { x, y: 2, z }, volume: 0.4, by })
    },
    cry: (by, how, x, z) => void asked.push({ sound: how === 'roar' ? 'animal.roar' : 'animal.call', at: { x, y: 2, z }, volume: how === 'roar' ? 0.7 : 0.6, by }),
    dispose() {
      corner.remove()
      player.dispose()
    },
  }
}
