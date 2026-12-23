/**
 * The move, on the test page only (R148 step 4; R150; R156): a finished zoo at Series B's end (core's parkAtRound,
 * the follower), seen behind everything with its days running; the news as his cards, the closure notice, the
 * assistant's chat, the calendar in months as the timer,
 * the lobbyists to pay, the move offered once the island is named and taken at the clock's end, and the last card:
 * what the zoo carries, its cash the sum the island lands with, and its click hands the page on to the island. main.ts loads this only behind the test door: no link, word or picture of it is on the
 * plain address (plainAddress.test.ts).
 */
import { advisor } from '../../assets/looks/brochure/ui/advisor.ts'
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import { seal } from '../../assets/looks/brochure/ui/letters.ts'
import { calendar, lobbyIcon, movePicture } from '../../assets/looks/brochure/ui/move.ts'
import { MOVE_CLOCK } from '../../core/data/theMove.ts'
import { cellOf, penById, sideOf, xOf, yOf } from '../../core/frontback/park.ts'
import { gateSigns } from '../../core/frontback/view.ts'
import { animalName } from '../../core/view/fbWords.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { moveStart, stepMove, type MoveInput, type MoveState } from '../../core/frontback/move.ts'
import { parkAtRound } from '../../core/frontback/play.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import type { Stage } from '../../gfx/stage.ts'
import { MOVE_AT_ROUND } from '../../core/view/fbFlow.ts'
import { startFbGame } from '../app/fbGame.ts'
import { createMoveSound } from '../sound/moveSound.ts'
import { esc, money } from '../builder/panels.ts'
import type { PenSign } from '../builder/fbScreen.ts'
import { cardUp, chatShown, frontOf, hear, movePanel, pass, putAway, zooLeft, type MoveFront } from './moveView.ts'
import { landingOf } from '../../core/frontback/move.ts'
import type { ChatPrint } from './said.ts'
import { MOVE_WORDS as T } from './moveWords.ts'

/** The zoo the move starts on: the park at Series B's end, the last round of the zoo (core's entry). */
export const MOVE_ROUND = MOVE_AT_ROUND

/** Where the move starts: the seed, the zoo (the follower's on `seed` at Series B's end when none is given). */
export interface MoveStart {
  readonly seed: number
  /** The player's park as Series B's verdict left it, the next round's letter not read (the zoo, the move, the island). */
  readonly zoo?: FbPark
  /** The running zoo's year (src/game/running, R247), already moved: the last card stands at once, over `zoo`. */
  readonly at?: MoveState
  readonly headless?: boolean
  /** The running zoo as the player left it, everything he laid in it: what he saw last, behind the last card, and the whole of it, on the card. */
  readonly photo?: { readonly seen: string; readonly whole: string } | null
  /** How long it was open, who came in all, and the most in a day. */
  readonly days?: { readonly open: number; readonly guests: number; readonly best: number }
  /** The last card's click: the move is off the page, and the island is the caller's to open with what it carried. */
  readonly onIsland: (moved: MoveState) => void
}

