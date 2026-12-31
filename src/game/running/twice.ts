/**
 * No much money goes at one click where it cannot be had back (R327): the button asks once, by its own words, and the second press
 * does it. A sale sign took $6M and a twin $12M from two players of 2026-12-23 who had meant to look.
 */

/** Whether a price is much: over a tenth of the purse, and not small change to anybody. */
export const isMuch = (priceM: number, cashM: number): boolean => priceM >= LEAST_M && priceM > cashM * SHARE
const LEAST_M = 4, SHARE = 0.1

/**
 * Milliseconds after a press in which another is not its answer: a click that was already on its way says nothing (day-3 sold a gondola with three quick
 * ones, 2026-12-25). One that comes too soon begins them anew. It was half a second, and an answer given in just that had done nothing (e 31 of the fifth jobs, 2026-12-30).
 */
export const SURE_MS = 250

/** Where a button stands on the page. */
export interface Stands { readonly left: number; readonly top: number }
export const sameStand = (a: Stands | undefined, b: Stands | undefined): boolean => a !== undefined && b !== undefined && Math.abs(a.left - b.left) < 1 && Math.abs(a.top - b.top) < 1

export interface Twice {
  /**
   * A button was pressed: whether it does it now. Another one pressed meanwhile lets the first go. `stands`: where it stands, of a button that sells one animal: the second press answers it however soon
   * it comes, if the button has not moved under it (the coordinator, 2026-12-29: one question, one answer; a sale had taken four clicks).
   */
  pressed(key: string, much: boolean, stands?: Stands): boolean
  /** Whether it waits for its second press. */
  asks(key: string): boolean
  /** The button that waits, by its key, or null; and it is let go. */
  waits(): string | null
  letGo(): void
}
export function createTwice(clock: () => number = () => performance.now()): Twice {
  let waits: { readonly key: string; readonly since: number; readonly stands?: Stands | undefined } | null = null
  return {
    pressed(key, much, stands) {
      const now = clock(), does = !much || (waits?.key === key && (now - waits.since >= SURE_MS || sameStand(waits.stands, stands)))
      waits = does ? null : { key, since: now, stands }
      return does
    },
    asks: (key) => waits?.key === key,
    waits: () => waits?.key ?? null,
    letGo() { waits = null },
  }
}
/**
 * Words that change between a press that asks and the one that answers, laid out with the others unseen under them, so that nothing about them moves
 * (day-4, D132: the button for a whole coaster had gone from under the second click). Both are HTML already.
 */
export const steady = (now: string, other: string): string => `<span class="as-is"><span>${now}</span><span aria-hidden="true">${other}</span></span>`
/** What stands on it while it waits. */
export const SURE = (m: string): string => `Sure? ${m}`
