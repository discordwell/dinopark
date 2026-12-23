/**
 * A gondola's card (R288): its name to type over, the window on the test cabin (a hole in the card, drawn after the frame
 * as the animals' is), the ride as a line with a mark for each thing seen and each thing that spoils it, the three
 * numbers, the one sentence, and what the player sets: the fare, the cabins, the colours, the tune. It draws what
 * src/core/view/lineView.ts reads and decides nothing.
 */
import { lineInk } from '../../assets/looks/brochure/gondola/index.ts'
import { LINE_INKS, LINE_NAME_MAX, LINE_TUNES, type CabinKind } from '../../core/data/gondola.ts'
import type { LineReading, Mark } from '../../core/frontback/line.ts'
import type { FbLine } from '../../core/frontback/park.ts'
import { CABIN_NAME, LINE_CARD, TUNE_NAME, fareSum } from '../../core/view/lineWords.ts'
import { createPanel, esc, marksWhole, money } from '../builder/panels.ts'

const CSS = `
.run-line{left:8px;width:300px;padding:0;overflow:hidden;isolation:isolate;background:none!important}
.run-line[hidden]{display:none!important}
.run-line .top{display:flex;align-items:center;gap:6px;padding:7px 8px 6px}
.run-line input{font:700 16px system-ui,sans-serif;flex:1;min-width:0;padding:3px 6px;border:1.5px solid var(--ink);border-radius:6px;background:#fffaea;color:var(--ink)}
.run-line .top b{flex:1;font:700 16px system-ui,sans-serif}
.run-line .top button{padding:0 8px;height:28px}
.run-line .live{position:relative;height:172px;box-shadow:0 0 0 900px #fff5d5;z-index:-1;border-block:2px solid var(--ink)}
.run-line.flat{background:#fff5d5!important}
.run-line.flat .live,.run-line.flat .glass{display:none}
.run-line .glass{position:absolute;left:0;right:0;height:172px;overflow:hidden;pointer-events:none;box-shadow:inset 0 0 22px #12384944}
.run-line .pop{position:absolute;left:0;top:0;display:flex;align-items:center;gap:5px;font:800 14px system-ui,sans-serif;color:#123849;background:#fff8e0;border:2px solid #123849;border-radius:11px;padding:1px 8px 1px 3px;white-space:nowrap;animation:line-pop 1.7s cubic-bezier(.2,1.5,.4,1) both}
.run-line .pop svg{width:20px;height:20px;flex:none}
.run-line .pop.bad{background:#ffe1d8}
.run-line .pop em{font-style:normal;color:#0b6b3a}.run-line .pop.bad em{color:#c0341f}
@keyframes line-pop{0%{opacity:0;scale:.3}14%{opacity:1;scale:1.08}22%{scale:1}78%{opacity:1;translate:0 -14px}100%{opacity:0;translate:0 -30px}}
.run-line .skip{position:absolute;right:6px;top:6px;pointer-events:auto;font-size:12px;padding:2px 9px;background:#fff8e0e0}
.run-line .paper{position:relative;padding:7px 10px 10px;display:flex;flex-direction:column;gap:7px}
.run-line .strip{display:block;width:100%;height:46px;overflow:visible}
.run-line .strip g[data-action]{cursor:pointer}
.run-line .nums{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.3fr);gap:5px}
.run-line .nums div{background:#fffaea;border:1.5px solid var(--rule);border-radius:7px;padding:3px 5px 4px 7px;white-space:nowrap}
.run-line .nums small{display:block;font-size:11px;font-weight:700;color:#45616a;white-space:nowrap}
.run-line .nums b{font-size:20px;line-height:1.05;font-variant-numeric:tabular-nums}
.run-line .nums i{font:700 11.5px system-ui,sans-serif;margin-left:3px}
.run-line .nums i.up{color:#0b6b3a}.run-line .nums i.down{color:#c0341f}
.run-line .said{font:italic 600 14px/1.3 Georgia,serif;margin:0}
.run-line .dim{font-size:12px;line-height:1.3;color:#45616a}
.run-line .do{display:flex;gap:6px}
.run-line .do button{flex:1;min-height:32px}
.run-line .do .open{background:var(--gold);border-color:var(--ink);font-size:15px}
.run-line .set{display:grid;grid-template-columns:62px 1fr;gap:5px 8px;align-items:center;font-size:13px}
.run-line .set>span{font-weight:700}
.run-line .step{display:flex;align-items:center;gap:6px}
.run-line .step button{width:28px;height:26px;padding:0;font-size:16px;line-height:1}
.run-line .step b{min-width:36px;text-align:center;font-variant-numeric:tabular-nums}
.run-line .step em{font-style:normal;font-size:12px;color:#45616a}
.run-line .step em.bad{color:#c0341f}
.run-line .inks{display:flex;gap:4px}
.run-line button.ink{width:21px;height:21px;min-width:0;padding:0;border-radius:50%;border:2px solid var(--ink)}
.run-line button.ink.on{outline:3px solid var(--gold);outline-offset:1px;opacity:1}
.run-line select{padding:2px 4px;font-size:13px}
.run-line button.sure{background:var(--gold);border-color:var(--ink)}
.run-line-far{margin-top:4px}
.run-line-far .strip{display:block;width:100%;height:34px;overflow:visible}
.run-line-far>div{display:flex;gap:12px;font:700 12px system-ui,sans-serif;color:#45616a}
.run-line-far b{font-size:16px;color:#123849;margin-left:5px;font-variant-numeric:tabular-nums}
.run-line-far p{margin:2px 0 0;font-size:12px;line-height:1.25;color:#45616a}
.run-line .full{padding:0 9px 6px;font-size:12px;color:#c0341f;position:relative}
.run-line .full[hidden]{display:none}
.run-line button.wanted{box-shadow:inset 0 0 0 3px var(--gold)}
`