const CSS = `
.overlay.fb-watch>:not(.fb-marks){display:none!important}
.overlay.fb-watch .fb-marks{pointer-events:none}
.mv{position:fixed;inset:0;color:#123849;font:15px/1.4 system-ui,sans-serif;overflow:auto;z-index:10}
.mv .top{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;padding:14px 16px}
.mv .clock{background:#fff8e0;border:2px solid #123849;border-radius:8px;padding:8px 10px;box-shadow:2px 3px 0 #03263355;text-align:center}
.mv .clock svg{width:132px;height:108px;display:block}
.mv .clock b{display:block;font:800 17px Georgia,serif;margin-top:2px}
.mv .side{display:flex;flex-direction:column;gap:10px;margin-left:auto;align-items:flex-end}
.mv .cash{background:#fff8e0;border:2px solid #123849;border-radius:8px;padding:6px 12px;font:800 22px Arial,sans-serif;box-shadow:2px 3px 0 #03263355}
.mv button{font:700 15px system-ui,sans-serif;color:#123849;background:#ffcb47;border:2px solid #123849;border-radius:8px;padding:7px 12px;cursor:pointer;box-shadow:2px 3px 0 #03263355;display:inline-flex;align-items:center;gap:8px}
.mv button:hover{background:#ffe08a}
.mv button.ghost{background:#fff8e0}
/* Round twenty-three (stranger Z: "one click on Next month gave two months"): a month also passes by itself; the button
   fills as it does, so a month that turns on its own is seen coming. */
.mv button[data-act="month"]{position:relative;overflow:hidden}
.mv .monthfill{position:absolute;left:0;bottom:0;width:100%;height:4px;background:#ffb928;transform-origin:left;animation:mv-month linear both}
@keyframes mv-month{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.mv button.no{background:#ed4034;color:#fff}
.mv button svg{width:28px;height:28px}
.mv .paid{display:flex;align-items:center;gap:8px;font-weight:700;background:#fff8e0;border:2px solid #123849;border-radius:8px;padding:6px 10px;box-shadow:2px 3px 0 #03263355}
.mv .paid svg{width:120px;height:76px;border:2px solid #123849;border-radius:6px}
.mv .chat{position:fixed;left:16px;bottom:16px;max-width:min(360px,calc(100% - 32px));display:flex;flex-direction:column;gap:8px}
.mv .chat .line{display:flex;gap:8px;align-items:flex-end}
.mv .chat .face{width:44px;height:44px;flex:none}
.mv .chat .face svg{width:100%;height:100%;display:block}
.mv .chat .say{background:#fff5d5;border:2px solid #123849;border-radius:14px;padding:8px 12px;box-shadow:2px 3px 0 rgba(6,60,68,.34);font-weight:600}
.mv .chat .say svg{display:block;width:160px;max-width:100%;height:auto;margin-top:6px;border-radius:6px}
.mv .chat .say.old{opacity:.6}
.mv .card{position:fixed;left:min(max(50%,622px),calc(100% - 246px));top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100% - 32px));background:#fff8e0;border:3px solid #123849;border-radius:12px;padding:14px 16px;box-shadow:4px 6px 0 #03263366;display:flex;flex-direction:column;gap:10px}
/* Round twenty-three: at 960x540 the last card's sum and button ran past the card's foot; the picture gives way. */
.mv .card .print svg{display:block;width:auto;max-width:100%;height:auto;max-height:calc(100vh - 300px);margin:0 auto;border-radius:8px}
.mv .card .head{font:700 17px Georgia,serif;margin-right:.3em}
.mv .card p{margin:0;font-size:16px}
.mv .card .go{align-self:flex-end}
.mv .card .photo{align-self:center;padding:9px 9px 26px;background:#fffdf4;border-radius:3px;box-shadow:0 1px 0 #03263322,2px 5px 12px #03263355;transform:rotate(-1.6deg);animation:mv-photo .6s cubic-bezier(.2,1.1,.4,1) both}
.mv .card .photo img{display:block;width:100%;max-width:min(400px,calc((100vh - 400px)*1.6));aspect-ratio:1.6;object-fit:cover}
@keyframes mv-photo{from{transform:translateY(-26px) rotate(-7deg);opacity:0}to{transform:rotate(-1.6deg);opacity:1}}
.mv .pin{position:relative;display:inline-block}
.mv .pin .seal{position:absolute;right:-6%;bottom:-8%;width:46%;animation:mv-seal .5s cubic-bezier(.3,1.6,.5,1) both .6s}
.mv .pin .seal svg,.mv .say .pin .seal svg,.mv .paid .pin .seal svg{border:0;border-radius:0;margin:0;width:100%;height:auto;display:block;filter:drop-shadow(1px 2px 0 #03263355)}
.mv .went{display:flex;align-items:center;gap:6px;width:250px;max-width:100%;margin-top:6px}
.mv .went>svg,.mv .went>.pin,.mv .say .went>svg{width:47%;margin:0}
.mv .pin>svg,.mv .say .pin>svg,.mv .paid .pin>svg{width:100%;height:auto;margin:0}
.mv .paid .pin{width:120px}
.mv .went>svg{opacity:.55;animation:mv-go .6s ease-in both}
.mv .went i{font-style:normal;font-weight:800}
/* Round twenty-three, stranger Y: the year's bar (who asks, and what winning it is), what each button does, a pen's answer. */
.mv .top{align-items:flex-start}
.mv .bar{display:flex;gap:10px;align-items:flex-start;background:#fff8e0;border:2px solid #123849;border-radius:8px;padding:8px 12px;box-shadow:2px 3px 0 #03263355;max-width:min(420px,calc(100% - 32px))}
.mv .bar .seal{width:42px;flex:none}
.mv .bar .seal svg{width:100%;height:auto;display:block}
.mv .bar strong{display:block;font:700 16px Georgia,serif}
.mv .bar span{display:block}
.mv .bar b{display:block;margin-top:2px}
.mv .act{display:flex;flex-direction:column;align-items:flex-end;gap:3px}
.mv .does{background:#fff8e0dd;border-radius:6px;padding:1px 6px;font-size:13px;font-weight:600;max-width:220px;text-align:right}
.mv .pensaid{position:fixed;background:#fff5d5;border:2px solid #123849;border-radius:12px;padding:6px 10px;font-weight:700;max-width:260px;box-shadow:2px 3px 0 #03263355;pointer-events:none}
/* Round twenty-three: the beat after the lease line, before the resorts card (FB_VIEW.chatBeforeCardSeconds): Tuvalu's seal
   pressed onto the lease's print, and a plane's shadow crossing the zoo. */
.mv .stamping{position:relative;display:block;width:160px;max-width:100%;margin-top:6px}
.mv .chat .say .stamping>svg{margin:0}
.mv .stamping .press{position:absolute;left:68.5%;top:28.7%;width:28.7%;animation:mv-press var(--beat) ease-in both}
.mv .chat .say .stamping .press svg{width:100%;height:auto;margin:0;border-radius:0;filter:drop-shadow(2px 4px 0 #03263355)}
.mv .shadow{position:fixed;left:0;top:0;width:220px;pointer-events:none;opacity:.28;animation:mv-fly var(--beat) linear both}
.mv .shadow svg{display:block;width:100%;height:auto}
@keyframes mv-press{0%{transform:translate(40%,-170%) scale(1.7) rotate(-24deg);opacity:0}20%{opacity:1}65%{transform:translate(0,-40%) scale(1.3) rotate(-8deg)}80%{transform:none}86%{transform:scale(.92)}100%{transform:none;opacity:1}}
@keyframes mv-fly{from{transform:translate(-30vw,85vh) rotate(-28deg)}to{transform:translate(110vw,-25vh) rotate(-28deg)}}
/* Round twenty-five (round twenty-four's hand play: the move came under the Lobbyists' place and a stranger kept on with
   Next month): the move, once offered, rings until it is taken; a month's takings rise from the cash as it turns. */
.mv button[data-act="move"]{animation:mv-offer 1.6s ease-in-out infinite}
@keyframes mv-offer{0%,100%{box-shadow:2px 3px 0 #03263355,0 0 0 0 #ffcb47cc}50%{box-shadow:2px 3px 0 #03263355,0 0 0 9px #ffcb4700}}
.mv .cashbox{position:relative}
.mv .earned{position:absolute;right:6px;top:100%;font:800 18px Arial,sans-serif;color:#0b6b3a;text-shadow:0 1px 0 #fff8e0;pointer-events:none;animation:mv-earned var(--for) ease-out both}
.mv .earned.lost{color:#ed4034}
@keyframes mv-earned{0%{opacity:0;transform:translateY(6px)}15%{opacity:1;transform:none}75%{opacity:1}100%{opacity:0;transform:translateY(-14px)}}
/* Round twenty-three: the last card's sum, a row at a time, the rule and its answer last. */
.mv .who{display:flex;flex-wrap:wrap;gap:5px 6px;margin:2px 0 6px}
.mv .who span{display:inline-flex;align-items:center;gap:4px;padding:2px 9px 2px 5px;border:2px solid #123849;border-radius:6px;background:#ffe2ad;font:700 13px system-ui,sans-serif;text-transform:uppercase}
.mv .who svg{width:26px;height:21px;flex:none}
.mv .sum{border-collapse:collapse;font-size:16px;line-height:1.25}
.mv .sum td{padding:3px 0;vertical-align:baseline}
.mv .sum td:first-child{font:800 19px Arial,sans-serif;text-align:right;white-space:nowrap;padding-right:12px;font-variant-numeric:tabular-nums}
.mv .sum tr{animation:mv-row .35s ease-out both}
.mv .sum tr:nth-child(2){animation-delay:.7s}
.mv .sum tr.is{animation-delay:1.4s}
.mv .sum tr.is td{border-top:2px solid #123849;padding-top:5px}
.mv .sum tr.is td:first-child{color:#0b6b3a;font-size:22px}
@keyframes mv-row{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
@keyframes mv-seal{from{transform:scale(2.4) rotate(-30deg);opacity:0}to{transform:scale(1) rotate(-12deg);opacity:1}}
@keyframes mv-go{from{opacity:1;transform:none}to{opacity:.55;transform:translateX(-4px)}}
`

