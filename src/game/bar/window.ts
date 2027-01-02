/**
 * The one frame of the game's windows (R442): the card of an animal, a ride, a house, the shield. A name to type over, a grip, a key that shuts it; what is more than fits
 * scrolls under that head. It opens beside the thing it speaks of and never over it, and there it stays until it is shut, dragged off, or another thing is clicked. How it
 * looks is look.ts's, by the same values as the bar's own windows.
 */
import type { Rect } from '../builder/boxPlace.ts'
import { words } from '../front/words.ts'
import type { ArticleId } from '../../core/view/handbookIds.ts'
import { askIn } from './ask.ts'
import { ASIDE, BAR_HIGH, NARROW, NEWS_HIGH, TOP, WINDOW, footHigh } from './style.ts'

/** Pixels between a window and its thing, and round the page. */
const GAP = 14, EDGE = 8
/** Seconds after it has opened in which it goes with its thing: the view may still be on its way there. */
const SETTLES = 1.2
/** Half a side of what counts as the thing, where all that is known of it is where it was clicked. */
const ABOUT = 36

/**
 * Where a window of `w` by `h` opens: at the right of `of`, or at its left where the right has no room, its head level with the thing's; with room at neither, on the side
 * that has more. `page`: what is free, the bar left out.
 */
export function besideIt(w: number, h: number, of: Rect, page: Rect): { readonly x: number; readonly y: number } {
  const right = of.right + GAP, left = of.left - GAP - w
  const x = right + w <= page.right ? right : left >= page.left ? left : page.right - of.right > of.left - page.left ? page.right - w : page.left
  return { x: Math.max(page.left, Math.min(page.right - w, x)), y: Math.max(page.top, Math.min(page.bottom - h, of.top)) }
}

/** Pixels a box has over what stands on the ground there, however near the view is. */
export const HEADROOM = 40
/** The box round points of the page, with room over it for what stands there: a sign, an animal, a roof. */
export function boxOf(points: readonly { readonly x: number; readonly y: number }[], over = HEADROOM): Rect | null {
  if (!points.length) return null
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y)
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys) - over, bottom: Math.max(...ys) }
}
interface Spot { readonly x: number; readonly y: number }
const inside = (p: Spot, b: Rect): boolean => p.x >= b.left && p.x <= b.right && p.y >= b.top && p.y <= b.bottom
/**
 * A window that stands on the bar keeps its head where it is while the pointer is over it, and over the ground it has just left: the Threat window grew shorter as the last fence was bought, its head came down
 * after it, and the press on its "?" was the land's (player a of 2026-12-30). `at`: where its head stands now, or null: as the bar has it. `foot`: how far down it may reach.
 */
export function createHold(): { at(pointer: Spot, box: Rect, foot: number): number | null; letGo(): void } {
  let had: Rect | null = null
  return {
    at(pointer, box, foot) {
      if (!inside(pointer, box) && !(had && inside(pointer, had))) return (had = null)
      const top = Math.min(had?.top ?? box.top, foot - (box.bottom - box.top))
      had = { left: box.left, right: box.right, top, bottom: Math.max(had?.bottom ?? 0, top + box.bottom - box.top) }
      return top
    },
    letGo() { had = null },
  }
}
/**
 * Whether the page holds the bar's window back: while something else has it (his own animal, a ride of his own, the first seconds of the morning), what stood open is not drawn. But whoever presses for a window gets it at once
 * (three newcomers' first press in the morning after was a dark button and nothing, 2027-01-02).
 */
export function createHeldBack(): { /** Each frame: something else has the page. */ page(taken: boolean): void; /** He has pressed for one himself. */ asks(): void; holds(): boolean } {
  let taken = false, asked = false
  return {
    page(yes) { if (!yes) asked = false; taken = yes },
    asks() { asked = true },
    holds: () => taken && !asked,
  }
}
export interface WindowPlace {
  /**
   * Each frame it is open. `key`: what it is about; another key is another window. `of`: the thing's box on the page, or null where only the click that opened it says where
   * it is. `over`: it is a reading of the bar's, and the window stands on the bar over it.
   */
  at(key: string, of: Rect | null, seconds: number, over?: boolean): void
  /** It was shut: the next opens anew. */
  shut(): void
  dispose(): void
}

/**
 * Makes `el` a window: its head is `head`, a selector in it. `whole`: under the head there are loose rows, and all of it scrolls; else it has a paper of its own that does.
 * `article`: what the "?" in its head opens of the handbook, or how it is known now; none, no "?".
 */
