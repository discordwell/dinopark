/**
 * The move (06, "Zoo, then island"; R150): a pure state machine from the finished zoo to the island not yet
 * built. The news and the regulatory clock start it; the zoo goes on earning month by month; the player may
 * pay the lobbyists, which brings the lease three months nearer and says nothing of it; from the line that
 * names the island the player may move in any month, and the clock's end moves him. Nothing in the game's
 * own flow reaches it: only a game started at the move (the builder's test page).
 */
import type { SpeciesId } from '../../contract/park.ts'
import { ARMOURY, DAY, FB_BUILDING } from '../data/frontBack.ts'
import { LANDING, MOVE_CLOCK, type MoveLineId } from '../data/theMove.ts'
import type { FbPark } from './park.ts'
import { readPark } from './rules.ts'

/** What the player takes to the island: the zoo's cash and its animals (his side's guess: both travel). */
export interface Carried {
  readonly month: number
  /** True when the clock's end took the move for him. */
  readonly forced: boolean
  readonly cashM: number
  /** What the island council sends, $M (running/council.ts). */
  readonly councilM: number
  readonly animals: readonly SpeciesId[]
  /** Months with the gate shut and everything in crates, before the assistant had found the island: 0 for one who stayed till then. */
  readonly waited: number
  /** What was said in them, still to be read. */
  readonly heard: readonly MoveLineId[]
}

export interface MoveState {
  /** The zoo as it stands, earning each month; its cash is the player's. */
  readonly park: FbPark
  /** Months since the clock's line, 0 to MOVE_CLOCK.months. */
  readonly month: number
  /** The lines said so far, in the order said. */
  readonly said: readonly MoveLineId[]
  /** The month the lobbyists were paid, or null. */
  readonly paid: number | null
  /** Null until the move; then what went with it. */
  readonly moved: Carried | null
  /** The clock had run out, and he turned round: the month that runs is the last, and the next end of it moves him for good. */
  readonly late?: true
}

/** 'clock': the clock runs and no site is found; 'located': the island is named and the move is the player's; 'island-not-built': moved, and nothing of the island exists yet. */
export type MoveStage = 'clock' | 'located' | 'island-not-built'

export type MoveInput =
  /** A month of the calendar passes. */
  | { readonly type: 'month' }
  /** Pay the lobbyists (MOVE_CLOCK.lobbyM), once, before the island is named. */
  | { readonly type: 'lobby' }
  /** Leave: from the second month on (MOVE_CLOCK.leaveFrom). Before the island is named the gate is shut, and the months till then go by in crates. */
  | { readonly type: 'move' }

export type MoveRefusal =
  | { readonly code: 'not-yet' }
  | { readonly code: 'same' }
  | { readonly code: 'cash'; readonly priceM: number; readonly cashM: number }
  | { readonly code: 'over' }

export type MoveOutcome =
  | { readonly ok: true; readonly state: MoveState; readonly heard: readonly MoveLineId[] }
  | { readonly ok: false; readonly refusal: MoveRefusal }

/** The first month's state on a finished zoo: the good news, the bad news and the clock, said at once. */
export function moveStart(park: FbPark): MoveState {
  return { park, month: 0, said: ['goodNews', 'badNews', 'clock'], paid: null, moved: null }
}

export function stageOf(s: MoveState): MoveStage {
  if (s.moved) return 'island-not-built'
  return s.said.includes('lease') ? 'located' : 'clock'
}

/** The in-game timer: months until the clock's end moves the player. The lobbyists change nothing it shows. */
export const monthsLeft = (s: MoveState): number => MOVE_CLOCK.months - s.month

/** The month the lease line comes: six after "nothing great", three sooner with the lobbyists paid, never before their answer. */
export function leaseMonth(s: Pick<MoveState, 'paid'>): number {
  const plain = MOVE_CLOCK.nothingGreatMonth + MOVE_CLOCK.leaseAfter
  return s.paid === null ? plain : Math.max(plain - MOVE_CLOCK.lobbyCutsMonths, s.paid + MOVE_CLOCK.noDiceAfter)
}

