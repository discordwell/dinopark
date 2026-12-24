/**
 * An act of the older game as text: a moment to open by hand (src/game/app/devStates.ts), and what its tests are written with. What a
 * player's game is kept as is src/core/keep's. The state is plain JSON, so the text is the state with a stamp: the save format and the rules the run was played under. A save
 * with another stamp is refused whole, never half-loaded. Pure: the shell passes the clock in.
 * save.test.ts proves a decoded save plays on to the same ending as the run it was taken from.
 */
import { isLaidBody, withBodies, withoutBodies } from './breach/bodies.ts'
import type { BreachAct, EndingAct, GameEvent, GameState } from '../contract/game.ts'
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

/**
 * A print of a thing by what is in it, whatever order it was written in: an island that was saved and opened has an animal's genes in another, and the
 * night laid on it was taken for one on another ground (2026-12-23).
 */
export function printOf(thing: unknown): string {
  let hash = FNV
  const feed = (text: string): void => { for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) }
  // The same text as JSON.stringify's, its keys in order, fed as it is written: a level's is some megabytes.
  const write = (v: unknown): void => {
    if (typeof v === 'number') return feed(Number.isFinite(v) ? String(v) : 'null')
    if (typeof v === 'string') return feed(JSON.stringify(v))
    if (v === null || typeof v !== 'object') return feed(JSON.stringify(v) ?? 'null')
    if (ArrayBuffer.isView(v)) return feed(JSON.stringify(v))
    if (Array.isArray(v)) {
      feed('[')
      for (let i = 0; i < v.length; i++) {
        if (i > 0) feed(',')
        write(v[i])
      }
      return feed(']')
    }
    const of = v as Readonly<Record<string, unknown>>
    let keys = Object.keys(of).sort()
    // Whole numbers come first in any object, by their size.
    if (keys.some((k) => k !== '' && k.charCodeAt(0) < 58)) keys = Object.keys(Object.fromEntries(keys.map((k) => [k, 0])))
    let first = true
    feed('{')
    for (const k of keys) {
      const its = of[k]
      if (its === undefined || typeof its === 'function' || typeof its === 'symbol') continue
      feed(first ? named(k) : `,${named(k)}`)
      first = false
      write(its)
    }
    feed('}')
  }
  write(thing)
  return (hash >>> 0).toString(16).padStart(8, '0')
}
const names = new Map<string, string>()
const named = (key: string): string => { let n = names.get(key); if (n === undefined) { n = `${JSON.stringify(key)}:`; if (names.size < 4096) names.set(key, n) } return n }
const FNV = 0x811c9dc5

/** FNV-1a, 32 bits, as hex. */
export function fnv1a(text: string): string {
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
 * Never a plain tick. A station's 'saved' and a death's 'reloaded' are gone from here since 05 step 4 (round twelve); a night
 * is written as it stands, and left in the middle it goes on from there (R313). R222: passing the town's gate, for from there the
 * night is won.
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
export const keepNegativeZero = (_key: string, value: unknown): unknown => (Object.is(value, -0) ? { [NEGATIVE_ZERO]: true } : value)
export const restoreNegativeZero = (_key: string, value: unknown): unknown =>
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

/** `savedAt` is the shell's clock, in milliseconds; the first screen says how long ago that was. */
export function encodeSave(game: LiveGame, savedAt: number): string {
  const { state, bodies } = bodiesLeftOut(game)
  return JSON.stringify({ format: SAVE_FORMAT, rules: SAVE_RULES, savedAt, ...(bodies ? { bodies } : {}), state }, keepNegativeZero)
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const refused = (reason: SaveRefusal): DecodedSave => ({ ok: false, reason })

/**
 * Parses a save. Text that `encodeSave` wrote under this format and these rules is a GameState by
 * construction, so past the stamp the check is only that the run is live and takes one advance.
 * Never throws.
 */
export function decodeSave(text: string): DecodedSave {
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