export function windowPlace(el: HTMLElement, head: string, whole = false, article: ArticleId | (() => ArticleId | null) | null = null): WindowPlace {
  el.dataset.win = whole ? 'whole' : ''
  const hold = createHold()
  let key: string | null = null, age = 0, taken = false, x = 0, y = 0, from: Rect | null = null, rested = { x: -1, y: -1 }
  const pointer = { x: -1, y: -1 }
  const onPointer = (e: PointerEvent): void => { pointer.x = e.clientX; pointer.y = e.clientY }
  for (const kind of ['pointermove', 'pointerdown'] as const) window.addEventListener(kind, onPointer, { capture: true })
  const stand = (): void => {
    const left = `${Math.round(x / words())}px`, top = `${Math.round(y / words())}px`
    if (el.style.left !== left) el.style.left = left
    if (el.style.top !== top) el.style.top = top
  }
  const onHead = (e: PointerEvent): void => {
    const t = e.target instanceof Element ? e.target : null
    if (e.button !== 0 || !t?.closest(head) || t.closest('button,input')) return
    const b = el.getBoundingClientRect(), dx = e.clientX - b.left, dy = e.clientY - b.top
    const go = (m: PointerEvent): void => {
      taken = true
      x = Math.max(0, Math.min(innerWidth - b.width, m.clientX - dx))
      y = Math.max(0, Math.min(innerHeight - (BAR_HIGH + 36) * words(), m.clientY - dy))
      stand()
    }
    window.addEventListener('pointermove', go)
    window.addEventListener('pointerup', () => window.removeEventListener('pointermove', go), { once: true })
  }
  el.addEventListener('pointerdown', onHead)
  return {
    at(now, of, seconds, over = false) {
      if (key !== now) {
        key = now
        hold.letGo()
        age = 0
        taken = false
        rested = { ...pointer }
        from = pointer.x < 0 ? null : { left: pointer.x - ABOUT, right: pointer.x + ABOUT, top: pointer.y - ABOUT, bottom: pointer.y + ABOUT }
      } else age += seconds
      // Under his pointer it stands still, once he has moved that: opened from a list it came up where the list had been, and stayed there over its own thing (2026-12-29).
      const b = el.getBoundingClientRect(), under = Math.hypot(pointer.x - rested.x, pointer.y - rested.y) > 3 && pointer.x >= b.left && pointer.x <= b.right && pointer.y >= b.top && pointer.y <= b.bottom
      if (!taken && over && of) {
        x = Math.max(EDGE, Math.min(innerWidth - EDGE - b.width, (of.left + of.right - b.width) / 2))
        const foot = innerHeight - footHigh() - 11 * words(), moved = Math.hypot(pointer.x - rested.x, pointer.y - rested.y) > 3
        y = (moved ? hold.at(pointer, b, foot) : null) ?? foot - b.height
      } else if (!taken && (age === 0 || (age < SETTLES && !under))) {
        const k = words(), page = { left: EDGE + ASIDE.wide * k, top: TOP, right: innerWidth - EDGE, bottom: innerHeight - footHigh() - EDGE * k }, thing = of ?? from ?? { left: page.right, right: page.right, top: page.top, bottom: page.top }
        // With room for all of its height, however much it says now: it grows downward and never has to move.
        const to = besideIt(b.width, Math.min(Math.max(b.height, WINDOW.high * k), page.bottom - page.top), thing, page)
        x = to.x
        y = to.y
      }
      stand()
      askIn(el.querySelector(head), typeof article === 'function' ? article() : article)
    },
    shut() { key = null },
    dispose() {
      for (const kind of ['pointermove', 'pointerdown'] as const) window.removeEventListener(kind, onPointer, { capture: true })
      el.removeEventListener('pointerdown', onHead)
    },
  }
}

/** Makes `el` a page of the game's in the same frame: its size and its place are its own (style.ts pageHigh). */
export const pageFrame = (el: HTMLElement): void => { el.dataset.win = 'page' }

