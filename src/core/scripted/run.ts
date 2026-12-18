/**
 * Unit `scripted`. A whole run in Node: from a seed to the ending card, by scripted inputs only.
 * `pnpm play:node` (tools/play-node.ts) prints its summary.
 */
import type { GameEvent, GameInput, GameState } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { TICK_HZ } from '../data/scale.ts'
import { TRUCE } from '../data/animals.ts'
import { ROUTE_LIFE } from '../data/breach.ts'
import { lineOfSight } from '../geom/ray.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { builtOf, sightsAlong } from '../../level/sights.ts'
import { levelColliders } from '../../level/geometry.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { advanceGame, legalInputs, newGame } from '../game.ts'
import { cellOfWorld, cellX, cellY } from '../ids.ts'
import { ordersToCommand } from '../ops/orders.ts'
import { FRESH_MIND, nextBreachInput, nextBreachStep, type BotMind } from './breachBot.ts'
import type { BreachProfile } from '../data/bot.ts'
import { nextBuilderInput } from './builderBot.ts'
import { seriesBToSpend } from '../ratings/funding.ts'
import { nextFirstTimerInput, seriesBCommand, TASTES } from './firstTimerBot.ts'
import { nextFollowerInput } from './followerBot.ts'
import { FOLLOWERS, isFollower, PERSONA_PLANS, playStyleOf, type Persona } from './personas.ts'

export interface RunOptions {
  readonly seed: Seed
  readonly persona: Persona
  /** Stop with `ended: false` after this many advances. */
  readonly maxInputs: number
  /** R27: how the breach is played; the skilled scripted player by default. */
  readonly profile?: BreachProfile
}

export interface RunResult {
  readonly final: GameState
  readonly ended: boolean
  readonly inputs: number
  /** Ticks spent in operations and in the breach. */
  readonly ticks: { readonly operations: number; readonly breach: number }
  /** One line per act change and per notable event, for the log. */
  readonly log: readonly string[]
  /** Inputs the act refused (each replaced by a legal one); a scripted player should send none. */
  readonly refusals: number
  /** How often each event fired, by kind and, where it has one, its sub-kind (`hit:scatter`, `strikeEnd:flare`). */
  readonly counts: Readonly<Record<string, number>>
}

/** The tally key of an event: its kind, and the detail that tells two of a kind apart. */
function tallyKeys(event: GameEvent): string[] {
  switch (event.kind) {
    case 'hit':
      return [event.kind, `hit:${event.hit.cause.kind}`, `hit:${event.hit.takenBy === 'player' ? 'player' : 'member'}${event.hit.died ? ':died' : ':lived'}`, `hit:by:${event.by === 'headline' ? 'headline' : 'animal'}`]
    case 'strikeEnd':
      return [event.kind, `strikeEnd:${event.why}`]
    case 'ended':
      return [event.kind, `ended:${event.ending}`]
    case 'riskTaken':
      return [event.kind, `riskTaken:${event.risk}`]
    case 'dispatched':
      return [event.kind, `dispatched:${event.rounds}`]
    case 'actChanged':
      return [event.kind, `actChanged:${event.from}->${event.to}`]
    case 'footstep':
    case 'holdProgress':
      return []
    default:
      return [event.kind]
  }
}

