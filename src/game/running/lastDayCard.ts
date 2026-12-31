/**
 * The town's last day on its card (core/view/lastDayView.ts, R382): on the left its poster, with who goes round in their order; on the right what can be
 * on it, each a click that changes the poster at once, and what it comes to. It draws core's view and decides nothing.
 */
import { px, words } from '../front/words.ts'
import { bringsHtml } from '../bar/brings.ts'
import { pageHigh } from '../bar/style.ts'
import { pageFrame } from '../bar/window.ts'
import { LAST_DAY } from '../../core/data/running.ts'
import type { LastDayAsked } from '../../core/running/lastDay.ts'
import { LAST_DAY_WORDS as T, lastDayPicks, type LastDayView } from '../../core/view/lastDayView.ts'
import { LAST_DAY_NO } from '../../core/view/noWords.ts'
import { cannot, unpaid } from '../builder/no.ts'
import { createPanel, esc, money } from '../builder/panels.ts'
import { monthOf } from '../../core/running/clock.ts'
import { DAY_CARD_CSS, dayCard, offButton } from './dayFoot.ts'
import { LAMPS, asItIs, eveningHead } from './eveningCard.ts'
import { createTwice } from './twice.ts'

const CSS = `
.run-last{left:50%;transform:translateX(-50%);width:min(724px,calc(100vw - 24px));box-sizing:border-box;padding:10px 12px 12px;z-index:4}
.run-last[hidden]{display:none!important}
.run-last .head{display:flex;align-items:center;gap:8px;font:700 17px var(--b-type);margin-bottom:8px}
.run-last .head span{flex:1;display:flex;flex-wrap:wrap;gap:5px}
.run-last .head button{padding:0 8px;height:26px}
.run-last .two{display:grid;grid-template-columns:300px 1fr;gap:14px}
.run-last .poster{align-self:start;position:relative;box-sizing:border-box;min-height:236px;padding:14px 11px 10px;margin-bottom:9px;display:flex;flex-direction:column;align-items:stretch;gap:5px;text-align:center;color:#fff3d0;background:radial-gradient(circle at 50% 38%,#a8607c 0,#5b3f6e 48%,#1c2c4c 100%);border:3px solid #fff5d5;outline:2px solid #123849;box-shadow:2px 4px 0 #03263355}
.run-last .poster .lamps{position:absolute;left:0;top:0;width:100%;height:30px}
.run-last .poster>small{font:700 12px var(--b-type);letter-spacing:.12em;margin-top:18px;color:#ffcf5a}
.run-last .poster .beast{height:62px;display:grid;place-items:center;filter:drop-shadow(0 0 14px #ffcf5a99)}
.run-last .poster .beast svg{width:84px;height:62px}
.run-last .poster .line{display:flex;flex-direction:column;gap:3px;max-height:232px;overflow:auto}
.run-last .poster .row{display:grid;grid-template-columns:12px minmax(0,1fr) auto 26px;gap:5px;align-items:center;text-align:left}
.run-last .poster .row b{font:700 14.5px/1.05 var(--b-type);text-transform:uppercase;white-space:nowrap}
.run-last .poster .row i{font:600 11px/1 var(--b-type);color:#ffcf5a;display:block;text-transform:none}
.run-last .poster .row.last b{font-size:16.5px}
.run-last .poster .row button{padding:2px 5px;min-height:24px;font-size:11px;white-space:nowrap}
.run-last .poster .row .up{padding:2px 0}
.run-last .poster .none{font:600 14px/1.3 var(--b-type);padding:20px 6px}
.run-last .poster em{margin-top:auto;font:600 12px/1.35 var(--b-type);color:#f3dbe2}
.run-last h4{margin:0 0 4px;font:700 13px var(--b-type)}
.run-last h4 small{font-weight:600;color:var(--b-dim);margin-left:6px}
.run-last .pick{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;max-height:128px;overflow:auto}
.run-last .pick button{padding:3px 8px;min-height:27px;font-size:13px}
.run-last .pick button.on{background:var(--gold);border-color:var(--ink)}
.run-last .pick button small{display:block;font-size:11px;font-weight:600}
.run-last .pick label{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600}
.run-last .pick select{font:600 13px var(--b-type);color:#123849;background:var(--b-paper);border:2px solid #123849;border-radius:var(--b-round-key);padding:3px 5px}
.run-last .say{font-size:12px;line-height:1.3;color:var(--b-dim);margin:-3px 0 8px}
.run-last .go{width:100%;min-height:38px;font-size:15px;background:var(--gold);border-color:var(--ink)}
.run-last .unhung{margin:0 0 7px;padding:6px 9px;border:2px solid #c0341f;border-radius:var(--b-round-key);background:#ffe9df;color:#8d1f10;font:700 13px/1.3 var(--b-type)}
@media (max-width:640px){.run-last .two{grid-template-columns:1fr}}
`

