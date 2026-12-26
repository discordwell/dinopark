/**
 * The town's last day on its card (core/view/lastDayView.ts, R382): on the left its poster, with who goes round in their order; on the right what can be
 * on it, each a click that changes the poster at once, and what it comes to. It draws core's view and decides nothing.
 */
import { px, words } from '../front/words.ts'
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import { LAST_DAY } from '../../core/data/running.ts'
import type { LastDayAsked } from '../../core/running/lastDay.ts'
import { LAST_DAY_WORDS as T, type LastDayView } from '../../core/view/lastDayView.ts'
import { LAST_DAY_NO } from '../../core/view/noWords.ts'
import { cannot, unpaid } from '../builder/no.ts'
import { createPanel, esc, money } from '../builder/panels.ts'
import { LAMPS } from './eveningCard.ts'

const CSS = `
.run-last{left:50%;transform:translateX(-50%);width:min(724px,calc(100vw - 24px));box-sizing:border-box;padding:10px 12px 12px;z-index:4;overflow:auto}
.run-last[hidden]{display:none!important}
.run-last .head{display:flex;align-items:center;gap:8px;font:700 17px Georgia,serif;margin-bottom:8px}
.run-last .head span{flex:1}
.run-last .head button{padding:0 8px;height:26px}
.run-last .two{display:grid;grid-template-columns:300px 1fr;gap:14px}
.run-last .poster{align-self:start;position:relative;box-sizing:border-box;min-height:236px;padding:14px 11px 10px;margin-bottom:9px;display:flex;flex-direction:column;align-items:stretch;gap:5px;text-align:center;color:#fff3d0;background:radial-gradient(circle at 50% 38%,#a8607c 0,#5b3f6e 48%,#1c2c4c 100%);border:3px solid #fff5d5;outline:2px solid #123849;box-shadow:2px 4px 0 #03263355}
.run-last .poster .lamps{position:absolute;left:0;top:0;width:100%;height:30px}
.run-last .poster>small{font:700 12px system-ui,sans-serif;letter-spacing:.12em;margin-top:18px;color:#ffcf5a}
.run-last .poster .beast{height:62px;display:grid;place-items:center;filter:drop-shadow(0 0 14px #ffcf5a99)}
.run-last .poster .beast svg{width:84px;height:62px}
.run-last .poster .line{display:flex;flex-direction:column;gap:3px;max-height:232px;overflow:auto}
.run-last .poster .row{display:grid;grid-template-columns:12px minmax(0,1fr) auto 26px;gap:5px;align-items:center;text-align:left}
.run-last .poster .row b{font:800 14.5px/1.05 Georgia,serif;text-transform:uppercase;white-space:nowrap}
.run-last .poster .row i{font:italic 600 11px/1 Georgia,serif;color:#ffcf5a;display:block;text-transform:none}
.run-last .poster .row.last b{font-size:16.5px}
.run-last .poster .row button{padding:2px 5px;min-height:24px;font-size:11px;white-space:nowrap}
.run-last .poster .row .up{padding:2px 0}
.run-last .poster .none{font:italic 600 14px/1.3 Georgia,serif;padding:20px 6px}
.run-last .poster em{margin-top:auto;font:600 12px/1.35 system-ui,sans-serif;color:#f3dbe2}
.run-last h4{margin:0 0 4px;font:700 13px system-ui,sans-serif}
.run-last h4 small{font-weight:600;color:#45616a;margin-left:6px}
.run-last .pick{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;max-height:128px;overflow:auto}
.run-last .pick button{padding:3px 8px;min-height:27px;font-size:13px}
.run-last .pick button.on{background:var(--gold);border-color:var(--ink)}
.run-last .pick button small{display:block;font-size:11px;font-weight:600;color:#45616a}
.run-last .pick button.on small{color:#123849}
.run-last .pick label{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600}
.run-last .pick select{font:600 13px system-ui,sans-serif;color:#123849;background:#fffaea;border:2px solid #123849;border-radius:7px;padding:3px 5px}
.run-last .say{font-size:12px;line-height:1.3;color:#45616a;margin:-3px 0 8px}
.run-last .go{width:100%;min-height:38px;font-size:15px;background:var(--gold);border-color:var(--ink)}
.run-last .off{width:100%;margin-top:5px;font-size:12.5px;min-height:26px}
.run-last .unhung{margin:0 0 7px;padding:6px 9px;border:2px solid #c0341f;border-radius:7px;background:#ffe9df;color:#8d1f10;font:700 13px/1.3 system-ui,sans-serif}
@media (max-width:640px){.run-last .two{grid-template-columns:1fr}}
`

