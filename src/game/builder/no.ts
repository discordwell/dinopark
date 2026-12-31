/**
 * The one way the game says no by day (R380): whatever was pressed and did nothing, why, and what would do instead, beside the thing that
 * was pressed. "A refusing noise both times and no word why" had a player near to closing the game (day-4, 2026-12-26).
 *
 * A button that can do nothing now is grey and is no longer `disabled`, which the browser keeps to itself: it carries its reason (`cannot`,
 * `unpaid`), is said while it is pointed at, and answers a press with it.
 */
import { px, tall, wide } from '../front/words.ts'
import { HAS, NAME_FULL, shortOf, type Purse } from '../../core/view/noWords.ts'
import { isOver } from './fullName.ts'
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { SURE_MS, sameStand } from '../running/twice.ts'
import { esc, money } from './panels.ts'

/** On a button that can do nothing now: why. */
export const cannot = (why: string): string => `aria-disabled="true" data-no="${esc(why)}"`
/**
 * On one there is no money for yet: how much is missing is worked out as it is read, and what he has stands on it, under its price (the fifth jobs, 2026-12-30: "The same everywhere", as the land's list has it:
 * "Plots $25M, you have $11.1M"). "Walk all round +1 $10.8M" was gray with $0.1M in hand, and nothing said why. `small`: a sign of one letter, whose price stands beside it.
 */
export const unpaid = (priceM: number, small = false): string => `aria-disabled="true" data-needs="${priceM}"${small ? ' data-small' : ''}`
/** The same on what can be taken up all the same, to be looked at: a tile of a list. */
export const dear = (priceM: number, cashM: number): string => (priceM > cashM + 1e-9 ? 'data-dear' : '')
const GREY = '[data-no],[data-needs]'

const CSS = `
.overlay [data-no],.overlay [data-needs]{opacity:.45;cursor:default}
.overlay button[data-no],.overlay button[data-needs]{background:none}
.overlay [data-needs]:not([data-small]){opacity:1;color:#1238498c}.overlay button[data-needs]:not([data-small],.tile,.dp-tile,.b-tile){flex-wrap:wrap}.overlay [data-needs]:not([data-small]) :is(svg,.ic){opacity:.45}
.overlay [data-needs]:not([data-small])::after,.overlay [data-dear]::after{content:var(--purse);display:block;flex:0 0 100%;font:600 12px/1.2 var(--b-type,system-ui);color:var(--b-low,#b3261e);text-align:inherit;white-space:nowrap}
.overlay :is(.tile,.dp-tile,.b-tile)::after{flex:none!important}
.dp-no{position:absolute;left:0;top:0;z-index:60;max-width:250px;box-sizing:border-box;background:var(--b-paper,#fdfcf7);color:var(--b-ink,#13272f);border-left:5px solid var(--b-low,#d92b1c);border-radius:var(--b-round,0);padding:7px 12px;font:600 14.5px/1.3 var(--b-type,Barlow,system-ui,sans-serif);box-shadow:var(--b-shade-near,0 0 0 1px #13272f73,0 3px 0 #0c242842);pointer-events:none}
.dp-no[hidden]{display:none}
.dp-no::after{content:'';position:absolute;border:7px solid transparent}
.dp-no.right::after{left:-14px;top:var(--tail);border-right-color:#c0341f}
.dp-no.left::after{right:-14px;top:var(--tail);border-left-color:#c0341f}
`

export interface No {
  /** Said beside what was pressed last, with the sound of a no. */
  say(why: string): void
  /** Asks beside what was pressed, once: true at the second press of the same thing, with nothing else pressed between; `soon`: however soon that comes, if the button has not moved (twice.ts). */
  ask(key: string, text: string, soon?: boolean): boolean
  /** The reason of the grey button that is pointed at, or null. */
  pointed(): string | null
  /** The pointer on the page. */
  at(): { readonly x: number; readonly y: number }
  /** `seconds` of the page: it stands long enough to be read, or until the next press. */
  frame(seconds: number): void
  dispose(): void
}

interface Box { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number }
/** What stands beside the pointer about the thing in his hand: "Needs at least 14 squares." lay over the count of them (2026-12-29). */
const HINTS = '.run-hand, .ar .tip'
/** Pixels between it and what it is about, and the least it stands off the window's edge. */
const GAP = 12, EDGE = 8

