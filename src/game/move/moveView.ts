/**
 * The move on the test page (R148 step 4, R150): what its screen shows of core's MoveState, pure. Reached only
 * from main.ts's `?move=` by a dynamic import; nothing of it is on the plain address (plainAddress.test.ts).
 */
import type { MovePrint } from '../../assets/looks/brochure/ui/move.ts'
import { MOVE_CLOCK, MOVE_LINES, type MoveLineId } from '../../core/data/theMove.ts'
import { monthsLeft, stageOf, stepMove, type MoveState } from '../../core/frontback/move.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { zooAtTheMove } from '../../core/island/zoo.ts'
import { MOVE_HEAD, MOVE_NOTE, MOVE_TICKET } from './moveWords.ts'

/**
 * The zoo as the move takes it: the park at Series B's end less round 4's grant, which the island's rounds replace
 * (core's zooAtTheMove at month 0). Its cash is then the island's landing at every month of the move, so the move's
 * cash, its last card and the island say one sum (core, 11:58Z).
 */
export const zooLeft = (zoo: FbPark): FbPark => ({ ...zoo, cashM: zooAtTheMove(zoo, 0, false).cashM })

/** A card the player reads and puts away: his line, the head that starts his sentence when it has one, and art/zoo's print. */
export interface MoveCard {
  readonly id: MoveLineId
  readonly head: string | null
  readonly text: string
  readonly print: MovePrint
}

/**
 * A picture in the assistant's chat: one of art/zoo's prints, or 'confirmed', the lobbyists' print going to the
 * closure notice and the Ministry's seal pressed on it: what "no dice; they're confirmed" answers, without a word.
 */
export type ChatPrint = MovePrint | 'confirmed'

/** A line in the assistant's chat, which the player may read or ignore; the lease and the lobbyists' answer show a print. */
export interface MoveChat {
  readonly id: MoveLineId
  readonly text: string
  readonly print: ChatPrint | null
}

const CARD_PRINT: Readonly<Partial<Record<MoveLineId, MovePrint>>> = { goodNews: 'first', badNews: 'shut', clock: 'notice', resorts: 'resort' }
const CHAT_PRINT: Readonly<Partial<Record<MoveLineId, ChatPrint>>> = { lease: 'lease', noDice: 'confirmed' }

/**
 * The lines heard, split into cards (queued, read in turn) and chat lines, as core's MOVE_LINES says each shows.
 * His note about the clock is not shown (R156): in its place the notice's card and the assistant's line (MOVE_NOTE).
 */
export function shownLines(heard: readonly MoveLineId[]): { cards: MoveCard[]; chat: MoveChat[] } {
  const cards: MoveCard[] = []
  const chat: MoveChat[] = []
  for (const id of heard) {
    const line = MOVE_LINES[id]
    if (line.show === 'card') cards.push({ id, head: MOVE_HEAD[id] ?? null, text: line.text, print: CARD_PRINT[id] ?? 'notice' })
    else if (line.show === 'chat') chat.push({ id, text: line.text, print: CHAT_PRINT[id] ?? null })
    else if (id === 'clock') {
      cards.push({ id, head: null, text: MOVE_NOTE.notice, print: 'notice' })
      chat.push({ id, text: MOVE_NOTE.options, print: null })
    }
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
