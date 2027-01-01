/**
 * What every ride's card has (R288, R324): its name to type over, the window on the empty cabin or train that goes round first
 * (a hole in the card, drawn after the frame as the animals' is) with what counts popping up in it, and the pieces its paper is
 * laid out from: numbers with their change, rows of settings, colours, the fare. A gondola's own paper is lineCard.ts's, a
 * coaster's coasterCard.ts's.
 */
import { words } from '../front/words.ts'
import { TOP, WINDOW } from '../bar/style.ts'
import { windowPlace } from '../bar/window.ts'
import type { ArticleId } from '../../core/view/handbookIds.ts'
import { lineInk } from '../../assets/looks/brochure/gondola/index.ts'
import { LINE_INKS, LINE_NAME_MAX, LINE_TUNES, type LineInk, type LineTune } from '../../core/data/gondola.ts'
import type { RideReading } from '../../core/frontback/rideSight.ts'
import { LINE_CARD, TUNE_NAME, fareSum } from '../../core/view/lineWords.ts'
import type { GlassCard } from '../../core/view/tunnelView.ts'
import { TUNNEL_CARD } from '../../core/view/tunnelWords.ts'
import { cannot } from '../builder/no.ts'
import { MOST } from '../../core/view/noWords.ts'
import { createPanel, esc, marksWhole, money } from '../builder/panels.ts'
import { createTwice } from './twice.ts'
import { isPressed } from '../builder/press.ts'

const CSS = `
.run-ride{isolation:isolate;background:none!important}
.run-ride .live{flex:none;position:relative;height:172px;box-shadow:0 0 0 900px var(--stock);z-index:-1}
.run-ride.flat{background:var(--stock)!important}
.run-ride.flat .live,.run-ride.flat .glass{display:none}
.run-ride .glass{position:absolute;left:0;right:0;height:172px;overflow:hidden;pointer-events:none}
.run-ride .pop{position:absolute;left:0;top:0;display:flex;align-items:center;gap:5px;font:700 var(--b-size)/1.4 var(--b-type);color:var(--b-tip-ink);background:var(--b-tip);border-radius:var(--b-round-key);padding:1px 8px 1px 4px;white-space:nowrap;animation:line-pop 1.9s both}
.run-ride .pop svg{width:20px;height:20px;flex:none}
.run-ride .pop.bad{background:var(--b-alarm);color:var(--b-alarm-ink)}
.run-ride .pop em{font-style:normal}
@keyframes line-pop{0%{opacity:0;scale:.3}14%{opacity:1;scale:1.08}22%{scale:1}78%{opacity:1;translate:0 -14px}100%{opacity:0;translate:0 -30px}}
.run-ride .skip{position:absolute;right:6px;top:6px;pointer-events:auto}
.run-ride .paper{position:relative;flex:0 1 auto;min-height:0;box-sizing:border-box;overflow-y:auto;scrollbar-width:thin;padding:7px 10px 10px;display:flex;flex-direction:column;gap:7px}
.run-ride .paper>*{flex-shrink:0}
.run-ride .strip{display:block;width:100%;height:46px;overflow:visible}
.run-ride .strip g[data-action]{cursor:pointer}
.run-ride .nums{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.3fr);gap:5px}
.run-ride .nums div{background:var(--b-paper);border:1.5px solid var(--rule);border-radius:var(--b-round-key);padding:3px 5px 4px 7px;white-space:nowrap}
.run-ride .nums small{display:block;font-size:11px;font-weight:700;color:var(--b-dim);white-space:nowrap}
.run-ride .nums b{font-size:20px;line-height:1.05;font-variant-numeric:tabular-nums}
.run-ride .nums .of{display:inline;font-size:12px;font-weight:600}
.run-ride .nums i{font:700 11.5px var(--b-type);margin-left:3px}
.run-ride .nums i.up{color:#0b6b3a}.run-ride .nums i.down{color:#c0341f}
.run-ride .said{font:600 14px/1.3 var(--b-type);margin:0}
.run-ride .set .swap{grid-column:1/-1;border:1.5px solid var(--rule);border-radius:var(--b-round-key);padding:6px 8px}.run-ride .swap .said{margin:0 0 6px}
.run-ride .said.cuts{font:700 13px/1.3 var(--b-type);color:#c0341f}
.run-ride .dim{font-size:12px;line-height:1.3;color:var(--b-dim)}
.run-ride .do{display:flex;gap:6px}
.run-ride .do button{flex:1;min-height:32px}
.run-ride .set{display:grid;grid-template-columns:62px 1fr;gap:5px 8px;align-items:center;font-size:13px}
.run-ride .set>span{font-weight:700}
/* A row keeps its height whatever is said in it: with "Nobody pays that" all under it went down (D113). */
.run-ride .set .step{min-height:32px}.run-ride .set .step em{line-height:1.15}
.run-ride .step{display:flex;align-items:center;gap:6px}
.run-ride .step button{width:28px;height:26px;padding:0;font-size:16px;line-height:1}
.run-ride .step b{min-width:36px;text-align:center;font-variant-numeric:tabular-nums}
.run-ride .step em{font-style:normal;font-size:12px;color:var(--b-dim)}
.run-ride .step em.bad{color:#c0341f}
.run-ride .inks{display:flex;gap:4px}
.run-ride button.ink{width:21px;height:21px;min-width:0;padding:0;border-radius:50%;border:2px solid var(--ink)}
.run-ride button.ink.on{outline:3px solid var(--gold);outline-offset:1px;opacity:1}
.run-ride select{padding:2px 4px;font-size:13px}
.run-ride .do.ends{display:grid;grid-template-columns:1fr 1fr}
.run-ride button.sure{background:var(--gold);border-color:var(--ink)}
.run-ride-far{margin-top:4px}
.run-ride-far .strip{display:block;width:100%;height:34px;overflow:visible}
.run-ride-far>div{display:flex;gap:12px;font:700 12px var(--b-type);color:var(--b-dim)}
.run-ride-far b{font-size:16px;color:#123849;margin-left:5px;font-variant-numeric:tabular-nums}
.run-ride-far p{margin:2px 0 0;font-size:12px;line-height:1.25;color:var(--b-dim)}
.run-ride .full{padding:0 9px 6px;font-size:12px;color:#c0341f;position:relative}
.run-ride .full[hidden]{display:none}
.run-ride button.wanted{box-shadow:inset 0 0 0 3px var(--gold)}
`

