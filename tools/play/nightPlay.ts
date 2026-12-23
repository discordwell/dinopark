/**
 * The night played by named actions, with no browser and no picture: the page's own session (src/game/app/session.ts,
 * which holds input as the page does and steps the core's advanceGame one 30 Hz tick at a time) moved only by `act`.
 * A person's reaction is part of it: an act takes effect REACTION_MS of game time after the look it answers, and what
 * was held before stays held until then. Each look and act is a line of the transcript; the night's ending (or `end`)
 * writes the summary.
 */
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachEvent, FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../../src/contract/game.ts'
import type { FirstPersonView } from '../../src/contract/view.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import * as exact from '../../src/core/geom/exactMath.ts'
import { SPECIES } from '../../src/core/data/species.ts'
import { WAKE_LINES, WARNING } from '../../src/core/data/look.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { hurtToldOf } from '../../src/core/view/screenMarks.ts'
import { createSession, type Session } from '../../src/game/app/session.ts'
import { wakeLine } from '../../src/game/fp/death.ts'
import { hearCue } from '../../src/game/sound/engine.ts'
import { lookText, soundWords } from './nightText.ts'
import { perceive, type Perceived } from './perceive.ts'

/**
 * The tool's choice (2026-12-20): a person's reaction, game milliseconds from a look to the moment the act it answers
 * takes effect. The owner: "we should not force the agents to do reaction time". Set with --reaction-ms.
 */
export const REACTION_MS = 250

/** The tool's choice (2026-12-20): an act with no ms= or ticks= runs one second of game time. */
export const DEFAULT_ACT_MS = 1000

/** What is held down, as the page's input holds it (`window.__dino.act({ hold })`). */
export interface Held {
  readonly moveX: number
  readonly moveZ: number
  readonly sprint: boolean
  readonly crouch: boolean
  readonly use: boolean
  readonly map: boolean
  /** lane/no-screen (R238): the gun at the eye, and the cylinder out; read only under `--night=one`. */
  readonly aim?: boolean
  readonly open?: boolean
}

/** One named action: keys held or let go, a turn or tilt of the view (radians, the rules' sign: positive turns left or looks up), a press. */
export type Action =
  | { readonly kind: 'hold'; readonly hold: Partial<Held> }
  | { readonly kind: 'turn'; readonly radians: number }
  | { readonly kind: 'tilt'; readonly radians: number }
  | { readonly kind: 'fire' }
  | { readonly kind: 'swap' }
  | { readonly kind: 'choose'; readonly choice: 'contain' | 'escape' }

const LET_GO: Held = { moveX: 0, moveZ: 0, sprint: false, crouch: false, use: false, map: false }

/** One tick's input as the scripted night player gives it, as actions of this tool. */
export function actionsOf(input: FirstPersonInput): Action[] {
  const out: Action[] = [{ kind: 'hold', hold: { moveX: input.moveX, moveZ: input.moveZ, sprint: input.sprint, crouch: input.crouch, use: input.use, map: input.map === true, aim: input.aim === true, open: input.open === true } }]
  if (input.swap === true) out.push({ kind: 'swap' })
  if (input.yawDelta !== 0) out.push({ kind: 'turn', radians: input.yawDelta })
  if (input.pitchDelta !== 0) out.push({ kind: 'tilt', radians: input.pitchDelta })
  if (input.fire) out.push({ kind: 'fire' })
  if (input.choose) out.push({ kind: 'choose', choice: input.choose })
  return out
}

/** A sound heard: what, how long ago, from which side and how far. */
export interface HeardSound {
  readonly tick: number
  readonly sound: string
  readonly side: 'ahead' | 'behind' | 'left' | 'right' | 'at you'
  readonly metres: number
  readonly near: boolean
}

/**
 * The tool's choice (2026-12-20): a placed sound is `near` within `nearMetres` (BAND_MEASURE.hearMetres, the view's
 * feeding reach), heard at all from `leastGain` (the page's loudness for distance, hearCue), and said to come from the
 * left or right when its pan is `sidePan` or more, else from ahead or behind. Your own footfalls are not listed.
 */
