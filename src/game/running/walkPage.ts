/**
 * The page while his animals go round on the town's last day (walkShow.ts, R382): the panels step aside for the picture, and at its foot stands who
 * goes, in their order; the view goes along the line by itself, from the first of them to the last, until he moves it, and a click on a name goes
 * along with that one. Escape, or its last button, brings the panels back.
 */
import { LAST_DAY_WORDS as T } from '../../core/view/lastDayView.ts'
import { stepFor } from '../../gfx/rigs/iso.ts'
import { createPanel, esc } from '../builder/panels.ts'
import type { WalkerAt } from './walkShow.ts'

const ASIDE = ['.fb-pal', '.run-money', '.run-ask', '.run-post', '.run-offer', '.run-came', '.dp-advisor', '.run-float', '.run-thought', '.fb-card', '.fb-sale', '.fb-marks'] as const
const CSS = `
${ASIDE.map((s) => `.overlay ${s}`).join(',')}{transition:opacity .7s}
${ASIDE.map((s) => `.overlay.walks ${s}`).join(',')}{opacity:0!important;pointer-events:none!important}
${ASIDE.map((s) => `.overlay.walks ${s} *`).join(',')}{pointer-events:none!important}
.run-walk{left:50%;bottom:14px;transform:translateX(-50%);max-width:calc(100% - 40px);width:max-content;box-sizing:border-box;padding:7px 10px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center;z-index:4;animation:run-walk .8s ease-out both}
.run-walk[hidden]{display:none!important}
.run-walk b{font:700 15px Georgia,serif;margin-right:6px}
.run-walk button{padding:3px 10px;min-height:29px;font-size:13.5px}
.run-walk button.name{text-transform:uppercase;font-weight:800}
.run-walk button.in{opacity:.5}
.run-walk button.on{background:var(--gold);border-color:var(--ink)}
.run-walk button.last{margin-left:14px}
.run-walk .ghost{margin-left:8px}
@keyframes run-walk{from{opacity:0;transform:translate(-50%,26px)}to{opacity:1;transform:translateX(-50%)}}
`

export interface WalkPageHost {
  /** The view goes along with a place on the ground, `step` near as it sets out; null: it stays where it is. */
  along(at: { readonly x: number; readonly z: number } | null, step: number): void
  /** It still does: he has not moved the view himself. */
  goesAlong(): boolean
  pause(): void
  click(): void
}
export interface WalkPage {
  /** `walkers`: who goes round now, or none; `focus`: the place of the line the view goes along with by itself; `free`: he has nothing in his hand. */
  frame(walkers: readonly WalkerAt[], focus: { readonly x: number; readonly z: number; readonly half: number } | null, paused: boolean, free: boolean): void
  /** It has the page: nothing else is asked or said meanwhile. */
  shows(): boolean
  /** Escape: true when it was for this. */
  puts(): boolean
  readonly el: HTMLElement
  dispose(): void
}

/** Half the height in metres of the view that goes along with one of them. */
const ONE = 36

export function createWalkPage(overlay: HTMLElement, host: WalkPageHost): WalkPage {
  const style = document.createElement('style')
  style.textContent = CSS
  overlay.append(style)
  /** Whom the view goes along with: the line, one of them by its pen, or nobody. */
  let on: 'line' | number | null = 'line', set = false, away = false, shown = false
  const panel = createPanel(overlay, 'run-walk', (action, data) => {
    if (action === 'pause') return host.pause()
    host.click()
    if (action === 'back') { away = true; return }
    on = action === 'line' ? 'line' : Number(data.id)
    set = false
  })
  panel.el.hidden = true
  const leave = (): void => { if (shown) { shown = false; host.along(null, 0); overlay.classList.remove('walks') } panel.el.hidden = true }
  return {
    el: panel.el,
    shows: () => shown,
    puts() { if (!shown) return false; away = true; return true },
    frame(walkers, focus, paused, free) {
      if (!walkers.length) { on = 'line'; set = away = false; return leave() }
      if (away || !free) return leave()
      shown = true
      overlay.classList.add('walks')
      panel.el.hidden = false
      // His own hand on the view: it stays with him.
      if (set && on !== null && !host.goesAlong()) on = null
      const one = typeof on === 'number' ? walkers.find((w) => w.pen === on) : undefined, at = one ?? (on === 'line' ? focus : null)
      if (at) { host.along(at, stepFor(one ? ONE : focus!.half)); set = true }
      panel.set(`<b>${esc(T.walks)}</b><button data-action="line" class="${on === 'line' ? 'on' : ''}">${esc(T.along)}</button>`
        + walkers.map((w, i) => `<button data-action="one" data-id="${w.pen}" class="name ${w.pen === on ? 'on' : ''} ${w.is === 'in' ? 'in' : ''} ${w.last && i > 1 ? 'last' : ''}">${esc(w.name)}</button>`).join('')
        + `<button data-action="pause" class="ghost" aria-label="${esc(paused ? T.goOn : T.pause)}">${paused ? '&#9654;' : '&#10073;&#10073;'}</button><button data-action="back" class="ghost">${esc(T.panels)}</button>`)
    },
    dispose() { leave(); panel.dispose(); style.remove() },
  }
}
