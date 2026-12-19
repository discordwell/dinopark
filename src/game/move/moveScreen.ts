/**
 * The move, on the test page only (R148 step 4; R150): a finished zoo at Series B's end (core's parkAtRound,
 * the follower), the news and the regulatory clock as his cards, the assistant's chat, the calendar in months,
 * the lobbyists to pay, the move offered once the island is named and taken at the clock's end, and one card
 * that says the island is not built yet. main.ts loads this only for `?move=`: no link, word or picture of it is
 * on the plain address (plainAddress.test.ts).
 */
import { advisor } from '../../assets/looks/brochure/ui/advisor.ts'
import { calendar, lobbyIcon, movePicture } from '../../assets/looks/brochure/ui/move.ts'
import { MOVE_CLOCK } from '../../core/data/theMove.ts'
import { moveStart, stepMove, type MoveInput, type MoveState } from '../../core/frontback/move.ts'
import { parkAtRound } from '../../core/frontback/play.ts'
import { esc, money } from '../builder/panels.ts'
import { movePanel, shownLines, type MoveCard, type MoveChat } from './moveView.ts'
import { MOVE_WORDS as T } from './moveWords.ts'

/** The zoo the move starts on: the park at Series B's end, the last round of the zoo (core's entry). */
export const MOVE_ROUND = 3

const CSS = `
.mv{position:fixed;inset:0;background:#bfe6df;color:#123849;font:15px/1.4 system-ui,sans-serif;overflow:auto;z-index:10}
.mv .top{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;padding:14px 16px}
.mv .clock{background:#fff8e0;border:2px solid #123849;border-radius:8px;padding:8px 10px;box-shadow:2px 3px 0 #03263355;text-align:center}
.mv .clock svg{width:132px;height:108px;display:block}
.mv .clock b{display:block;font:800 17px Georgia,serif;margin-top:2px}
.mv .side{display:flex;flex-direction:column;gap:10px;margin-left:auto;align-items:flex-end}
.mv .cash{background:#fff8e0;border:2px solid #123849;border-radius:8px;padding:6px 12px;font:800 22px Arial,sans-serif;box-shadow:2px 3px 0 #03263355}
.mv button{font:700 15px system-ui,sans-serif;color:#123849;background:#ffcb47;border:2px solid #123849;border-radius:8px;padding:7px 12px;cursor:pointer;box-shadow:2px 3px 0 #03263355;display:inline-flex;align-items:center;gap:8px}
.mv button:hover{background:#ffe08a}
.mv button.ghost{background:#fff8e0}
.mv button.no{background:#ed4034;color:#fff}
.mv button svg{width:28px;height:28px}
.mv .paid{display:flex;align-items:center;gap:8px;font-weight:700}
.mv .paid svg{width:120px;height:76px;border:2px solid #123849;border-radius:6px}
.mv .chat{position:fixed;left:16px;bottom:16px;max-width:min(360px,calc(100% - 32px));display:flex;flex-direction:column;gap:8px}
.mv .chat .line{display:flex;gap:8px;align-items:flex-end}
.mv .chat .face{width:44px;height:44px;flex:none}
.mv .chat .face svg{width:100%;height:100%;display:block}
.mv .chat .say{background:#fff5d5;border:2px solid #123849;border-radius:14px;padding:8px 12px;box-shadow:2px 3px 0 rgba(6,60,68,.34);font-weight:600}
.mv .chat .say svg{display:block;width:160px;max-width:100%;height:auto;margin-top:6px;border-radius:6px}
.mv .chat .say.old{opacity:.6}
.mv .card{position:fixed;left:min(max(50%,622px),calc(100% - 246px));top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100% - 32px));background:#fff8e0;border:3px solid #123849;border-radius:12px;padding:14px 16px;box-shadow:4px 6px 0 #03263366;display:flex;flex-direction:column;gap:10px}
.mv .card .print svg{display:block;width:100%;height:auto;border-radius:8px}
.mv .card .head{font:700 17px Georgia,serif;margin-right:.3em}
.mv .card p{margin:0;font-size:16px}
.mv .card .go{align-self:flex-end}
.mv .card a{align-self:flex-end;font:700 15px system-ui,sans-serif;color:#123849;background:#ffcb47;border:2px solid #123849;border-radius:8px;padding:7px 12px;text-decoration:none;box-shadow:2px 3px 0 #03263355}
`

