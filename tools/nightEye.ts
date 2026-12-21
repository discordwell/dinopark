/**
 * What a player of the night is shown, frame by frame, as values: the words on screen and every picture, each
 * named by the place it comes from, for the words check (tools/words.test.ts) to hold against the night's rows
 * (src/core/data/words.ts). The first half's eye is src/core/view/shown.ts; this is the night's.
 *
 * It reads the view model the screen draws (`breachView`, `breachScenery`) and the screen's own choice of the
 * waking line (src/game/fp/death.ts, run here as the screen runs it). A picture is named by what draws it:
 * `asset:<name>` for a thing in the world (scenery and entities alike), `keycap:<key>`, `map.<part>`, and
 * a word for each part of the screen's face (`faces`, `brass`, `door`, `lead`...). Where hud.ts decides from DOM
 * state (the outlined face, the door's beacon, the arrow's form) the eye names the part, not the form; words.md
 * lists those among the holes.
 */
import { IDLE_INPUT } from '../src/contract/breach.ts'
import type { GameEvent, GameState } from '../src/contract/game.ts'
import type { Seed } from '../src/contract/ids.ts'
import type { FirstPersonView } from '../src/contract/view.ts'
import type { BreachProfile } from '../src/core/data/bot.ts'
import { TICK_SECONDS } from '../src/core/data/scale.ts'
import { nightOf, nightReportOf } from '../src/core/frontback/night.ts'
import { advanceGame } from '../src/core/game.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../src/core/testing/night.ts'
import { referencePark, type ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { cardView } from '../src/core/view/cardView.ts'
import { flowAtCut, flowMorning } from '../src/core/view/fbFlow.ts'
import { breachScenery, breachView } from '../src/core/view/firstPersonView.ts'
import { NIGHT_OVER } from '../src/core/view/help.ts'
import type { ShownMark, ShownText } from '../src/core/view/shown.ts'
import { createDeathBeat } from '../src/game/fp/death.ts'
import type { Way } from '../src/contract/way.ts'
import { withWay } from '../src/core/breach/mapNight.ts'
import { LESSON } from '../src/core/data/mapNight.ts'
import { SAID_BY } from '../src/core/data/look.ts'
import { saidOf } from '../src/core/view/said.ts'

/** One frame of the night as a player sees it. */
export interface NightGlimpse {
  /** Seconds of night from the cut. */
  readonly at: number
  readonly texts: readonly ShownText[]
  readonly marks: readonly ShownMark[]
}

export interface WatchedNight {
  readonly park: ReferenceParkName
  readonly frames: readonly NightGlimpse[]
  readonly ended: boolean
}

/** The screen's face and the world in one frame of the night, with the waking line the screen stands over it. */
export function nightGlimpse(view: FirstPersonView, at: number, line: string | null): NightGlimpse {
  const texts: ShownText[] = []
  const marks: ShownMark[] = []
  const mark = (id: string): void => void marks.push({ id, mark: id })
  if (line !== null) texts.push({ id: 'wake', text: line })
  for (const e of view.entities) mark(`asset:${e.asset}`)
  const hud = view.hud
  if (hud.detail.length > 0) {
    mark('faces')
    mark('face.you')
    if (hud.detail.some((d) => d.state === 'dead' || d.state === 'culled')) mark('face.dark')
    if (hud.detail.some((d) => d.state === 'waiting')) mark('face.waiting')
    if (!hud.detail.some((d) => d.state === 'withYou' || d.state === 'injured')) mark('face.you.last')
  }
  if (hud.roundsMax > 0) mark('brass')
  if (hud.crosshair) mark('sight')
  if (hud.hold !== null) mark('hold.bar')
  // Look round twenty-two (e884cb63): the empty keycap is gone; a key shows only where it works.
  for (const cap of view.keycaps ?? []) for (const key of cap.keys) mark(`keycap:${key}`)
  // Look round thirty: a held key carries its word (src/game/fp/keycaps.ts HOLD_WORD); the folded map shows its key.
  if ((view.keycaps ?? []).some((cap) => cap.hold)) texts.push({ id: 'keycaps', text: 'Hold' })
  if (view.foldedMap === true) mark('fold')
  if (hud.jobs) {
    // Look round twenty: the corner's door shows only the sockets it needs (no spare slots).
    mark('door')
    if (hud.jobs.jobs.some((j) => j.done)) mark('socket.filled')
  }
  if ((hud.map?.leads ?? []).some((l) => !l.here) && view.opening === null) mark('lead')
  if (hud.headlineNear || view.glints.some((g) => g.kind === 'marked')) mark('edge.glow')
  if ((hud.strikeTells ?? []).length > 0) mark('strike.claw')
  if (view.hurt) mark('hurt.rim')
  if (view.glints.length > 0) mark('eyes')
  if (hud.prompt?.key === 'choose') for (const o of hud.prompt.options) texts.push({ id: 'choose', text: o === 'contain' ? 'Contain' : 'Escape' })
  // The map's face, while it is up in the hands, as src/game/fp/mapFace.ts inks it (look round twenty-one: only what
  // the night shows; the man's route, its rings, where you will wake, what the night supplied and the notes are not).
  const raised = view.entities.some((e) => e.asset === 'fp.map') || view.opening?.mapRaised === true
  if (raised && hud.map) {
    const map = hud.map
    if (map.markers.some((m) => m.kind === 'player')) mark('map.you')
    if (map.markers.some((m) => m.board !== undefined)) mark('map.shape')
    if (map.shelter) mark('map.shelter')
    if ((map.leads ?? []).length > 0) mark('map.lead')
    if (map.circle) mark('map.circle')
    if (map.refuge) mark('map.refuge')
  }
  // Look round thirty-two: the map's night's own words, as src/game/fp writes them: the lesson's on the raise the rules
  // name (lesson.ts), each said line after its speaker (saidOf, SAID_BY), the names the paper prints by the first rings
  // (mapFace.ts printName) and the names at the places (WayView.signs, on the airfield's board and the town's gate).
  const way = view.way
  if (way) {
    // R206 (ruling M): the key's line with his while the map is down and not yet raised, the margin's on the first raise.
    if (raised && hud.map?.way?.lesson) texts.push({ id: 'lesson', text: LESSON.line }, { id: 'lesson:margin', text: LESSON.margin.circle }, { id: 'lesson:margin', text: LESSON.margin.fan })
    else if (hud.map?.way?.pressM) texts.push({ id: 'lesson', text: LESSON.line }, { id: 'lesson:key', text: LESSON.key })
    for (const s of saidOf(way)) texts.push({ id: `said:${s.by}`, text: `${SAID_BY[s.by]} ${s.line}` })
    if (raised) for (const r of hud.map?.way?.rings ?? []) if (r.name !== undefined) texts.push({ id: 'map:name', text: r.name })
    // R202 (I): a sensor's board stands dark until the lockdown, its word not shown.
    for (const s of way.signs) if (s.lit) texts.push({ id: 'place:name', text: s.name })
  }
  return { at, texts, marks }
}

/**
 * Map night round three (R206, ruling M): the map's night on the test door's park `name` once control is back and the
 * scene's paper down, the map not raised, as a person sees it who has not yet pressed M (the scripted players raise it on
 * the first tick, so their nights never show his key line): his lesson's line and "Press M to bring up the map.".
 */
export function waitingAtTheDoor(name: ReferenceParkName): NightGlimpse {
  const { seed, park } = referencePark(name)
  let state: GameState = withWay(nightOf(park, seed as Seed).act, 'map')
  let mind: BotMind = FRESH_MIND
  for (let i = 0; state.act === 'breach' && state.breach.opening !== null; i++) {
    if (i > 3000) throw new Error(`${name}: the opening did not end`)
    const step = nextBreachStep(state, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(`${name}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  for (let i = 0; i < 2 * TICKS_A_SECOND; i++) {
    const next = advanceGame(state, { act: 'breach', input: IDLE_INPUT })
    if (!next.ok || next.state.act !== 'breach') throw new Error(`${name}: the night ended at the door`)
    state = next.state
    const view = breachView(state, next.events)
    if (view.hud.map?.way?.pressM === true) return nightGlimpse(view, 0, null)
  }
  throw new Error(`${name}: the key's line never showed`)
}
const TICKS_A_SECOND = Math.round(1 / TICK_SECONDS)

/**
 * The test door's park `name` at night (`?park=<name>&attack=1`), played to its ending by the scripted night player
 * `profile`: the world's still things in the first frame, then a frame every `every` ticks and every tick something
 * happened, and the ending card as the night's card with the morning's names (the cut's own card, src/game/main.ts).
 */
export function watchNight(name: ReferenceParkName, profile: BreachProfile, every: number, way?: Way): WatchedNight {
  const { seed, park } = referencePark(name)
  // Look round thirty-two: `way` 'map', the test door's map's night (`&way=map`), laid at the cut as the door lays it.
  const start = withWay(nightOf(park, seed as Seed).act, way)
  const frames: NightGlimpse[] = []
  const scenery: ShownMark[] = breachScenery(start.level, start.park, start.risk).entities.map((e) => ({ id: `asset:${e.asset}`, mark: `asset:${e.asset}` }))
  frames.push({ at: 0, texts: [], marks: [...new Map(scenery.map((m) => [m.id, m])).values()] })
  const death = createDeathBeat()
  let state: GameState = start
  let mind: BotMind = FRESH_MIND
  let events: readonly GameEvent[] = []
  let ticks = 0
  let since = 0
  while (state.act === 'breach' && ticks < 60 * 60 * 30) {
    since++
    if (since >= every || events.length > 0) {
      const view = breachView(state, events)
      const seen = death.frame(view, since * TICK_SECONDS)
      frames.push(nightGlimpse(view, ticks * TICK_SECONDS, seen.line))
      since = 0
    }
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(`the breach refused a scripted input: ${JSON.stringify(next.refusal)}`)
    events = next.events
    state = next.state
    ticks++
  }
  if (state.act !== 'ending') return { park: name, frames, ended: false }
  const morning = flowMorning(flowAtCut(seed, park), nightReportOf(park, start.level, state.card))
  const card = cardView(state, morning !== null)
  if (card.card !== 'ending') throw new Error('the night ended on another card')
  const texts: ShownText[] = [
    { id: 'card:title', text: card.title },
    ...card.lines.map((text) => ({ id: 'card:line', text })),
    ...card.deaths.map((text) => ({ id: 'card:death', text })),
    ...(card.score ? [{ id: 'card:score', text: card.score }] : []),
    ...(morning ? [] : [{ id: 'card:button', text: NIGHT_OVER }]),
  ]
  frames.push({ at: ticks * TICK_SECONDS, texts, marks: [] })
  return { park: name, frames, ended: true }
}
