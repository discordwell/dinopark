// Records what the game would play, from real play: a scripted player plays the real rules in Node,
// and each advance's view gives the cues the screen would start (the same soundsOf and keyed
// moments as src/game/app/hooks.ts), the scene the beds would hear (src/game/sound/scene.ts) and
// where you stand. Writes a timeline that tools/sound/render.ts renders through the game's engine.
//
//   node tools/sound/record.ts <window> [persona] [seed] [profile] [out.json]   (profile: skilled | firstTimer, the night's player)
//   window: start   the first two minutes of a new game, at a person's pace (BUILD_SECONDS a command)
//           day2    a minute of the open park from the start of day two
//           cut     the IPO card, the cut and the minute after it
//           death   the 20 seconds before the first death of the player in the night and 4 after
//           hit     the 20 seconds before the first blow in the night, whoever takes it (R116: the detail first), and 4 after
//           night   a minute of night from 30 s after the map is in hand
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { GameEvent, GameState } from '../../src/contract/game.ts'
import type { ScreenView, SoundCue } from '../../src/contract/view.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame, newGame } from '../../src/core/game.ts'
import { seedOf } from '../../src/core/ids.ts'
import { scriptedInput } from '../../src/core/scripted/run.ts'
import { FRESH_MIND, nextBreachStep } from '../../src/core/scripted/breachBot.ts'
import { playStyleOf, type Persona } from '../../src/core/scripted/personas.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { soundsFor } from '../../src/core/view/sounds.ts'
import { IDLE_UI, viewOf } from '../../src/core/view/screen.ts'
import { createOpeningSounds } from '../../src/game/fp/opening/sounds.ts'
import type { Listener } from '../../src/game/sound/engine.ts'
import { sceneOf } from '../../src/game/sound/scene.ts'
import type { Timeline } from '../../src/soundpage/timeline.ts'

const [window = 'start', persona = 'careful', seedArg = '1', profile = 'skilled', outArg] = process.argv.slice(2)
const out = resolve(outArg ?? `.audit/sound/play/${window}-${persona}-${seedArg}-${profile}.json`)
/** Seconds a person takes over a builder command or a card, on average: reading, choosing, placing. */
const BUILD_SECONDS = 6
const CARD_SECONDS = 8
const SLICE = 0.1

// The shell's own reading of a view, as src/game/app/hooks.ts has it.
const listenerOf = (view: ScreenView): Listener | null => (view.screen === 'firstPerson' ? { ...view.view.camera.at, yaw: view.view.camera.yaw } : null)
const cuesOf = (view: ScreenView, events: readonly GameEvent[]): readonly SoundCue[] => (view.screen !== 'card' ? view.view.sounds : soundsFor(events))

type Frame = { t: number; scene: Timeline['slices'][number]['scene']; listener: Listener | null; cues: SoundCue[] }
let state: GameState = newGame(seedOf(Number(seedArg)))
const opening = createOpeningSounds()
let clock = 0
const frames: Frame[] = []
let lastSlice = -Infinity
/** The first moment of the window, once found; frames before it are dropped as they age. */
let from: number | null = window === 'start' ? 0 : null
let length = window === 'start' ? 120 : window === 'death' ? 24 : 60
let mapAt: number | null = null
const keepSeconds = 25

function seconds(before: GameState): number {
  if (before.act === 'operations' || before.act === 'breach') return 1 / TICK_HZ
  if (before.act === 'demoDay' || before.act === 'ipo') return CARD_SECONDS
  return BUILD_SECONDS
}

let mind = FRESH_MIND
const plan = playStyleOf(persona as Persona)
for (let inputs = 0; inputs < 2_000_000 && state.act !== 'ending'; inputs++) {
  const before = state
  let input = state.act === 'breach' ? null : scriptedInput(state, persona as Persona)
  if (state.act === 'breach') {
    const step = nextBreachStep(state, plan.skill, plan.atStrongpoint, profile as BreachProfile, mind)
    mind = step.mind
    input = { act: 'breach', input: step.input }
  }
  const result = advanceGame(state, input!)
  if (!result.ok) throw new Error(`refused: ${JSON.stringify(result)}`)
  state = result.state
  const events = result.events
  clock += seconds(before)
  // The window's start, by what just happened.
  if (from === null) {
    if (window === 'day2' && events.some((e) => e.kind === 'dayStarted' && e.day === 2)) from = clock
    if (window === 'cut' && state.act === 'ipo') from = clock
    if (window === 'night' && state.act === 'breach' && state.breach.map && mapAt === null) mapAt = clock
    if (window === 'night' && mapAt !== null && clock - mapAt > 30) from = clock
    if ((window === 'death' && events.some((e) => e.kind === 'hit' && e.hit.takenBy === 'player')) || (window === 'hit' && events.some((e) => e.kind === 'hit'))) {
      from = clock - 20
      length = 24
    }
  }
  // Views only where they can be heard: the window, and a ring before a death.
  const wanted = from !== null || window === 'death' || (window === 'hit' && state.act === 'breach') || (window === 'night' && state.act === 'breach') || (window === 'cut' && state.act === 'ipo')
  if (!wanted) continue
  const view = viewOf(state, IDLE_UI, events)
  const cues = [...cuesOf(view, events), ...opening(view)]
  if (cues.length || clock - lastSlice >= SLICE) {
    frames.push({ t: clock, scene: sceneOf(state, view), listener: listenerOf(view), cues })
    lastSlice = clock
  }
  if (from === null) while (frames.length && frames[0]!.t < clock - keepSeconds) frames.shift()
  if (from !== null && clock > from + length) break
}
if (from === null) throw new Error(`the ${window} window never came (act ${state.act})`)
const start = from
const inside = frames.filter((f) => f.t >= start && f.t <= start + length)
const timeline: Timeline = {
  seconds: length,
  slices: inside.map((f) => ({ t: f.t - start, scene: f.scene, listener: f.listener })),
  cues: inside.flatMap((f) => f.cues.map((cue) => ({ t: f.t - start, cue }))),
}
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify(timeline))
const tally = new Map<string, number>()
for (const { cue } of timeline.cues) tally.set(cue.sound, (tally.get(cue.sound) ?? 0) + 1)
console.log(`${out}: ${length} s from ${start.toFixed(1)} s, ${timeline.slices.length} slices, ${timeline.cues.length} cues`)
console.log([...tally].map(([k, n]) => `${k} ${n}`).join(', '))