/** What the zoo nets in a month: its gate's takings less its upkeep, for MOVE_CLOCK.daysAMonth days (no breakouts are run). */
export function monthNetM(park: FbPark): number {
  let upkeepM = 0
  for (const b of park.buildings) upkeepM += FB_BUILDING[b.kind].upkeepM + (b.armoury ? ARMOURY.upkeepM : 0)
  return (readPark(park).guests * DAY.ticketM - upkeepM) * MOVE_CLOCK.daysAMonth
}

const carry = (s: MoveState, forced: boolean, waited = 0, heard: readonly MoveLineId[] = []): Carried => ({
  month: s.month, forced, cashM: s.park.cashM, councilM: LANDING.usualM, animals: s.park.pens.map((p) => p.species), waited, heard,
})
/** Whether he may leave now. */
export const mayLeave = (s: MoveState): boolean => !s.moved && (s.said.includes('lease') || s.month >= MOVE_CLOCK.leaveFrom)

/** The year as it was before he left, for one who turns round on the farewell page: the island has not begun (day-3, D80). Null where he has done so after the clock's end already. */
export function stayed(s: MoveState): MoveState | null {
  const { moved, late } = s
  if (!moved || (moved.forced && late)) return null
  return { ...s, moved: null, month: s.month - moved.waited, said: s.said.filter((id) => !moved.heard.includes(id)), ...(moved.forced ? { late: true as const } : {}) }
}

export function stepMove(s: MoveState, input: MoveInput): MoveOutcome {
  if (s.moved) return { ok: false, refusal: { code: 'over' } }
  switch (input.type) {
    case 'lobby': {
      if (s.paid !== null || s.said.includes('lease')) return { ok: false, refusal: { code: 'same' } }
      if (s.park.cashM < MOVE_CLOCK.lobbyM) return { ok: false, refusal: { code: 'cash', priceM: MOVE_CLOCK.lobbyM, cashM: s.park.cashM } }
      return { ok: true, state: { ...s, paid: s.month, park: { ...s.park, cashM: s.park.cashM - MOVE_CLOCK.lobbyM } }, heard: [] }
    }
    case 'move': {
      if (!mayLeave(s)) return { ok: false, refusal: { code: 'not-yet' } }
      if (s.said.includes('lease')) return { ok: true, state: { ...s, moved: carry(s, false) }, heard: [] }
      // The zoo is over the day the gate is shut: nothing comes in and nothing goes out till the island is found, and his script is told whole.
      const month = leaseMonth(s), script: readonly MoveLineId[] = [...(s.paid === null ? [] : ['noDice' as const]), 'nothingGreat', 'lease', 'resorts'], heard = script.filter((id) => !s.said.includes(id))
      const there: MoveState = { ...s, month, said: [...s.said, ...heard] }
      return { ok: true, state: { ...there, moved: carry(there, false, month - s.month, heard) }, heard }
    }
    case 'month': {
      const month = s.month + 1
      const park = { ...s.park, cashM: s.park.cashM + monthNetM(s.park) }
      const heard: MoveLineId[] = []
      const say = (id: MoveLineId, due: boolean): void => { if (due && !s.said.includes(id)) heard.push(id) }
      say('noDice', s.paid !== null && month >= s.paid + MOVE_CLOCK.noDiceAfter)
      say('nothingGreat', month >= MOVE_CLOCK.nothingGreatMonth)
      const located = month >= leaseMonth(s)
      say('lease', located)
      say('resorts', located)
      const next: MoveState = { ...s, month, park, said: [...s.said, ...heard] }
      return { ok: true, state: month >= MOVE_CLOCK.months ? { ...next, moved: carry(next, true) } : next, heard }
    }
  }
}

/** The money the island starts with: the zoo's, and what the council's letter brings. */
export const landedM = (cashM: number, councilM: number = LANDING.usualM): number => Math.max(0, cashM) + councilM

/**
 * What the island council adds to the zoo's money, and the cash the island opens with (round twenty-two: the last card said
 * $101.8M and the island opened at $66.8M with nothing said).
 */
export function landingOf(cashM: number, councilM: number): { readonly councilM: number; readonly startM: number } {
  const startM = landedM(cashM, councilM)
  return { councilM: startM - cashM, startM }
}
