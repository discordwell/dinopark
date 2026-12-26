/**
 * What sells, takes down or sends away is not pressed by a click on the spot where the last one was on another button (D68, 2026-12-25): "Take it back"
 * was gone after one click, "Sell" stood wide under a pointer that had not moved, and two more clicks sold a gondola of $13.5M. The cards keep such a
 * button from sliding there; and wherever one does, its click is not for it until the pointer has been somewhere else. It shakes its head.
 */
/** The buttons of every card that take something away, by what they are called on it (`data-action`, `data-a`, `data-do`, `data-b`). */
export const LOSES: ReadonlySet<string> = new Set([
  'sell', 'unfence', 'down', 'out', 'take', 'crate', 'ship', 'tear',
  'sellYoung', 'sellSpare', 'sellCrate', 'sellFlyer', 'guardsGo', 'pullDown', 'clear', 'unmast', 'give', 'crateYoung', 'send',
  'move', 'yes', 'lastDay', 'gone',
])
/** Pixels within which a pointer has not moved to another place: a hand that clicks quickly is never quite still. */
const SPOT = 14

export interface Spots {
  /** The pointer is here now. */
  moved(x: number, y: number): void
  /** A click on a button, by what it is called and which one it is: whether it is meant for it. */
  meant(what: string, which: string, x: number, y: number): boolean
}
export function createSpots(): Spots {
  /** The button pressed last, and where, until the pointer has left the place. */
  let last: { readonly which: string; readonly x: number; readonly y: number } | null = null
  const moved = (x: number, y: number): void => { if (last && Math.hypot(x - last.x, y - last.y) > SPOT) last = null }
  return {
    moved,
    meant(what, which, x, y) {
      moved(x, y)
      if (LOSES.has(what) && last !== null && last.which !== which) return false
      last ??= { which, x, y }
      last = { ...last, which }
      return true
    },
  }
}

if (typeof window !== 'undefined') {
  const spots = createSpots()
  window.addEventListener('pointermove', (e) => spots.moved(e.clientX, e.clientY), { capture: true })
  // Heard before any card hears it. A check's own `click()` has no place on the page and is let through.
  window.addEventListener('click', (e) => {
    const b = e.isTrusted && e.target instanceof Element ? e.target.closest<HTMLElement>('button') : null
    if (!b) return
    const { action, a, do: does, b: breeds, id, at, i, v } = b.dataset, what = action ?? a ?? does ?? breeds ?? ''
    if (spots.meant(what, `${what}:${id ?? at ?? i ?? v ?? ''}`, e.clientX, e.clientY)) return
    e.stopImmediatePropagation()
    e.preventDefault()
    b.animate?.([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'none' }], { duration: 220 })
  }, { capture: true })
}