export const EYE = '<rect width="30" height="30" rx="6" fill="#2f9e6b"/><path d="M3 15q12-12 24 0q-12 12-24 0z" fill="var(--stock)"/><circle cx="15" cy="15" r="4.500" fill="#123849"/>'
export const CROSSED = '<rect width="30" height="30" rx="6" fill="#ed4034"/><path d="M3 15q12-12 24 0q-12 12-24 0z" fill="var(--stock)"/><circle cx="15" cy="15" r="4" fill="#123849"/><path d="M6 25L24 5" stroke="#123849" stroke-width="3"/>'
/** An animal that answers the train: its print, in the brochure's orange. */
export const PAW = '<rect width="30" height="30" rx="6" fill="#ff9a3a"/><path d="M15 27c-3 0-4-4-3-8L6 8c-1-3 2-4 3-1l5 7V4c0-3 3-3 3 0v10l5-7c1-3 4-2 3 1l-6 11c1 4-1 8-4 8z" fill="#123849"/>'
export const markPicture = (good: boolean, picture = good ? EYE : CROSSED): string => `<svg viewBox="0 0 30 30" aria-hidden="true">${picture}</svg>`

export interface RideCardBase {
  /** The ride it is of, or one that is only drawn. */
  readonly id: number | 'drawn'
  /** Its name, to be typed over; null for one only drawn. */
  readonly name: string | null
  /** The empty one goes round now. */
  readonly riding: boolean
  /** On the island: those who come to ride it there, and what else it is to the place; null in the zoo. */
  readonly here: { readonly guests: number; readonly says: string } | null
  /** He may sit in it himself (R405): what the button says. Absent: there is no such thing, and no word of it. */
  readonly seat?: string
}
export interface RideCardHandlers {
  act(action: string, data: DOMStringMap): void
  rename(name: string): void
}