/** What a test drives: the state, a step, and the time passing (the page's own clock moves it too). */
export interface MoveHooks {
  state(): MoveState
  input(input: MoveInput): boolean
  seconds(s: number): void
  cards(): number
}

export function openMove(root: HTMLElement, seed: number, testPage = '../test/'): MoveHooks {
  const style = document.createElement('style')
  style.textContent = CSS
  document.head.append(style)
  const el = document.createElement('div')
  el.className = 'mv'
  root.append(el)

  let state = moveStart(parkAtRound(seed, 'follower', MOVE_ROUND))
  const first = shownLines(state.said)
  const cards: MoveCard[] = [...first.cards]
  const chat: MoveChat[] = [...first.chat]
  let ticket: string | null = null
  let ticketFor = 0
  /** Seconds into the month; the clock stands while a card is up. */
  let inMonth = 0

  const input = (i: MoveInput): boolean => {
    const out = stepMove(state, i)
    if (!out.ok) return false
    state = out.state
    const said = shownLines(out.heard)
    cards.push(...said.cards)
    chat.push(...said.chat)
    if (i.type === 'month') inMonth = 0
    draw()
    return true
  }

  const draw = () => {
    const p = movePanel(state)
    const lobby = p.lobby
      ? `<button data-act="lobby" class="${ticket ? 'no' : ''}">${lobbyIcon}<span>${esc(ticket ?? `${T.lobby} ${money(p.lobby.priceM)}`)}</span></button>`
      : p.paid && !p.over ? `<div class="paid">${movePicture('lobby')}<span>${esc(T.lobbyPaid)}</span></div>` : ''
    const top = p.over ? '' : `<div class="top">
      <div class="clock" role="img" aria-label="${esc(T.monthsLeft(p.monthsLeft))}">${calendar(p.month)}<b>${esc(T.monthsLeft(p.monthsLeft))}</b></div>
      <div class="side"><div class="cash">${money(p.cashM)}</div>${lobby}
        ${p.move && cards.length === 0 ? `<button data-act="move">${esc(T.move)}</button>` : ''}
        ${cards.length === 0 ? `<button data-act="month" class="ghost">${esc(T.nextMonth)}</button>` : ''}</div></div>`
    const lines = p.over ? '' : `<div class="chat">${chat.map((c, i) => `<div class="line"><div class="face" title="${esc(T.assistant)}">${advisor.neutral}</div><div class="say${i < chat.length - 1 ? ' old' : ''}">${esc(c.text)}${c.print ? movePicture(c.print, p.month) : ''}</div></div>`).join('')}</div>`
    const card = cards[0]
    const shown = p.over
      ? `<div class="card" role="dialog"><div class="print">${movePicture('lease', p.over.month)}</div><div class="head">${esc(T.endTitle)}</div>
          ${p.over.forced ? `<p>${esc(T.endForced)}</p>` : ''}<p>${esc(T.endCarried(p.over.cashM, p.over.animals, p.over.month))}</p>
          <a href="${esc(testPage)}">${esc(T.back)}</a></div>`
      : card ? `<div class="card" role="dialog"><div class="print">${movePicture(card.print, p.month)}</div><p>${card.head ? `<b class="head">${esc(card.head)}</b>` : ''}${esc(card.text)}</p><button class="go" data-act="read">${esc(T.goOn)}</button></div>` : ''
    el.innerHTML = top + lines + shown
  }

  el.addEventListener('click', (e) => {
    const b = e.target instanceof Element ? e.target.closest('button') : null
    const what = b?.getAttribute('data-act')
    if (what === 'read') {
      cards.shift()
      draw()
    } else if (what === 'lobby') {
      const out = stepMove(state, { type: 'lobby' })
      if (out.ok) input({ type: 'lobby' })
      else {
        ticket = movePanel(state).lobby?.refused ?? null
        ticketFor = 2
        draw()
      }
    } else if (what === 'move' || what === 'month') input({ type: what })
  })

  const seconds = (s: number) => {
    if (ticket !== null && (ticketFor -= s) <= 0) {
      ticket = null
      draw()
    }
    if (cards.length > 0 || state.moved) return
    inMonth += s
    if (inMonth >= MOVE_CLOCK.secondsAMonth) input({ type: 'month' })
  }
  let last = performance.now()
  const tick = (now: number) => {
    seconds(Math.min(0.25, (now - last) / 1000))
    last = now
    if (el.isConnected) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  draw()
  return { state: () => state, input, seconds, cards: () => cards.length }
}
