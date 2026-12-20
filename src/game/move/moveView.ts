/**
 * The move on the test page (R148 step 4, R150): what its screen shows of core's MoveState, pure. Reached only
 * from main.ts's `?move=` by a dynamic import; nothing of it is on the plain address (plainAddress.test.ts).
 */
import type { MovePrint } from '../../assets/looks/brochure/ui/move.ts'
import { MOVE_CLOCK, MOVE_LINES, type MoveLineId } from '../../core/data/theMove.ts'
import { monthsLeft, stageOf, stepMove, type MoveState } from '../../core/frontback/move.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { zooAtTheMove } from '../../core/island/zoo.ts'
import { islandGround } from '../../core/island/map.ts'
import { landingPriceM } from '../../core/island/start.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'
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
    if (line.show === 'card') out.push({ card: { id, head: MOVE_HEAD[id] ?? null, text: line.text, print: CARD_PRINT[id] ?? 'notice' } })
    else if (line.show === 'chat') out.push({ chat: { id, text: line.text, print: CHAT_PRINT[id] ?? null } })
    else if (id === 'clock') out.push({ card: { id, head: null, text: MOVE_NOTE.notice, print: 'notice' } }, { chat: { id, text: MOVE_NOTE.options, print: null } })
  }
  return out
}

/** The lines heard, split into cards and chat lines (each kept in its order). */
export function shownLines(heard: readonly MoveLineId[]): { cards: MoveCard[]; chat: MoveChat[] } {
  const said = saidInOrder(heard)
  return { cards: said.flatMap((s) => ('card' in s ? [s.card] : [])), chat: said.flatMap((s) => ('chat' in s ? [s.chat] : [])) }
}

/**
 * What the move has said on screen and what it has still to say, in his order: a card waits for the player to put it
 * away, and nothing after it is said until then; a chat line is said at once; and a card that comes after a chat line
 * opens only after FB_VIEW.chatBeforeCardSeconds, so the line is read first ("Great news! ... Tuvalu ..." before the
 * resorts card: the owner's "and then he introduces the main mechanic").
 */
export interface MoveFront {
  /** Said but not yet on screen, in order. The first, when a card and `beatS` is 0, is the card up. */
  readonly queue: readonly Said[]
  /** The chat's lines on screen, in the order said. */
  readonly chat: readonly MoveChat[]
  /** Seconds before the card at the queue's front opens. */
  readonly beatS: number
}

function release(f: MoveFront): MoveFront {
  let i = 0
  while (i < f.queue.length && 'chat' in f.queue[i]!) i++
  if (i === 0) return f
  const said = f.queue.slice(0, i).map((s) => (s as { chat: MoveChat }).chat)
  return { queue: f.queue.slice(i), chat: [...f.chat, ...said], beatS: i < f.queue.length ? FB_VIEW.chatBeforeCardSeconds : f.beatS }
}

/** The move's first lines, said as far as the first card. */
export const frontOf = (heard: readonly MoveLineId[]): MoveFront => release({ queue: saidInOrder(heard), chat: [], beatS: 0 })
/** Lines core heard, said after everything before them. */
export const hear = (f: MoveFront, heard: readonly MoveLineId[]): MoveFront => release({ ...f, queue: [...f.queue, ...saidInOrder(heard)] })
/** The card up, or none: a card still waiting on its beat is not up. */
export const cardUp = (f: MoveFront): MoveCard | null => {
  const first = f.queue[0]
  return first && 'card' in first && f.beatS <= 0 ? first.card : null
}
/** The card up put away, and what follows it said; with no card up, nothing changes. */
export const putAway = (f: MoveFront): MoveFront => (cardUp(f) ? release({ ...f, queue: f.queue.slice(1) }) : f)
/** The chat's lines on screen: the newest FB_VIEW.moveChatShown; an older line has left (round twenty-five). */
export const chatShown = (f: MoveFront): readonly MoveChat[] => f.chat.slice(-FB_VIEW.moveChatShown)
/** Time passing: the beat before a card runs out. */
export const pass = (f: MoveFront, seconds: number): MoveFront => (f.beatS > 0 ? { ...f, beatS: Math.max(0, f.beatS - seconds) } : f)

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
  /** What the next month adds to the cash (the zoo's takings less its upkeep); null once moved. */
  readonly monthM: number | null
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
    monthM: monthEarned(s),
    over: s.moved ? { forced: s.moved.forced, cashM: s.moved.cashM, animals: s.moved.animals.length, month: s.moved.month } : null,
  }
}

/** What the next month adds to the zoo's cash, as the month's step makes it; null when no month can pass. */
function monthEarned(s: MoveState): number | null {
  const next = stepMove(s, { type: 'month' })
  return next.ok ? next.state.park.cashM - s.park.cashM : null
}

/**
 * What the landing takes from the zoo's money on `seed`'s island (core's landingPriceM, 07 rule 1: the first land,
 * the airstrip, the control room and a resort), and what is left, the cash the island opens with (round twenty-two:
 * the last card said $101.8M and the island opened at $66.8M with nothing said).
 */
export function landingOf(seed: number, cashM: number): { readonly priceM: number; readonly leftM: number } {
  const ground = islandGround(seed)
  const priceM = landingPriceM(ground.zones[ground.landing]!)
  return { priceM, leftM: cashM - priceM }
}