/** The persona's input for any act; null when its plan has nothing the act accepts. */
export function personaInput(state: GameState, persona: Persona): GameInput | null {
  const plan = playStyleOf(persona)
  const build = (s: Extract<GameState, { act: 'seed' | 'build' }>) => {
    if (isFollower(persona)) return nextFollowerInput(s, FOLLOWERS[persona].follower)
    // Round five: in the bridge round a plan persona, whose plan was all built in Series A, takes the
    // advisor's line with its own taste, as a first-timer does; it sat on the bridge's money (careful
    // was sold after the bridge on 17 seeds of 30, spending $0 of it).
    if (s.act === 'build' && s.round === 'bridge') return nextFirstTimerInput(s, FOLLOWERS.followerLinear.follower, TASTES[PERSONA_PLANS[persona].seriesB ?? 'careful']) ?? nextBuilderInput(s, PERSONA_PLANS[persona])
    return nextBuilderInput(s, PERSONA_PLANS[persona])
  }
  switch (state.act) {
    case 'seed': {
      const input = build(state)
      return input && { act: 'seed', input }
    }
    case 'build': {
      const input = build(state)
      return input && { act: 'build', input }
    }
    case 'demoDay':
      return { act: 'demoDay', input: { kind: 'continue' } }
    case 'operations': {
      // R75: a plan persona spends Series B by the hand, with its own taste, or keeps it; its walk is its plan's (no R85 joins).
      const taste = isFollower(persona) ? null : (PERSONA_PLANS[persona].seriesB ?? null)
      const spend = taste !== null && seriesBToSpend(state) ? seriesBCommand(state, FOLLOWERS.followerSprawling.follower, TASTES[taste], false) : null
      if (spend !== null) return { act: 'operations', input: { kind: 'tick', input: { command: { kind: 'rebuild', command: spend } } } }
      const command = ordersToCommand(state, plan.orders)
      return { act: 'operations', input: { kind: 'tick', input: { command } } }
    }
    case 'ipo':
      return { act: 'ipo', input: { kind: 'continue' } }
    case 'breach':
      return { act: 'breach', input: nextBreachInput(state, plan.skill, plan.atStrongpoint) }
    case 'ending':
      return null
  }
}

/** The persona's input for any act, or the first legal one when its plan has none. Throws at the ending. */
export function scriptedInput(state: GameState, persona: Persona): GameInput {
  const own = personaInput(state, persona)
  if (own) return own
  const legal = legalInputs(state)
  if (legal.ended) throw new Error('the run has ended: no input is legal')
  return legal.inputs[0]
}

