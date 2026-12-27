/**
 * A press in a panel, from the button going down to the click it makes. A person's lasts about a tenth of a second, and the page draws some frames in it.
 * A panel written anew in between has no button left for the click to fall on: with the clock at its fastest every press on the buttons for time was lost,
 * and three of four at its slowest (measured on the page, 2026-12-25; a play-test's clicks go down and up between two frames and never met it).
 * So a panel is not written while it is pressed.
 */
export interface Presses {
  /** A press that began in it is still down, or its click has not been heard yet. */
  isPressed(el: Pick<HTMLElement, 'contains'>): boolean
  /** Does it now, or once the press in `el` is over, for whoever does not come back with it at the next frame: the last that was asked, and no other. */
  whenFree(el: Pick<HTMLElement, 'contains'>, write: () => void): void
}

export function watchPresses(page: Pick<EventTarget, 'addEventListener'>, later: (then: () => void) => void): Presses {
  let pressed: EventTarget | null = null
  const waits = new Map<object, () => void>()
  const over = (): void => {
    pressed = null
    const all = [...waits.values()]
    waits.clear()
    for (const write of all) write()
  }
  page.addEventListener('pointerdown', (e) => { pressed = e.target }, { capture: true })
  // The click comes right after the button is let go, and only where it went down: heard by everybody else first.
  page.addEventListener('click', over)
  for (const kind of ['pointerup', 'pointercancel'] as const) page.addEventListener(kind, () => later(over), { capture: true })
  // A list that opens over the page keeps the button's going up to itself: its choice ends the press, or the pointer that comes back with no button down.
  page.addEventListener('blur', over)
  // Its own choice and no other: a press on a button beside a field he has written in makes the field say `change` first, and ended there. The panel was written anew under the
  // button, and "Print it" did not take the first press (day-7, 2026-12-27, D313).
  page.addEventListener('change', (e) => { if (e.target === pressed) over() })
  page.addEventListener('pointermove', (e) => { if (pressed && (e as PointerEvent).buttons === 0) over() }, { capture: true })
  const isPressed: Presses['isPressed'] = (el) => pressed !== null && el.contains(pressed as Node)
  return { isPressed, whenFree(el, write) { if (isPressed(el)) waits.set(el, write); else { waits.delete(el); write() } } }
}

const NOBODY: Presses = { isPressed: () => false, whenFree: (_, write) => write() }
export const { isPressed, whenFree }: Presses = typeof window === 'undefined' ? NOBODY : watchPresses(window, (then) => void setTimeout(then))
