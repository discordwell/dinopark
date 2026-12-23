/**
 * A run as text, for the browser's save (src/game/app/saving.ts). The state is plain JSON, so the
 * text is the state with a stamp: the save format and the rules the run was played under. A save
 * with another stamp is refused whole, never half-loaded. Pure: the shell passes the clock in.
 * save.test.ts proves a decoded save plays on to the same ending as the run it was taken from.
 */
import { atTheDoorAgain } from './breach/hits.ts'
import { isLaidBody, withBodies, withoutBodies } from './breach/bodies.ts'
import type { BreachAct, EndingAct, GameEvent, GameState } from '../contract/game.ts'
import type { MapSource } from '../contract/paper.ts'
import { RULES_VERSION } from './data/rules.ts'
import * as RULES from './data/rules.ts'
import { advanceGame, legalInputs } from './game.ts'
import { gateReport } from './ratings/funding.ts'
import { ratePark } from './ratings/rate.ts'

/**
 * Bump when GameState's shape or the file's changes, so a save of the old shape is refused instead of loaded. 4: R39's
 * seats (otherCenters, no test ride). 5: a night's level is written without R212's bodies, which its load lays again.
 */
export const SAVE_FORMAT = 5

/** FNV-1a, 32 bits, as hex. */
function fnv1a(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  return (hash >>> 0).toString(16).padStart(8, '0')
}

/** The rules' version and a hash of every number in their tables: a save made under other rules has another stamp. */
export const rulesStamp = (tables: object): string => `${RULES_VERSION} ${fnv1a(JSON.stringify(tables))}`

/** This build's rules. */
export const SAVE_RULES = rulesStamp(RULES)

/**
 * The events after which the browser saves, besides every discrete input (a builder command, a
 * card's continue): a new act, the end of an operations day, and in the breach a job pulled and a hit.
 * Never a plain tick. 05 step 4 (round twelve): the night has no saves, so a station's 'saved' and a
 * death's 'reloaded' are gone from here, and a night is written as it would begin again at the door. R222: passing the
 * town's gate, for from there the night is won.
 */
export const SAVE_EVENTS: ReadonlySet<GameEvent['kind']> = new Set(['actChanged', 'dayEnded', 'jobPulled', 'hit', 'gatePassed'])

/** A run that can still be played: every act but the ending, which nothing saves. */
export type LiveGame = Exclude<GameState, EndingAct>

/** A run worth keeping: one that has not ended and has its first pen (R34: the game places the buildings before it). */
export const worthKeeping = (game: GameState): game is LiveGame => game.act !== 'ending' && (game.act !== 'seed' || game.park.pens.length > 0)

const LIVE_ACTS: readonly string[] = ['seed', 'demoDay', 'build', 'operations', 'ipo', 'breach'] satisfies readonly LiveGame['act'][]

/**
 * Why a save was not loaded. `unreadable`: not a save (damaged or cut short). `otherFormat`,
 * `otherRules`: made by another version of the game. `broken`: stamped right, but this build
 * cannot play it.
 */
export type SaveRefusal = 'unreadable' | 'otherFormat' | 'otherRules' | 'broken'

export type DecodedSave =
  | { readonly ok: true; readonly game: LiveGame; readonly savedAt: number }
  | { readonly ok: false; readonly reason: SaveRefusal }

/**
 * JSON writes -0 as 0, and a state is saved to be loaded strictly equal (a level's yaw facing straight
 * down an axis is -0): -0 is written as this one-key object and read back as -0.
 */
const NEGATIVE_ZERO = '-0'
const keepNegativeZero = (_key: string, value: unknown): unknown => (Object.is(value, -0) ? { [NEGATIVE_ZERO]: true } : value)
const restoreNegativeZero = (_key: string, value: unknown): unknown =>
  value !== null && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 1 && (value as Record<string, unknown>)[NEGATIVE_ZERO] === true ? -0 : value

/**
 * R212 (ruling S): the bodies a night lays for what it draws (bodies.ts withBodies, every one at the end of the level's
 * colliders) are worked out from the level and the park, so a save leaves them out and its load lays them again: on the
 * thrill-seeker's run they were 37 kB of a 136 kB save. A level whose bodies are not its colliders' tail was not laid by
 * withBodies last and is written whole.
 */
function bodiesLeftOut(game: LiveGame): { readonly state: LiveGame; readonly bodies: boolean } {
  if (game.act !== 'breach') return { state: game, bodies: false }
  const colliders = game.level.geometry.colliders
  const first = colliders.findIndex(isLaidBody)
  if (first < 0 || !colliders.slice(first).every(isLaidBody)) return { state: game, bodies: false }
  return { state: { ...game, level: withoutBodies(game.level) }, bodies: true }
}

