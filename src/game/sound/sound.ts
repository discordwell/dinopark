/**
 * Unit `shell`. The game's sound, live: one AudioContext started by the player's first click or key,
 * and the engine (engine.ts) fed each frame with the frame's cues, where you are and the scene
 * (scene.ts). Every sound is synthesised (voices.ts, beds.ts, tune.ts); there are no sound files.
 */
import type { SoundCue } from '../../contract/view.ts'
import type { Heard, Listener } from './engine.ts'
import { createEngine, type Engine } from './engine.ts'
import { createFlightClock } from './wayOut.ts'
import { rememberedEars, type EarsMode } from './out.ts'
import type { SoundScene } from './scene.ts'

export { placeCue, type Listener } from './engine.ts'

export interface SoundPlayer {
  /** `scene` null: the cues alone, in whatever scene another of the page's players has set. */
  play(cues: readonly SoundCue[], listener: Listener | null, scene: SoundScene | null): void
  readonly muted: boolean
  setMuted(muted: boolean): void
  /** Sound fifteen (EARS_OUT): speakers or headphones, for the whole page. */
  readonly ears: EarsMode
  setEars(mode: EarsMode): void
  dispose(): void
}

/** Events that can carry the player's gesture: the AudioContext starts or resumes only inside one. */
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const

/**
 * What a driver reads of the sounds started (tools/proof/hand.ts `op=heard`): when a page sets
 * `window.__heard` to an array, each cue started is pushed to it by name, loudness and side, and each held
 * sound (an animal eating) as it starts and as it stops (`animal.feed:stop`). Round six (stranger local-2:
 * "almost every sound in the heard list said 'ahead', even when the thing was plainly beside me"): a cue also
 * says how far ahead it is (1 ahead, -1 behind) and how many metres off, and `placed` false for one with no place
 * (your hands, your death, the radio), which is at you and not ahead.
 */
type HeardLog = { t: number; key: string; pan: number; gain: number; ahead?: number; metres?: number; placed?: boolean; over?: true }[]

/**
 * The page's one AudioContext and engine, shared by every player on it: the builder's, the night's and the
 * morning's (round five). One engine hears the day go and the night come, so the cut is the frame the night
 * begins and not the gap while the night is made, and the night never waits for a key to be heard.
 */
let page: { readonly context: AudioContext; readonly engine: Engine } | null = null
/** The scene the page's engine was given last, by any of its players. */
let sceneNow: SoundScene = { kind: 'quiet' }
/** The players on the page now; with none left (the page's game gone), the engine goes quiet. */
let live = 0

/**
 * The page's sound starts inside the player's first click or key press, since a browser refuses one started earlier and
 * warns. Sound thirteen (?day=island opened on a saved run: its Continue was the page's first click, made before the move
 * had a player, so the move's first card, its brass band, went unheard until a second click): every click or key on the
 * page can start it, whether a player is on the page yet or not.
 */
function wake(): void {
  if (navigator.userActivation && !navigator.userActivation.isActive) return
  if (!page) {
    const context = new AudioContext({ latencyHint: 'playback' })
    page = { context, engine: createEngine(context, context.destination, Math.floor(Math.random() * 2 ** 31)) }
    page.engine.setMuted(muting, context.currentTime)
    page.engine.setEars(earsNow)
  }
  if (page.context.state === 'suspended') void page.context.resume().catch(() => {})
}
/** Whether the newest player on the page is muted (the page's sound starts so). */
let muting = false
/**
 * Sound fifteen: speakers or headphones, the page's (remembered, or the address's `?ears=`), read with the first player as
 * the mute is, never on loading: a headless run touches no storage while it plays (tools/save-check.ts).
 */
let earsNow: EarsMode = 'speakers'
let earsRead = false
if (typeof window !== 'undefined') for (const type of GESTURES) window.addEventListener(type, wake, { capture: true })

/**
 * A player of the page's sound. Until the page's AudioContext runs (wake), cues are dropped rather than queued for one
 * loud burst. A player created after it runs (the night after the builder, the move after a Continue) hears from its
 * first frame.
 */
