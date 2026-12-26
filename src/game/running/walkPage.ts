/**
 * The page while his animals go round on the town's last day (walkShow.ts, R382): the panels step aside for the picture, and at its foot stands who
 * goes, in their order, while the mouse moves; the view goes along the line by itself, from the first of them to the last, until he moves it, and a
 * click on a name goes along with that one. When the photograph has been taken it is held up for a while, and the panels come back with the morning.
 * Escape, or its last button, brings them back at once.
 */
import { LAST_DAY_WORDS as T } from '../../core/view/lastDayView.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import { stepFor } from '../../gfx/rigs/iso.ts'
import type { Keepsake } from '../app/gameSave.ts'
import { createPanel, esc } from '../builder/panels.ts'
import type { WalkerAt } from './walkShow.ts'

const ASIDE = ['.fb-pal', '.run-money', '.run-ask', '.run-post', '.run-offer', '.run-came', '.dp-advisor', '.run-float', '.run-thought', '.fb-card', '.fb-sale', '.fb-marks'] as const
const CSS = `
${ASIDE.map((s) => `.overlay ${s}`).join(',')}{transition:opacity .7s}
${ASIDE.map((s) => `.overlay.walks ${s}`).join(',')}{opacity:0!important;pointer-events:none!important}
${ASIDE.map((s) => `.overlay.walks ${s} *`).join(',')}{pointer-events:none!important}
.run-walk{left:50%;bottom:14px;transform:translateX(-50%);max-width:calc(100% - 40px);width:max-content;box-sizing:border-box;padding:7px 10px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center;z-index:4;animation:run-walk .8s ease-out backwards}
.run-walk{transition:opacity .9s}
.run-walk.still:not(:focus-within){opacity:0}
.run-walk[hidden]{display:none!important}
@media (max-width:1500px){.run-walk{max-width:calc(100% - 290px);gap:4px;padding:6px 8px}.run-walk b{display:none}.run-walk button{padding:3px 7px;font-size:12.5px}.run-walk button.last{margin-left:7px}.run-walk .ghost{margin-left:2px}}
.run-taken{position:absolute;inset:0;background:#fffdf2;pointer-events:none;z-index:7;animation:run-taken .7s ease-out both}
@keyframes run-taken{from{opacity:.92}20%{opacity:.75}to{opacity:0}}
.run-print{position:absolute;left:50%;top:46%;width:min(600px,52vw);box-sizing:border-box;padding:12px 12px 14px;background:#fffdf4;color:#123849;border-radius:3px;box-shadow:0 2px 3px #0325,0 18px 50px #0218;pointer-events:none;z-index:6;transform:translate(-50%,-50%) rotate(-1.6deg);animation:run-print 1.1s cubic-bezier(.2,.8,.3,1) both;transition:opacity .9s,translate .9s}
.run-print.goes{opacity:0;translate:0 14px}
.run-print img{display:block;width:100%;aspect-ratio:1.6;object-fit:cover}
.run-print p{margin:10px 4px 0;font:italic 600 16px/1.35 Georgia,serif}
@keyframes run-print{from{opacity:0;transform:translate(-50%,-34%) rotate(2.5deg) scale(.86)}to{opacity:1;transform:translate(-50%,-50%) rotate(-1.6deg)}}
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
  /** `walkers`: who goes round now, or none; `focus`: the place of the line the view goes along with by itself; `free`: he has nothing in his hand; `night`: it is the night after they went round. */
  frame(walkers: readonly WalkerAt[], focus: { readonly x: number; readonly z: number; readonly half: number } | null, paused: boolean, free: boolean, night: boolean, seconds: number): void
  /** The photograph is taken: a flash, and then it is held up. */
  takes(kept: Keepsake): void
  /** It has the page: nothing else is asked or said meanwhile. */
  shows(): boolean
  /** Escape: true when it was for this. */
  puts(): boolean
  readonly el: HTMLElement
  dispose(): void
}

/** Half the height in metres of the view that goes along with one of them. */
const ONE = 28
/** Seconds without a move of the mouse after which the bar is out of the picture. */
const STILL = 4
/** Seconds after the flash at which the photograph is held up, at which it is put away, and is gone. */
const PRINT = { from: 2.8, to: 10.4, gone: 11.3 } as const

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
  /** The photograph as it is taken and held up, the seconds since, and what shows it. */
  let print: { readonly kept: Keepsake; t: number; el: HTMLElement | null; readonly flash: HTMLElement | null } | null = null
  let still = 0
  const onMove = (): void => { still = 0 }
  window.addEventListener('pointermove', onMove, { passive: true })
  const put = (): void => { print?.el?.remove(); print?.flash?.remove(); print = null }
  const holds = (seconds: number): boolean => {
    if (!print) return false
    print.t += seconds
    if (print.t > PRINT.gone) { put(); return false }
    if (print.t > PRINT.from && !print.el) {
      print.flash?.remove()
      print.el = Object.assign(document.createElement('div'), { className: 'run-print', innerHTML: `<img src="${esc(print.kept.url)}" alt=""><p>${esc(print.kept.says)}</p>` })
      overlay.append(print.el)
    }
    print.el?.classList.toggle('goes', print.t > PRINT.to)
    return true
  }
  const leave = (): void => { put(); if (shown) { shown = false; host.along(null, 0); overlay.classList.remove('walks') } panel.el.hidden = true }
  return {
    el: panel.el,
    shows: () => shown,
    puts() { if (!shown) return false; away = true; return true },
    takes(kept) {
      if (!shown) return
      put()
      const flash = COMFORT.flash < 1 ? null : Object.assign(document.createElement('div'), { className: 'run-taken' })
      if (flash) overlay.append(flash)
      print = { kept, t: 0, el: null, flash }
    },
    frame(walkers, focus, paused, free, night, seconds) {
      const held = holds(seconds)
      if (!walkers.length && !held && !night) { on = 'line'; set = away = false; return leave() }
      if (away || !free) return leave()
      shown = true
      overlay.classList.add('walks')
      panel.el.hidden = !walkers.length || held
      still += seconds
      panel.el.classList.toggle('still', still > STILL && !paused)
      if (!walkers.length) return
      // His own hand on the view: it stays with him.
      if (set && on !== null && !host.goesAlong()) on = null
      const one = typeof on === 'number' ? walkers.find((w) => w.pen === on) : undefined, at = one ?? (on === 'line' ? focus : null)
      if (at) { host.along(at, stepFor(one ? ONE : focus!.half)); set = true }
      panel.set(`<b>${esc(T.walks)}</b><button data-action="line" class="${on === 'line' ? 'on' : ''}">${esc(T.along)}</button>`
        + walkers.map((w, i) => `<button data-action="one" data-id="${w.pen}" class="name ${w.pen === on ? 'on' : ''} ${w.is === 'in' ? 'in' : ''} ${w.last && i > 1 ? 'last' : ''}">${esc(w.name)}</button>`).join('')
        + `<button data-action="pause" class="ghost" aria-label="${esc(paused ? T.goOn : T.pause)}">${paused ? '&#9654;' : '&#10073;&#10073;'}</button><button data-action="back" class="ghost">${esc(T.panels)}</button>`)
    },
    dispose() { window.removeEventListener('pointermove', onMove); leave(); panel.dispose(); style.remove() },
  }
}