const HEAD = ':is(.top,.head,.h)'
/** The buttons of a window that stand out: what he is asked to press, or has chosen. */
export const STANDS_OUT = '.on,.sure,.yes,.buy,.go,.open'
/** The head's key that shuts is its last; the grip stands before it. */
export const WINDOW_CSS = `
.with-bar .dp-panel,.with-bar .ar,.with-bar .breed{--stock:var(--b-paper);--ink:var(--b-ink);--sea:var(--b-dim);--gold:var(--b-act-on);--alert:var(--b-down);--bad:var(--b-low);--good:var(--b-good);--leaf:var(--b-good);--paving:var(--b-sunk);--rule:var(--b-rule);--dim:var(--b-dim)}
[data-win]{--b-foot:${BAR_HIGH}px}
/* With the news on the bar its foot is higher by that. It stood in style.ts, which this comes after: so it never held, and the alarm lay over Move and Sell (2026-12-29). */
@container page (max-width:${NARROW}px){[data-win]{--b-foot:${BAR_HIGH + NEWS_HIGH}px}}
[data-win]:not([data-win=page]){width:${WINDOW.wide}px!important;max-height:min(${WINDOW.high}px,calc(100cqh - var(--b-foot) - 16px))!important;padding:0!important;gap:0!important;display:flex;flex-direction:column;overflow:hidden!important}
/* Of an animal that somebody asks for the card has his row more: as much higher, or "Sell" under it was cut in half. */
.run-animal[data-win]:has([data-b="send"]){max-height:min(${WINDOW.high + 38}px,calc(100cqh - var(--b-foot) - 16px))!important}
[data-win]{position:absolute;box-sizing:border-box;border:0!important;border-radius:var(--b-round)!important;box-shadow:var(--b-shade)!important;background:var(--b-paper);color:var(--b-ink);font:500 var(--b-size)/1.3 var(--b-type)!important;z-index:4;animation:b-opens var(--b-comes)}
[data-win][hidden]{display:none!important}
[data-win] ${HEAD}{flex:none;display:flex;align-items:center;gap:9px;box-sizing:border-box;height:36px;padding:0 0 0 10px;background:var(--b-head);color:var(--b-head-ink);cursor:grab;touch-action:none}
[data-win] ${HEAD}:active{cursor:grabbing}
[data-win] ${HEAD} :is(svg,.ic){width:26px;height:24px;flex:none}
[data-win] ${HEAD} :is(b,span,input){flex:none!important;max-width:200px;margin:0;padding:0;font:700 var(--b-title)/1.2 var(--b-type)!important;color:inherit;text-transform:none!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[data-win] ${HEAD} input{width:9em;field-sizing:content;min-width:2em;height:26px;border:0;border-bottom:1.5px dashed transparent;border-radius:0;background:none;outline:0;cursor:text}
[data-win] ${HEAD} input:hover,[data-win] ${HEAD} input:focus{border-bottom-color:currentColor}
[data-win] ${HEAD}::after{content:"";order:1;flex:1;height:10px;background:var(--b-hold)}
[data-win] ${HEAD}>button:last-child{order:2;flex:none;width:36px;height:36px;padding:0;border:0;background:none;box-shadow:none;color:inherit;font-size:16px}
[data-win] ${HEAD}>button:last-child:hover{background:var(--b-head-over)}
[data-win] button:not(${HEAD} button,.ink,.coat,.glass,.leaves button){min-height:30px;padding:4px 10px;border:0;border-radius:var(--b-round-key);background:var(--b-act);color:var(--b-act-ink);box-shadow:var(--b-act-edge);font:600 var(--b-size)/1.2 var(--b-type);cursor:pointer}
[data-win] button:not(${HEAD} button,.ink,.coat,.glass,.leaves button,${STANDS_OUT}):hover:not(:disabled){background:var(--b-act-over)}
[data-win] button:is(${STANDS_OUT}):not(${HEAD} button,.ink,.coat,.glass,.leaves button){background:var(--b-act-on);color:var(--b-act-on-ink);box-shadow:var(--b-act-on-edge);animation:none}
[data-win] button:is(${STANDS_OUT}):not(:disabled,[aria-disabled=true]):hover{filter:brightness(1.12)}
[data-win] button:is(:disabled,[aria-disabled=true]){opacity:.5;cursor:default}
/* A price that is found anew in its place is as wide as the one before: the buttons beside it went two pixels aside. */
[data-win]:is(.run-animal,.card,.fb-card),[data-win]:is(.run-animal,.card,.fb-card) button{font-variant-numeric:tabular-nums!important}
[data-win=whole]:not([data-win=page]){overflow:hidden auto!important;scrollbar-width:thin;padding:0 10px 10px!important;gap:7px!important}
[data-win=whole]>*{flex-shrink:0}[data-win=whole]>p{margin:0}
[data-win=whole]>${HEAD}{position:sticky;top:0;z-index:2;margin:0 -10px}
/* A page stands in the middle by a transform of its own, which nothing may move. */
[data-win=page]{padding-top:0!important;animation:none}[data-win=page]>${HEAD}{margin:0 calc(var(--b-side,12px)*-1) 2px;cursor:default}
/* What it does, and what it costs at the right; the sentence to it is on the pointer. */
[data-win] .do{display:grid;grid-template-columns:1fr 1fr;gap:6px}
[data-win] .do>button{display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left}
[data-win] .do :is(.wide,.open:only-child){grid-column:1/-1}[data-win] .do>button.open{justify-content:center;text-align:center}
[data-win] .pr{margin-left:auto;font-weight:500;white-space:nowrap;opacity:.8}
[data-win] :is(.dim,small){color:var(--b-dim)}
[data-win] button :is(.dim,small){color:inherit;opacity:.8}
`
