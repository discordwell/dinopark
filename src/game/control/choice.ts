/**
 * Whom of the crew his next click sends. Whoever is chosen stays so from one order to the next, till he lets go of him or takes another: the lab's card had to
 * be pressed before every single throw (day-6, 2026-12-26, D284). Whoever goes on pressing it first has him all the same.
 */
export interface Choice {
  now(): number | null
  /** His card, his key, or himself on the map: chosen; or let go, where nothing has been sent since. */
  press(id: number): void
  /** The one chosen has been given an order. */
  sent(): void
  /** Nobody, whatever was sent. */
  letGo(): void
  /** Nothing is loose any more: whoever was only kept for the next order is let go. */
  rests(): void
}
export function createChoice(): Choice {
  let id: number | null = null, sent = false
  return {
    now: () => id,
    press(who) { id = id === who && !sent ? null : who; sent = false },
    sent() { sent = id !== null },
    letGo() { id = null; sent = false },
    rests() { if (sent) { id = null; sent = false } },
  }
}