/** What a test drives: the state, a step, and the time passing (the page's own clock moves it too). */
export interface MoveHooks {
  state(): MoveState
  input(input: MoveInput): boolean
  seconds(s: number): void
  /** Cards said and not yet put away (one up, or waiting behind a chat line's beat). */
  cards(): number
  /** The chat's lines on screen, in order. */
  chat(): readonly string[]
  /** The zoo drawn behind the move. */
  park(): FbPark
  /** Where a site cell's middle is on the page (the zoo behind), for a check's real click on a pen. */
  screenAt(cell: number): { x: number; y: number } | null
  /** Round twenty-four: each pen's gate board on the zoo behind as last drawn (checks: nothing of the move covers one). */
  signs(): readonly PenSign[]
}

/**
 * What "no dice; they're confirmed" answers, without a word: the lobbyists' print going to the closure notice,
 * the Ministry's seal pressed on it (a stand-in made of art/zoo's own prints until art draws one).
 */
const confirmed = (month: number, lobby: boolean): string =>
  (lobby ? `<span class="went">${movePicture('lobby')}<i aria-hidden="true">&rsaquo;</i>` : '') +
  `<span class="pin">${movePicture('notice', month)}<span class="seal">${seal('ministry')}</span></span>` +
  (lobby ? '</span>' : '')
