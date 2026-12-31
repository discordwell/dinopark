import { isStopped } from '../front/stopped.ts'

/** Pixels round one that is out within which a press means it. */
const ON_IT = 80
/** Whether a press means what is out: the line in the bar, the shield, or the animal where it is on the page. */
export const meansIt = (e: Event, at: readonly { readonly x: number; readonly y: number }[]): boolean =>
  (e.target instanceof Element && e.target.closest('.b-news,.b-shield') !== null) || (e instanceof PointerEvent && at.some((p) => Math.hypot(e.clientX - p.x, e.clientY - p.y) < ON_IT))

/**
 * Clicks that do nothing for a moment, and are heard to: while `holds` nothing on the page can be pressed, and one that was on its
 * way neither buys, builds nor stops the clock (isle-4b, 2026-12-23: three of his, gone without a sound). But a press on what is out `brings` the control screen at once: two players pressed the line, the shield and
 * the animal, and were refused without a word for two to three seconds (2026-12-30).
 * Not under the title or another page of the front: a game left while an animal was out opens with its alarm up, and "Go on" is a click like any other.
 */
export function dullClicks(holds: () => boolean, sound: () => void, brings: (e: Event) => boolean = () => false): () => void {
  const eat = (e: Event): void => {
    if (isStopped() || !holds()) return
    e.stopImmediatePropagation()
    e.preventDefault()
    if (e.type === 'pointerdown' && !brings(e)) sound()
  }
  const kinds = ['pointerdown', 'pointerup', 'click', 'dblclick', 'contextmenu'] as const
  for (const kind of kinds) window.addEventListener(kind, eat, { capture: true })
  return () => { for (const kind of kinds) window.removeEventListener(kind, eat, { capture: true }) }
}