const EYE = '<rect width="30" height="30" rx="6" fill="#2f9e6b"/><path d="M3 15q12-12 24 0q-12 12-24 0z" fill="#fff5d5"/><circle cx="15" cy="15" r="4.500" fill="#123849"/>'
const CROSSED = '<rect width="30" height="30" rx="6" fill="#ed4034"/><path d="M3 15q12-12 24 0q-12 12-24 0z" fill="#fff5d5"/><circle cx="15" cy="15" r="4" fill="#123849"/><path d="M6 25L24 5" stroke="#123849" stroke-width="3"/>'
export const markPicture = (good: boolean): string => `<svg viewBox="0 0 30 30" aria-hidden="true">${good ? EYE : CROSSED}</svg>`

export interface LineCardView {
  /** The standing line, or null for one that is only drawn. */
  readonly line: FbLine | null
  readonly reading: LineReading
  /** How many of `reading`'s guests one here stands for (LineHost.per). */
  readonly per: number
  readonly sentence: string
  /** What each mark of `reading.marks` says, in their order. */
  readonly says: readonly string[]
  /** The test cabin's place, squares along the cable, while it rides; null when none does. */
  readonly riding: number | null
  /** The three numbers of the ride before this one, to tell the change; null before there was one. */
  readonly before: { readonly view: number; readonly thrill: number; readonly riders: number } | null
  /** The numbers are told: the ride is over, or none was asked for. */
  readonly told: boolean
  readonly crowd: string
  /** A line only drawn: what it costs whole, and whether the purse has it. */
  readonly build: { readonly priceM: number; readonly paid: boolean } | null
  /** What a click can still take back whole, $M, or null. */
  readonly backM: number | null
  /** What it brings sold; null while taking it back brings all of it. */
  readonly sellM: number | null
  readonly cabinsMost: number
  readonly cabinM: number
  readonly kinds: readonly CabinKind[]
  readonly kindM: (kind: CabinKind) => number
  readonly theme: { readonly tag: string; readonly label: string; readonly on: boolean } | null
  readonly cashM: number
  /** The post last picked: its number among the towers and its height. */
  readonly tower: { readonly n: number; readonly high: boolean; readonly raiseM: number } | null
  /** How a line is changed is still to be said. */
  readonly hint: boolean
  /** The post last picked is a station the line can be gone on from. */
  readonly onward: boolean
  readonly carries: string | null
}

