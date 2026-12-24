import { isStopped } from '../front/stopped.ts'

/**
 * Clicks that do nothing for a moment, and are heard to: while `holds` nothing on the page can be pressed, and one that was on its
 * way neither buys, builds nor stops the clock (isle-4b, 2026-12-23: three of his, gone without a sound).
 * Not under the title or another page of the front: a game left while an animal was out opens with its alarm up, and "Go on" is a click like any other.
 */
export function dullClicks(holds: () => boolean, sound: () => void): () => void {
  const eat = (e: Event): void => {
    if (isStopped() || !holds()) return
    e.stopImmediatePropagation()
    e.preventDefault()
    if (e.type === 'pointerdown') sound()
  }
  const kinds = ['pointerdown', 'pointerup', 'click', 'dblclick', 'contextmenu'] as const
  for (const kind of kinds) window.addEventListener(kind, eat, { capture: true })
  return () => { for (const kind of kinds) window.removeEventListener(kind, eat, { capture: true }) }
}