// ---------------------------------------------------------------- the paper's pieces

/** One of the three numbers, with how it has changed since `was`. */
/** `made`: what the number is made of, pointed at. */
export const num = (label: string, now: number, was: number | null, digits: number, made = '', of?: number): string => {
  const d = was === null ? 0 : now - was, moved = Math.abs(d) >= 0.05
  return `<div${made ? ` title="${esc(made)}"` : ''}><small>${esc(label)}</small><b>${now.toFixed(digits)}${of ? `<small class="of">/${of}</small>` : ''}</b>${moved ? `<i class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(digits)}</i>` : ''}</div>`
}
export const setRow = (name: string, body: string): string => `<span>${esc(name)}</span><div class="step">${body}</div>`
export const inkRow = (name: string, part: string, worn: LineInk): string =>
  `<span>${esc(name)}</span><div class="inks">${LINE_INKS.map((k) => `<button class="ink${worn === k ? ' on' : ''}" data-action="ink" data-part="${part}" data-ink="${k}" style="background:${lineInk[k]}" aria-label="${k}"></button>`).join('')}</div>`
export const tuneRow = (tune: LineTune): string => setRow(LINE_CARD.tune, `<select data-set="tune">${LINE_TUNES.map((t) => `<option value="${t}" ${t === tune ? 'selected' : ''}>${esc(TUNE_NAME[t])}</option>`).join('')}</select>`)
/** `per`: how many of the reading's guests one here stands for. */
export function fareRow(r: RideReading, per: number): string {
  const f = r.worthM > 0 ? r.fareM / r.worthM : 0
  const [tells, bad] = r.fareM <= 0 ? ['', false] : f <= 0.55 ? [LINE_CARD.good, false] : f <= 1.1 ? [LINE_CARD.fair, false] : f < 1.95 ? [LINE_CARD.dear, true] : [LINE_CARD.refused, true]
  return setRow(LINE_CARD.fare, `<button data-action="fare" data-by="-1" ${r.fareM <= 0 ? cannot(MOST.free) : ''}>&minus;</button><b>${fareSum(r.fareM * per)}</b><button data-action="fare" data-by="1">+</button><em class="${bad ? 'bad' : ''}">${esc(tells)}</em>`)
}
/** What there is to say of a ride, each a line of its own: four of them in one paragraph were read by nobody (the coordinator, 2026-12-29). */
export const facts = (of: readonly (string | false | undefined)[]): string => of.map((t) => (t ? `<div class="dim">${esc(t)}</div>` : '')).join('')
/** The front seat, once he has one. */
export const seatRow = (seat: RideCardBase['seat']): string => (seat ? `<div class="do"><button data-action="seat">${esc(seat)}</button></div>` : '')
/** Of a ride with glass (R351): how those behind it bear it, and its blinds. */
export const glassRow = (g: GlassCard | null): string => (g
  ? `${g.says ? `<div class="dim">${esc(g.says)}</div>` : ''}<div class="do"><button data-action="blinds" data-down="${g.down ? 0 : 1}" class="${g.down ? 'on' : ''}">${esc(g.down ? TUNNEL_CARD.up : TUNNEL_CARD.down)}</button></div>`
  : '')
/** Take it back, and sell it: asked twice. Each has its own half of the row whether or not the other is there: "Sell" had grown over the place of the one that was gone (D68). */
export const endRow = (backM: number | null, sellM: number | null, sure: boolean): string =>
  `<div class="do ends">${backM !== null ? `<button data-action="back">${esc(LINE_CARD.back)} ${backM < 0 ? '−' : '+'}${money(Math.abs(backM))}</button>` : '<span></span>'}${sellM === null ? '' : `<button data-action="sell" class="${sure ? 'sure' : ''}">${esc(sure ? LINE_CARD.sure : LINE_CARD.sell)} +${money(sellM)}</button>`}</div>`

// ---------------------------------------------------------------- the card