export interface LineCardHandlers {
  act(action: string, data: DOMStringMap): void
  rename(name: string): void
}

const W = 278, MID = 27
/** The ride as a line: dull grey, red where works show, a mark for each sight, the cabin on it while it goes. */
function stripSvg(r: LineReading, says: readonly string[], riding: number | null): string {
  const x = (s: number): number => 8 + (s / Math.max(1e-6, r.long)) * (W - 16)
  const seg = (a: number, b: number, ink: string): string => `<path d="M${x(a).toFixed(1)} ${MID}H${Math.max(x(b), x(a) + 5).toFixed(1)}" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>`
  const bands = r.marks.map((m) => (m.mark === 'dull' ? seg(m.from, m.to, '#a9b3b0') : m.mark === 'works' ? seg(Math.max(0, m.at - Math.max(0.4, (m.to - m.from) / 2)), Math.min(r.long, m.at + Math.max(0.4, (m.to - m.from) / 2)), '#ed4034') : '')).join('')
  // Marks that would lie over each other step up and down.
  let last = -99, row = 0
  const dots = r.marks.map((m: Mark, i) => {
    if (m.mark === 'dull' || m.mark === 'finale') return ''
    const at = x(m.at)
    row = at - last < 19 ? 1 - row : 0
    last = at
    const y = m.mark === 'works' ? MID + 13 : row ? 3 + 9 : MID - 1, s = m.mark === 'works' ? 0.44 : m.thing.pen === null ? 0.46 : 0.66, passed = riding === null || riding >= m.at
    return `<g data-action="mark" data-i="${i}" transform="translate(${at.toFixed(1)} ${y}) scale(${s})" opacity="${passed ? 1 : 0.32}"><title>${esc(says[i] ?? '')}</title><g transform="translate(-15 -15)">${m.mark === 'works' ? CROSSED : EYE}</g></g>`
  }).join('')
  const car = riding === null ? '' : `<path d="M${x(riding).toFixed(1)} 3V${MID}" stroke="#123849" stroke-width="2"/><circle cx="${x(riding).toFixed(1)}" cy="${MID}" r="5" fill="#ffb928" stroke="#123849" stroke-width="2"/>`
  return `<svg class="strip" viewBox="0 0 ${W} 46" role="img" aria-label="The ride">${seg(0, r.long, '#2f7f86')}${bands}<circle cx="8" cy="${MID}" r="4" fill="#fff5d5" stroke="#123849" stroke-width="2"/><circle cx="${W - 8}" cy="${MID}" r="4" fill="#fff5d5" stroke="#123849" stroke-width="2"/>${dots}${car}</svg>`
}

/** The ride so far and its three numbers, small: under the tiles while a line is drawn. */
export const soFar = (r: LineReading, says: readonly string[], crowd: string): string =>
  `<div class="run-line-far">${stripSvg(r, says, null)}<div><span>${esc(LINE_CARD.view)}<b>${r.view.toFixed(1)}</b></span><span>${esc(LINE_CARD.thrill)}<b>${r.thrill.toFixed(1)}</b></span></div><p>${esc(crowd)}</p></div>`

export interface LineCard {
  readonly el: HTMLElement
  /** `top`: pixels from the window's top it starts at; `live`: the window on the test cabin shows. */
  frame(v: LineCardView | null, top: number, live: boolean): void
  window(): DOMRect | null
  /** Something counted, shown in the window at a point of it (0 to 1 across and down). */
  pop(text: string, worth: number, at: { readonly x: number; readonly y: number }): void
  dispose(): void
}

