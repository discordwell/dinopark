/** What the page is to do when it is loaded again, once: open the game played last without asking, or begin a new one in its place. */
import { SLOTS, type Games, type Slot } from '../app/gameSave.ts'

const NEXT = 'dinopark.next'
/** The games of this browser, for the pages that are opened from anywhere (settingsPage.ts); null on a page that keeps none. */
export const KEPT: { games: Games | null; settings: (() => void) | null } = { games: null, settings: null }
export function nextAsked(): 'open' | 'begin' | null {
  try {
    const v = window.sessionStorage.getItem(NEXT)
    window.sessionStorage.removeItem(NEXT)
    return v === 'open' || v === 'begin' ? v : null
  } catch {
    return null
  }
}
/** The page again, on another game: nothing of the one before is left over, which is written down as it goes. */
export function goTo(games: Games, n: Slot, how: 'open' | 'begin'): void {
  games.play(n)
  try { window.sessionStorage.setItem(NEXT, how) } catch { /* it asks, then */ }
  location.reload()
}
/** A new zoo in the first place that is free; false when none is. */
export function beginNew(games: Games): boolean {
  const n = SLOTS.find((_, i) => games.all()[i] === null)
  if (n) goTo(games, n, 'begin')
  return n !== undefined
}