export const HEARING = { nearMetres: 25, leastGain: 0.05, sidePan: 0.5, own: ['step.walk', 'step.sprint', 'step.crouch'] } as const

/**
 * Ticks between reads of the view's moments (a hiss, a call, a footfall): each is listed for WARNING.momentWindow, so a
 * read this often meets every one. The tool's choice (2026-12-20), for speed: the view is built on these ticks and on
 * ticks with events, not on every tick.
 */
const MOMENT_EVERY = Math.floor(WARNING.momentWindow * TICK_HZ) - 1

/** From the task that built this tool (2026-12-20): what the summary counts as a stretch with nothing near, and how far back a hurt looks. */
export const MEASURE = { quietMetres: 40, beforeSeconds: 2 } as const

export interface Hurt {
  readonly minute: number
  readonly what: 'hurt' | 'died' | 'a man took it'
  readonly by: string
  /** Animals seen in the two seconds before (each once, as last seen). */
  readonly inView: readonly string[]
  readonly heard: readonly string[]
}

export interface ManLost {
  readonly minute: number
  readonly name: string
  readonly how: 'took a hit for you' | 'lost when you died'
  readonly inView: boolean
}

export interface Summary {
  readonly park: string
  readonly seed: number
  readonly reactionMs: number
  readonly ended: 'escape' | 'contain' | null
  readonly endedBy: 'the night' | 'op=end'
  readonly minutes: number
  readonly rounds: { readonly fired: number; readonly hits: number; readonly dryFires: number }
  readonly hurts: readonly Hurt[]
  readonly deaths: number
  readonly menLost: readonly ManLost[]
  readonly longestQuietMinutes: number
  readonly mapUpMinutes: number
  /** Minutes with no round in either gun, counted from the first time you held one; and the longest such stretch. */
  readonly dryMinutes: number
  readonly longestDryMinutes: number
  /** Jobs done (relays on) when the night ended or was stopped. */
  readonly jobsDone: number
  /**
   * Under the map's night (way=map): the minute the first objective turned (the airstrip's wrecks found, or the town's
   * gate found shut) and where, and the minute of the lockdown's moment (the jobs ringed); null for either not yet, and
   * the whole field null on today's night. Added 2026-12-20 to measure how soon a first-timer learns the first plan failed.
   */
  readonly lie: { readonly turned: { readonly minute: number; readonly at: 'airfield' | 'town' } | null; readonly lockdown: { readonly minute: number; readonly at: 'airfield' | 'town' } | null } | null
  readonly acts: number
  readonly looks: number
}

export interface NightPlayOptions {
  readonly start: BreachAct
  readonly park: string
  readonly seed: number
  readonly reactionMs?: number
  /** A folder for transcript.jsonl and the summary; null writes nothing. */
  readonly out: string | null
  /** Each tick stepped: the state after it and its events (tools/play/quiet.ts hears the night through the sound engine). */
  readonly onTick?: (state: GameState, events: readonly GameEvent[], tick: number, view: FirstPersonView | null) => void
}

/** What the harness knows of the night at a look: the frame, what it lets you perceive, and what came since the last look. */
export interface LookData {
  readonly tick: number
  readonly state: GameState
  readonly view: FirstPersonView | null
  readonly seen: Perceived | null
  readonly held: Held
  readonly pending: readonly { readonly inTicks: number; readonly actions: readonly Action[] }[]
  readonly heard: readonly HeardSound[]
  /** The page's passing lines since the last look: where you wake after a death, and the first hurt's line. */
  readonly shown: readonly { readonly tick: number; readonly text: string }[]
  readonly sinceTicks: number
  /** How far the eye went since the last look, and in how long; null at the first look. */
  readonly moved: { readonly metres: number; readonly seconds: number } | null
}

