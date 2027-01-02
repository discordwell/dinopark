/**
 * The card of a day of his own (core/view/ownDayView.ts, R388): a small one at the window's left, for the island beside it is where he lays the day out. What is
 * chosen on it says what a click on the island means: who goes, past what, where rockets go up and on which water lanterns lie. The walk goes on over there
 * meanwhile (ownDayShow.ts). It draws core's view and decides nothing.
 */
import type { OwnDayAsked } from '../../core/areas/ownDay.ts'
import { OWN_DAY } from '../../core/data/areas.ts'
import type { Isle } from '../../core/areas/state.ts'
import { HOME_AFTER, OWN_DAY_NO, OWN_DAY_WORDS as T, ownDayPicks, type Beast, type OwnDayView } from '../../core/view/ownDayView.ts'
import { cannot, unpaid } from '../builder/no.ts'
import { createPanel, esc, money } from '../builder/panels.ts'
import { px } from '../front/words.ts'
import { bringsHtml } from '../bar/brings.ts'
import { pageHigh } from '../bar/style.ts'
import { pageFrame } from '../bar/window.ts'
import { DAY_CARD_CSS, dayCard, offButton } from '../running/dayFoot.ts'
import { asItIs } from '../running/eveningCard.ts'
import { createTwice } from '../running/twice.ts'

const CSS = `
.own-day{left:12px;width:min(348px,calc(100vw - 24px));box-sizing:border-box;padding:10px 12px 12px;z-index:4}
.own-day[hidden]{display:none!important}
.overlay.lays .ar .tools,.overlay.lays .ar .chips,.overlay.lays .ar .p.card{visibility:hidden}
.own-day .head{display:flex;align-items:center;gap:8px;font:700 16px var(--b-type);margin-bottom:7px}
.own-day .head span{flex:1}
.own-day .head button{padding:0 8px;height:26px}
.own-day .bill{position:relative;padding:13px 12px 11px;margin-bottom:9px;border:2px solid #123849;border-radius:var(--b-round-key);color:#fff3d0;text-align:center;background:radial-gradient(circle at 50% 34%,#7d3b63 0,#4a2a5e 46%,#1d2a4d 100%)}
.own-day .bill .beast{height:64px;display:grid;place-items:center;filter:drop-shadow(0 0 14px #ffcf5a99)}
.own-day .bill .beast svg{width:86px;height:64px}
.own-day .bill input{width:100%;box-sizing:border-box;border:0;border-bottom:1.5px dashed #ffffff55;background:none;color:inherit;text-align:center;padding:3px 2px;margin:0}
.own-day .bill input:focus{outline:2px solid #ffcf5a;border-radius:var(--b-round-key)}
.own-day .bill input.name{font:800 21px/1.1 var(--b-type);text-transform:uppercase}
.own-day .bill input.words{font:600 13.5px/1.2 var(--b-type);margin-top:5px}
.own-day .bill input::placeholder{color:#fff3d099}
.own-day .bill select{font:600 12.5px var(--b-type);color:#fff3d0;background:#0000;border:0;max-width:100%}
.own-day .bill select option{color:#123849}
.own-day .tools{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.own-day .tools button{position:relative;padding:4px 2px;min-height:34px;font-size:12.5px;line-height:1.1}
/* Something is said under it. */
.own-day .tools button.sees::after{content:"";position:absolute;right:5px;top:5px;width:8px;height:8px;border-radius:50%;background:var(--b-alarm)}
.own-day .hides{margin:5px 0;padding:4px 8px;border-left:4px solid var(--b-low);font:600 12.5px/1.3 var(--b-type)}
.own-day .tools button.on,.own-day .pick button.on{background:var(--gold);border-color:var(--ink)}
.own-day .hint{font-size:12.5px;line-height:1.3;color:var(--b-dim);margin:5px 0 7px}
.own-day .row{display:grid;grid-template-columns:30px minmax(0,1fr) auto 26px 24px;gap:5px;align-items:center;margin-bottom:3px}
.own-day .row .beast{width:30px;height:24px}
.own-day .row .beast svg{width:30px;height:24px}
.own-day .row b{font:700 14px/1.2 var(--b-type);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.own-day .row i{display:block;font:600 11px var(--b-type);color:var(--b-dim)}
.own-day .row button{padding:2px 5px;min-height:25px;font-size:11.5px;white-space:nowrap}
.own-day h4{margin:8px 0 4px;font:700 13px var(--b-type)}
.own-day h4 small{font-weight:600;color:var(--b-dim);margin-left:6px}
.own-day .pick{display:flex;flex-wrap:wrap;gap:4px;max-height:92px;overflow:auto}
.own-day .pick button{padding:3px 8px;min-height:27px;font-size:12.5px}
.own-day .say{font-size:12.5px;line-height:1.35;color:var(--b-dim);margin:8px 0}
.own-day .go{width:100%;min-height:36px;font-size:14.5px;background:var(--gold);border-color:var(--ink)}
.own-day .pick button.lost{border:1.5px dashed #c0341f;color:#8d1f10}
.overlay.lays .ar .chips .chip.here{visibility:visible}
`