/** A small plane's shadow from above, one ink: what crosses the zoo while the lease is stamped. */
const PLANE_SHADOW = '<svg viewBox="-60 -40 120 80"><path fill="#123849" d="M56 0Q56 -4 46 -4H14L-12 -36H-22L-6 -4H-34L-44 -16H-52L-46 0L-52 16H-44L-34 4H-6L-22 36H-12L14 4H46Q56 4 56 0Z"/></svg>'
const chatPicture = (print: ChatPrint, month: number): string => (print === 'confirmed' ? confirmed(month, true) : movePicture(print, month))

export function openMove(root: HTMLElement, stage: Stage, start: MoveStart): MoveHooks {
  const { seed } = start
  const style = document.createElement('style')
  style.textContent = CSS
  document.head.append(style)
  const el = document.createElement('div')
  el.className = 'mv'
  root.append(el)

  const zoo = start.zoo ?? parkAtRound(seed, 'follower', MOVE_ROUND)
  // Round twenty-four (the coordinator: "captions never cover a pen's sign"): the zoo is framed below the bar and the
  // buttons with their captions, as they stand when the year's buttons first show.
  const topKept = (): number => {
    const top = el.querySelector('.top')
    return top ? top.getBoundingClientRect().bottom + FB_VIEW.moveTopGapPixels : 0
  }
  // The zoo being left, behind the cards and between them: the park as it stood at Series B's end, its days running.
  // Round twenty-two's m-said-first: the lease's bubble stood over Hazel's sign. The zoo is framed beside the chat's column.
  const behind = startFbGame(stage, seed, { at: { seed, park: zoo }, watch: true, watchRoom: () => ({ left: FB_VIEW.moveChatRoomPixels, top: topKept() }) })
  let state = start.at ?? moveStart(zooLeft(zoo))
  // Sound nine (asks/builder.md 10:10Z): the move heard, fed every frame so the zoo's bed under it keeps going.
  const sound = createMoveSound(start.headless ?? false)
  /** His lines in his order: the cards to read, the chat said (moveView's MoveFront). */
  let front: MoveFront = frontOf(start.at ? [] : state.said)
  let ticket: string | null = null
  let ticketFor = 0
  /** Seconds into the month; the clock stands while a card is up. */
  let inMonth = 0

  /** The last month's takings, standing by the cash for FB_VIEW.moveEarnedSeconds once the month turns. */
  let earned: { readonly m: number; left: number } | null = null
  const input = (i: MoveInput): boolean => {
    const out = stepMove(state, i)
    if (!out.ok) return false
    const before = state.park.cashM
    state = out.state
    front = hear(front, out.heard)
    if (i.type === 'month') {
      inMonth = 0
      earned = state.moved ? null : { m: state.park.cashM - before, left: FB_VIEW.moveEarnedSeconds }
    }
    draw()
    return true
  }

  const { photo, days } = start
  if (photo) el.style.background = `url(${photo.seen}) center/cover no-repeat`
  const draw = () => {
    const p = movePanel(state)
    const lobby = p.lobby
      ? `<button data-act="lobby" class="${ticket ? 'no' : ''}">${lobbyIcon}<span>${esc(ticket ?? `${T.lobby} ${money(p.lobby.priceM)}`)}</span></button>`
      : p.paid && !p.over ? `<div class="paid">${front.chat.some((c) => c.id === 'noDice') ? confirmed(p.month, false) : movePicture('lobby')}<span>${esc(T.lobbyPaid)}</span></div>` : ''
    // Stranger Y (whole-y, 110): the bar says who asks and what the year is for, as every round's letter does.
    const bar = `<div class="bar"><span class="seal">${seal('ministry')}</span><div><strong>${esc(T.closureFrom)}</strong><span>${esc(T.closureSays)}</span><b>${esc(p.move ? T.closureGoalFound : T.closureGoal)}</b></div></div>`
    const does = (text: string) => `<small class="does">${esc(text)}</small>`
    const top = p.over ? '' : `<div class="top">
      <div class="clock" role="img" aria-label="${esc(T.monthsLeft(p.monthsLeft))}">${calendar(p.month)}<b>${esc(T.monthsLeft(p.monthsLeft))}</b></div>
      ${bar}
      <div class="side"><div class="cashbox"><div class="cash">${money(p.cashM)}</div>${earned ? `<span class="earned${earned.m < 0 ? ' lost' : ''}" style="--for:${FB_VIEW.moveEarnedSeconds}s;animation-delay:-${(FB_VIEW.moveEarnedSeconds - earned.left).toFixed(2)}s">${esc(T.monthEarned(earned.m))}</span>` : ''}</div>${p.lobby ? `<div class="act">${lobby}${does(T.lobbyDoes)}</div>` : lobby}
        ${p.move && front.queue.length === 0 ? `<div class="act"><button data-act="move">${esc(T.move)}</button>${does(T.moveDoes(landingOf(p.cashM).councilM, landingOf(p.cashM).startM))}</div>` : ''}
        ${front.queue.length === 0 ? `<div class="act"><button data-act="month" class="ghost">${esc(T.nextMonth)}<span class="monthfill" style="animation-duration:${MOVE_CLOCK.secondsAMonth}s;animation-delay:-${inMonth.toFixed(2)}s"></span></button>${p.monthM === null ? '' : does(T.monthDoes(p.monthM))}</div>` : ''}</div></div>`
    // The beat before a card that follows a chat line: the lease is stamped while it lasts, and a plane's shadow crosses.
    const beat = front.beatS > 0 ? front.beatS : 0
    const picture = (c: (typeof front.chat)[number], last: boolean): string =>
      !c.print ? '' : last && beat > 0 && c.print === 'lease' ? `<span class="stamping" style="--beat:${beat}s">${movePicture('lease', p.month)}<span class="press">${seal('tourism')}</span></span>` : chatPicture(c.print, p.month)
    const chat = chatShown(front)
    const lines = p.over ? '' : `<div class="chat">${chat.map((c, i) => `<div class="line"><div class="face" title="${esc(T.assistant)}">${advisor.neutral}</div><div class="say${i < chat.length - 1 ? ' old' : ''}">${esc(c.text)}${picture(c, i === chat.length - 1)}</div></div>`).join('')}</div>` +
      (beat > 0 && front.chat.at(-1)?.print === 'lease' ? `<div class="shadow" style="--beat:${beat}s" aria-hidden="true">${PLANE_SHADOW}</div>` : '')
    const card = cardUp(front)
    const landed = p.over ? landingOf(p.over.cashM) : null
    const shown = p.over
      ? `<div class="card" role="dialog">${photo ? `<div class="photo"><img src="${photo.whole}" alt=""></div>` : `<div class="print">${movePicture('lease', p.over.month)}</div>`}
          ${p.over.forced ? `<p>${esc(T.endForced)}</p>` : ''}${days ? `<p>${esc(T.endDays(days.open, days.guests, days.best))}</p>` : ''}<p>${esc(days ? T.endGo(p.over.animals) : T.endMoved(p.over.animals, p.over.month))}</p>
          <div class="who">${state.park.pens.map((a) => `<span>${glyph({ tool: 'pen', species: a.species }) ?? ''}${esc(a.name)}</span>`).join('')}</div>
          <table class="sum"><tr><td>${esc(T.sum.carried(p.over.cashM))}</td><td>${esc(T.sum.carriedIs)}</td></tr><tr><td>${esc(T.sum.landing(landed!.councilM))}</td><td>${esc(T.sum.landingIs)}</td></tr><tr class="is"><td>${esc(T.sum.left(landed!.startM))}</td><td>${esc(T.sum.leftIs)}</td></tr></table>
          <button class="go" data-act="island">${esc(T.toIsland)}</button></div>`
      : card ? `<div class="card" role="dialog"><div class="print">${movePicture(card.print, p.month)}</div><p>${card.head ? `<b class="head">${esc(card.head)}</b>` : ''}${esc(card.text)}</p><button class="go" data-act="read">${esc(T.goOn)}</button></div>` : ''
    const penCard = penSaid ? `<div class="pensaid" data-pen="${penSaid.pen}">${esc(penSaid.text)}</div>` : ''
    el.innerHTML = top + lines + shown + (p.over || card ? '' : penCard)
    placePenSaid()
  }
  /** Stranger Y: a pen clicked during the year answers that it is still the player's, by its sign. */
  let penSaid: { readonly text: string; readonly pen: number; until: number } | null = null
  /** A pen's sign as the zoo behind drew it last (its gate board), or null where none shows. */
  const signOf = (pen: number): DOMRect | null => {
    const b = behind.hooks.signs().find((s) => s.pen === pen)
    return b ? new DOMRect(b.left, b.top, b.width, b.height) : null
  }
  /**
   * Round twenty-four (round twenty-three's m-pen-answers: Rex's answer stood mid-screen, Rex at the right edge): the
   * answer stands over the sign of the pen that speaks, as drawn this frame (the zoo behind glides), inside the window,
   * and under the bar's room; with no room above the sign, under it.
   */
  const placePenSaid = (): void => {
    const box = penSaid ? el.querySelector<HTMLElement>('.pensaid') : null
    if (!box || !penSaid) return
    const pen = penById(behind.park(), penSaid.pen)
    const side = pen ? sideOf(pen) : 0
    const middle = pen ? behind.hooks.screenAt(cellOf(xOf(pen.corner) + (side >> 1), yOf(pen.corner) + (side >> 1))) : null
    const sign = signOf(penSaid.pen) ?? (middle ? new DOMRect(middle.x, middle.y, 0, 0) : null)
    if (!sign) return
    const gap = FB_VIEW.movePenSaidGapPixels
    const w = box.offsetWidth, h = box.offsetHeight
    const x = Math.min(Math.max(gap, sign.left + sign.width / 2 - w / 2), window.innerWidth - w - gap)
    const above = sign.top - gap - h
    const y = above >= topKept() ? above : Math.min(sign.bottom + gap, window.innerHeight - h - gap)
    box.style.left = `${x.toFixed(0)}px`
    box.style.top = `${y.toFixed(0)}px`
  }
  const penAt = (x: number, y: number): { readonly text: string; readonly pen: number } | null => {
    const park = behind.park()
    let best: { text: string; pen: number; d: number } | null = null
    for (const sign of gateSigns(park)) {
      const pen = penById(park, sign.pen)
      if (!pen) continue
      const side = sideOf(pen)
      const at = behind.hooks.screenAt(cellOf(xOf(pen.corner) + (side >> 1), yOf(pen.corner) + (side >> 1)))
      const board = signOf(sign.pen)
      // A click on its sign is a click on the pen, wherever its middle is.
      const onSign = board !== null && x >= board.left && x <= board.right && y >= board.top && y <= board.bottom
      const d = onSign ? 0 : at ? Math.hypot(at.x - x, at.y - y) : Infinity
      if (d <= FB_VIEW.movePenPickPixels && (!best || d < best.d)) best = { text: T.penGoes(sign.name, animalName(sign.species).toLowerCase()), pen: sign.pen, d }
    }
    return best
  }

  el.addEventListener('click', (e) => {
    const b = e.target instanceof Element ? e.target.closest('button') : null
    const what = b?.getAttribute('data-act')
    // A click on the zoo, not on the move's own cards and buttons: the pen there answers.
    if (!b && e.target instanceof Element && !e.target.closest('.card, .chat, .top')) {
      const at = penAt(e.clientX, e.clientY)
      penSaid = at ? { ...at, until: FB_VIEW.reactSeconds } : null
      draw()
      return
    }
    if (what === 'read') {
      front = putAway(front)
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
    else if (what === 'island') toIsland()
  })

  /** The move's screen and the zoo behind it taken off the page. */
  const dispose = (): void => {
    sound?.dispose()
    behind.dispose()
    el.remove()
    style.remove()
  }
  /** The last click: on to the island. */
  const toIsland = (): void => {
    if (!state.moved) return
    dispose()
    start.onIsland(state)
  }

  const seconds = (s: number) => {
    if (penSaid && (penSaid.until -= s) <= 0) {
      penSaid = null
      draw()
    }
    placePenSaid()
    if (earned && (earned.left -= s) <= 0) {
      earned = null
      draw()
    }
    if (ticket !== null && (ticketFor -= s) <= 0) {
      ticket = null
      draw()
    }
    if (front.beatS > 0) {
      front = pass(front, s)
      if (cardUp(front)) draw()
    }
    if (front.queue.length > 0 || state.moved) return
    inMonth += s
    if (inMonth >= MOVE_CLOCK.secondsAMonth) input({ type: 'month' })
  }
  let last = performance.now()
  const tick = (now: number) => {
    // The move taken off the page (the island opened): no frame after it, and no sound fed to a player disposed.
    if (!el.isConnected) return
    sound?.frame({ state, front: cardUp(front)?.id ?? null, refused: ticket !== null })
    seconds(Math.min(0.25, (now - last) / 1000))
    last = now
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  draw()
  // The checks' clock (rAF stands still there) moves the zoo behind as well: its framing glides and its signs move.
  const checked = (s: number): void => {
    behind.hooks.step(s)
    seconds(s)
  }
  return { state: () => state, input, seconds: checked, cards: () => front.queue.filter((q) => 'card' in q).length, chat: () => chatShown(front).map((c) => c.id), park: () => behind.park(), screenAt: (cell) => behind.hooks.screenAt(cell), signs: () => behind.hooks.signs() }
}