export interface NightPlay {
  /** Ticks stepped since the door. */
  readonly tick: number
  readonly state: GameState
  readonly over: boolean
  readonly reactionTicks: number
  /** Keys held now. */
  readonly held: Held
  /** The frame as it stands, with what came since the last look, and its text; a line of the transcript. */
  look(): LookData & { readonly text: string }
  /** Schedules `actions` REACTION later, then steps exactly `ticks` ticks (fewer only once the night is over). */
  act(actions: readonly Action[], ticks: number, words?: string): void
  /** The summary so far; `end` also closes the night. */
  summary(): Summary
  end(): Summary
  /** A line of the transcript, for the ops that are not looks or acts. */
  note(kind: string, data: Record<string, unknown>): void
}

const minuteOf = (tick: number): number => Math.round((tick / TICK_HZ / 60) * 100) / 100

export function createNightPlay(o: NightPlayOptions): NightPlay {
  const reactionMs = o.reactionMs ?? REACTION_MS
  const reactionTicks = Math.round((reactionMs * TICK_HZ) / 1000)
  const session: Session = createSession(o.start)
  /** The rules' tick at the door: the summary's minutes count from it, as the tool's own ticks do. */
  const startTick = o.start.breach.tick as number
  if (o.out) mkdirSync(o.out, { recursive: true })
  const write = (line: Record<string, unknown>): void => {
    if (o.out) appendFileSync(join(o.out, 'transcript.jsonl'), JSON.stringify(line) + '\n')
  }
  let tick = 0
  let held: Held = LET_GO
  const queue: { at: number; actions: readonly Action[] }[] = []
  const heard: HeardSound[] = []
  const shown: { tick: number; text: string }[] = []
  const moments = new Map<string, number>()
  /** The last two seconds of frames: the state after each tick and its events. */
  const recent: { tick: number; state: BreachAct; events: readonly GameEvent[] }[] = []
  let lastLook = 0
  let lastAt: { x: number; z: number } | null = null
  let caught = 0
  let told = false
  let looks = 0
  let acts = 0
  const rounds = { fired: 0, hits: 0, dryFires: 0 }
  const hurts: Hurt[] = []
  const menLost: ManLost[] = []
  let deaths = 0
  let quiet = 0
  let longestQuiet = 0
  let mapUp = 0
  let armed = false
  let dry = 0
  let dryRun = 0
  let longestDry = 0
  let jobsDone = 0
  let lie: Summary['lie'] = null
  let ending: Summary['ended'] = null
  let endedBy: Summary['endedBy'] | null = null
  let summed: Summary | null = null

  const apply = (a: Action): void => {
    switch (a.kind) {
      case 'hold': {
        held = { ...held, ...a.hold }
        const game = session.game
        // Under the map's night M is a press that raises or lowers the map, and a held map only holds it up
        // (src/game/tech/input.ts breachInput): asking for the map down while held left it up for good, so the scripted
        // first-timer stood with the map raised and never fired in 45 minutes where it escapes driving the core. A
        // change of the map is the page's press of M.
        if (a.hold.map !== undefined && game.act === 'breach' && game.breach.mapNight !== undefined) {
          const { map, ...rest } = a.hold
          // "Up" here is what breachInput calls up (R206: out of the door the map is down until a press raises it).
          const up = game.breach.map !== null && game.breach.map.raisedSeconds > 0
          if (map !== up) {
            session.input.press('KeyM', false)
            session.input.release('KeyM')
          }
          session.input.act(rest)
          return
        }
        session.input.act(a.hold)
        return
      }
      case 'turn': session.input.act({ yawDelta: a.radians }); return
      case 'tilt': session.input.act({ pitchDelta: a.radians }); return
      case 'fire': session.input.act({ fire: true }); return
      case 'swap': session.input.act({ swap: true }); return
      case 'choose': session.input.act({ choose: a.choice }); return
    }
  }

  const hearView = (view: FirstPersonView, at: number): void => {
    const cues = [...view.sounds, ...view.moments.filter((m) => !moments.has(m.key)).map((m) => m.cue)]
    for (const m of view.moments) moments.set(m.key, at)
    for (const [k, t] of moments) if (at - t > TICK_HZ * 2) moments.delete(k)
    const { at: eye, yaw } = view.camera
    for (const cue of cues) {
      if ((HEARING.own as readonly string[]).includes(cue.sound) || cue.sound.startsWith('ui.')) continue
      const h = hearCue(cue, { x: eye.x, y: eye.y, z: eye.z, yaw })
      if (h.gain < HEARING.leastGain) continue
      const placed = cue.at !== null
      const side = !placed ? 'at you' : Math.abs(h.pan) >= HEARING.sidePan ? (h.pan > 0 ? 'right' : 'left') : h.ahead >= 0 ? 'ahead' : 'behind'
      heard.push({ tick: at, sound: cue.sound, side, metres: Math.round(h.metres), near: !placed || h.metres <= HEARING.nearMetres })
    }
    // The page's passing lines (src/game/fp/death.ts, hud.ts): the tunnel's catch, and the first hurt's line as it comes.
    const nowCaught = view.opening?.caught ?? 0
    if (nowCaught > 0 && caught === 0) shown.push({ tick: at, text: WAKE_LINES.caught })
    caught = nowCaught
    const line = hurtToldOf(view)
    if (line !== null && !told) shown.push({ tick: at, text: line })
    told = line !== null
  }

  const byName = (act: BreachAct, by: string | number): string => {
    if (by === 'headline') return `the big one (${SPECIES[act.level.bigOne?.species ?? act.level.headline.species].name})`
    const kind = act.breach.actors[by as number]?.kind
    return kind === undefined ? 'something' : (SPECIES[kind as keyof typeof SPECIES]?.name ?? String(kind))
  }

  const seenBefore = (now: number): string[] => {
    const out = new Map<string, string>()
    const from = now - MEASURE.beforeSeconds * TICK_HZ
    for (const f of recent) {
      if (f.tick < from || (f.tick - from) % Math.round(TICK_HZ / 2) !== 0) continue
      for (const a of perceive(f.state, breachView(f.state, f.events)).animals) out.set(a.key, `${a.what} at ${a.bearing.clock} o'clock, ${Math.round(a.bearing.metres)} m, ${a.doing}`)
    }
    return [...out.values()]
  }
  const heardBefore = (now: number): string[] =>
    heard.filter((h) => h.tick >= now - MEASURE.beforeSeconds * TICK_HZ && h.tick <= now).map((h) => `${soundWords(h.sound)}, ${h.side}, ${h.near ? 'near' : 'far'}`)

  /** The frame it was read from, where one was built. */
  const record = (state: GameState, events: readonly GameEvent[]): FirstPersonView | null => {
    if (state.act === 'ending') ending ??= state.card.ending
    if (state.act !== 'breach') return null
    recent.push({ tick, state, events })
    while (recent.length > 0 && recent[0]!.tick < tick - MEASURE.beforeSeconds * TICK_HZ) recent.shift()
    const b = state.breach
    const me = b.player.at
    let nearest = exact.hypot2(b.headline.at.x - me.x, b.headline.at.z - me.z)
    for (const a of b.actors) if (a.mode !== 'dead') nearest = Math.min(nearest, exact.hypot2(a.at.x - me.x, a.at.z - me.z))
    quiet = nearest <= MEASURE.quietMetres ? 0 : quiet + 1
    longestQuiet = Math.max(longestQuiet, quiet)
    if ((b.map?.raisedSeconds ?? 0) > 0) mapUp++
    const inHand = b.rounds + (b.mapNight?.holstered?.rounds ?? 0)
    armed ||= inHand > 0
    dryRun = armed && inHand === 0 ? dryRun + 1 : 0
    if (dryRun > 0) dry++
    longestDry = Math.max(longestDry, dryRun)
    jobsDone = b.relaysOn.filter(Boolean).length
    const night = b.mapNight
    if (night !== undefined) {
      const found = [night.wrecksFound === undefined ? null : { tick: night.wrecksFound, at: 'airfield' as const }, night.gateFound === undefined ? null : { tick: night.gateFound, at: 'town' as const }].filter((f) => f !== null)
      const first = found.reduce<(typeof found)[number] | null>((a, f) => (a === null || f.tick < a.tick ? f : a), null)
      lie = {
        turned: lie?.turned ?? (first === null ? null : { minute: minuteOf(first.tick - startTick), at: first.at }),
        lockdown: lie?.lockdown ?? (night.lockdown === undefined ? null : { minute: minuteOf(night.lockdown.tick - startTick), at: night.lockdown.at }),
      }
    }
    const view = events.length > 0 || tick % MOMENT_EVERY === 0 ? breachView(state, events) : null
    if (view) hearView(view, tick)
    for (const e of events as readonly BreachEvent[]) {
      switch (e.kind) {
        case 'shot':
          rounds.fired++
          if (e.hit !== null || e.bigOne) rounds.hits++
          break
        case 'dryFire': rounds.dryFires++; break
        case 'hurt': hurts.push({ minute: minuteOf(tick), what: 'hurt', by: byName(state, e.by), inView: seenBefore(tick), heard: heardBefore(tick) }); break
        case 'guardSaves': hurts.push({ minute: minuteOf(tick), what: 'a man took it', by: byName(state, e.by), inView: seenBefore(tick), heard: heardBefore(tick) }); break
        case 'hit': {
          const { hit } = e
          if (hit.takenBy === 'player') {
            if (hit.died) hurts.push({ minute: minuteOf(tick), what: 'died', by: byName(state, e.by), inView: seenBefore(tick), heard: heardBefore(tick) })
          } else if (hit.died) {
            const seen = perceive(state, view ?? breachView(state, events)).people.some((p) => p.key === `member:${hit.takenBy}`)
            menLost.push({ minute: minuteOf(tick), name: nameOf(state, hit.takenBy), how: 'took a hit for you', inView: seen })
          }
          break
        }
        case 'reloaded':
          deaths++
          // The line the page stands over the waking (src/game/fp/death.ts), read from this frame as the page reads it.
          if (view) shown.push({ tick, text: view.again === true ? WAKE_LINES.again : wakeLine(view.hud.caption) })
          if (e.lost !== undefined) {
            const seen = perceive(state, view ?? breachView(state, events)).people.some((p) => p.key === `member:${e.lost}`)
            menLost.push({ minute: minuteOf(tick), name: nameOf(state, e.lost), how: 'lost when you died', inView: seen })
          }
          break
        case 'ended': ending = e.ending; break
      }
    }
    return view
  }

  const over = (): boolean => session.game.act !== 'breach' || endedBy !== null

  const step = (): void => {
    while (queue.length > 0 && queue[0]!.at <= tick) for (const a of queue.shift()!.actions) apply(a)
    session.tick()
    tick++
    const events = session.takeEvents()
    const view = record(session.game, events)
    o.onTick?.(session.game, events, tick, view)
  }

  const summary = (): Summary =>
    summed ?? {
      park: o.park,
      seed: o.seed,
      reactionMs,
      ended: ending,
      endedBy: endedBy ?? 'the night',
      minutes: minuteOf(tick),
      rounds: { ...rounds },
      hurts: [...hurts],
      deaths,
      menLost: [...menLost],
      longestQuietMinutes: minuteOf(longestQuiet),
      mapUpMinutes: minuteOf(mapUp),
      dryMinutes: minuteOf(dry),
      longestDryMinutes: minuteOf(longestDry),
      jobsDone,
      lie,
      acts,
      looks,
    }

  const finish = (by: Summary['endedBy']): Summary => {
    if (summed) return summed
    endedBy = by
    summed = summary()
    write({ kind: 'end', tick, summary: summed })
    if (o.out) {
      writeFileSync(join(o.out, 'summary.json'), JSON.stringify(summed, null, 2) + '\n')
      writeFileSync(join(o.out, 'summary.txt'), summaryText(summed))
    }
    return summed
  }

  return {
    get tick() {
      return tick
    },
    get state() {
      return session.game
    },
    get over() {
      return over()
    },
    reactionTicks,
    get held() {
      return held
    },
    look() {
      looks++
      const state = session.game
      const view = state.act === 'breach' ? breachView(state, []) : null
      const at = view ? { x: view.camera.at.x, z: view.camera.at.z } : null
      const data: LookData = {
        tick,
        state,
        view,
        seen: view && state.act === 'breach' ? perceive(state, view) : null,
        held,
        pending: queue.map((q) => ({ inTicks: q.at - tick, actions: q.actions })),
        heard: heard.filter((h) => h.tick > lastLook),
        shown: shown.filter((s) => s.tick > lastLook),
        sinceTicks: tick - lastLook,
        moved: at && lastAt ? { metres: exact.hypot2(at.x - lastAt.x, at.z - lastAt.z), seconds: (tick - lastLook) / TICK_HZ } : null,
      }
      lastLook = tick
      lastAt = at
      const text = lookText(data, reactionTicks)
      write({ kind: 'look', tick, text })
      return { ...data, text }
    },
    act(actions, ticks, words) {
      if (over()) return
      acts++
      const at = tick + reactionTicks
      // Kept in time order: a later act's actions never come before an earlier act's. A wait has none to keep.
      if (actions.length > 0) queue.push({ at, actions })
      write({ kind: 'act', tick, takesEffect: at, ticks, actions, ...(words === undefined ? {} : { do: words }) })
      for (let i = 0; i < ticks && session.game.act === 'breach'; i++) step()
      if (session.game.act !== 'breach') finish('the night')
    },
    summary,
    end: () => finish(session.game.act === 'breach' ? 'op=end' : 'the night'),
    note: (kind, data) => write({ kind, tick, ...data }),
  }
}

