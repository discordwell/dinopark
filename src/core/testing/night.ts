/**
 * A night played to its ending by a scripted night player, for the test door's tests and tools: the
 * skilled player (it reacts at once, aims best) and the first-timer (it reads the map, aims worst,
 * learns from each death), both taking the helicopter at the strongpoint.
 */
import type { BreachAct, EndingCard, GameState } from '../../contract/game.ts'
import type { BreachProfile } from '../data/bot.ts'
import { TICK_HZ } from '../data/scale.ts'
import { advanceGame } from '../game.ts'
import { distance } from '../geom/vec2.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../scripted/breachBot.ts'

/** Each night player's aim and caution (table 3.8's range): the twist-aware player's and the careful first-timer's. */
export const NIGHT_PLAYERS: Readonly<Record<BreachProfile, number>> = { skilled: 0.7, firstTimer: 0.3, screen: 0.3, frightened: 0.3, backTurner: 0.3, slow: 0.3, finisher: 0.3, holder: 0.3 }

export interface Night {
  readonly ending: EndingCard['ending'] | null
  /** Minutes of night from the cut, the opening scene included. */
  readonly minutes: number
  /** Metres the player walked, every life counted (a reload's jump back is not a walk). */
  readonly metres: number
  /** The player's deaths (reloads) and the detail's dead on the card. */
  readonly deaths: number
  readonly detailDead: number
}

/** An hour of ticks: a night still going after this is stuck. */
const NIGHT_TICKS_MAX = 60 * 60 * TICK_HZ
/** A move in one tick longer than this is a reload's jump, not a walk. */
const JUMP_METRES = 2

export function playNight(start: BreachAct, profile: BreachProfile): Night {
  let state: GameState = start
  let last: BreachAct = start
  let mind: BotMind = FRESH_MIND
  let ticks = 0
  let metres = 0
  while (state.act === 'breach' && ticks < NIGHT_TICKS_MAX) {
    last = state
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(`the breach refused a scripted input: ${JSON.stringify(next.refusal)}`)
    if (next.state.act === 'breach') {
      const step = distance(state.breach.player.at, next.state.breach.player.at)
      if (step < JUMP_METRES) metres += step
    }
    state = next.state
    ticks++
  }
  const card = state.act === 'ending' ? state.card : null
  return {
    ending: card?.ending ?? null,
    minutes: ticks / TICK_HZ / 60,
    metres,
    deaths: card?.reloads ?? last.breach.reloads,
    detailDead: card?.fates.filter((f) => f.fate === 'died').length ?? last.breach.dead.length,
  }
}

/** One line: the ending, minutes, metres and deaths. */
export const nightLine = (n: Night): string =>
  `${n.ending ?? 'no ending'}, ${n.minutes.toFixed(1)} min, ${Math.round(n.metres)} m, ${n.deaths} player deaths, ${n.detailDead} of the detail dead`
