/**
 * The move on the test page (R148 step 4, R150): what its screen shows of core's MoveState, pure. Reached only
 * from main.ts's `?move=` by a dynamic import; nothing of it is on the plain address (plainAddress.test.ts).
 */
import type { MovePrint } from '../../assets/looks/brochure/ui/move.ts'
import { MOVE_CLOCK, MOVE_LINES, type MoveLineId } from '../../core/data/theMove.ts'
import { monthsLeft, stageOf, stepMove, type MoveState } from '../../core/frontback/move.ts'
import { MOVE_HEAD, MOVE_TICKET } from './moveWords.ts'

/** A card the player reads and puts away: his line, the head that starts his sentence when it has one, and art/zoo's print. */
export interface MoveCard {
  readonly id: MoveLineId
  readonly head: string | null
  readonly text: string
  readonly print: MovePrint
}

/** A line in the assistant's chat, which the player may read or ignore; the lease shows its print. */
export interface MoveChat {
  readonly id: MoveLineId
  readonly text: string
  readonly print: MovePrint | null
}

const PRINT: Readonly<Partial<Record<MoveLineId, MovePrint>>> = { goodNews: 'first', badNews: 'shut', clock: 'notice', lease: 'lease', resorts: 'resort' }

/** The lines heard, split into cards (queued, read in turn) and chat lines, as core's MOVE_LINES says each shows. */
export function shownLines(heard: readonly MoveLineId[]): { cards: MoveCard[]; chat: MoveChat[] } {
  const cards: MoveCard[] = []
  const chat: MoveChat[] = []
  for (const id of heard) {
    const line = MOVE_LINES[id]
    if (line.show === 'card') cards.push({ id, head: MOVE_HEAD[id] ?? null, text: line.text, print: PRINT[id] ?? 'notice' })
    else chat.push({ id, text: line.text, print: PRINT[id] ?? null })
  }
  return { cards, chat }
}

/** What the move's panel offers now: the clock in months, the cash, the lobbyists while they can be paid, and the move once it is the player's. */
export interface MovePanel {
  readonly month: number
  readonly monthsLeft: number
  readonly cashM: number
  /** The lobbyists' price while they may be paid; with `paid`, their print and no button. */
  readonly lobby: { readonly priceM: number; readonly refused: string | null } | null
  readonly paid: boolean
  /** True once the island is named: the move is the player's to take (R150). */
  readonly move: boolean
  /** The end: moved, the island not built. */
  readonly over: { readonly forced: boolean; readonly cashM: number; readonly animals: number; readonly month: number } | null
}

export function movePanel(s: MoveState): MovePanel {
  const stage = stageOf(s)
  const lobbyOut = stepMove(s, { type: 'lobby' })
  const lobbyOpen = s.paid === null && stage === 'clock'
  return {
    month: s.month,
    monthsLeft: monthsLeft(s),
    cashM: s.park.cashM,
    lobby: lobbyOpen ? { priceM: MOVE_CLOCK.lobbyM, refused: lobbyOut.ok ? null : MOVE_TICKET(lobbyOut.refusal) } : null,
    paid: s.paid !== null,
    move: stage === 'located',
    over: s.moved ? { forced: s.moved.forced, cashM: s.moved.cashM, animals: s.moved.animals.length, month: s.moved.month } : null,
  }
}