const nameOf = (act: BreachAct, member: number): string => act.park.detail.find((d) => d.id === member)?.name ?? `member ${member}`

export function summaryText(s: Summary): string {
  const lines = [
    `Night on ${s.park}, seed ${s.seed}, reaction ${s.reactionMs} ms.`,
    `Ended: ${s.ended ?? 'not ended'} (${s.endedBy}), after ${s.minutes.toFixed(2)} minutes.`,
    `Rounds fired ${s.rounds.fired}, hits ${s.rounds.hits}, dry clicks ${s.rounds.dryFires}.`,
    `Deaths ${s.deaths}. Blows that landed ${s.hurts.length}: you hurt ${s.hurts.filter((h) => h.what === 'hurt').length}, you died ${s.hurts.filter((h) => h.what === 'died').length}, a man took it ${s.hurts.filter((h) => h.what === 'a man took it').length}:`,
    ...s.hurts.map((h) => `  minute ${h.minute.toFixed(2)}: ${h.what}, by ${h.by}. In view before: ${h.inView.join('; ') || 'nothing'}. Heard before: ${h.heard.join('; ') || 'nothing'}.`),
    `Men lost ${s.menLost.length}:`,
    ...s.menLost.map((m) => `  minute ${m.minute.toFixed(2)}: ${m.name}, ${m.how}, ${m.inView ? 'in view' : 'not in view'}.`),
    `Longest stretch with no animal within ${MEASURE.quietMetres} m: ${s.longestQuietMinutes.toFixed(2)} minutes.`,
    `Map up: ${s.mapUpMinutes.toFixed(2)} minutes.`,
    `No round in either gun: ${s.dryMinutes.toFixed(2)} minutes, the longest stretch ${s.longestDryMinutes.toFixed(2)}. Jobs done: ${s.jobsDone}.`,
    ...(s.lie === null ? [] : [`The first objective turned: ${s.lie.turned === null ? 'never' : `minute ${s.lie.turned.minute.toFixed(2)}, at the ${s.lie.turned.at === 'town' ? "town's gate" : 'airfield'}`}; the lockdown's moment: ${s.lie.lockdown === null ? 'never' : `minute ${s.lie.lockdown.minute.toFixed(2)}`}.`]),
    `Acts ${s.acts}, looks ${s.looks}.`,
  ]
  return lines.join('\n') + '\n'
}