/**
 * The one night (R267): its ground, houses, rounds and map are worked out from the level it was laid on and the builder's park
 * (`BreachAct.laidOn`), so a save has those in their place: written whole a night was 3.2 MB, and a browser keeps about 5.
 */
function oneNightLeftOut(game: LiveGame): { readonly state: LiveGame; readonly one?: { readonly built?: MapSource } } {
  if (game.act !== 'breach' || game.laidOn === undefined) return { state: game }
  const { laidOn, ...night } = game
  return { state: { ...night, level: laidOn.level }, one: laidOn.built === undefined ? {} : { built: laidOn.built } }
}
/** Lays the one night again on a night that was saved without it (src/core/breach/oneNight.ts oneNightAgain). Handed in, for only a page that opens that night loads it. */
export type LayAgain = (saved: BreachAct, built?: MapSource) => BreachAct

/** `savedAt` is the shell's clock, in milliseconds; the first screen says how long ago that was. */
export function encodeSave(game: LiveGame, savedAt: number): string {
  // 05 step 4: a night left in the browser comes back at the door, whole (the opening, which has not yet reached the door, as it is).
  // R222: out through the town's gate the night is won, and goes on closing where it was left.
  const atTheDoor = game.act === 'breach' && game.breach.opening === null && game.breach.phase !== 'ended' && game.breach.leaving === undefined ? { ...game, breach: atTheDoorAgain(game.breach, game.level) } : game
  const { state: night, one } = oneNightLeftOut(atTheDoor)
  const { state, bodies } = bodiesLeftOut(night)
  return JSON.stringify({ format: SAVE_FORMAT, rules: SAVE_RULES, savedAt, ...(bodies ? { bodies } : {}), ...(one === undefined ? {} : { one }), state }, keepNegativeZero)
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const refused = (reason: SaveRefusal): DecodedSave => ({ ok: false, reason })

/**
 * Parses a save. Text that `encodeSave` wrote under this format and these rules is a GameState by
 * construction, so past the stamp the check is only that the run is live and takes one advance.
 * Never throws. `lay`: for a page that opens the one night; without it a save of one is refused.
 */
export function decodeSave(text: string, lay?: LayAgain): DecodedSave {
  let file: unknown
  try {
    file = JSON.parse(text, restoreNegativeZero)
  } catch {
    return refused('unreadable')
  }
  if (!isRecord(file) || typeof file.format !== 'number' || typeof file.rules !== 'string' || typeof file.savedAt !== 'number' || !isRecord(file.state)) return refused('unreadable')
  if (file.format !== SAVE_FORMAT) return refused('otherFormat')
  if (file.rules !== SAVE_RULES) return refused('otherRules')
  const state = file.state
  if (state.version !== 1 || typeof state.seed !== 'number' || typeof state.act !== 'string' || !LIVE_ACTS.includes(state.act)) return refused('broken')
  let game = state as unknown as LiveGame
  try {
    if (file.bodies === true && game.act === 'breach') game = { ...game, level: withBodies(game.level, game.park, game.risk) }
    if (isRecord(file.one)) {
      if (lay === undefined || game.act !== 'breach') return refused('otherRules')
      game = lay(game, file.one.built as MapSource | undefined)
    }
    const legal = legalInputs(game)
    if (legal.ended) return refused('broken')
    advanceGame(game, legal.inputs[0])
  } catch {
    return refused('broken')
  }
  return { ok: true, game, savedAt: file.savedAt }
}

const ROUND_NAMES = { seriesA: 'Series A', bridge: 'The bridge round' } as const

const money = (m: number): string => (Math.abs(m) >= 1000 ? `$${(m / 1000).toFixed(2)}B` : `$${Math.round(m)}M`)

/** Where a saved run stands, for the first screen: the act, the day, and the valuation or the relays on. */
export function whereSaved(game: LiveGame): string {
  switch (game.act) {
    case 'seed':
      return 'The seed round, building the demo.'
    case 'demoDay':
      return game.result.passed ? `Demo day: Series A raised, ${money(game.result.seriesAM)}.` : 'Demo day: the demo fell short.'
    case 'build':
      return `${ROUND_NAMES[game.round]}, building the park. Valued at ${money(ratePark(game.park, game.risk).valuationM)}.`
    case 'operations': {
      const { day, lastDay, phase } = game.ops
      const when = phase.phase === 'day' ? `day ${day} of ${lastDay} under way` : day === 0 ? 'before day 1' : `day ${day} of ${lastDay} done`
      return `Operations, ${when}. Valued at ${money(gateReport(game.park, game.risk, 'ipo').valuationM)}.`
    }
    case 'ipo':
      return `The IPO: valued at ${money(game.valuation.totalM)}.`
    case 'breach': {
      const on = game.breach.relaysOn.filter(Boolean).length
      return `The breach: ${on} of ${game.breach.relaysOn.length} relays on.`
    }
  }
}
