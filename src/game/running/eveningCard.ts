/**
 * The night by lamplight on its card (core/view/eveningView.ts): its poster as it would hang, and under it who is on it, which ride runs
 * late and which night, each a click that changes the poster at once. It draws core's view and decides nothing.
 */
import { px } from '../front/words.ts'
import { pageHigh } from '../bar/style.ts'
import { askMark } from '../bar/ask.ts'
import { pageFrame } from '../bar/window.ts'
import { animalHead } from '../../assets/looks/brochure/island/portraits.ts'
import { glyph } from '../../assets/looks/brochure/ui/icons.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { Genes } from '../../core/data/genes.ts'
import { EVENING_WORDS as T, type EveningView } from '../../core/view/eveningView.ts'
import { LAST_DAY_WORDS } from '../../core/view/lastDayView.ts'
import type { EveningAsked } from '../../core/running/evening.ts'
import { cannot, unpaid } from '../builder/no.ts'
import { EVENING_NO } from '../../core/view/noWords.ts'
import { createPanel, esc, money } from '../builder/panels.ts'

const CSS = `
.run-eve{left:50%;transform:translateX(-50%);width:520px;box-sizing:border-box;padding:10px 12px 12px;z-index:4}
.run-eve[hidden]{display:none!important}
.run-eve .head{display:flex;align-items:center;gap:8px;font:700 17px var(--b-type);margin-bottom:8px}
.run-eve .head span{flex:1;display:flex;flex-wrap:wrap;gap:5px}
.run-eve .head button{padding:0 8px;height:26px}
.run-eve .head .kind,.run-last .head .kind{font:700 14px Georgia,serif;height:28px}.run-eve .head .kind.on,.run-last .head .kind.on{background:var(--gold);border-color:var(--ink);color:var(--b-act-on-ink);cursor:default}
/* Two names in the head's place for one: the second was cut to "Fare". */
.run-eve .head .both,.run-last .head .both{max-width:none!important;overflow:visible!important;flex-wrap:nowrap}
.run-eve .two{display:grid;grid-template-columns:190px 1fr;gap:14px}
.run-eve .poster{align-self:start;position:relative;box-sizing:border-box;height:268px;padding:14px 10px 10px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;color:#fff3d0;background:radial-gradient(circle at 50% 44%,#2c5f86 0,#143a5c 52%,#0b2338 100%);border:3px solid #fff5d5;outline:2px solid #123849;box-shadow:2px 4px 0 #03263355;transform:rotate(-1.4deg)}
.run-eve .poster .lamps{position:absolute;left:0;top:0;width:100%;height:30px}
.run-eve .poster small{font:700 11px system-ui,sans-serif;letter-spacing:.09em;margin-top:20px;color:#ffcf5a}
.run-eve .poster .beast{width:112px;height:92px;display:grid;place-items:center;filter:drop-shadow(0 0 14px #ffcf5a88)}
.run-eve .poster .beast svg{width:112px;height:92px}
.run-eve .poster b{font:800 26px/1 Georgia,serif;text-transform:uppercase;overflow-wrap:anywhere}
.run-eve .poster i{font:italic 600 14px/1.2 Georgia,serif}
.run-eve .poster em{margin-top:auto;font:600 12px system-ui,sans-serif;color:#cfe3ee}
.run-eve h4{margin:0 0 4px;font:700 13px var(--b-type)}
.run-eve .pick{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:9px;max-height:128px;overflow:auto}
.run-eve .pick button{padding:3px 8px;min-height:27px;font-size:13px}
.run-eve .pick button.on{background:var(--gold);border-color:var(--ink)}
.run-eve .pick button small{display:block;font-size:11px;font-weight:600}
.run-eve .go{width:100%;min-height:36px;font-size:15px;background:var(--gold);border-color:var(--ink)}
.run-eve .go:disabled{background:none}
.run-eve .unhung{margin:14px 0 0;padding:6px 9px;border:2px solid #c0341f;border-radius:7px;background:#ffe9df;color:#8d1f10;font:700 13px/1.3 var(--b-type)}
.run-eve .go.calls{box-shadow:0 0 0 3px #c0341f}
`

/** One of his on a poster: painted, or of a colour it was born with, in that colour (day-5, 2026-12-26: "draws Moth violet and red though I made him white"); else as its kind is printed everywhere. */
export const asItIs = (a: { readonly species: SpeciesId; readonly coat?: string; readonly genes?: Genes }): string => (a.coat ? animalHead(a.species, a.coat, a.genes) : glyph({ tool: 'pen', species: a.species }) ?? '')
/** A string of lamps across the head of a poster. */
export const LAMPS = `<svg class="lamps" viewBox="0 0 184 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4Q46 22 92 8T184 4" fill="none" stroke="#fff5d5" stroke-width="1.4"/>${[[14, 9], [36, 14], [58, 14], [80, 11], [104, 9], [128, 11], [150, 11], [171, 7]].map(([x, y]) => `<circle cx="${x}" cy="${y! + 4}" r="3.4" fill="#ffcf5a"/>`).join('')}</svg>`

