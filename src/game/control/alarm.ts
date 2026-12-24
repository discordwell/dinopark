/**
 * Between the siren and the chair's turn nothing on the builder's screen can be pressed: a click that was on its way as the alarm
 * came neither buys, builds nor stops the clock, and is heard as a dull one (isle-4b, 2026-12-23: three of his, gone without a sound).
 */
export function dullClicks(alarm: () => boolean, sound: () => void): () => void {
  const eat = (e: Event): void => {
    if (!alarm()) return
    e.stopImmediatePropagation()
    e.preventDefault()
    if (e.type === 'pointerdown') sound()
  }
  const kinds = ['pointerdown', 'pointerup', 'click', 'dblclick', 'contextmenu'] as const
  for (const kind of kinds) window.addEventListener(kind, eat, { capture: true })
  return () => { for (const kind of kinds) window.removeEventListener(kind, eat, { capture: true }) }
}