/** All that stands on the card. `sure`: "Call it off" has been pressed once; `both`: a night by lamplight can be had as well. */
export function lastDayHtml(v: LastDayView, sure = false, both = false): string {
  const chip = (act: string, id: string, on: boolean, text: string, small = ''): string => `<button data-action="${act}" data-id="${id}" class="${on ? 'on' : ''}">${esc(text)}${small ? `<small>${esc(small)}</small>` : ''}</button>`
  const inLine = v.asked.walk.map((w) => v.who.find((x) => x.pen === w.pen)!), last = inLine.at(-1), month = v.months.find((m) => m.ahead === v.asked.ahead)?.month ?? 0, ride = v.rides.find((r) => r.id === v.asked.ride), face = v.who.find((w) => w.pen === v.asked.face)
  const rows = inLine.map((w, i) => `<div class="row ${w === last ? 'last' : ''}"><span>${i + 1}</span><b>${esc(w.name)}<i>${esc(money(w.float ? w.floatM : w.footM))}</i></b><button data-action="how" data-id="${w.pen}">${esc(w.float ? T.float : T.foot)}<br>${w.float ? '−' : ''}${esc(money(w.floatM - w.footM))}${bringsHtml(w.float ? -w.floatMore : w.floatMore)}</button>${i ? `<button class="up" data-action="up" data-id="${w.pen}" aria-label="${esc(T.sooner(w.name))}">&#9650;</button>` : '<span></span>'}</div>`).join('')
  const poster = `<div class="poster">${LAMPS}<small>${esc(T.one)}</small>${last ? `<span class="beast">${asItIs(last)}</span><div class="line" data-scrolls="line">${rows}</div>` : `<div class="none">${esc(T.nobody)}</div>`}<em>${ride ? `${esc(T.ride)}: ${esc(ride.name)}${face ? ` &middot; ${esc(face.name)}` : ''}<br>` : ''}${esc(T.month(month))}</em></div>`
  const full = v.asked.walk.length >= LAST_DAY.walkers, sky = v.asked.sky.length >= LAST_DAY.skies
  const picks = `<h4>${esc(T.who)}</h4><div class="pick" data-scrolls="who">${v.who.map((w) => (w.at === null && full ? `<button ${cannot(LAST_DAY_NO.many)}>${esc(w.name)}</button>` : chip('who', String(w.pen), w.at !== null, w.name))).join('')}</div>`
    + (inLine.length ? `<h4>${esc(T.sky)}<small>${esc(T.each(money(LAST_DAY.skyM)))}${bringsHtml(v.skyMore)}</small></h4><div class="pick" data-scrolls="sky">${v.sky.map((s) => (!s.on && sky ? `<button ${cannot(LAST_DAY_NO.many)}>${esc(s.name)}</button>` : chip('sky', String(s.id), s.on, s.name))).join('')}</div>` : '')
    + (inLine.length && v.rides.length ? `<h4>${esc(T.ride)}<small>${esc(money(LAST_DAY.rideM))}${bringsHtml(v.rideMore)}</small></h4><div class="pick">${chip('ride', '', v.asked.ride === null, T.noRide)}${v.rides.map((r) => chip('ride', String(r.id), r.id === v.asked.ride, r.name)).join('')}${ride ? `<label>${esc(T.face)} <select data-action="face">${v.who.map((w) => `<option value="${w.pen}"${w.pen === v.asked.face ? ' selected' : ''}>${esc(w.name)}</option>`).join('')}</select></label>` : ''}</div>` : '')
  const when = `<h4>${esc(T.when)}</h4><div class="pick">${v.months.map((m) => chip('month', String(m.ahead), m.ahead === v.asked.ahead, T.in(m.ahead, m.month), T.more(m.more))).join('')}</div><div class="say">${esc(T.till(v.named ? monthOf(v.named.on) : T.month(month)))}</div>`
  const why = v.refused === 'cash' ? unpaid(v.moreM) : v.refused ? cannot(LAST_DAY_NO[v.refused]) : v.same ? cannot(T.isSo) : ''
  const go = `<button class="go" data-action="go" ${why}>${esc(v.named ? T.change(v.moreM) : v.costM > 0 ? T.give(money(v.costM)) : T.free)}</button>`
  const off = v.named ? offButton(T.off(v.named.paidM > 0 ? money(v.named.paidM) : ''), sure) : v.asked.walk.length ? `<button class="ghost off" data-action="none">${esc(T.free)}</button>` : ''
  return `${eveningHead('town', both)}${dayCard(`<div class="two"><div>${poster}${when}</div><div>${picks}</div></div>`, go, off)}`
}

export interface LastDayCard {
  readonly el: HTMLElement
  toggle(): void
  close(): void
  isOpen(): boolean
  /** The squares they would go over, while it is open. */
  way(): readonly number[]
  /** `view`: what it would be with these picks; `top`: pixels from the window's top; `both`: the other evening can be had too. Null: it cannot be open now. */
  frame(view: ((picked: Partial<LastDayAsked>) => LastDayView | null) | null, top: number, both: boolean): void
  dispose(): void
}
/** Pixels it is tall where the window is, whatever lies on it: its two buttons stand still (dayFoot.ts). */
const TALL = 640
/** `name`: the town is told; `off`: it is called off. True when it was so. `other`: he wants the other evening's card. */
export function createLastDayCard(overlay: HTMLElement, name: (asked: LastDayAsked) => boolean, off: () => boolean, click: () => void, other: () => void): LastDayCard {
  const style = document.createElement('style')
  style.textContent = CSS + DAY_CARD_CSS
  overlay.append(style)
  let open = false, picked: Partial<LastDayAsked> = {}, shown: LastDayView | null = null, read: ((picked: Partial<LastDayAsked>) => LastDayView | null) | null = null
  const twice = createTwice()
  const panel = createPanel(overlay, 'run-last day-card', (action, data) => {
    if (!twice.pressed(action, action === 'off' && (shown?.named?.paidM ?? 0) > 0)) return click()
    if (action === 'x') open = false
    else if (action === 'other') { open = false; other() }
    else if (action === 'go') { if (shown && name(shown.asked)) { open = false; picked = {} } return }
    else if (action === 'none') { if (shown && name(lastDayPicks(shown, action, ''))) { open = false; picked = {} } return }
    else if (action === 'off') { if (off()) { open = false; picked = {} } return }
    else if (shown) {
      picked = lastDayPicks(shown, action, data.value ?? data.id ?? '')
      // At once and not with the next frame: of two clicks within one the first was lost (seen on a slow machine, 2026-12-26).
      shown = read?.(picked) ?? shown
    }
    click()
  })
  const { el } = panel
  el.hidden = true
  pageFrame(el)
  return {
    el,
    toggle() { open = !open; twice.letGo() },
    close() { open = false },
    isOpen: () => open,
    way: () => (open && shown?.asked.walk.length ? shown.way : []),
    frame(view, top, both) {
      read = view
      shown = open ? view?.(picked) ?? null : null
      if (!shown) open = false
      el.hidden = !shown
      if (!shown) return
      el.style.top = px(top)
      el.style.height = px(Math.min(TALL * words(), pageHigh()))
      panel.set(lastDayHtml(shown, twice.asks('off'), both))
    },
    dispose() { panel.dispose(); style.remove() },
  }
}
