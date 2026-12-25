/**
 * No much money goes at one click where it cannot be had back (R327): the button asks once, by its own words, and the second press
 * does it. A sale sign took $6M and a twin $12M from two players of 2026-12-23 who had meant to look.
 */

/** Whether a price is much: over a tenth of the purse, and not small change to anybody. */
export const isMuch = (priceM: number, cashM: number): boolean => priceM >= LEAST_M && priceM > cashM * SHARE
const LEAST_M = 4, SHARE = 0.1

export interface Twice {
  /** A button was pressed: whether it does it now. Another one pressed meanwhile lets the first go. */
  pressed(key: string, much: boolean): boolean
  /** Whether it waits for its second press. */
  asks(key: string): boolean
}
export function createTwice(): Twice {
  let waits: string | null = null
  return {
    pressed(key, much) {
      const now = !much || waits === key
      waits = now ? null : key
      return now
    },
    asks: (key) => waits === key,
  }
}
/** What stands on it while it waits. */
export const SURE = (m: string): string => `Sure? ${m}`
