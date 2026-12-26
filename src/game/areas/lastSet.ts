/**
 * With nothing in the hand R turns the thing he has just set down (R359). It did so for as long as the clock stood, whatever he had gone on to: he believed something else in the
 * hand, and three times it was Olive who was turned, and a prize of $24M went back with her (day-3, D168). So it does for as long as he is still at it.
 */
export type TurnsTo = 'tool' | 'tab' | 'area' | { readonly card: number }

export interface LastSet {
  /** A thing with a front was set down, or moved. */
  set(id: number): void
  /** He takes something up, opens a tab, goes to another area, or opens the card of something. */
  to(what: TurnsTo): void
  /** Whether he is still at it. */
  atIt(): boolean
}
export function createLastSet(): LastSet {
  let id: number | null = null
  return {
    set(of) { id = of },
    to(what) { if (typeof what === 'string' || what.card !== id) id = null },
    atIt: () => id !== null,
  }
}
