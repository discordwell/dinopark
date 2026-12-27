/** What is said of the move, as the zoo's closing year and the move's own screen both show it: each line a card or a line in the assistant's chat. */
import type { MovePrint } from '../../assets/looks/brochure/ui/move.ts'
import { MOVE_LINES, type MoveLineId } from '../../core/data/theMove.ts'
import { MOVE_HEAD, MOVE_NOTE } from './moveWords.ts'

/** A card the player reads and puts away: his line, the head that starts his sentence when it has one, and art/zoo's print. */
export interface MoveCard {
  readonly id: MoveLineId
  readonly head: string | null
  readonly text: string
  readonly print: MovePrint
  /** One sentence of ours under his. */
  readonly beside?: string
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

/** One thing the screen says: a card to read and put away, or a line in the chat. */
export type Said = { readonly card: MoveCard } | { readonly chat: MoveChat }

/**
 * The lines heard, in the order core heard them, which is his script's: each as a card or a chat line, as core's
 * MOVE_LINES says it shows. His note about the clock is not shown (R156): in its place the notice's card and then
 * the assistant's line (MOVE_NOTE).
 */
export function saidInOrder(heard: readonly MoveLineId[]): Said[] {
  const out: Said[] = []
  for (const id of heard) {
    const line = MOVE_LINES[id]
    if (line.show === 'card') out.push({ card: { id, head: MOVE_HEAD[id] ?? null, text: line.text, print: CARD_PRINT[id] ?? 'notice', ...(id === 'resorts' ? { beside: MOVE_NOTE.yours } : {}) } })
    else if (line.show === 'chat') out.push({ chat: { id, text: line.text, print: CHAT_PRINT[id] ?? null } })
    else if (id === 'clock') out.push({ card: { id, head: null, text: MOVE_NOTE.notice, print: 'notice' } }, { chat: { id, text: MOVE_NOTE.options, print: null } })
  }
  return out
}