/** What a click on the island means while the card is open. */
export type Points = 'who' | 'past' | 'sky' | 'water'
const keyOf = (b: Pick<Beast, 'area' | 'pen'>): string => `${b.area}:${b.pen}`

/** `sure`: "Call it off" has been pressed once. */
export function ownDayHtml(v: OwnDayView, points: Points, sure = false): string {
  const { asked: a } = v, chip = (act: string, id: string, on: boolean, text: string): string => `<button data-action="${act}" data-id="${esc(id)}" class="${on ? 'on' : ''}">${esc(text)}</button>`
  const everybody = [...v.walk, ...v.rest], full = a.walk.length >= OWN_DAY.walkers, other = new Set(v.rest.filter((b) => b.area !== a.area).map((b) => b.area))
  const bill = `<div class="bill"><span class="beast">${asItIs(v.who)}</span><input class="name" data-action="name" maxlength="${OWN_DAY.nameMax}" value="${esc(a.name)}" aria-label="${esc(T.name)}" placeholder="${esc(T.name)}"><input class="words" data-action="words" maxlength="${OWN_DAY.wordsMax}" value="${esc(a.words)}" aria-label="${esc(T.words)}" placeholder="${esc(T.words)}">`
    + `<select data-action="whom" aria-label="${esc(T.for)}">${everybody.map((b) => `<option value="${keyOf(b)}" ${keyOf(b) === keyOf(v.who) ? 'selected' : ''}>${esc(`${T.for} ${b.name}`)}</option>`).join('')}</select></div>`
  const tools = `<div class="tools">${(['who', 'past', 'sky', 'water'] as const).map((p) => `<button data-action="points" data-id="${p}" class="${p === points ? 'on' : p === 'past' && v.hides.length ? 'sees' : ''}">${esc(T.tools[p])}${p === 'sky' ? `<br><small>${esc(money(v.prices.sky))}</small>` : p === 'water' ? `<br><small>${esc(money(v.prices.water))}</small>` : ''}</button>`).join('')}</div><div class="hint">${esc(T.hint[points])}</div>${points === 'past' && v.hides.length ? `<div class="hides">${esc(T.hides(v.hides))}</div>` : ''}`
  const called = (id: string): string => v.areas.find((x) => x.id === id)?.name ?? ''
  const rows = v.walk.map((w, i) => `<div class="row"><span class="beast">${asItIs(w)}</span><b>${esc(w.name)}<i>${esc(money(w.m))}${w.area !== a.area ? `, ${esc(called(w.area))}` : ''}</i></b><button data-action="how" data-id="${keyOf(w)}">${esc(w.float ? T.float : T.foot)}<br>${w.float ? '−' : ''}${esc(money(w.floatM))}${bringsHtml(w.float ? -w.floatMore : w.floatMore)}</button>${i ? `<button data-action="up" data-id="${keyOf(w)}" title="${esc(T.sooner(w.name))}" aria-label="${esc(T.sooner(w.name))}">&#9650;</button>` : '<span></span>'}<button class="ghost" data-action="who" data-id="${keyOf(w)}" aria-label="${esc(w.name)}">&#10005;</button></div>`).join('')
  const from = points === 'who' ? `<div class="pick" data-scrolls="who">${v.rest.map((b) => (full ? `<button ${cannot(OWN_DAY_NO.many)}>${esc(b.name)}</button>` : chip('who', keyOf(b), false, other.has(b.area) && b.area !== a.area ? `${b.name}, ${called(b.area)}` : b.name))).join('')}</div>`
    : points === 'sky' ? `<div class="pick" data-scrolls="sky">${v.places.map((p) => chip('sky', String(p.id), true, p.name)).join('')}${v.rides.filter((r) => !a.sky.includes(r.id)).map((r) => chip('sky', String(r.id), false, r.name)).join('')}</div>`
      : points === 'past' ? `<div class="pick" data-scrolls="past">${v.stops.map((s) => `<button data-action="past" data-id="${s.id}" class="${s.is === 'past' ? 'on' : 'lost'}">${esc(T.stop[s.is](s.name))}</button>`).join('')}${v.rides.filter((r) => !a.past.includes(r.id)).map((r) => chip('past', String(r.id), false, r.name)).join('')}</div>` : ''
  const ride = v.rides.length ? `<h4>${esc(T.ride)}<small>${esc(money(v.prices.ride))}</small></h4><div class="pick">${chip('ride', '', a.ride === null, T.noRide)}${v.rides.map((r) => chip('ride', String(r.id), r.id === a.ride, r.name)).join('')}</div>` : ''
  const where = v.areas.length > 1 ? `<h4>${esc(T.where)}</h4><div class="pick">${v.areas.map((x) => (x.way ? chip('area', x.id, x.id === a.area, x.name) : `<button ${cannot(OWN_DAY_NO.way)}>${esc(x.name)}</button>`)).join('')}</div>` : ''
  const when = `<h4>${esc(T.when)}</h4><div class="pick">${v.days.map((d) => chip('when', String(d.ahead), d.ahead === a.ahead, T.in(d.ahead, d.day))).join('')}</div>`
  const why = v.refused === 'cash' ? unpaid(v.moreM) : v.refused ? cannot(OWN_DAY_NO[v.refused]) : v.same ? cannot(T.isSo) : ''
  const go = `<button class="go" data-action="go" ${why}>${esc(v.named ? T.change(v.moreM, money(Math.abs(v.moreM))) : T.go(money(v.costM)))}</button>`
  return `<div class="head"><span>${esc(T.title)}</span><button class="ghost" data-action="x" aria-label="Close">&#10005;</button></div>`
    + dayCard(`${bill}${tools}${from}<h4>${esc(T.who)}<small>${esc(T.base(money(v.prices.base)))}</small></h4>${rows}${where}${ride}${when}<div class="say">${esc(T.brings(v.more))}${v.uncounted ? ` ${esc(HOME_AFTER)}` : ''} ${esc(v.till)}</div>`, go, v.named ? offButton(T.off(money(v.named.paidM)), sure) : '')
}

export interface OwnDayCard {
  readonly el: HTMLElement
  toggle(): void
  close(): boolean
  isOpen(): boolean
  /** What lies on it, while it is open. */
  view(): OwnDayView | null
  /** What a click on the island means. */
  points(): Points
  /** He has pointed at something on the island. */
  picks(action: Points, id: string): void
  frame(isle: Isle, read: (picked: OwnDayAsked | null) => OwnDayView | null, top: number): void
  dispose(): void
}
/** `held`: the day is named; `off`: called off. True where it was so. `picked`: something was put into it or taken out. */
export function createOwnDayCard(overlay: HTMLElement, on: { held(asked: OwnDayAsked): boolean; off(): boolean; picked(action: string, id: string, asked: OwnDayAsked): void }): OwnDayCard {
  const style = document.createElement('style')
  style.textContent = CSS + DAY_CARD_CSS
  overlay.append(style)
  const twice = createTwice()
  let open = false, picked: OwnDayAsked | null = null, shown: OwnDayView | null = null, points: Points = 'who', of: Isle | null = null, laid: OwnDayAsked | null = null, reads: ((p: OwnDayAsked | null) => OwnDayView | null) | null = null
  const over = (): void => { open = false; picked = null; shown = null; of = null }
  const pick = (action: string, id: string): void => {
    if (!shown) return
    picked = ownDayPicks(shown, action, id)
    on.picked(action, id, picked)
    // At once and not with the next frame: of two clicks within one the first would be lost.
    shown = reads?.(picked) ?? shown
    laid = picked
  }
  const panel = createPanel(overlay, 'own-day day-card', (action, data) => {
    if (!twice.pressed(action, action === 'off' && (shown?.named?.paidM ?? 0) > 0)) return
    if (action === 'x') return void (open = false)
    if (action === 'points') return void (points = data.id as Points)
    if (action === 'go') { if (shown && on.held(shown.asked)) over(); return }
    if (action === 'off') { if (on.off()) over(); return }
    pick(action, data.value ?? data.id ?? '')
  })
  const { el } = panel
  el.hidden = true
  pageFrame(el)
  // What is written is in the day as it is written, and the walk goes on beside it.
  el.addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.dataset.action === 'name' || t.dataset.action === 'words') pick(t.dataset.action, t.value) })
  return {
    el,
    toggle() { open = !open; twice.letGo() },
    close() { const was = open; open = false; return was },
    isOpen: () => open,
    view: () => (open ? shown : null),
    points: () => points,
    picks: pick,
    frame(isle, read, top) {
      reads = read
      // Read again as the island or what lies on it has changed, not sixty times a second.
      if (open && (!shown || of?.areas !== isle.areas || of.day !== isle.day || of.ownDays !== isle.ownDays || Math.abs(of.cashM - isle.cashM) > 0.5 || laid !== picked)) { shown = read(picked); of = isle; laid = picked }
      if (!shown) open = false
      el.hidden = !open
      overlay.classList.toggle('lays', open)
      if (!open || !shown) return
      el.style.top = px(top)
      // As tall as the window leaves it, whatever lies on it: its two buttons stand still (dayFoot.ts).
      el.style.height = px(pageHigh())
      const at = document.activeElement, writes = at instanceof HTMLInputElement && el.contains(at)
      if (!writes) panel.set(ownDayHtml(shown, points, twice.asks('off')))
    },
    dispose() { panel.dispose(); style.remove() },
  }
}
