/**
 * The page while his animals go round on the town's last day (walkShow.ts, R382): the panels step aside for the picture, and at its foot stands who
 * goes, in their order, while the mouse moves; the view goes along the line by itself, from the first of them to the last, until he moves it, and a
 * click on a name goes along with that one until it is in the tent. What comes after the walk is for everybody: then the view is the evening's again. When the photograph has been taken it is held up for a while, and the panels come back with the morning.
 * Escape, or its last button, brings them back at once.
 */
import { LAST_DAY_WORDS as T } from '../../core/view/lastDayView.ts'
import { COMFORT } from '../../core/view/comfort.ts'
import { stepFor } from '../../gfx/rigs/iso.ts'
import type { Keepsake } from '../app/gameSave.ts'
import { createPanel, esc } from '../builder/panels.ts'
import type { WalkerAt } from './walkShow.ts'
import type { Part } from './walkTime.ts'

const ASIDE = ['.fb-pal', '.run-money', '.run-ask', '.run-post', '.run-offer', '.run-came', '.dp-advisor', '.run-float', '.run-thought', '.fb-card', '.fb-sale', '.fb-marks', '.ar .p', '.ar .chips', '.ar .say', '.ar .tip', '.run-animal', '.run-ride', '.run-piece', '.breed'] as const
const CSS = `
${ASIDE.map((s) => `.overlay ${s}`).join(',')}{transition:opacity .7s}
${ASIDE.map((s) => `.overlay.walks ${s}`).join(',')}{opacity:0!important;pointer-events:none!important}
${ASIDE.map((s) => `.overlay.walks ${s} *`).join(',')}{pointer-events:none!important}
.run-walk{left:50%;bottom:14px;transform:translateX(-50%);max-width:calc(100% - 40px);width:max-content;box-sizing:border-box;padding:7px 10px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center;z-index:4;animation:run-walk .8s ease-out backwards}
.run-walk{transition:opacity .9s}
.run-walk.still:not(:focus-within){opacity:0}
.run-walk[hidden]{display:none!important}
html.run-still *{cursor:none!important}
.corner{transition:opacity .9s}
html.run-still .corner{opacity:0}
@media (max-width:1500px){.run-walk{max-width:calc(100% - 250px);gap:3px;padding:6px 7px}.run-walk b{display:none}.run-walk button{padding:3px 6px;font-size:12px}.run-walk button.last{margin-left:6px}.run-walk .ghost{margin-left:2px}}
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
  /** What the evening is called on its bar; the town's last day where nothing is said. */
  title?(): string
  pause(): void
  click(): void
}
export interface WalkPage {
  /** `walkers`: who goes round now, or none; `focus`: the place of the line the view goes along with by itself; `free`: he has nothing in his hand; `night`: it is the night after they went round; `after`: which part of what comes after the walk it is, and the last ride's name. */
  frame(walkers: readonly WalkerAt[], focus: { readonly x: number; readonly z: number; readonly half: number } | null, paused: boolean, free: boolean, night: boolean, seconds: number, after: { readonly part: Part; readonly ride: string | null } | null): void
  /** The camera's flash; and, taken in the frame after it, the photograph, which is held up in a while. (To take it holds the page up a fifth of a second: under the flash nobody sees that.) */
  flashes(): void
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

/**
 * With whom the view goes now. Whoever goes along with one of them is not left without the rest (day-5, 2026-12-26: "Not seen: the 'last ride' I paid
 * $4M for; following Moth I never noticed it"): when it is in the tent, and when the sky, the last ride and the end begin (`begins`), the view is the
 * evening's again. Where he has moved it himself (null) it stays his.
 */
export const goesWith = (on: 'line' | number | null, walkers: readonly Pick<WalkerAt, 'pen' | 'is'>[], begins: Part | null): 'line' | number | null =>
  typeof on === 'number' && ((begins !== null && begins !== 'stands') || walkers.find((w) => w.pen === on)?.is === 'in') ? 'line' : on

/** The one the view goes along with, once it is out of the tent; until then there is nothing of it to see, and the view is the evening's (seen 2026-12-26: whoever clicked the last one's name at the start looked at empty grass for half a minute). */
export const seenNow = <W extends Pick<WalkerAt, 'pen' | 'is'>>(on: 'line' | number | null, walkers: readonly W[]): W | undefined => walkers.find((w) => w.pen === on && w.is !== 'waits')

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
  let print: { readonly kept: Keepsake; t: number; el: HTMLElement | null } | null = null, flash: HTMLElement | null = null
  let still = 0, was: Part | null = null
  /** Nobody moves the mouse: the bar is out of the picture, and so is the mouse. */
  const calm = (is: boolean): void => { panel.el.classList.toggle('still', is); document.documentElement.classList.toggle('run-still', is) }
  const onMove = (): void => { if (still > STILL) calm(false); still = 0 }
  window.addEventListener('pointermove', onMove, { passive: true })
  const put = (): void => { print?.el?.remove(); flash?.remove(); print = flash = null }
  const holds = (seconds: number): boolean => {
    if (!print) return false
    print.t += seconds
    if (print.t > PRINT.gone) { put(); return false }
    if (print.t > PRINT.from && !print.el) {
      flash?.remove()
      print.el = Object.assign(document.createElement('div'), { className: 'run-print', innerHTML: `<img src="${esc(print.kept.url)}" alt=""><p>${esc(print.kept.says)}</p>` })
      overlay.append(print.el)
    }
    print.el?.classList.toggle('goes', print.t > PRINT.to)
    return true
  }
  const leave = (): void => { put(); calm(false); if (shown) { shown = false; host.along(null, 0); overlay.classList.remove('walks') } panel.el.hidden = true }
  return {
    el: panel.el,
    shows: () => shown,
    puts() { if (!shown) return false; away = true; return true },
    flashes() {
      put()
      if (!shown || COMFORT.flash < 1) return
      flash = Object.assign(document.createElement('div'), { className: 'run-taken' })
      overlay.append(flash)
    },
    takes(kept) { if (shown) print = { kept, t: 0, el: null } },
    frame(walkers, focus, paused, free, night, seconds, after) {
      const held = holds(seconds)
      if (!walkers.length && !held && !night) { on = 'line'; set = away = false; return leave() }
      if (away || !free) return leave()
      shown = true
      overlay.classList.add('walks')
      panel.el.hidden = !walkers.length || held
      still += seconds
      const part = after?.part ?? null, begins = part !== was ? part : null, now = goesWith(on, walkers, begins), rides = part === 'ride' && after!.ride !== null
      was = part
      if (now !== on) { on = now; set = false }
      // The bar says that the last ride runs, and to whoever has moved the view himself as long as it does.
      if (begins === 'ride') still = 0
      calm(still > STILL && !paused && !(rides && on === null))
      if (!walkers.length) return
      // His own hand on the view: it stays with him.
      if (set && on !== null && !host.goesAlong()) on = null
      const one = seenNow(on, walkers), at = one ?? (on === null ? null : focus)
      if (at) { host.along(at, stepFor(one ? ONE : focus!.half)); set = true }
      panel.set(`<b>${esc(host.title?.() ?? T.walks)}</b><button data-action="line" class="${on === 'line' || rides ? 'on' : ''}">${esc(rides ? T.goes(after!.ride!) : T.along)}</button>`
        + walkers.map((w, i) => `<button data-action="one" data-id="${w.pen}" class="name ${w.pen === on ? 'on' : ''} ${w.is === 'in' ? 'in' : ''} ${w.last && i > 1 ? 'last' : ''}">${esc(w.name)}</button>`).join('')
        + `<button data-action="pause" class="ghost" aria-label="${esc(paused ? T.goOn : T.pause)}">${paused ? '&#9654;' : '&#10073;&#10073;'}</button><button data-action="back" class="ghost">${esc(T.panels)}</button>`)
    },
    dispose() { window.removeEventListener('pointermove', onMove); leave(); panel.dispose(); style.remove() },
  }
}
