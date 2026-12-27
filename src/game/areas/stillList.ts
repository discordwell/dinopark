/**
 * A list does not move under the hand (D353): a clutch had hatched above it, every row of the yard went up by one, and he opened Turnip for Russet. While the pointer is on a row, whatever
 * would push that row up or down waits until the pointer has left the list, or until he presses something in it himself. What changes within a row, or below it, is shown at once.
 */

/** What of a panel is a row, or a button in one; and the place somebody has left in it, which stays open. */
const ROWS = '[data-a],[data-b],[data-action],.gone'
export const GONE = 'gone'
/** Milliseconds after a press of his own in which the list may change as it likes: that is what he pressed for. */
const HIS = 700

const keyOf = (e: HTMLElement): string => { const { a, b, action, v, id, area, kind, i, lost } = e.dataset; return a || b || action || lost ? [a, b, action, v, id, area, kind, i, lost].join('|') : GONE }
const rowsIn = (p: ParentNode): HTMLElement[] => [...p.querySelectorAll<HTMLElement>(ROWS)]

/** Whether what lies under the hand, the row `at`, would lie somewhere else, by the keys of the rows as they are and as they would be. A row whose thing has gone keeps its place. */
export function movesUnder(was: readonly string[], now: readonly string[], at: number): boolean {
  for (let i = 0; i <= at; i++) if (now[i] !== was[i] && now[i] !== GONE) return true
  return false
}

export interface StillLists {
  /** Whether this panel has to wait with these contents. */
  waits(p: HTMLElement, html: string): boolean
  /** He has pressed something in one of them. */
  pressed(): void
}
export function createStillLists(now: () => number = () => performance.now()): StillLists {
  let his = -Infinity
  return {
    waits(p, html) {
      if (!p.matches(':hover') || now() - his < HIS) return false
      const rows = rowsIn(p), at = rows.findLastIndex((e) => e.matches(':hover'))
      if (at < 0) return false
      const next = document.createElement('template')
      next.innerHTML = html
      return movesUnder(rows.map(keyOf), rowsIn(next.content).map(keyOf), at)
    },
    pressed() { his = now() },
  }
}
