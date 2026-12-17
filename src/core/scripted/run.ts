/**
 * Unit `scripted`. A whole run in Node: from a seed to the ending card, by scripted inputs only.
 * `pnpm play:node` (tools/play-node.ts) prints its summary.
 */
import type { GameEvent, GameInput, GameState } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { TICK_HZ } from '../data/scale.ts'
import { advanceGame, legalInputs, newGame } from '../game.ts'
import { cellOfWorld, cellX, cellY } from '../ids.ts'
import { penWalkAutopilot } from '../park/penWalk.ts'
import { ordersToCommand } from '../ops/orders.ts'
import { nextBreachInput } from './breachBot.ts'
import { nextBuilderInput } from './builderBot.ts'
import { PERSONA_PLANS, type Persona } from './personas.ts'

export interface RunOptions {
  readonly seed: Seed
  readonly persona: Persona
  /** Stop with `ended: false` after this many advances. */
  readonly maxInputs: number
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
}

/** The persona's input for any act; null when its plan has nothing the act accepts. */
export function personaInput(state: GameState, persona: Persona): GameInput | null {
  const plan = PERSONA_PLANS[persona]
  switch (state.act) {
    case 'seed': {
      const input = nextBuilderInput(state, plan)
      return input && { act: 'seed', input }
    }
    case 'build': {
      const input = nextBuilderInput(state, plan)
      return input && { act: 'build', input }
    }
    case 'demoDay':
      return { act: 'demoDay', input: { kind: 'continue' } }
    case 'operations': {
      const command = ordersToCommand(state, plan.orders)
      if (command === null && state.walk !== null) return { act: 'operations', input: { kind: 'walk', input: penWalkAutopilot(state.walk) } }
      return { act: 'operations', input: { kind: 'tick', input: { command } } }
    }
    case 'ipo':
      return { act: 'ipo', input: { kind: 'continue' } }
    case 'breach':
      return { act: 'breach', input: nextBreachInput(state, plan.skill) }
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
      return `risk +${event.points} naming member ${event.member}`
    case 'walkStarted':
      return `pen walk (${event.purpose}) into pen ${event.pen}`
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
  let state: GameState = newGame(options.seed)
  const log: string[] = []
  let inputs = 0
  let refusals = 0
  const ticks = { operations: 0, breach: 0 }
  while (state.act !== 'ending' && inputs < options.maxInputs) {
    let input = scriptedInput(state, options.persona)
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
    const t = state.act === 'operations' ? ` ${clock(ticks.operations)}` : state.act === 'breach' ? ` ${clock(ticks.breach)}` : ''
    for (const event of next.events) {
      const line = describe(next.state, event)
      if (line) log.push(`[${state.act}${t}] ${line}`)
    }
    state = next.state
    inputs++
  }
  if (state.act === 'ending') {
    const card = state.card
    log.push(
      `ending: ${card.ending}, IPO $${card.valuationM.toFixed(0)}M${card.sold ? ' (sold)' : ''}, share ${card.sharePercent}%, ` +
        `${card.reloads} reloads, ${Math.round(card.breachSeconds / 60)} min, ` +
        card.fates.map((f) => `${f.name} ${f.fate}`).join(', '),
    )
  }
  return { final: state, ended: state.act === 'ending', inputs, ticks, log, refusals }
}