export function createLineCard(overlay: HTMLElement, on: LineCardHandlers): LineCard {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  let sure = false, shown: number | 'drawn' | null = null
  const panel = createPanel(overlay, 'run-line', (action, data) => {
    if (action === 'sell' && !sure) { sure = true; return }
    sure = false
    on.act(action, data)
  })
  const { el } = panel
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
    if (of.dataset.html === html) return
    of.dataset.html = html
    of.innerHTML = html
  }
  const num = (label: string, now: number, was: number | null, digits: number): string => {
    const d = was === null ? 0 : now - was, moved = Math.abs(d) >= 0.05
    return `<div><small>${esc(label)}</small><b>${now.toFixed(digits)}</b>${moved ? `<i class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(digits)}</i>` : ''}</div>`
  }

  return {
    el,
    window: () => (el.hidden || el.classList.contains('flat') ? null : live.getBoundingClientRect()),
    frame(v, topRoom, window_) {
      el.hidden = v === null
      if (!v) { shown = null; sure = false; return }
      const { line, reading: r } = v
      const id = line ? line.id : 'drawn'
      if (id !== shown) { shown = id; sure = false; top.dataset.html = '' }
      const typing = document.activeElement === top.querySelector('input')
      if (!typing) set(top, `${line ? `<input maxlength="${LINE_NAME_MAX}" value="${esc(line.name)}" aria-label="Name" spellcheck="false">` : `<b>${esc(LINE_CARD.drawn)}</b>`}<button class="ghost" data-action="x" aria-label="Close">&#10005;</button>`)
      el.classList.toggle('flat', !window_)
      const riding = v.riding !== null
      skip.hidden = !riding
      const seen = riding ? r.marks.filter((m) => m.at <= v.riding!).reduce((n, m) => n + m.worth, 0) : r.view
      const nums = `<div class="nums">${num(LINE_CARD.view, Math.max(0, Math.min(10, seen)), v.told ? v.before?.view ?? null : null, 1)}${num(LINE_CARD.thrill, r.thrill, v.told ? v.before?.thrill ?? null : null, 1)}${num(LINE_CARD.riders, r.riders, v.told ? v.before?.riders ?? null : null, 0)}</div>`
      const tower = v.tower ? `<div class="do"><button data-action="height" data-high="0" class="${v.tower.high ? '' : 'on'}">${esc(LINE_CARD.low)}</button><button data-action="height" data-high="1" class="${v.tower.high ? 'on' : ''}">${esc(LINE_CARD.high)}${v.tower.high ? '' : ` ${money(v.tower.raiseM)}`}</button><button data-action="down">${esc(LINE_CARD.down)}</button></div>` : ''
      const onward = v.onward ? `<div class="do"><button data-action="onward">${esc(LINE_CARD.onward)}</button></div>` : ''
      const said = v.told ? `<p class="said">${esc(v.sentence)}</p><div class="dim">${esc(v.crowd)} ${line?.open ? esc(LINE_CARD.brings(Math.round(r.guests / v.per))) + '.' : ''}</div>` : ''
      const does = v.build
        ? `<div class="do"><button data-action="build" class="open" ${v.build.paid ? '' : 'disabled'}>${esc('Build it')} ${money(v.build.priceM)}</button></div>`
        : riding ? '' : `<div class="do"><button data-action="ride">${esc(v.before ? LINE_CARD.again : LINE_CARD.ride)}</button>${line && !line.open ? `<button data-action="open" class="open">${esc(LINE_CARD.open)}</button>` : ''}</div>`
      const drag = v.told && v.hint && !tower && !onward ? `<div class="dim">${esc(LINE_CARD.drag)}${line && !line.ring ? ` ${esc(LINE_CARD.extend)}` : ''}</div>` : ''
      let settings = ''
      if (line && v.told) {
        const f = r.worthM > 0 ? r.fareM / r.worthM : 0
        const [tells, bad] = r.fareM <= 0 ? [LINE_CARD.free, false] : f <= 0.55 ? [LINE_CARD.good, false] : f <= 1.1 ? [LINE_CARD.fair, false] : f < 1.95 ? [LINE_CARD.dear, true] : [LINE_CARD.refused, true]
        const row = (name: string, body: string): string => `<span>${esc(name)}</span><div class="step">${body}</div>`
        const inks = (part: 'cabins' | 'towers' | 'lamps'): string => `<div class="inks">${LINE_INKS.map((k) => `<button class="ink${line.ink[part] === k ? ' on' : ''}" data-action="ink" data-part="${part}" data-ink="${k}" style="background:${lineInk[k]}" aria-label="${k}"></button>`).join('')}</div>`
        const kinds = v.kinds.length > 1 ? row('', `<select data-set="cabin">${v.kinds.map((k) => `<option value="${k}" ${k === line.cabin ? 'selected' : ''} ${v.kindM(k) > v.cashM ? 'disabled' : ''}>${esc(CABIN_NAME[k])}${k === line.cabin ? '' : ` ${money(v.kindM(k))}`}</option>`).join('')}</select>`) : ''
        settings = `<div class="set">${row(LINE_CARD.fare, `<button data-action="fare" data-by="-1" ${r.fareM <= 0 ? 'disabled' : ''}>&minus;</button><b>${fareSum(r.fareM * v.per)}</b><button data-action="fare" data-by="1">+</button><em class="${bad ? 'bad' : ''}">${esc(tells)}</em>`)}` +
          row(LINE_CARD.cabins, `<button data-action="cabins" data-by="-1" ${line.cabins <= 1 ? 'disabled' : ''}>&minus;</button><b>${line.cabins}</b><button data-action="cabins" data-by="1" ${line.cabins >= v.cabinsMost || v.cabinM > v.cashM ? 'disabled' : ''}>+</button><em>${line.cabins < v.cabinsMost && v.cabinM > 0 ? money(v.cabinM) + ' more' : ''}</em>`) + kinds +
          `<span>${esc(LINE_CARD.partCabins)}</span>${inks('cabins')}<span>${esc(LINE_CARD.partTowers)}</span>${inks('towers')}<span>${esc(LINE_CARD.partLamps)}</span>${inks('lamps')}` +
          row(LINE_CARD.tune, `<select data-set="tune">${LINE_TUNES.map((t) => `<option value="${t}" ${t === line.tune ? 'selected' : ''}>${esc(TUNE_NAME[t])}</option>`).join('')}</select>`) + '</div>' +
          (v.theme ? `<div class="do"><button data-action="theme" class="${v.theme.on ? 'on' : 'wanted'}">${esc(v.theme.label)}</button></div>` : '') +
          `<div class="do">${v.backM !== null ? `<button data-action="back">${esc(LINE_CARD.back)} ${v.backM < 0 ? '−' : '+'}${money(Math.abs(v.backM))}</button>` : ''}${v.sellM === null ? '' : `<button data-action="sell" class="${sure ? 'sure' : ''}">${esc(sure ? LINE_CARD.sure : LINE_CARD.sell)} +${money(v.sellM)}</button>`}</div>` +
          `<div class="dim">${line.open ? esc(LINE_CARD.best(Math.max(line.best, r.view))) + '.' : ''} ${v.carries ? esc(v.carries) + '.' : ''}</div>`
      }
      set(paper, stripSvg(r, v.says, v.riding) + nums + said + does + tower + onward + drag + settings)
      const h = el.offsetHeight
      el.style.top = `${Math.round(Math.max(8, Math.min(topRoom, innerHeight - h - 8)))}px`
      glass.style.top = `${live.offsetTop + 2}px`
    },
    pop(text, worth, at) {
      if (el.hidden || el.classList.contains('flat')) return
      const p = Object.assign(document.createElement('div'), { className: `pop${worth < 0 ? ' bad' : ''}` })
      p.innerHTML = `${markPicture(worth >= 0)}<span>${esc(text)}</span><em>${worth >= 0 ? '+' : '−'}${Math.abs(worth).toFixed(1)}</em>`
      glass.append(p)
      const w = p.offsetWidth
      p.style.left = `${Math.min(300 - w - 8, Math.max(6, at.x * 300 - w / 2)).toFixed(0)}px`
      p.style.top = `${Math.min(140, Math.max(24, at.y * 172 - 14)).toFixed(0)}px`
      p.addEventListener('animationend', () => p.remove())
      setTimeout(() => p.remove(), 4000)
    },
    dispose() {
      panel.dispose()
      style.remove()
    },
  }
}