export function createNo(host: { readonly overlay: HTMLElement; readonly purse: () => Purse; readonly sound: () => void }): No {
  const style = document.createElement('style')
  style.textContent = CSS
  const el = Object.assign(document.createElement('div'), { className: 'dp-no', hidden: true })
  el.setAttribute('role', 'alert')
  host.overlay.append(style, el)
  let left = 0, has = ''
  /** Said beside his hand as he pressed: it stands where he pressed once the hand has gone on and says something else. A click for a bend was refused, and he had moved on before he read why (player d, 2026-12-30). */
  let after_: { readonly why: string; till: number } | null = null
  const pointer = { x: innerWidth / 2, y: innerHeight / 2 }
  /** What was pressed last: the button's place, and that of the card or the list it is on, or a point of the ground. Kept as they were: a card may be written anew by the press. */
  let at: { readonly on: Box; readonly panel: Box } | null = null
  let asked: { readonly key: string; readonly since: number; readonly on: Box } | null = null
  const within = (b: Box, x: number, y: number): boolean => x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 2 && y <= b.bottom + 2
  const boxOf = (e: Element): Box => { const { left, top, right, bottom } = e.getBoundingClientRect(); return { left, top, right, bottom } }
  const pressed = (on: Element | null, x: number, y: number): void => {
    const button = on?.closest('button,select,input,[data-action]') ?? null
    if (!button || !host.overlay.contains(button)) { at = { on: { left: x, top: y, right: x, bottom: y }, panel: { left: x, top: y, right: x, bottom: y } }; return }
    let panel: Element = button
    for (let p = button.parentElement; p && p !== host.overlay; p = p.parentElement) { const b = p.getBoundingClientRect(); if (b.width > 0 && b.width < innerWidth / 2) panel = p }
    at = { on: boxOf(button), panel: boxOf(panel) }
  }
  const whyOf = (e: Element | null): string | null => {
    const grey = e?.closest<HTMLElement>(GREY)
    if (!grey) return null
    return grey.dataset.needs === undefined ? grey.dataset.no! : shortOf(Number(grey.dataset.needs), host.purse())
  }
  const onDown = (e: PointerEvent): void => { el.hidden = true; after_ = null; if (asked && !within(asked.on, e.clientX, e.clientY)) asked = null; pressed(e.target instanceof Element ? e.target : null, e.clientX, e.clientY) }
  const onMove = (e: PointerEvent): void => { pointer.x = e.clientX; pointer.y = e.clientY }
  /** A key is pressed at the box it is typed in, or where the pointer is. */
  const onKey = (e: KeyboardEvent): void => {
    const on = document.activeElement, box = on instanceof HTMLInputElement ? on : null
    pressed(box, pointer.x, pointer.y)
    if (box && host.overlay.contains(box) && isOver(box, e, (box.selectionEnd ?? 0) - (box.selectionStart ?? 0))) no.say(NAME_FULL(box.maxLength))
  }
  const onClick = (e: MouseEvent): void => {
    const why = e.target instanceof Element && host.overlay.contains(e.target) ? whyOf(e.target) : null
    if (why === null) return
    e.stopImmediatePropagation()
    e.preventDefault()
    no.say(why)
  }
  window.addEventListener('pointerdown', onDown, { capture: true })
  window.addEventListener('pointermove', onMove, { capture: true })
  window.addEventListener('keydown', onKey, { capture: true })
  window.addEventListener('click', onClick, { capture: true })
  const hints = (): readonly HTMLElement[] => [...host.overlay.querySelectorAll<HTMLElement>(HINTS)].filter((e) => !e.hidden && e.offsetWidth > 0)
  const hinted = (why: string): boolean => hints().some((e) => e.textContent.includes(why.replace(/\.$/, '')))
  const meets = (a: Box, b: Box): boolean => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
  const show = (why: string): void => {
    if (el.textContent !== why) el.textContent = why
    el.hidden = false
    left = Math.max(FB_VIEW.reactSeconds, why.length / FB_VIEW.readCharsPerSecond)
    const { on, panel } = at ?? { on: { left: innerWidth / 2, top: innerHeight / 2, right: innerWidth / 2, bottom: innerHeight / 2 }, panel: { left: innerWidth / 2, top: 0, right: innerWidth / 2, bottom: 0 } }
    const w = wide(el), h = tall(el), middle = (on.top + on.bottom) / 2, level = Math.min(innerHeight - EDGE - h, Math.max(EDGE, middle - h / 2)), taken = hints().map(boxOf)
    const after = panel.right + GAP, before = panel.left - GAP - w, free = (x: number): boolean => !taken.some((b) => meets({ left: x, top: level, right: x + w, bottom: level + h }, b))
    const side = after + w <= innerWidth - EDGE && (free(after) || before < EDGE || !free(before)) ? 'right' : 'left', x = side === 'right' ? after : Math.max(EDGE, before)
    // With the hint on both sides, over it.
    const y = free(x) ? level : Math.max(EDGE, Math.min(...taken.map((b) => b.top)) - GAP - h)
    el.className = `dp-no ${side}`
    el.style.setProperty('--tail', px(Math.min(h - 20, Math.max(4, middle - y - 9))))
    el.style.transform = `translate(${px(x)}, ${px(y)})`
  }
  const no: No = {
    ask(key, text, soon = false) {
      const now = performance.now(), { on } = at ?? { on: { left: 0, top: 0, right: innerWidth, bottom: innerHeight } }
      if (asked?.key === key && (now - asked.since >= SURE_MS || (soon && sameStand(asked.on, on)))) { asked = null; el.hidden = true; return true }
      asked = { key, since: now, on }
      show(text)
      return false
    },
    say(why) {
      host.sound()
      // Said already, in red beside the thing in his hand.
      if (hinted(why)) { after_ = { why, till: FB_VIEW.reactSeconds }; return }
      show(why)
    },
    pointed: () => (el.hidden ? whyOf(host.overlay.querySelector(GREY.split(',').map((g) => `${g}:hover`).join())) : null),
    at: () => pointer,
    frame(seconds) {
      const now = `"${HAS(money(host.purse().cashM))}"`
      if (now !== has) host.overlay.style.setProperty('--purse', (has = now))
      if (after_ && ((after_.till -= seconds) < 0 || !el.hidden)) after_ = null
      if (after_ && !hinted(after_.why)) { show(after_.why); after_ = null }
      if (el.hidden) return
      left -= seconds
      // He has gone on, and what is in his hand has come under it.
      if (left <= 0 || hints().some((e) => meets(boxOf(e), boxOf(el)))) el.hidden = true
    },
    dispose() {
      window.removeEventListener('pointerdown', onDown, { capture: true })
      window.removeEventListener('pointermove', onMove, { capture: true })
      window.removeEventListener('keydown', onKey, { capture: true })
      window.removeEventListener('click', onClick, { capture: true })
      style.remove()
      el.remove()
    },
  }
  return no
}