const clock = (ticks: number): string => {
  const s = Math.floor(ticks / TICK_HZ)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** One log line for an event worth reading, or null. */
function describe(state: GameState, event: GameEvent): string | null {
  const where = (): string => {
    if (state.act !== 'breach') return ''
    const cell = cellOfWorld(state.breach.player.at, state.level.cellWorldMetres)
    return cell === null ? '' : ` at (${cellX(cell)}, ${cellY(cell)})`
  }
  switch (event.kind) {
    case 'actChanged':
      return `-- ${event.from} -> ${event.to}`
    case 'riskTaken':
      return `risk +${event.points} (${event.risk}) naming member ${event.member}`
    case 'dayStarted':
      return `day ${event.day}`
    case 'siren':
      return `siren: pen ${event.pen}`
    case 'dispatched':
      return `dispatched ${event.rounds} from (${cellX(event.station)}, ${cellY(event.station)})`
    case 'guestsHurt':
      return `guests hurt at view ${event.at}`
    case 'memberInjured':
      return `member ${event.member} injured`
    case 'keepersCaught':
      return `keepers caught pen ${event.pen}`
    case 'rollCall':
      return `roll call: ${event.lines.join(' / ')}`
    case 'relayOn':
      return `relay ${event.relay} on${where()}`
    case 'hit':
      return `hit by ${event.by} (${event.hit.cause.kind}) taken by ${event.hit.takenBy}${event.hit.died ? ', died' : ', lived'}${where()}`
    case 'reloaded':
      return `reloaded at ${event.at === 'door' ? 'the door' : `(${cellX(event.at)}, ${cellY(event.at)})`}`
    case 'memberJoined':
      return `member ${event.member} joined at (${cellX(event.station)}, ${cellY(event.station)})`
    case 'headlineCall':
      return `the call${where()}`
    case 'strikeStart':
      return `strike${where()}`
    case 'strikeEnd':
      return `strike ended: ${event.why}${where()}`
    case 'doorOpen':
      return 'the strongpoint door opens'
    case 'ended':
      return `ended: ${event.ending}`
    default:
      return null
  }
}

export function runToEnd(options: RunOptions): RunResult {
  return playOn(newGame(options.seed), options, () => false)
}

/** The run as far as the IPO bell: every act before the breach, the same for every breach profile. */
export function runToBreach(options: RunOptions): RunResult {
  return playOn(newGame(options.seed), options, (state) => state.act === 'breach')
}

/** A run carried on from where `before` stopped (runToBreach) to the ending, with `options.profile` in the breach. */
export function runOnFrom(before: RunResult, options: RunOptions): RunResult {
  const after = playOn(before.final, { ...options, maxInputs: options.maxInputs - before.inputs }, () => false)
  const counts: Record<string, number> = { ...before.counts }
  for (const [k, v] of Object.entries(after.counts)) counts[k] = (counts[k] ?? 0) + v
  return {
    final: after.final,
    ended: after.ended,
    inputs: before.inputs + after.inputs,
    ticks: { operations: before.ticks.operations + after.ticks.operations, breach: before.ticks.breach + after.ticks.breach },
    log: [...before.log, ...after.log],
    refusals: before.refusals + after.refusals,
    counts,
  }
}

function playOn(start: GameState, options: RunOptions, stop: (state: GameState) => boolean): RunResult {
  let state: GameState = start
  const log: string[] = []
  let inputs = 0
  let refusals = 0
  const ticks = { operations: 0, breach: 0 }
  const counts: Record<string, number> = {}
  const profile = options.profile ?? 'skilled'
  let mind: BotMind = FRESH_MIND
  let quiet = 0
  // R99: where the walk went, a point a second outside, in stretches broken by reloads and tunnels.
  const walks: Vec2[][] = [[]]
  let lastLevel: BreachLevel | null = null
  const tally = (key: string): void => {
    counts[key] = (counts[key] ?? 0) + 1
  }
  while (state.act !== 'ending' && inputs < options.maxInputs && !stop(state)) {
    let own: GameInput | null
    if (state.act === 'breach') {
      const plan = playStyleOf(options.persona)
      const step = nextBreachStep(state, plan.skill, plan.atStrongpoint, profile, mind)
      mind = step.mind
      own = { act: 'breach', input: step.input }
    } else {
      own = personaInput(state, options.persona)
    }
    if (own === null) {
      // The builder has no step the act accepts: its park does not fit this site, or it cannot open.
      log.push(`${state.act}: the ${options.persona} plan has nothing the act accepts; stopped`)
      break
    }
    let input = own
    let next = advanceGame(state, input)
    if (!next.ok) {
      refusals++
      log.push(`${state.act}: refused ${JSON.stringify(input).slice(0, 160)}: ${JSON.stringify(next.refusal)}`)
      const legal = legalInputs(state)
      if (legal.ended) break
      input = legal.inputs[0]
      next = advanceGame(state, input)
      if (!next.ok) throw new Error(`a legal input was refused in ${state.act}: ${JSON.stringify(next.refusal)}`)
    }
    if (state.act === 'operations') ticks.operations++
    if (state.act === 'breach') ticks.breach++
    if (state.act === 'breach' && state.breach.opening !== null) {
      // R51: the opening's length, from the cut to the map, and its deaths, which the card does not count.
      tally('openingTick')
      const deaths = next.state.act === 'breach' ? (next.state.breach.opening?.deaths ?? 0) : 0
      if (deaths > state.breach.opening.deaths) tally('openingDeath')
    }
    // R54: each animal or pack the truce breaks for, by the act that broke it (a pack counts once).
    if (state.act === 'breach' && next.state.act === 'breach') {
      const was = state.breach.attention
      const broke = new Map<string, string>()
      next.state.breach.attention.forEach((a, id) => {
        const actor = next.state.act === 'breach' ? next.state.breach.actors[id] : undefined
        if (a.state === 'hostile' && was[id]?.state !== 'hostile' && actor) broke.set(actor.pack === null ? `a${id}` : `p${actor.pack}`, a.by ?? '?')
      })
      for (const by of broke.values()) tally(`truceBreak:${by}`)
      // R59: each hunter or pack that looks up and hisses at you by its own sight.
      const warned = new Set<string>()
      next.state.breach.attention.forEach((a, id) => {
        const actor = next.state.act === 'breach' ? next.state.breach.actors[id] : undefined
        if (a.state === 'warning' && a.by === 'sight' && was[id]?.state !== 'warning' && actor) warned.add(actor.pack === null ? `a${id}` : `p${actor.pack}`)
      })
      for (let i = 0; i < warned.size; i++) tally('sightWarning')
    }
    // R55: the companion clock's warnings and breaks, and the hits from animals a break made hostile.
    if (state.act === 'breach' && next.state.act === 'breach') {
      const was = state.breach.companion
      const now = next.state.breach.companion
      if (now.stage === 'warning' && was.stage !== 'warning') tally('companionWarning')
      if (now.breaks > was.breaks) tally('companionBreak')
    }
    if (state.act === 'breach') {
      for (const event of next.events) {
        // Deaths by what struck and what turned it on you (R59: sight, the loud acts, the companion clock).
        if (event.kind === 'hit' && event.hit.died) {
          const who = event.hit.takenBy === 'player' ? 'player' : 'member'
          const by = event.by === 'headline' ? 'headline' : `${state.breach.actors[event.by]?.kind ?? '?'}:${state.breach.attention[event.by]?.by ?? 'none'}`
          tally(`death:${who}:${by}`)
          // R81: did the animal that killed you show its warning for the time first? (The headline is
          // the exception: its call is heard before its strike.)
          if (who === 'player') {
            const warned = event.by === 'headline' ? null : (state.breach.attention[event.by]?.warned ?? 0)
            tally(warned === null ? 'deathWarned:headline' : warned >= TRUCE.warnBeforeAttackSeconds - 1 / TICK_HZ ? 'deathWarned:yes' : 'deathWarned:no')
          }
        }
        if (event.kind !== 'hit' || event.by === 'headline' || state.breach.attention[event.by]?.by !== 'companion') continue
        tally(event.hit.takenBy === 'player' ? 'companionPlayerDeath' : event.hit.died ? 'companionMemberDeath' : 'companionMemberHit')
      }
    }
    // R42, R56: time with the map up, the circle shown, and the notes in blue ink.
    if (state.act === 'breach' && next.state.act === 'breach') {
      const was = state.breach.map
      const now = next.state.breach.map
      if (now !== null && now.raisedSeconds > 0) tally('mapUpTick')
      if (now?.circle && !was?.circle) tally('mapCircle')
      for (const note of (now?.notes ?? []).slice(was?.notes.length ?? 0)) tally(`mapNote:${note.kind}`)
    }
    // R53: time in the breach proper before the first station's rifle.
    if (state.act === 'breach' && state.breach.opening === null && !state.breach.armed) tally('unarmedTick')
    // R89: the longest walk with nothing alive seen or heard, and the walks of over a minute.
    if (state.act === 'breach' && state.breach.opening === null && state.breach.phase === 'crossing') {
      const b = state.breach
      const heard = next.events.some((e) => e.kind === 'headlineCall' || e.kind === 'strikeStart' || (e.kind === 'attention' && e.state !== 'ignoring'))
      if (heard || (b.tick % TICK_HZ === 0 && seesSomething(state))) {
        if (quiet > (counts.emptyLongestTick ?? 0)) counts.emptyLongestTick = quiet
        quiet = 0
      } else if (b.player.inside === null && b.player.underground === null) {
        quiet += 1
        if (quiet === ROUTE_LIFE.emptySeconds * TICK_HZ) tally('emptyMinute')
      }
      lastLevel = state.level
      const outside = b.player.inside === null && b.player.underground === null
      if (!outside || next.events.some((e) => e.kind === 'reloaded')) {
        if ((walks.at(-1) as Vec2[]).length > 0) walks.push([])
      } else if (b.tick % TICK_HZ === 0) (walks.at(-1) as Vec2[]).push(b.player.at)
    }
    if (state.act === 'breach' && next.state.act === 'breach') {
      // R65: each trip down a keeper tunnel, and whether it ran from a strike or went round a hunter's ground.
      if (next.state.breach.player.underground !== null && state.breach.player.underground === null) {
        tally('underground')
        tally(state.breach.headline.phase === 'striking' ? 'underground:strike' : 'underground:quiet')
      }
      // R17: a flare thrown in a strike draws the headline for 20 seconds.
      if (next.state.breach.headline.lure !== null && state.breach.headline.lure === null) tally('strikeLured')
      if (next.state.breach.flaredStations.length > state.breach.flaredStations.length) tally('stationFlare')
      // R27: the crossing's length, the night's ticks to the first arrival at the strongpoint.
      if (next.state.breach.phase === 'atStrongpoint' && counts.arrivedTick === undefined) counts.arrivedTick = ticks.breach
    }
    const t = state.act === 'operations' ? ` ${clock(ticks.operations)}` : state.act === 'breach' ? ` ${clock(ticks.breach)}` : ''
    for (const event of next.events) {
      for (const key of tallyKeys(event)) tally(key)
      // Where it happened: before the tick, since a reload moves the player back to the save.
      const line = describe(event.kind === 'hit' ? state : next.state, event)
      if (line) log.push(`[${state.act}${t}] ${line}`)
    }
    state = next.state
    inputs++
  }
  // R99: the share of the park the player built that the night's walk brought into sight.
  if (lastLevel !== null && (state.act === 'ending' || state.act === 'breach')) {
    const level = lastLevel
    const built = builtOf(state.park)
    const colliders = levelColliders(level)
    const seen = new Set<string>()
    for (const points of walks) {
      const s = sightsAlong(colliders, built, points, level.cellWorldMetres)
      for (const id of s.seen) seen.add(id)
      counts.walkMetres = (counts.walkMetres ?? 0) + s.metres
      counts.blindMetres = (counts.blindMetres ?? 0) + s.blindMetres
    }
    counts.pensBuilt = built.filter((b) => b.kind === 'pen').length
    counts.pensSeen = built.filter((b) => b.kind === 'pen' && seen.has(b.id)).length
    counts.buildingsBuilt = built.filter((b) => b.kind === 'building').length
    counts.buildingsSeen = built.filter((b) => b.kind === 'building' && seen.has(b.id)).length
  }
  if (state.act === 'ending') {
    const card = state.card
    log.push(
      `ending: ${card.ending}, IPO $${card.valuationM.toFixed(0)}M${card.sold ? ' (sold)' : ''}, share ${card.sharePercent}%, ` +
        `${card.reloads} reloads, ${Math.round(card.breachSeconds / 60)} min, ` +
        card.fates.map((f) => `${f.name} ${f.fate}`).join(', '),
    )
  }
  return { final: state, ended: state.act === 'ending', inputs, ticks, log, refusals, counts }
}

/** R89: a living animal within `ROUTE_LIFE.seeMetres` of the player in line of sight, or the headline out hunting there. */
function seesSomething(act: BreachAct): boolean {
  const b = act.breach
  const colliders = levelColliders(act.level)
  const near = (at: { x: number; z: number }): boolean => distance(at, b.player.at) <= ROUTE_LIFE.seeMetres && lineOfSight(colliders, b.player.at, at)
  if (b.headline.phase !== 'away' && near(b.headline.at)) return true
  return b.actors.some((a) => a.mode !== 'dead' && near(a.at))
}