/** The two evenings of the closing year, each on a card of its own under one head: `on` is the one that is open, and the other is one click off where it can be had now (`both`). */
export const eveningHead = (on: 'lamps' | 'town', both: boolean): string => {
  const titles = { lamps: T.title, town: LAST_DAY_WORDS.title } as const
  const kind = (k: 'lamps' | 'town'): string => `<button class="kind${k === on ? ' on' : ''}" ${k === on ? 'aria-current="true"' : 'data-action="other"'}>${esc(titles[k])}</button>`
  return `<div class="head"><span${both ? ' class="both"' : ''}>${both ? `${kind('lamps')}${kind('town')}` : esc(titles[on])}</span>${askMark('the-zoos-last-year')}<button class="ghost" data-action="x" aria-label="Close">&#10005;</button></div>`
}
/** All that stands on the card. `both`: the town's last evening can be had as well. */
export function eveningHtml(v: EveningView, notHung = false, both = false): string {
  const star = v.who.find((w) => w.pen === v.asked.pen)!, ride = v.rides.find((r) => r.id === v.asked.ride), night = v.nights.find((n) => n.ahead === v.asked.ahead)
  const chip = (act: string, id: string, on: boolean, text: string, small = ''): string => `<button data-action="${act}" data-id="${id}" class="${on ? 'on' : ''}">${esc(text)}${small ? `<small>${esc(small)}</small>` : ''}</button>`
  const poster = `<div class="poster">${LAMPS}<small>${esc(T.one)}</small><span class="beast">${asItIs(star)}</span><b>${esc(star.name)}</b>${ride ? `<i>${esc(T.and(ride.name))}</i>` : ''}<em>${esc(T.by(night?.month ?? 0))}</em></div>`
  const picks = `<h4>${esc(T.who)}</h4><div class="pick">${v.who.map((w) => chip('who', String(w.pen), w.pen === v.asked.pen, w.name)).join('')}</div>`
    + (v.rides.length ? `<h4>${esc(T.ride)}</h4><div class="pick">${v.rides.map((r) => chip('ride', String(r.id), r.id === v.asked.ride, r.name)).join('')}${chip('ride', '', v.asked.ride === null, T.noRide)}</div>` : '')
    + `<h4>${esc(T.when)}</h4><div class="pick">${v.nights.map((n) => chip('night', String(n.ahead), n.ahead === v.asked.ahead, T.month(n.ahead, n.month), T.more(n.more))).join('')}</div>`
  return `${eveningHead('lamps', both)}<div class="two"><div>${poster}${notHung ? `<div class="unhung">${esc(T.notHung)}</div>` : ''}</div><div>${picks}<button class="go${notHung ? ' calls' : ''}" data-action="go" ${v.refused === 'cash' ? unpaid(v.priceM) : v.refused ? cannot(EVENING_NO[v.refused]) : ''}>${esc(v.refused === 'cash' ? T.short(money(v.priceM), money(v.haveM)) : T.hang(money(v.priceM)))}</button></div></div>`
}

export interface EveningCard {
  readonly el: HTMLElement
  toggle(): void
  close(): void
  isOpen(): boolean
  /** The clock is to go on: true while posters are made and not hung, once, and the card says so; the next time it is put away. */
  holds(): boolean
  /** `view`: what could be put on with these picks; `top`: pixels from the window's top; `both`: the other evening can be had too. Null: it cannot be open now. */
  frame(view: ((picked: Partial<EveningAsked>) => EveningView | null) | null, top: number, both: boolean): void
  dispose(): void
}
/** `go`: the posters go up; true when they did. `other`: he wants the other evening's card. */
export function createEveningCard(overlay: HTMLElement, go: (asked: EveningAsked) => boolean, click: () => void, other: () => void): EveningCard {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  let open = false, notHung = false, picked: Partial<EveningAsked> = {}, shown: EveningView | null = null
  const panel = createPanel(overlay, 'run-eve', (action, data) => {
    if (action === 'x') open = false
    else if (action === 'other') { open = false; other() }
    else if (action === 'go') { if (shown && go(shown.asked)) { open = false; picked = {} } return }
    else picked = { ...shown?.asked, ...(action === 'who' ? { pen: Number(data.id) } : action === 'ride' ? { ride: data.id === '' ? null : Number(data.id) } : { ahead: Number(data.id) }) }
    click()
  })
  const { el } = panel
  el.hidden = true
  pageFrame(el)
  return {
    el,
    toggle() { open = !open },
    close() { open = false },
    isOpen: () => open,
    holds() {
      if (!open || !shown || shown.refused !== null) { open = false; return false }
      if (!notHung) return (notHung = true)
      open = false
      return false
    },
    frame(view, top, both) {
      shown = open ? view?.(picked) ?? null : null
      if (!shown) { open = false; notHung = false }
      el.hidden = !shown
      if (!shown) return
      el.style.top = px(top)
      el.style.maxHeight = px(pageHigh())
      panel.set(eveningHtml(shown, notHung, both))
    },
    dispose() { panel.dispose(); style.remove() },
  }
}