/** Seconds the paper goes on after a notch of the wheel. */
const WHEELS = 0.25
/** Pixels the card stands off its place for what the pointer is on: `slipped`, how far the button under it has gone from there with the card in its place; null where it is on no button, or that one is gone. */
export const liftedBy = (lifted: number, over: boolean, slipped: number | null): number => (over ? slipped ?? lifted : 0)

export interface RideCard<V extends RideCardBase> {
  readonly el: HTMLElement
  /** `live`: the window on the empty one shows. */
  frame(v: V | null, live: boolean, seconds: number): void
  window(): DOMRect | null
  /** Something counted, shown in the window at a point of it (0 to 1 across and down). */
  pop(text: string, worth: number, at: { readonly x: number; readonly y: number }, picture?: string): void
  dispose(): void
}

/** `write`: what stands on its paper, under the window; `sure`: a sale was asked for once; `article`: what its "?" opens of the handbook. */
export function createRideCard<V extends RideCardBase>(overlay: HTMLElement, on: RideCardHandlers, write: (v: V, sure: boolean) => string, article: ArticleId): RideCard<V> {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  const twice = createTwice()
  let shown: number | 'drawn' | null = null
  /** Pixels the card stands off its place for the button under the pointer, until the pointer leaves it. */
  let lifted = 0, lifted_ = 0
  /** A button by what it does: why it cannot, or what it lacks, comes and goes. */
  const keyOf = (b: HTMLElement): string => { const { no: _no, needs: _needs, ...does } = b.dataset; return JSON.stringify(does) }
  /**
   * The button under the pointer, or with the pointer beside them all the first of the rows that are clicked again and again, and where on the page it stood as the
   * pointer came to rest: there it stays until the pointer goes on. "Cabins +3" had become a pot of paint (day-4, D113): a card written anew has no button that the
   * browser knows the pointer to be on until the pointer moves, and what was asked was the browser's `:hover`.
   */
  let anchor: { readonly key: string; readonly y: number } | null = null, rested = false
  /** Seconds in which what moves the paper is his own wheel: then it is no button's place that is kept, but the card's (two newcomers of 2027-01-01: the card slid down by as much as its text went up, and "Sell" lay behind the bar). */
  let turns = 0, scrolled = 0
  const pointer = { x: -1, y: -1 }
  const onPointer = (e: PointerEvent): void => { if (e.type === 'pointermove' && e.clientX === pointer.x && e.clientY === pointer.y) return; pointer.x = e.clientX; pointer.y = e.clientY; rested = false }
  for (const kind of ['pointermove', 'pointerdown'] as const) window.addEventListener(kind, onPointer, { capture: true })
  const buttons = (): HTMLElement[] => [...paper.querySelectorAll<HTMLElement>('button,select')]
  const holds = (b: DOMRect): boolean => pointer.x >= b.left && pointer.x <= b.right && pointer.y >= b.top && pointer.y <= b.bottom
  const anchored = (): typeof anchor => {
    if (el.hidden || !holds(el.getBoundingClientRect())) return null
    const all = buttons(), on = all.find((b) => holds(b.getBoundingClientRect())) ?? paper.querySelector<HTMLElement>('.set button,.set select')
    return on && { key: keyOf(on), y: on.getBoundingClientRect().top }
  }
  const panel = createPanel(overlay, 'run-ride', (action, data) => {
    if (twice.pressed(action, action === 'sell')) on.act(action, data)
  })
  const { el } = panel, place = windowPlace(el, '.top', false, article)
  el.hidden = true
  const div = (className: string): HTMLDivElement => Object.assign(document.createElement('div'), { className })
  const top = div('top'), live = div('live'), glass = div('glass'), paper = div('paper'), skip = Object.assign(document.createElement('button'), { className: 'skip', textContent: LINE_CARD.skip })
  skip.dataset.action = 'skip'
  glass.append(skip)
  const full = Object.assign(div('full'), { textContent: LINE_CARD.full, hidden: true })
  el.append(top, full, live, glass, paper)
  marksWhole(el)
  el.addEventListener('beforeinput', (e) => { if (e.target instanceof HTMLInputElement && e.target.maxLength > 0 && e.data) full.hidden = e.target.value.length - ((e.target.selectionEnd ?? 0) - (e.target.selectionStart ?? 0)) + e.data.length <= e.target.maxLength })
  el.addEventListener('focusout', () => { full.hidden = true })
  el.addEventListener('change', (e) => {
    if (e.target instanceof HTMLInputElement) on.rename(e.target.value)
    else if (e.target instanceof HTMLSelectElement && e.target.dataset.set) on.act('set', { set: e.target.dataset.set, value: e.target.value } as unknown as DOMStringMap)
  })
  el.addEventListener('keydown', (e) => {
    e.stopPropagation()
    if (e.target instanceof HTMLInputElement && (e.key === 'Enter' || e.key === 'Escape')) { if (e.key === 'Escape') e.target.value = e.target.defaultValue; e.target.blur() }
  })
  const set = (of: HTMLElement, html: string): void => {
    if (of.dataset.html === html || isPressed(of)) return
    of.dataset.html = html
    of.innerHTML = html
  }

  paper.addEventListener('wheel', () => { turns = WHEELS }, { passive: true })

  return {
    el,
    window: () => (el.hidden || el.classList.contains('flat') ? null : live.getBoundingClientRect()),
    frame(v, window_, seconds) {
      el.hidden = v === null
      if (!v) { shown = null; twice.letGo(); place.shut(); return }
      if (v.id !== shown) { shown = v.id; twice.letGo(); top.dataset.html = ''; anchor = null; rested = false }
      // What the pointer is on stays under it: the words over the buttons grow and shrink with the day, and the next click fell on another (isle-4b, step 1921).
      if (turns > 0) { turns = paper.scrollTop === scrolled ? turns - seconds : WHEELS; rested = false }
      scrolled = paper.scrollTop
      if (!rested) { anchor = anchored(); rested = true }
      const was = anchor
      const typing = document.activeElement === top.querySelector('input')
      if (!typing) set(top, `${v.name !== null ? `<input maxlength="${LINE_NAME_MAX}" value="${esc(v.name)}" aria-label="Name" spellcheck="false">` : `<b>${esc(LINE_CARD.drawn)}</b>`}<button class="ghost" data-action="x" aria-label="Close">&#10005;</button>`)
      el.classList.toggle('flat', !window_)
      skip.hidden = !v.riding
      set(paper, write(v, twice.asks('sell')))
      // Beside where he clicked it: a ride is as long as the park.
      place.at(String(v.id), null, seconds)
      const now = was && buttons().find((b) => keyOf(b) === was.key)
      lifted = liftedBy(lifted, was !== null, was && now ? was.y - (now.getBoundingClientRect().top - lifted_) : null)
      // Not so far that its name goes off the top of the window (day-3, D189: its colours opened, and the name was gone).
      const y = el.getBoundingClientRect().top - lifted_, up = lifted ? Math.max(Math.min(TOP, y) - y, lifted) : 0
      if (up !== lifted_) { lifted_ = up; el.style.translate = up ? `0 ${Math.round(up / words())}px` : '' }
      glass.style.top = `${live.offsetTop}px`
    },
    pop(text, worth, at, picture) {
      if (el.hidden || el.classList.contains('flat')) return
      const p = Object.assign(document.createElement('div'), { className: `pop${worth < 0 ? ' bad' : ''}` })
      p.innerHTML = `${markPicture(worth >= 0, picture)}<span>${esc(text)}</span><em>${worth >= 0 ? '+' : '−'}${Math.abs(worth).toFixed(1)}</em>`
      glass.append(p)
      const w = p.offsetWidth
      p.style.left = `${Math.min(WINDOW.wide - w - 8, Math.max(6, at.x * WINDOW.wide - w / 2)).toFixed(0)}px`
      p.style.top = `${Math.min(140, Math.max(24, at.y * 172 - 14)).toFixed(0)}px`
      p.addEventListener('animationend', () => p.remove())
      setTimeout(() => p.remove(), 4000)
    },
    dispose() {
      for (const kind of ['pointermove', 'pointerdown'] as const) window.removeEventListener(kind, onPointer, { capture: true })
      place.dispose()
      panel.dispose()
      style.remove()
    },
  }
}