export function createSoundPlayer(muted = false): SoundPlayer {
  let quiet = muted
  let gone = false
  live++
  muting = quiet
  if (page) page.engine.setMuted(quiet, page.context.currentTime)
  if (!earsRead) {
    earsRead = true
    earsNow = rememberedEars()
    if (page) page.engine.setEars(earsNow)
  }
  // Edited by gameplay, round twenty-four (Addendum 33 item 4: "every member.* sound of a save arrived at one timestamp"): a
  // cue started for later (`after`, a man's scene on its clock) is logged when it is heard, at the time it is heard, not
  // when it was started; the audio was already scheduled so.
  let later: HeardLog = []
  const heardLog = (key: string, heard: { readonly pan: number; readonly gain: number; readonly ahead?: number; readonly metres?: number; readonly over?: true }, placed?: boolean, after = 0): void => {
    const into = (window as unknown as { __heard?: HeardLog }).__heard
    const entry = { t: performance.now() + Math.max(0, after) * 1000, key, pan: heard.pan, gain: heard.gain, ...(placed === undefined ? {} : { ahead: heard.ahead ?? 1, metres: heard.metres ?? 0, placed, ...(heard.over === undefined ? {} : { over: true as const }) }) }
    if (!Array.isArray(into)) return
    if (after > 0) later = [...later, entry]
    else into.push(entry)
  }
  const heardNow = (): void => {
    const into = (window as unknown as { __heard?: HeardLog }).__heard
    if (later.length === 0 || !Array.isArray(into)) return
    const now = performance.now()
    into.push(...later.filter((h) => h.t <= now).sort((a, b) => a.t - b.t))
    later = later.filter((h) => h.t > now)
  }
  const log = (cue: SoundCue, heard: Heard, placed: boolean): void => heardLog(heard.as ? `${cue.sound}:${heard.as}` : cue.sound, heard, placed, cue.after ?? 0)

  // Sound eleven: the helicopter's flight by the screen's clock, kept from the first frame whether the sound runs yet or not.
  const flown = createFlightClock()
  return {
    play(cues, listener, given) {
      if (given === null) {
        if (gone || page?.context.state !== 'running') return
        heardNow()
        const now = page.context.currentTime
        for (const cue of cues) { const heard = page.engine.cue(cue, sceneNow, listener, now); if (heard) log(cue, heard, cue.at !== null && listener !== null) }
        return
      }
      const wayOut = given.kind === 'night' ? flown(given.wayOut, performance.now() / 1000) : undefined
      const scene = given.kind === 'night' && wayOut ? { ...given, wayOut } : given
      // tools/film: every frame's sound as the engine is given it, for a film's sound rendered offline (src/soundpage/timeline.ts).
      const tape = (window as unknown as { __tape?: unknown[] }).__tape
      if (Array.isArray(tape) && !gone) tape.push({ t: performance.now() / 1000, scene, listener, cues })
      if (gone || page?.context.state !== 'running') return
      heardNow()
      const { context, engine } = page
      const now = context.currentTime
      sceneNow = scene
      for (const h of engine.update(scene, listener, now)) heardLog(h.key, h, h.placed)
      for (const cue of cues) {
        const heard = engine.cue(cue, scene, listener, now)
        if (heard) log(cue, heard, cue.at !== null && listener !== null)
      }
    },
    get muted() {
      return quiet
    },
    get ears() {
      return earsNow
    },
    setEars(next) {
      earsNow = next
      page?.engine.setEars(next)
    },
    setMuted(next) {
      quiet = next
      if (!gone) muting = next
      if (page && !gone) page.engine.setMuted(next, page.context.currentTime)
    },
    dispose() {
      if (gone) return
      gone = true
      live--
      // The next player is made in the same task when one half hands the page to the other (the cut, the
      // morning): it takes the sound on from its first frame. With none, what was playing stops.
      setTimeout(() => {
        if (live === 0 && page) page.engine.update({ kind: 'quiet' }, null, page.context.currentTime)
      }, 0)
    },
  }
}