/** All that stands on the card. */
export function lastDayHtml(v: LastDayView): string {
  const chip = (act: string, id: string, on: boolean, text: string, small = ''): string => `<button data-action="${act}" data-id="${id}" class="${on ? 'on' : ''}">${esc(text)}${small ? `<small>${esc(small)}</small>` : ''}</button>`
  const inLine = v.asked.walk.map((w) => v.who.find((x) => x.pen === w.pen)!), last = inLine.at(-1), month = v.months.find((m) => m.ahead === v.asked.ahead)?.month ?? 0, ride = v.rides.find((r) => r.id === v.asked.ride), face = v.who.find((w) => w.pen === v.asked.face)
  const rows = inLine.map((w, i) => `<div class="row ${w === last ? 'last' : ''}"><span>${i + 1}</span><b>${esc(w.name)}${w === last ? `<i>${esc(T.last)}</i>` : ''}</b><button data-action="how" data-id="${w.pen}">${esc(w.float ? T.float : T.foot)} ${esc(money(w.float ? w.floatM : w.footM))}</button>${i ? `<button class="up" data-action="up" data-id="${w.pen}" aria-label="${esc(T.sooner(w.name))}">&#9650;</button>` : '<span></span>'}</div>`).join('')
  const poster = `<div class="poster">${LAMPS}<small>${esc(T.one)}</small>${last ? `<span class="beast">${glyph({ tool: 'pen', species: last.species }) ?? ''}</span><div class="line" data-scrolls="line">${rows}</div>` : `<div class="none">${esc(T.nobody)}</div>`}<em>${ride ? `${esc(T.ride)}: ${esc(ride.name)}${face ? ` &middot; ${esc(face.name)}` : ''}<br>` : ''}${esc(T.month(month))}</em></div>`
  const full = v.asked.walk.length >= LAST_DAY.walkers, sky = v.asked.sky.length >= LAST_DAY.skies
  const picks = `<h4>${esc(T.who)}</h4><div class="pick" data-scrolls="who">${v.who.map((w) => (w.at === null && full ? `<button ${cannot(LAST_DAY_NO.many)}>${esc(w.name)}</button>` : chip('who', String(w.pen), w.at !== null, w.name))).join('')}</div>${inLine.length ? `<div class="say">${esc(T.how(v.past))}</div>` : ''}`
    + (inLine.length ? `<h4>${esc(T.sky)}<small>${esc(T.each(money(LAST_DAY.skyM)))}</small></h4><div class="pick" data-scrolls="sky">${v.sky.map((s) => (!s.on && sky ? `<button ${cannot(LAST_DAY_NO.many)}>${esc(s.name)}</button>` : chip('sky', String(s.id), s.on, s.name))).join('')}</div>` : '')
    + (inLine.length && v.rides.length ? `<h4>${esc(T.ride)}<small>${esc(money(LAST_DAY.rideM))}</small></h4><div class="pick">${chip('ride', '', v.asked.ride === null, T.noRide)}${v.rides.map((r) => chip('ride', String(r.id), r.id === v.asked.ride, r.name)).join('')}${ride ? `<label>${esc(T.face)} <select data-action="face">${v.who.map((w) => `<option value="${w.pen}"${w.pen === v.asked.face ? ' selected' : ''}>${esc(w.name)}</option>`).join('')}</select></label>` : ''}</div>` : '')
  const when = `<h4>${esc(T.when)}</h4><div class="pick">${v.months.map((m) => chip('month', String(m.ahead), m.ahead === v.asked.ahead, T.in(m.ahead, m.month), T.more(m.more))).join('')}</div><div class="say">${esc(T.council)}${v.named ? ` ${esc(T.till)}` : ''}</div>`
  const why = v.refused === 'cash' ? unpaid(v.moreM) : v.refused ? cannot(LAST_DAY_NO[v.refused]) : v.same ? cannot(T.isSo) : ''
  const go = `<button class="go" data-action="go" ${why}>${esc(v.named ? T.change(v.moreM) : v.costM > 0 ? T.give(money(v.costM)) : T.free)}</button>`
  const off = v.named ? `<button class="ghost off" data-action="off">${esc(T.off(v.named.paidM > 0 ? money(v.named.paidM) : ''))}</button>` : v.asked.walk.length ? `<button class="ghost off" data-action="none">${esc(T.free)}</button>` : ''
  return `<div class="head"><span>${esc(T.title)}</span><button class="ghost" data-action="x" aria-label="Close">&#10005;</button></div><div class="two"><div>${poster}${when}</div><div>${picks}${go}${off}</div></div>`
}

/** What a click makes of what is picked. */
export function lastDayPicks({ asked }: LastDayView, action: string, id: string): LastDayAsked {
  const n = Number(id), { walk, sky } = asked, i = walk.findIndex((w) => w.pen === n)
  switch (action) {
    case 'who': return { ...asked, walk: i < 0 ? [...walk, { pen: n, float: false }] : walk.filter((w) => w.pen !== n), ...(i >= 0 && walk.length === 1 ? { sky: [], ride: null, face: null } : {}) }
    case 'how': return { ...asked, walk: walk.map((w) => (w.pen === n ? { ...w, float: !w.float } : w)) }
    case 'up': { const next = [...walk]; next.splice(i - 1, 0, ...next.splice(i, 1)); return { ...asked, walk: next } }
    case 'sky': return { ...asked, sky: sky.includes(n) ? sky.filter((s) => s !== n) : [...sky, n] }
    case 'ride': return { ...asked, ride: id === '' ? null : n }
    case 'face': return { ...asked, face: n }
    case 'month': return { ...asked, ahead: n }
    default: return { ...asked, walk: [], sky: [], ride: null, face: null }
  }
}

export interface LastDayCard {
  readonly el: HTMLElement
  toggle(): void
  close(): void
  isOpen(): boolean
  /** The squares they would go over, while it is open. */
  way(): readonly number[]
  /** `view`: what it would be with these picks; `top`: pixels from the window's top. Null: it cannot be open now. */
  frame(view: ((picked: Partial<LastDayAsked>) => LastDayView | null) | null, top: number): void
  dispose(): void
}
/** `name`: the town is told; `off`: it is called off. True when it was so. */
export function createLastDayCard(overlay: HTMLElement, name: (asked: LastDayAsked) => boolean, off: () => boolean, click: () => void): LastDayCard {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  let open = false, picked: Partial<LastDayAsked> = {}, shown: LastDayView | null = null, read: ((picked: Partial<LastDayAsked>) => LastDayView | null) | null = null
  const panel = createPanel(overlay, 'run-last', (action, data) => {
    if (action === 'x') open = false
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
  return {
    el,
    toggle() { open = !open },
    close() { open = false },
    isOpen: () => open,
    way: () => (open && shown?.asked.walk.length ? shown.way : []),
    frame(view, top) {
      read = view
      shown = open ? view?.(picked) ?? null : null
      if (!shown) open = false
      el.hidden = !shown
      if (!shown) return
      el.style.top = px(top)
      el.style.maxHeight = px(innerHeight - top - 20 * words())
      panel.set(lastDayHtml(shown))
    },
    dispose() { panel.dispose(); style.remove() },
  }
}
